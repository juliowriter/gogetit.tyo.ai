import { db } from "@/server/db";
import { webhookEvents } from "@/server/db/schema";
import { getPagbankCheckout, getPagbankOrder, pagbankSignatureValid, type PagbankOrder } from "@/server/payments/pagbank";
import { applyPagbankOrder, orderByProviderRef } from "@/server/payments/confirm";
import { markOrderStatus } from "@/server/payments/orders";
import { sha256 } from "@/server/ids";
import { applyLinkPayment, fetchLegacyNotification } from "@/server/payments/pagbank-link";

/**
 * PagBank notifications (orders/charges and checkout status).
 * We never trust the body: it only tells us *which* order/checkout changed, and we fetch that object
 * from PagBank's API with our own token. A signature (x-authenticity-token, production) is checked when
 * present; the sandbox sends none. Payment-link sales arrive as classic form notifications (notificationCode).
 */
export async function POST(req: Request) {
  const raw = await req.text();
  // Payment links / classic checkout: form POST notificationCode=…&notificationType=transaction
  if ((req.headers.get("content-type") || "").includes("application/x-www-form-urlencoded")) {
    const f = new URLSearchParams(raw);
    const code = f.get("notificationCode");
    if (f.get("notificationType") !== "transaction" || !code || !/^[A-F0-9-]{20,60}$/i.test(code)) return Response.json({ ignored: true });
    try {
      const p = await fetchLegacyNotification(code);
      const r = p ? await applyLinkPayment(p, JSON.stringify(p)) : "ignored";
      return Response.json({ ok: true, result: r });
    } catch (e) {
      console.error("[pagbank notification]", e);
      return new Response("error", { status: 500 }); // PagBank retries
    }
  }
  const sig = req.headers.get("x-authenticity-token");
  if (sig && !pagbankSignatureValid(raw, sig)) {
    console.warn("[pagbank webhook] bad signature");
    return new Response("bad signature", { status: 401 });
  }
  let body: { id?: string; checkout_id?: string };
  try { body = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
  const id = String(body.id ?? "");
  if (!/^(ORDE|CHEC)_[A-F0-9-]{36}$/i.test(id)) return Response.json({ ignored: true });

  const key = sha256(raw);
  const fresh = await db.insert(webhookEvents).values({ provider: "pagbank", eventId: key, type: id.slice(0, 4) }).then(() => true, () => false);
  if (!fresh) return Response.json({ duplicate: true });

  try {
    if (id.startsWith("CHEC_")) {
      const c = await getPagbankCheckout(id);
      const o = await orderByProviderRef(c.id);
      if (o) {
        for (const ord of c.orders ?? []) await applyPagbankOrder(await getPagbankOrder(ord.id), o.id);
        if (c.status === "EXPIRED" || c.status === "INACTIVE") await markOrderStatus(o.id, "expired");
      }
    } else {
      const po: PagbankOrder = await getPagbankOrder(id);
      const fallback = body.checkout_id ? (await orderByProviderRef(body.checkout_id))?.id : undefined;
      await applyPagbankOrder(po, fallback);
    }
  } catch (e) {
    if (String(e).includes("→ 404")) return Response.json({ ignored: "unknown at PagBank" }); // forged/foreign id: don't ask for retries
    const { and, eq } = await import("drizzle-orm");
    await db.delete(webhookEvents).where(and(eq(webhookEvents.provider, "pagbank"), eq(webhookEvents.eventId, key)));
    console.error("[pagbank webhook]", e);
    return new Response("error", { status: 500 });
  }
  return Response.json({ ok: true });
}
