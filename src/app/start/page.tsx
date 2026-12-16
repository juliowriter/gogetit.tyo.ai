import { redirect } from "next/navigation";
import { currentIntake } from "@/server/intake";
import { IntakeFlow } from "@/components/intake/IntakeFlow";
import { resolveInvite } from "@/server/invites";

export const dynamic = "force-dynamic";

export default async function StartPage() {
  const intake = await currentIntake();
  if (!intake) redirect("/");
  if (intake.completedAt) redirect("/plan");
  const inv = intake.inviteCode ? await resolveInvite(intake.inviteCode) : null;
  return <IntakeFlow inviterName={inv?.type === "admin" ? null : inv?.inviterName} initial={intake.answers} initialStep={intake.step} edition={intake.edition} locale={intake.locale} />;
}
