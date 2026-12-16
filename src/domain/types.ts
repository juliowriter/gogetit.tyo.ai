export type Edition = "us" | "br";
export type Locale = "en" | "pt";

export const DEEP_TRACKS = ["job", "start_business", "grow_business", "debt", "home"] as const;
export const LIFE_TRACKS = ["health", "english", "family", "faith"] as const;
export const TRACKS = [...DEEP_TRACKS, ...LIFE_TRACKS, "other"] as const;
export type Track = (typeof TRACKS)[number];
export const isDeepTrack = (t: Track) => (DEEP_TRACKS as readonly string[]).includes(t);

export type HoursRange = "lt2" | "2_4" | "4_7" | "7_10" | "10_plus" | "20_plus";
export type MoneyRange = "0" | "low" | "mid" | "high" | "top";
export type Level = "floor" | "target" | "stretch";
export type Realism = "green" | "yellow" | "red";

export type Blocker = "time" | "money" | "focus" | "health" | "family" | "fear" | "know_how" | "none" | "other";
/** Multi-answer fields may hold one id (older intakes) or a list: first = primary. */
export const asList = <T extends string>(v: T | T[] | undefined | null): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
export const primary = <T extends string>(v: T | T[] | undefined | null): T | undefined => asList(v)[0];

export interface Snapshot {
  situation?: "employed" | "self_employed" | "business_owner" | "unemployed" | "student" | "home" | "retired";
  hours?: HoursRange;
  money?: MoneyRange;
  dependents?: "0" | "1" | "2" | "3_plus";
  year2026?: 1 | 2 | 3 | 4 | 5;
  /** Multi-answer (up to 3); older intakes stored one string. */
  blocker?: Blocker | Blocker[];
}

/** Per-goal skeleton (same six for every goal) + track-specific answers. */
export interface GoalAnswers {
  now?: string;          // tap id or short text: where you are now
  done?: string;         // what done looks like on Dec 31 (tap id or text)
  why?: string;          // open answer (voice allowed)
  whyAudio?: string;     // storage key of the original recording
  tried?: string | string[]; // what you tried / what stopped you (multi tap)
  have?: string[];       // what you already have (multi tap)
  deadline?: string;     // "none" | "YYYY-MM"
  specific?: Record<string, string | string[]>;
  obstacle?: string | string[]; // WOOP picks (up to 3; first drives the if-then)
  level?: Level;         // aimed level
  freeText?: string;     // for "other"
}

export interface IntakeAnswers {
  snapshot: Snapshot;
  goals: Track[];
  anchor?: Track;
  perGoal: Partial<Record<Track, GoalAnswers>>;
  name?: string;
  /** Answer given when requesting an invite ("What do you want 2027 to be?"). */
  wish?: string;
}
