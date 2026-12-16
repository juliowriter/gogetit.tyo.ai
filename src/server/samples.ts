import { TRACK_CONTENT } from "@/content/tracks";
import { asList, type Edition, type IntakeAnswers, type Locale, type Track } from "@/domain/types";
import { fallbackScript, moneySamples, type Sample } from "@/domain/samples";
import { localDay } from "@/lib/format";
import { writeSampleWords } from "./ai/sample-writer";
import type { Draft } from "./plan/draft";

/** Option ids → the words the person actually tapped (so the writer sees "I have a degree", not "degree"). */
function labels(track: Track, field: "now" | "done" | "tried" | "have", ids: string | string[] | undefined, locale: Locale): string[] {
  const opts = TRACK_CONTENT[track]?.[field] ?? [];
  return asList(ids).map((id) => opts.find((o) => o.id === id)?.label[locale] ?? id);
}

/** Build the free sample for this person's goals: rules for numbers, a fast model for words. */
export async function buildSample(draft: Draft, answers: IntakeAnswers, edition: Edition, locale: Locale, tz: string): Promise<Sample> {
  const goals = draft.plan.goals.filter((g) => g.status === "active" || g.anchor);
  const tracks = new Set(goals.map((g) => g.track));
  const sample: Sample = moneySamples(goals.map((g) => ({ track: g.track, money: g.money, facts: g.facts })), localDay(tz));

  const job = answers.perGoal.job;
  const biz = tracks.has("start_business") ? "start_business" : tracks.has("grow_business") ? "grow_business" : null;
  const b = biz ? answers.perGoal[biz] : undefined;
  const words = await writeSampleWords({
    locale, edition, name: answers.name,
    job: tracks.has("job") && job ? {
      role: String(job.specific?.role ?? ""), situation: answers.snapshot.situation,
      now: labels("job", "now", job.now, locale)[0], done: labels("job", "done", job.done, locale)[0],
      have: labels("job", "have", job.have, locale), tried: labels("job", "tried", job.tried, locale), theirWords: job.freeText,
    } : undefined,
    business: biz && b ? {
      stage: biz === "start_business" ? "start" : "grow", name: String(b.specific?.biz_name ?? "") || undefined,
      what: String(b.specific?.idea_text ?? b.specific?.biz_type ?? "") || b.freeText, model: String(b.specific?.biz_model ?? ""), clients: String(b.specific?.monthly_clients ?? "") || undefined,
    } : undefined,
    debt: tracks.has("debt"),
  });
  if (words?.job) sample.job = words.job;
  if (words?.business) sample.business = words.business;
  if (sample.debt) sample.debt.script = words?.debtScript || fallbackScript(edition, locale);
  return sample;
}
