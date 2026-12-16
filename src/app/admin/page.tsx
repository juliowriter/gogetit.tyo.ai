import { FUNNEL, funnel, requireAdminPage, type Period } from "@/server/admin";
import { Card, H1, Table, Tabs } from "@/components/admin/ui";

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

export default async function FunnelPage({ searchParams }: { searchParams: Promise<{ d?: string; e?: string }> }) {
  await requireAdminPage();
  const q = await searchParams;
  const d: Period = q.d === "7" || q.d === "30" ? q.d : "all";
  const e = q.e === "us" || q.e === "br" ? q.e : undefined;
  const f = await funnel(d, e);
  const top = f.steps[0]?.n || 0;
  const link = (dd: string, ee?: string) => `/admin?d=${dd}${ee ? `&e=${ee}` : ""}`;
  const max = Math.max(1, ...f.steps.map((s) => s.n));
  return (
    <>
      <H1 sub="People who reached each step (unique person or intake). Events since the start unless filtered.">Funnel</H1>
      <div className="mb-4 flex flex-wrap gap-3">
        <Tabs current={d} items={[{ key: "7", label: "7 days", href: link("7", e) }, { key: "30", label: "30 days", href: link("30", e) }, { key: "all", label: "All time", href: link("all", e) }]} />
        <Tabs current={e ?? "all"} items={[{ key: "all", label: "Both", href: link(d) }, { key: "us", label: "US", href: link(d, "us") }, { key: "br", label: "Brazil", href: link(d, "br") }]} />
      </div>
      <Card>
        <div className="flex flex-col gap-2">
          {f.steps.map((s, i) => (
            <div key={s.name} className="grid grid-cols-[180px_1fr_70px_60px_60px] items-center gap-3 text-sm max-md:grid-cols-[130px_1fr_50px_50px]">
              <span className="font-medium">{s.label}</span>
              <span className="h-6 rounded-md bg-ink/5"><span className="block h-6 rounded-md bg-brand-500" style={{ width: `${(s.n / max) * 100}%` }} /></span>
              <span className="text-right font-bold tabular-nums">{s.n}</span>
              <span className="text-right text-ink/55 tabular-nums" title="of previous step">{i ? pct(s.n, f.steps[i - 1].n) : ""}</span>
              <span className="text-right text-ink/40 tabular-nums max-md:hidden" title="of first step">{i ? pct(s.n, top) : ""}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-ink/45">Columns: people · % of the step before · % of the first step. {FUNNEL.length} steps.</p>
      </Card>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card title="What sold it (purchase moment)"><Table head={["Moment", "Purchases"]} rows={f.moments.map((m) => [m.k, m.n])} /></Card>
        <Card title="Where they opened the offer from"><Table head={["From", "Views"]} rows={f.offerFrom.map((m) => [m.k, m.n])} /></Card>
        <Card title="Daily task check-ins"><Table head={["Answer", "Check-ins"]} rows={f.checkinDays.map((m) => [m.k, m.n])} /></Card>
        <Card title="Intake: people per question (drop-off)"><Table head={["Question", "Reached"]} rows={f.intakeSteps.map((m) => [<code key={m.k} className="text-xs">{m.k}</code>, m.n])} /></Card>
      </div>
    </>
  );
}
