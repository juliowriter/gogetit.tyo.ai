"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loader2, MessageCircle } from "lucide-react";
import { prepareAction, sendCodeAction, verifyCodeAction } from "@/app/plan/actions";
import { sendLoginCodeAction, verifyLoginAction } from "@/app/login/actions";
import { TRACK_CONTENT } from "@/content/tracks";
import type { Edition, Locale, Track } from "@/domain/types";
import { cn } from "@/lib/utils";
import { useTurnstile } from "./useTurnstile";
import { Icon } from "@/components/ui/Icon";

type Country = "US" | "BR" | "PT" | "MX" | "CA" | "GB" | "OTHER";
const COUNTRIES: { id: Country; flag: string; dial: string }[] = [
  { id: "US", flag: "🇺🇸", dial: "+1" },
  { id: "BR", flag: "🇧🇷", dial: "+55" },
  { id: "PT", flag: "🇵🇹", dial: "+351" },
  { id: "MX", flag: "🇲🇽", dial: "+52" },
];

/** Light as-you-type formatting for US/BR; everything else stays raw. */
function formatLocal(digits: string, c: Country) {
  const d = digits.replace(/\D/g, "");
  if (c === "US") return d.replace(/^(\d{0,3})(\d{0,3})(\d{0,4}).*/, (_, a, b, e) => [a && `(${a}`, a.length === 3 ? ") " : "", b, b.length === 3 ? "-" : "", e].join("")).trim();
  if (c === "BR") return d.replace(/^(\d{0,2})(\d{0,5})(\d{0,4}).*/, (_, a, b, e) => [a && `(${a}`, a.length === 2 ? ") " : "", b, b.length === 5 ? "-" : "", e].join("")).trim();
  return digits;
}

type Stage = "building" | "phone" | "code" | "verifying";

