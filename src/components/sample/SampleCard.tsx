"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, Phone, Sparkles } from "lucide-react";
import type { Sample, SamplePart } from "@/domain/samples";
export { sampleParts, type SamplePart } from "@/domain/samples";
import type { Edition } from "@/domain/types";
import { money } from "@/lib/format";

const monthLabel = (ym: string, locale: string) =>
  new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 15)).toLocaleDateString(locale === "pt" ? "pt-BR" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" });

/** The free "first taste": real output made from their answers (resume summary, website, assistant reply, dates). */
export function SampleCard({ sample, part, edition, locale, name, resumeCta = true }: {
  sample: Sample; part: SamplePart; edition: Edition; locale: "en" | "pt"; name?: string | null; resumeCta?: boolean;
}) {
  const t = useTranslations("sample");
  if (part === "job" && sample.job) {
    const j = sample.job;
    return (
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/10">
        <p className="text-xs font-bold tracking-wider text-brand-600 uppercase">{t("job_kicker")}</p>
        {name && <p className="mt-3 font-display text-xl font-extrabold">{name}</p>}
        <p className="mt-0.5 text-[15px] font-semibold text-ink/70">{j.headline}</p>
        <p className="mt-3 text-[15px] leading-relaxed text-ink/80">{j.summary}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {j.skills.slice(0, 6).map((s) => <span key={s} className="rounded-full bg-mist px-2.5 py-1 text-[13px] text-ink/70">{s}</span>)}
        </div>
        {resumeCta && (
          <a href="/resume" className="mt-4 flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-50 font-semibold text-brand-700">
            {t("job_cta")} <ArrowRight className="size-4" />
          </a>
        )}
      </div>
    );
  }
  if (part === "site" && sample.business) {
    const b = sample.business;
    const host = `${b.name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "")}.com`;
    return (
      <div className="overflow-hidden rounded-2xl shadow-sm ring-1 ring-ink/10">
        <div className="flex items-center gap-1.5 bg-mist px-3 py-2">
          <span className="size-2.5 rounded-full bg-ink/15" /><span className="size-2.5 rounded-full bg-ink/15" /><span className="size-2.5 rounded-full bg-ink/15" />
          <span className="ml-2 flex-1 truncate rounded-md bg-white px-2 py-0.5 text-center text-xs text-ink/50">{host}</span>
        </div>
        <div className="bg-gradient-to-b from-brand-50 to-white px-5 pt-5 pb-6">
          <p className="text-sm font-extrabold tracking-tight">{b.name}</p>
          <p className="mt-6 font-display text-[26px] leading-[1.1] font-extrabold tracking-tight text-balance">{b.headline}</p>
          <p className="mt-2 text-[15px] leading-snug text-ink/70">{b.subhead}</p>
          <span className="mt-4 inline-flex h-11 items-center rounded-xl bg-brand-500 px-5 font-semibold text-white">{b.cta}</span>
        </div>
        <p className="border-t border-ink/5 bg-white px-4 py-2 text-xs text-ink/45">{t("site_note")}</p>
      </div>
    );
  }
  if (part === "chat" && sample.business) {
    const b = sample.business;
    return (
      <div className="rounded-2xl bg-[#efeae2] p-4 shadow-sm ring-1 ring-ink/10">
        <p className="mb-3 text-center text-xs font-semibold text-ink/50">{t("chat_kicker", { name: b.name })}</p>
        <p className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-[#d9fdd3] px-3.5 py-2 text-[15px] leading-snug">{b.question}</p>
        <div className="mt-2 max-w-[88%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2 text-[15px] leading-snug">
          <p className="mb-1 flex items-center gap-1 text-xs font-bold text-brand-600"><Sparkles className="size-3.5" />{t("chat_ai")}</p>
          {b.answer}
        </div>
        <p className="mt-3 text-center text-xs text-ink/50">{t("chat_note")}</p>
      </div>
    );
  }
  if (part === "debt" && sample.debt) {
    const d = sample.debt;
    return (
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/10">
        <p className="text-xs font-bold tracking-wider text-brand-600 uppercase">{t("debt_kicker")}</p>
        {d.freeMonth && !d.renegotiate ? (
          <>
            <p className="mt-2 font-display text-[28px] leading-tight font-extrabold">{t("debt_free", { month: monthLabel(d.freeMonth, locale) })}</p>
            <p className="mt-1 text-[15px] text-ink/70">{t("debt_monthly", { amount: money(d.monthly, edition) })}</p>
          </>
        ) : <p className="mt-2 font-display text-[22px] leading-tight font-extrabold">{t("debt_reneg")}</p>}
        <p className="mt-3 text-[15px] leading-snug text-ink/80">{t("debt_order")}</p>
        <div className="mt-4 rounded-xl bg-mist p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-ink/50 uppercase"><Phone className="size-3.5" />{t("debt_script")}</p>
          <p className="mt-2 text-[15px] leading-relaxed italic">“{d.script}”</p>
        </div>
      </div>
    );
  }
  if (part === "home" && sample.home) {
    const h = sample.home;
    return (
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/10">
        <p className="text-xs font-bold tracking-wider text-brand-600 uppercase">{t("home_kicker")}</p>
        {h.readyMonth ? <p className="mt-2 font-display text-[28px] leading-tight font-extrabold">{t("home_ready", { month: monthLabel(h.readyMonth, locale) })}</p> : null}
        <p className="mt-1 text-[15px] text-ink/70">{t("home_monthly", { amount: money(h.monthly, edition), goal: money(h.downGoal, edition) })}</p>
        <p className="mt-3 text-[15px] leading-snug text-ink/80">{t("home_next")}</p>
      </div>
    );
  }
  return null;
}
