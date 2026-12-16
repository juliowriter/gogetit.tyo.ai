import { getTranslations } from "next-intl/server";
import { requireSession } from "@/server/auth/require";
import { loadResume } from "@/server/resume";
import { hasCoach } from "@/server/payments/orders";
import { ResumeEditor } from "@/components/resume/ResumeEditor";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

/** Free general resume. Per-job tailored versions are part of the Daily Coach. */
export default async function ResumePage() {
  const s = await requireSession();
  const t = await getTranslations("resume");
  const resume = await loadResume(s.user);
  return (
    <main className="mx-auto min-h-dvh max-w-md px-5 pt-[max(env(safe-area-inset-top),16px)] pb-28">
      <a href="/year" className="text-sm font-semibold text-ink/50">← {t("back")}</a>
      <h1 className="mt-3 font-display text-[30px] leading-[1.1] font-extrabold tracking-tight">{t("title")}</h1>
      <p className="mt-2 text-[15px] text-ink/65">{t("sub")}</p>
      <ResumeEditor initial={resume} paid={await hasCoach(s.user.id)} />
    </main>
  );
}
