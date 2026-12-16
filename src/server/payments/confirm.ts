import { eq } from "drizzle-orm";
import { db } from "../db";
import { orders } from "../db/schema";
import { getOrder, markOrderStatus, markPaid, markRefunded, type Order } from "./orders";
import { stripe } from "./stripe";
import { getPagbankCheckout, getPagbankOrder, type PagbankOrder } from "./pagbank";
import { applyLinkPayment } from "./pagbank-link";

/** Apply a PagBank order payload (webhook or fetched). Returns true if it made the order paid. */
export async function applyPagbankOrder(po: PagbankOrder & { customer?: { email?: string; name?: string; phones?: { area?: string; number?: string }[] } }, fallbackOrderId?: string) {
  const orderId = po.reference_id?.startsWith("o_") ? po.reference_id : fallbackOrderId;
  if (!orderId) {
    // Paid through a payment link (no reference of ours): match the buyer.
    const charge = po.charges?.find((c) => c.status === "PAID") ?? po.charges?.at(-1);
    const ph = po.customer?.phones?.[0];
    const status = charge?.status === "PAID" ? "paid" : charge?.status === "CANCELED" ? "canceled" : "pending";
    const r = await applyLinkPayment({
      code: po.id, status, email: po.customer?.email?.toLowerCase(), name: po.customer?.name,
      phone: ph?.area && ph?.number ? `+55${ph.area}${ph.number}` : undefined,
      amountCents: charge?.amount?.summary?.paid ?? charge?.amount?.value, installments: charge?.payment_method?.installments,
    }, JSON.stringify(po));
    return r === "paid";
  }
  const paid = po.charges?.find((c) => c.status === "PAID");
  if (paid) {
    return markPaid(orderId, { paymentId: po.id, paidAmountCents: paid.amount?.summary?.paid ?? paid.amount?.value, installments: paid.payment_method?.installments });
  }
  const last = po.charges?.at(-1)?.status;
  if (last === "CANCELED") {
    const o = await getOrder(orderId);
    if (o?.status === "paid") { await markRefunded(orderId); return false; } // refund of a paid charge
  }
  if (last === "DECLINED" || last === "CANCELED") await markOrderStatus(orderId, "failed");
  return false;
}

/** Ask the provider directly (success page; doesn't wait for the webhook). */
export async function confirmWithProvider(order: Order): Promise<Order> {
  if (order.status !== "pending" || !order.providerRef) return order;
  try {
    if (order.provider === "stripe") {
      const s = await stripe().checkout.sessions.retrieve(order.providerRef);
      if (s.payment_status === "paid") {
        await markPaid(order.id, { paymentId: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id, paidAmountCents: s.amount_total ?? undefined });
      } else if (s.status === "expired") await markOrderStatus(order.id, "expired");
    } else {
      const c = await getPagbankCheckout(order.providerRef);
      for (const o of c.orders ?? []) await applyPagbankOrder(await getPagbankOrder(o.id), order.id);
    }
  } catch (e) {
    console.error("[confirm]", order.id, e);
  }
  return (await getOrder(order.id)) ?? order;
}

export async function orderByProviderRef(ref: string) {
  const [o] = await db.select().from(orders).where(eq(orders.providerRef, ref)).limit(1);
  return o ?? null;
}
