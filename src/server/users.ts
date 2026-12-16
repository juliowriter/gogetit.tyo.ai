import { eq } from "drizzle-orm";
import { db } from "./db";
import { users } from "./db/schema";
import type { Edition, Locale } from "@/domain/types";

export async function findUserByPhone(phone: string) {
  const [u] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
  return u ?? null;
}

export async function createUser(v: { phone: string; edition: Edition; locale: Locale; name?: string; timezone: string; waOptIn: boolean }) {
  const [r] = await db.insert(users).values({
    phone: v.phone, edition: v.edition, locale: v.locale, name: v.name?.slice(0, 120) || null, timezone: v.timezone, waOptIn: v.waOptIn ? 1 : 0,
  }).$returningId();
  return r.id;
}

export function validTz(tz: string | undefined, edition: Edition): string {
  try {
    if (tz) { new Intl.DateTimeFormat("en", { timeZone: tz }); return tz; }
  } catch { /* fall through */ }
  return edition === "br" ? "America/Sao_Paulo" : "America/New_York";
}

/**
 * Messages go out at the person's local time, so keep the stored zone in step with the browser
 * (travel, moving, or a zone first guessed from the edition). Invalid/missing zones are ignored.
 */
export async function refreshTimezone(user: { id: number; timezone: string }, tz: string | undefined) {
  if (!tz || tz === user.timezone) return false;
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); } catch { return false; }
  await db.update(users).set({ timezone: tz }).where(eq(users.id, user.id));
  return true;
}
