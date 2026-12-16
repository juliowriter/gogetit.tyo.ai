import { z } from "zod";

/** The free general resume. Tailored per-job versions are the paid benefit. */
export const ResumeSchema = z.object({
  name: z.string().max(80).default(""),
  headline: z.string().max(120).default(""),
  email: z.string().max(120).default(""),
  phone: z.string().max(40).default(""),
  city: z.string().max(80).default(""),
  summary: z.string().max(1200).default(""),
  skills: z.array(z.string().max(60)).max(20).default([]),
  experience: z.array(z.object({
    title: z.string().max(100).default(""),
    company: z.string().max(100).default(""),
    start: z.string().max(20).default(""),
    end: z.string().max(20).default(""),
    /** What they did, in their own words (input for the AI polish). */
    raw: z.string().max(1500).default(""),
    bullets: z.array(z.string().max(240)).max(6).default([]),
  })).max(8).default([]),
  education: z.array(z.object({
    school: z.string().max(120).default(""),
    degree: z.string().max(120).default(""),
    year: z.string().max(20).default(""),
  })).max(5).default([]),
  languages: z.string().max(200).default(""),
});
export type Resume = z.infer<typeof ResumeSchema>;

export const RESUME_AI_PER_DAY = 25;

export const emptyResume = (): Resume => ResumeSchema.parse({});

/** Percent complete, for the progress bar (rules, simple and predictable). */
export function resumeProgress(r: Resume): number {
  const checks = [
    !!r.name, !!r.headline, !!(r.email || r.phone), !!r.city, r.summary.length > 80, r.skills.length >= 3,
    r.experience.length > 0, r.experience.some((e) => e.bullets.length > 0), r.education.length > 0 || !!r.languages,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
