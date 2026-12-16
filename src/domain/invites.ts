/** Invitation rules (pure). GoGetIt is invitation only. */
export type InviteType = "personal" | "partner" | "system" | "admin";
export type InviteStatus = "sent" | "opened" | "intake_started" | "plan_finished" | "paid";

export const INVITE = {
  personalUses: 5,
  systemUses: 1,
  cookie: "g27_invite",
  cookieDays: 30,
  /** "3 friends start a free plan" reward (one level deep). */
  friendsForReward: 3,
  batchDefaults: { time: "10:00", size: 50, timezone: "America/New_York" },
} as const;

const ORDER: InviteStatus[] = ["sent", "opened", "intake_started", "plan_finished", "paid"];
/** Status only moves forward. */
export const advance = (from: InviteStatus, to: InviteStatus): InviteStatus => (ORDER.indexOf(to) > ORDER.indexOf(from) ? to : from);
export const reached = (s: InviteStatus, atLeast: InviteStatus) => ORDER.indexOf(s) >= ORDER.indexOf(atLeast);

export const normalizeInviteCode = (raw: string | null | undefined) => {
  const c = (raw ?? "").trim().toLowerCase();
  return /^[a-z0-9_-]{3,32}$/.test(c) ? c : null;
};

export const maxUsesFor = (type: InviteType): number | null => (type === "personal" ? INVITE.personalUses : type === "system" ? INVITE.systemUses : null);

export type Usability = "ok" | "used_up" | "inactive";
/** Can a NEW person start with this code? (A use is counted when the invitee verifies their phone.) */
export function usability(c: { active: number | boolean; maxUses: number | null; uses: number }): Usability {
  if (!c.active) return "inactive";
  if (c.maxUses != null && c.uses >= c.maxUses) return "used_up";
  return "ok";
}
export const usesLeft = (c: { maxUses: number | null; uses: number }) => (c.maxUses == null ? Infinity : Math.max(0, c.maxUses - c.uses));

/** Personal code: short, readable, no confusing characters. */
const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";
export function makeCode(rand: (n: number) => number, len = 7) {
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHA[rand(ALPHA.length)];
  return s;
}

/** First name for "Ana invited you." */
export const firstName = (name: string | null | undefined) => (name ?? "").trim().split(/\s+/)[0]?.slice(0, 40) || null;
