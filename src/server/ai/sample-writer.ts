import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { claude, MODEL_FAST } from "./client";
import type { Edition, Locale } from "@/domain/types";

const Schema = z.object({
  job: z.object({ headline: z.string(), summary: z.string(), skills: z.array(z.string()) }).nullable(),
  business: z.object({ name: z.string(), headline: z.string(), subhead: z.string(), cta: z.string(), question: z.string(), answer: z.string() }).nullable(),
  debtScript: z.string().nullable(),
});
export type SampleWords = z.infer<typeof Schema>;

// Frozen system prompt (cacheable). Never interpolate per-user data here.
const SYSTEM = `You write a short free "first taste" for GoGetIt users: a sample of what the paid coach will build for them. Only fill the parts that are requested; return null for the others.

job (resume): a professional headline (max 60 chars) and a 3-sentence professional summary in first person implied (no "I"), the way a professional resume writer would, plus 4-6 skills. Use ONLY what the person told us (role, situation, experience, strengths). Never invent employers, years, degrees, certifications, numbers or achievements. The role they gave may be the job they WANT: never present them as already holding a title they don't have; describe the experience they have and say what role they are seeking (e.g. "Detail-focused cleaning professional seeking a medical assistant role"). If information is thin, write a confident, honest summary about what they bring and what they're aiming for.

business (website preview + AI assistant): name = their business name if given, otherwise a simple, friendly suggested name (max 30 chars). headline (max 50 chars) = what they do and for whom, benefit-first. subhead (max 110 chars). cta (max 22 chars, e.g. "Book a free quote"). question = a realistic message a client would send ("How much for…?"). answer = the AI assistant's reply in the business's voice: warm, 2-3 short sentences, NEVER quotes a price or invents facts (hours, location, guarantees); it asks one detail it needs and offers to book a time or send a quote.

debtScript: a word-for-word phone script (4-6 short sentences) to ask a creditor for a lower interest rate or a payment agreement. Polite, confident, with blanks (___) for their name and account details. No legal threats, no promises of results. For Brazil, it's about "acordo"/renegotiation; for the US, about lowering the APR or a hardship plan.

Write natively in the requested language (Brazilian Portuguese for pt). Never guess the person's gender from their name: in Portuguese avoid gendered words about them (pronta/pronto, dedicada/dedicado, obrigada/obrigado); use neutral forms ("com disposição para", "agradeço"). Simple words. No emojis. No exclamation marks.`;

export interface SampleRequest {
  locale: Locale; edition: Edition; name?: string;
  job?: { role?: string; situation?: string; now?: string; done?: string; have?: string[]; tried?: string[]; theirWords?: string };
  business?: { stage: "start" | "grow"; name?: string; what?: string; model?: string; clients?: string };
  debt?: boolean;
}

export async function writeSampleWords(req: SampleRequest): Promise<SampleWords | null> {
  if (!req.job && !req.business && !req.debt) return null;
  const input = { language: req.locale === "pt" ? "Brazilian Portuguese" : "English", country: req.edition === "br" ? "Brazil" : "United States", requested: { job: !!req.job, business: !!req.business, debtScript: !!req.debt }, ...req };
  try {
    const res = await claude().messages.parse({
      model: MODEL_FAST(),
      max_tokens: 4000,
      output_config: { format: zodOutputFormat(Schema) },
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `Write the requested parts. Return JSON only.\n\n${JSON.stringify(input)}` }],
    });
    if (res.stop_reason === "refusal") return null;
    return res.parsed_output ?? null;
  } catch (e) {
    console.error("[sample-writer]", e instanceof Error ? e.message : e);
    return null;
  }
}
