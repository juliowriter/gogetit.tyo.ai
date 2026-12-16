import { and, desc, eq } from "drizzle-orm";
import { db } from "../db";
import { plans, tasks, users } from "../db/schema";
import { findUserByPhone } from "../users";
import { track } from "../events";
import { localDay } from "@/lib/format";
import { logInbound, sendSmsMessage, sendWhatsAppFree } from ".";
import type { Locale } from "@/domain/types";
import { COACH } from "@/content/coach-messages";
import { firstName } from "@/domain/invites";

type CheckIn = "done" | "partial" | "skipped";
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}\s✅❌]/gu, " ").replace(/\s+/g, " ").trim();

/** Button payloads (from templates) and typed replies, en + pt. */
export function parseCheckIn(body: string, payload?: string): CheckIn | null {
  const p = (payload || "").toLowerCase();
  if (p === "done" || p === "partial" || p === "skipped") return p;
  const t = norm(body);
  if (/^(1|done|did it|yes|feito|fiz|sim|consegui|✅)( .*)?$/.test(t)) return "done";
  if (/^(2|partly|partial|part of it|some|em parte|parte|metade|mais ou menos)( .*)?$/.test(t)) return "partial";
  if (/^(3|not today|no|skip|nao|hoje nao|nao deu|❌)( .*)?$/.test(t)) return "skipped";
  return null;
}
/** "Say hi to your coach" (prefilled from the app) or any plain greeting. */
export function isGreeting(body: string): boolean {
  const t = norm(body);
  return /^(hi|hello|hey|oi|ola|bom dia|boa tarde|boa noite|good morning)\b/.test(t) || /\bcoach\b/.test(t);
}
export function parseKeyword(body: string): "stop" | "start" | "help" | null {
  const t = norm(body);
  if (/^(stop|stopall|unsubscribe|cancel|end|quit|parar|sair|cancelar)$/.test(t)) return "stop";
  if (/^(start|unstop|resume|voltar|continuar|comecar)$/.test(t)) return "start";
  if (/^(help|ajuda|menu|\?)$/.test(t)) return "help";
  return null;
}

const COPY = {
  en: {
    unknown: (url: string) => `Hi! This is GoGetIt. Build your free plan here: ${url}`,
    stop: "You won't get daily messages anymore. Reply START to turn them back on.",
    start: "Welcome back! Your daily task will arrive at your usual time.",
    help: (url: string) => `Reply 1 = done, 2 = partly, 3 = not today. Your plan: ${url}`,
    done: (streak: string) => `Done ✅ That counts.${streak}`,
    partial: "Partly counts. The minimum version is still a win. 💪",
    skipped: "No problem. What got in the way? (one line is enough)",
    noted: "Got it. We'll use that to make next week fit better.",
    noTask: (url: string) => `No task for today. Rest counts too. Your plan: ${url}`,
    fallback: (url: string) => `Got it! Reply 1 = done, 2 = partly, 3 = not today. Your plan: ${url}`,
  },
  pt: {
    unknown: (url: string) => `Oi! Aqui é o GoGetIt. Monte seu plano grátis: ${url}`,
    stop: "Você não vai mais receber mensagens diárias. Responda VOLTAR para reativar.",
    start: "Que bom te ver de volta! Sua tarefa diária chega no horário de sempre.",
    help: (url: string) => `Responda 1 = feito, 2 = em parte, 3 = hoje não. Seu plano: ${url}`,
    done: (streak: string) => `Feito ✅ Isso conta.${streak}`,
    partial: "Em parte também conta. A versão mínima já é uma vitória. 💪",
    skipped: "Tudo bem. O que atrapalhou? (uma linha basta)",
    noted: "Anotado. Vamos usar isso para a próxima semana caber melhor.",
    noTask: (url: string) => `Sem tarefa hoje. Descansar também conta. Seu plano: ${url}`,
    fallback: (url: string) => `Recebido! Responda 1 = feito, 2 = em parte, 3 = hoje não. Seu plano: ${url}`,
  },
} as const;

export interface Inbound { from: string; channel: "whatsapp" | "sms"; body: string; payload?: string; sid?: string; profileName?: string }

