import { randomInt } from "node:crypto";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "./db";
import { inviteCodes, inviteRequests, invites, settings, users } from "./db/schema";
import { track } from "./events";
import { INVITE, advance, firstName, makeCode, maxUsesFor, normalizeInviteCode, usability, type InviteStatus, type InviteType, type Usability } from "@/domain/invites";

export interface ResolvedInvite {
  code: string;
  type: InviteType;
  ownerUserId: number | null;
  inviterName: string | null;
  partnerCode: string | null;
  usability: Usability;
  usesLeft: number;
}

/** INVITE_ADMIN_CODE (env) always works: unlimited, never counted in stats. */
async function ensureAdminCode(code: string) {
  const admin = normalizeInviteCode(process.env.INVITE_ADMIN_CODE);
  if (!admin || admin !== code) return;
  await db.insert(inviteCodes).values({ code, type: "admin", maxUses: null }).onDuplicateKeyUpdate({ set: { active: 1 } });
}

export async function resolveInvite(raw: string | null | undefined): Promise<ResolvedInvite | null> {
  const code = normalizeInviteCode(raw);
  if (!code) return null;
  await ensureAdminCode(code);
  const [row] = await db.select({ c: inviteCodes, name: users.name }).from(inviteCodes)
    .leftJoin(users, eq(users.id, inviteCodes.ownerUserId)).where(eq(inviteCodes.code, code)).limit(1);
  if (!row) return null;
  const c = row.c;
  return {
    code: c.code, type: c.type, ownerUserId: c.ownerUserId ?? null, inviterName: firstName(row.name), partnerCode: c.partnerCode ?? null,
    usability: usability(c), usesLeft: c.maxUses == null ? 999 : Math.max(0, c.maxUses - c.uses),
  };
}

/** Invite carried on this browser: `code.inviteId`. */
export async function currentInviteCookie(): Promise<{ code: string; inviteId: number | null } | null> {
  const { cookies } = await import("next/headers"); // lazy: this module is also used by the worker
  const v = (await cookies()).get(INVITE.cookie)?.value;
  if (!v) return null;
  const [c, id] = v.split(".");
  const code = normalizeInviteCode(c);
  return code ? { code, inviteId: Number(id) || null } : null;
}

export async function currentInvite(): Promise<(ResolvedInvite & { inviteId: number | null }) | null> {
  const ck = await currentInviteCookie();
  if (!ck) return null;
  const r = await resolveInvite(ck.code);
  return r ? { ...r, inviteId: ck.inviteId } : null;
}

/** Record an opened invitation. */
export async function openInvite(r: ResolvedInvite, wish?: string | null): Promise<number> {
  const now = new Date();
  // Queue invitations already have a "sent" row: move it forward instead of adding one.
  if (r.type === "system") {
    const [sent] = await db.select({ id: invites.id }).from(invites).where(and(eq(invites.code, r.code), eq(invites.status, "sent"))).limit(1);
    if (sent) {
      await db.update(invites).set({ status: "opened", openedAt: now }).where(eq(invites.id, sent.id));
      track("invite_opened", { props: { inviteCode: r.code, inviteType: r.type, wish: wish ? 1 : 0 } });
      return sent.id;
    }
  }
  const [res] = await db.insert(invites).values({
    code: r.code, codeType: r.type, inviterUserId: r.ownerUserId, partnerCode: r.partnerCode, status: "opened", openedAt: now,
  }).$returningId();
  track("invite_opened", { props: { inviteCode: r.code, inviteType: r.type, wish: wish ? 1 : 0 } });
  return res.id;
}

const STAMP: Record<InviteStatus, keyof typeof invites.$inferInsert> = {
  sent: "sentAt", opened: "openedAt", intake_started: "intakeStartedAt", plan_finished: "planFinishedAt", paid: "paidAt",
};

/** Move an invite forward (never backward) and stamp the time. */
export async function setInviteStatus(inviteId: number, to: InviteStatus, extra: Partial<typeof invites.$inferInsert> = {}) {
  const [row] = await db.select({ status: invites.status }).from(invites).where(eq(invites.id, inviteId)).limit(1);
  if (!row) return;
  const next = advance(row.status, to);
  await db.update(invites).set({ ...extra, ...(next !== row.status ? { status: next, [STAMP[to]]: new Date() } : {}) }).where(eq(invites.id, inviteId));
}

/**
 * The invitee verified their phone: count one use of the code (new people only) and link the invite.
 * Counted even if the code ran out meanwhile: the person already did the whole intake.
 */
