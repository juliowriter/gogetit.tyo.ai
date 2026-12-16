import { redirect } from "next/navigation";
import { and, eq, gte, lte } from "drizzle-orm";
import { getLocale } from "next-intl/server";
import { requireSession } from "@/server/auth/require";
import { loadPlanView } from "@/server/plan/view";
import { currentStreak } from "@/server/plan/streak";
import { db } from "@/server/db";
import { tasks } from "@/server/db/schema";
import { YearView } from "@/components/year/YearView";
import { TzSync } from "@/components/year/TzSync";
import { journeyFor } from "@/server/journey";

export const dynamic = "force-dynamic";

export default async function YearPage() {
  const s = await requireSession();
  const view = await loadPlanView(s.user);
  if (!view) redirect("/");
  const today = view.todayDay;
  const month = today.slice(0, 7);
  // Quarter of the plan year: before 2027 counts as Q1.
  const quarter = today < "2027-01-01" ? 1 : Math.floor((Number(today.slice(5, 7)) - 1) / 3) + 1;
  const [streak, rows, locale, journey] = await Promise.all([
    currentStreak(s.user.id, today),
    db.select({ day: tasks.day, status: tasks.status }).from(tasks).where(and(eq(tasks.userId, s.user.id), gte(tasks.day, `${month}-01`), lte(tasks.day, `${month}-31`))),
    getLocale(),
    journeyFor(s.user.id, "owner"),
  ]);
  const daysInMonth = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  const firstDow = new Date(`${month}-01T12:00:00Z`).getUTCDay();
  const monthTasks = [
    ...Array.from({ length: firstDow }, (_, i) => ({ day: `pad-${i}`, status: "none" })),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const day = `${month}-${String(i + 1).padStart(2, "0")}`;
      return { day, status: rows.find((r) => r.day === day)?.status ?? "none" };
    }),
  ];
  return <><TzSync current={s.user.timezone} /><YearView view={view} streak={streak} quarter={quarter} monthTasks={monthTasks} locale={locale === "pt" ? "pt" : "en"} appUrl={process.env.APP_URL!} journey={journey} /></>;
}
