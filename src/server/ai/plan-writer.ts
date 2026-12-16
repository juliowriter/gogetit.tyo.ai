import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { claude, MODEL_PLAN } from "./client";
import type { AiWording, Draft } from "../plan/draft";
import type { IntakeAnswers, Locale } from "@/domain/types";

const Schema = z.object({
  theme: z.string(),
  goals: z.array(z.object({
    track: z.string(),
    title: z.string(),
    levels: z.object({ floor: z.string(), target: z.string(), stretch: z.string() }),
    milestones: z.array(z.string()),
    ifThen: z.string(),
    realismLine: z.string(),
  })),
  firstTask: z.object({ title: z.string(), minimum: z.string() }),
  tasks: z.array(z.object({ templateId: z.string(), title: z.string(), minimum: z.string() })),
});

// Frozen system prompt (cacheable). Never interpolate per-user data here.
const SYSTEM = `You are the writer for GoGetIt, a coaching app that turns a person's 2027 goals into a realistic plan and one small task a day on WhatsApp. If the input has "wish", those are the person's own words for what they want 2027 to be: let the theme carry their spirit (never quote private details).

The planning engine has ALREADY decided everything that matters: which goals are active, their levels, the money math, the realism verdict, which task happens on which day and how long it takes. Your only job is wording: make each line feel personal, warm, plain and specific to this person, using what they told us.

Hard rules:
- Never change numbers, amounts, dates, durations or the meaning of a level. Debt and home level lines contain calculated amounts: copy those numbers exactly.
- Never promise results (income, debt, health). No medical, diet or dosing advice. No financial product recommendations.
- Never mention debt amounts, income or health details in the theme (it is shown publicly).
- Tasks: start with a verb, doable from a phone, keep the same scope and minutes as the template. The minimum is a 2-minute version.
- Theme: one line, first person, starts with "2027 is the year I" (English) or "2027 é o ano em que" (Portuguese), max 80 characters.
- Never shrink, soften or "correct" a goal: keep every number and multiplier in the levels and milestones exactly as given (10x stays 10x, 100x stays 100x). Ambitious goals are welcome.
- Titles: max 50 characters. Levels: max 110 characters each. Milestones: exactly 4, max 80 characters each. If-then: "If …, then I …" / "Se …, então …", max 140 characters.
- Write natively in the requested language (Brazilian Portuguese for pt), not translated. Simple words, 6th-grade reading level. No emojis. No exclamation marks in levels or tasks.
- Keep every track and templateId exactly as given, same order.`;

export async function writePlanWording(draft: Draft, answers: IntakeAnswers, locale: Locale): Promise<AiWording | null> {
  const input = {
    language: locale === "pt" ? "Brazilian Portuguese" : "English",
    name: answers.name,
    wish: answers.wish, // their own words: "What do you want 2027 to be?"
    snapshot: answers.snapshot,
    goals: draft.goals.map((g) => {
      const p = draft.plan.goals.find((x) => x.track === g.track)!;
      const a = answers.perGoal[g.track] ?? {};
      return {
        track: g.track, anchor: p.anchor, status: p.status, startQuarter: p.startQuarter, aimedLevel: p.level, realism: p.realism,
        theirWords: { now: a.now, done: a.done, why: a.why, tried: a.tried, have: a.have, deadline: a.deadline, specific: a.specific, goal: a.freeText },
        current: { title: g.title, levels: g.levels, milestones: g.milestones, ifThen: g.ifThen, realismLine: g.realismLine },
      };
    }),
    firstTask: { title: draft.firstTask.title, minimum: draft.firstTask.minimum, minutes: draft.firstTask.minutes },
    tasks: draft.week.map((t) => ({ templateId: t.templateId, track: t.track, type: t.type, minutes: t.minutes, title: t.title, minimum: t.minimum })),
  };
  try {
    const res = await claude().messages.parse({
      model: MODEL_PLAN(),
      max_tokens: 8000,
      output_config: { effort: "low", format: zodOutputFormat(Schema) },
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `Rewrite the wording for this person's plan. Return JSON only.\n\n${JSON.stringify(input)}` }],
    });
    if (res.stop_reason === "refusal") return null; // deterministic copy is used instead
    return res.parsed_output ?? null;
  } catch (e) {
    console.error("[plan-writer]", e instanceof Error ? e.message : e);
    return null;
  }
}
