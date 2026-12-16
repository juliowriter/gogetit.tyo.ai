import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { intakeSessions } from "../db/schema";
import { buildDraft, mergeWording, type Draft } from "./draft";
import { writePlanWording } from "../ai/plan-writer";
import { buildSample } from "../samples";
import { parseJson } from "@/lib/json";
import type { IntakeState } from "../intake";

/** Build deterministic draft + AI wording and cache it on the intake. Idempotent; safe to call concurrently. */
export async function prepareDraft(intake: IntakeState): Promise<Draft> {
  const [row] = await db.select({ draft: intakeSessions.draft, status: intakeSessions.draftStatus }).from(intakeSessions).where(eq(intakeSessions.id, intake.id));
  if (row?.status === "ready" && row.draft) return parseJson<Draft>(row.draft, buildDraft(intake.answers, intake.edition, intake.locale));

  const base = buildDraft(intake.answers, intake.edition, intake.locale);
  // Claim the job (only one caller runs the AI)
  const [claim] = await db.update(intakeSessions).set({ draftStatus: "running" })
    .where(and(eq(intakeSessions.id, intake.id), eq(intakeSessions.draftStatus, row?.status === "failed" ? "failed" : "none")));
  if (!claim.affectedRows) return base;

  // Plan wording and the free sample are written in parallel while the person verifies their phone.
  const [ai, sample] = await Promise.all([
    writePlanWording(base, intake.answers, intake.locale),
    buildSample(base, intake.answers, intake.edition, intake.locale, "UTC").catch((e) => { console.error("[sample]", e); return null; }),
  ]);
  const draft = mergeWording(base, ai);
  await db.update(intakeSessions).set({ draft, draftStatus: ai ? "ready" : "failed", ...(sample ? { sample } : {}) }).where(eq(intakeSessions.id, intake.id));
  return draft;
}

export async function cachedDraft(intakeId: string): Promise<Draft | null> {
  const [row] = await db.select({ draft: intakeSessions.draft, status: intakeSessions.draftStatus }).from(intakeSessions).where(eq(intakeSessions.id, intakeId));
  return row?.draft ? parseJson<Draft | null>(row.draft, null) : null;
}
