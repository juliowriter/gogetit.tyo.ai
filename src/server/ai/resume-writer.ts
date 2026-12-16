import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { claude, MODEL_FAST } from "./client";
import type { Edition, Locale } from "@/domain/types";

const Schema = z.object({ bullets: z.array(z.string()) });

// Frozen system prompt (cacheable). Never interpolate per-user data here.
const SYSTEM = `You are a professional resume writer. Turn what a person says they did at a job, in their own plain words, into 2-4 strong resume bullet points.

Rules:
- Start each bullet with a strong past-tense action verb (present tense if the job is current). Max 160 characters each.
- Use ONLY facts they gave. Never invent numbers, tools, clients, awards or responsibilities. If they gave a number, keep it exactly.
- Make the work sound as professional and valuable as it truly is (reliability, trust, volume, care, results), without exaggerating.
- No first person, no periods at the end, no emojis.
- Write natively in the requested language (Brazilian Portuguese for pt). Never guess the person's gender: use neutral wording in Portuguese.`;

export async function polishBullets(i: { title: string; company: string; raw: string; locale: Locale; edition: Edition; current: boolean }): Promise<string[] | null> {
  try {
    const res = await claude().messages.parse({
      model: MODEL_FAST(),
      max_tokens: 2000,
      output_config: { format: zodOutputFormat(Schema) },
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `Write the bullets. Return JSON only.\n\n${JSON.stringify({ language: i.locale === "pt" ? "Brazilian Portuguese" : "English", country: i.edition === "br" ? "Brazil" : "United States", jobTitle: i.title, company: i.company, current: i.current, whatTheyDid: i.raw })}` }],
    });
    if (res.stop_reason === "refusal") return null;
    return res.parsed_output?.bullets.slice(0, 4).map((b) => b.trim().replace(/\.$/, "")).filter(Boolean) ?? null;
  } catch (e) {
    console.error("[resume-writer]", e instanceof Error ? e.message : e);
    return null;
  }
}
