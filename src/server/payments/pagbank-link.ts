import { and, desc, eq, gt, or, sql } from "drizzle-orm";
import { db } from "../db";
import { orders, pagbankUnmatched, users } from "../db/schema";
import { markPaid, markRefunded } from "./orders";

/**
 * "Link de Pagamento" mode: the buyer pays on a PagBank link created in the panel (no API homologation).
 * PagBank tells us a transaction changed; we look it up and match the buyer to a pending order by
 * email, then phone. No match → pagbank_unmatched for an admin to assign.
 */
export const linkMode = () => (process.env.PAGBANK_MODE || "link") === "link";
export const paymentLinkUrl = () => process.env.PAGBANK_LINK_URL || "";

export interface LinkPayment { code: string; status: "paid" | "refunded" | "canceled" | "pending"; email?: string; phone?: string; name?: string; amountCents?: number; installments?: number; reference?: string }

const wsHost = () => (process.env.PAGBANK_ENV === "production" ? "https://ws.pagseguro.uol.com.br" : "https://ws.sandbox.pagseguro.uol.com.br");
const tag = (xml: string, name: string) => new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(xml)?.[1]?.trim();

/** Legacy transaction status → ours. 3 Paga, 4 Disponível; 6 Devolvida; 7 Cancelada; 1/2 waiting/analysis. */
export function legacyStatus(code: string | undefined): LinkPayment["status"] {
  if (code === "3" || code === "4") return "paid";
  if (code === "6") return "refunded";
  if (code === "7") return "canceled";
  return "pending";
}

export function parseLegacyTransaction(xml: string): LinkPayment | null {
  const code = tag(xml, "code");
  if (!code) return null;
  const sender = tag(xml, "sender") ?? "";
  const phoneXml = tag(sender, "phone") ?? "";
  const area = tag(phoneXml, "areaCode"), num = tag(phoneXml, "number");
  const gross = tag(xml, "grossAmount");
  return {
    code, status: legacyStatus(tag(xml, "status")), reference: tag(xml, "reference"),
    email: tag(sender, "email")?.toLowerCase(), name: tag(sender, "name"),
    phone: area && num ? `+55${area}${num}` : undefined,
    amountCents: gross ? Math.round(Number(gross) * 100) : undefined,
    installments: Number(tag(xml, "installmentCount") || 1),
  };
}

/** Notification code (form POST) → full transaction from PagBank (authenticity: only PagBank can answer). */
export async function fetchLegacyNotification(notificationCode: string): Promise<LinkPayment | null> {
  const email = process.env.PAGBANK_ACCOUNT || "", token = (process.env.PAGBANK_TOKEN || "").trim();
  const url = `${wsHost()}/v3/transactions/notifications/${encodeURIComponent(notificationCode)}?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  const xml = await res.text();
  if (!res.ok) throw new Error(`pagbank legacy notification → ${res.status} ${xml.slice(0, 200)}`);
  return parseLegacyTransaction(xml);
}

/** Brazilian mobiles may come with or without the 9th digit; compare on the last 8. */
const phoneTail = (p?: string) => (p || "").replace(/\D/g, "").slice(-8);

export async function applyLinkPayment(p: LinkPayment, rawPayload: string): Promise<"paid" | "refunded" | "unmatched" | "ignored"> {
  if (p.status === "pending") return "ignored";
  // Refunds arrive as a charge going CANCELED (orders) or status 6 (classic): revoke if we had granted it.
  if (p.status === "refunded" || p.status === "canceled") {
    const [o] = await db.select().from(orders).where(eq(orders.providerPaymentId, p.code)).limit(1);
    if (o) { await markRefunded(o.id); return "refunded"; }
    return "ignored";
  }
  // Already applied (notification repeated)?
  const [done] = await db.select().from(orders).where(eq(orders.providerPaymentId, p.code)).limit(1);
  if (done) return "paid";

  const since = new Date(Date.now() - 14 * 86400_000);
  const recentPending = and(eq(orders.provider, "pagbank"), eq(orders.status, "pending"), gt(orders.createdAt, since));
  let order = p.reference?.startsWith("o_") ? (await db.select().from(orders).where(eq(orders.id, p.reference)).limit(1))[0] : undefined;
  if (!order && p.email) {
    [order] = await db.select().from(orders).where(and(recentPending, sql`LOWER(${orders.email}) = ${p.email}`)).orderBy(desc(orders.createdAt)).limit(1);
  }
  if (!order && p.phone) {
    const tail = phoneTail(p.phone);
    const rows = await db.select({ o: orders, phone: users.phone }).from(orders).innerJoin(users, eq(users.id, orders.userId))
      .where(and(recentPending, or(sql`RIGHT(${users.phone}, 8) = ${tail}`))).orderBy(desc(orders.createdAt)).limit(1);
    order = rows[0]?.o;
  }
  if (!order) {
    await db.insert(pagbankUnmatched).values({ code: p.code, email: p.email, phone: p.phone, name: p.name, amountCents: p.amountCents, status: p.status, payload: rawPayload.slice(0, 8000) })
      .onDuplicateKeyUpdate({ set: { status: p.status } });
    console.warn("[pagbank link] unmatched payment", p.code, p.email);
    return "unmatched";
  }
  await markPaid(order.id, { paymentId: p.code, paidAmountCents: p.amountCents, installments: p.installments });
  return "paid";
}
