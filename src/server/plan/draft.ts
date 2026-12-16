import { buildPlan, type PlanDraft, type PlanOptions } from "@/domain/plan";
import { allocateDays } from "@/domain/schedule";
import { startContext } from "@/domain/start";
import { TRIAL_DAYS } from "@/domain/offer-clock";
import { primary, type Edition, type IntakeAnswers, type Level, type Locale, type Track } from "@/domain/types";
import { SCALE_TIERS, TRACK_CONTENT } from "@/content/tracks";
import { FIRST_TASK, TASK_LIBRARY, type TaskTemplate } from "@/content/tasks";
import { fillTemplate, money } from "@/lib/format";

export interface DraftGoal {
  track: Track;
  title: string;
  levels: Record<Level, string>;
  milestones: string[];
  obstacle?: string;
  ifThen?: string;
  why?: string;
  whyAudio?: string;
  realismLine: string;
}
export interface DraftTask { offset: number; track: Track; templateId: string; type: TaskTemplate["type"]; minutes: number; tool?: string; title: string; minimum: string }
export interface Draft {
  plan: PlanDraft;
  theme: string;
  goals: DraftGoal[];
  firstTask: DraftTask;
  week: DraftTask[];
}

/** AI-written wording; every field optional, validated & merged over the deterministic draft. */
export interface AiWording {
  theme?: string;
  goals?: { track: string; title?: string; levels?: Partial<Record<Level, string>>; milestones?: string[]; ifThen?: string; realismLine?: string }[];
  firstTask?: { title?: string; minimum?: string };
  tasks?: { templateId: string; title?: string; minimum?: string }[];
}

const REALISM: Record<string, { en: string; pt: string }> = {
  fits: { en: "Fits your week with room to spare.", pt: "Cabe na sua semana com folga." },
  big_goal: { en: "Big goal. The plan breaks it into quarters so you can see every step.", pt: "Meta grande. O plano divide em trimestres para você ver cada passo." },
  stretch_level: { en: "A stretch: doable if you protect the time.", pt: "Desafiador: dá certo se você proteger o tempo." },
  tight_deadline: { en: "The deadline is tight for this kind of goal.", pt: "O prazo está apertado para esse tipo de meta." },
  over_capacity: { en: "Together, your goals need more hours than you have.", pt: "Juntas, suas metas pedem mais horas do que você tem." },
  later: { en: "Waiting in 'Later in 2027' until capacity frees up.", pt: "Na fila 'Mais tarde em 2027' até sobrar espaço." },
  debt_free_in_year: { en: "At this pace you're debt-free within the year.", pt: "Nesse ritmo você quita tudo dentro do ano." },
  debt_partial_in_year: { en: "Big progress this year; full payoff runs into 2028.", pt: "Grande avanço no ano; a quitação total vai até 2028." },
  payment_below_interest: { en: "The payment doesn't cover the interest yet. We need a trade-off.", pt: "A parcela ainda não cobre os juros. Precisamos de um ajuste." },
  down_payment_in_year: { en: "You reach the down payment this year.", pt: "Você chega na entrada ainda este ano." },
  down_payment_partial: { en: "Solid savings this year; the full down payment lands in 2028.", pt: "Poupança sólida este ano; a entrada completa chega em 2028." },
  no_savings_budget: { en: "There's no monthly budget for savings yet.", pt: "Ainda não há orçamento mensal para guardar." },
};

const THEME: Record<Track, { en: string; pt: string }> = {
  job: { en: "2027 is the year I land the work I deserve.", pt: "2027 é o ano em que conquisto o trabalho que mereço." },
  start_business: { en: "2027 is the year I go from idea to owner.", pt: "2027 é o ano em que saio da ideia e viro dono(a)." },
  grow_business: { en: "2027 is the year my business takes off.", pt: "2027 é o ano em que meu negócio decola." },
  debt: { en: "2027 is the year I take back control of my money.", pt: "2027 é o ano em que retomo o controle do meu dinheiro." },
  home: { en: "2027 is the year I get closer to my own front door.", pt: "2027 é o ano em que chego mais perto da minha casa." },
  health: { en: "2027 is the year I get my energy back.", pt: "2027 é o ano em que recupero minha energia." },
  english: { en: "2027 is the year I speak up in English.", pt: "2027 é o ano em que eu falo inglês." },
  family: { en: "2027 is the year I show up for the people I love.", pt: "2027 é o ano em que estou presente para quem eu amo." },
  faith: { en: "2027 is the year I grow from the inside out.", pt: "2027 é o ano em que cresço de dentro para fora." },
  other: { en: "2027 is the year I finally do it.", pt: "2027 é o ano em que finalmente faço acontecer." },
};

