// Dev only: build a grow_business plan at a given ambition and run the AI wording on it (checks 10x/100x survive).
// Usage: npx tsx --env-file=.env scripts/dev/scale-try.ts [x100] [en|pt]
import { buildDraft, mergeWording } from "@/server/plan/draft";
import { writePlanWording } from "@/server/ai/plan-writer";
import { emptyAnswers } from "@/content/flow";
import type { IntakeAnswers } from "@/domain/types";

async function main() {
  const scale = process.argv[2] || "x100", locale = (process.argv[3] || "en") as "en" | "pt";
  const e = emptyAnswers();
  const a = {
    ...e, goals: ["grow_business"], anchor: "grow_business", name: "Julio",
    snapshot: { ...e.snapshot, situation: "business_owner", hours: "20_plus", money: "high", year2026: "4", blocker: ["none"] },
    perGoal: { grow_business: { now: "few_clients", done: "raise", why: "Investors are coming and I want to be ready to scale.", specific: { biz_type: "AI apps for small businesses", biz_model: "both", monthly_clients: "0_2", scale }, obstacle: ["dont_know_what"] } },
  } as unknown as IntakeAnswers;
  const base = buildDraft(a, "us", locale);
  console.log("RULES:", JSON.stringify({ levels: base.goals[0].levels, milestones: base.goals[0].milestones, realism: base.goals[0].realismLine }, null, 1));
  const d = mergeWording(base, await writePlanWording(base, a, locale));
  console.log("AI:", JSON.stringify({ title: d.goals[0].title, levels: d.goals[0].levels, milestones: d.goals[0].milestones }, null, 1));
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
