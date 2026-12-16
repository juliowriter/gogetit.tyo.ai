"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, RotateCcw } from "lucide-react";
import { MOUNTAIN, RANGE, SNOW, SUMMIT, TRAIL_D, TRAIL_LENGTH, VIEW, monthAt, pointAt, stopsFor, type JourneyData } from "@/domain/journey";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { Confetti } from "./Confetti";
import { trackClient } from "@/app/t/actions";

const GOAL_COLORS = ["#ffd166", "#7dd3fc", "#f9a8d4"];
const INTRO_MS = 900;
/** Moving time for the whole year; the climb also stops at each milestone flag so its caption can be read. */
const FULL_CLIMB_MS = 9000;
const SUMMIT_MS = 1800;
/** Pause at each flag: ~1.8 s with few milestones, never under 1.1 s (many goals ⇒ many flags). */
const pauseFor = (n: number) => Math.round(Math.max(1100, Math.min(1800, 7200 / Math.max(1, n))));

/** Timeline: move (eased) to each flag, wait there, then on to the next; returns p (0..end) for elapsed ms. */
function timeline(stopTs: number[], end: number, moveMs: number, pauseMs: number) {
  const points = [...stopTs.filter((t) => t > 0 && t < end), end];
  const segs: { from: number; to: number; start: number; move: number; pause: number }[] = [];
  let at = 0, from = 0;
  for (const [i, to] of points.entries()) {
    const move = Math.max(350, moveMs * (to - from));
    const pause = i < points.length - 1 ? pauseMs : 0;
    segs.push({ from, to, start: at, move, pause });
    at += move + pause;
    from = to;
  }
  return {
    total: at,
    at(ms: number) {
      const s = segs.find((x) => ms < x.start + x.move + x.pause) ?? segs[segs.length - 1];
      const k = Math.min(1, Math.max(0, (ms - s.start) / s.move));
      return s.from + (s.to - s.from) * ease(k);
    },
  };
}

type Phase = "intro" | "climb" | "summit" | "done";
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * The year as a climb: the trail draws itself from January (base) to December (summit),
 * flags pop at each milestone, and the goal waits at the top.
 * mode "plan": the full climb (the plan, at the reveal). mode "progress": stops at today, the rest of the trail is ghosted.
 * Pure SVG + requestAnimationFrame; only transform/opacity/stroke-dashoffset change per frame.
 */
