import { describe, expect, it } from "vitest";
import { allocateDays, nextWeekLoad } from "@/domain/schedule";

const g = (track: string, hours: number, anchor = false) => ({
  track: track as never, anchor, level: "target" as const, status: "active" as const, startQuarter: 1 as const,
  hours: { floor: hours / 2, target: hours, stretch: hours * 1.5 },
});

describe("allocateDays", () => {
  it("single goal gets every day", () => {
    expect(allocateDays([g("job", 4, true)])).toEqual(Array(7).fill("job"));
  });
  it("splits by hours, anchor leads, no 3-in-a-row", () => {
    const days = allocateDays([g("job", 4, true), g("health", 3), g("english", 2)]);
    expect(days).toHaveLength(7);
    expect(days[0]).toBe("job");
    const counts = days.reduce<Record<string, number>>((m, t) => ({ ...m, [t]: (m[t] ?? 0) + 1 }), {});
    expect(counts.job).toBe(3);
    expect(counts.health! + counts.english!).toBe(4);
    for (let i = 2; i < days.length; i++) expect(days[i] === days[i - 1] && days[i] === days[i - 2]).toBe(false);
  });
  it("later-quarter goals excluded", () => {
    const later = { ...g("home", 2), startQuarter: 3 as const };
    expect(allocateDays([g("debt", 1, true), later]).every((t) => t === "debt")).toBe(true);
  });
});

describe("re-plan load", () => {
  it("thresholds", () => {
    expect(nextWeekLoad(0.4)).toBe("lighter");
    expect(nextWeekLoad(0.7)).toBe("same");
    expect(nextWeekLoad(0.95)).toBe("stretch");
  });
});
