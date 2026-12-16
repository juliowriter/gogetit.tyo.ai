import type { Edition } from "@/domain/types";

export function money(n: number, edition: Edition): string {
  const v = Math.round(n);
  return edition === "br"
    ? `R$${v.toLocaleString("pt-BR")}`
    : `$${v.toLocaleString("en-US")}`;
}

export function fillTemplate(s: string, vars: Record<string, string | number | undefined>): string {
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined || vars[k] === "" ? `{${k}}` : String(vars[k])));
}

/** Local YYYY-MM-DD for a date in a time zone. */
export function localDay(tz: string, d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Local wall-clock "HH:MM" (24h) in a timezone. */
export function localTime(tz: string, d = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
}

/** Local weekday 0 = Sunday … 6 = Saturday. */
export function localWeekday(tz: string, d = new Date()): number {
  const w = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short" }).format(d);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(w);
}

/** Minutes between two "HH:MM" strings (b - a). */
export function minutesBetween(a: string, b: string): number {
  const m = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  return m(b) - m(a);
}
