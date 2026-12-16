import type Stripe from "stripe";
import { db } from "@/server/db";
import { webhookEvents } from "@/server/db/schema";
import { verifyStripeEvent } from "@/server/payments/stripe";
import { markOrderStatus, markPaid, markRefunded } from "@/server/payments/orders";

/** Stripe webhook (Tayon account; only events with metadata.app = plan2027 are ours). */
export async function POST(req: Request) {
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = verifyStripeEvent(raw, req.headers.get("stripe-signature"));
  } catch {
    return new Response("bad signature", { status: 400 });
  }
  const obj = event.data.object as { metadata?: Record<string, string> | null };
  const orderId = obj.metadata?.app === "plan2027" ? obj.metadata.orderId : undefined;
  if (!orderId) return Response.json({ ignored: true });

  const fresh = await db.insert(webhookEvents).values({ provider: "stripe", eventId: event.id, type: event.type }).then(() => true, () => false);
  if (!fresh) return Response.json({ duplicate: true });
  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object;
        if (s.payment_status === "paid") await markPaid(orderId, { paymentId: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id, paidAmountCents: s.amount_total ?? undefined });
        break;
      }
      case "checkout.session.expired": await markOrderStatus(orderId, "expired"); break;
      case "checkout.session.async_payment_failed": await markOrderStatus(orderId, "failed"); break;
      case "charge.refunded": if (event.data.object.refunded) await markRefunded(orderId); break;
    }
  } catch (e) {
    // Let Stripe retry: forget the event id.
    const { and, eq } = await import("drizzle-orm");
    await db.delete(webhookEvents).where(and(eq(webhookEvents.provider, "stripe"), eq(webhookEvents.eventId, event.id)));
    console.error("[stripe webhook]", e);
    return new Response("error", { status: 500 });
  }
  return Response.json({ ok: true });
}