export function PlanGate({ edition, locale, goals, siteKey, mode = "intake", title, help, next }: { edition: Edition; locale: Locale; goals: Track[]; siteKey: string; mode?: "intake" | "login"; title?: string; help?: string; next?: string }) {
  const t = useTranslations("phone");
  const router = useRouter();
  const [stage, setStage] = useState<Stage>(mode === "login" ? "phone" : "building");
  const [buildStep, setBuildStep] = useState(0);
  const [country, setCountry] = useState<Country>(edition === "br" ? "BR" : "US");
  const [phone, setPhone] = useState("");
  const [masked, setMasked] = useState("");
  const [channel, setChannel] = useState<"whatsapp" | "sms">("whatsapp");
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { el: tsEl, getToken } = useTurnstile(siteKey);
  const codeRef = useRef<HTMLInputElement>(null);
  const smsOk = country === "US" || country === "BR";

  // Building animation (≥2.4s) while AI wording runs in the background
  useEffect(() => {
    if (mode === "login") return;
    void prepareAction().catch(() => {});
    const timers = [setTimeout(() => setBuildStep(1), 800), setTimeout(() => setBuildStep(2), 1600), setTimeout(() => setStage("phone"), 2600)];
    return () => timers.forEach(clearTimeout);
  }, [mode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const i = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(i);
  }, [cooldown]);

  const errText = (e: string, s?: number) => (t.has(`err_${e}` as never) ? t(`err_${e}` as "err_cooldown", { s: s ?? 0 }) : t("err_generic"));

  const send = (ch: "whatsapp" | "sms") => {
    setError(null);
    start(async () => {
      const token = await getToken();
      const dial = COUNTRIES.find((c) => c.id === country)?.dial ?? "";
      const raw = country === "OTHER" ? phone : `${dial}${phone.replace(/\D/g, "")}`;
      const res = await (mode === "login" ? sendLoginCodeAction : sendCodeAction)({ phone: raw, country, channel: ch, turnstile: token });
      if (!res.ok) {
        setError(errText(res.error, res.retryIn));
        if (res.retryIn) setCooldown(res.retryIn);
        return;
      }
      setMasked(res.masked);
      setChannel(res.channel === "sms" ? "sms" : "whatsapp");
      setCooldown(res.cooldown);
      setCode("");
      setStage("code");
      setTimeout(() => codeRef.current?.focus(), 50);
    });
  };

  const verify = (value: string) => {
    setError(null);
    setStage("verifying");
    start(async () => {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const res = mode === "login" ? await verifyLoginAction({ code: value, tz, next }) : await verifyCodeAction({ code: value, tz, waOptIn: channel === "whatsapp" });
      if (!res.ok) {
        setStage("code");
        setCode("");
        setError(errText(res.error));
        navigator.vibrate?.([30, 40, 30]);
        setTimeout(() => codeRef.current?.focus(), 50);
        return;
      }
      router.replace(res.next);
    });
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),24px)] pb-[max(env(safe-area-inset-bottom),20px)]">
      <div ref={tsEl} />
      {stage === "building" && (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="relative mb-8 size-28">
            <svg viewBox="0 0 100 100" className="size-full -rotate-90">
              <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="8" className="text-ink/8" />
              <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round"
                className="text-brand-500 transition-[stroke-dashoffset] duration-700 ease-out-soft"
                strokeDasharray={276} strokeDashoffset={276 - (276 * (buildStep + 1)) / 3} />
            </svg>
            <span className="absolute inset-0 grid place-items-center font-display text-2xl font-extrabold">2027</span>
          </div>
          <p key={buildStep} className="animate-step-in text-lg font-semibold">{t(`building_${buildStep + 1}` as never)}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {goals.map((g, i) => (
              <span key={g} className="animate-step-in rounded-full bg-white px-3 py-1.5 text-sm font-medium shadow-sm ring-1 ring-ink/10" style={{ animationDelay: `${i * 120}ms` }}>
                <Icon id={TRACK_CONTENT[g].card.icon} size={22} className="mr-1.5 inline-block align-[-5px]" />{TRACK_CONTENT[g].card.title[locale]}
              </span>
            ))}
          </div>
        </div>
      )}

      {stage === "phone" && (
        <div className="flex flex-1 animate-step-in flex-col pt-8">
          <h1 className="font-display text-[28px] leading-[1.15] font-extrabold tracking-tight text-balance">{title ?? t("phone_title")}</h1>
          <p className="mt-2 text-[15px] text-ink/60">{help ?? t("phone_help")}</p>
          <div className="mt-6 flex gap-2" role="radiogroup">
            {COUNTRIES.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={country === c.id} onClick={() => setCountry(c.id)}
                className={cn("h-11 rounded-xl px-3 text-[15px] font-semibold ring-1 transition", country === c.id ? "bg-ink text-white ring-ink" : "bg-white ring-ink/10")}>
                {c.flag} {c.dial}
              </button>
            ))}
            <button type="button" role="radio" aria-checked={country === "OTHER"} onClick={() => setCountry("OTHER")}
              className={cn("h-11 rounded-xl px-3 text-[15px] font-semibold ring-1 transition", country === "OTHER" ? "bg-ink text-white ring-ink" : "bg-white ring-ink/10")}>
              {t("other_country")}
            </button>
          </div>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            autoFocus
            value={phone}
            onChange={(e) => setPhone(country === "OTHER" ? e.target.value.replace(/[^\d+\s-]/g, "") : formatLocal(e.target.value, country))}
            onKeyDown={(e) => e.key === "Enter" && phone && send("whatsapp")}
            placeholder={country === "OTHER" ? "+44 7700 900123" : country === "BR" ? "(11) 91234-5678" : country === "US" ? "(555) 123-4567" : t("phone_placeholder")}
            className="mt-3 h-14 w-full rounded-2xl border-0 bg-white px-4 text-xl tracking-wide shadow-sm ring-1 ring-ink/10 focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
          {error && <p role="alert" className="mt-3 text-[15px] font-medium text-danger">{error}</p>}
          <div className="mt-auto pt-6">
            <button type="button" disabled={pending || phone.replace(/\D/g, "").length < 7} onClick={() => send("whatsapp")}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#1fa855] text-lg font-semibold text-white shadow-lg shadow-[#1fa855]/25 transition active:scale-[0.98] disabled:bg-ink/15 disabled:shadow-none">
              {pending ? <Loader2 className="size-5 animate-spin" /> : <><MessageCircle className="size-5" /> {t("send_wa")}</>}
            </button>
            {mode === "intake" && <p className="mt-3 text-center text-xs leading-relaxed text-ink/50">{t("consent")}</p>}
          </div>
        </div>
      )}

      {(stage === "code" || stage === "verifying") && (
        <div className="flex flex-1 animate-step-in flex-col pt-8">
          <h1 className="font-display text-[26px] leading-[1.15] font-extrabold tracking-tight text-balance">{t("code_title", { phone: masked })}</h1>
          <p className="mt-2 text-[15px] text-ink/60">{channel === "sms" ? t("code_help_sms") : t("code_help_wa")}</p>
          <label className="relative mt-6 block">
            <input
              ref={codeRef}
              value={code}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                setCode(v);
                if (v.length === 6) verify(v);
              }}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              disabled={stage === "verifying"}
              aria-label="code"
              className="absolute inset-0 z-10 h-full w-full opacity-0"
            />
            <div className="grid grid-cols-6 gap-2" aria-hidden>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className={cn("grid h-16 place-items-center rounded-2xl bg-white font-display text-3xl font-extrabold shadow-sm ring-1 transition",
                  i === code.length && stage === "code" ? "ring-2 ring-brand-500" : "ring-ink/10")}>
                  {code[i] ?? ""}
                </div>
              ))}
            </div>
          </label>
          {stage === "verifying" && <p className="mt-4 flex items-center gap-2 text-[15px] font-medium text-ink/60"><Loader2 className="size-4 animate-spin" /> {t("verifying")}</p>}
          {error && <p role="alert" className="mt-4 text-[15px] font-medium text-danger">{error}</p>}
          <div className="mt-auto flex flex-col gap-1 pt-6 text-center">
            {cooldown > 0 ? (
              <p className="h-12 leading-[48px] text-[15px] text-ink/50">{t("resend_in", { s: cooldown })}</p>
            ) : (
              <>
                <button type="button" disabled={pending} onClick={() => send("whatsapp")} className="h-12 text-[15px] font-semibold text-ink/80">{t("resend_wa")}</button>
                {smsOk && <button type="button" disabled={pending} onClick={() => send("sms")} className="h-12 text-[15px] font-semibold text-ink/80">{t("resend_sms")}</button>}
              </>
            )}
            <button type="button" onClick={() => { setStage("phone"); setError(null); }} className="h-12 text-[15px] text-ink/50">{t("change_number")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
