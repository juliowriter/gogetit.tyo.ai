import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { entitlements, events, goals, messagesLog, orders, pages, plans, tasks, users } from "@/server/db/schema";
import { requireAdminPage } from "@/server/admin";
import { inWaWindow } from "@/server/messaging";
import { parseJson } from "@/lib/json";
import { Card, H1, Pill, Table, fmtDate, money } from "@/components/admin/ui";
import { LoginLink, RefundButton } from "@/components/admin/Actions";

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const id = Number((await params).id);
  const [u] = await db.select().from(users).where(eq(users.id, id));
  if (!u) notFound();
  const [plan] = await db.select().from(plans).where(eq(plans.userId, id)).orderBy(desc(plans.id)).limit(1);
  const [gs, ts, msgs, os, ents, evs, pg] = await Promise.all([
    plan ? db.select().from(goals).where(eq(goals.planId, plan.id)) : Promise.resolve([]),
    db.select().from(tasks).where(eq(tasks.userId, id)).orderBy(desc(tasks.day)).limit(21),
    db.select().from(messagesLog).where(eq(messagesLog.userId, id)).orderBy(desc(messagesLog.id)).limit(60),
    db.select().from(orders).where(eq(orders.userId, id)).orderBy(desc(orders.createdAt)),
    db.select().from(entitlements).where(eq(entitlements.userId, id)),
    db.select().from(events).where(eq(events.userId, id)).orderBy(desc(events.id)).limit(40),
    db.select().from(pages).where(and(eq(pages.userId, id))).limit(1),
  ]);
  const coach = ents.find((e) => e.kind === "coach" && !e.revokedAt && e.endsAt > new Date());
  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/people" className="text-ink/60 underline">← People</Link></p>
      <H1 sub={<>{u.phone} · {u.email ?? "no email"} · {u.edition.toUpperCase()} · {u.locale} · {u.timezone} · daily {u.dailyTime ?? "—"} · joined {fmtDate(u.createdAt)}</>}>
        {u.name || "(no name)"} {coach ? <Pill tone="blue">Daily Coach until {fmtDate(coach.endsAt).slice(0, 10)}</Pill> : <Pill>free</Pill>}
      </H1>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Access">
          <p className="mb-3 text-sm text-ink/70">WhatsApp: {u.waOptIn ? "opted in" : "not opted in"} · last message from them {fmtDate(u.waLastInboundAt)} {inWaWindow(u.waLastInboundAt) ? <Pill tone="green">24h window open</Pill> : null}</p>
          <LoginLink userId={u.id} canSend={inWaWindow(u.waLastInboundAt)} />
          {pg[0] && <p className="mt-3 text-sm">My 2027 page: <a className="text-brand-700 underline" href={`/p/${pg[0].slug}`} target="_blank" rel="noopener">/p/{pg[0].slug}</a></p>}
        </Card>
        <Card title="Plan">
          {plan ? (
            <>
              <p className="font-semibold">{plan.theme}</p>
              <p className="mb-2 text-xs text-ink/50">Made {fmtDate(plan.createdAt)} · signed {fmtDate(plan.signedAt)} · first task {fmtDate(plan.firstTaskDoneAt)}</p>
              <Table head={["Goal", "Status", "Level", "Start"]} rows={gs.map((g) => [
                <span key="t">{g.anchor ? "★ " : ""}{g.title} <span className="text-xs text-ink/45">({g.track})</span></span>, g.status, g.level, `Q${g.startQuarter}`,
              ])} />
            </>
          ) : <p className="text-sm text-ink/50">No plan yet.</p>}
        </Card>
        <Card title="Tasks (latest 3 weeks)">
          <Table head={["Day", "Task", "Status"]} rows={ts.map((t) => [t.day, t.title, <Pill key="s" tone={t.status === "done" ? "green" : t.status === "pending" ? "gray" : "yellow"}>{t.status}</Pill>])} />
        </Card>
        <Card title="Orders">
          <Table head={["Order", "Amount", "Status", "Paid", ""]} rows={os.map((o) => [
            <span key="i" className="font-mono text-xs">{o.id}</span>, money(o.paidAmountCents ?? o.amountCents, o.currency), o.status, fmtDate(o.paidAt),
            o.status === "paid" ? <RefundButton key="r" orderId={o.id} label={`${money(o.paidAmountCents ?? o.amountCents, o.currency)} to ${u.name ?? u.phone}`} /> : null,
          ])} />
        </Card>
        <Card title="WhatsApp and email (latest 60)" className="lg:col-span-2">
          <Table head={["When", "", "Template", "Message", "Status"]} rows={msgs.map((m) => [
            fmtDate(m.createdAt), m.direction === "in" ? <Pill key="d" tone="green">in</Pill> : <Pill key="d">out</Pill>, m.template ?? "—",
            <span key="b" className="block max-w-xl text-xs whitespace-pre-wrap text-ink/75">{(m.body ?? "").slice(0, 400)}</span>, m.status,
          ])} />
        </Card>
        <Card title="Events (latest 40)" className="lg:col-span-2">
          <Table head={["When", "Event", "Details"]} rows={evs.map((e) => [fmtDate(e.createdAt), e.name, <code key="p" className="text-xs text-ink/60">{JSON.stringify(parseJson(e.props, {}))}</code>])} />
        </Card>
      </div>
    </>
  );
}
