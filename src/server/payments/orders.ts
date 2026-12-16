import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db } from "../db";
import { markInvitePaid } from "../invites";
import { commissions, entitlements, events, offers, orders, partnerCodes, users } from "../db/schema";
import { coachEndsAt, PRICES, commissionCents, normalizePartnerCode, offerActive } from "@/domain/pricing";
import { track } from "../events";
import { enqueue } from "@/worker/queue";
import { createStripeCheckout } from "./stripe";
import { createPagbankCheckout } from "./pagbank";
import { linkMode, paymentLinkUrl } from "./pagbank-link";
import type { User } from "../auth/session";
import { toMoment, type Moment } from "@/domain/funnel";
import { parseJson } from "@/lib/json";

const FOUNDING_COUNT_MIN = 50;

export type Order = typeof orders.$inferSelect;
const PRODUCT_NAME = { en: "GoGetIt: full year 2027", pt: "GoGetIt: ano 2027 completo" } as const;

export async function hasCoach(userId: number, now = new Date()) {
  const [e] = await db.select({ id: entitlements.id }).from(entitlements)
    .where(and(eq(entitlements.userId, userId), eq(entitlements.kind, "coach"), isNull(entitlements.revokedAt), gt(entitlements.endsAt, now))).limit(1);
  return !!e;
}

export async function latestOrder(userId: number) {
  const [o] = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt)).limit(1);
  return o ?? null;
}

export async function getOrder(id: string) {
  const [o] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  return o ?? null;
}

/** Create the order and the provider checkout; returns the URL to send the buyer to. */
export async function startCheckout(user: User, input: { email: string; partnerCode?: string | null; moment?: Moment }) {
  const moment = input.moment ?? "direct";
  const price = PRICES[user.edition];
  // Both editions pay on Stripe (Brazil in BRL, card or PIX). PagBank code stays for old orders and refunds.
  const provider = "stripe" as "stripe" | "pagbank";
  let code = normalizePartnerCode(input.partnerCode);
  if (code) {
    const [p] = await db.select().from(partnerCodes).where(and(eq(partnerCodes.code, code), eq(partnerCodes.active, 1))).limit(1);
    if (!p) return { ok: false as const, error: "bad_code" as const };
    code = p.code;
  }
  const [offer] = await db.select().from(offers).where(eq(offers.phone, user.phone)).limit(1);
  const id = `o_${randomBytes(11).toString("hex")}`;
  await db.insert(orders).values({
    id, userId: user.id, edition: user.edition, product: "plan2027", amountCents: price.amountCents, currency: price.currency,
    provider, withOffer: offerActive(offer?.expiresAt) ? 1 : 0, partnerCode: code, email: input.email,
  });
  if (!user.email) await db.update(users).set({ email: input.email }).where(eq(users.id, user.id));

  const name = PRODUCT_NAME[user.locale];
  if (provider === "pagbank" && linkMode()) {
    // Payment link from the PagBank panel; the webhook matches the buyer back by email/phone.
    if (!paymentLinkUrl()) throw new Error("PAGBANK_LINK_URL missing");
    track("checkout_start", { userId: user.id, edition: user.edition, props: { provider: "pagbank_link", withOffer: offerActive(offer?.expiresAt), code, orderId: id, moment } });
    return { ok: true as const, url: paymentLinkUrl(), orderId: id };
  }
  const c = provider === "stripe"
    ? await createStripeCheckout({ orderId: id, userId: user.id, amountCents: price.amountCents, currency: price.currency, email: input.email, phone: user.phone, locale: user.locale, productName: name })
    : await createPagbankCheckout({ orderId: id, amountCents: price.amountCents, email: input.email, name: user.name, phone: user.phone, productName: name, installments: price.installments });
  await db.update(orders).set({ providerRef: c.id }).where(eq(orders.id, id));
  track("checkout_start", { userId: user.id, edition: user.edition, props: { provider, withOffer: offerActive(offer?.expiresAt), code, orderId: id, moment } });
  return { ok: true as const, url: c.url, orderId: id };
}

