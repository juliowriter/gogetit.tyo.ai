"use server";

import { z } from "zod";
import { currentIntake } from "@/server/intake";
import { prepareDraft } from "@/server/plan/prepare";
import { materializePlan, latestPlan } from "@/server/plan/materialize";
import { normalizePhone } from "@/server/auth/phone";
import { verifyTurnstile } from "@/server/auth/turnstile";
import { sendCode, verifyCode, type SendError, type VerifyError } from "@/server/auth/otp";
import { clearPending, getPending, setPending } from "@/server/auth/pending";
import { createSession } from "@/server/auth/session";
import { createUser, findUserByPhone, refreshTimezone, validTz } from "@/server/users";
import { clientIp, userAgent } from "@/server/request";
import { track } from "@/server/events";
import type { Channel } from "@/server/messaging";
import { ensurePersonalCode, redeemInvite, setInviteStatus } from "@/server/invites";

/** Kick off AI wording while the person types their phone. Returns quickly-usable summary for the building screen. */
export async function prepareAction() {
  const intake = await currentIntake();
  if (!intake?.completedAt) return { ok: false as const };
  const d = await prepareDraft(intake);
  return { ok: true as const, theme: d.theme, capacity: d.plan.capacity, goals: d.goals.map((g) => ({ track: g.track, title: g.title })) };
}

const sendSchema = z.object({
  phone: z.string().min(6).max(24),
  country: z.enum(["US", "BR", "PT", "MX", "CA", "GB", "OTHER"]),
  channel: z.enum(["whatsapp", "sms"]),
  turnstile: z.string().max(4096).optional(),
});

export async function sendCodeAction(input: z.infer<typeof sendSchema>): Promise<{ ok: true; masked: string; cooldown: number; channel: Channel } | { ok: false; error: SendError | "invalid_phone" | "bot" | "no_intake"; retryIn?: number }> {
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_phone" };
  const intake = await currentIntake();
  if (!intake) return { ok: false, error: "no_intake" };
  const ip = await clientIp();
  if (!(await verifyTurnstile(parsed.data.turnstile, ip))) return { ok: false, error: "bot" };
  const raw = parsed.data.phone;
  const phone = normalizePhone(raw.startsWith("+") ? raw : raw, parsed.data.country === "OTHER" ? undefined : parsed.data.country);
  if (!phone) return { ok: false, error: "invalid_phone" };

  const res = await sendCode({ phone, purpose: "login", channel: parsed.data.channel, locale: intake.locale, ip });
  if (!res.ok) return res;
  await setPending(phone, "login");
  track("otp_sent", { intakeId: intake.id, edition: intake.edition, props: { channel: res.channel } });
  return { ok: true, masked: phone.replace(/^(\+\d{1,3})(\d+)(\d{4})$/, (_, a, b, c) => `${a} ${"•".repeat(Math.min(6, b.length))} ${c}`), cooldown: res.cooldown, channel: res.channel };
}

export async function verifyCodeAction(input: { code: string; tz?: string; waOptIn: boolean }): Promise<{ ok: true; next: string } | { ok: false; error: VerifyError | "no_pending" | "no_intake" }> {
  const pending = await getPending();
  if (!pending) return { ok: false, error: "no_pending" };
  const intake = await currentIntake();
  if (!intake) return { ok: false, error: "no_intake" };
  const v = await verifyCode(pending.phone, "login", String(input.code).replace(/\D/g, ""));
  if (!v.ok) return v;
  await clearPending();

  const tz = validTz(input.tz, intake.edition);
  const user = await findUserByPhone(pending.phone);
  const isNew = !user;
  const userId = user?.id ?? (await createUser({ phone: pending.phone, edition: intake.edition, locale: intake.locale, name: intake.answers.name, timezone: tz, waOptIn: input.waOptIn }));
  await createSession(userId, "full", { ip: await clientIp(), ua: await userAgent() });
  track("phone_verified", { userId, intakeId: intake.id, edition: intake.edition, props: { isNew, inviteCode: intake.inviteCode } });
  if (intake.inviteId) await redeemInvite(intake.inviteId, userId, pending.phone, isNew);

  // Returning person who already has a plan: don't overwrite it.
  if (user) await refreshTimezone(user, input.tz);
  const existing = await latestPlan(userId);
  if (existing && !isNew) return { ok: true, next: "/year" };
  await materializePlan(userId, pending.phone, intake, tz);
  if (intake.inviteId) await setInviteStatus(intake.inviteId, "plan_finished");
  await ensurePersonalCode(userId);
  return { ok: true, next: "/reveal" };
}
