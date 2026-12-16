"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { intakeSessions } from "@/server/db/schema";
import { getIntake, INTAKE_COOKIE, saveIntake } from "@/server/intake";
import { track } from "@/server/events";
import { TRACKS } from "@/domain/types";
import type { IntakeAnswers } from "@/domain/types";

const answersSchema = z.object({
  snapshot: z.record(z.string(), z.union([z.string(), z.number(), z.array(z.string().max(32)).max(5)])),
  goals: z.array(z.enum(TRACKS)).max(9),
  anchor: z.enum(TRACKS).optional(),
  perGoal: z.record(z.string(), z.record(z.string(), z.unknown())),
  name: z.string().max(60).optional(),
  wish: z.string().max(500).optional(),
});

async function ownIntake() {
  const id = (await cookies()).get(INTAKE_COOKIE)?.value;
  const intake = await getIntake(id);
  if (!intake) throw new Error("no_intake");
  return intake;
}

export async function saveIntakeAction(answers: IntakeAnswers, step: string) {
  const json = JSON.stringify(answers);
  if (json.length > 50_000) return { ok: false as const };
  const parsed = answersSchema.safeParse(answers);
  if (!parsed.success) return { ok: false as const };
  const intake = await ownIntake();
  const next = step.slice(0, 64);
  await saveIntake(intake.id, answers, next);
  // Drop-off per question: one event each time the person reaches a new step.
  if (next !== intake.step) track("intake_step", { intakeId: intake.id, edition: intake.edition, props: { step: next } });
  return { ok: true as const };
}

export async function completeIntakeAction(answers: IntakeAnswers) {
  const parsed = answersSchema.safeParse(answers);
  if (!parsed.success || !answers.goals.length) return { ok: false as const };
  const intake = await ownIntake();
  await db.update(intakeSessions)
    .set({ answers, step: "done", completedAt: intake.completedAt ?? new Date(), updatedAt: new Date() })
    .where(eq(intakeSessions.id, intake.id));
  if (!intake.completedAt) track("intake_finish", { intakeId: intake.id, edition: intake.edition, props: { goals: answers.goals, anchor: answers.anchor } });
  return { ok: true as const };
}
