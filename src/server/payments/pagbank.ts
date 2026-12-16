import { createHash, timingSafeEqual } from "node:crypto";
import { appendFile, mkdir } from "node:fs/promises";

/** Homologation evidence: PAGBANK_LOG_DIR=… writes every request/response (no auth header) as JSON lines. */
async function logExchange(entry: Record<string, unknown>) {
  const dir = process.env.PAGBANK_LOG_DIR;
  if (!dir) return;
  await mkdir(dir, { recursive: true }).catch(() => {});
  await appendFile(`${dir}/pagbank-${new Date().toISOString().slice(0, 10)}.jsonl`, JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n").catch(() => {});
}

const base = () => (process.env.PAGBANK_ENV === "production" ? "https://api.pagseguro.com" : "https://sandbox.api.pagseguro.com");

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${base()}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${(process.env.PAGBANK_TOKEN || "").trim()}`, "content-type": "application/json", accept: "application/json", ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(20_000),
  });
  const text = await res.text();
  await logExchange({ method: init.method ?? "GET", url: `${base()}${path}`, request: init.body ? JSON.parse(String(init.body)) : null, status: res.status, response: (() => { try { return JSON.parse(text); } catch { return text; } })() });
  if (!res.ok) throw new Error(`pagbank ${init.method ?? "GET"} ${path} → ${res.status} ${text.slice(0, 400)}`);
  return JSON.parse(text) as T;
}

/** Brazilian E.164 (+55 AA NNNNNNNNN) → PagBank phone object. */
function brPhone(e164: string) {
  const m = /^\+55(\d{2})(\d{8,9})$/.exec(e164);
  return m ? { country: "55", area: m[1], number: m[2], type: "MOBILE" } : undefined;
}

export interface PagbankCheckout { id: string; status: string; links: { rel: string; href: string }[] }

/** Hosted Checkout PagBank: card (up to 12x, interest paid by the buyer) + PIX. */
export async function createPagbankCheckout(o: { orderId: string; amountCents: number; email: string; name?: string | null; phone: string; productName: string; installments: number }) {
  const app = process.env.APP_URL!;
  const hook = `${app}/api/webhooks/pagbank`;
  const phone = brPhone(o.phone);
  const fullName = o.name && o.name.trim().includes(" ") ? o.name.trim() : undefined;
  const body = {
    reference_id: o.orderId,
    expiration_date: new Date(Date.now() + 2 * 3600_000).toISOString().replace(/\.\d{3}Z$/, "-00:00"),
    customer_modifiable: true,
    customer: { email: o.email, ...(fullName ? { name: fullName } : {}), ...(phone ? { phone } : {}) },
    items: [{ reference_id: "plan2027", name: o.productName, quantity: 1, unit_amount: o.amountCents }],
    payment_methods: [{ type: "CREDIT_CARD" }, { type: "PIX" }],
    payment_methods_configs: [{ type: "CREDIT_CARD", config_options: [{ option: "INSTALLMENTS_LIMIT", value: String(o.installments) }] }],
    soft_descriptor: "GOGETIT",
    redirect_url: `${app}/upgrade/done?o=${o.orderId}`,
    return_url: `${app}/upgrade`,
    notification_urls: [hook],
    payment_notification_urls: [hook],
  };
  const c = await call<PagbankCheckout>("/checkouts", { method: "POST", body: JSON.stringify(body), headers: { "x-idempotency-key": o.orderId } });
  const pay = c.links.find((l) => l.rel === "PAY")?.href;
  if (!pay) throw new Error("pagbank: no PAY link");
  return { id: c.id, url: pay };
}

export interface PagbankCharge { id: string; status: string; amount?: { value: number; summary?: { paid?: number } }; payment_method?: { type: string; installments?: number } }
export interface PagbankOrder { id: string; reference_id?: string; charges?: PagbankCharge[] }

export const getPagbankCheckout = (id: string) => call<PagbankCheckout & { reference_id?: string; orders?: { id: string }[] }>(`/checkouts/${id}`);
export const getPagbankOrder = (id: string) => call<PagbankOrder>(`/orders/${id}`);

/** x-authenticity-token = sha256_hex(`${token}-${rawBody}`) (raw body, untouched). */
export function pagbankSignatureValid(raw: string, header: string | null) {
  const token = (process.env.PAGBANK_TOKEN || "").trim();
  if (!token || !header) return false;
  const expected = Buffer.from(createHash("sha256").update(`${token}-${raw}`, "utf8").digest("hex"));
  const got = Buffer.from(header.trim().toLowerCase());
  return expected.length === got.length && timingSafeEqual(expected, got);
}

/** Refund (cancel) a charge, fully by default. PagBank then notifies the order with the charge CANCELED. */
export const refundPagbankCharge = (chargeId: string, amountCents: number) =>
  call<{ id: string; status: string }>(`/charges/${chargeId}/cancel`, { method: "POST", body: JSON.stringify({ amount: { value: amountCents } }) });
