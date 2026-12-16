import Link from "next/link";
import { requireAdminPage, searchPeople } from "@/server/admin";
import { Card, H1, Pill, Table, fmtDate } from "@/components/admin/ui";

export default async function PeoplePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdminPage();
  const q = (await searchParams).q ?? "";
  const people = await searchPeople(q);
  return (
    <>
      <H1 sub="Search by phone, name or email. Newest first.">People</H1>
      <form className="mb-4 flex gap-2">
        <input name="q" defaultValue={q} placeholder="+1407…, Maria, maria@…" className="h-10 w-full max-w-md rounded-lg bg-white px-3 ring-1 ring-ink/15" />
        <button className="h-10 rounded-lg bg-ink px-4 text-sm font-semibold text-white">Search</button>
      </form>
      <Card>
        <Table head={["Name", "Phone", "Edition", "Plan", "Coach", "WhatsApp", "Joined"]} rows={people.map((p) => [
          <Link key="n" href={`/admin/people/${p.id}`} className="font-semibold text-brand-700 underline-offset-2 hover:underline">{p.name || "(no name)"}</Link>,
          <span key="p" className="font-mono text-xs">{p.phone}</span>,
          `${p.edition} · ${p.locale}`,
          p.signed ? <Pill key="s" tone="green">signed</Pill> : <Pill key="s">not signed</Pill>,
          p.paid ? <Pill key="c" tone="blue">paid</Pill> : <Pill key="c">free</Pill>,
          p.waLastInboundAt ? fmtDate(p.waLastInboundAt) : <span key="w" className="text-ink/40">never wrote</span>,
          fmtDate(p.createdAt),
        ])} empty={q ? "No one matches." : "No people yet."} />
      </Card>
    </>
  );
}
