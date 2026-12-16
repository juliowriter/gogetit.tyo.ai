import { getLocale } from "next-intl/server";
import { LOCALES } from "@/i18n/locales";

const NAME: Record<string, string> = { en: "English", pt: "Português", es: "Español" };

/** Small flag buttons to change language (never the country/price). Plain links: no JS. */
export async function LanguageFlags({ next, className = "" }: { next?: string; className?: string }) {
  const locale = await getLocale();
  return (
    <nav aria-label="Language" className={`flex items-center gap-3 ${className}`}>
      {LOCALES.map((l) => (
        <a
          key={l}
          href={`/lang/${l}${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          hrefLang={l}
          lang={l}
          title={NAME[l]}
          aria-label={NAME[l]}
          aria-current={l === locale ? "true" : undefined}
          className={`group -m-1 grid min-h-9 min-w-10 place-items-center p-1 transition ${l === locale ? "" : "opacity-55 hover:opacity-100"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/flags/${l}.svg`} alt="" width={24} height={16} className={`block h-4 w-6 rounded-[4px] ${l === locale ? "ring-2 ring-brand-500 ring-offset-2" : "ring-1 ring-ink/15"}`} />
        </a>
      ))}
    </nav>
  );
}
