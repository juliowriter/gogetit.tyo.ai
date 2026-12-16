import { describe, expect, it } from "vitest";
import { winFor, winLine } from "@/domain/wins";

describe("win moments", () => {
  it("each win only once", () => {
    expect(winFor({ firstStep: true, streak: 1, milestoneDone: false, won: [] })).toBe("first_step");
    expect(winFor({ firstStep: true, streak: 1, milestoneDone: false, won: ["first_step"] })).toBeNull();
    expect(winFor({ firstStep: true, streak: 3, milestoneDone: false, won: ["first_step"] })).toBe("three_days");
    expect(winFor({ firstStep: true, streak: 4, milestoneDone: false, won: ["first_step", "three_days"] })).toBeNull();
  });
  it("a first milestone beats a streak", () => {
    expect(winFor({ firstStep: false, streak: 5, milestoneDone: true, won: [] })).toBe("first_flag");
    expect(winFor({ firstStep: false, streak: 0, milestoneDone: true, won: ["first_flag"] })).toBeNull();
  });
  it("has a WhatsApp line in both languages", () => {
    expect(winLine("three_days", "en")).toMatch(/never miss twice/);
    expect(winLine("three_days", "pt")).toMatch(/nunca falhe duas vezes/);
  });
});
