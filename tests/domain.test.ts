import { describe, expect, it } from "vitest";
import { balanceAfter, monthsToPayoff, monthsToSave, paymentFor } from "@/domain/money";
import { applyMove, buildPlan } from "@/domain/plan";
import type { IntakeAnswers } from "@/domain/types";

describe("money math", () => {
  it("payoff months", () => {
    expect(monthsToPayoff(10000, 0.22, 500)).toBe(26);
    expect(monthsToPayoff(10000, 0.22, 150)).toBe(Infinity);
    expect(monthsToPayoff(1200, 0, 100)).toBe(12);
  });
  it("payment for target months clears the balance", () => {
    const p = paymentFor(10000, 0.22, 12);
    expect(balanceAfter(10000, 0.22, p, 12)).toBe(0);
    expect(balanceAfter(10000, 0.22, p - 20, 12)).toBeGreaterThan(0);
  });
  it("savings months", () => {
    expect(monthsToSave(18000, 6000, 1000)).toBe(12);
    expect(monthsToSave(18000, 0, 0)).toBe(Infinity);
  });
});

const base = (over: Partial<IntakeAnswers> = {}): IntakeAnswers => ({
  snapshot: { hours: "7_10", money: "mid", situation: "employed" },
  goals: ["job"],
  anchor: "job",
  perGoal: {},
  ...over,
});

describe("plan engine", () => {
  it("single goal fits", () => {
    const p = buildPlan(base(), "us");
    expect(p.capacity.hoursAvailable).toBe(6.8);
    expect(p.goals[0].realism).toBe("green");
    expect(p.moves).toEqual([]);
  });

  it("anchor first, max 3 active, rest later", () => {
    const p = buildPlan(base({ goals: ["health", "job", "english", "faith"], anchor: "job" }), "us");
    expect(p.goals.map((g) => g.track)).toEqual(["job", "health", "english", "faith"]);
    expect(p.goals.filter((g) => g.status === "active")).toHaveLength(3);
    expect(p.goals[3].status).toBe("later");
  });

  it("over capacity offers the four moves, never blocks", () => {
    const p = buildPlan(base({ snapshot: { hours: "lt2", money: "0" }, goals: ["job", "start_business", "health"], anchor: "job" }), "us");
    expect(p.capacity.state).toBe("red");
    expect(p.moves).toContain("sequence");
    expect(p.moves).toContain("add_capacity");
  });

  it("sequence move staggers supporting goals and frees capacity", () => {
    const answers = base({ snapshot: { hours: "2_4", money: "0" }, goals: ["job", "health", "english"], anchor: "job" });
    const p = buildPlan(answers, "us");
    const opts = applyMove(p, "sequence");
    const p2 = buildPlan(answers, "us", opts);
    expect(p2.goals.find((g) => g.track === "health")!.startQuarter).toBe(2);
    expect(p2.goals.find((g) => g.track === "english")!.startQuarter).toBe(3);
    expect(p2.capacity.pct).toBeLessThan(p.capacity.pct);
  });

  it("debt goal is calculated, not estimated", () => {
    const p = buildPlan(base({ goals: ["debt"], anchor: "debt", snapshot: { hours: "2_4", money: "high" }, perGoal: { debt: { specific: { owed: "5_15k" } } } }), "us");
    const d = p.goals[0];
    expect(d.facts.balance).toBe(10000);
    expect(d.money.target).toBeGreaterThanOrEqual(350); // at least their budget share
    expect(d.facts.monthsTarget).toBe(monthsToPayoff(10000, 0.22, d.money.target));
    expect(Number(d.facts.leftStretch)).toBeLessThan(Number(d.facts.leftTarget));
  });

  it("home after debt starts later (credit before mortgage)", () => {
    const p = buildPlan(base({ goals: ["debt", "home"], anchor: "debt", perGoal: { debt: { specific: { owed: "lt5k" } }, home: { specific: { down: "10_25k", saved: "0" } } } }), "us");
    expect(p.goals.find((g) => g.track === "home")!.startQuarter).toBe(3);
  });
});

describe("capacity states", () => {
  it("one job goal on 4-7h/week is a stretch (91% of planned hours)", () => {
    const p = buildPlan(base({ snapshot: { hours: "4_7", money: "mid" } }), "us");
    expect(p.capacity.state).toBe("yellow");
    expect(p.goals[0].realism).toBe("yellow");
  });
});

describe("debt levels are ordered and honest", () => {
  it("floor < target < stretch payment", () => {
    const p = buildPlan(base({ goals: ["job", "debt"], anchor: "job", snapshot: { hours: "4_7", money: "mid" }, perGoal: { debt: { specific: { owed: "5_20k" } } } }), "br");
    const d = p.goals.find((g) => g.track === "debt")!;
    expect(d.money.floor).toBeLessThan(d.money.target);
    expect(d.money.target).toBeLessThan(d.money.stretch);
  });
  it("flags renegotiation when the payment can't beat interest", () => {
    const p = buildPlan(base({ goals: ["debt"], anchor: "debt", snapshot: { hours: "2_4", money: "0" }, perGoal: { debt: { specific: { owed: "100k_plus" } } } }), "br");
    expect(p.goals[0].facts.renegotiate).toBe(1);
  });
});
