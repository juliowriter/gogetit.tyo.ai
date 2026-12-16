import { describe, expect, it } from "vitest";
import { isFoundingOffer, offerExpiry, startOfLocalDay, trialDay, upgradeAskDay } from "@/domain/offer-clock";

describe("offer clock", () => {
  it("founding offer closes at the end of Jan 1 in the person's time zone", () => {
    const ny = offerExpiry(new Date("2026-12-07T15:00:00Z"), "America/New_York");
    expect(ny.founding).toBe(true);
    expect(ny.expiresAt.toISOString()).toBe("2027-01-02T05:00:00.000Z");
    const sp = offerExpiry(new Date("2026-12-07T15:00:00Z"), "America/Sao_Paulo");
    expect(sp.expiresAt.toISOString()).toBe("2027-01-02T03:00:00.000Z");
    expect(isFoundingOffer(ny.expiresAt)).toBe(true);
  });
  it("after Jan 1 the offer is the end of the 7-day free week", () => {
    const now = new Date("2027-01-10T12:00:00Z");
    const o = offerExpiry(now, "America/New_York");
    expect(o.founding).toBe(false);
    expect(o.expiresAt.getTime() - now.getTime()).toBe(7 * 86_400_000);
    expect(isFoundingOffer(o.expiresAt)).toBe(false);
  });
  it("local day start handles DST zones", () => {
    expect(startOfLocalDay("2027-03-15", "America/New_York").toISOString()).toBe("2027-03-15T04:00:00.000Z");
  });
  it("trial day counts calendar days from the plan", () => {
    expect(trialDay("2026-12-07", "2026-12-07")).toBe(1);
    expect(trialDay("2026-12-07", "2026-12-11")).toBe(5);
    expect(trialDay("2026-12-28", "2027-01-03")).toBe(7);
  });
  it("asks on days 5–7 only, unpaid, once a day; day 7 even after 'not today'", () => {
    expect(upgradeAskDay({ day: 4, checkIn: "done", paid: false, askedToday: false })).toBeNull();
    expect(upgradeAskDay({ day: 5, checkIn: "done", paid: false, askedToday: false })).toBe(5);
    expect(upgradeAskDay({ day: 5, checkIn: "skipped", paid: false, askedToday: false })).toBeNull();
    expect(upgradeAskDay({ day: 7, checkIn: "skipped", paid: false, askedToday: false })).toBe(7);
    expect(upgradeAskDay({ day: 6, checkIn: "partial", paid: true, askedToday: false })).toBeNull();
    expect(upgradeAskDay({ day: 6, checkIn: "done", paid: false, askedToday: true })).toBeNull();
    expect(upgradeAskDay({ day: 8, checkIn: "done", paid: false, askedToday: false })).toBeNull();
  });
});
