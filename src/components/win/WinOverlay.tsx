"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Trophy } from "lucide-react";
import { WINS, type WinId } from "@/domain/wins";
import { Confetti } from "@/components/journey/Confetti";

/** Full-screen celebration for a win moment. */
export function WinOverlay({ win, locale, onClose }: { win: WinId; locale: "en" | "pt"; onClose: () => void }) {
  const t = useTranslations("journey");
  const w = WINS[win][locale];
  useEffect(() => { navigator.vibrate?.([20, 40, 80]); }, []);
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="win-title" className="fixed inset-0 z-50 grid place-items-center bg-[#0a1630]/90 p-6 backdrop-blur-sm" onClick={onClose}>
      <Confetti count={56} />
      <div className="relative w-full max-w-sm animate-pop rounded-3xl bg-white p-7 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#ffd166]"><Trophy className="size-8 text-ink" aria-hidden /></span>
        <h2 id="win-title" className="mt-4 font-display text-[28px] leading-tight font-extrabold">{w.title}</h2>
        <p className="mt-2 text-[16px] leading-snug text-ink/70">{w.body}</p>
        <button type="button" autoFocus onClick={onClose} className="mt-6 flex h-14 w-full items-center justify-center rounded-2xl bg-brand-500 text-lg font-semibold text-white">{t("keep_going")}</button>
      </div>
    </div>
  );
}
