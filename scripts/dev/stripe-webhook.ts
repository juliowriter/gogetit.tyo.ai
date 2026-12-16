/**
 * Simulate a paid Stripe Checkout for the latest order of a phone (dev only): sends a correctly signed
 * checkout.session.completed to our webhook. Usage: npx tsx --env-file=.env scripts/dev/stripe-webhook.ts [+12025550143]
 */
import { createHmac } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { orders, users } from "@/server/db/schema";

async function main() {
  if (process.env.APP_ENV === "prod") throw new Error("dev only");
  const phone = process.argv[2] || "+12025550143";
  const [u] = await db.select().from(users).where(eq(users.phone, phone));
  const [o] = await db.select().from(orders).where(eq(orders.userId, u.id)).orderBy(desc(orders.createdAt)).limit(1);
  const payload = JSON.stringify({
    id: `evt_sim_${Date.now()}`, object: "event", type: "checkout.session.completed", created: Math.floor(Date.now() / 1000),
    data: { object: { id: o.providerRef, object: "checkout.session", payment_status: "paid", status: "complete", amount_total: o.amountCents, payment_intent: "pi_sim", metadata: { orderId: o.id, app: "plan2027" } } },
  });
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", process.env.STRIPE_WEBHOOK_SECRET!).update(`${t}.${payload}`).digest("hex");
  const r = await fetch(`${process.env.APP_URL}/api/webhooks/stripe`, { method: "POST", headers: { "content-type": "application/json", "stripe-signature": `t=${t},v1=${sig}` }, body: payload });
  console.log(o.id, r.status, await r.text());
  process.exit(0);
}
main();
