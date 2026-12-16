/** Funnel measurement rules (pure). */

/** Where an upgrade started: the ?from= on /upgrade links. Unknown → "direct". */
export const MOMENTS = ["reveal", "day5", "day6", "day7", "year", "resume", "reminder", "letter", "kickoff", "direct"] as const;
export type Moment = (typeof MOMENTS)[number];
export const toMoment = (v: unknown): Moment => (MOMENTS as readonly string[]).includes(String(v)) ? (v as Moment) : "direct";

/** Events the browser may record (everything else is tracked server-side). */
export const CLIENT_EVENTS = [
  "sample_viewed", "journey_played", "journey_completed", "journey_public_opened", "journey_replayed",
  "offer_benefit", "offer_summary", "share_tapped",
] as const;
export type ClientEvent = (typeof CLIENT_EVENTS)[number];
export const isClientEvent = (n: string): n is ClientEvent => (CLIENT_EVENTS as readonly string[]).includes(n);

/** Small, flat props only (no free text from the person). */
export function cleanProps(p: unknown): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  if (!p || typeof p !== "object") return out;
  for (const [k, v] of Object.entries(p).slice(0, 8)) {
    if (!/^[a-z_]{1,24}$/.test(k)) continue;
    if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    else if (typeof v === "boolean") out[k] = v;
    else if (typeof v === "string" && /^[A-Za-z0-9_.:-]{1,40}$/.test(v)) out[k] = v;
  }
  return out;
}
