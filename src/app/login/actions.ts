"use server";

import { refreshTimezone } from "@/server/users";
import { z } from "zod";
import { cookies } from "next/headers";
import { normalizePhone } from "@/server/auth/phone";
import { verifyTurnstile } from "@/server/auth/turnstile";
import { sendCode, verifyCode, type SendError, type VerifyError } from "@/server/auth/otp";
import { clearPending, getPending, setPending } from "@/server/auth/pending";
import { createSession } from "@/server/auth/session";
import { findUserByPhone } from "@/server/users";
import { clientIp, userAgent } from "@/server/request";
import { LOCALE_COOKIE } from "@/i18n/locales";
import type { Channel } from "@/server/messaging";

const schema = z.object({
  phone: z.string().min(6).max(24),
  country: z.enum(["US", "BR", "PT", "MX", "CA", "GB", "OTHER"]),
  channel: z.enum(["whatsapp", "sms"]),
  turnstile: z.string().max(4096).optional(),
});

/** Login: only sends to numbers that have an account, but always answers the same way (no enumeration). */
export async function sendLoginCodeAction(input: z.infer<typeof schema>): Promise<{ ok: true; masked: string; cooldown: number; channel: Channel } | { ok: false; error: SendError | "invalid_phone" | "bot"; retryIn?: number }> {
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, error: "invalid_phone" };
  const ip = await clientIp();
  if (!(await verifyTurnstile(p.data.turnstile, ip))) return { ok: false, error: "bot" };
  const phone = normalizePhone(p.data.phone, p.data.country === "OTHER" ? undefined : p.data.country);
  if (!phone) return { ok: false, error: "invalid_phone" };
  const user = await findUserByPhone(phone);
  const masked = phone.replace(/^(\+\d{1,3})(\d+)(\d{4})$/, (_, a, b, c) => `${a} ${"•".repeat(Math.min(6, b.length))} ${c}`);
  await setPending(phone, "login");
  if (!user || user.deletedAt) return { ok: true, masked, cooldown: 45, channel: p.data.channel };
  const locale = ((await cookies()).get(LOCALE_COOKIE)?.value === "pt" ? "pt" : user.locale) as "en" | "pt";
  const res = await sendCode({ phone, purpose: "login", channel: p.data.channel, locale, ip, userId: user.id, email: user.email });
  if (!res.ok) return res;
  return { ok: true, masked, cooldown: res.cooldown, channel: res.channel };
}

export async function verifyLoginAction(input: { code: string; tz?: string; next?: string }): Promise<{ ok: true; next: string } | { ok: false; error: VerifyError | "no_pending" }> {
  const pending = await getPending();
  if (!pending) return { ok: false, error: "no_pending" };
  const user = await findUserByPhone(pending.phone);
  const v = await verifyCode(pending.phone, "login", String(input.code).replace(/\D/g, ""));
  if (!v.ok || !user) return { ok: false, error: v.ok ? "invalid" : v.error };
  await clearPending();
  await createSession(user.id, "full", { ip: await clientIp(), ua: await userAgent() });
  await refreshTimezone(user, input.tz);
  // Only /admin is a valid return target (no open redirects).
  return { ok: true, next: input.next && /^\/admin(\/[\w/-]*)?$/.test(input.next) ? input.next : "/year" };
}
