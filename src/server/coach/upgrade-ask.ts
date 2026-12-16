import { and, eq, gt, inArray, like, sql } from "drizzle-orm";
import { db } from "../db";
import { goals, messagesLog, offers, plans, tasks, users } from "../db/schema";
import { hasCoach } from "../payments/orders";
import { createMagicLink } from "../auth/magic";
import { track } from "../events";
import { localDay } from "@/lib/format";
import { isFoundingOffer, trialDay, upgradeAskDay } from "@/domain/offer-clock";
import { offerActive } from "@/domain/pricing";
import { benefitsFor } from "@/domain/offer";
import { firstName } from "@/domain/invites";
import { BENEFITS } from "@/content/benefits";
import { COACH } from "@/content/coach-messages";
import type { Track } from "@/domain/types";

type User = typeof users.$inferSelect;

/**
 * After a check-in reply (so WhatsApp's 24h window is open): on days 5–7 of the free week, an unpaid person
 * gets one personal upgrade message. Returns the message text, or null when none is due.
 */
export async function upgradeAskFor(user: User, checkIn: "done" | "partial" | "skipped", now = new Date()): Promise<{ day: 5 | 6 | 7; body: string } | null> {
  const [plan] = await db.select({ createdAt: plans.createdAt }).from(plans).where(eq(plans.userId, user.id)).limit(1);
  if (!plan) return null;
  const day = trialDay(localDay(user.timezone, plan.createdAt), localDay(user.timezone, now));
  if (day < 5 || day > 7) return null;
  const [asked] = await db.select({ n: sql<number>`count(*)` }).from(messagesLog)
    .where(and(eq(messagesLog.userId, user.id), like(messagesLog.template, "upgrade_ask%"), gt(messagesLog.createdAt, new Date(now.getTime() - 20 * 3600_000))));
  const due = upgradeAskDay({ day, checkIn, paid: await hasCoach(user.id), askedToday: Number(asked?.n) > 0 });
  if (!due) return null;

  const gs = await db.select({ track: goals.track, anchor: goals.anchor, why: goals.why }).from(goals).where(and(eq(goals.userId, user.id), eq(goals.status, "active")));
  const anchor = gs.find((g) => g.anchor) ?? gs[0];
  const why = anchor?.why?.trim().replace(/\s+/g, " ").replace(/[\s.!?…]+$/u, "") || null;
  const ids = benefitsFor({ tracks: gs.map((g) => g.track as Track), anchor: anchor?.track as Track | undefined, edition: user.edition, offerActive: false });
  const goalBenefit = ids.find((id) => !["coach", "voice", "replan", "accountability", "founding"].includes(id));
  const [done] = await db.select({ n: sql<number>`count(*)` }).from(tasks).where(and(eq(tasks.userId, user.id), inArray(tasks.status, ["done", "partial"])));
  const [offer] = await db.select({ expiresAt: offers.expiresAt }).from(offers).where(eq(offers.phone, user.phone)).limit(1);

  const body = COACH.ask(user.locale, due, {
    name: firstName(user.name) ?? "",
    doneDays: Number(done?.n) || 0,
    why: why && why.length > 90 ? `${why.slice(0, 87)}…` : why,
    outcome: goalBenefit ? BENEFITS[goalBenefit].short[user.locale] : null,
    founding: offerActive(offer?.expiresAt, now) && isFoundingOffer(offer?.expiresAt),
    link: await createMagicLink(user.id, `upgrade_ask_${due}`, `/upgrade?from=day${due}`, 48),
  });
  track("upgrade_ask_sent", { userId: user.id, edition: user.edition, props: { day: due } });
  return { day: due, body };
}
