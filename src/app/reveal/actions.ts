"use server";

import { validTz } from "@/server/users";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { goals, milestones, pages, plans, tasks, users } from "@/server/db/schema";
import { sessionOrThrow } from "@/server/auth/require";
import { applyPlanMove, setGoalLevel } from "@/server/plan/adjust";
import { latestPlan } from "@/server/plan/materialize";
import { newSlug } from "@/server/ids";
import { track } from "@/server/events";
import { claimWin } from "@/server/wins";
import { currentStreak } from "@/server/plan/streak";
import { localDay } from "@/lib/format";
import type { WinId } from "@/domain/wins";

export async function chooseLevelAction(goalId: number, level: "floor" | "target" | "stretch") {
  const s = await sessionOrThrow();
  const lv = z.enum(["floor", "target", "stretch"]).parse(level);
  const plan = await setGoalLevel(s.user, z.number().int().parse(goalId), lv);
  return { capacity: plan.capacity, goals: plan.goals.map((g) => ({ track: g.track, realism: g.realism, level: g.level, status: g.status, startQuarter: g.startQuarter })) };
}

export async function moveAction(move: "sequence" | "shrink" | "stack" | "add_capacity") {
  const s = await sessionOrThrow();
  const plan = await latestPlan(s.user.id);
  if (!plan) throw new Error("no_plan");
  const m = z.enum(["sequence", "shrink", "stack", "add_capacity"]).parse(move);
  const p = await applyPlanMove(s.user, plan.id, m);
  track("plan_move", { userId: s.user.id, edition: s.user.edition, props: { move: m, pct: p.capacity.pct } });
  return { ok: true };
}

/** Mark a task done/partial/skipped (+ optional note: tracked number, reflection, what got in the way). */
export async function completeTaskAction(taskId: number, status: "done" | "partial" | "skipped", note?: string, from: "reveal" | "app" = "app") {
  const s = await sessionOrThrow();
  const st = z.enum(["done", "partial", "skipped"]).parse(status);
  const [t] = await db.select().from(tasks).where(and(eq(tasks.id, z.number().int().parse(taskId)), eq(tasks.userId, s.user.id)));
  if (!t) throw new Error("no_task");
  await db.update(tasks).set({ status: st, note: note?.slice(0, 500) || null, doneAt: st === "skipped" ? null : new Date() }).where(eq(tasks.id, t.id));
  const plan = await latestPlan(s.user.id);
  if (plan && !plan.firstTaskDoneAt && st !== "skipped") {
    await db.update(plans).set({ firstTaskDoneAt: new Date() }).where(eq(plans.id, plan.id));
    track("first_task_done", { userId: s.user.id, edition: s.user.edition });
  }
  track("task_checkin", { userId: s.user.id, edition: s.user.edition, props: { status: st, type: t.type } });
  // Win moments (not inside the reveal, which has its own celebration).
  let win: WinId | null = null;
  if (st !== "skipped" && from === "app") {
    const streak = await currentStreak(s.user.id, localDay(s.user.timezone));
    win = await claimWin(s.user, { firstStep: true, streak, milestoneDone: false }).catch(() => null);
  }
  return { ok: true, win };
}

export async function signPlanAction(dailyTime: string, timezone?: string) {
  const s = await sessionOrThrow();
  const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).parse(dailyTime);
  const tz = timezone ? validTz(timezone.slice(0, 64), s.user.edition) : s.user.timezone;
  const plan = await latestPlan(s.user.id);
  if (!plan) throw new Error("no_plan");
  await db.update(plans).set({ signedAt: plan.signedAt ?? new Date() }).where(eq(plans.id, plan.id));
  await db.update(users).set({ dailyTime: time, timezone: tz }).where(eq(users.id, s.user.id));
  track("plan_signed", { userId: s.user.id, edition: s.user.edition, props: { dailyTime: time } });
  // The future-self letter is written in the background (never blocks the signing moment).
  const { enqueue } = await import("@/worker/queue");
  await enqueue("letter.write", { userId: s.user.id }, new Date(), `letter:write:${plan.id}`).catch((e) => console.error("[letter.write]", e));
  return { ok: true };
}

/** Create/update the public My 2027 page with the chosen public goals. Returns the slug. */
export async function publishPageAction(publicGoalIds: number[]) {
  const s = await sessionOrThrow();
  const ids = z.array(z.number().int()).max(10).parse(publicGoalIds);
  const plan = await latestPlan(s.user.id);
  if (!plan) throw new Error("no_plan");
  const gs = await db.select({ id: goals.id }).from(goals).where(eq(goals.planId, plan.id));
  for (const g of gs) await db.update(goals).set({ isPublic: ids.includes(g.id) ? 1 : 0 }).where(eq(goals.id, g.id));
  const [existing] = await db.select().from(pages).where(eq(pages.userId, s.user.id));
  if (existing) return { slug: existing.slug };
  for (let i = 0; i < 3; i++) {
    const slug = newSlug(10);
    try {
      await db.insert(pages).values({ userId: s.user.id, slug, displayName: s.user.name });
      track("page_published", { userId: s.user.id, edition: s.user.edition });
      return { slug };
    } catch { /* slug collision: retry */ }
  }
  throw new Error("slug");
}

/** Mark a milestone (flag) done or not done. The first one done is a win. */
export async function toggleMilestoneAction(milestoneId: number, done: boolean) {
  const s = await sessionOrThrow();
  const id = z.number().int().parse(milestoneId);
  const [row] = await db.select({ m: milestones, g: goals }).from(milestones).innerJoin(goals, eq(goals.id, milestones.goalId))
    .where(and(eq(milestones.id, id), eq(goals.userId, s.user.id))).limit(1);
  if (!row) throw new Error("no_milestone");
  await db.update(milestones).set({ doneAt: done ? row.m.doneAt ?? new Date() : null }).where(eq(milestones.id, id));
  track("milestone_toggle", { userId: s.user.id, edition: s.user.edition, props: { done, quarter: row.m.quarter } });
  const win = done ? await claimWin(s.user, { firstStep: false, streak: 0, milestoneDone: true }).catch(() => null) : null;
  return { ok: true, win };
}