export function Journey({
  data, mode = "plan", locale, footer, onDone, autoPlay = true, where = "reveal",
}: {
  where?: "reveal" | "public" | "year";
  data: JourneyData;
  mode?: "plan" | "progress";
  locale: "en" | "pt";
  footer?: React.ReactNode;
  onDone?: () => void;
  autoPlay?: boolean;
}) {
  const t = useTranslations("journey");
  const stops = useMemo(() => stopsFor(data.goals), [data.goals]);
  const end = mode === "progress" && data.today != null ? data.today : 1;
  const atSummit = end >= 1;
  const moveMs = Math.max(2600, FULL_CLIMB_MS * end) / Math.max(end, 1e-3);
  const anchor = data.goals.find((g) => g.anchor) ?? data.goals[0];

  const [phase, setPhase] = useState<Phase>("intro");
  const [month, setMonth] = useState(0);
  const [reached, setReached] = useState(0);
  const [run, setRun] = useState(0);
  const trailRef = useRef<SVGPathElement>(null);
  const avatarRef = useRef<SVGGElement>(null);
  const dawnRef = useRef<HTMLDivElement>(null);
  const raf = useRef<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const monthName = useCallback((m: number) => new Intl.DateTimeFormat(locale === "pt" ? "pt-BR" : "en-US", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2027, m, 15))), [locale]);

  /** Draw one frame at climb fraction p (0..end). */
  const paint = useCallback((p: number) => {
    const pt = pointAt(p);
    avatarRef.current?.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
    if (trailRef.current) trailRef.current.style.strokeDashoffset = String(TRAIL_LENGTH * (1 - p));
    if (dawnRef.current) dawnRef.current.style.opacity = String(Math.min(1, p * 1.1));
  }, []);

  const clear = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const finish = useCallback(() => {
    clear();
    paint(end);
    setMonth(monthAt(end));
    setReached(stops.filter((s) => s.t <= end + 1e-6).length);
    setPhase("done");
    onDone?.();
    void trackClient("journey_completed", { where, skipped: true }).catch(() => {});
  }, [end, paint, stops, onDone, where]);

  useEffect(() => {
    if (!autoPlay && run === 0) return;
    void trackClient(run === 0 ? "journey_played" : "journey_replayed", { where, mode }).catch(() => {});
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { timers.current.push(setTimeout(finish, 0)); return clear; }
    timers.current.push(setTimeout(() => { paint(0); setMonth(0); setReached(0); setPhase("intro"); }, 0));
    let startAt = 0;
    let lastReached = 0;
    let lastMonth = 0;
    const tl = timeline([...new Set(stops.map((s) => s.t))].sort((a, b) => a - b), end, moveMs, pauseFor(stops.length));
    const frame = (now: number) => {
      if (!startAt) startAt = now;
      const k = Math.min(1, (now - startAt) / tl.total);
      const p = k >= 1 ? end : tl.at(now - startAt);
      paint(p);
      const m = monthAt(p);
      if (m !== lastMonth) { lastMonth = m; setMonth(m); }
      const r = stops.filter((s) => s.t <= p + 1e-6).length;
      if (r !== lastReached) { lastReached = r; setReached(r); navigator.vibrate?.(8); }
      if (k < 1) raf.current = requestAnimationFrame(frame);
      else if (atSummit) {
        setPhase("summit");
        navigator.vibrate?.([20, 40, 80]);
        timers.current.push(setTimeout(() => { setPhase("done"); onDone?.(); void trackClient("journey_completed", { where, skipped: false }).catch(() => {}); }, SUMMIT_MS));
      } else { setPhase("done"); onDone?.(); void trackClient("journey_completed", { where, skipped: false }).catch(() => {}); }
    };
    timers.current.push(setTimeout(() => { setPhase("climb"); raf.current = requestAnimationFrame(frame); }, INTRO_MS));
    return clear;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  const playing = phase === "intro" || phase === "climb";
  const current = reached > 0 ? stops[reached - 1] : null;
  const here = pointAt(end);

  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0a1630] text-white select-none" data-phase={phase}>

      <div
        className="relative w-full"
        style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}` }}
        onClick={() => playing && finish()}
        role={playing ? "button" : undefined}
        aria-label={playing ? t("skip") : undefined}
      >
        {/* Sky: night → dawn as the year goes on */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a1630] via-[#13244d] to-[#1d3b7a]" />
        <div ref={dawnRef} className="absolute inset-0 bg-gradient-to-b from-[#3b6cf6] via-[#f59e8b] to-[#ffd8a8] opacity-0" />
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="absolute inset-0 size-full" aria-hidden>
          <defs>
            <linearGradient id="jm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2a4a8f" /><stop offset="1" stopColor="#0e1f45" />
            </linearGradient>
            <linearGradient id="jr" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4d6db5" stopOpacity=".55" /><stop offset="1" stopColor="#1b3068" stopOpacity=".55" />
            </linearGradient>
            <radialGradient id="jg"><stop offset="0" stopColor="#fff3c4" /><stop offset="1" stopColor="#ffd166" stopOpacity="0" /></radialGradient>
          </defs>
          {STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" className="animate-twinkle" style={{ animationDelay: `${(i % 7) * 0.4}s` }} />)}
          <polygon points={RANGE} fill="url(#jr)" />
          <polygon points={MOUNTAIN} fill="url(#jm)" />
          <polygon points={SNOW} fill="#e8f0ff" opacity=".9" />

          {/* Summit glow: the goal is waiting */}
          <circle cx={SUMMIT.x} cy={SUMMIT.y} r={phase === "summit" || (phase === "done" && atSummit) ? 70 : 34} fill="url(#jg)" className="transition-[r] duration-700" opacity=".9" />
          <path d={starPath(SUMMIT.x, SUMMIT.y - 2, 11, 5)} fill="#ffd166" className={cn(phase === "summit" && "animate-pop")} style={{ transformOrigin: `${SUMMIT.x}px ${SUMMIT.y}px` }} />

          {/* Trail: ghost (all year) and drawn (walked) */}
          <path d={TRAIL_D} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" />
          <path ref={trailRef} d={TRAIL_D} fill="none" stroke="#ffd166" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
            style={{ strokeDasharray: TRAIL_LENGTH, strokeDashoffset: TRAIL_LENGTH }} />

          {/* Flags */}
          {stops.map((s, i) => {
            const p = pointAt(s.t);
            const on = i < reached;
            const color = GOAL_COLORS[s.goalIndex] ?? GOAL_COLORS[0];
            return (
              <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`} opacity={on ? 1 : 0.35}>
                <g className={cn(on && "animate-pop")} style={{ transformOrigin: "0 0" }}>
                  <line x1="0" y1="0" x2="0" y2="-20" stroke="#fff" strokeWidth="1.6" />
                  <path d="M0 -20 L14 -15.5 L0 -11 Z" fill={on ? color : "#fff"} />
                  {mode === "progress" && s.done && <circle cx="0" cy="0" r="5" fill="#1f9d6b" stroke="#fff" strokeWidth="1.5" />}
                </g>
              </g>
            );
          })}

          {/* The climber */}
          <g ref={avatarRef} transform={`translate(${pointAt(0).x} ${pointAt(0).y})`}>
            <circle r="13" fill="#1877f2" stroke="#fff" strokeWidth="2.5" />
            <text textAnchor="middle" dy="5" fontSize="14" fontWeight="800" fill="#fff">{(data.name[0] ?? "★").toUpperCase()}</text>
          </g>
        </svg>

        {/* Month ticker */}
        <div className={cn("pointer-events-none absolute inset-x-0 top-3 text-center transition-opacity duration-500", phase === "done" && atSummit ? "opacity-0" : "opacity-100")}>
          <p className="text-[11px] font-bold tracking-[0.2em] text-white/70 uppercase">{t("year_of", { name: data.name || "—" })}</p>
          <p key={month} className="animate-step-in font-display text-2xl font-extrabold capitalize tabular-nums">{monthName(month)} 2027</p>
        </div>

        {/* "Julio is here" (progress mode, mid-year) */}
        {mode === "progress" && !atSummit && phase === "done" && (
          <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-[170%] animate-pop rounded-full bg-white px-3 py-1 text-sm font-bold whitespace-nowrap text-ink shadow-lg"
            style={{ left: `${(here.x / VIEW.w) * 100}%`, top: `${(here.y / VIEW.h) * 100}%` }}>
            {t("here", { name: data.name || "—" })}
          </div>
        )}

        {/* Milestone caption while climbing */}
        {playing && current && (
          <div key={reached} className="pointer-events-none absolute inset-x-4 bottom-4 flex animate-step-in items-center gap-3 rounded-2xl bg-white/95 p-3 text-ink shadow-xl">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: GOAL_COLORS[current.goalIndex] }}><Icon id={current.icon} size={22} /></span>
            <span className="min-w-0">
              <span className="block text-[11px] font-bold tracking-wider text-ink/50 uppercase">{t("by_quarter", { q: current.quarter })}</span>
              <span className="line-clamp-2 block text-[15px] leading-snug font-semibold">{current.title}</span>
            </span>
          </div>
        )}
        {playing && <p className="pointer-events-none absolute inset-x-0 bottom-1 text-center text-[11px] text-white/50">{current ? "" : t("skip")}</p>}

        {phase === "summit" && <Confetti />}
      </div>

      {/* The end: the goal, reached (or still waiting at the top) */}
      {phase === "done" && (
        <div className="relative animate-step-in px-5 pt-1 pb-5">
          <p className="text-xs font-bold tracking-[0.2em] text-[#ffd166] uppercase">{t("summit_date")}</p>
          {anchor && <p className="mt-1 font-display text-[26px] leading-[1.12] font-extrabold text-balance">{anchor.outcome}</p>}
          {data.goals.filter((g) => g !== anchor).map((g) => (
            <p key={g.id} className="mt-2 flex items-center gap-2 text-[15px] text-white/85"><Check className="size-4 shrink-0 text-[#ffd166]" />{g.outcome}</p>
          ))}
          {data.why && <p className="mt-4 border-l-2 border-[#ffd166] pl-3 text-[15px] leading-snug text-white/85 italic">{t("because", { why: data.why })}</p>}
          <div className="mt-5 flex flex-col gap-2">
            {footer}
            <button type="button" onClick={() => setRun((r) => r + 1)} className="mx-auto flex h-11 items-center gap-1.5 px-4 text-sm font-semibold text-white/70">
              <RotateCcw className="size-4" />{t("replay")}
            </button>
          </div>
        </div>
      )}
      {!autoPlay && run === 0 && phase === "intro" && (
        <button type="button" onClick={() => setRun(1)} className="absolute inset-0 grid place-items-center bg-black/30 text-lg font-bold">{t("play")}</button>
      )}
    </div>
  );
}

/** Fixed star field (deterministic, so server and client render the same). */
const STARS: [number, number, number][] = Array.from({ length: 34 }, (_, i) => [((i * 97) % 350) + 5, ((i * 53) % 230) + 8, i % 5 === 0 ? 1.4 : 0.8]);

function starPath(cx: number, cy: number, R: number, r: number) {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 ? r : R;
    d += `${i ? "L" : "M"}${(cx + rad * Math.cos(a)).toFixed(1)} ${(cy + rad * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}Z`;
}
