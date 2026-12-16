import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { requireSession } from "@/server/auth/require";
import { getOrder, latestOrder } from "@/server/payments/orders";
import { confirmWithProvider } from "@/server/payments/confirm";
import { AutoRefresh } from "@/components/upgrade/AutoRefresh";

export const dynamic = "force-dynamic";

/** Return page after checkout: confirms with the provider directly instead of waiting for the webhook. */
export default async function UpgradeDone({ searchParams }: { searchParams: Promise<{ o?: string }> }) {
  const s = await requireSession();
  const { o } = await searchParams;
  const found = o ? await getOrder(o) : await latestOrder(s.user.id);
  if (!found || found.userId !== s.user.id) redirect("/upgrade");
  const order = await confirmWithProvider(found);
  const t = await getTranslations("upgrade");
  const shell = "mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 text-center";
  if (order.status === "paid") {
    return (
      <main className={shell}>
        <CheckCircle2 className="mx-auto size-16 text-leaf" strokeWidth={2.2} />
        <h1 className="mt-5 font-display text-3xl font-extrabold text-balance">{t("done_title", { name: s.user.name ?? "" })}</h1>
        <p className="mt-3 text-[17px] text-ink/70">{t("done_sub")}</p>
        {!!order.withOffer && <p className="mt-3 text-[15px] text-ink/60">{t("done_bonus")}</p>}
        <Link href="/year" className="mt-8 flex h-14 items-center justify-center rounded-2xl bg-brand-500 text-lg font-semibold text-white shadow-lg shadow-brand-500/25">{t("to_plan")}</Link>
      </main>
    );
  }
  if (order.status === "pending") {
    return (
      <main className={shell}>
        <AutoRefresh everyMs={3000} maxTimes={60} />
        <Loader2 className="mx-auto size-12 animate-spin text-brand-500" />
        <h1 className="mt-5 font-display text-2xl font-extrabold">{t("waiting_title")}</h1>
        <p className="mt-2 text-[15px] text-ink/60">{t("waiting_sub")}</p>
      </main>
    );
  }
  return (
    <main className={shell}>
      <XCircle className="mx-auto size-14 text-brand-600" />
      <h1 className="mt-5 font-display text-2xl font-extrabold">{t("failed_title")}</h1>
      <p className="mt-2 text-[15px] text-ink/60">{t("failed_sub")}</p>
      <Link href="/upgrade" className="mt-8 flex h-14 items-center justify-center rounded-2xl bg-ink text-lg font-semibold text-white">{t("try_again")}</Link>
    </main>
  );
}
