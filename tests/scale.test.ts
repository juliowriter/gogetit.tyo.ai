import { describe, expect, it } from "vitest";
import { buildDraft } from "@/server/plan/draft";
import { emptyAnswers } from "@/content/flow";
import type { IntakeAnswers } from "@/domain/types";

const grow = (scale?: string, hours = "7_10"): IntakeAnswers => {
  const a = emptyAnswers();
  return {
    ...a, goals: ["grow_business"], anchor: "grow_business",
    snapshot: { ...a.snapshot, situation: "business_owner", hours: hours as never, money: "high" },
    perGoal: { grow_business: { now: "few_clients", done: "scale_10x", specific: { biz_type: "AI software", ...(scale ? { scale } : {}) } } },
  } as IntakeAnswers;
};
const levels = (scale?: string) => buildDraft(grow(scale), "us", "en").goals[0].levels;

describe("business ambition is never capped", () => {
  it("100x: target is 100x, floor 10x, stretch 200x+, scaling milestones", () => {
    const d = buildDraft(grow("x100"), "us", "en").goals[0];
    expect(d.levels.target).toContain("100x");
    expect(d.levels.floor).toContain("10x");
    expect(d.levels.stretch).toContain("200x");
    expect(d.milestones[3]).toContain("100x");
    expect(d.realismLine).toMatch(/Big goal|together|deadline/);
  });
  it("double keeps doubling as the target", () => expect(levels("double").target).toMatch(/Double/));
  it("no answer (older intakes) keeps the defaults", () => expect(levels(undefined).stretch).toMatch(/Double the 2026/));
  it("20+ hours a week counts as full-time capacity", () => {
    const d = buildDraft(grow("x10", "20_plus"), "us", "en");
    expect(d.plan.capacity.state).not.toBe("red");
    expect(d.plan.capacity.hoursAvailable).toBeGreaterThan(15);
  });
});
