import { TRACK_CONTENT } from "@/content/tracks";
import type { GoalView } from "@/server/plan/view";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";

/** The year on one screen: 4 quarters × goals, one milestone per goal per quarter, anchor highlighted. */
export function YearGrid({ goals, labels }: { goals: GoalView[]; labels: { q: (n: number) => string; later: string; anchor: string } }) {
  const active = goals.filter((g) => g.status !== "later" && g.status !== "dropped");
  const later = goals.filter((g) => g.status === "later");
  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-4 gap-1.5 px-1 text-center text-[11px] font-bold tracking-wider text-ink/40 uppercase">
        {[1, 2, 3, 4].map((n) => <span key={n}>{labels.q(n)}</span>)}
      </div>
      {active.map((g) => (
        <div key={g.id} className={cn("rounded-2xl p-3 ring-1", g.anchor ? "bg-brand-50 ring-brand-500/40" : "bg-white ring-ink/10")}>
          <p className="mb-2 flex items-center gap-1.5 text-[15px] font-semibold">
            <Icon id={TRACK_CONTENT[g.track].card.icon} size={20} />
            <span className="truncate">{g.title}</span>
            {g.anchor && <span className="ml-auto shrink-0 rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">{labels.anchor}</span>}
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((q) => {
              const m = g.milestones.find((x) => x.quarter === q);
              return (
                <div key={q} className={cn("min-h-16 rounded-xl p-1.5 text-[11px] leading-snug", m ? (g.anchor ? "bg-white/80" : "bg-ink/[0.04]") : "bg-transparent")}>
                  {m?.title}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {later.length > 0 && (
        <div className="rounded-2xl border border-dashed border-ink/15 p-3">
          <p className="text-xs font-bold tracking-wider text-ink/40 uppercase">{labels.later}</p>
          <p className="mt-1 text-[15px] text-ink/70">{later.map((g) => g.title).join(" · ")}</p>
        </div>
      )}
    </div>
  );
}
