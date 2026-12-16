"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

/** First screen: tap every goal you want for 2027, then Continue (one tap per goal, no second goal list later). */
export function GoalPicker({ goals, labels }: {
  goals: { id: string; icon: string; title: string }[];
  labels: { pick: string; cont: string; contN: string };
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [going, setGoing] = useState(false);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const go = () => {
    if (!picked.length) return;
    setGoing(true);
    // Full navigation: /start/new is a route handler that sets the intake cookies and redirects.
    window.location.assign(new URL(`/start/new?g=${picked.join(",")}`, window.location.href).href);
  };
  return (
    <>
      <p className="mt-5 text-sm font-semibold text-ink/50">{labels.pick}</p>
      <div className="mt-2 grid grid-cols-2 gap-2.5">
        {goals.map((g) => {
          const on = picked.includes(g.id);
          return (
            <button key={g.id} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(g.id)}
              className={cn(
                "flex min-h-28 flex-col items-start justify-between rounded-2xl border-2 bg-white p-3.5 text-left shadow-sm transition-[transform,border-color,background-color] duration-150 active:scale-[0.97]",
                on ? "border-brand-500 bg-brand-50" : "border-transparent ring-1 ring-ink/10",
              )}>
              <span className="grid size-11 place-items-center rounded-xl bg-brand-50"><Icon id={g.icon} size={24} /></span>
              <span className="mt-2 text-[15px] leading-tight font-semibold">{g.title}</span>
            </button>
          );
        })}
      </div>
      <div className="sticky bottom-0 -mx-5 mt-4 bg-gradient-to-t from-paper via-paper to-paper/0 px-5 pt-5 pb-[max(env(safe-area-inset-bottom),12px)]">
        <button type="button" onClick={go} disabled={!picked.length || going}
          className="flex h-14 w-full items-center justify-center rounded-2xl bg-brand-500 text-lg font-semibold text-white shadow-lg shadow-brand-500/25 transition active:scale-[0.98] disabled:bg-ink/15 disabled:shadow-none">
          {picked.length > 1 ? labels.contN.replace("{n}", String(picked.length)) : labels.cont}
        </button>
      </div>
    </>
  );
}
