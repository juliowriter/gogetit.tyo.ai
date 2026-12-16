import { CAPACITY, DEBT_APR, DEFAULT_PROFILES, HOURS_VALUE, MONEY_VALUE, PLANNING_FACTOR, type EffortProfile } from "./rules";
import { balanceAfter, monthsToPayoff, monthsToSave, paymentFor, roundMoney } from "./money";
import type { Edition, GoalAnswers, IntakeAnswers, Level, Realism, Track } from "./types";

export type Quarter = 1 | 2 | 3 | 4;
export type Move = "sequence" | "shrink" | "stack" | "add_capacity";

export interface GoalPlan {
  track: Track;
  anchor: boolean;
  status: "active" | "later";
  startQuarter: Quarter;
  level: Level;
  hours: Record<Level, number>;
  money: Record<Level, number>;
  realism: Realism;
  /** Machine-readable reason code; UI/AI turn it into one line of text. */
  reason: string;
  /** Numbers for level copy (e.g. debt amounts). */
  facts: Record<string, number | string>;
  stackWith?: Track;
}

export interface Capacity {
  hoursAvailable: number;
  hoursUsed: number;
  moneyAvailable: number;
  moneyUsed: number;
  pct: number; // max of hours/money use, 0..n
  state: Realism;
}

export interface PlanDraft {
  edition: Edition;
  goals: GoalPlan[];
  capacity: Capacity;
  moves: Move[];
}

export interface PlanOptions {
  profiles?: Partial<Record<Track, EffortProfile>>;
  /** Months left in the plan year (Jan 1 start = 12). */
  monthsLeft?: number;
  /** Overrides chosen by the person via the four moves. */
  levelOverrides?: Partial<Record<Track, Level>>;
  laterTracks?: Track[];
  startOverrides?: Partial<Record<Track, Quarter>>;
  extraHours?: number;
}

/** Tracks that feed each other: doing one helps the other. */
export const STACKS: [Track, Track][] = [
  ["english", "job"],
  ["english", "grow_business"],
  ["debt", "home"],
  ["start_business", "grow_business"],
  ["health", "faith"],
];

/** Dependencies: second can't fully start before the first is under way. */
export const DEPENDS: { track: Track; after: Track; quarters: number }[] = [
  { track: "home", after: "debt", quarters: 2 }, // credit before mortgage
];

const num = (v: unknown, d = 0) => (typeof v === "string" && v !== "" && !isNaN(Number(v)) ? Number(v) : d);

/** Range ids from the track-specific questions → numbers (edition currency). */
export const DEBT_RANGES: Record<Edition, Record<string, number>> = {
  us: { lt5k: 3000, "5_15k": 10000, "15_30k": 22000, "30_60k": 45000, "60k_plus": 80000 },
  br: { lt5k: 3000, "5_20k": 12000, "20_50k": 35000, "50_100k": 75000, "100k_plus": 140000 },
};
export const DOWN_RANGES: Record<Edition, Record<string, number>> = {
  us: { lt10k: 8000, "10_25k": 18000, "25_50k": 38000, "50k_plus": 65000 },
  br: { lt30k: 25000, "30_80k": 55000, "80_150k": 115000, "150k_plus": 200000 },
};
export const SAVED_RANGES: Record<Edition, Record<string, number>> = {
  us: { "0": 0, lt2k: 1000, "2_10k": 6000, "10k_plus": 15000 },
  br: { "0": 0, lt5k: 2500, "5_20k": 12000, "20k_plus": 30000 },
};

