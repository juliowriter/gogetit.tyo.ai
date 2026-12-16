"use server";

import { eq, sql } from "drizzle-orm";
import { requireSession } from "@/server/auth/require";
import { db } from "@/server/db";
import { resumes } from "@/server/db/schema";
import { saveResume } from "@/server/resume";
import { polishBullets } from "@/server/ai/resume-writer";
import { track } from "@/server/events";
import { localDay } from "@/lib/format";
import { RESUME_AI_PER_DAY, ResumeSchema, type Resume } from "@/domain/resume";

export async function saveResumeAction(input: Resume): Promise<{ ok: boolean }> {
  const s = await requireSession();
  const p = ResumeSchema.safeParse(input);
  if (!p.success) return { ok: false };
  await saveResume(s.user.id, p.data);
  return { ok: true };
}

/** "Make it professional": their plain words → resume bullets. Limited per day (AI cost). */
export async function polishAction(input: { title: string; company: string; raw: string; current: boolean; resume: Resume }): Promise<{ ok: true; bullets: string[] } | { ok: false; error: "limit" | "empty" | "failed" }> {
  const s = await requireSession();
  if (input.raw.trim().length < 8) return { ok: false, error: "empty" };
  const p = ResumeSchema.safeParse(input.resume);
  if (p.success) await saveResume(s.user.id, p.data); // make sure the row exists before counting
  const today = localDay(s.user.timezone);
  const [row] = await db.select({ day: resumes.aiDay, uses: resumes.aiUses }).from(resumes).where(eq(resumes.userId, s.user.id)).limit(1);
  const used = row?.day === today ? row.uses : 0;
  if (used >= RESUME_AI_PER_DAY) return { ok: false, error: "limit" };
  await db.update(resumes).set(row?.day === today ? { aiUses: sql`${resumes.aiUses} + 1` } : { aiDay: today, aiUses: 1 }).where(eq(resumes.userId, s.user.id));
  const bullets = await polishBullets({ title: input.title.slice(0, 100), company: input.company.slice(0, 100), raw: input.raw.slice(0, 1500), current: input.current, locale: s.user.locale, edition: s.user.edition });
  if (!bullets?.length) return { ok: false, error: "failed" };
  track("resume_polish", { userId: s.user.id, edition: s.user.edition });
  return { ok: true, bullets };
}
