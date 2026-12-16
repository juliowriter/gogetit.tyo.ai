import { desc, eq } from "drizzle-orm";
import { db } from "../db";
import { goals, intakeSessions, milestones, offers, plans, tasks } from "../db/schema";
import { buildDraft, type Draft } from "./draft";
import { cachedDraft } from "./prepare";
import { addDays, localDay } from "@/lib/format";
import { offerExpiry } from "@/domain/offer-clock";
import { milestonesFrom, startContext } from "@/domain/start";
import type { IntakeState } from "../intake";


/** Turn the intake (+ cached AI draft) into plan/goals/milestones/tasks rows. Returns plan id. */
export async function materializePlan(userId: number, phone: string, intake: IntakeState, tz: string): Promise<number> {
  const draft: Draft = (await cachedDraft(intake.id)) ?? buildDraft(intake.answers, intake.edition, intake.locale);
  const today = localDay(tz);
  const ctx = startContext(today);

  return db.transaction(async (tx) => {
    const [p] = await tx.insert(plans).values({
      userId, intakeId: intake.id, edition: intake.edition, theme: draft.theme,
      capacity: draft.plan.capacity, answers: intake.answers, options: null,
    }).$returningId();

    const goalIds = new Map<string, number>();
    for (const g of draft.goals) {
      const pg = draft.plan.goals.find((x) => x.track === g.track)!;
      const [row] = await tx.insert(goals).values({
        planId: p.id, userId, track: g.track, anchor: pg.anchor ? 1 : 0, status: pg.status, startQuarter: Math.max(pg.startQuarter, ctx.startQuarter),
        level: pg.level, title: g.title, levels: g.levels, hours: pg.hours, money: pg.money, realism: pg.realism,
        reason: g.realismLine, facts: pg.facts, why: g.why ?? null, whyAudio: g.whyAudio ?? null, obstacle: g.obstacle ?? null, ifThen: g.ifThen ?? null,
        // Money/debt/home goals are private by default
        isPublic: ["debt", "home"].includes(g.track) ? 0 : 1,
      }).$returningId();
      goalIds.set(g.track, row.id);
      // One milestone per remaining quarter (late starters and later goals keep the first steps and the finish line).
      const ms = milestonesFrom(g.milestones, Math.max(pg.startQuarter, ctx.startQuarter));
      if (ms.length) await tx.insert(milestones).values(ms.map((m) => ({ goalId: row.id, quarter: m.quarter, title: m.item })));
    }

    const all = [draft.firstTask, ...draft.week];
    await tx.insert(tasks).values(all.map((t) => ({
      userId, goalId: goalIds.get(t.track) ?? null, templateId: t.templateId, day: addDays(today, t.offset),
      type: t.type, title: t.title, minimum: t.minimum, minutes: t.minutes, tool: t.tool ?? null,
    })));

    await tx.update(intakeSessions).set({ userId }).where(eq(intakeSessions.id, intake.id));
    // Offer deadline: Founding Class (end of Jan 1, local) or the end of the 7-day free week. Per phone, never restarts.
    const now = new Date();
    await tx.insert(offers).ignore().values({ phone, userId, startsAt: now, expiresAt: offerExpiry(now, tz).expiresAt });
    return p.id;
  });
}

export async function latestPlan(userId: number) {
  const [p] = await db.select().from(plans).where(eq(plans.userId, userId)).orderBy(desc(plans.id)).limit(1);
  return p ?? null;
}
