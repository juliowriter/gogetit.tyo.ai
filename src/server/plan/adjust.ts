import { and, eq, gt } from "drizzle-orm";
import { db } from "../db";
import { goals, plans, tasks } from "../db/schema";
import { applyMove, buildPlan, type Move, type PlanOptions } from "@/domain/plan";
import { allocateDays } from "@/domain/schedule";
import { TASK_LIBRARY } from "@/content/tasks";
import { parseJson } from "@/lib/json";
import { addDays, localDay } from "@/lib/format";
import { buildDraft } from "./draft";
import type { IntakeAnswers, Level, Track } from "@/domain/types";
import type { User } from "../auth/session";

/** Re-run the engine with new options, persist goal states + capacity, and reschedule pending future tasks. */
async function rebuild(user: User, planId: number, opts: PlanOptions) {
  const [plan] = await db.select().from(plans).where(and(eq(plans.id, planId), eq(plans.userId, user.id)));
  if (!plan) throw new Error("no_plan");
  const answers = parseJson<IntakeAnswers>(plan.answers, { snapshot: {}, goals: [], perGoal: {} });
  const draft = buildDraft(answers, plan.edition, user.locale, opts);
  const gs = await db.select().from(goals).where(eq(goals.planId, plan.id));
  const today0 = localDay(user.timezone);
  // Keep the personalized (AI) wording of tasks we're about to reschedule.
  const prevTasks = await db.select({ templateId: tasks.templateId, title: tasks.title, minimum: tasks.minimum }).from(tasks)
    .where(and(eq(tasks.userId, user.id), gt(tasks.day, today0)));

  await db.transaction(async (tx) => {
    for (const pg of draft.plan.goals) {
      const row = gs.find((g) => g.track === pg.track);
      if (!row) continue;
      const dg = draft.goals.find((x) => x.track === pg.track)!;
      const levelsChanged = pg.track === "debt" || pg.track === "home"; // calculated copy depends on options
      await tx.update(goals).set({
        status: row.status === "done" ? "done" : pg.status, startQuarter: pg.startQuarter, level: pg.level, realism: pg.realism,
        reason: dg.realismLine, hours: pg.hours, money: pg.money, facts: pg.facts, ...(levelsChanged ? { levels: dg.levels } : {}),
      }).where(eq(goals.id, row.id));
    }
    await tx.update(plans).set({ capacity: draft.plan.capacity, options: opts }).where(eq(plans.id, plan.id));

    // Reschedule pending tasks after today across the (possibly changed) active goals.
    const today = localDay(user.timezone);
    await tx.delete(tasks).where(and(eq(tasks.userId, user.id), gt(tasks.day, today), eq(tasks.status, "pending")));
    const days = allocateDays(draft.plan.goals, 7);
    const used = new Map<Track, number>();
    const L = (t: { en: string; pt: string }) => t[user.locale];
    const rows = days.map((track, i) => {
      const lib = TASK_LIBRARY[track];
      const n = used.get(track) ?? 0;
      used.set(track, n + 1);
      const t = lib[n % lib.length];
      const prior = prevTasks.find((w) => w.templateId === t.id);
      return {
        userId: user.id, goalId: gs.find((g) => g.track === track)?.id ?? null, templateId: t.id, day: addDays(today, i + 1),
        type: t.type, title: prior?.title ?? L(t.title), minimum: prior?.minimum ?? L(t.minimum), minutes: t.minutes, tool: t.tool ?? null,
      };
    });
    if (rows.length) await tx.insert(tasks).values(rows);
  });
  return draft.plan;
}

export async function setGoalLevel(user: User, goalId: number, level: Level) {
  const [g] = await db.select().from(goals).where(and(eq(goals.id, goalId), eq(goals.userId, user.id)));
  if (!g) throw new Error("no_goal");
  const [plan] = await db.select().from(plans).where(eq(plans.id, g.planId));
  const opts = parseJson<PlanOptions>(plan.options, {});
  return rebuild(user, plan.id, { ...opts, levelOverrides: { ...opts.levelOverrides, [g.track]: level } });
}

export async function applyPlanMove(user: User, planId: number, move: Move) {
  const [plan] = await db.select().from(plans).where(and(eq(plans.id, planId), eq(plans.userId, user.id)));
  if (!plan) throw new Error("no_plan");
  const opts = parseJson<PlanOptions>(plan.options, {});
  const answers = parseJson<IntakeAnswers>(plan.answers, { snapshot: {}, goals: [], perGoal: {} });
  const current = buildPlan(answers, plan.edition, opts);
  return rebuild(user, plan.id, applyMove(current, move, opts));
}
