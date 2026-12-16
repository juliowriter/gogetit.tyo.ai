import { buildDraft, mergeWording } from "@/server/plan/draft";
import { writePlanWording } from "@/server/ai/plan-writer";
import type { IntakeAnswers } from "@/domain/types";

const answers: IntakeAnswers = {
  name: "Ana",
  snapshot: { situation: "employed", hours: "4_7", money: "mid", dependents: "2", year2026: 2, blocker: "time" },
  goals: ["job", "english", "debt"],
  anchor: "job",
  perGoal: {
    job: { now: "underpaid", done: "new_job", why: "Quero dar uma vida melhor pros meus filhos e parar de contar moedas no fim do mês", tried: "applied_no_answer", have: ["resume", "experience"], deadline: "none", specific: { role: "Assistente administrativa bilíngue", resume_ready: "old" }, obstacle: "rejection" },
    english: { now: "understand", done: "interview", obstacle: "shy_speaking" },
    debt: { now: "minimums", done: "half", specific: { owed: "5_20k" }, obstacle: "impulse" },
  },
};
async function main() {
const locale = (process.argv[2] as "en" | "pt") || "pt";
const edition = locale === "pt" ? "br" : "us";
const d = buildDraft(answers, edition, locale);
console.log("capacity", d.plan.capacity, "moves", d.plan.moves);
const t0 = Date.now();
const ai = await writePlanWording(d, answers, locale);
console.log("AI ms", Date.now() - t0, ai ? "ok" : "null");
const m = mergeWording(d, ai);
console.log(JSON.stringify({ theme: m.theme, goals: m.goals.map((g) => ({ t: g.track, title: g.title, levels: g.levels, ms: g.milestones, ifThen: g.ifThen, r: g.realismLine })), first: m.firstTask, week: m.week.map((w) => `${w.offset} ${w.track} ${w.minutes}m ${w.title} | ${w.minimum}`) }, null, 1));
}
void main();
