import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { messagesLog, waTemplates } from "../db/schema";
import { sendSms, sendWhatsAppTemplate, sendWhatsAppText, type SendResult } from "./twilio";
import { sendEmail } from "./email";
import type { Edition, Locale } from "@/domain/types";

export type Channel = "whatsapp" | "sms" | "email";
export const isStub = () => process.env.MESSAGING_MODE !== "live";
/** Stub mode, but these numbers (QA phones) still get real messages. */
const livePhone = (to: string) => (process.env.MESSAGING_LIVE_PHONES || "").split(",").map((x) => x.trim()).includes(to);
const stubFor = (to: string) => isStub() && !livePhone(to);

interface Base { to: string; userId?: number; edition?: Edition; locale: Locale }

/** Record an inbound message. */
export async function logInbound(m: { from: string; channel: "whatsapp" | "sms"; body: string; providerId?: string; userId?: number; edition?: Edition }) {
  await db.insert(messagesLog).values({
    userId: m.userId, to: m.from, channel: m.channel, direction: "in", body: m.body.slice(0, 2000), providerId: m.providerId || null, status: "received", edition: m.edition,
  }).catch((e) => console.error("[messages_log]", e));
}

async function log(m: Base & { channel: Channel; template?: string; body: string; res: SendResult; status?: string }) {
  await db.insert(messagesLog).values({
    userId: m.userId, to: m.to, channel: m.channel, template: m.template, body: m.body.slice(0, 2000),
    providerId: m.res.providerId || null, status: m.status ?? (m.res.ok ? "sent" : "failed"), edition: m.edition,
  }).catch((e) => console.error("[messages_log]", e));
}

/**
 * WhatsApp template send. `fallbackText` is the human-readable body we log (and send as SMS when falling back).
 * In stub mode nothing leaves the server: the message is logged with status "stub".
 */
const liveTemplates = () => (process.env.MESSAGING_LIVE_TEMPLATES || "").split(",").map((x) => x.trim()).filter(Boolean);

export async function sendTemplate(m: Base & { template: string; vars: Record<string, string>; fallbackText: string }): Promise<SendResult> {
  if (stubFor(m.to) && !liveTemplates().includes(m.template)) {
    const res = { ok: true, providerId: `stub_${Date.now()}` };
    console.log(`[stub:whatsapp] ${m.to} ${m.template}: ${m.fallbackText}`);
    await log({ ...m, channel: "whatsapp", body: m.fallbackText, res, status: "stub" });
    return res;
  }
  const [tpl] = await db.select().from(waTemplates)
    .where(and(eq(waTemplates.key, m.template), eq(waTemplates.locale, m.locale), eq(waTemplates.status, "approved"))).limit(1);
  const res: SendResult = tpl
    ? await sendWhatsAppTemplate(m.to, tpl.contentSid, m.vars)
    : { ok: false, permanent: true, error: `no approved template ${m.template}/${m.locale}` };
  await log({ ...m, channel: "whatsapp", body: m.fallbackText, res });
  return res;
}

/**
 * WhatsApp's customer-service window: for 24h after the person last wrote to us, free-form messages are free,
 * need no template approval and reach every country (incl. US numbers). We keep a 30-min safety margin.
 */
export const WA_WINDOW_MS = 23.5 * 3600_000;
export const inWaWindow = (lastInbound: Date | string | null | undefined, now = new Date()) =>
  !!lastInbound && now.getTime() - new Date(lastInbound).getTime() < WA_WINDOW_MS;

export async function sendWhatsAppFree(m: Base & { body: string; mediaUrl?: string; template?: string }): Promise<SendResult> {
  if (stubFor(m.to)) {
    const res = { ok: true, providerId: `stub_${Date.now()}` };
    console.log(`[stub:whatsapp-free] ${m.to}: ${m.body}`);
    await log({ ...m, channel: "whatsapp", res, status: "stub" });
    return res;
  }
  const res = await sendWhatsAppText(m.to, m.body, m.mediaUrl);
  await log({ ...m, channel: "whatsapp", res });
  return res;
}

/** SMS only to US/BR numbers (SMS-pumping protection). */
export const smsAllowed = (phone: string) => phone.startsWith("+1") || phone.startsWith("+55");

export async function sendSmsMessage(m: Base & { body: string; template?: string }): Promise<SendResult> {
  if (!smsAllowed(m.to)) return { ok: false, permanent: true, error: "sms_country_blocked" };
  if (stubFor(m.to)) {
    const res = { ok: true, providerId: `stub_${Date.now()}` };
    console.log(`[stub:sms] ${m.to}: ${m.body}`);
    await log({ ...m, channel: "sms", res, status: "stub" });
    return res;
  }
  const res = await sendSms(m.to, m.body);
  await log({ ...m, channel: "sms", res });
  return res;
}

export async function sendEmailMessage(m: Base & { subject: string; html: string; template?: string }): Promise<SendResult> {
  if (isStub()) {
    const res = { ok: true, providerId: `stub_${Date.now()}` };
    console.log(`[stub:email] ${m.to}: ${m.subject}`);
    await log({ ...m, channel: "email", body: m.subject, res, status: "stub" });
    return res;
  }
  const res = await sendEmail(m.to, m.subject, m.html);
  await log({ ...m, channel: "email", body: m.subject, res });
  return res;
}
