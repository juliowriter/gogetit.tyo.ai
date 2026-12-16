/**
 * When we ask for money (rules, not AI):
 * - Before Jan 1, 2027 everyone is in the Founding Class: the offer closes at the end of Jan 1 in their time zone.
 * - From then on, the offer is the end of their 7-day free week.
 * - The main ask happens on days 5–7 of the free week, only as a reply inside WhatsApp's 24h window.
 */
export const FOUNDING_LAST_DAY = "2027-01-01";
export const TRIAL_DAYS = 7;
export const ASK_DAYS = [5, 6, 7] as const;
/** Any expiry up to this instant is a Founding Class offer (end of Jan 1 in the latest time zone). */
const FOUNDING_MAX = Date.UTC(2027, 0, 2, 12);

function tzOffsetMs(tz: string, at: number): number {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(at));
  const g = (k: string) => Number(p.find((x) => x.type === k)?.value);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - at;
}

/** The instant a local calendar day starts in a time zone. */
export function startOfLocalDay(day: string, tz: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  const first = guess - tzOffsetMs(tz, guess);
  return new Date(guess - tzOffsetMs(tz, first));
}

export function offerExpiry(now: Date, tz: string): { expiresAt: Date; founding: boolean } {
  const foundingEnd = startOfLocalDay("2027-01-02", tz);
  if (now < foundingEnd) return { expiresAt: foundingEnd, founding: true };
  return { expiresAt: new Date(now.getTime() + TRIAL_DAYS * 86_400_000), founding: false };
}

export const isFoundingOffer = (expiresAt: Date | string | null | undefined) => !!expiresAt && new Date(expiresAt).getTime() <= FOUNDING_MAX;

/** Day of the free week (1 = the day the plan was made), from local calendar days. */
export function trialDay(planDay: string, today: string): number {
  return Math.round((Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10)) - Date.UTC(+planDay.slice(0, 4), +planDay.slice(5, 7) - 1, +planDay.slice(8, 10))) / 86_400_000) + 1;
}

/**
 * Should this check-in reply carry an upgrade ask? Days 5–7, unpaid, at most once a day.
 * Days 5–6 only after a win (done/partly); day 7 (last free day) after any check-in.
 */
export function upgradeAskDay(i: { day: number; checkIn: "done" | "partial" | "skipped"; paid: boolean; askedToday: boolean }): 5 | 6 | 7 | null {
  if (i.paid || i.askedToday || !(ASK_DAYS as readonly number[]).includes(i.day)) return null;
  if (i.day < 7 && i.checkIn === "skipped") return null;
  return i.day as 5 | 6 | 7;
}
