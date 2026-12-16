import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { PRICES, coachEndsAt, commissionCents, normalizePartnerCode, offerActive } from "@/domain/pricing";
import { pagbankSignatureValid } from "@/server/payments/pagbank";
import { localTime, localWeekday, minutesBetween } from "@/lib/format";
import { checkinTimeFor, offerStageDue } from "@/worker/scheduler";

describe("pricing", () => {
  it("prices per edition", () => {
    expect(PRICES.us.amountCents).toBe(5900);
    expect(PRICES.br.amountCents).toBe(19700);
    expect(PRICES.br.installments).toBe(1); // Stripe for both editions, no installments
  });
  it("commission 25%", () => expect(commissionCents(5900)).toBe(1475));
  it("partner codes", () => {
    expect(normalizePartnerCode(" maria-27 ")).toBe("MARIA-27");
    expect(normalizePartnerCode("x")).toBeNull();
    expect(normalizePartnerCode("drop table;")).toBeNull();
  });
  it("offer window", () => {
    const now = new Date("2026-12-10T10:00:00Z");
    expect(offerActive(new Date("2026-12-10T11:00:00Z"), now)).toBe(true);
    expect(offerActive(new Date("2026-12-10T09:00:00Z"), now)).toBe(false);
    expect(offerActive(null, now)).toBe(false);
  });
});

describe("offer reminders", () => {
  it("three stages inside 24h, no repeats", () => {
    expect(offerStageDue(23, 0)).toBeNull();
    expect(offerStageDue(17, 0)).toBe(1);
    expect(offerStageDue(17, 1)).toBeNull();
    expect(offerStageDue(5, 1)).toBe(2);
    expect(offerStageDue(1, 2)).toBe(3);
    expect(offerStageDue(1, 0)).toBe(3); // missed earlier ones (night): only the latest goes out
    expect(offerStageDue(1, 3)).toBeNull();
  });
});

describe("time helpers", () => {
  const d = new Date("2027-01-04T12:30:00Z"); // Monday
  it("local time/weekday", () => {
    expect(localTime("America/New_York", d)).toBe("07:30");
    expect(localTime("America/Sao_Paulo", d)).toBe("09:30");
    expect(localWeekday("Pacific/Kiritimati", new Date("2027-01-03T12:00:00Z"))).toBe(1);
  });
  it("minutes between + check-in time", () => {
    expect(minutesBetween("07:30", "09:00")).toBe(90);
    expect(minutesBetween("09:00", "07:30")).toBe(-90);
    expect(checkinTimeFor("07:30")).toBe("20:00");
    expect(checkinTimeFor("18:00")).toBe("21:30");
  });
});

describe("pagbank signature", () => {
  it("sha256(token-payload) hex", () => {
    process.env.PAGBANK_TOKEN = "tok123";
    const raw = '{"id":"ORDE_1","charges":[{"status":"PAID"}]}';
    const sig = createHash("sha256").update(`tok123-${raw}`).digest("hex");
    expect(pagbankSignatureValid(raw, sig)).toBe(true);
    expect(pagbankSignatureValid(raw + " ", sig)).toBe(false);
    expect(pagbankSignatureValid(raw, null)).toBe(false);
  });
});

describe("coverage", () => {
  it("12 months from payment", () => {
    expect(coachEndsAt(new Date("2026-12-07T15:00:00Z")).toISOString()).toBe("2027-12-07T15:00:00.000Z");
  });
});
