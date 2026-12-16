"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { confirmInviteRequestAction, requestInviteCodeAction } from "@/app/invite/actions";
import type { Edition, Locale } from "@/domain/types";

type Country = "US" | "BR" | "PT" | "MX" | "OTHER";
const DIAL: Record<Exclude<Country, "OTHER">, string> = { US: "+1", BR: "+55", PT: "+351", MX: "+52" };

/** Request an invite: one question, name, WhatsApp number (verified by code) → queue. */
export function InviteRequest({ edition }: { edition: Edition; locale: Locale }) {
  const t = useTranslations("gate");
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<"form" | "code" | "done">("form");
  const [answer, setAnswer] = useState("");
  const [name, setName] = useState("");
  const [country, setCountry] = useState<Country>(edition === "br" ? "BR" : "US");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const send = () => start(async () => {
    setError(null);
    const r = await requestInviteCodeAction({ answer, name, phone, country });
    if (r.ok) setStage("code");
    else setError(t(`err_${r.error === "cooldown" || r.error === "rate_limited" ? "wait" : r.error === "has_account" ? "has_account" : r.error === "invalid" ? "invalid" : "send"}`));
  });
  const confirm = (c: string) => start(async () => {
    setError(null);
    const r = await confirmInviteRequestAction(c);
    if (r.ok) setStage("done");
    else setError(t(r.error === "invalid" ? "err_code" : "err_expired"));
  });

  if (stage === "done") {
    return (
      <div className="mt-3 rounded-2xl bg-brand-50 p-4">
        <p className="font-bold text-brand-700">{t("done_title")}</p>
        <p className="mt-1 text-[15px]">{t("done_sub")}</p>
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 flex h-14 w-full items-center justify-center rounded-2xl bg-brand-500 text-lg font-semibold text-white shadow-lg shadow-brand-500/25 active:scale-[0.98]">
        {t("request_cta")}
      </button>
    );
  }

  const input = "w-full rounded-xl border-0 bg-white px-3.5 py-3 text-[16px] ring-1 ring-ink/15 focus:ring-2 focus:ring-brand-500 focus:outline-none";
  return (
    <div className="mt-3 rounded-2xl p-4 ring-1 ring-brand-500/40">
      {stage === "form" ? (
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="space-y-3">
          <label className="block">
            <span className="text-[15px] font-semibold">{t("question")}</span>
            <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={3} maxLength={500} required placeholder={t("question_ph")} className={`mt-1.5 resize-none ${input}`} />
          </label>
          <label className="block">
            <span className="text-[15px] font-semibold">{t("name")}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required autoComplete="given-name" className={`mt-1.5 ${input}`} />
          </label>
          <label className="block">
            <span className="text-[15px] font-semibold">{t("phone")}</span>
            <div className="mt-1.5 flex gap-2">
              <select value={country} onChange={(e) => setCountry(e.target.value as Country)} className="rounded-xl bg-white px-2 ring-1 ring-ink/15" aria-label={t("country")}>
                {(Object.keys(DIAL) as (keyof typeof DIAL)[]).map((c) => <option key={c} value={c}>{c} {DIAL[c]}</option>)}
                <option value="OTHER">+…</option>
              </select>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel-national" required className={input} />
            </div>
            <span className="mt-1 block text-xs text-ink/50">{t("phone_help")}</span>
          </label>
          <button type="submit" disabled={pending} className="flex h-13 w-full items-center justify-center rounded-xl bg-brand-500 py-3 text-[17px] font-semibold text-white disabled:opacity-60">
            {pending ? <Loader2 className="size-5 animate-spin" /> : t("send_code")}
          </button>
        </form>
      ) : (
        <div>
          <p className="text-[15px]">{t("code_sent")}</p>
          <input
            value={code}
            onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); setCode(v); if (v.length === 6) confirm(v); }}
            inputMode="numeric" autoComplete="one-time-code" autoFocus aria-label={t("code")}
            className={`mt-3 text-center text-2xl tracking-[0.4em] ${input}`}
          />
          {pending && <Loader2 className="mx-auto mt-3 size-5 animate-spin text-brand-500" />}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-[15px] font-medium text-danger">{error}</p>}
    </div>
  );
}
