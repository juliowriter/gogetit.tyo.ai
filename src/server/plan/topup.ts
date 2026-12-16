import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "../db";
import { goals, tasks } from "../db/schema";
import { latestPlan } from "./materialize";
import { buildDraft } from "./draft";
import { allocateDays, nextWeekLoad } from "@/domain/schedule";
import { REPLAN } from "@/domain/rules";
import { TASK_LIBRARY } from "@/content/tasks";
import { parseJson } from "@/lib/json";
import { addDays, localDay } from "@/lib/format";
import type { PlanOptions } from "@/domain/plan";
import type { IntakeAnswers, Track } from "@/domain/types";
import type { User } from "../auth/session";

/** Quarter of the plan year (anything before 2027 counts as Q1). */
export const planQuarter = (day: string) => (day < "2027-01-01" ? 1 : Math.min(4, Math.floor((Number(day.slice(5, 7)) - 1) / 3) + 1));

/**
 * Weekly re-plan for paid users: when fewer than 3 future days are scheduled, add the next 7.
 * Last week's completion decides the load: < 50% → lighter (2 rest days), > 90% → stretch (next, longer tasks).
 */
export async function topUpWeek(user: User): Promise<number> {
  const today = localDay(user.timezone);
  const [{ last } = { last: null }] = await db.select({ last: sql<string | null>`MAX(${tasks.day})` }).from(tasks).where(eq(tasks.userId, user.id));
  if (last && last >= addDays(today, 3)) return 0;
  const plan = await latestPlan(user.id);
  if (!plan) return 0;

  const past = await db.select({ status: tasks.status }).from(tasks).where(and(eq(tasks.userId, user.id), gte(tasks.day, addDays(today, -7)), lt(tasks.day, today)));
  const rate = past.length ? past.filter((t) => t.status === "done" || t.status === "partial").length / past.length : 1;
  const load = nextWeekLoad(rate, REPLAN.lighterBelow, REPLAN.stretchAbove);

  const answers = parseJson<IntakeAnswers>(plan.answers, { snapshot: {}, goals: [], perGoal: {} });
  const opts = parseJson<PlanOptions>(plan.options, {});
  const draft = buildDraft(answers, plan.edition, user.locale, opts);
  const start = last && last >= today ? addDays(last, 1) : addDays(today, 1);
  const days = allocateDays(draft.plan.goals, 7, planQuarter(start));
  const gs = await db.select({ id: goals.id, track: goals.track, status: goals.status }).from(goals).where(eq(goals.planId, plan.id));

  // Continue each track's library where it left off.
  const counts = await db.select({ goalId: tasks.goalId, n: sql<number>`COUNT(*)` }).from(tasks).where(eq(tasks.userId, user.id)).groupBy(tasks.goalId);
  const used = new Map<Track, number>();
  for (const g of gs) used.set(g.track as Track, Number(counts.find((c) => c.goalId === g.id)?.n ?? 0));

  const rows = days.flatMap((track, i) => {
    if (load === "lighter" && (i === 2 || i === 5)) return []; // rest days
    const g = gs.find((x) => x.track === track && x.status !== "done" && x.status !== "dropped");
    if (!g) return [];
    const lib = TASK_LIBRARY[track];
    const n = (used.get(track) ?? 0) + (load === "stretch" ? 1 : 0);
    used.set(track, n + 1);
    const t = lib[n % lib.length];
    return [{
      userId: user.id, goalId: g.id, templateId: t.id, day: addDays(start, i), type: t.type,
      title: t.title[user.locale], minimum: t.minimum[user.locale], minutes: t.minutes, tool: t.tool ?? null,
    }];
  });
  if (rows.length) await db.insert(tasks).values(rows).onDuplicateKeyUpdate({ set: { day: sql`day` } });
  return rows.length;
}