/** Handle one inbound message: log, open the 24h window, keywords, check-ins. Sends the reply itself. */
export async function handleInbound(m: Inbound): Promise<void> {
  const user = await findUserByPhone(m.from);
  await logInbound({ from: m.from, channel: m.channel, body: m.body || m.payload || "", providerId: m.sid, userId: user?.id, edition: user?.edition });
  const locale: Locale = user?.locale ?? (m.from.startsWith("+55") || m.from.startsWith("+351") ? "pt" : "en");
  const C = COPY[locale];
  const app = process.env.APP_URL || "";
  const reply = (body: string) =>
    m.channel === "sms" ? sendSmsMessage({ to: m.from, body, userId: user?.id, edition: user?.edition, locale, template: "reply" })
      : sendWhatsAppFree({ to: m.from, body, userId: user?.id, edition: user?.edition, locale });

  if (!user || user.deletedAt) {
    await reply(C.unknown(`${app}/`));
    return;
  }
  const firstEver = !user.waLastInboundAt;
  if (m.channel === "whatsapp") await db.update(users).set({ waLastInboundAt: new Date() }).where(eq(users.id, user.id));

  const kw = parseKeyword(m.body);
  if (kw === "stop") {
    await db.update(users).set(m.channel === "sms" ? { smsConsent: 0 } : { waOptIn: 0 }).where(eq(users.id, user.id));
    track("messaging_opt_out", { userId: user.id, edition: user.edition, props: { channel: m.channel } });
    // SMS STOP is answered by Twilio itself (Advanced Opt-Out); WhatsApp needs our confirmation.
    if (m.channel === "whatsapp") await reply(C.stop);
    return;
  }
  if (kw === "start") {
    await db.update(users).set(m.channel === "sms" ? { smsConsent: 1 } : { waOptIn: 1 }).where(eq(users.id, user.id));
    if (m.channel === "whatsapp") await reply(C.start);
    return;
  }
  if (kw === "help") { await reply(C.help(`${app}/year`)); return; }

  const day = localDay(user.timezone);
  const [task] = await db.select().from(tasks).where(and(eq(tasks.userId, user.id), eq(tasks.day, day))).limit(1);
  const checkIn = parseCheckIn(m.body, m.payload);

  // First hello (the "Say hi to your coach" button): introduce the coach. This opens the free 24h window.
  if (!checkIn && m.channel === "whatsapp" && (firstEver || isGreeting(m.body))) {
    const time = user.dailyTime ? (locale === "pt" ? user.dailyTime : (() => { const [h, mm] = user.dailyTime!.split(":").map(Number); return `${h % 12 || 12}:${String(mm).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; })()) : (locale === "pt" ? "no horário que você escolheu" : "your chosen time");
    await reply(COACH.hello(locale, { name: firstName(user.name) ?? "", time, title: task && task.status === "pending" ? task.title : null }));
    track("coach_hello", { userId: user.id, edition: user.edition, props: { firstEver } });
    return;
  }

  if (checkIn) {
    if (!task) { await reply(C.noTask(`${app}/year`)); return; }
    await db.update(tasks).set({ status: checkIn, doneAt: checkIn === "skipped" ? null : new Date() }).where(eq(tasks.id, task.id));
    if (checkIn !== "skipped") {
      const [plan] = await db.select({ id: plans.id, first: plans.firstTaskDoneAt }).from(plans).where(eq(plans.userId, user.id)).limit(1);
      if (plan && !plan.first) await db.update(plans).set({ firstTaskDoneAt: new Date() }).where(eq(plans.id, plan.id));
    }
    // Funnel: which free-week day they replied on (day 1 = the day the plan was made).
    const [pl] = await db.select({ createdAt: plans.createdAt }).from(plans).where(eq(plans.userId, user.id)).orderBy(desc(plans.id)).limit(1);
    const { trialDay } = await import("@/domain/offer-clock");
    track("task_checkin", { userId: user.id, edition: user.edition, props: { status: checkIn, via: m.channel, day: pl ? trialDay(localDay(user.timezone, pl.createdAt), day) : 0 } });
    // Win moments (first step, 3 in a row): one line added to the reply, once each.
    let winText = "";
    let n = 0;
    if (checkIn !== "skipped") {
      const { currentStreak } = await import("../plan/streak");
      const { claimWin } = await import("../wins");
      const { winLine } = await import("@/domain/wins");
      n = await currentStreak(user.id, day);
      const win = await claimWin(user, { firstStep: true, streak: n, milestoneDone: false }).catch(() => null);
      if (win) winText = `\n\n${winLine(win, locale)}`;
    }
    if (checkIn === "done") await reply(C.done(n > 1 ? (locale === "pt" ? ` ${n} dias seguidos 🔥` : ` ${n}-day streak 🔥`) : "") + winText);
    else await reply((checkIn === "partial" ? C.partial : C.skipped) + winText);
    // Day 7: the letter they wrote to themselves (before the last free-week ask).
    if (m.channel === "whatsapp") {
      const { day7LetterFor } = await import("../letter");
      const letter = await day7LetterFor(user).catch((e) => { console.error("[letter-day7]", e); return null; });
      if (letter) {
        await sendWhatsAppFree({ to: m.from, body: letter, userId: user.id, edition: user.edition, locale, template: "future_letter_day7" });
        track("letter_sent", { userId: user.id, edition: user.edition, props: { when: "day7" } });
      }
    }
    // Days 5–7 of the free week: one personal upgrade message, inside the window this reply just opened.
    if (m.channel === "whatsapp") {
      const { upgradeAskFor } = await import("../coach/upgrade-ask");
      const ask = await upgradeAskFor(user, checkIn).catch((e) => { console.error("[upgrade-ask]", e); return null; });
      if (ask) await sendWhatsAppFree({ to: m.from, body: ask.body, userId: user.id, edition: user.edition, locale, template: `upgrade_ask_${ask.day}` });
    }
    return;
  }

  // Free text right after "not today" = what got in the way.
  if (task && task.status === "skipped" && !task.note && m.body.trim()) {
    await db.update(tasks).set({ note: m.body.trim().slice(0, 500) }).where(eq(tasks.id, task.id));
    await reply(C.noted);
    return;
  }
  await reply(C.fallback(`${app}/year`));
}