/**
 * Idempotent: the first caller flips pending→paid and grants access; later calls (webhook retries,
 * the success page confirming in parallel) do nothing.
 */
export async function markPaid(orderId: string, p: { paymentId?: string; paidAmountCents?: number; installments?: number }) {
  const granted = await db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!o || o.status === "paid" || o.status === "refunded") return null;
    const now = new Date();
    await tx.update(orders).set({ status: "paid", paidAt: now, providerPaymentId: p.paymentId ?? o.providerPaymentId, paidAmountCents: p.paidAmountCents ?? o.amountCents, installments: p.installments ?? null }).where(eq(orders.id, o.id));
    const endsAt = coachEndsAt(now);
    await tx.insert(entitlements).values({ userId: o.userId, kind: "coach", orderId: o.id, startsAt: now, endsAt }).onDuplicateKeyUpdate({ set: { revokedAt: null } });
    if (o.withOffer) await tx.insert(entitlements).values({ userId: o.userId, kind: "offer_bonus", orderId: o.id, startsAt: now, endsAt }).onDuplicateKeyUpdate({ set: { revokedAt: null } });
    if (o.partnerCode) {
      const [pc] = await tx.select().from(partnerCodes).where(eq(partnerCodes.code, o.partnerCode)).limit(1);
      await tx.insert(commissions).values({ orderId: o.id, code: o.partnerCode, amountCents: commissionCents(o.amountCents, pc?.commissionPct), currency: o.currency }).onDuplicateKeyUpdate({ set: { code: o.partnerCode } });
    }
    return o;
  });
  if (!granted) return false;
  const moment = await momentForOrder(granted.userId, orderId);
  track("purchase", { userId: granted.userId, edition: granted.edition, props: { orderId, provider: granted.provider, amount: granted.amountCents, withOffer: !!granted.withOffer, moment } });
  // Fulfillment runs in the worker (retries, never blocks the webhook).
  await markInvitePaid(granted.userId).catch((e) => console.error("[invite paid]", e));
  await enqueue("order.welcome", { orderId }, new Date(), `welcome:${orderId}`);
  await enqueue("provision.tayon", { orderId }, new Date(), `tayon:${orderId}`);
  if (granted.edition === "us") await enqueue("provision.jobapply", { orderId }, new Date(), `jobapply:${orderId}`);
  return true;
}

export async function markOrderStatus(orderId: string, status: "failed" | "expired") {
  await db.update(orders).set({ status }).where(and(eq(orders.id, orderId), eq(orders.status, "pending")));
}

/** Refund: revoke access granted by this order and void the commission. */
export async function markRefunded(orderId: string) {
  await db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!o || o.status === "refunded") return;
    await tx.update(orders).set({ status: "refunded" }).where(eq(orders.id, o.id));
    await tx.update(entitlements).set({ revokedAt: new Date() }).where(eq(entitlements.orderId, o.id));
    await tx.update(commissions).set({ status: "void" }).where(eq(commissions.orderId, o.id));
  });
  track("refund", { props: { orderId } });
}

/** The moment that led to this order (reveal, day5–7, year…), from its checkout_start event. */
async function momentForOrder(userId: number, orderId: string): Promise<Moment> {
  const rows = await db.select({ props: events.props }).from(events)
    .where(and(eq(events.userId, userId), eq(events.name, "checkout_start"))).orderBy(desc(events.id)).limit(20);
  for (const r of rows) {
    const p = parseJson<{ orderId?: string; moment?: string }>(r.props, {});
    if (p.orderId === orderId) return toMoment(p.moment);
  }
  return "direct";
}

/** Founding members so far (paid with the Founding Class offer). Shown only from 50 up: no fake numbers. */
export async function foundingMembers(): Promise<number | null> {
  const [r] = await db.select({ n: sql<number>`count(distinct ${entitlements.userId})` }).from(entitlements)
    .where(and(eq(entitlements.kind, "offer_bonus"), isNull(entitlements.revokedAt)));
  const n = Number(r?.n) || 0;
  return n >= FOUNDING_COUNT_MIN ? n : null;
}
