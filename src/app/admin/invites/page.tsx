import { batchSettings } from "@/server/invites";
import { inviteQueue, requireAdminPage } from "@/server/admin";
import { Card, H1, Stat, Table, fmtDate } from "@/components/admin/ui";
import { BatchForm, ReleaseNow } from "@/components/admin/Actions";

export default async function InvitesPage() {
  await requireAdminPage();
  const [q, b] = await Promise.all([inviteQueue(), batchSettings()]);
  const app = process.env.APP_URL || "";
  const admin = process.env.INVITE_ADMIN_CODE;
  return (
    <>
      <H1 sub={`Waiting list for people without an invitation. The daily batch goes out on WhatsApp at the set time (${b.timezone}).`}>Invites</H1>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Waiting" value={q.counts.queued ?? 0} />
        <Stat label="Released" value={q.counts.released ?? 0} />
        <Stat label="Started" value={q.counts.started ?? 0} />
        <Stat label="Per day" value={b.size} sub={`at ${b.time}`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Daily batch"><BatchForm time={b.time} size={b.size} /></Card>
        <Card title="Release now"><ReleaseNow queued={q.counts.queued ?? 0} /></Card>
      </div>
      {admin && <p className="mt-3 text-sm text-ink/60">Team link (skips the waiting list): <code className="text-xs">{app}/i/{admin}</code></p>}
      <Card title={`Waiting (${q.queued.length})`} className="mt-4">
        <Table head={["Since", "Name", "Phone", "Edition", "What they want 2027 to be"]} rows={q.queued.map((r) => [fmtDate(r.createdAt), r.name ?? "—", <span key="p" className="font-mono text-xs">{r.phone}</span>, `${r.edition} · ${r.locale}`, <span key="a" className="text-xs text-ink/70">{r.answer ?? ""}</span>])} empty="No one waiting." />
      </Card>
      <Card title="Recently released" className="mt-4">
        <Table head={["Released", "Name", "Phone", "Status"]} rows={q.recent.map((r) => [fmtDate(r.releasedAt), r.name ?? "—", <span key="p" className="font-mono text-xs">{r.phone}</span>, r.status])} />
      </Card>
    </>
  );
}
