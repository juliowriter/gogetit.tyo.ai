import type { Edition, HoursRange, MoneyRange, Track } from "./types";

/**
 * Effort profiles per track (benchmark ranges). Seed defaults; admin can override
 * via the track_rules table (see src/server/rules.ts). Hours are per week at TARGET level.
 */
export interface EffortProfile {
  hours: { floor: number; target: number; stretch: number };
  /** Money per month in edition currency at TARGET level (0 = free). Debt/home are computed instead. */
  money: { us: number; br: number };
  typicalMonths: [number, number];
  calculated?: boolean; // money math (debt/home) instead of benchmark
}

export const DEFAULT_PROFILES: Record<Track, EffortProfile> = {
  job:            { hours: { floor: 2, target: 4, stretch: 6 },   money: { us: 0, br: 0 },     typicalMonths: [3, 6] },
  start_business: { hours: { floor: 3, target: 5, stretch: 8 },   money: { us: 100, br: 150 }, typicalMonths: [6, 12] },
  grow_business:  { hours: { floor: 3, target: 5, stretch: 8 },   money: { us: 150, br: 200 }, typicalMonths: [6, 12] },
  debt:           { hours: { floor: 0.5, target: 1, stretch: 1.5 }, money: { us: 0, br: 0 },   typicalMonths: [6, 36], calculated: true },
  home:           { hours: { floor: 0.5, target: 1, stretch: 2 }, money: { us: 0, br: 0 },     typicalMonths: [12, 36], calculated: true },
  health:         { hours: { floor: 1.5, target: 3, stretch: 4.5 }, money: { us: 0, br: 0 },   typicalMonths: [12, 12] },
  english:        { hours: { floor: 1, target: 2, stretch: 3.5 }, money: { us: 0, br: 0 },     typicalMonths: [12, 12] },
  family:         { hours: { floor: 1, target: 2, stretch: 3 },   money: { us: 0, br: 0 },     typicalMonths: [12, 12] },
  faith:          { hours: { floor: 1, target: 1.5, stretch: 3 }, money: { us: 0, br: 0 },     typicalMonths: [12, 12] },
  other:          { hours: { floor: 1.5, target: 3, stretch: 5 }, money: { us: 0, br: 0 },     typicalMonths: [6, 12] },
};

/** Real hours per week the person can give (we plan at ~80% of the range midpoint: life happens). */
export const HOURS_VALUE: Record<HoursRange, number> = { lt2: 1.5, "2_4": 3, "4_7": 5.5, "7_10": 8.5, "10_plus": 12, "20_plus": 25 };
export const PLANNING_FACTOR = 0.8;

/** Money per month for goals, edition currency. */
export const MONEY_VALUE: Record<Edition, Record<MoneyRange, number>> = {
  us: { "0": 0, low: 50, mid: 150, high: 350, top: 700 },
  br: { "0": 0, low: 100, mid: 300, high: 700, top: 1500 },
};

export const CAPACITY = {
  maxActiveGoals: 3,       // 1 anchor + 2 supporting
  yellowAbove: 0.85,       // capacity use above this → stretch
  redAbove: 1.0,           // above this → needs a trade-off
};

export const REPLAN = { lighterBelow: 0.5, stretchAbove: 0.9 };

/**
 * Default APRs used for payoff math (admin-editable). BR assumes the debt is renegotiated first
 * (the plan's first debt tasks are negotiation); raw revolving-credit rates there make any payoff impossible.
 */
export const DEBT_APR: Record<Edition, number> = { us: 0.22, br: 0.3 };
