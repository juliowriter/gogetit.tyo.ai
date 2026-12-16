import Stripe from "stripe";

let client: Stripe | null = null;
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY missing");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY, { maxNetworkRetries: 2, timeout: 20_000 });
  return client;
}

export async function createStripeCheckout(o: {
  orderId: string; userId: number; amountCents: number; currency: string; email: string; phone: string; locale: "en" | "pt"; productName: string;
}) {
  const app = process.env.APP_URL!;
  // One payment, no installments. Brazil (BRL) can also pay with PIX when the account allows it; else card only.
  const brl = o.currency.toLowerCase() === "brl";
  const create = (methods: Stripe.Checkout.SessionCreateParams.PaymentMethodType[]) => stripe().checkout.sessions.create({
    mode: "payment",
    payment_method_types: methods, // Apple/Google Pay still show via card
    client_reference_id: o.orderId,
    customer_email: o.email,
    customer_creation: "always",
    locale: o.locale === "pt" ? "pt-BR" : "en",
    line_items: [{ quantity: 1, price_data: { currency: o.currency.toLowerCase(), unit_amount: o.amountCents, product_data: { name: o.productName } } }],
    metadata: { orderId: o.orderId, userId: String(o.userId), phone: o.phone, app: "plan2027" },
    payment_intent_data: { metadata: { orderId: o.orderId, app: "plan2027" }, statement_descriptor_suffix: "PLAN 2027" },
    success_url: `${app}/upgrade/done?o=${o.orderId}`,
    cancel_url: `${app}/upgrade`,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 2,
  }, { idempotencyKey: `checkout-${o.orderId}-${methods.join("-")}` });
  let session: Stripe.Checkout.Session;
  try {
    session = await create(brl ? ["card", "pix"] : ["card"]);
  } catch (e) {
    if (!brl) throw e;
    console.error("[stripe] PIX unavailable, card only:", e instanceof Error ? e.message : e);
    session = await create(["card"]);
  }
  return { id: session.id, url: session.url! };
}

export function verifyStripeEvent(raw: string, signature: string | null) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signature) throw new Error("missing stripe webhook secret/signature");
  return stripe().webhooks.constructEvent(raw, signature, secret);
}
