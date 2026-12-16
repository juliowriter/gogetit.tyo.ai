import { messageStats, requireAdminPage, senderProfile, templatesList } from "@/server/admin";
import { Card, H1, Pill, Table, fmtDate } from "@/components/admin/ui";
import { RefreshTemplates } from "@/components/admin/Actions";

const tone = (s: string) => (s === "approved" ? "green" : s === "rejected" || s === "paused" ? "red" : "yellow") as "green" | "red" | "yellow";

export default async function WhatsAppPage() {
  await requireAdminPage();
  const [sender, tpls, stats] = await Promise.all([senderProfile(), templatesList(), messageStats(24)]);
  return (
    <>
      <H1 sub={`Mode: ${process.env.MESSAGING_MODE || "live"}. Messages to people who wrote in the last 24h go free-form; otherwise only approved templates.`}>WhatsApp</H1>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Sender profile">
          {sender ? (
            <div className="flex items-center gap-4">
              {sender.logo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={sender.logo} alt="" className="size-16 rounded-full ring-1 ring-ink/10" />
                : <span className="grid size-16 place-items-center rounded-full bg-ink/5 text-xs text-ink/40">no logo</span>}
              <div className="text-sm">
                <p className="text-lg font-bold">{sender.name ?? "(name pending)"}</p>
                <p className="font-mono text-xs text-ink/60">{sender.number}</p>
                <p className="mt-1">{sender.status} · quality {sender.quality ?? "—"}</p>
                {sender.name !== "GoGetIt" && <p className="mt-1 text-xs text-ink/55">Display name change to “GoGetIt” must be requested in Meta WhatsApp Manager (Meta reviews it).</p>}
              </div>
            </div>
          ) : <p className="text-sm text-ink/50">Couldn&apos;t reach Twilio.</p>}
        </Card>
        <Card title="Last 24 hours">
          <Table head={["Template", "Direction", "Status", "Count"]} rows={stats.map((s) => [s.t ?? "free-form", s.d, s.s, s.n])} empty="No WhatsApp messages in the last 24h." />
        </Card>
      </div>
      <Card title={<span className="flex items-center justify-between gap-2">Templates <RefreshTemplates /></span>} className="mt-4">
        <Table head={["Template", "Language", "Status", "Category", "Updated"]} rows={tpls.map((t) => [t.key, t.locale, <Pill key="s" tone={tone(t.status)}>{t.status}</Pill>, t.category ?? "—", fmtDate(t.updatedAt)])} />
      </Card>
    </>
  );
}
