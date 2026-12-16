import { eq } from "drizzle-orm";
import { db } from "./db";
import { intakeSessions, plans, resumes, users } from "./db/schema";
import { parseJson } from "@/lib/json";
import { emptyResume, ResumeSchema, type Resume } from "@/domain/resume";
import type { Sample } from "@/domain/samples";
import type { IntakeAnswers } from "@/domain/types";

type User = typeof users.$inferSelect;

const formatPhone = (p: string) => p.startsWith("+1") && p.length === 12 ? `(${p.slice(2, 5)}) ${p.slice(5, 8)}-${p.slice(8)}` : p.startsWith("+55") ? `(${p.slice(3, 5)}) ${p.slice(5, -4)}-${p.slice(-4)}` : p;

/** Load the person's resume, or start one from what they already told us (name, contact, role, summary sample). */
export async function loadResume(user: User): Promise<Resume> {
  const [row] = await db.select({ data: resumes.data }).from(resumes).where(eq(resumes.userId, user.id)).limit(1);
  if (row) return ResumeSchema.parse(parseJson(row.data, {}));
  const r = emptyResume();
  r.name = user.name ?? "";
  r.email = user.email ?? "";
  r.phone = formatPhone(user.phone);
  const [plan] = await db.select({ intakeId: plans.intakeId }).from(plans).where(eq(plans.userId, user.id)).limit(1);
  if (plan?.intakeId) {
    const [i] = await db.select({ answers: intakeSessions.answers, sample: intakeSessions.sample }).from(intakeSessions).where(eq(intakeSessions.id, plan.intakeId)).limit(1);
    const s = parseJson<Sample | null>(i?.sample, null);
    const a = parseJson<IntakeAnswers | null>(i?.answers, null);
    if (s?.job) { r.headline = s.job.headline; r.summary = s.job.summary; r.skills = s.job.skills.slice(0, 10); }
    else if (a?.perGoal.job?.specific?.role) r.headline = String(a.perGoal.job.specific.role);
  }
  return r;
}

export async function saveResume(userId: number, data: Resume) {
  await db.insert(resumes).values({ userId, data }).onDuplicateKeyUpdate({ set: { data, updatedAt: new Date() } });
}
