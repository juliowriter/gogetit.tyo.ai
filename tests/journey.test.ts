import { describe, expect, it } from "vitest";
import { SUMMIT, TRAIL_LENGTH, isPublicGoal, monthAt, pointAt, stopsFor, yearFraction, type JourneyGoal } from "@/domain/journey";

const goal = (id: number, anchor: boolean): JourneyGoal => ({
  id, track: "job", icon: "track-job", title: `G${id}`, anchor, outcome: "x",
  milestones: [1, 2, 3, 4].map((q) => ({ quarter: q, title: `Q${q}`, done: q === 1 })),
});

describe("journey layout", () => {
  it("the trail climbs from the base to the summit", () => {
    expect(TRAIL_LENGTH).toBeGreaterThan(1000);
    const ys = Array.from({ length: 11 }, (_, i) => pointAt(i / 10).y);
    expect(ys[0]).toBeGreaterThan(500);
    expect(Math.abs(pointAt(1).y - SUMMIT.y)).toBeLessThan(20);
    // Overall it only goes up (each tenth of the year ends higher than it started).
    for (let i = 1; i < ys.length; i++) expect(ys[i]).toBeLessThanOrEqual(ys[i - 1] + 1);
  });
  it("stops are ordered by quarter and never on top of each other", () => {
    const stops = stopsFor([goal(1, true), goal(2, false), goal(3, false)]);
    expect(stops).toHaveLength(12);
    for (let i = 1; i < stops.length; i++) expect(stops[i].t).toBeGreaterThan(stops[i - 1].t);
    expect(stops.filter((s) => s.quarter === 1).every((s) => s.t < 0.25)).toBe(true);
    const pts = stops.map((s) => pointAt(s.t));
    for (let i = 1; i < pts.length; i++) expect(Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)).toBeGreaterThan(12);
  });
  it("today maps to the year", () => {
    expect(yearFraction("2026-12-07")).toBeNull();
    expect(yearFraction("2027-01-01")).toBe(0);
    expect(yearFraction("2027-07-02")).toBeCloseTo(0.5, 1);
    expect(yearFraction("2028-01-03")).toBe(1);
    expect(monthAt(0)).toBe(0);
    expect(monthAt(0.5)).toBe(6);
    expect(monthAt(1)).toBe(11);
  });
  it("the public journey never shows debt or home, even if marked public", () => {
    expect(isPublicGoal({ track: "job", isPublic: 1 })).toBe(true);
    expect(isPublicGoal({ track: "job", isPublic: 0 })).toBe(false);
    expect(isPublicGoal({ track: "debt", isPublic: 1 })).toBe(false);
    expect(isPublicGoal({ track: "home", isPublic: true })).toBe(false);
  });
});
