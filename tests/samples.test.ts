import { describe, expect, it } from "vitest";
import { monthAfter, moneySamples } from "@/domain/samples";

describe("samples (rules decide the numbers)", () => {
  it("month after a day, rounding up partial months", () => {
    expect(monthAfter("2026-12-07", 0)).toBe("2026-12");
    expect(monthAfter("2026-12-07", 1.2)).toBe("2027-02");
    expect(monthAfter("2026-12-07", 25)).toBe("2029-01");
    expect(monthAfter("2026-12-07", Infinity)).toBeNull();
  });
  it("debt-free month equals the plan's payoff math; home ready month from its savings math", () => {
    const s = moneySamples([
      { track: "debt", money: { floor: 300, target: 450, stretch: 630 }, facts: { monthsTarget: 26.4, renegotiate: 0 } },
      { track: "home", money: { target: 600 }, facts: { monthsTarget: 18, downGoal: 18000, saved: 2000 } },
    ], "2026-12-07");
    expect(s.debt).toMatchObject({ freeMonth: "2029-03", monthly: 450, months: 27, renegotiate: false });
    expect(s.home).toMatchObject({ readyMonth: "2028-06", monthly: 600, downGoal: 18000 });
  });
});
