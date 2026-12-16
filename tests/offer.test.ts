import { describe, expect, it } from "vitest";
import { benefitsFor } from "@/domain/offer";
import { BENEFITS } from "@/content/benefits";

describe("personalized offer", () => {
  it("starts with the coach and only adds what the plan needs", () => {
    expect(benefitsFor({ tracks: ["health"], edition: "us", offerActive: false })).toEqual(["coach", "voice", "replan", "accountability"]);
  });
  it("job: tailored resumes + job search in the US, resume building in Brazil", () => {
    expect(benefitsFor({ tracks: ["job"], edition: "us", offerActive: false })).toContain("job_us");
    const br = benefitsFor({ tracks: ["job"], edition: "br", offerActive: false });
    expect(br).toContain("job_br");
    expect(br).not.toContain("job_us");
  });
  it("business goals get the website and the AI assistant; anchor first; duplicates collapse", () => {
    const b = benefitsFor({ tracks: ["debt", "start_business", "grow_business", "home"], anchor: "start_business", edition: "us", offerActive: false });
    expect(b.slice(0, 5)).toEqual(["coach", "business_online", "business_ai", "debt", "home"]);
    expect(b.filter((x) => x === "business_ai")).toHaveLength(1);
  });
  it("founding bonus only while the offer is open, and last", () => {
    expect(benefitsFor({ tracks: ["english"], edition: "br", offerActive: true }).at(-1)).toBe("founding");
    expect(benefitsFor({ tracks: ["english"], edition: "br", offerActive: false })).not.toContain("founding");
  });
  it("speaking module only for people learning English", () => {
    expect(benefitsFor({ tracks: ["english"], edition: "us", offerActive: false, language: "spanish" })).not.toContain("english");
    expect(benefitsFor({ tracks: ["english"], edition: "us", offerActive: false, language: "english" })).toContain("english");
  });
  it("benefit copy never names a tool (outcomes, not products)", () => {
    const all = JSON.stringify(BENEFITS);
    for (const tool of ["Tayon", "JobApply", "Lead Miner", "MySelf"]) expect(all).not.toContain(tool);
  });
});
