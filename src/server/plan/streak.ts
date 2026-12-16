import { and, desc, eq, lte } from "drizzle-orm";
import { db } from "../db";
import { tasks } from "../db/schema";
import { addDays } from "@/lib/format";

/** Consecutive days (ending today or yesterday) with a done/partial task. */
export async function currentStreak(userId: number, today: string): Promise<number> {
  const rows = await db.select({ day: tasks.day, status: tasks.status }).from(tasks)
    .where(and(eq(tasks.userId, userId), lte(tasks.day, today))).orderBy(desc(tasks.day)).limit(400);
  const doneDays = new Set(rows.filter((r) => r.status === "done" || r.status === "partial").map((r) => r.day));
  let day = doneDays.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (doneDays.has(day)) { n++; day = addDays(day, -1); }
  return n;
}
