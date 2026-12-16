import { asc, eq, inArray } from "drizzle-orm";
import { db } from "./db";
import { goals, milestones, pages, users } from "./db/schema";
import { latestPlan } from "./plan/materialize";
import { parseJson } from "@/lib/json";
import { localDay } from "@/lib/format";
import { firstName } from "@/domain/invites";
import { isPublicGoal, yearFraction, type JourneyData } from "@/domain/journey";
import { TRACK_CONTENT } from "@/content/tracks";
import type { Level, Track } from "@/domain/types";

/**
 * The Journey for one person. "owner" = all active goals + their why.
 * "public" = public goals only, never debt/home, never the why.
 */
export async function journeyFor(userId: number, viewer: "owner" | "public"): Promise<JourneyData | null> {
  const [u] = await db.select({ name: users.name, timezone: users.timezone, displayName: pages.displayName })
    .from(users).leftJoin(pages, eq(pages.userId, users.id)).where(eq(users.id, userId)).limit(1);
  if (!u) return null;
  const plan = await latestPlan(userId);
  if (!plan) return null;
  const gs = (await db.select().from(goals).where(eq(goals.planId, plan.id)).orderBy(asc(goals.id)))
    .filter((g) => g.status === "active" || g.status === "done")
    .filter((g) => viewer === "owner" || isPublicGoal({ track: g.track, isPublic: g.isPublic }));
  // Anchor first: it owns the summit.
  gs.sort((a, b) => Number(b.anchor) - Number(a.anchor));
  const ms = gs.length ? await db.select().from(milestones).where(inArray(milestones.goalId, gs.map((g) => g.id))).orderBy(asc(milestones.quarter)) : [];
  const anchor = gs.find((g) => g.anchor) ?? gs[0];
  const why = viewer === "owner" ? anchor?.why?.trim().replace(/\s+/g, " ") || null : undefined;
  return {
    name: firstName(u.displayName || u.name) ?? "",
    theme: plan.theme ?? "",
    // Before 2027 (December head start) the climber waits at the base.
    today: yearFraction(localDay(u.timezone)) ?? 0,
    why: why && why.length > 220 ? `${why.slice(0, 217)}…` : why,
    goals: gs.slice(0, 3).map((g) => {
      const levels = parseJson<Record<Level, string>>(g.levels, { floor: "", target: "", stretch: "" });
      return {
        id: g.id,
        track: g.track,
        icon: TRACK_CONTENT[g.track as Track]?.card.icon ?? "track-other",
        title: g.title,
        anchor: !!g.anchor,
        outcome: levels[g.level as Level] || g.title,
        milestones: ms.filter((m) => m.goalId === g.id).map((m) => ({ quarter: m.quarter, title: m.title, done: !!m.doneAt })),
      };
    }),
  };
}
