import { getLocale, getTranslations } from "next-intl/server";
import { Footer } from "@/components/site/Footer";
import { InviteRequest } from "@/components/start/InviteRequest";
import { visitorEdition } from "@/server/geo";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

/** Gate: no (valid) invitation on this browser. */
export default async function InvitePage({ searchParams }: { searchParams: Promise<{ bad?: string; used?: string; by?: string }> }) {
  const q = await searchParams;
  const t = await getTranslations("gate");
  const locale = await getLocale();
  const edition = await visitorEdition();
  const by = q.by?.replace(/[^\p{L}\p{M}' -]/gu, "").slice(0, 40);
  const askText = encodeURIComponent(t("ask_text", { url: process.env.APP_URL!.replace(/^https?:\/\//, "") }));
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),28px)]">
      <p className="text-sm font-bold tracking-widest text-brand-600 uppercase">GoGetIt</p>
      <h1 className="mt-2 font-display text-[34px] leading-[1.05] font-extrabold tracking-tight text-balance">{t("title")}</h1>
      {q.used && <p className="mt-3 text-[15px] text-ink/70">{by ? t("used_by", { name: by }) : t("used")}</p>}
      {q.bad && <p className="mt-3 text-[15px] text-ink/70">{t("bad")}</p>}
      <h2 className="mt-8 text-lg font-bold">{t("no_invite")}</h2>
      <InviteRequest edition={edition} locale={locale === "pt" ? "pt" : "en"} />
      <div className="mt-4 rounded-2xl p-4 ring-1 ring-ink/10">
        <p className="font-semibold">{t("ask_title")}</p>
        <p className="mt-1 text-[15px] text-ink/70">{t("ask_sub")}</p>
        <a href={`https://wa.me/?text=${askText}`} target="_blank" rel="noopener" className="mt-3 flex h-12 items-center justify-center rounded-xl bg-[#1fa855] font-semibold text-white">
          {t("ask_cta")}
        </a>
      </div>
      <p className="mt-6 text-center text-sm text-ink/60">
        {t("have_account")} <a href="/login" className="font-semibold text-brand-600">{t("login")}</a>
      </p>
      <Footer className="mt-auto" />
    </main>
  );
}
