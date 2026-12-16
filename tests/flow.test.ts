import { describe, expect, it } from "vitest";
import { buildSteps, emptyAnswers, setAnswer } from "@/content/flow";
import type { IntakeAnswers } from "@/domain/types";

describe("intake flow", () => {
  it("goals picked on the first screen are not asked again; money and dependents last", () => {
    const s = buildSteps({ ...emptyAnswers(), goals: ["job"], anchor: "job" }, "us").map((x) => x.id);
    expect(s).not.toContain("goals");
    expect(s[0]).toBe("snap.situation");
    expect(s[1]).toMatch(/^g\.job\./);
    expect(s.slice(-4)).toEqual(["snap.money", "snap.dependents", "name", "build"]);
    expect(s.indexOf("snap.hours")).toBeGreaterThan(s.indexOf("g.job.obstacle"));
    expect(buildSteps(emptyAnswers(), "us").filter((x) => x.type === "question")).toHaveLength(6);
  });

  it("the goal list only shows when no goal came from the first screen; 2+ goals start with the anchor question", () => {
    expect(buildSteps(emptyAnswers(), "us")[0].id).toBe("goals");
    expect(buildSteps({ ...emptyAnswers(), goals: ["job", "health"] }, "us")[0].id).toBe("anchor");
  });

  it("sensitive questions are marked private", async () => {
    const { SNAPSHOT } = await import("@/content/snapshot");
    expect(SNAPSHOT.filter((q) => q.private).map((q) => q.id)).toEqual(["money", "dependents"]);
  });

  it("anchor gets the deep dive, supporting goals get 3 questions", () => {
    const a = { ...emptyAnswers(), goals: ["health", "job"] as const, anchor: "job" as const };
    const s = buildSteps({ ...a, goals: [...a.goals] }, "us");
    const job = s.filter((x) => x.type === "question" && x.track === "job");
    const health = s.filter((x) => x.type === "question" && x.track === "health");
    expect(job.length).toBeGreaterThanOrEqual(8);
    expect(health.map((x) => x.id)).toEqual(["g.health.now", "g.health.done", "g.health.obstacle"]);
    expect(s.some((x) => x.id === "anchor")).toBe(true);
  });

  it("work authorization only asked in the US edition", () => {
    const a = { ...emptyAnswers(), goals: ["job" as const], anchor: "job" as const };
    expect(buildSteps(a, "us").some((x) => x.id === "g.job.specific.work_auth")).toBe(true);
    expect(buildSteps(a, "br").some((x) => x.id === "g.job.specific.work_auth")).toBe(false);
  });

  it("infers 'out of work' from the snapshot", () => {
    let a: IntakeAnswers = { ...emptyAnswers(), goals: ["job"], anchor: "job" };
    const s0 = buildSteps(a, "us");
    a = setAnswer(a, s0.find((x) => x.id === "snap.situation")!, "unemployed");
    const now = buildSteps(a, "us").find((x) => x.id === "g.job.now");
    expect(now && now.type === "question" && now.inferred).toBe("unemployed");
  });
});

describe("multi-answer questions", () => {
  it("blocker, tried and obstacle accept several answers; first is primary", async () => {
    const { SNAPSHOT } = await import("@/content/snapshot");
    const { obstacleQuestion } = await import("@/content/skeleton");
    const { asList, primary } = await import("@/domain/types");
    const blocker = SNAPSHOT.find((q) => q.id === "blocker")!;
    expect(blocker.kind).toBe("multi");
    expect(blocker.max).toBe(3);
    expect(obstacleQuestion("job").kind).toBe("multi");
    expect(asList("time")).toEqual(["time"]); // older intakes stored one id
    expect(asList(["fear", "time"])).toEqual(["fear", "time"]);
    expect(primary(["fear", "time"])).toBe("fear");
    expect(asList(undefined)).toEqual([]);
  });
});
