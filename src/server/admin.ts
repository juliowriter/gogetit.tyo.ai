import { notFound, redirect } from "next/navigation";
import { and, desc, eq, gte, isNotNull, isNull, like, or, sql } from "drizzle-orm";
import { db } from "./db";
import { entitlements, events, inviteRequests, messagesLog, orders, users, waTemplates } from "./db/schema";
import { getSession, type Session, type User } from "./auth/session";

/** Admins: phones listed in ADMIN_PHONES (comma-separated E.164) or users.role = admin. */
export function isAdmin(u: Pick<User, "phone" | "role"> | null | undefined): boolean {
  if (!u) return false;
  if (u.role === "admin") return true;
  const list = (process.env.ADMIN_PHONES || "").split(",").map((x) => x.trim()).filter(Boolean);
  return list.includes(u.phone);
}

/** Pages: not signed in → login (back to /admin after); signed in but not admin → 404 (don't reveal it exists). */
export async function requireAdminPage(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/login?next=/admin");
  if (!isAdmin(s.user) || s.level !== "full") notFound();
  return s;
}

/** Server actions: throw. */
export async function requireAdmin(): Promise<Session> {
  const s = await getSession();
  if (!s || s.level !== "full" || !isAdmin(s.user)) throw new Error("forbidden");
  return s;
}

/* ---------------- funnel ---------------- */

export type Period = "7" | "30" | "all";
export const since = (p: Period) => (p === "all" ? new Date(0) : new Date(Date.now() - Number(p) * 86_400_000));

const base = (name: string, from: Date, edition?: string) =>
  and(eq(events.name, name), gte(events.createdAt, from), edition ? eq(events.edition, edition as "us" | "br") : undefined);

/** People-level count for an event: distinct user, else distinct intake, else rows. */
async function countEvent(name: string, from: Date, edition?: string) {
  const [r] = await db.select({ n: sql<number>`count(distinct coalesce(cast(${events.userId} as char), ${events.intakeId}, cast(${events.id} as char)))` })
    .from(events).where(base(name, from, edition));
  return Number(r?.n) || 0;
}

export const FUNNEL = [
  { name: "invite_opened", label: "Invite opened" },
  { name: "intake_start", label: "Intake started" },
  { name: "intake_finish", label: "Intake finished" },
  { name: "phone_verified", label: "Phone verified" },
  { name: "first_task_done", label: "First task done" },
  { name: "plan_signed", label: "Plan signed" },
  { name: "coach_hello", label: "Said hi on WhatsApp" },
  { name: "offer_view", label: "Saw the offer" },
  { name: "checkout_start", label: "Started checkout" },
  { name: "purchase", label: "Paid" },
] as const;

export async function funnel(p: Period, edition?: string) {
  const from = since(p);
  const steps = await Promise.all(FUNNEL.map(async (s) => ({ ...s, n: await countEvent(s.name, from, edition) })));
  const byProp = async (name: string, prop: string) => {
    const rows = await db.select({ k: sql<string>`json_unquote(json_extract(${events.props}, ${`$.${prop}`}))`, n: sql<number>`count(*)` })
      .from(events).where(base(name, from, edition)).groupBy(sql`1`).orderBy(sql`2 desc`);
    return rows.map((r) => ({ k: r.k ?? "—", n: Number(r.n) }));
  };
  const [moments, offerFrom, checkinDays, intakeSteps] = await Promise.all([
    byProp("purchase", "moment"), byProp("offer_view", "from"), byProp("task_checkin", "status"), byProp("intake_step", "step"),
  ]);
  return { steps, moments, offerFrom, checkinDays, intakeSteps };
}

/* ---------------- people ---------------- */

export async function searchPeople(q: string, limit = 50) {
  const term = q.trim();
  const where = term
    ? or(like(users.phone, `%${term.replace(/[^\d+]/g, "") || term}%`), like(users.name, `%${term}%`), like(users.email, `%${term}%`))
    : undefined;
  const rows = await db.select({
    u: users,
    paid: sql<number>`exists(select 1 from ${entitlements} e where e.user_id = ${users.id} and e.kind = 'coach' and e.revoked_at is null and e.ends_at > now())`,
    signed: sql<number>`exists(select 1 from plans p where p.user_id = ${users.id} and p.signed_at is not null)`,
  }).from(users).where(and(isNull(users.deletedAt), where)).orderBy(desc(users.id)).limit(limit);
  return rows.map((r) => ({ ...r.u, paid: !!Number(r.paid), signed: !!Number(r.signed) }));
}

