import { and, eq, inArray } from "drizzle-orm";
import { db } from "./db";
import { events } from "./db/schema";
import { WIN_IDS, winFor, type WinId } from "@/domain/wins";
import type { Edition } from "@/domain/types";

/** Decide and record the win for this moment (once per person). */
export async function claimWin(user: { id: number; edition: Edition }, i: { firstStep: boolean; streak: number; milestoneDone: boolean }): Promise<WinId | null> {
  const rows = await db.select({ name: events.name }).from(events)
    .where(and(eq(events.userId, user.id), inArray(events.name, WIN_IDS.map((w) => `win_${w}`))));
  const id = winFor({ ...i, won: rows.map((r) => r.name.slice(4) as WinId) });
  if (id) await db.insert(events).values({ name: `win_${id}`, userId: user.id, edition: user.edition });
  return id;
}
