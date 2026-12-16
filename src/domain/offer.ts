import type { Edition, Track } from "./types";

/**
 * Benefits shown one at a time before the summary: outcomes the person will HAVE, never tool names.
 * Only what this person's plan needs, anchor goal first.
 */
export type BenefitId =
  | "coach" | "voice" | "replan" | "accountability" | "founding"
  | "job_us" | "job_br" | "business_online" | "business_ai" | "english" | "debt" | "home";

const BY_TRACK: Partial<Record<Track, (e: Edition) => BenefitId[]>> = {
  job: (e) => [e === "us" ? "job_us" : "job_br"],
  start_business: () => ["business_online", "business_ai"],
  grow_business: () => ["business_ai", "business_online"],
  english: () => ["english"],
  debt: () => ["debt"],
  home: () => ["home"],
};

/** Which goal a benefit belongs to (for the "on your plan" milestone lines). */
export const BENEFIT_TRACKS: Partial<Record<BenefitId, Track[]>> = {
  job_us: ["job"], job_br: ["job"], business_online: ["start_business", "grow_business"], business_ai: ["grow_business", "start_business"],
  english: ["english"], debt: ["debt"], home: ["home"],
};

export function benefitsFor(i: { tracks: Track[]; anchor?: Track | null; edition: Edition; offerActive: boolean; language?: string | null }): BenefitId[] {
  // The speaking module is English-only: offer it only to people learning English (or who didn't say).
  const skip = new Set<BenefitId>(i.language && i.language !== "english" ? ["english"] : []);
  const ordered = i.anchor ? [i.anchor, ...i.tracks.filter((t) => t !== i.anchor)] : i.tracks;
  const goalBenefits = ordered.flatMap((t) => BY_TRACK[t]?.(i.edition) ?? []).filter((b) => !skip.has(b));
  const list: BenefitId[] = ["coach", ...goalBenefits, "voice", "replan", "accountability"];
  if (i.offerActive) list.push("founding");
  return [...new Set(list)];
}
