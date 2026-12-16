import { describe, expect, it } from "vitest";
import { insightAfter } from "@/content/insights";
import { emptyAnswers } from "@/content/flow";
import type { IntakeAnswers } from "@/domain/types";

const base = (): IntakeAnswers => ({ ...emptyAnswers(), goals: ["job"], anchor: "job" });

describe("intake insights (rules, no AI)", () => {
  it("hours: yearly total, honest when below the goal's floor", () => {
    const a = { ...base(), snapshot: { hours: "4_7" as const } };
    expect(insightAfter("snap.hours", a, "en")).toMatch(/about 290 hours in 2027\. Enough for real progress on new job/);
    const low = { ...base(), snapshot: { hours: "lt2" as const } };
    expect(insightAfter("snap.hours", low, "en")).toMatch(/about 80 hours.*keep the plan realistic/);
    expect(insightAfter("snap.hours", a, "pt")).toMatch(/290 horas em 2027/);
  });
  it("blocker: reacts to the first pick", () => {
    expect(insightAfter("snap.blocker", { ...base(), snapshot: { blocker: ["fear", "time"] } }, "en")).toMatch(/tiny on purpose/);
    expect(insightAfter("snap.blocker", { ...base(), snapshot: {} }, "en")).toBeNull();
  });
  it("why: only for the anchor goal, only when answered", () => {
    expect(insightAfter("g.job.why", base(), "en")).toBeNull();
    const a = { ...base(), perGoal: { job: { why: "For my daughter" } } };
    expect(insightAfter("g.job.why", a, "en")).toMatch(/your own words/);
    expect(insightAfter("g.health.why", a, "en")).toBeNull();
  });
  it("never reacts to private answers", () => {
    const a = { ...base(), snapshot: { money: "top" as const, dependents: "3_plus" as const } };
    expect(insightAfter("snap.money", a, "en")).toBeNull();
    expect(insightAfter("snap.dependents", a, "en")).toBeNull();
  });
});
