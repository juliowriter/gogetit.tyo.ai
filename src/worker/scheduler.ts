import { and, eq, gt, inArray, isNotNull, isNull, lt } from "drizzle-orm";
import { db } from "@/server/db";
import { entitlements, offers, plans, tasks, users } from "@/server/db/schema";
import { addDays, localDay, localTime, minutesBetween } from "@/lib/format";
import { topUpWeek } from "@/server/plan/topup";
import { batchSettings } from "@/server/invites";
import { enqueue } from "./queue";

const DAILY_WINDOW_MIN = 180; // late worker still sends within 3h of the chosen time
const CHECKIN_WINDOW_MIN = 120;
export const checkinTimeFor = (dailyTime: string) => (dailyTime >= "17:00" ? "21:30" : "20:00");
const quiet = (hhmm: string) => hhmm >= "21:30" || hhmm < "08:00";

/** Offer reminder stage due for the hours left (3 reminders inside the 24h window). */
export function offerStageDue(hoursLeft: number, sent: number): number | null {
  const stage = hoursLeft <= 1.5 ? 3 : hoursLeft <= 6 ? 2 : hoursLeft <= 18 ? 1 : 0;
  return stage > sent ? stage : null;
}

/** Runs every tick: turns wall-clock rules into idempotent jobs (dedupe keys). */
export async function schedule(now = new Date()) {
  // Daily task + evening check-in. Candidate days cover every timezone (UTC-12…+14).
  const utc = now.toISOString().slice(0, 10);
  const rows = await db.select({ t: tasks, u: users }).from(tasks).innerJoin(users, eq(users.id, tasks.userId))
    .where(and(inArray(tasks.day, [addDays(utc, -1), utc, addDays(utc, 1)]), eq(users.waOptIn, 1), isNotNull(users.dailyTime), isNull(users.deletedAt)));
  for (const { t, u } of rows) {
    if (t.day !== localDay(u.timezone, now)) continue;
    const hhmm = localTime(u.timezone, now);
    const sinceDaily = minutesBetween(u.dailyTime!, hhmm);
    if (!t.sentAt && t.status === "pending" && sinceDaily >= 0 && sinceDaily <= DAILY_WINDOW_MIN) {
      await enqueue("daily.send", { taskId: t.id }, now, `daily:${t.id}`);
    }
    const sinceCheckin = minutesBetween(checkinTimeFor(u.dailyTime!), hhmm);
    if (t.sentAt && t.status === "pending" && !t.checkinSentAt && sinceCheckin >= 0 && sinceCheckin <= CHECKIN_WINDOW_MIN) {
      await enqueue("checkin.send", { taskId: t.id }, now, `checkin:${t.id}`);
    }
  }

  // 24h offer reminders (never at night in the buyer's timezone).
  const open = await db.select({ o: offers, u: users }).from(offers).innerJoin(users, eq(users.phone, offers.phone))
    .where(and(gt(offers.expiresAt, now), lt(offers.remindersSent, 3), eq(users.waOptIn, 1)));
  for (const { o, u } of open) {
    const stage = offerStageDue((o.expiresAt.getTime() - now.getTime()) / 3600_000, o.remindersSent);
    if (stage && !quiet(localTime(u.timezone, now))) await enqueue("offer.remind", { phone: o.phone, stage }, now, `offer:${o.phone}:${stage}`);
  }

  // Daily invite batch at the admin-set time (dedupe per local day; a late worker still releases within 3h).
  const b = await batchSettings();
  const sinceBatch = minutesBetween(b.time, localTime(b.timezone, now));
  if (b.size > 0 && sinceBatch >= 0 && sinceBatch <= 180) {
    await enqueue("invites.release", { size: b.size }, now, `invites:${localDay(b.timezone, now)}`);
  }

  // Jan 1, 2027 (local), from their daily time: kickoff for people who started in December (inside the free 24h window only).
  const utcNow = now.toISOString().slice(0, 10);
  if (utcNow >= "2026-12-31" && utcNow <= "2027-01-02") {
    const early = await db.select({ u: users, p: plans }).from(plans).innerJoin(users, eq(users.id, plans.userId))
      .where(and(lt(plans.createdAt, new Date("2026-12-31T00:00:00Z")), eq(users.waOptIn, 1), isNotNull(users.dailyTime), isNull(users.deletedAt)));
    for (const { u } of early) {
      if (localDay(u.timezone, now) !== "2027-01-01") continue;
      const since = minutesBetween(u.dailyTime!, localTime(u.timezone, now));
      if (since >= -30 && since <= DAILY_WINDOW_MIN) await enqueue("kickoff.send", { userId: u.id }, now, `kickoff:${u.id}`);
    }
  }

  // Dec 31, 2027 (local), 9:00–12:00: the future-self letter.
  const utcDay = now.toISOString().slice(0, 10);
  if (utcDay >= "2027-12-30" && utcDay <= "2028-01-01" && now.getUTCMinutes() % 10 === 0) {
    const rows = await db.select({ u: users, p: plans }).from(plans).innerJoin(users, eq(users.id, plans.userId))
      .where(and(isNotNull(plans.futureLetter), isNull(plans.letterFinalAt), eq(users.waOptIn, 1), isNull(users.deletedAt)));
    for (const { u } of rows) {
      const hhmm = localTime(u.timezone, now);
      if (localDay(u.timezone, now) === "2027-12-31" && hhmm >= "09:00" && hhmm < "12:00") await enqueue("letter.send", { userId: u.id }, now, `letter:final:${u.id}`);
    }
  }

  // Hourly: weekly re-plan top-up for paid users; template approval sync.
  if (now.getUTCMinutes() === 7) {
    const paid = await db.selectDistinct({ u: users }).from(entitlements).innerJoin(users, eq(users.id, entitlements.userId))
      .where(and(eq(entitlements.kind, "coach"), isNull(entitlements.revokedAt), gt(entitlements.endsAt, now), isNull(users.deletedAt)));
    for (const { u } of paid) await topUpWeek(u).catch((e) => console.error("[topup]", u.id, e));
  }
  if (now.getUTCMinutes() % 15 === 0) await enqueue("templates.sync", {}, now, `tplsync:${now.toISOString().slice(0, 16)}`);
}
