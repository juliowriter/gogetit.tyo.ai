import { describe, expect, it } from "vitest";
import { cleanProps, isClientEvent, toMoment } from "@/domain/funnel";

describe("funnel rules", () => {
  it("moments come only from the known list", () => {
    expect(toMoment("day5")).toBe("day5");
    expect(toMoment("reveal")).toBe("reveal");
    expect(toMoment("<script>")).toBe("direct");
    expect(toMoment(undefined)).toBe("direct");
  });
  it("the browser can only send allowlisted events", () => {
    expect(isClientEvent("sample_viewed")).toBe(true);
    expect(isClientEvent("purchase")).toBe(false);
  });
  it("props are small and flat, never free text", () => {
    expect(cleanProps({ n: 2, id: "job_us", ok: true })).toEqual({ n: 2, id: "job_us", ok: true });
    expect(cleanProps({ why: "I want a better life for my daughter" })).toEqual({});
    expect(cleanProps({ nested: { a: 1 }, "Bad-Key": "x" })).toEqual({});
    expect(cleanProps("nope")).toEqual({});
  });
});
