"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, Loader2, Lock, MessageCircle, PartyPopper } from "lucide-react";
import { chooseLevelAction, completeTaskAction, moveAction, publishPageAction, signPlanAction } from "@/app/reveal/actions";
import type { PlanView } from "@/server/plan/view";
import type { Level } from "@/domain/types";
import { TRACK_CONTENT } from "@/content/tracks";
import { cn } from "@/lib/utils";
import { YearGrid } from "./YearGrid";
import { Icon } from "@/components/ui/Icon";
import { SampleCard, sampleParts } from "@/components/sample/SampleCard";
import dynamic from "next/dynamic";
import type { JourneyData } from "@/domain/journey";
import { trackClient } from "@/app/t/actions";

/** The climb animation lives in its own chunk. */
const Journey = dynamic(() => import("@/components/journey/Journey").then((m) => m.Journey), {
  ssr: false,
  loading: () => <div className="aspect-[360/560] w-full animate-pulse rounded-3xl bg-[#0a1630]" />,
});

// Nothing that sends people away (WhatsApp, invites) comes before the end: "hello" (say hi on WhatsApp) is last.
type Step = "journey" | "year" | "levels" | "first" | "taste" | "sign" | "share" | "hello";
const STEPS: Step[] = ["journey", "year", "levels", "first", "taste", "sign", "share", "hello"];
const TIMES = ["06:30", "07:30", "08:30", "12:00", "18:00", "20:00"];
const DOT = { green: "bg-leaf", yellow: "bg-sun", red: "bg-brand-600" } as const;

interface Me { name: string | null; edition: "us" | "br"; locale: "en" | "pt"; timezone: string; dailyTime: string | null }

export function Reveal({ view, me, journey }: { view: PlanView; appUrl: string; me: Me; journey: JourneyData | null }) {
  const t = useTranslations("reveal");
  const router = useRouter();
  const startAt: Step = view.plan.signedAt ? (view.page ? "hello" : "share") : view.plan.firstTaskDoneAt ? "sign" : journey?.goals.length ? "journey" : "year";
  const [step, setStep] = useState<Step>(startAt);
  const [pending, start] = useTransition();
  const go = (s: Step) => { setStep(s); window.scrollTo({ top: 0 }); };
  const next = () => go(STEPS[Math.min(STEPS.length - 1, STEPS.indexOf(step) + 1)]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),20px)] pb-[max(env(safe-area-inset-bottom),20px)]">
      <div className="mb-4 flex gap-1" aria-hidden>
        {STEPS.map((s, i) => <span key={s} className={cn("h-1 flex-1 rounded-full transition-colors", i <= STEPS.indexOf(step) ? "bg-brand-500" : "bg-ink/10")} />)}
      </div>
      <div key={step} className="flex flex-1 animate-step-in flex-col">
        {step === "journey" && journey && <JourneyStep journey={journey} locale={me.locale} onDone={next} />}
        {step === "year" && (
          <>
            <p className="text-sm font-bold tracking-widest text-brand-600 uppercase">{t("your_2027")}</p>
            {view.todayDay < "2027-01-01" && <p className="mt-2 text-[15px] text-ink/70">{t("headstart_help")}</p>}
            <h1 className="mt-2 mb-6 font-display text-[30px] leading-[1.1] font-extrabold tracking-tight text-balance">{view.plan.theme}</h1>
            <YearGrid goals={view.goals} labels={{ q: (n) => t("q", { n }), later: t("later"), anchor: t("anchor") }} />
            <Bottom><Primary onClick={next}>{t("next")}</Primary></Bottom>
          </>
        )}
        {step === "levels" && <Levels view={view} pending={pending} start={start} onDone={next} refresh={() => router.refresh()} />}
        {step === "first" && <FirstTask view={view} onDone={next} />}
        {step === "taste" && <Taste view={view} me={me} onDone={next} />}
        {step === "sign" && <Sign view={view} me={me} onDone={next} />}
        {step === "share" && <Share view={view} onDone={next} />}
        {step === "hello" && <Hello view={view} onPlan={() => router.push("/year")} />}
      </div>
    </div>
  );
}

