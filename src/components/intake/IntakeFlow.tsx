"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft, Loader2, Lock } from "lucide-react";
import { buildSteps, getAnswer, optionsFor, setAnswer, type Step } from "@/content/flow";
import { TRACK_CONTENT } from "@/content/tracks";
import { insightAfter } from "@/content/insights";
import { DEEP_TRACKS, LIFE_TRACKS, asList, type Edition, type IntakeAnswers, type Locale, type Track } from "@/domain/types";
import { completeIntakeAction, saveIntakeAction } from "@/app/start/actions";
import { cn } from "@/lib/utils";
import { OptionList } from "./OptionList";
import { VoiceText } from "./VoiceText";
import { Icon } from "@/components/ui/Icon";

const ADVANCE_MS = 170;
const stepUrl = (id: string) => `?s=${encodeURIComponent(id)}`;

export function IntakeFlow({
  initial, initialStep, edition, locale, inviterName,
}: {
  inviterName?: string | null;
  initial: IntakeAnswers;
  initialStep: string;
  edition: Edition;
  locale: Locale;
}) {
  const t = useTranslations("intake");
  const router = useRouter();
  const [answers, setAnswers] = useState<IntakeAnswers>(initial);
  const steps = useMemo(() => buildSteps(answers, edition), [answers, edition]);
  /** A rule-based reaction to the answer just given, shown on top of the next step. */
  const [insight, setInsight] = useState<{ at: string; text: string } | null>(null);
  // The current question lives in the URL (/start?s=<step>): Next.js keeps it in sync with back/forward,
  // so the arrow and the phone's back gesture both go exactly one question back.
  const params = useSearchParams();
  const urlStep = params.get("s");
  const stepId = urlStep && steps.some((s) => s.id === urlStep) ? urlStep
    : steps.some((s) => s.id === initialStep) ? initialStep : steps[0].id;
  /** Steps this tab pushed onto the history (so the arrow can use history.back()). */
  const pushed = useRef(0);
  const [overrideInferred, setOverrideInferred] = useState<Record<string, boolean>>({});
  const [finishing, startFinish] = useTransition();
  const index = Math.max(0, steps.findIndex((s) => s.id === stepId));
  const step = steps[index];
  // Slide direction and the insight bubble follow the step change (adjusting state during render).
  const [shown, setShown] = useState({ id: stepId, index, dir: 1 as 1 | -1 });
  if (shown.id !== stepId) {
    const d = index < shown.index ? -1 : 1;
    setShown({ id: stepId, index, dir: d });
    if (d === -1) setInsight(null);
  }
  const dir = shown.dir;

  // ---- persistence (debounced) ----
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ answers, stepId });
  useEffect(() => {
    latest.current = { answers, stepId };
  }, [answers, stepId]);
  const scheduleSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void saveIntakeAction(latest.current.answers, latest.current.stepId).catch(() => {});
    }, 600);
  }, []);
  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === "hidden") void saveIntakeAction(latest.current.answers, latest.current.stepId).catch(() => {});
    };
    document.addEventListener("visibilitychange", flush);
    return () => document.removeEventListener("visibilitychange", flush);
  }, []);

  // ---- navigation (device back button works) ----
  const go = useCallback((id: string, a?: IntakeAnswers) => {
    // A double tap must not push the same question twice (back would then need two taps).
    if (new URLSearchParams(window.location.search).get("s") === id) return;
    pushed.current += 1;
    history.pushState(null, "", stepUrl(id));
    window.scrollTo({ top: 0 });
    // Moving forward saves right away: progress is never lost, and each step reached is counted (drop-off).
    if (saveTimer.current) clearTimeout(saveTimer.current);
    latest.current = { answers: a ?? latest.current.answers, stepId: id };
    void saveIntakeAction(latest.current.answers, id).catch(() => {});
  }, []);

  // The URL always names the question on screen (reload lands on the same one). Keep history.state:
  // this can run before Next.js hooks history, and Next ignores back/forward to entries without its marker.
  useEffect(() => {
    if (urlStep !== stepId) history.replaceState(history.state, "", stepUrl(stepId));
  }, [urlStep, stepId]);

  // Going back (arrow or device): one less pushed step, and the saved step follows.
  const lastIndex = useRef(index);
  useEffect(() => {
    if (index < lastIndex.current) {
      pushed.current = Math.max(0, pushed.current - 1);
      window.scrollTo({ top: 0 });
      scheduleSave();
    }
    lastIndex.current = index;
  }, [index, scheduleSave]);

  const next = useCallback((a: IntakeAnswers = answers) => {
    const s = buildSteps(a, edition);
    const i = s.findIndex((x) => x.id === stepId);
    const n = s[i + 1];
    if (!n) return;
    const text = insightAfter(stepId, a, locale);
    setInsight(text ? { at: n.id, text } : null);
    go(n.id, a);
  }, [answers, edition, go, stepId, locale]);

  const back = () => {
    if (pushed.current > 0) history.back();
    // After a reload mid-intake there is nothing to go back to: swap the URL (null state lets Next.js sync the page).
    else if (index > 0) history.replaceState(null, "", stepUrl(steps[index - 1].id));
    else router.push("/"); // first question: back to the goal picker
  };

  const update = (a: IntakeAnswers) => {
    setAnswers(a);
    scheduleSave();
  };

  const pickAndAdvance = (s: Step, value: unknown) => {
    const a = setAnswer(answers, s, value);
    update(a);
    setTimeout(() => next(a), ADVANCE_MS);
  };

  const finish = () => {
    startFinish(async () => {
      const res = await completeIntakeAction(answers);
      if (res.ok) router.push("/plan");
    });
  };

  // ---- progress ----
  const progress = Math.round(((index + 1) / steps.length) * 100);
  const sectionLabel =
    step.type === "question" && step.section === "goal" && step.track
      ? TRACK_CONTENT[step.track].card.title[locale]
      : step.type === "goals" || step.type === "anchor"
        ? t("section_goals")
        : t("section_snapshot");

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),12px)] pb-[max(env(safe-area-inset-bottom),20px)]">
      <header className="sticky top-0 z-10 -mx-5 bg-paper/90 px-5 pt-2 pb-3 backdrop-blur">
        <div className="flex h-10 items-center gap-2">
          <button
            type="button"
            onClick={back}
            aria-label={t("back")}
            className="-ml-2 grid size-10 place-items-center rounded-full text-ink/70 active:bg-ink/5"
          >
            <ChevronLeft className="size-6" />
          </button>
          <span className="flex-1 truncate text-center text-sm font-semibold text-ink/50">{sectionLabel}</span>
          <span className="size-10" />
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-ink/8">
          <div className="h-full rounded-full bg-brand-500 transition-[width] duration-300 ease-out-soft" style={{ width: `${progress}%` }} />
        </div>
      </header>

      <main key={step.id} className={cn("flex flex-1 flex-col pt-6", dir === 1 ? "animate-step-in" : "animate-step-back")}>
        {index === 0 && (
          <p className="mb-5 max-w-[85%] self-start rounded-2xl rounded-tl-md bg-mist px-4 py-3 text-[15px] leading-snug">
            {inviterName ? t("hello_invited", { name: inviterName }) : t("hello")}
          </p>
        )}
        {insight?.at === step.id && (
          <p role="status" className="mb-5 max-w-[88%] self-start rounded-2xl rounded-tl-md bg-brand-50 px-4 py-3 text-[15px] leading-snug text-ink ring-1 ring-brand-100">
            {insight.text}
          </p>
        )}
        {step.type === "question" && (
          <QuestionStep
            step={step}
            answers={answers}
            edition={edition}
            locale={locale}
            showInferred={!!step.inferred && !overrideInferred[step.id] && getAnswer(answers, step) === undefined}
            onRejectInferred={() => setOverrideInferred((o) => ({ ...o, [step.id]: true }))}
            onPick={(v) => pickAndAdvance(step, v)}
            onChange={(v) => update(setAnswer(answers, step, v))}
            onVoice={(text, key) => {
              // One update from the latest answers: append the transcript and keep the clip (why only).
              setAnswers((prev) => {
                const cur = String(getAnswer(prev, step) ?? "").trim();
                let a = setAnswer(prev, step, cur ? `${cur} ${text}` : text);
                if (step.type === "question" && step.question.id === "why" && step.track) {
                  a = { ...a, perGoal: { ...a.perGoal, [step.track]: { ...a.perGoal[step.track], whyAudio: key } } };
                }
                return a;
              });
              scheduleSave();
            }}
            onNext={() => next()}
          />
        )}
        {step.type === "goals" && (
          <GoalsStep
            locale={locale}
            value={answers.goals}
            onChange={(goals) => update({ ...answers, goals, anchor: answers.anchor && goals.includes(answers.anchor) ? answers.anchor : goals[0] })}
            onNext={() => next()}
          />
        )}
        {step.type === "anchor" && (
          <>
            <Title text={t("anchor_title")} help={t("anchor_help")} />
            <OptionList
              locale={locale}
              options={answers.goals.map((g) => ({ id: g, icon: TRACK_CONTENT[g].card.icon, label: TRACK_CONTENT[g].card.title }))}
              value={answers.anchor}
              onPick={(id) => {
                const a = { ...answers, anchor: id as Track };
                update(a);
                setTimeout(() => next(a), ADVANCE_MS);
              }}
            />
          </>
        )}
        {step.type === "name" && (
          <>
            <Title text={t("name_title")} />
            <input
              autoFocus
              autoComplete="given-name"
              value={answers.name ?? ""}
              onChange={(e) => update({ ...answers, name: e.target.value.slice(0, 40) })}
              onKeyDown={(e) => e.key === "Enter" && (answers.name ?? "").trim() && finish()}
              placeholder={t("name_placeholder")}
              className="h-14 w-full rounded-2xl border-0 bg-white px-4 text-lg shadow-sm ring-1 ring-ink/10 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
            <BottomBar>
              <PrimaryButton disabled={!(answers.name ?? "").trim() || finishing} onClick={finish}>
                {finishing ? <Loader2 className="size-5 animate-spin" /> : t("build")}
              </PrimaryButton>
            </BottomBar>
          </>
        )}
      </main>
    </div>
  );
}

