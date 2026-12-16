"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Check, ChevronLeft } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { SampleCard, type SamplePart } from "@/components/sample/SampleCard";
import type { Sample } from "@/domain/samples";
import type { Edition } from "@/domain/types";
import { cn } from "@/lib/utils";
import { trackClient } from "@/app/t/actions";

export interface BenefitView {
  id: string; icon: string; title: string; body: string; short: string;
  have: string[]; plan: { when: string; what: string }[]; market?: string;
  /** Their own free sample shown on this benefit (resume summary, website, assistant reply, dates). */
  sample?: SamplePart;
}

/** One benefit per screen ("Next benefit →"), then the summary offer (children). */
export function OfferFlow({ benefits, children, sample, me, from = "direct" }: { benefits: BenefitView[]; children: ReactNode; sample?: Sample | null; me: { name: string | null; edition: Edition; locale: "en" | "pt" }; from?: string }) {
  const t = useTranslations("offer");
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const total = benefits.length;
  const go = (n: number) => { setDir(n > i ? 1 : -1); setI(n); window.scrollTo({ top: 0 }); };
  const onSummary = i >= total;
  // Funnel: which benefit screens people see, and whether they reach the summary.
  useEffect(() => {
    void (i >= total
      ? trackClient("offer_summary", { from, seen: total })
      : trackClient("offer_benefit", { n: i + 1, id: benefits[i]?.id ?? "", from })).catch(() => {});
  }, [i, total, from, benefits]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),12px)] pb-[max(env(safe-area-inset-bottom),20px)]">
      <header className="flex h-12 items-center gap-2">
        <button type="button" onClick={() => go(i - 1)} aria-label={t("back")} className={cn("-ml-2 grid size-10 place-items-center rounded-full text-ink/70 active:bg-ink/5", i === 0 && "invisible")}>
          <ChevronLeft className="size-6" />
        </button>
        <div className="flex flex-1 justify-center gap-1.5" aria-hidden>
          {[...benefits, null].map((_, k) => (
            <span key={k} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-6 bg-brand-500" : k < i ? "w-1.5 bg-brand-500/50" : "w-1.5 bg-ink/15")} />
          ))}
        </div>
        {!onSummary ? (
          <button type="button" onClick={() => go(total)} className="h-10 px-1 text-sm font-semibold text-ink/50">{t("skip")}</button>
        ) : <span className="w-10" />}
      </header>

      {!onSummary ? (
        <main key={i} className={cn("flex flex-1 flex-col pt-6", dir === 1 ? "animate-step-in" : "animate-step-back")}>
          <p className="text-sm font-bold tracking-widest text-brand-600 uppercase">{t("count", { n: i + 1, total })}</p>
          <div className="mt-6 grid size-28 place-items-center rounded-[28px] bg-brand-50">
            <Icon id={benefits[i].icon} size={56} />
          </div>
          <h1 className="mt-6 font-display text-[30px] leading-[1.1] font-extrabold tracking-tight text-balance">{benefits[i].title}</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-ink/80">{benefits[i].body}</p>
          {sample && benefits[i].sample && (
            <div className="mt-6">
              <p className="mb-2 text-xs font-bold tracking-wider text-ink/50 uppercase">{t("your_sample")}</p>
              <SampleCard sample={sample} part={benefits[i].sample!} edition={me.edition} locale={me.locale} name={me.name} resumeCta={false} />
            </div>
          )}
          {benefits[i].have.length > 0 && (
            <section className="mt-6 rounded-2xl bg-mist p-4">
              <h2 className="text-xs font-bold tracking-wider text-ink/50 uppercase">{t("have")}</h2>
              <ul className="mt-3 space-y-2.5">
                {benefits[i].have.map((h) => (
                  <li key={h} className="flex gap-2.5 text-[15px] leading-snug"><Check className="mt-0.5 size-4 shrink-0 text-brand-500" strokeWidth={3} aria-hidden />{h}</li>
                ))}
              </ul>
            </section>
          )}
          {benefits[i].plan.length > 0 && (
            <section className="mt-4 rounded-2xl p-4 ring-1 ring-brand-100">
              <h2 className="text-xs font-bold tracking-wider text-brand-600 uppercase">{t("on_plan")}</h2>
              <ul className="mt-2 space-y-2">
                {benefits[i].plan.map((m) => (
                  <li key={m.what} className="text-[15px] leading-snug"><span className="font-semibold">{m.when}:</span> {m.what}</li>
                ))}
              </ul>
            </section>
          )}
          {benefits[i].market && <p className="mt-4 text-sm text-ink/50">{benefits[i].market}</p>}
          <div className="mt-auto pt-8">
            <button type="button" onClick={() => go(i + 1)}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-500 text-lg font-semibold text-white shadow-lg shadow-brand-500/25 transition active:scale-[0.98]">
              {i + 1 < total ? t("next") : t("see_all")} <ArrowRight className="size-5" />
            </button>
          </div>
        </main>
      ) : (
        <main className={cn("flex flex-1 flex-col pt-4", dir === 1 ? "animate-step-in" : "animate-step-back")}>{children}</main>
      )}
    </div>
  );
}
