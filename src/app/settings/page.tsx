import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { requireSession } from "@/server/auth/require";
import { localTime } from "@/lib/format";
import { Footer } from "@/components/site/Footer";
import { saveSettingsAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  const s = await requireSession();
  const q = await searchParams;
  const t = await getTranslations("settings");
  const zones = Intl.supportedValuesOf("timeZone");
  if (!zones.includes(s.user.timezone)) zones.unshift(s.user.timezone);
  const field = "mt-1.5 w-full rounded-xl bg-white px-3.5 py-3 text-[16px] ring-1 ring-ink/15 focus:ring-2 focus:ring-brand-500 focus:outline-none";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-8">
      <Link href="/year" className="text-sm font-semibold text-brand-600">← {t("back")}</Link>
      <h1 className="mt-3 font-display text-3xl font-extrabold">{t("title")}</h1>
      {q.saved && <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-[15px] font-medium text-brand-700">{t("saved")}</p>}
      {q.err && <p role="alert" className="mt-3 text-[15px] font-medium text-danger">{t("error")}</p>}
      <form action={saveSettingsAction} className="mt-6 space-y-5">
        <label className="block">
          <span className="font-semibold">{t("daily_time")}</span>
          <input type="time" name="dailyTime" defaultValue={s.user.dailyTime ?? "08:00"} required className={field} />
          <span className="mt-1 block text-sm text-ink/55">{t("daily_help")}</span>
        </label>
        <label className="block">
          <span className="font-semibold">{t("timezone")}</span>
          <select name="timezone" defaultValue={s.user.timezone} className={field}>
            {zones.map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}
          </select>
          <span className="mt-1 block text-sm text-ink/55">{t("tz_help", { time: localTime(s.user.timezone) })}</span>
        </label>
        <button type="submit" className="flex h-14 w-full items-center justify-center rounded-2xl bg-brand-500 text-lg font-semibold text-white">{t("save")}</button>
      </form>
      <Footer className="mt-auto" />
    </main>
  );
}
