import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getSession } from "@/server/auth/session";
import { PlanGate } from "@/components/plan/PlanGate";
import { visitorEdition } from "@/server/geo";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const raw = (await searchParams).next;
  const next = raw && /^\/admin(\/[\w/-]*)?$/.test(raw) ? raw : undefined;
  if (await getSession()) redirect(next ?? "/year");
  const t = await getTranslations("login");
  const locale = (await getLocale()) === "pt" ? "pt" : "en";
  const edition = await visitorEdition();
  return <PlanGate mode="login" edition={edition} locale={locale} goals={[]} siteKey={process.env.TURNSTILE_ENABLED === "false" ? "" : process.env.TURNSTILE_SITE_KEY || ""} title={t("title")} help={t("help")} next={next} />;
}
