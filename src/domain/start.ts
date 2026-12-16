/**
 * When someone starts matters. December signups get a "head start" (tasks begin now, warm-up before 2027);
 * early January is a normal start; later starters get a plan compressed to the months that are left.
 */
export type StartKind = "headstart" | "january" | "late";
export interface StartContext { kind: StartKind; monthsLeft: number; startQuarter: 1 | 2 | 3 | 4 }

/** `day` is a local YYYY-MM-DD. */
export function startContext(day: string): StartContext {
  if (day < "2027-01-01") return { kind: "headstart", monthsLeft: 12, startQuarter: 1 };
  if (day <= "2027-01-14") return { kind: "january", monthsLeft: 12, startQuarter: 1 };
  const y = Number(day.slice(0, 4)), m = Number(day.slice(5, 7)), d = Number(day.slice(8, 10));
  if (y > 2027) return { kind: "late", monthsLeft: 3, startQuarter: 4 };
  // Months left including the current one when it's still early in the month.
  const monthsLeft = Math.max(3, 12 - (m - 1) - (d > 15 ? 1 : 0));
  const startQuarter = Math.min(4, Math.floor((m - 1) / 3) + 1) as 1 | 2 | 3 | 4;
  return { kind: "late", monthsLeft, startQuarter };
}

/**
 * Quarterly milestones (written Q1..Q4) for a goal that starts in `start`: keep the first steps and the finish line,
 * one per remaining quarter, never two in the same quarter.
 */
export function milestonesFrom<T>(all: T[], start: number): { quarter: number; item: T }[] {
  const n = Math.max(1, 5 - Math.max(1, Math.min(4, start)));
  const picked = n >= all.length ? all : [...all.slice(0, n - 1), all[all.length - 1]];
  return picked.map((item, i) => ({ quarter: start + i, item }));
}
