import { describe, expect, it } from "vitest";
import { advance, firstName, makeCode, maxUsesFor, normalizeInviteCode, reached, usability, usesLeft } from "@/domain/invites";

describe("invite rules", () => {
  it("personal codes have 5 uses, system 1, partner/admin unlimited", () => {
    expect(maxUsesFor("personal")).toBe(5);
    expect(maxUsesFor("system")).toBe(1);
    expect(maxUsesFor("partner")).toBeNull();
    expect(maxUsesFor("admin")).toBeNull();
  });
  it("a code is used up at maxUses; unlimited never is", () => {
    expect(usability({ active: 1, maxUses: 5, uses: 4 })).toBe("ok");
    expect(usability({ active: 1, maxUses: 5, uses: 5 })).toBe("used_up");
    expect(usability({ active: 1, maxUses: null, uses: 10_000 })).toBe("ok");
    expect(usability({ active: 0, maxUses: null, uses: 0 })).toBe("inactive");
    expect(usesLeft({ maxUses: 5, uses: 2 })).toBe(3);
  });
  it("status only moves forward", () => {
    expect(advance("opened", "intake_started")).toBe("intake_started");
    expect(advance("paid", "plan_finished")).toBe("paid");
    expect(reached("plan_finished", "intake_started")).toBe(true);
    expect(reached("opened", "intake_started")).toBe(false);
  });
  it("normalizes codes and names", () => {
    expect(normalizeInviteCode(" ANA25 ")).toBe("ana25");
    expect(normalizeInviteCode("a b")).toBeNull();
    expect(normalizeInviteCode("<script>")).toBeNull();
    expect(firstName("  Ana Paula Souza")).toBe("Ana");
    expect(firstName(null)).toBeNull();
  });
  it("makes readable codes without 0/o/1/l/i", () => {
    let i = 0;
    const c = makeCode((n) => i++ % n, 30);
    expect(c).toMatch(/^[a-hjkmnp-z2-9]+$/);
  });
});

describe("country vs language", () => {
  it("only Brazil pays in reais; everyone else in USD", async () => {
    const { editionForCountry, countryFromHeader, countryFromTimezone } = await import("@/domain/geo");
    expect(editionForCountry("BR")).toBe("br");
    expect(editionForCountry("US")).toBe("us");
    expect(editionForCountry("PT")).toBe("us");
    expect(editionForCountry(null)).toBe("us");
    expect(countryFromHeader("br")).toBe("BR");
    expect(countryFromHeader("XX")).toBeNull();
    expect(countryFromHeader("T1")).toBeNull();
    expect(countryFromTimezone("America/Manaus")).toBe("BR");
    expect(countryFromTimezone("America/New_York")).toBe("ZZ");
  });
});
