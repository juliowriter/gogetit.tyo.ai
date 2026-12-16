import { cache } from "react";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "../db";
import { sessions, users } from "../db/schema";
import { newId } from "../ids";

export const SESSION_COOKIE = "g27_s";
const TTL_DAYS = 90;
const STEP_UP_MIN = 15;
const key = () => new TextEncoder().encode(process.env.SESSION_SECRET);

export type SessionLevel = "light" | "full";
export type User = typeof users.$inferSelect;
export interface Session { id: string; level: SessionLevel; steppedUp: boolean; user: User }

export async function createSession(userId: number, level: SessionLevel, meta: { ip: string; ua: string }) {
  const id = newId();
  const expiresAt = new Date(Date.now() + (level === "light" ? 7 : TTL_DAYS) * 86400_000);
  await db.insert(sessions).values({ id, userId, level, ip: meta.ip, userAgent: meta.ua, expiresAt, stepUpUntil: level === "full" ? new Date(Date.now() + STEP_UP_MIN * 60_000) : null });
  const [u] = await db.select({ tv: users.tokenVersion }).from(users).where(eq(users.id, userId));
  const token = await new SignJWT({ sid: id, tv: u?.tv ?? 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(key());
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires: expiresAt });
  return id;
}

/** Current session (validated against DB once per request). */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  let sid: string, tv: number;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    sid = String(payload.sid);
    tv = Number(payload.tv ?? 0);
  } catch {
    return null;
  }
  const [row] = await db.select({ s: sessions, u: users }).from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sid), isNull(sessions.revokedAt), gt(sessions.expiresAt, new Date()), isNull(users.deletedAt)))
    .limit(1);
  if (!row || row.u.tokenVersion !== tv) return null;
  // Rolling: touch at most once an hour (cheap write, keeps device list fresh)
  if (Date.now() - row.s.lastSeenAt.getTime() > 3600_000) {
    const ext = row.s.level === "full" ? { expiresAt: new Date(Date.now() + TTL_DAYS * 86400_000) } : {};
    void db.update(sessions).set({ lastSeenAt: new Date(), ...ext }).where(eq(sessions.id, sid)).catch(() => {});
  }
  return { id: sid, level: row.s.level, steppedUp: !!row.s.stepUpUntil && row.s.stepUpUntil > new Date(), user: row.u };
});

export async function markSteppedUp(sessionId: string) {
  await db.update(sessions).set({ stepUpUntil: new Date(Date.now() + STEP_UP_MIN * 60_000), level: "full" }).where(eq(sessions.id, sessionId));
}

export async function logout(sessionId: string) {
  await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, sessionId));
  (await cookies()).delete(SESSION_COOKIE);
}

/** "Log out everywhere": bump token version, revoke all rows. */
export async function logoutEverywhere(userId: number) {
  const [u] = await db.select({ tv: users.tokenVersion }).from(users).where(eq(users.id, userId));
  await db.update(users).set({ tokenVersion: (u?.tv ?? 0) + 1 }).where(eq(users.id, userId));
  await db.update(sessions).set({ revokedAt: new Date() }).where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
}
