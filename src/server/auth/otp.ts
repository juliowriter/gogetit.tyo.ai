import { randomInt } from "node:crypto";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { db } from "../db";
import { otpCodes } from "../db/schema";
import { sha256, safeEqual } from "../ids";
import { hit } from "../rate-limit";
import { sendEmailMessage, sendSmsMessage, sendTemplate, smsAllowed, type Channel } from "../messaging";
import type { Locale } from "@/domain/types";

export const OTP = {
  ttlMin: 10,
  maxTries: 5,
  resendCooldownSec: 45,
  perPhoneHour: 5,
  perPhoneDay: 10,
  perIpHour: 20,
  smsGlobalDay: Number(process.env.SMS_DAILY_CAP || 500),
};

/** Dev/QA only: numbers in DEV_TEST_PHONES get code 424242 and nothing is sent. Never active in prod. */
export function isTestPhone(phone: string) {
  if (process.env.APP_ENV === "prod") return false;
  return (process.env.DEV_TEST_PHONES || "").split(",").map((x) => x.trim()).includes(phone);
}

export type OtpPurpose = "login" | "step_up" | "backer" | "change_contact" | "invite_request";
export type SendError = "cooldown" | "rate_limited" | "channel_unavailable" | "send_failed";

const hashCode = (target: string, code: string) => sha256(`${process.env.OTP_PEPPER}:${target}:${code}`);

const COPY = {
  sms: { en: (c: string) => `Your GoGetIt code is ${c}. It expires in 10 minutes. Don't share it.`, pt: (c: string) => `Seu código do GoGetIt é ${c}. Expira em 10 minutos. Não compartilhe.` },
  emailSubject: { en: "Your GoGetIt code", pt: "Seu código do GoGetIt" },
};

function emailHtml(code: string, locale: Locale) {
  const line = locale === "pt" ? "Seu código de acesso:" : "Your sign-in code:";
  const foot = locale === "pt" ? "Expira em 10 minutos. Se não foi você, ignore este e-mail." : "Expires in 10 minutes. If this wasn't you, ignore this email.";
  return `<!doctype html><html><body style="font-family:system-ui,Arial,sans-serif;max-width:420px;margin:0 auto;padding:24px;color:#14121f">
<p style="font-weight:700;color:#1877F2;letter-spacing:.08em;text-transform:uppercase;font-size:12px">GoGetIt</p>
<p style="font-size:16px">${line}</p><p style="font-size:34px;font-weight:800;letter-spacing:.2em;margin:8px 0">${code}</p>
<p style="color:#666;font-size:13px">${foot}</p></body></html>`;
}

/**
 * Create and send a code. WhatsApp first; SMS only for US/BR numbers; email when we have one.
 * Caller must have passed Turnstile already.
 */
export async function sendCode(opts: {
  phone: string; purpose: OtpPurpose; channel: Channel; locale: Locale; ip: string; email?: string | null; userId?: number;
}): Promise<{ ok: true; channel: Channel; cooldown: number } | { ok: false; error: SendError; retryIn?: number }> {
  const { phone, purpose, channel, locale, ip } = opts;
  if (channel === "sms" && !smsAllowed(phone)) return { ok: false, error: "channel_unavailable" };
  if (channel === "email" && !opts.email) return { ok: false, error: "channel_unavailable" };

  // Cooldown: last code for this phone
  const [last] = await db.select({ createdAt: otpCodes.createdAt }).from(otpCodes)
    .where(eq(otpCodes.phone, phone)).orderBy(desc(otpCodes.createdAt)).limit(1);
  if (last && !isTestPhone(phone)) {
    const since = (Date.now() - last.createdAt.getTime()) / 1000;
    if (since < OTP.resendCooldownSec) return { ok: false, error: "cooldown", retryIn: Math.ceil(OTP.resendCooldownSec - since) };
  }
  // Dev test phones (never in prod) skip limits so automated E2E runs don't lock themselves out.
  const allowed = isTestPhone(phone) ||
    (await hit(`otp:phone:h:${phone}`, OTP.perPhoneHour, 3600)) &&
    (await hit(`otp:phone:d:${phone}`, OTP.perPhoneDay, 86400)) &&
    (await hit(`otp:ip:h:${ip}`, OTP.perIpHour, 3600)) &&
    (channel !== "sms" || (await hit("otp:sms:global", OTP.smsGlobalDay, 86400)));
  if (!allowed) return { ok: false, error: "rate_limited" };

  const testPhone = isTestPhone(phone);
  const code = testPhone ? "424242" : String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.insert(otpCodes).values({
    phone, email: channel === "email" ? opts.email : null, purpose, channel,
    codeHash: hashCode(phone, code), expiresAt: new Date(Date.now() + OTP.ttlMin * 60_000), ip,
  });

  if (testPhone) return { ok: true, channel, cooldown: OTP.resendCooldownSec };
  const base = { to: phone, locale, userId: opts.userId };
  const res =
    channel === "whatsapp"
      ? await sendTemplate({ ...base, template: "otp", vars: { "1": code }, fallbackText: `OTP ${code}` })
      : channel === "sms"
        ? await sendSmsMessage({ ...base, body: COPY.sms[locale](code), template: "otp" })
        : await sendEmailMessage({ ...base, to: opts.email!, subject: COPY.emailSubject[locale], html: emailHtml(code, locale), template: "otp" });
  if (!res.ok) return { ok: false, error: "send_failed" };
  return { ok: true, channel, cooldown: OTP.resendCooldownSec };
}

export type VerifyError = "invalid" | "expired" | "too_many_tries";

/** Check a code against the newest live code for this phone+purpose. */
export async function verifyCode(phone: string, purpose: OtpPurpose, code: string): Promise<{ ok: true } | { ok: false; error: VerifyError }> {
  if (!/^\d{6}$/.test(code)) return { ok: false, error: "invalid" };
  const [row] = await db.select().from(otpCodes)
    .where(and(eq(otpCodes.phone, phone), eq(otpCodes.purpose, purpose), isNull(otpCodes.consumedAt), gt(otpCodes.expiresAt, new Date())))
    .orderBy(desc(otpCodes.createdAt)).limit(1);
  if (!row) return { ok: false, error: "expired" };
  if (row.tries >= OTP.maxTries) return { ok: false, error: "too_many_tries" };
  if (!safeEqual(row.codeHash, hashCode(phone, code))) {
    await db.update(otpCodes).set({ tries: row.tries + 1 }).where(eq(otpCodes.id, row.id));
    return { ok: false, error: row.tries + 1 >= OTP.maxTries ? "too_many_tries" : "invalid" };
  }
  await db.update(otpCodes).set({ consumedAt: new Date() }).where(eq(otpCodes.id, row.id));
  return { ok: true };
}
