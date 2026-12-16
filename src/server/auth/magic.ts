import { randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "../db";
import { magicLinks } from "../db/schema";
import { sha256 } from "../ids";

/**
 * Links inside daily WhatsApp messages. They open a *light* session (see the plan, check in),
 * never a full one. Reusable until expiry because WhatsApp's link preview fetches the URL too.
 */
export async function createMagicLink(userId: number, purpose: string, target: string, ttlHours = 36) {
  const token = randomBytes(18).toString("base64url");
  await db.insert(magicLinks).values({ tokenHash: sha256(token), userId, purpose, target, expiresAt: new Date(Date.now() + ttlHours * 3600_000) });
  return `${process.env.APP_URL}/m/${token}`;
}

export async function resolveMagicLink(token: string) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  const [l] = await db.select().from(magicLinks).where(and(eq(magicLinks.tokenHash, sha256(token)), gt(magicLinks.expiresAt, new Date()))).limit(1);
  if (!l) return null;
  if (!l.usedAt) await db.update(magicLinks).set({ usedAt: new Date() }).where(eq(magicLinks.id, l.id));
  return l;
}
