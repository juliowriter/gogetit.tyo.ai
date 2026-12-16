import { redirect } from "next/navigation";
import { currentIntake } from "@/server/intake";
import { getSession } from "@/server/auth/session";
import { PlanGate } from "@/components/plan/PlanGate";

export const dynamic = "force-dynamic";

export default async function PlanPage() {
  const intake = await currentIntake();
  if (!intake) redirect("/");
  if (!intake.completedAt) redirect("/start");
  const session = await getSession();
  if (session && intake.userId === session.user.id) redirect("/reveal");
  return <PlanGate edition={intake.edition} locale={intake.locale} goals={intake.answers.goals} siteKey={process.env.TURNSTILE_ENABLED === "false" ? "" : process.env.TURNSTILE_SITE_KEY || ""} />;
}
