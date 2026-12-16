import { getTranslations } from "next-intl/server";
import { Footer } from "@/components/site/Footer";

export const metadata = { robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Page() {
  const t = await getTranslations("legal");
  return (
    <main className="mx-auto min-h-dvh max-w-md px-6 py-12">
      <h1 className="font-display text-3xl font-extrabold">{t("terms_title")}</h1>
      <p className="mt-4 text-ink/70">{t("placeholder")}</p>
      <h2 className="mt-8 text-lg font-bold">{t("guarantee_title")}</h2>
      <p className="mt-2 text-ink/70">{t("guarantee")}</p>
      {/* Company address: set COMPANY_ADDRESS in .env (shown only when set; never guessed). */}
      {process.env.COMPANY_ADDRESS && (
        <>
          <h2 className="mt-8 text-lg font-bold">{t("address")}</h2>
          <p className="mt-2 whitespace-pre-line text-ink/70">{`Tayon, Inc.\n${process.env.COMPANY_ADDRESS.replace(/\\n/g, "\n")}`}</p>
        </>
      )}
      <Footer />
    </main>
  );
}