export function buildDraft(answers: IntakeAnswers, edition: Edition, locale: Locale, opts: PlanOptions = {}): Draft {
  // Late starters: money math over the months that are left (December head start and early January = 12).
  const plan = buildPlan(answers, edition, { monthsLeft: startContext(new Date().toISOString().slice(0, 10)).monthsLeft, ...opts });
  const L = (t: { en: string; pt: string }) => t[locale];

  const goals: DraftGoal[] = plan.goals.map((g) => {
    const c = TRACK_CONTENT[g.track];
    const a = answers.perGoal[g.track] ?? {};
    const role = String(a.specific?.role ?? "").trim();
    const vars: Record<string, string | number | undefined> = {
      role: role || (locale === "pt" ? "a vaga certa" : "the right role"),
      goal: a.freeText?.trim() || L(c.card.title),
      floor: money(g.money.floor, edition), target: money(g.money.target, edition), stretch: money(g.money.stretch, edition),
    };
    for (const [k, v] of Object.entries(g.facts)) if (typeof v === "number" && /^(left|saved|balance|downGoal)/.test(k)) vars[k] = money(v, edition);
    let levelTpl = c.levels;
    if (g.track === "debt" && g.facts.renegotiate) {
      vars.payForYear = money(Number(g.facts.payForYear), edition);
      levelTpl = {
        floor: { en: "Debts listed, rates renegotiated, balance stops growing", pt: "Dívidas listadas, juros renegociados, saldo para de crescer" },
        target: { en: "Renegotiated and paying {target}/month, every month", pt: "Renegociado e pagando {target}/mês, todo mês" },
        stretch: { en: "Pay {payForYear}/month after renegotiating: debt-free by Dec 31", pt: "Pagar {payForYear}/mês depois de renegociar: livre das dívidas em 31/12" },
      };
    }
    if (g.track === "debt" && !g.facts.renegotiate) {
      const free = { en: "Paying {%s}/month: debt-free in {months_%s} months", pt: "Pagando {%s}/mês: livre das dívidas em {months_%s} meses" };
      const lv = { ...levelTpl };
      for (const k of ["floor", "target", "stretch"] as const) {
        const left = Number(g.facts[`left${k[0].toUpperCase()}${k.slice(1)}`]);
        vars[`months_${k}`] = Number(g.facts[`months${k[0].toUpperCase()}${k.slice(1)}`]);
        if (left === 0) lv[k] = { en: free.en.replaceAll("%s", k), pt: free.pt.replaceAll("%s", k) };
      }
      levelTpl = lv;
    }
    // Business ambition ("how big?") sets the levels and, for 10x+ / startups, the milestones.
    const tier = (g.track === "grow_business" || g.track === "start_business") ? SCALE_TIERS[String(a.specific?.scale ?? "")] : undefined;
    if (tier) levelTpl = tier.levels;
    const milestoneTpl = tier?.milestones ?? c.milestones;
    if (tier?.scaleGoal) vars.scaleGoal = tier.scaleGoal;
    const obstacle = c.obstacles.find((o) => o.id === primary(a.obstacle)) ?? c.obstacles[0];
    const title =
      g.track === "job" && role ? (locale === "pt" ? `Trabalhar como ${role}` : `Work as ${role}`)
      : g.track === "other" && a.freeText ? a.freeText.trim().slice(0, 80)
      : L(c.card.title);
    return {
      track: g.track,
      title,
      levels: { floor: fillTemplate(L(levelTpl.floor), vars), target: fillTemplate(L(levelTpl.target), vars), stretch: fillTemplate(L(levelTpl.stretch), vars) },
      milestones: milestoneTpl.map((m) => fillTemplate(L(m), vars)),
      obstacle: obstacle?.id,
      ifThen: obstacle ? L(obstacle.ifThen) : undefined,
      why: a.why,
      whyAudio: a.whyAudio,
      realismLine: L(tier?.big && (g.reason === "fits" || g.reason === "stretch_level") ? REALISM.big_goal : REALISM[g.reason] ?? REALISM.fits),
    };
  });

  const anchor = plan.goals.find((g) => g.anchor)?.track ?? plan.goals[0]?.track ?? "other";
  const ft = FIRST_TASK[anchor];
  const firstTask: DraftTask = { offset: 0, track: anchor, templateId: ft.id, type: ft.type, minutes: ft.minutes, tool: ft.tool, title: L(ft.title), minimum: L(ft.minimum) };

  // Free week = 7 days: first task (day 1) + days 2–7. Paid users get weekly top-ups after that.
  const days = allocateDays(plan.goals, TRIAL_DAYS - 1);
  const cursor = new Map<Track, number>();
  const week: DraftTask[] = days.map((track, i) => {
    const lib = TASK_LIBRARY[track];
    const idx = cursor.get(track) ?? 0;
    cursor.set(track, idx + 1);
    const t = lib[idx % lib.length];
    return { offset: i + 1, track, templateId: t.id, type: t.type, minutes: t.minutes, tool: t.tool, title: L(t.title), minimum: L(t.minimum) };
  });

  return { plan, theme: L(THEME[anchor]), goals, firstTask, week };
}

const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : undefined);

/** Merge validated AI wording over the deterministic draft. Numbers for debt/home stay deterministic. */
export function mergeWording(d: Draft, ai: AiWording | null | undefined): Draft {
  if (!ai) return d;
  const out: Draft = structuredClone(d);
  out.theme = clean(ai.theme, 120) || d.theme;
  for (const g of out.goals) {
    const w = ai.goals?.find((x) => x.track === g.track);
    if (!w) continue;
    g.title = clean(w.title, 80) || g.title;
    if (g.track !== "debt" && g.track !== "home") {
      for (const lv of ["floor", "target", "stretch"] as const) g.levels[lv] = clean(w.levels?.[lv], 160) || g.levels[lv];
    }
    if (w.milestones?.length === 4) g.milestones = w.milestones.map((m, i) => clean(m, 140) || g.milestones[i]);
    g.ifThen = clean(w.ifThen, 220) || g.ifThen;
    g.realismLine = clean(w.realismLine, 160) || g.realismLine;
  }
  out.firstTask.title = clean(ai.firstTask?.title, 200) || d.firstTask.title;
  out.firstTask.minimum = clean(ai.firstTask?.minimum, 200) || d.firstTask.minimum;
  for (const t of out.week) {
    const w = ai.tasks?.find((x) => x.templateId === t.templateId);
    if (!w) continue;
    t.title = clean(w.title, 200) || t.title;
    t.minimum = clean(w.minimum, 200) || t.minimum;
  }
  return out;
}
