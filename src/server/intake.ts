import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { intakeSessions } from "./db/schema";
import { newId } from "./ids";
import { parseJson } from "@/lib/json";
import { emptyAnswers } from "@/content/flow";
import type { Edition, IntakeAnswers, Locale, Track } from "@/domain/types";

export const INTAKE_COOKIE = "g27_intake";

export interface IntakeState {
  id: string;
  edition: Edition;
  locale: Locale;
  step: string;
  answers: IntakeAnswers;
  userId: number | null;
  completedAt: Date | null;
  partnerCode: string | null;
  inviteCode: string | null;
  inviteId: number | null;
}

function toState(row: typeof intakeSessions.$inferSelect): IntakeState {
  return {
    id: row.id,
    edition: row.edition,
    locale: row.locale,
    partnerCode: row.partnerCode ?? null,
    inviteCode: row.inviteCode ?? null,
    inviteId: row.inviteId ?? null,
    step: row.step,
    answers: { ...emptyAnswers(), ...parseJson<IntakeAnswers>(row.answers, emptyAnswers()) },
    userId: row.userId ?? null,
    completedAt: row.completedAt ?? null,
  };
}

export async function createIntake(edition: Edition, locale: Locale, extra: {
  ref?: string; partner?: string; utm?: Record<string, string>; inviteCode?: string; inviteId?: number | null; goals?: Track[]; wish?: string | null;
} = {}) {
  const id = newId();
  const answers: IntakeAnswers = { ...emptyAnswers(), goals: extra.goals ?? [], ...(extra.wish ? { wish: extra.wish.slice(0, 500) } : {}) };
  await db.insert(intakeSessions).values({
    id, edition, locale, answers,
    referrerSlug: extra.ref?.slice(0, 32), partnerCode: extra.partner?.slice(0, 32), utm: extra.utm ?? null,
    inviteCode: extra.inviteCode ?? null, inviteId: extra.inviteId ?? null,
  });
  return id;
}

export async function getIntake(id: string | undefined): Promise<IntakeState | null> {
  if (!id || !/^[a-f0-9]{32}$/.test(id)) return null;
  const [row] = await db.select().from(intakeSessions).where(eq(intakeSessions.id, id)).limit(1);
  return row ? toState(row) : null;
}

export async function currentIntake(): Promise<IntakeState | null> {
  return getIntake((await cookies()).get(INTAKE_COOKIE)?.value);
}

export async function saveIntake(id: string, answers: IntakeAnswers, step: string) {
  await db.update(intakeSessions).set({ answers, step, updatedAt: new Date() }).where(eq(intakeSessions.id, id));
}
