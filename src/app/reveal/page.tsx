import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth/require";
import { loadPlanView } from "@/server/plan/view";
import { Reveal } from "@/components/reveal/Reveal";
import { journeyFor } from "@/server/journey";

export const dynamic = "force-dynamic";

export default async function RevealPage() {
  const s = await requireSession();
  const view = await loadPlanView(s.user);
  if (!view) redirect("/");
  const journey = await journeyFor(s.user.id, "owner");
  return <Reveal view={view} journey={journey} appUrl={process.env.APP_URL || ""} me={{ name: s.user.name, edition: s.user.edition, locale: s.user.locale === "pt" ? "pt" : "en", timezone: s.user.timezone, dailyTime: s.user.dailyTime }} />;
}
