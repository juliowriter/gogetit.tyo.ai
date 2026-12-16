import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "./db";
import { goals, milestones, plans, users } from "./db/schema";
import { latestPlan } from "./plan/materialize";
import { writeFutureLetter } from "./ai/letter-writer";
import { parseJson } from "@/lib/json";
import { firstName } from "@/domain/invites";
import { trialDay } from "@/domain/offer-clock";
import { localDay } from "@/lib/format";
import { createMagicLink } from "./auth/magic";
import { PRIVATE_TRACKS } from "@/domain/journey";
import type { Level } from "@/domain/types";

/** Writes the future-self letter once (idempotent). Debt/home goals go in by title only: no amounts. */
export async function ensureFutureLetter(userId: number): Promise<string | null> {
  const plan = await latestPlan(userId);
  if (!plan) return null;
  if (plan.futureLetter) return plan.futureLetter;
  const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!u) return null;
  const gs = await db.select().from(goals).where(and(eq(goals.planId, plan.id), eq(goals.status, "active"))).orderBy(asc(goals.id));
  if (!gs.length) return null;
  const ms = await db.select().from(milestones).where(inArray(milestones.goalId, gs.map((g) => g.id))).orderBy(asc(milestones.quarter));
  const anchor = gs.find((g) => g.anchor) ?? gs[0];
  const letter = await writeFutureLetter({
    locale: u.locale === "pt" ? "pt" : "en",
    edition: u.edition,
    name: firstName(u.name) ?? "",
    theme: plan.theme,
    why: anchor.why,
    ifThen: anchor.ifThen,
    goals: gs.slice(0, 3).map((g) => {
      const priv = PRIVATE_TRACKS.includes(g.track);
      const levels = parseJson<Record<Level, string>>(g.levels, { floor: "", target: "", stretch: "" });
      return {
        title: g.title,
        anchor: !!g.anchor,
        private: priv,
        outcome: priv ? null : levels[g.level as Level] || null,
        milestones: priv ? [] : ms.filter((m) => m.goalId === g.id).map((m) => m.title).slice(0, 4),
      };
    }),
  });
  if (!letter) return null;
  await db.update(plans).set({ futureLetter: letter }).where(eq(plans.id, plan.id));
  return letter;
}

/** WhatsApp text: a short intro + the letter. */
export function letterMessage(locale: string, when: "day7" | "final", letter: string, link: string) {
  const pt = locale === "pt";
  const intro = when === "day7"
    ? (pt ? "Uma semana de plano. Uma carta do seu eu de 31 de dezembro de 2027:" : "One week in. A letter from you, on December 31, 2027:")
    : (pt ? "Hoje é 31 de dezembro de 2027. A carta do seu eu do futuro chegou na data certa:" : "It's December 31, 2027. The letter from your future self is right on time:");
  return `${intro}\n\n${letter}\n\n${link}`;
}

/**
 * Day 7 of the free week, after a check-in reply (window open): the letter, once.
 * Returns the message, or null when not due. Marks it sent.
 */
export async function day7LetterFor(user: typeof users.$inferSelect, now = new Date()): Promise<string | null> {
  const plan = await latestPlan(user.id);
  if (!plan?.futureLetter || plan.letterDay7At) return null;
  if (trialDay(localDay(user.timezone, plan.createdAt), localDay(user.timezone, now)) !== 7) return null;
  await db.update(plans).set({ letterDay7At: now }).where(eq(plans.id, plan.id));
  return letterMessage(user.locale, "day7", plan.futureLetter, await createMagicLink(user.id, "letter_day7", "/letter", 72));
}
