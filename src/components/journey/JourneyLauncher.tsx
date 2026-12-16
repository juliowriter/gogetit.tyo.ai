"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Play } from "lucide-react";
import { MOUNTAIN, SNOW, VIEW, type JourneyData } from "@/domain/journey";
import { trackClient } from "@/app/t/actions";

const Journey = dynamic(() => import("./Journey").then((m) => m.Journey), {
  ssr: false,
  loading: () => <div className="aspect-[360/560] w-full animate-pulse rounded-3xl bg-[#0a1630]" />,
});

/** "See Julio's Journey": a poster card that turns into the climb. */
export function JourneyLauncher({ data, locale, title, sub, footer, mode = "progress", startOpen = false, where = "public" }: {
  data: JourneyData; locale: "en" | "pt"; title: string; sub?: string; footer?: React.ReactNode; mode?: "plan" | "progress"; startOpen?: boolean; where?: "public" | "year";
}) {
  const [open, setOpen] = useState(startOpen);
  if (open) return <Journey data={data} mode={mode} locale={locale} footer={footer} where={where} />;
  return (
    <button type="button" onClick={() => { setOpen(true); if (where === "public") void trackClient("journey_public_opened").catch(() => {}); }}
      className="relative block w-full overflow-hidden rounded-3xl bg-gradient-to-b from-[#0a1630] via-[#13244d] to-[#3b6cf6] p-5 text-left text-white shadow-lg transition active:scale-[0.99]">
      <svg viewBox={`0 200 ${VIEW.w} ${VIEW.h - 200}`} className="pointer-events-none absolute inset-x-0 bottom-0 h-[75%] w-full opacity-70" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <polygon points={MOUNTAIN} fill="#0e1f45" /><polygon points={SNOW} fill="#e8f0ff" />
      </svg>
      <span className="relative flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-brand-600 shadow-lg"><Play className="size-6 translate-x-0.5 fill-current" /></span>
        <span>
          <span className="block font-display text-xl leading-tight font-extrabold">{title}</span>
          {sub && <span className="mt-0.5 block text-sm text-white/75">{sub}</span>}
        </span>
      </span>
      <span className="relative block h-28" />
    </button>
  );
}
