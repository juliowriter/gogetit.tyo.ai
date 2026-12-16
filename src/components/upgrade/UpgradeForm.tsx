"use client";

import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Check, Gift, Loader2, Lock, ShieldCheck } from "lucide-react";
import { startCheckoutAction } from "@/app/upgrade/actions";
import { cn } from "@/lib/utils";

export function UpgradeForm({ edition, email: initialEmail, offerExpiresAt, closesLabel, bonuses, includes, partnerCode, from, founding }: {
  /** Where this upgrade started (reveal, day5…), recorded with the purchase. */
  from?: string;
  /** Founding members so far (only passed when ≥ 50). */
  founding?: number | null;
  edition: "us" | "br"; email: string; offerExpiresAt: string | null; bonuses: string[];
  /** "Closes January 1" (shown until the last 48h, then a countdown). */
  closesLabel?: string;
  /** Benefit titles for this person's plan (personalized summary). */
  includes: string[];
  /** Partner code carried by the invitation (pre-filled). */
  partnerCode?: string | null;
}) {
  const t = useTranslations("upgrade");
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [showCode, setShowCode] = useState(!!partnerCode);
  const [code, setCode] = useState(partnerCode ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clock starts after hydration
    setNow(Date.now());
    const i = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(i);
  }, []);
  const left = offerExpiresAt && now ? Math.max(0, new Date(offerExpiresAt).getTime() - now) : 0;
  const offerOn = !!offerExpiresAt && (now === null || left > 0);

  const pay = () => {
    setError(null);
    start(async () => {
      const r = await startCheckoutAction({ email, partnerCode: code || undefined, from });
      if (r.ok) { window.location.assign(r.url); return; }
      if (r.error === "already") { router.push("/year"); return; }
      setError(t(`err_${r.error}`));
    });
  };

  return (
    <>
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10">
        <p className="font-display text-5xl font-extrabold tracking-tight">{edition === "br" ? t("price_br") : t("price_us")}</p>
        <p className="mt-1 text-[15px] text-ink/60">{edition === "br" ? t("price_br_note") : t("price_us_note")}</p>
        {founding ? <p className="mt-3 inline-flex rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">{t("founding_count", { n: founding.toLocaleString(edition === "br" ? "pt-BR" : "en-US") })}</p> : null}
        <p className="mt-5 text-xs font-bold tracking-wider text-ink/45 uppercase">{t("includes")}</p>
        <ul className="mt-2 flex flex-col gap-2">
          {includes.map((x) => (
            <li key={x} className="flex gap-2 text-[15px] leading-snug"><Check className="mt-0.5 size-4 shrink-0 text-leaf" strokeWidth={3} />{x}</li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex gap-3 rounded-3xl bg-leaf/10 p-5 ring-1 ring-leaf/30">
        <ShieldCheck className="mt-0.5 size-6 shrink-0 text-leaf" aria-hidden />
        <div>
          <p className="font-semibold">{t("guarantee_title")}</p>
          <p className="mt-1 text-[15px] leading-snug text-ink/70">{t("guarantee_body")}</p>
        </div>
      </div>

      {offerExpiresAt && (
        <div className={cn("mt-3 rounded-3xl p-5", offerOn ? "bg-sun/15 text-ink ring-1 ring-sun/60" : "bg-ink/5 text-ink/60")}>
          {offerOn ? (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-bold tracking-widest text-[#9a6b00] uppercase">{t("offer_title")}</p>
                {now && <p className="text-sm font-semibold tabular-nums">{left > 48 * 3600_000 && closesLabel ? closesLabel : t("offer_left", { h: Math.floor(left / 3600_000), m: Math.floor((left % 3600_000) / 60_000) })}</p>}
              </div>
              <ul className="mt-3 flex flex-col gap-2">
                {bonuses.map((b) => <li key={b} className="flex gap-2 text-[15px]"><Gift className="mt-0.5 size-4 shrink-0 text-[#b07d00]" />{b}</li>)}
              </ul>
            </>
          ) : <p className="text-[15px]">{t("offer_gone")}</p>}
        </div>
      )}

      <label className="mt-6 block text-[15px] font-semibold" htmlFor="email">{t("email")}</label>
      <input id="email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
        className="mt-2 h-14 w-full rounded-2xl bg-white px-4 text-[17px] shadow-sm ring-1 ring-ink/10 focus:ring-2 focus:ring-brand-500 focus:outline-none" />
      <p className="mt-1.5 text-xs text-ink/50">{edition === "br" ? t("same_email") : t("email_help")}</p>

      {showCode ? (
        <>
          <label className="mt-4 block text-[15px] font-semibold" htmlFor="code">{t("code")}</label>
          <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} maxLength={32} autoCapitalize="characters"
            className="mt-2 h-12 w-full rounded-2xl bg-white px-4 text-[17px] tracking-wider uppercase ring-1 ring-ink/10 focus:ring-2 focus:ring-brand-500 focus:outline-none" />
        </>
      ) : (
        <button type="button" onClick={() => setShowCode(true)} className="mt-3 h-10 text-[15px] font-medium text-ink/60 underline underline-offset-4">{t("code_toggle")}</button>
      )}

      {error && <p role="alert" className="mt-3 text-[15px] font-medium text-danger">{error}</p>}

      <div className="sticky bottom-0 -mx-5 mt-6 bg-gradient-to-t from-paper via-paper to-paper/0 px-5 pt-4 pb-[max(env(safe-area-inset-bottom),12px)]">
        <button type="button" onClick={pay} disabled={pending || !/.+@.+\..+/.test(email)}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-500 text-lg font-semibold text-white shadow-lg shadow-brand-500/25 transition active:scale-[0.98] disabled:bg-ink/15 disabled:shadow-none">
          {pending ? <Loader2 className="size-5 animate-spin" /> : <><Lock className="size-4" />{edition === "br" ? t("pay_br") : t("pay_us")}</>}
        </button>
        <p className="mt-2 text-center text-xs text-ink/50">{t("secure", { provider: "Stripe" })}</p>
      </div>
    </>
  );
}