export async function redeemInvite(inviteId: number, userId: number, phone: string, isNew: boolean) {
  const [inv] = await db.select().from(invites).where(eq(invites.id, inviteId)).limit(1);
  if (!inv || inv.inviteeUserId) return;
  if (inv.inviterUserId === userId) return; // own link
  await db.update(invites).set({ inviteeUserId: userId, inviteePhone: phone }).where(eq(invites.id, inviteId));
  if (isNew) await db.update(inviteCodes).set({ uses: sql`${inviteCodes.uses} + 1` }).where(eq(inviteCodes.code, inv.code));
  if (inv.codeType === "system") await db.update(inviteRequests).set({ status: "started", startedAt: new Date() }).where(eq(inviteRequests.code, inv.code));
}

async function uniqueCode(prefix = ""): Promise<string> {
  for (let i = 0; i < 8; i++) {
    const code = prefix + makeCode((n) => randomInt(0, n));
    const [hit] = await db.select({ c: inviteCodes.code }).from(inviteCodes).where(eq(inviteCodes.code, code)).limit(1);
    if (!hit) return code;
  }
  throw new Error("invite code space exhausted");
}

/** Every person who finishes the free plan gets one personal code with 5 invitations. */
export async function ensurePersonalCode(userId: number): Promise<string> {
  const [have] = await db.select({ code: inviteCodes.code }).from(inviteCodes)
    .where(and(eq(inviteCodes.ownerUserId, userId), eq(inviteCodes.type, "personal"))).limit(1);
  if (have) return have.code;
  const code = await uniqueCode();
  await db.insert(inviteCodes).values({ code, type: "personal", ownerUserId: userId, maxUses: maxUsesFor("personal") });
  return code;
}

export async function personalCode(userId: number) {
  const [c] = await db.select().from(inviteCodes).where(and(eq(inviteCodes.ownerUserId, userId), eq(inviteCodes.type, "personal"))).limit(1);
  return c ? { code: c.code, usesLeft: Math.max(0, (c.maxUses ?? 0) - c.uses), uses: c.uses, maxUses: c.maxUses ?? 0 } : null;
}

/** System code: from the request queue or (M3) from backing someone. */
export async function createSystemCode(ownerUserId: number | null = null) {
  const code = await uniqueCode();
  await db.insert(inviteCodes).values({ code, type: "system", ownerUserId, maxUses: maxUsesFor("system") });
  return code;
}

/** Partner invite code = partner code, lower-case, unlimited, carries the commission. */
export async function ensurePartnerInviteCode(partnerCode: string) {
  const code = partnerCode.toLowerCase();
  await db.insert(inviteCodes).values({ code, type: "partner", partnerCode: partnerCode.toUpperCase(), maxUses: null })
    .onDuplicateKeyUpdate({ set: { active: 1 } });
  return code;
}

/** Invites by this person that started a free plan (one level deep). */
export async function redeemedInvites(userId: number) {
  const [r] = await db.select({ n: sql<number>`COUNT(*)` }).from(invites)
    .where(and(eq(invites.inviterUserId, userId), inArray(invites.status, ["intake_started", "plan_finished", "paid"])));
  return Number(r?.n ?? 0);
}

/** Mark the paying person's invite as paid. */
export async function markInvitePaid(userId: number) {
  const rows = await db.select({ id: invites.id }).from(invites).where(eq(invites.inviteeUserId, userId));
  for (const r of rows) await setInviteStatus(r.id, "paid");
}

/* ---------- settings ---------- */
export async function getSetting(key: string, fallback: string) {
  const [r] = await db.select({ v: settings.value }).from(settings).where(eq(settings.key, key)).limit(1);
  return r?.v ?? fallback;
}
export async function setSetting(key: string, value: string) {
  await db.insert(settings).values({ key, value }).onDuplicateKeyUpdate({ set: { value, updatedAt: new Date() } });
}
export async function batchSettings() {
  const d = INVITE.batchDefaults;
  const time = await getSetting("invite_batch_time", d.time);
  const size = Number(await getSetting("invite_batch_size", String(d.size))) || d.size;
  return { time: /^\d{2}:\d{2}$/.test(time) ? time : d.time, size: Math.max(0, Math.min(5000, size)), timezone: d.timezone };
}

export async function queuedRequests(limit: number) {
  return db.select().from(inviteRequests).where(and(eq(inviteRequests.status, "queued"), isNull(inviteRequests.code)))
    .orderBy(inviteRequests.createdAt).limit(limit);
}

/** Partner (25% commission) carried by the invitation this person joined with, if any. */
export async function invitePartnerFor(userId: number): Promise<string | null> {
  const [r] = await db.select({ p: invites.partnerCode }).from(invites)
    .where(and(eq(invites.inviteeUserId, userId), sql`${invites.partnerCode} IS NOT NULL`)).limit(1);
  return r?.p ?? null;
}
