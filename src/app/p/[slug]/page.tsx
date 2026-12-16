import { notFound } from "next/navigation";
import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { db } from "@/server/db";
import { goals, pages, users } from "@/server/db/schema";
import { latestPlan } from "@/server/plan/materialize";
import { currentStreak } from "@/server/plan/streak";
import { TRACK_CONTENT } from "@/content/tracks";
import { localDay } from "@/lib/format";
import { personalCode } from "@/server/invites";
import { firstName } from "@/domain/invites";
import { Icon } from "@/components/ui/Icon";
import { Flame } from "lucide-react";
import { getLocale } from "next-intl/server";
import { journeyFor } from "@/server/journey";
import { isPublicGoal } from "@/domain/journey";
import { JourneyLauncher } from "@/components/journey/JourneyLauncher";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[A-Za-z0-9_-]{6,16}$/.test(slug)) return {};
  const [row] = await db.select({ name: users.name, displayName: pages.displayName, locale: users.locale }).from(pages).innerJoin(users, eq(users.id, pages.userId)).where(eq(pages.slug, slug)).limit(1);
  const name = firstName(row?.displayName || row?.name);
  if (!name) return {};
  const pt = row?.locale === "pt";
  const title = pt ? `Veja a jornada de ${name} em 2027` : `See ${name}'s 2027 Journey`;
  const description = pt ? `O 2027 de ${name}, do primeiro passo até o topo.` : `${name}'s 2027, from the first step to the top.`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image" as const, title, description } };
}

/** Public My 2027 page (M1 minimal: name, theme, public goals, streak). Backers/cheers land in M3. */
export default async function PublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[A-Za-z0-9_-]{6,16}$/.test(slug)) notFound();
  const [row] = await db.select({ page: pages, user: users }).from(pages).innerJoin(users, eq(users.id, pages.userId)).where(eq(pages.slug, slug)).limit(1);
  if (!row || row.user.deletedAt) notFound();
  const plan = await latestPlan(row.user.id);
  if (!plan) notFound();
  const pub = (await db.select().from(goals).where(and(eq(goals.planId, plan.id), eq(goals.isPublic, 1)))).filter((g) => isPublicGoal(g));
  const streak = await currentStreak(row.user.id, localDay(row.user.timezone));
  const t = await getTranslations("page");
  const name = row.page.displayName || row.user.name || "—";
  const pc = await personalCode(row.user.id);
  const [journey, locale, tj] = await Promise.all([journeyFor(row.user.id, "public"), getLocale(), getTranslations("journey")]);
  const first = firstName(name) ?? name;
  const cta = pc && pc.usesLeft > 0
    ? <Link href={`/i/${pc.code}`} prefetch={false} className="flex h-14 items-center justify-center rounded-2xl bg-white text-lg font-semibold text-ink">{t("start")}</Link>
    : null;
  return (
    <main className="mx-auto min-h-dvh max-w-md px-5 pt-10 pb-12">
      <p className="text-sm font-bold tracking-widest text-brand-600 uppercase">{t("title", { name })}</p>
      <h1 className="mt-2 font-display text-[30px] leading-[1.1] font-extrabold tracking-tight text-balance">{plan.theme}</h1>
      {streak > 0 && <p className="mt-3 inline-block rounded-full bg-brand-50 px-3 py-1 text-sm font-bold text-brand-700"><Flame className="mr-1 inline size-4 align-[-2px]" />{t("streak", { n: streak })}</p>}
      {journey && journey.goals.length > 0 && (
        <div className="mt-6">
          <JourneyLauncher data={journey} locale={locale === "pt" ? "pt" : "en"} title={tj("see", { name: first })} sub={tj("see_sub", { name: first })} footer={cta} />
        </div>
      )}
      <h2 className="mt-8 mb-3 text-sm font-bold tracking-wider text-ink/45 uppercase">{t("goals")}</h2>
      <div className="flex flex-col gap-2">
        {pub.map((g) => (
          <div key={g.id} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10">
            <Icon id={TRACK_CONTENT[g.track as keyof typeof TRACK_CONTENT].card.icon} size={24} />
            <span className="font-semibold">{g.title}</span>
          </div>
        ))}
      </div>
      {pc && pc.usesLeft > 0 ? (
        <Link href={`/i/${pc.code}`} prefetch={false} className="mt-10 flex h-14 items-center justify-center rounded-2xl bg-brand-500 text-lg font-semibold text-white shadow-lg shadow-brand-500/25">{t("start")}</Link>
      ) : (
        <p className="mt-10 rounded-2xl bg-mist p-4 text-center text-[15px] font-medium">{t("back_for_invite", { name: firstName(name) ?? name })}</p>
      )}
    </main>
  );
}
