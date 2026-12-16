import { ensurePersonalCode, personalCode } from "../invites";
import { and, asc, eq, gte, inArray } from "drizzle-orm";
import { db } from "../db";
import { goals, intakeSessions, milestones, offers, pages, plans, tasks } from "../db/schema";
import type { Sample } from "@/domain/samples";
import { latestPlan } from "./materialize";
import { parseJson } from "@/lib/json";
import { localDay } from "@/lib/format";
import type { Capacity } from "@/domain/plan";
import type { Level, Realism, Track } from "@/domain/types";
import type { User } from "../auth/session";

/** wa.me link to our WhatsApp number with "Hi coach" typed in: the person writes first, which opens the free 24h window.
 * No emoji: WhatsApp breaks emoji in wa.me prefill text (arrives as U+FFFD). */
export function coachHelloLink(locale: string): string | null {
  const n = (process.env.TWILIO_WA_FROM || "").replace(/\D/g, "");
  if (!n) return null;
  const text = locale === "pt" ? "Oi, coach! Estou pronto(a) para o meu 2027." : "Hi coach! I'm ready for my 2027.";
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

export interface GoalView {
  id: number; track: Track; anchor: boolean; status: "active" | "later" | "done" | "dropped"; startQuarter: number;
  level: Level; title: string; levels: Record<Level, string>; realism: Realism; reason: string | null;
  ifThen: string | null; isPublic: boolean; progress: number; private: boolean;
  milestones: { id: number; quarter: number; title: string; done: boolean }[];
}
export interface TaskView { id: number; day: string; type: string; title: string; minimum: string; minutes: number; tool: string | null; status: string; goalId: number | null; track?: Track }
export interface PlanView {
  plan: typeof plans.$inferSelect;
  capacity: Capacity;
  goals: GoalView[];
  today: TaskView | null;
  week: TaskView[];
  offer: { expiresAt: string } | null;
  page: { slug: string } | null;
  /** Personal invitation code (5 friends). */
  invite: { code: string; usesLeft: number } | null;
  /** "Say hi to your coach": WhatsApp link with a prefilled hello; greeted once they have written to us. */
  coach: { hello: string | null; greeted: boolean };
  /** Free "first taste" of the paid result. Private: never on the public page or share cards. */
  sample: Sample | null;
  todayDay: string;
}

export async function loadPlanView(user: User): Promise<PlanView | null> {
  const plan = await latestPlan(user.id);
  if (!plan) return null;
  const gs = await db.select().from(goals).where(eq(goals.planId, plan.id)).orderBy(asc(goals.id));
  const ms = gs.length ? await db.select().from(milestones).where(inArray(milestones.goalId, gs.map((g) => g.id))).orderBy(asc(milestones.quarter)) : [];
  const todayDay = localDay(user.timezone);
  const ts = await db.select().from(tasks).where(and(eq(tasks.userId, user.id), gte(tasks.day, todayDay))).orderBy(asc(tasks.day)).limit(8);
  const [offer] = await db.select().from(offers).where(eq(offers.phone, user.phone)).limit(1);
  const [page] = await db.select({ slug: pages.slug }).from(pages).where(eq(pages.userId, user.id)).limit(1);
  const [intake] = plan.intakeId ? await db.select({ sample: intakeSessions.sample }).from(intakeSessions).where(eq(intakeSessions.id, plan.intakeId)).limit(1) : [];
  await ensurePersonalCode(user.id);
  const pc = await personalCode(user.id);
  const trackOf = new Map(gs.map((g) => [g.id, g.track as Track]));

  const goalViews: GoalView[] = gs.map((g) => ({
    id: g.id, track: g.track as Track, anchor: !!g.anchor, status: g.status, startQuarter: g.startQuarter, level: g.level, title: g.title,
    levels: parseJson<Record<Level, string>>(g.levels, { floor: "", target: "", stretch: "" }), realism: g.realism, reason: g.reason,
    ifThen: g.ifThen, isPublic: !!g.isPublic, progress: g.progress, private: ["debt", "home"].includes(g.track),
    milestones: ms.filter((m) => m.goalId === g.id).map((m) => ({ id: m.id, quarter: m.quarter, title: m.title, done: !!m.doneAt })),
  }));
  const tv = (t: typeof tasks.$inferSelect): TaskView => ({ id: t.id, day: t.day, type: t.type, title: t.title, minimum: t.minimum, minutes: t.minutes, tool: t.tool, status: t.status, goalId: t.goalId, track: t.goalId ? trackOf.get(t.goalId) : undefined });
  return {
    plan,
    capacity: parseJson<Capacity>(plan.capacity, { hoursAvailable: 0, hoursUsed: 0, moneyAvailable: 0, moneyUsed: 0, pct: 0, state: "green" }),
    goals: goalViews,
    today: ts.find((t) => t.day === todayDay) ? tv(ts.find((t) => t.day === todayDay)!) : null,
    week: ts.filter((t) => t.day > todayDay).slice(0, 7).map(tv),
    offer: offer && offer.expiresAt > new Date() ? { expiresAt: offer.expiresAt.toISOString() } : null,
    page: page ?? null,
    invite: pc ? { code: pc.code, usesLeft: pc.usesLeft } : null,
    coach: { hello: coachHelloLink(user.locale), greeted: !!user.waLastInboundAt },
    sample: parseJson<Sample | null>(intake?.sample, null),
    todayDay,
  };
}
