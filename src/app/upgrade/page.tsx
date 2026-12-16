import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { parseJson } from "@/lib/json";
import type { IntakeAnswers } from "@/domain/types";
import { getTranslations } from "next-intl/server";
import { requireSession } from "@/server/auth/require";
import { db } from "@/server/db";
import { goals, intakeSessions, offers } from "@/server/db/schema";
import { foundingMembers, hasCoach } from "@/server/payments/orders";
import { loadPlanView } from "@/server/plan/view";
import { invitePartnerFor } from "@/server/invites";
import { OFFER_BONUSES, offerActive } from "@/domain/pricing";
import { isFoundingOffer } from "@/domain/offer-clock";
import { BENEFIT_TRACKS, benefitsFor } from "@/domain/offer";
import { firstName } from "@/domain/invites";
import { BENEFITS, MARKET, MARKET_APPROVED, WHY_SENTENCE } from "@/content/benefits";
import { fillTemplate } from "@/lib/format";
import { OfferFlow, type BenefitView } from "@/components/upgrade/OfferFlow";
import { sampleParts, type SamplePart } from "@/domain/samples";
import type { BenefitId } from "@/domain/offer";

/** Which free sample to show on which benefit screen. */
const SAMPLE_FOR: Partial<Record<BenefitId, SamplePart>> = { job_us: "job", job_br: "job", business_online: "site", business_ai: "chat", debt: "debt", home: "home" };
import { UpgradeForm } from "@/components/upgrade/UpgradeForm";
import { toMoment } from "@/domain/funnel";
import { track } from "@/server/events";

export const dynamic = "force-dynamic";

const clock = (hhmm: string | null, locale: string) => {
  if (!hhmm) return null;
  if (locale === "pt") return hhmm;
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

/** Quarter → "By June" (end month of the quarter, plan year 2027). */
const byQuarter = (q: number, locale: string) =>
  new Date(Date.UTC(2027, Math.min(4, Math.max(1, q)) * 3 - 1, 15)).toLocaleString(locale === "pt" ? "pt-BR" : "en-US", { month: "long", timeZone: "UTC" });


/** "Unlock your Daily Coach": one benefit at a time (only what this plan needs), then the summary offer. */
export default async function UpgradePage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const s = await requireSession();
  const from = toMoment((await searchParams).from);
  track("offer_view", { userId: s.user.id, edition: s.user.edition, props: { from } });
  const t = await getTranslations("upgrade");
  const to = await getTranslations("offer");
  if (await hasCoach(s.user.id)) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
        <h1 className="font-display text-3xl font-extrabold">{t("already")}</h1>
        <Link href="/year" className="mt-6 flex h-14 items-center justify-center rounded-2xl bg-brand-500 text-lg font-semibold text-white">{t("to_plan")}</Link>
      </main>
    );
  }
  const L = s.user.locale;
  const view = await loadPlanView(s.user);
  const [offer] = await db.select().from(offers).where(eq(offers.phone, s.user.phone)).limit(1);
  // Founding bonus only for the Founding Class deadline (after Jan 1 the deadline is the free week, without bonuses).
  const open = offerActive(offer?.expiresAt) && isFoundingOffer(offer?.expiresAt);
  const anchor = view?.goals.find((g) => g.anchor) ?? view?.goals[0];
  const [anchorRow] = anchor ? await db.select({ why: goals.why }).from(goals).where(and(eq(goals.id, anchor.id), eq(goals.userId, s.user.id))).limit(1) : [];
  const why = anchorRow?.why?.trim().replace(/\s+/g, " ").replace(/[\s.!?…]+$/u, "");
  const bonuses = OFFER_BONUSES[s.user.edition].map((b) => b[L]);
  const deadline = offer ? offer.expiresAt.toLocaleDateString(L === "pt" ? "pt-BR" : "en-US", { month: "long", day: "numeric", timeZone: s.user.timezone }) : "";

  const vars = {
    name: firstName(s.user.name) ?? "",
    goal: anchor ? `“${anchor.title}”` : to("your_goal"),
    time: clock(s.user.dailyTime, L) ?? to("your_time"),
    why_sentence: why ? fillTemplate(WHY_SENTENCE[L], { why: why.length > 140 ? `${why.slice(0, 137)}…` : why }) : "",
    deadline,
    bonuses: bonuses.join(L === "pt" ? "; " : "; "),
  };
  const [intake] = await db.select({ answers: intakeSessions.answers }).from(intakeSessions).where(eq(intakeSessions.userId, s.user.id)).orderBy(desc(intakeSessions.createdAt)).limit(1);
  const language = parseJson<IntakeAnswers | null>(intake?.answers, null)?.perGoal?.english?.specific?.language as string | undefined;
  const ids = benefitsFor({ tracks: view?.goals.map((g) => g.track) ?? [], anchor: anchor?.track, edition: s.user.edition, offerActive: open, language });
  const benefits: BenefitView[] = ids.map((id) => {
    const b = BENEFITS[id];
    // "On your plan": this person's own milestones for the goal this benefit serves.
    const g = view?.goals.find((x) => BENEFIT_TRACKS[id]?.includes(x.track));
    const plan = g
      ? (g.milestones.filter((m) => !m.done).slice(0, 2).map((m) => ({ when: to("by", { month: byQuarter(m.quarter, L) }), what: m.title }))
        .concat(g.milestones.length ? [] : g.levels[g.level] ? [{ when: to("by", { month: byQuarter(4, L) }), what: g.levels[g.level] }] : []))
      : [];
    return {
      id, icon: b.icon, title: b.title[L], body: fillTemplate(b.body[L], vars),
      have: b.have?.map((h) => fillTemplate(h[L], vars)) ?? [],
      plan,
      market: MARKET_APPROVED ? MARKET[id]?.[s.user.edition]?.[L] : undefined,
      short: b.short[L],
      sample: SAMPLE_FOR[id] && sampleParts(view?.sample).includes(SAMPLE_FOR[id]!) ? SAMPLE_FOR[id] : undefined,
    };
  });


  return (
    <OfferFlow from={from} benefits={benefits} sample={view?.sample} me={{ name: s.user.name, edition: s.user.edition, locale: L === "pt" ? "pt" : "en" }}>
      <p className="text-sm font-bold tracking-widest text-brand-600 uppercase">{vars.name ? to("summary_kicker_name", { name: vars.name }) : to("summary_kicker")}</p>
      {view?.plan.theme && <h1 className="mt-2 font-display text-[30px] leading-[1.1] font-extrabold tracking-tight text-balance">{view.plan.theme}</h1>}
      <p className="mt-2 mb-5 text-[15px] text-ink/65">{to("summary_sub")}</p>
      <UpgradeForm from={from} founding={await foundingMembers()} edition={s.user.edition} email={s.user.email ?? ""} offerExpiresAt={open ? offer!.expiresAt.toISOString() : null} closesLabel={t("offer_closes", { date: deadline })}
        bonuses={bonuses} includes={benefits.filter((b) => b.id !== "founding").map((b) => b.short)} partnerCode={await invitePartnerFor(s.user.id)} />
    </OfferFlow>
  );
}
