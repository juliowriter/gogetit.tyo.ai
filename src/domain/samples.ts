import type { Edition, Track } from "./types";

/**
 * The free "first taste" of the paid result, per goal. Numbers come from the plan's money math (rules decide);
 * the AI only writes the words (resume summary, website copy, the assistant's reply).
 */
export interface Sample {
  job?: { headline: string; summary: string; skills: string[] };
  business?: { name: string; headline: string; subhead: string; cta: string; question: string; answer: string };
  debt?: { freeMonth: string | null; monthly: number; months: number | null; renegotiate: boolean; script: string };
  home?: { readyMonth: string | null; monthly: number; downGoal: number; saved: number };
}

/** "YYYY-MM" a whole number of months after a local day; null when not reachable (Infinity) or over 30 years. */
export function monthAfter(today: string, months: number): string | null {
  if (!Number.isFinite(months) || months < 0 || months > 360) return null;
  const y = +today.slice(0, 4), m = +today.slice(5, 7) - 1 + Math.ceil(months);
  return `${y + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
}

/** Deterministic parts from the plan (facts + money levels). */
export function moneySamples(goals: { track: Track; money?: Record<string, number>; facts: Record<string, number | string> }[], today: string): Pick<Sample, "debt" | "home"> {
  const out: Pick<Sample, "debt" | "home"> = {};
  const d = goals.find((g) => g.track === "debt");
  if (d) {
    const months = Number(d.facts.monthsTarget);
    out.debt = {
      freeMonth: monthAfter(today, months), monthly: Number(d.money?.target ?? 0),
      months: Number.isFinite(months) ? Math.ceil(months) : null, renegotiate: Number(d.facts.renegotiate) === 1, script: "",
    };
  }
  const h = goals.find((g) => g.track === "home");
  if (h) {
    out.home = {
      readyMonth: monthAfter(today, Number(h.facts.monthsTarget)), monthly: Number(h.money?.target ?? 0),
      downGoal: Number(h.facts.downGoal ?? 0), saved: Number(h.facts.saved ?? 0),
    };
  }
  return out;
}

/** Plain fallback when the AI is unavailable: still something real to show. */
export function fallbackScript(edition: Edition, locale: "en" | "pt"): string {
  if (locale === "pt") return "Oi, meu nome é ___. Sou cliente há ___ e quero continuar pagando em dia. Vocês conseguem reduzir minha taxa de juros ou me oferecer um acordo com parcelas menores? Qual é a melhor opção que você pode fazer hoje?";
  return edition === "br"
    ? "Hi, my name is ___. I've been a customer for ___ and I want to keep paying on time. Can you lower my interest rate or offer a deal with smaller payments? What's the best you can do today?"
    : "Hi, my name is ___. I've been a customer for ___ years and I always want to pay on time. I'm calling to ask for a lower interest rate (APR) on my account. What's the best rate you can offer me today?";
}

export type SamplePart = "job" | "site" | "chat" | "debt" | "home";

/** Which parts this sample can show, in display order. */
export const sampleParts = (s: Sample | null | undefined): SamplePart[] =>
  !s ? [] : [s.job && "job", s.business && "site", s.business && "chat", s.debt && "debt", s.home && "home"].filter(Boolean) as SamplePart[];
