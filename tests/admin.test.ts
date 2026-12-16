import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/db", () => ({ db: {} }));
vi.mock("@/server/auth/session", () => ({ getSession: async () => null }));
const { isAdmin } = await import("@/server/admin");

describe("admin access", () => {
  it("only ADMIN_PHONES or role=admin", () => {
    process.env.ADMIN_PHONES = "+15550100001, +15551234567";
    expect(isAdmin({ phone: "+15550100001", role: "user" })).toBe(true);
    expect(isAdmin({ phone: "+15551234567", role: "user" })).toBe(true);
    expect(isAdmin({ phone: "+12025550143", role: "user" })).toBe(false);
    expect(isAdmin({ phone: "+12025550143", role: "admin" })).toBe(true);
    expect(isAdmin(null)).toBe(false);
    process.env.ADMIN_PHONES = "";
    expect(isAdmin({ phone: "+15550100001", role: "user" })).toBe(false);
  });
});
