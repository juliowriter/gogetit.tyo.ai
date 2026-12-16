import type { Edition, IntakeAnswers, Track } from "@/domain/types";
import { CAPACITY } from "@/domain/rules";
import { SNAPSHOT } from "./snapshot";
import { obstacleQuestion, skeleton } from "./skeleton";
import { TRACK_CONTENT } from "./tracks";
import type { Option, Question } from "./types";

export type Step =
  | { id: string; type: "question"; section: "snapshot" | "goal"; track?: Track; anchor?: boolean; field: string; question: Question; inferred?: string }
  | { id: "goals"; type: "goals" }
  | { id: "anchor"; type: "anchor" }
  | { id: "name"; type: "name" }
  | { id: "build"; type: "build" };

/** Questions answered for supporting goals inside the intake (rest arrive on WhatsApp warm-up days). */
const SUPPORTING_FIELDS = ["now", "done", "obstacle"];

export function optionsFor(q: Question, edition: Edition): Option[] {
  const list = q.optionsByEdition?.[edition] ?? q.options ?? [];
  return list.filter((o) => !o.editions || o.editions.includes(edition));
}

/** Infer an answer from earlier answers; the UI asks "Sounds like X. Right?" instead of a full question. */
export function infer(track: Track, field: string, a: IntakeAnswers): string | undefined {
  const s = a.snapshot.situation;
  if (field === "now") {
    if (track === "job" && s === "unemployed") return "unemployed";
    if (track === "start_business" && a.perGoal.start_business?.specific?.idea_text) return "idea";
    if (track === "grow_business" && s !== "business_owner" && s !== "self_employed") return undefined;
  }
  return undefined;
}

/** Snapshot questions asked right after the goals (light, and used to infer answers). */
const EARLY_SNAPSHOT = ["situation"];
/** Sensitive ones go last, once the person has seen we're serious about their goal. */
const LATE_SNAPSHOT = ["money", "dependents"];

const snap = (ids: string[]): Step[] =>
  SNAPSHOT.filter((q) => ids.includes(q.id)).map((q) => ({ id: `snap.${q.id}`, type: "question" as const, section: "snapshot" as const, field: q.id, question: q }));

/**
 * Order: what they want first (goals, then that goal's questions), about their life after,
 * money and dependents last, each with a "why we ask / only you see this" note.
 */
export function buildSteps(a: IntakeAnswers, edition: Edition): Step[] {
  // Goals are picked on the first screen; the list only shows here when none came with the intake.
  const steps: Step[] = a.goals.length ? [] : [{ id: "goals", type: "goals" }];
  if (a.goals.length > 1) steps.push({ id: "anchor", type: "anchor" });
  steps.push(...snap(EARLY_SNAPSHOT));

  const anchor = a.anchor ?? a.goals[0];
  const ordered = anchor ? [anchor, ...a.goals.filter((g) => g !== anchor)] : [];
  ordered.slice(0, CAPACITY.maxActiveGoals).forEach((track, i) => {
    const isAnchor = i === 0;
    // Track-specific questions first ("what role?"), then the six-question skeleton, then the obstacle.
    const qs = [...TRACK_CONTENT[track].specific, ...skeleton(track), obstacleQuestion(track)]
      .filter((q) => isAnchor || SUPPORTING_FIELDS.includes(q.id) || (track === "other" && q.id === "freeText"))
      .filter((q) => !(q.id === "work_auth" && edition !== "us"))
      .filter((q) => q.kind !== "single" && q.kind !== "multi" ? true : optionsFor(q, edition).length > 0);
    for (const q of qs) {
      const isSpecific = TRACK_CONTENT[track].specific.some((s) => s.id === q.id);
      const field = isSpecific ? `specific.${q.id}` : q.id;
      steps.push({ id: `g.${track}.${field}`, type: "question", section: "goal", track, anchor: isAnchor, field, question: q, inferred: infer(track, q.id, a) });
    }
  });
  steps.push(...snap(SNAPSHOT.map((q) => q.id).filter((id) => !EARLY_SNAPSHOT.includes(id) && !LATE_SNAPSHOT.includes(id))));
  steps.push(...snap(LATE_SNAPSHOT));
  steps.push({ id: "name", type: "name" });
  steps.push({ id: "build", type: "build" });
  return steps;
}

export function getAnswer(a: IntakeAnswers, step: Step): unknown {
  if (step.type !== "question") return undefined;
  if (step.section === "snapshot") return (a.snapshot as Record<string, unknown>)[step.field];
  const g = a.perGoal[step.track!] ?? {};
  if (step.field.startsWith("specific.")) return g.specific?.[step.field.slice(9)];
  return (g as Record<string, unknown>)[step.field];
}

export function setAnswer(a: IntakeAnswers, step: Step, value: unknown): IntakeAnswers {
  if (step.type !== "question") return a;
  if (step.section === "snapshot") return { ...a, snapshot: { ...a.snapshot, [step.field]: value } };
  const t = step.track!;
  const g = { ...(a.perGoal[t] ?? {}) };
  if (step.field.startsWith("specific.")) g.specific = { ...(g.specific ?? {}), [step.field.slice(9)]: value as string };
  else (g as Record<string, unknown>)[step.field] = value;
  return { ...a, perGoal: { ...a.perGoal, [t]: g } };
}

export const emptyAnswers = (): IntakeAnswers => ({ snapshot: {}, goals: [], perGoal: {} });
