"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import { orders, users, waTemplates } from "@/server/db/schema";
import { fetchTemplateStatus, requireAdmin } from "@/server/admin";
import { setSetting } from "@/server/invites";
import { releaseInvites } from "@/server/invite-release";
import { createMagicLink } from "@/server/auth/magic";
import { inWaWindow, sendWhatsAppFree } from "@/server/messaging";
import { markRefunded } from "@/server/payments/orders";
import { stripe } from "@/server/payments/stripe";
import { track } from "@/server/events";

/** A one-time login link for a person (24h). Sent on WhatsApp when their free 24h window is open. */
export async function loginLinkAction(userId: number, send: boolean) {
  const admin = await requireAdmin();
  const [u] = await db.select().from(users).where(eq(users.id, Number(userId)));
  if (!u) return { ok: false as const, error: "No such person" };
  const link = await createMagicLink(u.id, "admin_login", "/year", 24);
  let sent = false;
  if (send) {
    if (!inWaWindow(u.waLastInboundAt)) return { ok: true as const, link, sent, note: "Not sent: they haven't written to us in the last 24h. Copy the link instead." };
    const pt = u.locale === "pt";
    const res = await sendWhatsAppFree({ to: u.phone, userId: u.id, edition: u.edition, locale: u.locale, template: "admin_login_link",
      body: pt ? `Aqui está seu link para entrar no GoGetIt:\n${link}` : `Here's your link to get back into GoGetIt:\n${link}` });
    sent = res.ok;
  }
  track("admin_login_link", { userId: u.id, props: { by: admin.user.id, sent } });
  return { ok: true as const, link, sent };
}

const Batch = z.object({ time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), size: z.coerce.number().int().min(0).max(5000) });
export async function saveBatchAction(input: { time: string; size: number }) {
  await requireAdmin();
  const b = Batch.parse(input);
  await setSetting("invite_batch_time", b.time);
  await setSetting("invite_batch_size", String(b.size));
  revalidatePath("/admin/invites");
  return { ok: true };
}

export async function releaseNowAction(size: number) {
  const admin = await requireAdmin();
  const n = await releaseInvites(Math.max(1, Math.min(500, Math.floor(Number(size) || 0))));
  track("admin_release", { props: { by: admin.user.id, released: n } });
  revalidatePath("/admin/invites");
  return { ok: true, released: n };
}

/** Full refund on Stripe; access is revoked right away (the webhook confirms it again later). */
export async function refundAction(orderId: string) {
  const admin = await requireAdmin();
  const [o] = await db.select().from(orders).where(eq(orders.id, String(orderId)));
  if (!o || o.status !== "paid") return { ok: false, error: "Only paid orders can be refunded." };
  if (o.provider !== "stripe" || !o.providerPaymentId) return { ok: false, error: "Refund this one in the provider's panel (no Stripe payment id)." };
  if (o.providerPaymentId.startsWith("pi_sim")) {
    // Simulated dev payment: nothing to refund on Stripe.
  } else {
    await stripe().refunds.create({ payment_intent: o.providerPaymentId, metadata: { orderId: o.id, app: "plan2027", by: String(admin.user.id) } }, { idempotencyKey: `refund-${o.id}` });
  }
  await markRefunded(o.id);
  revalidatePath("/admin/payments");
  return { ok: true };
}

/** Pull the latest WhatsApp approval status for every template from Twilio. */
export async function refreshTemplatesAction() {
  await requireAdmin();
  const rows = await db.select().from(waTemplates);
  let changed = 0;
  for (const r of rows) {
    const s = await fetchTemplateStatus(r.contentSid);
    if (s && (s.status !== r.status || (s.category && s.category !== r.category))) {
      await db.update(waTemplates).set({ status: s.status, category: s.category ?? r.category, updatedAt: new Date() }).where(eq(waTemplates.id, r.id));
      changed++;
    }
  }
  revalidatePath("/admin/whatsapp");
  return { ok: true, checked: rows.length, changed };
}
