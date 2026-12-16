import { describe, expect, it } from "vitest";
import { milestonesFrom, startContext } from "@/domain/start";

describe("start context", () => {
  it("December signups get a head start with the full year", () => {
    expect(startContext("2026-12-07")).toEqual({ kind: "headstart", monthsLeft: 12, startQuarter: 1 });
  });
  it("early January is a normal start", () => {
    expect(startContext("2027-01-10")).toEqual({ kind: "january", monthsLeft: 12, startQuarter: 1 });
  });
  it("late starters get the months that are left", () => {
    expect(startContext("2027-01-20")).toMatchObject({ kind: "late", monthsLeft: 11, startQuarter: 1 });
    expect(startContext("2027-07-15")).toMatchObject({ kind: "late", monthsLeft: 6, startQuarter: 3 });
    expect(startContext("2027-11-20").monthsLeft).toBe(3);
  });
  it("milestones: one per remaining quarter, finish line kept", () => {
    const m = ["a", "b", "c", "d"];
    expect(milestonesFrom(m, 1).map((x) => `${x.quarter}${x.item}`)).toEqual(["1a", "2b", "3c", "4d"]);
    expect(milestonesFrom(m, 3).map((x) => `${x.quarter}${x.item}`)).toEqual(["3a", "4d"]);
    expect(milestonesFrom(m, 4).map((x) => `${x.quarter}${x.item}`)).toEqual(["4d"]);
  });
});