function JourneyStep({ journey, locale, onDone }: { journey: JourneyData; locale: "en" | "pt"; onDone: () => void }) {
  const t = useTranslations("journey");
  const [ended, setEnded] = useState(false);
  return (
    <>
      <p className="mb-3 text-sm font-bold tracking-widest text-brand-600 uppercase">{t("ready")}</p>
      <Journey data={journey} mode="plan" locale={locale} onDone={() => setEnded(true)}
        footer={<Primary onClick={onDone} className="bg-white text-ink shadow-none">{t("details")}</Primary>} />
      {!ended && <button type="button" onClick={onDone} className="mt-3 h-11 text-sm font-semibold text-ink/50">{t("details")}</button>}
    </>
  );
}

function Bottom({ children }: { children: React.ReactNode }) {
  return <div className="sticky bottom-0 -mx-5 mt-auto bg-gradient-to-t from-paper via-paper to-paper/0 px-5 pt-6 pb-2">{children}</div>;
}
function Primary({ children, onClick, disabled, className }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; className?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={cn("flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-500 text-lg font-semibold text-white shadow-lg shadow-brand-500/25 transition active:scale-[0.98] disabled:bg-ink/15 disabled:shadow-none", className)}>
      {children}
    </button>
  );
}

function Levels({ view, pending, start, onDone, refresh }: { view: PlanView; pending: boolean; start: (fn: () => Promise<void>) => void; onDone: () => void; refresh: () => void }) {
  const t = useTranslations("reveal");
  const [levels, setLevels] = useState<Record<number, Level>>(() => Object.fromEntries(view.goals.map((g) => [g.id, g.level])));
  const cap = view.capacity;
  const pct = Math.min(100, Math.round(cap.pct * 100));
  const active = view.goals.filter((g) => g.status === "active");
  const pick = (goalId: number, lv: Level) => {
    setLevels((l) => ({ ...l, [goalId]: lv }));
    start(async () => { await chooseLevelAction(goalId, lv); refresh(); });
  };
  const move = (m: "sequence" | "shrink" | "stack" | "add_capacity") => start(async () => { await moveAction(m); refresh(); });
  type MoveId = "sequence" | "shrink" | "stack" | "add_capacity";
  const moves: MoveId[] = cap.state === "red" ? ["sequence", "shrink", ...(view.goals.length > 1 ? (["stack"] as MoveId[]) : []), "add_capacity"] : [];

  return (
    <>
      <h1 className="font-display text-[28px] leading-[1.15] font-extrabold tracking-tight">{t("levels_title")}</h1>
      <p className="mt-2 mb-5 text-[15px] text-ink/60">{t("levels_help")}</p>

      <div className="mb-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10" aria-live="polite">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-bold tracking-wider text-ink/50 uppercase">{t("capacity_title")}</p>
          <p className="text-sm font-semibold tabular-nums">{t("capacity_line", { used: cap.hoursUsed, avail: cap.hoursAvailable })}</p>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-ink/8">
          <div className={cn("h-full rounded-full transition-[width,background-color] duration-500 ease-out-soft", DOT[cap.state])} style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-[15px] font-medium">{t(`capacity_${cap.state}`)}</p>
        {moves.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {moves.map((m) => (
              <button key={m} type="button" disabled={pending} onClick={() => move(m)}
                className="rounded-xl bg-ink/[0.04] p-2.5 text-left ring-1 ring-ink/10 transition active:scale-[0.98] disabled:opacity-50">
                <span className="block text-[15px] font-semibold">{t(`move_${m}`)}</span>
                <span className="block text-xs text-ink/60">{t(`move_${m}_d`)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {active.map((g) => (
          <div key={g.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10">
            <div className="flex items-center gap-2">
              <Icon id={TRACK_CONTENT[g.track].card.icon} size={22} />
              <p className="flex-1 font-semibold">{g.title}</p>
              {g.private && <span className="flex items-center gap-1 text-xs text-ink/50"><Lock className="size-3" />{t("private")}</span>}
            </div>
            <div className="mt-3 flex flex-col gap-1.5" role="radiogroup">
              {(["floor", "target", "stretch"] as const).map((lv) => (
                <button key={lv} type="button" role="radio" aria-checked={levels[g.id] === lv} onClick={() => pick(g.id, lv)}
                  className={cn("flex items-start gap-3 rounded-xl p-2.5 text-left ring-1 transition", levels[g.id] === lv ? "bg-brand-50 ring-brand-500" : "ring-ink/10")}>
                  <span className={cn("mt-0.5 w-16 shrink-0 text-xs font-bold tracking-wide uppercase", levels[g.id] === lv ? "text-brand-700" : "text-ink/45")}>{t(lv)}</span>
                  <span className="text-[14px] leading-snug">{g.levels[lv]}</span>
                </button>
              ))}
            </div>
            {g.reason && <p className="mt-3 flex items-start gap-2 text-[14px] text-ink/70"><span className={cn("mt-1.5 size-2 shrink-0 rounded-full", DOT[g.realism])} />{g.reason}</p>}
          </div>
        ))}
      </div>
      <Bottom><Primary onClick={onDone} disabled={pending}>{pending ? <Loader2 className="size-5 animate-spin" /> : t("next")}</Primary></Bottom>
    </>
  );
}

function FirstTask({ view, onDone }: { view: PlanView; onDone: () => void }) {
  const t = useTranslations("reveal");
  const task = view.today;
  const [note, setNote] = useState("");
  const [done, setDone] = useState(task?.status === "done");
  const [pending, start] = useTransition();
  useEffect(() => { if (!task) onDone(); }, [task, onDone]);
  if (!task) return null;
  const finish = () => start(async () => {
    await completeTaskAction(task.id, "done", note, "reveal");
    setDone(true);
    navigator.vibrate?.(40);
  });
  return (
    <>
      <h1 className="font-display text-[28px] leading-[1.15] font-extrabold tracking-tight">{t("first_title")}</h1>
      <p className="mt-2 mb-5 text-[15px] text-ink/60">{t("first_help", { min: task.minutes })}</p>
      <div className={cn("rounded-3xl p-5 shadow-sm ring-1 transition-colors", done ? "bg-leaf/10 ring-leaf/40" : "bg-white ring-ink/10")}>
        <p className="text-xl leading-snug font-semibold">{task.title}</p>
        <p className="mt-2 text-sm text-ink/55">{t("first_minimum", { text: task.minimum })}</p>
        {!done && ["do", "decide", "track", "reflect"].includes(task.type) && (
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder={t("first_note")}
            className="mt-4 w-full resize-none rounded-2xl border-0 bg-paper p-3 text-[16px] ring-1 ring-ink/10 focus:ring-2 focus:ring-brand-500 focus:outline-none" />
        )}
        {done && (
          <p className="mt-4 flex items-center gap-2.5 text-lg font-semibold text-leaf">
            <span className="grid size-8 animate-pop place-items-center rounded-full bg-leaf text-white"><Check className="size-5" strokeWidth={3} /></span>
            {t("first_great")}
          </p>
        )}
      </div>
      {done && <p className="mt-4 animate-step-in text-[15px] text-ink/65">{t("first_after")}</p>}
      <Bottom>
        {done && <Primary onClick={onDone}>{t("next")}</Primary>}
        {!done && <Primary onClick={finish} disabled={pending} className="bg-leaf shadow-leaf/25">{pending ? <Loader2 className="size-5 animate-spin" /> : <><Check className="size-5" strokeWidth={3} /> {t("first_done")}</>}</Primary>}
      </Bottom>
    </>
  );
}

/** Last step: all set. Saying hi on WhatsApp is the one action left (it opens the free 24h window), so it comes at the very end. */
function Hello({ view, onPlan }: { view: PlanView; onPlan: () => void }) {
  const t = useTranslations("reveal");
  const canHello = !view.coach.greeted && !!view.coach.hello;
  return (
    <>
      <div className="grid size-24 place-items-center rounded-[28px] bg-leaf/10"><PartyPopper className="size-12 text-leaf" strokeWidth={1.6} aria-hidden /></div>
      <h1 className="mt-6 font-display text-[30px] leading-[1.1] font-extrabold tracking-tight text-balance">{t("done_title")}</h1>
      <p className="mt-3 text-[17px] leading-relaxed text-ink/75">{canHello ? t("hello_help") : t("done_help")}</p>
      <Bottom>
        {canHello && (
          <a href={view.coach.hello!} target="_blank" rel="noopener"
            className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-[#1fa855] text-lg font-semibold text-white shadow-lg shadow-[#1fa855]/25"><MessageCircle className="size-5" /> {t("hello_cta")}</a>
        )}
        {canHello
          ? <button type="button" onClick={onPlan} className="mt-1 h-12 w-full text-[15px] font-semibold text-ink/60">{t("to_plan")}</button>
          : <Primary onClick={onPlan}>{t("to_plan")}</Primary>}
      </Bottom>
    </>
  );
}

/** The free "first taste": real output from their answers, before we ever ask for money. */
function Taste({ view, me, onDone }: { view: PlanView; me: Me; onDone: () => void }) {
  const t = useTranslations("sample");
  const parts = sampleParts(view.sample);
  useEffect(() => { if (!parts.length) onDone(); else void trackClient("sample_viewed", { parts: parts.join("."), where: "reveal" }).catch(() => {}); }, [parts, onDone]);
  if (!parts.length || !view.sample) return null;
  return (
    <>
      <h1 className="font-display text-[28px] leading-[1.15] font-extrabold tracking-tight">{t("title")}</h1>
      <p className="mt-2 mb-5 text-[15px] text-ink/60">{t("help")}</p>
      <div className="flex flex-col gap-4 pb-4">
        {parts.map((p) => <SampleCard key={p} sample={view.sample!} part={p} edition={me.edition} locale={me.locale} name={me.name} />)}
      </div>
      <Bottom><Primary onClick={onDone}>{t("next")}</Primary></Bottom>
    </>
  );
}

function Sign({ view, me, onDone }: { view: PlanView; me: Me; onDone: () => void }) {
  const t = useTranslations("reveal");
  const [time, setTime] = useState(me.dailyTime && /^\d\d:\d\d$/.test(me.dailyTime) ? me.dailyTime : "07:30");
  const [tz, setTz] = useState(me.timezone);
  const [editTz, setEditTz] = useState(false);
  const [zones, setZones] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [signed, setSigned] = useState(false);
  const raf = useRef<number | null>(null);
  const started = useRef(0);
  const [, start] = useTransition();
  const HOLD_MS = 1600;
  const goal = view.goals.find((g) => g.anchor) ?? view.goals[0];
  const fmt = (z: string) => z.replaceAll("_", " ").replace(/^.*\//, "");
  const nowThere = useMemo(() => {
    try { return new Intl.DateTimeFormat(me.locale === "pt" ? "pt-BR" : "en-US", { hour: "numeric", minute: "2-digit", timeZone: tz }).format(new Date()); } catch { return ""; }
  }, [tz, me.locale]);

  const tick = (now: number) => {
    const p = Math.min(1, (now - started.current) / HOLD_MS);
    setProgress(p);
    if (p >= 1) {
      setSigned(true);
      navigator.vibrate?.([20, 30, 60]);
      start(async () => { await signPlanAction(time, tz); setTimeout(onDone, 1100); });
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };
  const down = () => { if (signed) return; started.current = performance.now(); raf.current = requestAnimationFrame(tick); };
  const up = () => { if (raf.current) cancelAnimationFrame(raf.current); if (!signed) setProgress(0); };
  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current); }, []);
  const openTz = () => {
    const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
    setZones(all.includes(tz) ? all : [tz, ...all]);
    setEditTz(true);
  };

  return (
    <>
      <h1 className="font-display text-[28px] leading-[1.15] font-extrabold tracking-tight">{t("time_title")}</h1>
      <div className="mt-5 grid grid-cols-3 gap-2" role="radiogroup">
        {TIMES.map((x) => (
          <button key={x} type="button" role="radio" aria-checked={time === x} onClick={() => setTime(x)}
            className={cn("h-12 rounded-xl text-[17px] font-semibold tabular-nums ring-1 transition", time === x ? "bg-ink text-white ring-ink" : "bg-white ring-ink/10")}>{x}</button>
        ))}
      </div>
      <input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} aria-label={t("time_title")} className="mt-2 h-12 w-full rounded-xl bg-white px-3 text-[17px] ring-1 ring-ink/10" />
      {editTz ? (
        <select value={tz} onChange={(e) => setTz(e.target.value)} aria-label={t("tz_label")} className="mt-2 h-12 w-full rounded-xl bg-white px-3 text-[16px] ring-1 ring-ink/10">
          {zones.map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}
        </select>
      ) : null}
      <p className="mt-2 text-sm text-ink/60">
        {t("tz_line", { tz: fmt(tz), now: nowThere })}{" "}
        {!editTz && <button type="button" onClick={openTz} className="font-semibold text-brand-600 underline underline-offset-2">{t("tz_change")}</button>}
      </p>

      <section className="mt-8 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10">
        <p className="text-xs font-bold tracking-widest text-brand-600 uppercase">{t("sign_title")}</p>
        <p className="mt-2 font-display text-[21px] leading-snug font-extrabold text-balance">
          {me.name ? t("sign_promise", { name: me.name, goal: goal?.title ?? "" }) : t("sign_promise_noname", { goal: goal?.title ?? "" })}
        </p>
        <ul className="mt-4 flex flex-col gap-2 text-[15px] text-ink/75">
          {[t("sign_gets_1", { time }), t("sign_gets_2"), t("sign_gets_3")].map((x) => (
            <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-leaf" strokeWidth={3} />{x}</li>
          ))}
        </ul>
      </section>
      <Bottom>
        <button
          type="button"
          onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}
          onContextMenu={(e) => e.preventDefault()}
          className={cn("relative flex h-16 w-full touch-none items-center justify-center overflow-hidden rounded-2xl text-lg font-semibold text-white select-none", signed ? "bg-leaf" : "bg-ink")}
        >
          <span className="absolute inset-y-0 left-0 bg-brand-500" style={{ width: `${progress * 100}%` }} aria-hidden />
          <span className="relative flex items-center gap-2">{signed ? <><Check className="size-5" strokeWidth={3} />{t("sign_signed")}</> : t("sign_hold")}</span>
        </button>
        <p className="text-center text-xs text-ink/45">{t("sign_help")}</p>
      </Bottom>
    </>
  );
}

function Share({ view, onDone }: { view: PlanView; onDone: () => void }) {
  const t = useTranslations("reveal");
  const [pub, setPub] = useState<number[]>(() => view.goals.filter((g) => g.isPublic && !g.private).map((g) => g.id));
  const [pending, start] = useTransition();
  // Inviting friends and copying the link live on the plan page (/year), after the reveal is complete.
  const publish = () => start(async () => { await publishPageAction(pub); onDone(); });
  return (
    <>
      <h1 className="font-display text-[28px] leading-[1.15] font-extrabold tracking-tight">{t("share_title")}</h1>
      <p className="mt-2 mb-5 text-[15px] text-ink/60">{t("share_help")}</p>
      <div className="flex flex-col gap-2">
        {view.goals.filter((g) => g.status !== "dropped").map((g) => {
          const on = pub.includes(g.id);
          return (
            <button key={g.id} type="button" role="switch" aria-checked={on} onClick={() => setPub((p) => (on ? p.filter((x) => x !== g.id) : [...p, g.id]))}
              className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 text-left shadow-sm ring-1 ring-ink/10">
              <Icon id={TRACK_CONTENT[g.track].card.icon} size={22} />
              <span className="flex-1 font-medium">{g.title}{g.private && <Lock className="ml-1.5 inline size-3.5 text-ink/40" />}</span>
              <span className={cn("relative h-7 w-12 rounded-full transition-colors", on ? "bg-leaf" : "bg-ink/15")}>
                <span className={cn("absolute top-0.5 size-6 rounded-full bg-white shadow transition-transform", on ? "translate-x-5.5" : "translate-x-0.5")} />
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-ink/50">{t("share_private_note")}</p>
      <Bottom>
        <Primary onClick={publish} disabled={pending}>{pending ? <Loader2 className="size-5 animate-spin" /> : t("publish")}</Primary>
        <button type="button" onClick={onDone} className="mt-1 h-12 w-full text-[15px] text-ink/50">{t("skip")}</button>
      </Bottom>
    </>
  );
}
