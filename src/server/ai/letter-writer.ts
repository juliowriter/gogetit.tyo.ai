import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { claude, MODEL_FAST } from "./client";
import type { Edition, Locale } from "@/domain/types";

const Schema = z.object({ letter: z.string() });

// Frozen system prompt (cacheable). Never interpolate per-user data here.
const SYSTEM = `You write a short letter from a person's future self, dated December 31, 2027, to the person they are today, as they start their 2027 plan in GoGetIt. It is delivered back to them on day 7 of their plan and again on December 31, 2027.

Voice: the person themself, one year older, writing to their past self ("you"). Warm, proud, honest, specific to what they told us. 110 to 150 words. Plain text, 3 or 4 short paragraphs. First line exactly: the date line in the requested language ("December 31, 2027." / "31 de dezembro de 2027."), then the next paragraph starts with their first name and a comma.

Use ONLY the facts given: their goals, the outcome they set for each goal, a few milestones, their own reason (why), and the if-then plan for hard days. Describe the outcomes as reached, because that is the point of the letter, but never invent new facts: no company names, places, amounts, people, dates or events that were not given. Every goal is described as reached or clearly won: never say a goal "still needs attention" or was missed. A goal with "private": true has no details on purpose: mention it in one warm, general sentence by its title only (e.g. "And the money goal you kept private? You handled it."), never numbers. It's fine to say there were hard days and that the if-then plan carried them, paraphrased naturally (don't quote it word for word). Bring back their why in their own words, woven into a sentence, not as a label ("Keep your why close:" is wrong). End with one short sentence that tells today's self what to do next: the first small step, today.

Write the whole letter in the requested language only, never mixing languages (Brazilian Portuguese for pt, English for en). Never guess the person's gender from their name. Only when writing Portuguese: avoid gendered words about them (orgulhosa/orgulhoso, pronta/pronto, cansada/cansado) and use neutral forms instead. Simple, everyday words. No emojis. No hashtags. No "Dear".`;

export interface LetterRequest {
  locale: Locale;
  edition: Edition;
  name: string;
  theme?: string | null;
  goals: { title: string; outcome?: string | null; milestones?: string[]; anchor: boolean; private?: boolean }[];
  why?: string | null;
  ifThen?: string | null;
}

export async function writeFutureLetter(req: LetterRequest): Promise<string | null> {
  if (!req.goals.length) return null;
  const input = { language: req.locale === "pt" ? "Brazilian Portuguese" : "English", country: req.edition === "br" ? "Brazil" : "United States", ...req };
  try {
    const res = await claude().messages.parse({
      model: MODEL_FAST(),
      max_tokens: 4000,
      output_config: { format: zodOutputFormat(Schema) },
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `Write the letter. Return JSON only.\n\n${JSON.stringify(input)}` }],
    });
    if (res.stop_reason === "refusal") return null;
    const letter = res.parsed_output?.letter?.trim();
    if (!letter) console.error("[letter-writer] no letter", res.stop_reason, JSON.stringify(res.content).slice(0, 300));
    return letter && letter.length > 60 ? letter.slice(0, 2000) : null;
  } catch (e) {
    console.error("[letter-writer]", e instanceof Error ? e.message : e);
    return null;
  }
}
