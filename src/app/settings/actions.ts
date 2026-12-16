"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";
import { sessionOrThrow } from "@/server/auth/require";
import { refreshTimezone } from "@/server/users";
import { track } from "@/server/events";

/** Called once per browser session from /year: keeps message times local after travel. */
export async function syncTimezoneAction(tz: string) {
  const s = await sessionOrThrow();
  if (await refreshTimezone(s.user, String(tz).slice(0, 64))) track("timezone_changed", { userId: s.user.id, props: { from: s.user.timezone, to: tz, via: "auto" } });
}

const schema = z.object({ dailyTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), timezone: z.string().min(3).max(64) });

export async function saveSettingsAction(form: FormData) {
  const s = await sessionOrThrow();
  const p = schema.safeParse({ dailyTime: form.get("dailyTime"), timezone: form.get("timezone") });
  if (!p.success) redirect("/settings?err=1");
  await refreshTimezone(s.user, p.data.timezone);
  await db.update(users).set({ dailyTime: p.data.dailyTime }).where(eq(users.id, s.user.id));
  track("settings_saved", { userId: s.user.id, props: p.data });
  redirect("/settings?saved=1");
}
