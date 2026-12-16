"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { normalizePhone } from "@/server/auth/phone";
import { sendCode, verifyCode, type SendError, type VerifyError } from "@/server/auth/otp";
import { clearPending, getPending, setPending } from "@/server/auth/pending";
import { findUserByPhone } from "@/server/users";
import { clientIp } from "@/server/request";
import { track } from "@/server/events";
import { db } from "@/server/db";
import { inviteRequests } from "@/server/db/schema";
import { getLocale } from "next-intl/server";
import { visitorEdition } from "@/server/geo";
import type { Locale } from "@/domain/types";

const DRAFT = "g27_invreq";
const schema = z.object({
  phone: z.string().min(6).max(24),
  country: z.enum(["US", "BR", "PT", "MX", "CA", "GB", "OTHER"]),
  name: z.string().trim().min(1).max(60),
  answer: z.string().trim().min(2).max(500),
});

async function editionLocale() {
  return { edition: await visitorEdition(), locale: (await getLocale()) as Locale };
}

/** Step 1: answer + name + phone → WhatsApp code. */
export async function requestInviteCodeAction(input: z.infer<typeof schema>): Promise<{ ok: true; cooldown: number } | { ok: false; error: SendError | "invalid" | "has_account"; retryIn?: number }> {
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, error: "invalid" };
  const phone = normalizePhone(p.data.phone, p.data.country === "OTHER" ? undefined : p.data.country);
  if (!phone) return { ok: false, error: "invalid" };
  if (await findUserByPhone(phone)) return { ok: false, error: "has_account" };
  const { locale } = await editionLocale();
  const res = await sendCode({ phone, purpose: "invite_request", channel: "whatsapp", locale, ip: await clientIp() });
  if (!res.ok) return res;
  await setPending(phone, "invite_request");
  (await cookies()).set(DRAFT, JSON.stringify({ name: p.data.name, answer: p.data.answer }), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 1200 });
  return { ok: true, cooldown: res.cooldown };
}

/** Step 2: code → joins the queue (one request per phone; a repeat just updates the answer). */
export async function confirmInviteRequestAction(code: string): Promise<{ ok: true } | { ok: false; error: VerifyError | "no_pending" }> {
  const pending = await getPending();
  if (!pending || pending.purpose !== "invite_request") return { ok: false, error: "no_pending" };
  const v = await verifyCode(pending.phone, "invite_request", String(code).replace(/\D/g, ""));
  if (!v.ok) return v;
  await clearPending();
  const c = await cookies();
  let draft: { name?: string; answer?: string } = {};
  try { draft = JSON.parse(c.get(DRAFT)?.value ?? "{}"); } catch { /* empty */ }
  c.delete(DRAFT);
  const { edition, locale } = await editionLocale();
  await db.insert(inviteRequests).values({ phone: pending.phone, name: draft.name ?? null, answer: draft.answer ?? null, edition, locale })
    .onDuplicateKeyUpdate({ set: { name: draft.name ?? null, answer: draft.answer ?? null } });
  track("invite_requested", { edition, props: { locale } });
  return { ok: true };
}