/* ---------------- invites ---------------- */

export async function inviteQueue() {
  const counts = await db.select({ s: inviteRequests.status, n: sql<number>`count(*)` }).from(inviteRequests).groupBy(inviteRequests.status);
  const queued = await db.select().from(inviteRequests).where(eq(inviteRequests.status, "queued")).orderBy(inviteRequests.createdAt).limit(200);
  const recent = await db.select().from(inviteRequests).where(isNotNull(inviteRequests.releasedAt)).orderBy(desc(inviteRequests.releasedAt)).limit(30);
  return { counts: Object.fromEntries(counts.map((c) => [c.s, Number(c.n)])) as Record<string, number>, queued, recent };
}

/* ---------------- payments ---------------- */

export async function paymentsOverview() {
  const totals = await db.select({
    status: orders.status, currency: orders.currency, n: sql<number>`count(*)`, cents: sql<number>`coalesce(sum(coalesce(${orders.paidAmountCents}, ${orders.amountCents})), 0)`,
  }).from(orders).groupBy(orders.status, orders.currency);
  const [f] = await db.select({ n: sql<number>`count(distinct ${entitlements.userId})` }).from(entitlements)
    .where(and(eq(entitlements.kind, "offer_bonus"), isNull(entitlements.revokedAt)));
  const list = await db.select({ o: orders, u: { id: users.id, name: users.name, phone: users.phone } }).from(orders)
    .innerJoin(users, eq(users.id, orders.userId)).orderBy(desc(orders.createdAt)).limit(100);
  return { totals: totals.map((t) => ({ ...t, n: Number(t.n), cents: Number(t.cents) })), founding: Number(f?.n) || 0, list };
}

/* ---------------- whatsapp ---------------- */

export async function templatesList() {
  return db.select().from(waTemplates).orderBy(waTemplates.key, waTemplates.locale);
}

export async function messageStats(hours = 24) {
  const from = new Date(Date.now() - hours * 3600_000);
  const rows = await db.select({ t: messagesLog.template, d: messagesLog.direction, s: messagesLog.status, n: sql<number>`count(*)` })
    .from(messagesLog).where(and(gte(messagesLog.createdAt, from), eq(messagesLog.channel, "whatsapp")))
    .groupBy(messagesLog.template, messagesLog.direction, messagesLog.status).orderBy(sql`4 desc`);
  return rows.map((r) => ({ ...r, n: Number(r.n) }));
}

const twilioAuth = () => "Basic " + Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");

/** Live sender profile (display name, logo) from Twilio. */
export async function senderProfile() {
  const from = (process.env.TWILIO_WA_FROM || "").replace(/^whatsapp:/, "");
  if (!from || !process.env.TWILIO_ACCOUNT_SID) return null;
  try {
    const r = await fetch("https://messaging.twilio.com/v2/Channels/Senders?Channel=whatsapp&PageSize=50", { headers: { Authorization: twilioAuth() }, cache: "no-store" });
    const d = (await r.json()) as { senders?: { sender_id: string; status: string; profile?: { name?: string; logo_url?: string; about?: string }; properties?: { quality_rating?: string; messaging_limit?: string } }[] };
    const s = d.senders?.find((x) => x.sender_id === `whatsapp:${from}`);
    return s ? { number: from, status: s.status, name: s.profile?.name ?? null, logo: s.profile?.logo_url ?? null, about: s.profile?.about ?? null, quality: s.properties?.quality_rating ?? null } : null;
  } catch {
    return null;
  }
}

/** Approval status of one Content template on WhatsApp (Twilio Content API). */
export async function fetchTemplateStatus(contentSid: string): Promise<{ status: string; category: string | null } | null> {
  try {
    const r = await fetch(`https://content.twilio.com/v1/Content/${contentSid}/ApprovalRequests`, { headers: { Authorization: twilioAuth() }, cache: "no-store" });
    if (!r.ok) return null;
    const d = (await r.json()) as { whatsapp?: { status?: string; category?: string } };
    return d.whatsapp?.status ? { status: d.whatsapp.status, category: d.whatsapp.category ?? null } : null;
  } catch {
    return null;
  }
}
