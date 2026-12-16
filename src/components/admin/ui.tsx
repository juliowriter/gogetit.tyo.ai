import Link from "next/link";
import { cn } from "@/lib/utils";

export function H1({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return <div className="mb-5"><h1 className="font-display text-2xl font-extrabold tracking-tight">{children}</h1>{sub && <p className="mt-1 text-sm text-ink/60">{sub}</p>}</div>;
}
export function Card({ title, children, className }: { title?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10", className)}>
      {title && <h2 className="mb-3 text-sm font-bold tracking-wide text-ink/60 uppercase">{title}</h2>}
      {children}
    </section>
  );
}
export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10"><p className="text-xs font-semibold text-ink/55 uppercase">{label}</p><p className="mt-1 font-display text-2xl font-extrabold tabular-nums">{value}</p>{sub && <p className="text-xs text-ink/50">{sub}</p>}</div>;
}
export function Table({ head, rows, empty = "Nothing yet." }: { head: string[]; rows: React.ReactNode[][]; empty?: string }) {
  if (!rows.length) return <p className="text-sm text-ink/50">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b border-ink/10 text-xs text-ink/50 uppercase">{head.map((h) => <th key={h} className="py-2 pr-4 font-semibold whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-ink/5 align-top">{r.map((c, j) => <td key={j} className="py-2 pr-4">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
export function Pill({ children, tone = "gray" }: { children: React.ReactNode; tone?: "gray" | "green" | "yellow" | "red" | "blue" }) {
  const c = { gray: "bg-ink/5 text-ink/70", green: "bg-leaf/15 text-leaf", yellow: "bg-sun/30 text-ink", red: "bg-danger/10 text-danger", blue: "bg-brand-50 text-brand-700" }[tone];
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap", c)}>{children}</span>;
}
export function Tabs({ items, current }: { items: { href: string; label: string; key: string }[]; current: string }) {
  return <div className="flex flex-wrap gap-1">{items.map((i) => <Link key={i.key} href={i.href} className={cn("rounded-lg px-3 py-1.5 text-sm font-semibold", i.key === current ? "bg-ink text-white" : "bg-white text-ink/70 ring-1 ring-ink/10")}>{i.label}</Link>)}</div>;
}
export const fmtDate = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString().slice(0, 16).replace("T", " ") : "—");
export const money = (cents: number, currency: string) => new Intl.NumberFormat(currency === "BRL" ? "pt-BR" : "en-US", { style: "currency", currency }).format(cents / 100);
