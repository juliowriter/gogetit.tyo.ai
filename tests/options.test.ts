import { describe, expect, it } from "vitest";
import { TRACK_CONTENT } from "@/content/tracks";
import { SNAPSHOT } from "@/content/snapshot";

describe("answer options", () => {
  it("every tap list has at least 3 options, en/pt labels, unique ids, and ends with Something else", () => {
    for (const [track, c] of Object.entries(TRACK_CONTENT)) {
      for (const k of ["now", "done", "tried", "have"] as const) {
        const list = c[k];
        if (!list.length) continue;
        expect(list.length, `${track}.${k}`).toBeGreaterThanOrEqual(3);
        expect(new Set(list.map((o) => o.id)).size, `${track}.${k} ids`).toBe(list.length);
        expect(list[list.length - 1].id, `${track}.${k} last`).toBe("other");
        for (const o of list) expect(o.label.en && o.label.pt, `${track}.${k}.${o.id}`).toBeTruthy();
      }
    }
  });
  it("health covers people who are already active", () => {
    expect(TRACK_CONTENT.health.now.map((o) => o.id)).toContain("active");
  });
  it("the blocker question has a way out for people with no real blocker", () => {
    const ids = SNAPSHOT.find((q) => q.id === "blocker")!.options!.map((o) => o.id);
    expect(ids).toEqual(expect.arrayContaining(["none", "other"]));
  });
});
