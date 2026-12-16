// Dev only: simulate free-week day 7 for a test user and reply "1" (done) on WhatsApp.
// Expect: the done reply (+ a win line), the future-self letter, then the day-7 upgrade ask.
// Usage: npx tsx --env-file=.env scripts/dev/sim-day7.ts +12025550143
import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "@/server/db";
import { messagesLog, plans, tasks, users } from "@/server/db/schema";
import { handleInbound } from "@/server/messaging/inbound";
import { ensureFutureLetter } from "@/server/letter";
import { addDays, localDay } from "@/lib/format";

async function main() {
  if (process.env.APP_ENV !== "dev") throw new Error("dev only");
  const phone = process.argv[2];
  const [u] = await db.select().from(users).where(eq(users.phone, phone));
  if (!u) throw new Error("no user");
  const [plan] = await db.select().from(plans).where(eq(plans.userId, u.id)).orderBy(desc(plans.id)).limit(1);
  const today = localDay(u.timezone);
  // Plan made 6 days ago → today is day 7. Two done days before today → 3 in a row after this reply.
  await db.update(plans).set({ createdAt: new Date(Date.now() - 6 * 86_400_000), letterDay7At: null }).where(eq(plans.id, plan.id));
  await db.update(users).set({ waLastInboundAt: new Date() }).where(eq(users.id, u.id));
  const mine = await db.select().from(tasks).where(eq(tasks.userId, u.id)).orderBy(tasks.day);
  for (const [i, d] of [addDays(today, -2), addDays(today, -1), today].entries()) {
    const t = mine.find((x) => x.day === d) ?? mine[mine.length - 1 - i];
    if (!t) continue;
    await db.update(tasks).set({ day: d, status: d === today ? "pending" : "done", doneAt: d === today ? null : new Date() }).where(eq(tasks.id, t.id)).catch(() => {});
  }
  await ensureFutureLetter(u.id);
  const since = new Date(Date.now() - 1000);
  await handleInbound({ from: phone, channel: "whatsapp", body: "1" });
  const out = await db.select({ template: messagesLog.template, body: messagesLog.body }).from(messagesLog)
    .where(and(eq(messagesLog.userId, u.id), gt(messagesLog.createdAt, since), eq(messagesLog.direction, "out")));
  for (const m of out) console.log(`--- ${m.template}\n${m.body}\n`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