function goalMoney(track: Track, edition: Edition, a: GoalAnswers | undefined, budgetShare: number, monthsLeft: number) {
  const s = a?.specific ?? {};
  if (track === "debt") {
    const balance = DEBT_RANGES[edition][String(s.owed ?? "")] ?? num(s.owed, 0);
    const apr = DEBT_APR[edition];
    // Minimum that makes real progress: interest + 1% of principal.
    const minPay = Math.max(edition === "us" ? 50 : 100, Math.ceil((balance * (apr / 12 + 0.01)) / 10) * 10);
    const target = Math.max(roundMoney(minPay * 1.25, 10), roundMoney(budgetShare, 10));
    const money = { floor: minPay, target, stretch: roundMoney(target * 1.4, 10) };
    const facts = {
      balance,
      apr,
      monthsFloor: monthsToPayoff(balance, apr, money.floor),
      monthsTarget: monthsToPayoff(balance, apr, money.target),
      monthsStretch: monthsToPayoff(balance, apr, money.stretch),
      leftFloor: balanceAfter(balance, apr, money.floor, monthsLeft),
      leftTarget: balanceAfter(balance, apr, money.target, monthsLeft),
      leftStretch: balanceAfter(balance, apr, money.stretch, monthsLeft),
      payForYear: paymentFor(balance, apr, monthsLeft),
      /** 1 when their budget can't reach the progress-making minimum: copy switches to "renegotiate first". */
      renegotiate: budgetShare < minPay ? 1 : 0,
    };
    return { money, facts, months: facts.monthsTarget };
  }
  if (track === "home") {
    const goal = DOWN_RANGES[edition][String(s.down ?? "")] ?? num(s.down, 0);
    const saved = SAVED_RANGES[edition][String(s.saved ?? "0")] ?? 0;
    const target = roundMoney(budgetShare, 10);
    const money = { floor: roundMoney(target * 0.6, 10), target, stretch: roundMoney(target * 1.4, 10) };
    const facts = {
      downGoal: goal,
      saved,
      monthsTarget: monthsToSave(goal, saved, money.target),
      savedFloor: saved + money.floor * monthsLeft,
      savedTarget: saved + money.target * monthsLeft,
      savedStretch: saved + money.stretch * monthsLeft,
    };
    return { money, facts, months: facts.monthsTarget };
  }
  return null;
}

export function buildPlan(answers: IntakeAnswers, edition: Edition, opts: PlanOptions = {}): PlanDraft {
  const profiles = { ...DEFAULT_PROFILES, ...opts.profiles };
  const monthsLeft = opts.monthsLeft ?? 12;
  const snap = answers.snapshot;
  const hoursAvailable = +((HOURS_VALUE[snap.hours ?? "2_4"] * PLANNING_FACTOR) + (opts.extraHours ?? 0)).toFixed(1);
  const moneyAvailable = MONEY_VALUE[edition][snap.money ?? "0"];

  const anchor = answers.anchor ?? answers.goals[0];
  // Anchor first, then supporting goals in the order picked.
  const ordered = [anchor, ...answers.goals.filter((g) => g !== anchor)].filter(Boolean) as Track[];
  const later = new Set(opts.laterTracks ?? []);
  ordered.slice(CAPACITY.maxActiveGoals).forEach((t) => {
    if (!opts.laterTracks) later.add(t);
  });

  // Money for calculated goals: split the monthly budget, anchor gets the bigger share.
  const moneyGoals = ordered.filter((t) => profiles[t].calculated && !later.has(t));
  const benchmarkMoney = ordered
    .filter((t) => !profiles[t].calculated && !later.has(t))
    .reduce((sum, t) => sum + profiles[t].money[edition], 0);
  const leftForCalculated = Math.max(0, moneyAvailable - benchmarkMoney);
  const share = (t: Track) => {
    if (!moneyGoals.length) return 0;
    if (moneyGoals.length === 1) return leftForCalculated;
    return t === anchor ? leftForCalculated * 0.6 : (leftForCalculated * 0.4) / (moneyGoals.length - 1);
  };

  const goals: GoalPlan[] = ordered.map((track) => {
    const p = profiles[track];
    const a = answers.perGoal[track];
    const level: Level = opts.levelOverrides?.[track] ?? a?.level ?? "target";
    const calc = goalMoney(track, edition, a, share(track), monthsLeft);
    const money = calc?.money ?? { floor: Math.round(p.money[edition] * 0.5), target: p.money[edition], stretch: Math.round(p.money[edition] * 1.5) };
    const hasDeadline = a?.deadline && a.deadline !== "none";
    const g: GoalPlan = {
      track,
      anchor: track === anchor,
      status: later.has(track) ? "later" : "active",
      startQuarter: 1,
      level,
      hours: { ...p.hours },
      money,
      realism: "green",
      reason: "fits",
      facts: { ...(calc?.facts ?? {}), ...(hasDeadline ? { deadline: a!.deadline! } : {}) },
    };
    const stack = STACKS.find(([x, y]) => (x === track && ordered.includes(y)) || (y === track && ordered.includes(x)));
    if (stack) g.stackWith = stack[0] === track ? stack[1] : stack[0];
    return g;
  });

  // Dependencies → start later when both are active.
  for (const dep of DEPENDS) {
    const g = goals.find((x) => x.track === dep.track && x.status === "active");
    const before = goals.find((x) => x.track === dep.after && x.status === "active");
    if (g && before && !g.anchor) g.startQuarter = Math.min(4, 1 + dep.quarters) as Quarter;
  }
  for (const g of goals) {
    const o = opts.startOverrides?.[g.track];
    if (o) g.startQuarter = o;
  }

  // Capacity (only goals active in Q1 compete for this week's hours).
  const activeNow = goals.filter((g) => g.status === "active" && g.startQuarter === 1);
  const hoursUsed = +activeNow.reduce((s, g) => s + g.hours[g.level], 0).toFixed(1);
  const moneyUsed = activeNow.reduce((s, g) => s + g.money[g.level], 0);
  const hPct = hoursAvailable > 0 ? hoursUsed / hoursAvailable : hoursUsed > 0 ? 9 : 0;
  const mPct = moneyAvailable > 0 ? moneyUsed / moneyAvailable : moneyUsed > 0 ? 9 : 0;
  const pct = +Math.max(hPct, mPct).toFixed(2);
  const capState: Realism = pct > CAPACITY.redAbove ? "red" : pct > CAPACITY.yellowAbove ? "yellow" : "green";

  // Per-goal realism.
  for (const g of goals) {
    if (g.status === "later") { g.realism = "green"; g.reason = "later"; continue; }
    const monthsAvail = monthsLeft - (g.startQuarter - 1) * 3;
    const months = Number(g.facts.monthsTarget ?? NaN);
    if (g.track === "debt" && Number.isFinite(months)) {
      g.realism = months <= monthsAvail ? "green" : months <= monthsAvail * 1.5 ? "yellow" : "red";
      g.reason = months <= monthsAvail ? "debt_free_in_year" : "debt_partial_in_year";
      if (!Number.isFinite(months)) { g.realism = "red"; g.reason = "payment_below_interest"; }
    } else if (g.track === "debt") {
      g.realism = "red"; g.reason = "payment_below_interest";
    } else if (g.track === "home") {
      if (!Number.isFinite(months)) { g.realism = "red"; g.reason = "no_savings_budget"; }
      else { g.realism = months <= monthsAvail ? "green" : months <= monthsAvail * 1.5 ? "yellow" : "red"; g.reason = months <= monthsAvail ? "down_payment_in_year" : "down_payment_partial"; }
    } else {
      const deadline = typeof g.facts.deadline === "string" ? g.facts.deadline : undefined;
      const tight = deadline ? monthsUntil(deadline) < profiles[g.track].typicalMonths[0] : false;
      g.realism = capState === "red" ? "red" : capState === "yellow" || tight || g.level === "stretch" ? "yellow" : "green";
      g.reason = capState === "red" ? "over_capacity" : tight ? "tight_deadline" : g.level === "stretch" ? "stretch_level" : "fits";
    }
  }

  const moves: Move[] = capState === "red" || goals.some((g) => g.realism === "red")
    ? ["sequence", "shrink", ...(goals.some((g) => g.stackWith) ? (["stack"] as Move[]) : []), "add_capacity"]
    : [];

  return {
    edition,
    goals,
    capacity: { hoursAvailable, hoursUsed, moneyAvailable, moneyUsed, pct, state: capState },
    moves,
  };
}

