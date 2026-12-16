import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { requireSession } from "@/server/auth/require";
import { latestPlan } from "@/server/plan/materialize";
import { track } from "@/server/events";

export const dynamic = "force-dynamic";

/** The future-self letter (private to the owner). */
export default async function LetterPage() {
  const s = await requireSession();
  const plan = await latestPlan(s.user.id);
  const t = await getTranslations("letter");
  const letter = plan?.futureLetter;
  if (letter) track("letter_opened", { userId: s.user.id, edition: s.user.edition });
  return (
    <main className="mx-auto min-h-dvh max-w-md px-5 pt-10 pb-12">
      <p className="text-sm font-bold tracking-widest text-brand-600 uppercase">{t("kicker")}</p>
      <h1 className="mt-2 font-display text-[28px] leading-[1.1] font-extrabold tracking-tight">{t("title")}</h1>
      {letter ? (
        <article className="mt-6 rounded-3xl bg-[#fffaf0] p-6 font-serif text-[17px] leading-relaxed whitespace-pre-line text-ink/90 shadow-sm ring-1 ring-[#f3e3c0]">
          {letter}
        </article>
      ) : (
        <p className="mt-6 rounded-2xl bg-mist p-5 text-[15px]">{t("writing")}</p>
      )}
      <p className="mt-4 text-sm text-ink/55">{t("private")}</p>
      <Link href="/year" className="mt-8 flex h-14 items-center justify-center rounded-2xl bg-brand-500 text-lg font-semibold text-white">{t("back")}</Link>
    </main>
  );
}
