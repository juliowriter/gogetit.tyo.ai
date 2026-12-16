import type { GoalPlan } from "./plan";
import type { Track } from "./types";

/**
 * Allocate `days` daily slots across active goals, proportional to their weekly hours
 * (largest remainder), then interleave so the anchor leads and no goal runs >2 days in a row
 * when others are available. Pure and deterministic.
 */
export function allocateDays(goals: Pick<GoalPlan, "track" | "anchor" | "hours" | "level" | "status" | "startQuarter">[], days = 7, quarter = 1): Track[] {
  const active = goals.filter((g) => g.status === "active" && g.startQuarter <= quarter);
  if (!active.length) return [];
  const total = active.reduce((s, g) => s + g.hours[g.level], 0) || 1;
  const raw = active.map((g) => ({ track: g.track, anchor: g.anchor, exact: (g.hours[g.level] / total) * days }));
  const alloc = raw.map((r) => ({ ...r, n: Math.max(1, Math.floor(r.exact)) }));
  let used = alloc.reduce((s, a) => s + a.n, 0);
  // Remove extras (from the floor-of-1 rule) from the smallest, add missing to largest remainders.
  while (used > days) {
    const victim = alloc.filter((a) => a.n > 1 && !a.anchor).sort((a, b) => a.exact - b.exact)[0] ?? alloc.filter((a) => a.n > 1).sort((a, b) => a.exact - b.exact)[0];
    if (!victim) break;
    victim.n--; used--;
  }
  const byRemainder = [...alloc].sort((a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact)) || Number(b.anchor) - Number(a.anchor));
  for (let i = 0; used < days; i = (i + 1) % byRemainder.length) { byRemainder[i].n++; used++; }

  // Interleave: anchor first, then greedily pick the goal with most remaining, avoiding 3 in a row.
  const left = new Map(alloc.map((a) => [a.track, a.n]));
  const anchor = alloc.find((a) => a.anchor)?.track ?? alloc[0].track;
  const out: Track[] = [];
  for (let d = 0; d < days; d++) {
    const candidates = [...left.entries()].filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1] || Number(b[0] === anchor) - Number(a[0] === anchor));
    let pick = d === 0 && (left.get(anchor) ?? 0) > 0 ? anchor : candidates[0][0];
    const streak = out.length >= 2 && out[out.length - 1] === pick && out[out.length - 2] === pick;
    const alt = candidates.find(([t]) => t !== pick);
    if ((streak || (out[out.length - 1] === pick && alt && alt[1] >= (left.get(pick) ?? 0))) && alt) pick = alt[0];
    out.push(pick);
    left.set(pick, (left.get(pick) ?? 1) - 1);
  }
  return out;
}

/** Re-plan load factor from last week's completion rate (Sunday re-plan). */
export function nextWeekLoad(completionRate: number, lighterBelow = 0.5, stretchAbove = 0.9): "lighter" | "same" | "stretch" {
  if (completionRate < lighterBelow) return "lighter";
  if (completionRate > stretchAbove) return "stretch";
  return "same";
}
