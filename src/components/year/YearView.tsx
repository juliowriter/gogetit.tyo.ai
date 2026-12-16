"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { toggleMilestoneAction } from "@/app/reveal/actions";
import { WinOverlay } from "@/components/win/WinOverlay";
import type { WinId } from "@/domain/wins";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Flame, Mail, UserPlus, MessageCircle } from "lucide-react";
import type { PlanView } from "@/server/plan/view";
import { TRACK_CONTENT } from "@/content/tracks";
import { YearGrid } from "@/components/reveal/YearGrid";
import { cn } from "@/lib/utils";
import { TodayCard } from "./TodayCard";
import { Icon } from "@/components/ui/Icon";
import { JourneyLauncher } from "@/components/journey/JourneyLauncher";
import type { JourneyData } from "@/domain/journey";

type Zoom = "year" | "quarter" | "month" | "week" | "today";
const ZOOMS: Zoom[] = ["year", "quarter", "month", "week", "today"];

export function YearView({ view, streak, quarter, monthTasks, locale, appUrl, journey }: {
  appUrl: string;
  journey: JourneyData | null;
  view: PlanView; streak: number; quarter: number; locale: "en" | "pt";
  monthTasks: { day: string; status: string }[];
}) {
  const t = useTranslations("year");
  const tr = useTranslations("reveal");
  const r = useTranslations("reveal");
  const tj = useTranslations("journey");
  const tl = useTranslations("letter");
  const [zoom, setZoom] = useState<Zoom>("today");
  const anchor = view.goals.find((g) => g.anchor);
  const fmt = new Intl.DateTimeFormat(locale === "pt" ? "pt-BR" : "en-US", { weekday: "short", day: "numeric" });
  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 pt-[max(env(safe-area-inset-top),16px)] pb-16">
      <header className="flex items-center justify-between py-2">
        <p className="font-display text-lg font-extrabold">2027</p>
        {streak > 0 && <p className="flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-sm font-bold text-brand-700"><Flame className="size-4" />{t("streak", { n: streak })}</p>}
      </header>
      {view.todayDay < "2027-01-01" && <p className="mt-2 inline-flex rounded-full bg-sun/25 px-3 py-1 text-sm font-bold">{tr("headstart")}</p>}
      <h1 className="mt-2 font-display text-[24px] leading-tight font-extrabold tracking-tight text-balance">{view.plan.theme}</h1>
      {!view.coach.greeted && view.coach.hello && (
        <a href={view.coach.hello} target="_blank" rel="noopener" className="mt-4 flex items-center gap-3 rounded-2xl bg-[#1fa855]/10 p-4 ring-1 ring-[#1fa855]/30">
          <MessageCircle className="size-6 shrink-0 text-[#1fa855]" aria-hidden />
          <span className="text-[15px] leading-snug"><b>{tr("hello_cta")}</b><br /><span className="text-ink/65">{tr("hello_banner")}</span></span>
        </a>
      )}

      <nav className="sticky top-0 z-10 -mx-5 mt-4 bg-paper/90 px-5 py-2 backdrop-blur">
        <div className="grid grid-cols-5 rounded-2xl bg-ink/5 p-1" role="tablist">
          {ZOOMS.map((z) => (
            <button key={z} role="tab" aria-selected={zoom === z} onClick={() => setZoom(z)}
              className={cn("h-10 rounded-xl text-[13px] font-semibold transition", zoom === z ? "bg-white shadow-sm" : "text-ink/55")}>{t(`zoom_${z}`)}</button>
          ))}
        </div>
      </nav>

      <section key={zoom} className="mt-3 animate-step-in">
        {zoom === "year" && journey && journey.goals.length > 0 && (
          <div className="mb-3">
            <JourneyLauncher data={journey} locale={locale} title={tj("mine")} where="year"
              footer={view.page ? (
                <div className="flex gap-2">
                  <a href={`https://wa.me/?text=${encodeURIComponent(tj("share_text", { url: `${appUrl}/p/${view.page.slug}` }))}`} target="_blank" rel="noopener" className="flex h-12 flex-1 items-center justify-center rounded-2xl bg-white font-semibold text-ink">{tj("share")}</a>
                  <CopyLink url={`${appUrl}/p/${view.page.slug}`} label={tr("copy")} done={tr("copied")} />
                </div>
              ) : undefined} />
          </div>
        )}
        {zoom === "year" && <YearGrid goals={view.goals} labels={{ q: (n) => r("q", { n }), later: r("later"), anchor: r("anchor") }} />}
        {zoom === "quarter" && (
          <div className="flex flex-col gap-2.5">
            <p className="text-sm font-bold tracking-wider text-ink/45 uppercase">{t("quarter_title", { n: quarter })}</p>
            {view.goals.filter((g) => g.status === "active").map((g) => {
              const m = g.milestones.find((x) => x.quarter === quarter);
              return (
                <div key={g.id} className={cn("rounded-2xl p-4 ring-1", g.anchor ? "bg-brand-50 ring-brand-500/40" : "bg-white ring-ink/10")}>
                  <p className="text-sm text-ink/55"><Icon id={TRACK_CONTENT[g.track].card.icon} size={18} className="mr-1 inline-block align-[-3px]" />{g.title}</p>
                  <p className="mt-1 text-lg font-semibold">{m?.title ?? "—"}</p>
                  <p className="mt-1 text-sm text-ink/60">{r(g.level)}: {g.levels[g.level]}</p>
                  {m && <MilestoneDone id={m.id} done={m.done} locale={locale} />}
                </div>
              );
            })}
          </div>
        )}
        {zoom === "month" && (
          <div>
            <p className="mb-2 text-sm font-bold tracking-wider text-ink/45 uppercase">{t("month_title")}</p>
            <div className="grid grid-cols-7 gap-1.5">
              {monthTasks.map((d) => (
                <div key={d.day} title={d.day} className={cn("grid aspect-square place-items-center rounded-lg text-xs font-semibold",
                  d.status === "done" ? "bg-leaf text-white" : d.status === "partial" ? "bg-sun" : d.status === "skipped" ? "bg-ink/10 text-ink/40" : d.status === "pending" ? "bg-white ring-1 ring-ink/10" : "bg-transparent text-ink/25")}>
                  {d.day.startsWith("pad") ? "" : Number(d.day.slice(8))}
                </div>
              ))}
            </div>
          </div>
        )}
        {zoom === "week" && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-bold tracking-wider text-ink/45 uppercase">{t("week_title")}</p>
            {view.week.map((w) => (
              <div key={w.id} className="flex items-start gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-ink/10">
                <span className="w-14 shrink-0 text-xs font-bold text-ink/45 uppercase">{fmt.format(new Date(`${w.day}T12:00:00`))}</span>
                <span className="flex-1 text-[15px] leading-snug">{w.track && <Icon id={TRACK_CONTENT[w.track].card.icon} size={18} className="mr-1 inline-block align-[-3px]" />}{w.title}</span>
                <span className="shrink-0 text-xs text-ink/45">{w.minutes}′</span>
              </div>
            ))}
          </div>
        )}
        {zoom === "today" && <TodayCard task={view.today} ifThen={anchor?.ifThen} />}
      </section>

      {view.plan.signedAt && (
        <Link href="/letter" className="mt-8 flex items-center gap-3 rounded-2xl bg-[#fffaf0] p-4 ring-1 ring-[#f3e3c0]">
          <Mail className="size-6 shrink-0 text-[#b7791f]" aria-hidden />
          <span className="text-[15px] leading-snug"><b>{tl("card_title")}</b><br /><span className="text-ink/65">{tl("card_sub")}</span></span>
        </Link>
      )}

      {view.invite && view.invite.usesLeft > 0 && (
        <section className="mt-8 rounded-2xl bg-brand-50 p-5">
          <h2 className="font-bold text-brand-700">{t("invite_title")}</h2>
          <p className="mt-1 text-[15px] text-ink/75">{t("invite_sub", { n: view.invite.usesLeft })}</p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(tr("friends_text", { url: `${appUrl}/i/${view.invite.code}` }))}`}
            target="_blank" rel="noopener"
            className="mt-3 flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-500 font-semibold text-white"
          >
            <UserPlus className="size-4" /> {t("invite_cta", { n: view.invite.usesLeft })}
          </a>
        </section>
      )}

      <footer className="mt-10 flex justify-between text-sm text-ink/50">
        {view.page ? <Link href={`/p/${view.page.slug}`} className="font-semibold text-ink/70">{t("my_page")}</Link> : <span />}
        <span className="flex gap-4">
          <Link href="/settings" className="font-semibold text-ink/70">{t("settings")}</Link>
          <form action="/api/auth/logout" method="post"><button type="submit">{t("logout")}</button></form>
        </span>
      </footer>
    </div>
  );
}

/** "Mark this milestone done": lights the flag on the mountain (and the first one is a win). */
function MilestoneDone({ id, done, locale }: { id: number; done: boolean; locale: "en" | "pt" }) {
  const t = useTranslations("journey");
  const router = useRouter();
  const [on, setOn] = useState(done);
  const [win, setWin] = useState<WinId | null>(null);
  const [pending, start] = useTransition();
  const toggle = () => {
    const next = !on;
    setOn(next);
    start(async () => { const r = await toggleMilestoneAction(id, next); if (r.win) setWin(r.win); else router.refresh(); });
  };
  return (
    <>
      {win && <WinOverlay win={win} locale={locale} onClose={() => { setWin(null); router.refresh(); }} />}
      <button type="button" onClick={toggle} disabled={pending} aria-pressed={on}
        className={cn("mt-3 flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold ring-1 transition", on ? "bg-leaf text-white ring-leaf" : "bg-white text-ink/70 ring-ink/15")}>
        <Check className="size-4" />{on ? t("done") : t("mark_done")}
      </button>
    </>
  );
}

function CopyLink({ url, label, done }: { url: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" aria-label={label} onClick={async () => { await navigator.clipboard?.writeText(url).catch(() => {}); setCopied(true); }}
      className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-white/15 px-4 font-semibold text-white">
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? done : label}
    </button>
  );
}
