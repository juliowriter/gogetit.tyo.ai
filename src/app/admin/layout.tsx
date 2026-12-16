import Link from "next/link";
import type { Metadata } from "next";
import { requireAdminPage } from "@/server/admin";

export const metadata: Metadata = { title: "GoGetIt admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV = [
  ["/admin", "Funnel"],
  ["/admin/people", "People"],
  ["/admin/invites", "Invites"],
  ["/admin/payments", "Payments"],
  ["/admin/whatsapp", "WhatsApp"],
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await requireAdminPage();
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-ink/10 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 py-2">
          <span className="mr-3 font-display text-lg font-extrabold whitespace-nowrap">GoGetIt admin</span>
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap text-ink/70 hover:bg-ink/5 hover:text-ink">{label}</Link>
          ))}
          <span className="ml-auto pl-3 text-xs whitespace-nowrap text-ink/50">{s.user.name ?? s.user.phone} · <Link href="/year" className="underline">my plan</Link></span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
