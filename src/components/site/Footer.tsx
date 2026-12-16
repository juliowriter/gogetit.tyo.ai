import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LanguageFlags } from "./LanguageFlags";

/** Company-only footer (no founder name or photo anywhere). */
export async function Footer({ className = "" }: { className?: string }) {
  const t = await getTranslations("footer");
  return (
    <footer className={`py-6 text-center text-[13px] text-ink/50 ${className}`}>
      <LanguageFlags className="mb-3 justify-center" />
      {t("by")} · <Link href="/privacy" prefetch={false} className="underline-offset-2 hover:underline">{t("privacy")}</Link> ·{" "}
      <Link href="/terms" prefetch={false} className="underline-offset-2 hover:underline">{t("terms")}</Link>
    </footer>
  );
}