function monthsUntil(yyyymm: string, from = new Date(Date.UTC(2027, 0, 1))): number {
  const [y, m] = yyyymm.split("-").map(Number);
  if (!y || !m) return 12;
  return (y - from.getUTCFullYear()) * 12 + (m - 1 - from.getUTCMonth()) + 1;
}

/** Apply one of the four moves and return new options (UI calls buildPlan again). */
export function applyMove(draft: PlanDraft, move: Move, opts: PlanOptions = {}): PlanOptions {
  const next: PlanOptions = { ...opts, levelOverrides: { ...opts.levelOverrides }, startOverrides: { ...opts.startOverrides } };
  const supporting = draft.goals.filter((g) => !g.anchor && g.status === "active");
  switch (move) {
    case "sequence": {
      // Stagger supporting goals: one per following quarter.
      supporting.forEach((g, i) => { next.startOverrides![g.track] = Math.min(4, Math.max(g.startQuarter, 2 + i)) as Quarter; });
      break;
    }
    case "shrink": {
      for (const g of draft.goals) if (g.status === "active") next.levelOverrides![g.track] = g.anchor ? "target" : "floor";
      break;
    }
    case "stack": {
      // Stacked goals share hours: the supporting one drops to floor because the anchor's work feeds it.
      for (const g of supporting) if (g.stackWith) next.levelOverrides![g.track] = "floor";
      break;
    }
    case "add_capacity": {
      next.extraHours = (opts.extraHours ?? 0) + Math.max(1, Math.ceil(draft.capacity.hoursUsed - draft.capacity.hoursAvailable));
      break;
    }
  }
  return next;
}
