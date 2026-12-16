import { getTranslations } from "next-intl/server";
import { Footer } from "@/components/site/Footer";

export const metadata = { robots: { index: false } };

export default async function Page() {
  const t = await getTranslations("legal");
  return (
    <main className="mx-auto min-h-dvh max-w-md px-6 py-12">
      <h1 className="font-display text-3xl font-extrabold">{t("privacy_title")}</h1>
      <p className="mt-4 text-ink/70">{t("placeholder")}</p>
      <Footer />
    </main>
  );
}