function Title({ text, help }: { text: string; help?: string }) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-[28px] leading-[1.15] font-extrabold tracking-tight text-balance">{text}</h1>
      {help && <p className="mt-2 text-[15px] text-ink/60">{help}</p>}
    </div>
  );
}

function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 -mx-5 mt-auto bg-gradient-to-t from-paper via-paper to-paper/0 px-5 pt-6 pb-[max(env(safe-area-inset-bottom),12px)]">
      {children}
    </div>
  );
}

function PrimaryButton({ children, disabled, onClick }: { children: React.ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex h-14 w-full items-center justify-center rounded-2xl bg-brand-500 text-lg font-semibold text-white shadow-lg shadow-brand-500/25 transition active:scale-[0.98] disabled:bg-ink/15 disabled:shadow-none"
    >
      {children}
    </button>
  );
}

function QuestionStep({
  step, answers, edition, locale, showInferred, onRejectInferred, onPick, onChange, onVoice, onNext,
}: {
  step: Extract<Step, { type: "question" }>;
  answers: IntakeAnswers;
  edition: Edition;
  locale: Locale;
  showInferred: boolean;
  onRejectInferred: () => void;
  onPick: (v: unknown) => void;
  onChange: (v: unknown) => void;
  onVoice: (text: string, key: string) => void;
  onNext: () => void;
}) {
  const t = useTranslations("intake");
  const q = step.question;
  const value = getAnswer(answers, step);
  const options = optionsFor(q, edition);

  if (showInferred && step.inferred) {
    const opt = options.find((o) => o.id === step.inferred);
    return (
      <>
        <Title text={t("sounds_like", { answer: opt?.label[locale] ?? "" })} />
        <div className="flex flex-col gap-2.5">
          <PrimaryButton onClick={() => onPick(step.inferred)}>{t("yes_right")}</PrimaryButton>
          <button type="button" onClick={onRejectInferred} className="h-14 rounded-2xl text-[17px] font-semibold text-ink/70 active:bg-ink/5">
            {t("not_quite")}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <Title text={q.prompt[locale]} help={q.help?.[locale]} />
      {q.private && (
        <p className="-mt-4 mb-5 flex items-center gap-1.5 text-sm font-medium text-ink/55"><Lock className="size-3.5" aria-hidden />{t("privacy_note")}</p>
      )}
      {q.kind === "single" && (
        <>
          <OptionList options={options} locale={locale} value={value as string | undefined} onPick={(id) => onPick(id)} />
          {q.optional && (
            <button type="button" onClick={onNext} className="mt-4 h-12 text-[15px] font-semibold text-ink/50">
              {t("skip")}
            </button>
          )}
        </>
      )}
      {q.kind === "multi" && (
        <>
          <OptionList
            options={options}
            locale={locale}
            multi
            value={asList(value as string | string[] | undefined)}
            onPick={(id) => {
              const cur = asList(value as string | string[] | undefined);
              if (cur.includes(id)) onChange(cur.filter((x) => x !== id));
              else if (!q.max || cur.length < q.max) onChange([...cur, id]);
            }}
          />
          <BottomBar>
            <PrimaryButton onClick={onNext} disabled={!q.optional && !asList(value as string | string[] | undefined).length}>
              {asList(value as string | string[] | undefined).length || !q.optional ? t("continue") : t("skip")}
            </PrimaryButton>
          </BottomBar>
        </>
      )}
      {(q.kind === "text" || q.kind === "voice") && (
        <>
          <VoiceText
            value={(value as string | undefined) ?? ""}
            onChange={(v) => onChange(v)}
            onVoice={onVoice}
            placeholder={q.placeholder?.[locale]}
            voice={q.kind === "voice"}
            rows={q.kind === "voice" ? 4 : 2}
          />
          <BottomBar>
            <PrimaryButton disabled={!q.optional && !String(value ?? "").trim()} onClick={onNext}>
              {String(value ?? "").trim() || !q.optional ? t("continue") : t("skip")}
            </PrimaryButton>
          </BottomBar>
        </>
      )}
    </>
  );
}

function GoalsStep({ locale, value, onChange, onNext }: { locale: Locale; value: Track[]; onChange: (g: Track[]) => void; onNext: () => void }) {
  const t = useTranslations("intake");
  const toggle = (g: Track) => onChange(value.includes(g) ? value.filter((x) => x !== g) : [...value, g]);
  return (
    <>
      <Title text={t("goals_title")} help={t("goals_help")} />
      <p className="mb-2 text-xs font-bold tracking-wider text-ink/40 uppercase">{t("deep")}</p>
      <div className="grid grid-cols-2 gap-2.5">{DEEP_TRACKS.map((g) => <GoalCard key={g} g={g} locale={locale} on={value.includes(g)} onToggle={toggle} />)}</div>
      <p className="mt-5 mb-2 text-xs font-bold tracking-wider text-ink/40 uppercase">{t("life")}</p>
      <div className="grid grid-cols-2 gap-2.5">
        {LIFE_TRACKS.map((g) => <GoalCard key={g} g={g} locale={locale} on={value.includes(g)} onToggle={toggle} />)}
        <GoalCard g="other" locale={locale} on={value.includes("other")} onToggle={toggle} />
      </div>
      <BottomBar>
        <PrimaryButton disabled={!value.length} onClick={onNext}>{t("continue")}</PrimaryButton>
      </BottomBar>
    </>
  );
}

function GoalCard({ g, locale, on, onToggle }: { g: Track; locale: Locale; on: boolean; onToggle: (g: Track) => void }) {
  const c = TRACK_CONTENT[g].card;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={() => onToggle(g)}
      className={cn(
        "flex min-h-28 flex-col items-start justify-between rounded-2xl border-2 bg-white p-3.5 text-left shadow-sm transition-[transform,border-color,background-color] duration-150 active:scale-[0.97]",
        on ? "border-brand-500 bg-brand-50" : "border-transparent ring-1 ring-ink/10",
      )}
    >
      <span className="grid size-11 place-items-center rounded-xl bg-brand-50"><Icon id={c.icon} size={24} /></span>
      <span className="mt-2 text-[15px] leading-tight font-semibold">{c.title[locale]}</span>
    </button>
  );
}
