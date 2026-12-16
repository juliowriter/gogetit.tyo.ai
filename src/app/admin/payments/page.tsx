import Link from "next/link";
import { paymentsOverview, requireAdminPage } from "@/server/admin";
import { Card, H1, Pill, Stat, Table, fmtDate, money } from "@/components/admin/ui";
import { RefundButton } from "@/components/admin/Actions";

const tone = (s: string) => (s === "paid" ? "green" : s === "refunded" ? "red" : s === "pending" ? "yellow" : "gray") as "green" | "red" | "yellow" | "gray";

export default async function PaymentsPage() {
  await requireAdminPage();
  const p = await paymentsOverview();
  const paid = p.totals.filter((t) => t.status === "paid");
  const refunded = p.totals.filter((t) => t.status === "refunded");
  return (
    <>
      <H1 sub="Stripe for both editions (PagBank only for older orders). Refunds are full and remove the Daily Coach right away.">Payments</H1>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Paid orders" value={paid.reduce((s, t) => s + t.n, 0)} />
        <Stat label="Revenue" value={paid.length ? paid.map((t) => money(t.cents, t.currency)).join(" + ") : "—"} />
        <Stat label="Refunded" value={refunded.reduce((s, t) => s + t.n, 0)} sub={refunded.map((t) => money(t.cents, t.currency)).join(" + ")} />
        <Stat label="Founding members" value={p.founding} sub="shown publicly from 50" />
      </div>
      <Card title="Orders (latest 100)">
        <Table head={["Created", "Person", "Amount", "Provider", "Status", "Paid", ""]} rows={p.list.map(({ o, u }) => [
          fmtDate(o.createdAt),
          <Link key="u" href={`/admin/people/${u.id}`} className="text-brand-700 hover:underline">{u.name ?? u.phone}</Link>,
          money(o.paidAmountCents ?? o.amountCents, o.currency),
          o.provider + (o.partnerCode ? ` · ${o.partnerCode}` : ""),
          <Pill key="s" tone={tone(o.status)}>{o.status}</Pill>,
          fmtDate(o.paidAt),
          o.status === "paid" ? <RefundButton key="r" orderId={o.id} label={`${money(o.paidAmountCents ?? o.amountCents, o.currency)} to ${u.name ?? u.phone}`} /> : null,
        ])} empty="No orders yet." />
      </Card>
    </>
  );
}
