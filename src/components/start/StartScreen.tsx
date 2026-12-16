import { getLocale, getTranslations } from "next-intl/server";
import { visitorCountry } from "@/server/geo";
import { editionForCountry } from "@/domain/geo";
import { LanguageFlags } from "@/components/site/LanguageFlags";
import { CountryProbe } from "@/components/site/CountryProbe";
import { TRACK_CONTENT } from "@/content/tracks";
import { DEEP_TRACKS, LIFE_TRACKS, type Edition, type Locale, type Track } from "@/domain/types";
import { Footer } from "@/components/site/Footer";
import { currentInvite } from "@/server/invites";
import { GoalPicker } from "./GoalPicker";

const ORDER: Track[] = [...DEEP_TRACKS, ...LIFE_TRACKS, "other"];

/** The root URL is the first screen: "What do you want to achieve in 2027?" + goal cards. No landing page. */
export async function StartScreen() {
  const t = await getTranslations("first");
  const locale = (await getLocale()) as Locale;
  const country = await visitorCountry();
  const edition: Edition = editionForCountry(country);
  const invite = await currentInvite();
  const invited = invite && invite.usability === "ok" && invite.type !== "admin";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),16px)]">
      <CountryProbe known={!!country} />
      <LanguageFlags next="/" className="mb-4 justify-end" />
      {invited && (
        <p className="mb-3 inline-flex self-start rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">
          {invite.inviterName ? t("invited_by", { name: invite.inviterName }) : t("invited")}
        </p>
      )}
      <h1 className="font-display text-[34px] leading-[1.05] font-extrabold tracking-tight text-balance">{t("title")}</h1>
      <p className="mt-3 text-[17px] leading-snug text-ink/70 text-pretty">{t("promise")}</p>
      <GoalPicker
        goals={ORDER.map((g) => ({ id: g, icon: TRACK_CONTENT[g].card.icon, title: TRACK_CONTENT[g].card.title[locale] }))}
        labels={{ pick: t("pick"), cont: t("continue"), contN: t.raw("continue_n") as string }}
      />
      <p className="mt-1 text-center text-sm font-medium text-ink/60">{t("meta")}</p>
      <details className="group mt-3 text-center">
        <summary className="mx-auto w-fit cursor-pointer list-none text-sm font-semibold text-brand-600 underline-offset-2 hover:underline">{t("what")}</summary>
        <div className="mt-3 rounded-2xl bg-mist p-4 text-left text-[15px] leading-relaxed">
          <p>{t("what_1")}</p>
          <p className="mt-2">{t("what_2")}</p>
          <p className="mt-2 font-semibold">{edition === "br" ? t("what_price_br") : t("what_price_us")}</p>
          <dl className="mt-4 space-y-3 text-sm">
            {(["free", "whatsapp", "invite"] as const).map((k) => (
              <div key={k}><dt className="font-semibold">{t(`faq_${k}_q`)}</dt><dd className="text-ink/70">{t(`faq_${k}_a`)}</dd></div>
            ))}
          </dl>
        </div>
      </details>
      <Footer className="mt-auto" />
    </main>
  );
}
