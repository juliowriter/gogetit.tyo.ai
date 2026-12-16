import {
  mysqlTable, bigint, varchar, char, datetime, tinyint, json, int, text, index, uniqueIndex, mysqlEnum,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

const id = () => bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey();
const fk = (name: string) => bigint(name, { mode: "number", unsigned: true });
const createdAt = () => datetime("created_at", { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`);

export const EDITIONS = ["us", "br"] as const;
export const LOCALES = ["en", "pt"] as const;

/* ---------------- Identity ---------------- */

export const users = mysqlTable("users", {
  id: id(),
  phone: varchar("phone", { length: 20 }).notNull(), // E.164
  email: varchar("email", { length: 255 }),
  name: varchar("name", { length: 120 }),
  edition: mysqlEnum("edition", EDITIONS).notNull(),
  locale: mysqlEnum("locale", LOCALES).notNull(),
  timezone: varchar("timezone", { length: 64 }).notNull().default("America/New_York"),
  dailyTime: char("daily_time", { length: 5 }), // "07:30" local
  waOptIn: tinyint("wa_opt_in").notNull().default(0),
  smsConsent: tinyint("sms_consent").notNull().default(0),
  waLastInboundAt: datetime("wa_last_inbound_at"), // opens WhatsApp's 24h free-form window
  role: mysqlEnum("role", ["user", "admin"]).notNull().default("user"),
  tokenVersion: int("token_version").notNull().default(0),
  deletedAt: datetime("deleted_at"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("users_phone_uq").on(t.phone), index("users_email_idx").on(t.email)]);

export const sessions = mysqlTable("sessions", {
  id: char("id", { length: 32 }).primaryKey(), // random, referenced by the cookie JWT
  userId: fk("user_id").notNull(),
  level: mysqlEnum("level", ["light", "full"]).notNull(),
  stepUpUntil: datetime("step_up_until"),
  userAgent: varchar("user_agent", { length: 255 }),
  ip: varchar("ip", { length: 45 }),
  lastSeenAt: datetime("last_seen_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  expiresAt: datetime("expires_at").notNull(),
  revokedAt: datetime("revoked_at"),
  createdAt: createdAt(),
}, (t) => [index("sessions_user_idx").on(t.userId)]);

export const otpCodes = mysqlTable("otp_codes", {
  id: id(),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 255 }),
  purpose: mysqlEnum("purpose", ["login", "step_up", "backer", "change_contact", "invite_request"]).notNull(),
  codeHash: char("code_hash", { length: 64 }).notNull(),
  channel: mysqlEnum("channel", ["whatsapp", "sms", "email"]).notNull(),
  tries: int("tries").notNull().default(0),
  expiresAt: datetime("expires_at").notNull(),
  consumedAt: datetime("consumed_at"),
  ip: varchar("ip", { length: 45 }),
  createdAt: createdAt(),
}, (t) => [index("otp_phone_idx").on(t.phone, t.createdAt), index("otp_email_idx").on(t.email, t.createdAt)]);

export const magicLinks = mysqlTable("magic_links", {
  id: id(),
  tokenHash: char("token_hash", { length: 64 }).notNull(),
  userId: fk("user_id").notNull(),
  purpose: varchar("purpose", { length: 32 }).notNull(),
  target: varchar("target", { length: 255 }),
  expiresAt: datetime("expires_at").notNull(),
  usedAt: datetime("used_at"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("magic_token_uq").on(t.tokenHash)]);

export const passkeys = mysqlTable("passkeys", {
  id: varchar("id", { length: 255 }).primaryKey(), // credential id (base64url)
  userId: fk("user_id").notNull(),
  publicKey: text("public_key").notNull(),
  counter: bigint("counter", { mode: "number" }).notNull().default(0),
  transports: varchar("transports", { length: 120 }),
  deviceName: varchar("device_name", { length: 120 }),
  createdAt: createdAt(),
  lastUsedAt: datetime("last_used_at"),
}, (t) => [index("passkeys_user_idx").on(t.userId)]);

/** Fixed-window counters for rate limits and spend caps (key = "otp:phone:+1555…:2026-12-07"). */
export const rateLimits = mysqlTable("rate_limits", {
  key: varchar("rl_key", { length: 191 }).primaryKey(),
  count: int("count").notNull().default(0),
  expiresAt: datetime("expires_at").notNull(),
});

/* ---------------- Intake ---------------- */

export const intakeSessions = mysqlTable("intake_sessions", {
  id: char("id", { length: 32 }).primaryKey(),
  userId: fk("user_id"),
  edition: mysqlEnum("edition", EDITIONS).notNull(),
  locale: mysqlEnum("locale", LOCALES).notNull(),
  step: varchar("step", { length: 64 }).notNull().default("start"),
  answers: json("answers").notNull().default({}),
  referrerSlug: varchar("referrer_slug", { length: 32 }),
  partnerCode: varchar("partner_code", { length: 32 }),
  inviteCode: varchar("invite_code", { length: 32 }),
  inviteId: fk("invite_id"),
  utm: json("utm"),
  completedAt: datetime("completed_at"),
  /** AI-written draft (theme, titles, task wording), prepared while the person verifies their phone. */
  draft: json("draft"),
  draftStatus: mysqlEnum("draft_status", ["none", "running", "ready", "failed"]).notNull().default("none"),
  /** Free "first taste" of the paid result (resume summary, website preview, debt-free date…). Private. */
  sample: json("sample"),
  createdAt: createdAt(),
  updatedAt: datetime("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (t) => [index("intake_user_idx").on(t.userId)]);

/* ---------------- Ops ---------------- */

export const jobs = mysqlTable("jobs", {
  id: id(),
  type: varchar("type", { length: 64 }).notNull(),
  payload: json("payload").notNull(),
  runAt: datetime("run_at").notNull(),
  status: mysqlEnum("status", ["pending", "running", "done", "failed"]).notNull().default("pending"),
  attempts: int("attempts").notNull().default(0),
  lockedUntil: datetime("locked_until"),
  lastError: text("last_error"),
  dedupeKey: varchar("dedupe_key", { length: 191 }),
  createdAt: createdAt(),
}, (t) => [index("jobs_due_idx").on(t.status, t.runAt), uniqueIndex("jobs_dedupe_uq").on(t.dedupeKey)]);

export const messagesLog = mysqlTable("messages_log", {
  id: id(),
  userId: fk("user_id"),
  to: varchar("to_addr", { length: 255 }).notNull(),
  channel: mysqlEnum("channel", ["whatsapp", "sms", "email"]).notNull(),
  direction: mysqlEnum("direction", ["out", "in"]).notNull().default("out"),
  template: varchar("template", { length: 64 }),
  body: text("body"),
  providerId: varchar("provider_id", { length: 64 }),
  status: varchar("status", { length: 24 }).notNull().default("queued"),
  costMicros: int("cost_micros"),
  edition: mysqlEnum("edition", EDITIONS),
  createdAt: createdAt(),
}, (t) => [index("msg_user_idx").on(t.userId, t.createdAt), index("msg_provider_idx").on(t.providerId)]);

export const events = mysqlTable("events", {
  id: id(),
  name: varchar("name", { length: 64 }).notNull(),
  userId: fk("user_id"),
  intakeId: char("intake_id", { length: 32 }),
  edition: mysqlEnum("edition", EDITIONS),
  props: json("props"),
  createdAt: createdAt(),
}, (t) => [index("events_name_idx").on(t.name, t.createdAt), index("events_user_idx").on(t.userId)]);

/** Twilio Content templates per key + locale (WhatsApp templates must be Meta-approved). */
export const waTemplates = mysqlTable("wa_templates", {
  id: id(),
  key: varchar("tpl_key", { length: 64 }).notNull(), // e.g. "otp", "daily_task"
  locale: mysqlEnum("locale", LOCALES).notNull(),
  contentSid: varchar("content_sid", { length: 64 }).notNull(),
  status: varchar("status", { length: 24 }).notNull().default("pending"), // pending|approved|rejected|paused
  category: varchar("category", { length: 24 }), // authentication|utility|marketing
  costMicros: int("cost_micros"), // est. per-message cost, US cents*10k
  updatedAt: datetime("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (t) => [uniqueIndex("wa_tpl_uq").on(t.key, t.locale)]);

/* ---------------- Plan ---------------- */

export const plans = mysqlTable("plans", {
  id: id(),
  userId: fk("user_id").notNull(),
  intakeId: char("intake_id", { length: 32 }),
  edition: mysqlEnum("edition", EDITIONS).notNull(),
  theme: varchar("theme", { length: 200 }),
  letter: text("letter"),
  capacity: json("capacity").notNull(),
  options: json("options"), // PlanOptions after moves
  answers: json("answers").notNull(), // intake snapshot used to build it
  signedAt: datetime("signed_at"),
  signatureAudio: varchar("signature_audio", { length: 191 }),
  firstTaskDoneAt: datetime("first_task_done_at"),
  /** Future-self letter ("Dec 31, 2027. You did it…"), written at signing; sent on free-week day 7 and on Dec 31. */
  futureLetter: text("future_letter"),
  letterDay7At: datetime("letter_day7_at"),
  letterFinalAt: datetime("letter_final_at"),
  createdAt: createdAt(),
}, (t) => [index("plans_user_idx").on(t.userId)]);

export const goals = mysqlTable("goals", {
  id: id(),
  planId: fk("plan_id").notNull(),
  userId: fk("user_id").notNull(),
  track: varchar("track", { length: 24 }).notNull(),
  anchor: tinyint("anchor").notNull().default(0),
  status: mysqlEnum("status", ["active", "later", "done", "dropped"]).notNull().default("active"),
  startQuarter: tinyint("start_quarter").notNull().default(1),
  level: mysqlEnum("level", ["floor", "target", "stretch"]).notNull().default("target"),
  title: varchar("title", { length: 160 }).notNull(),
  levels: json("levels").notNull(), // {floor,target,stretch} text
  hours: json("hours").notNull(),
  money: json("money").notNull(),
  realism: mysqlEnum("realism", ["green", "yellow", "red"]).notNull(),
  reason: varchar("reason", { length: 300 }),
  facts: json("facts"),
  why: text("why"),
  whyAudio: varchar("why_audio", { length: 191 }),
  obstacle: varchar("obstacle", { length: 48 }),
  ifThen: varchar("if_then", { length: 300 }),
  isPublic: tinyint("is_public").notNull().default(0),
  progress: tinyint("progress").notNull().default(0), // current milestone %
  createdAt: createdAt(),
}, (t) => [index("goals_plan_idx").on(t.planId), index("goals_user_idx").on(t.userId)]);

export const milestones = mysqlTable("milestones", {
  id: id(),
  goalId: fk("goal_id").notNull(),
  quarter: tinyint("quarter").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  doneAt: datetime("done_at"),
}, (t) => [index("ms_goal_idx").on(t.goalId)]);

export const tasks = mysqlTable("tasks", {
  id: id(),
  userId: fk("user_id").notNull(),
  goalId: fk("goal_id"),
  templateId: varchar("template_id", { length: 48 }),
  day: char("day", { length: 10 }).notNull(), // local YYYY-MM-DD
  type: mysqlEnum("type", ["do", "learn", "decide", "track", "reflect", "practice"]).notNull(),
  title: varchar("title", { length: 240 }).notNull(),
  minimum: varchar("minimum", { length: 240 }).notNull(),
  minutes: tinyint("minutes").notNull(),
  tool: varchar("tool", { length: 24 }),
  status: mysqlEnum("status", ["pending", "done", "partial", "skipped"]).notNull().default("pending"),
  sentAt: datetime("sent_at"), // daily WhatsApp sent
  checkinSentAt: datetime("checkin_sent_at"), // evening check-in sent
  note: varchar("note", { length: 500 }), // tracked number / reflection / what got in the way
  doneAt: datetime("done_at"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("tasks_user_day_uq").on(t.userId, t.day), index("tasks_goal_idx").on(t.goalId)]);

/* ---------------- Commerce ---------------- */

/** 24-hour upgrade offer: one per phone, ever. */
export const offers = mysqlTable("offers", {
  phone: varchar("phone", { length: 20 }).primaryKey(),
  userId: fk("user_id"),
  startsAt: datetime("starts_at").notNull(),
  expiresAt: datetime("expires_at").notNull(),
  remindersSent: tinyint("reminders_sent").notNull().default(0),
});

/* ---------------- Social ---------------- */

/** Public "My 2027" page. Slug is unguessable. */
export const pages = mysqlTable("pages", {
  id: id(),
  userId: fk("user_id").notNull(),
  slug: varchar("slug", { length: 16 }).notNull(),
  displayName: varchar("display_name", { length: 80 }),
  photo: varchar("photo", { length: 191 }),
  startingPoint: varchar("starting_point", { length: 300 }),
  scaresMe: varchar("scares_me", { length: 300 }),
  showWhyClip: tinyint("show_why_clip").notNull().default(0),
  challengeOptIn: tinyint("challenge_opt_in").notNull().default(0),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("pages_slug_uq").on(t.slug), uniqueIndex("pages_user_uq").on(t.userId)]);

/* ---------------- Commerce ---------------- */

export const orders = mysqlTable("orders", {
  id: char("id", { length: 24 }).primaryKey(), // our reference_id / client_reference_id
  userId: fk("user_id").notNull(),
  edition: mysqlEnum("edition", EDITIONS).notNull(),
  product: varchar("product", { length: 32 }).notNull(), // plan2027 | leadminer
  amountCents: int("amount_cents").notNull(),
  currency: char("currency", { length: 3 }).notNull(),
  provider: mysqlEnum("provider", ["stripe", "pagbank"]).notNull(),
  providerRef: varchar("provider_ref", { length: 96 }), // Stripe Checkout Session id / PagBank CHEC_ id
  providerPaymentId: varchar("provider_payment_id", { length: 96 }), // PaymentIntent / ORDE_ / CHAR_
  status: mysqlEnum("status", ["pending", "paid", "failed", "expired", "refunded"]).notNull().default("pending"),
  withOffer: tinyint("with_offer").notNull().default(0), // created inside the 24h window → bonuses
  partnerCode: varchar("partner_code", { length: 32 }),
  email: varchar("email", { length: 255 }),
  installments: tinyint("installments"),
  paidAmountCents: int("paid_amount_cents"),
  createdAt: createdAt(),
  paidAt: datetime("paid_at"),
}, (t) => [index("orders_user_idx").on(t.userId), index("orders_ref_idx").on(t.providerRef)]);

/** What a user can use. Checked by kind + time window. */
export const entitlements = mysqlTable("entitlements", {
  id: id(),
  userId: fk("user_id").notNull(),
  kind: varchar("kind", { length: 32 }).notNull(), // coach | offer_bonus | leadminer
  orderId: char("order_id", { length: 24 }),
  startsAt: datetime("starts_at").notNull(),
  endsAt: datetime("ends_at").notNull(),
  revokedAt: datetime("revoked_at"),
  createdAt: createdAt(),
}, (t) => [index("ent_user_idx").on(t.userId, t.kind), uniqueIndex("ent_order_kind_uq").on(t.orderId, t.kind)]);

export const partnerCodes = mysqlTable("partner_codes", {
  code: varchar("code", { length: 32 }).primaryKey(), // stored upper-case
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 20 }),
  commissionPct: tinyint("commission_pct").notNull().default(25),
  active: tinyint("active").notNull().default(1),
  createdAt: createdAt(),
});

export const commissions = mysqlTable("commissions", {
  id: id(),
  orderId: char("order_id", { length: 24 }).notNull(),
  code: varchar("code", { length: 32 }).notNull(),
  amountCents: int("amount_cents").notNull(),
  currency: char("currency", { length: 3 }).notNull(),
  status: mysqlEnum("status", ["pending", "approved", "paid", "void"]).notNull().default("pending"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("comm_order_uq").on(t.orderId)]);

/** Idempotency for provider webhooks. */
export const webhookEvents = mysqlTable("webhook_events", {
  id: id(),
  provider: varchar("provider", { length: 16 }).notNull(),
  eventId: varchar("event_id", { length: 128 }).notNull(),
  type: varchar("type", { length: 64 }),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("wh_event_uq").on(t.provider, t.eventId)]);

/** PagBank payment-link payments we couldn't tie to a pending order (admin assigns them). */
export const pagbankUnmatched = mysqlTable("pagbank_unmatched", {
  id: id(),
  code: varchar("code", { length: 96 }).notNull(), // PagBank transaction code / ORDE_ id
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 20 }),
  name: varchar("name", { length: 120 }),
  amountCents: int("amount_cents"),
  status: varchar("status", { length: 24 }),
  payload: text("payload"),
  resolvedOrderId: char("resolved_order_id", { length: 24 }),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("pb_unmatched_code_uq").on(t.code)]);

/* ---------------- Invitations ---------------- */

export const INVITE_TYPES = ["personal", "partner", "system", "admin"] as const;
export const INVITE_STATUSES = ["sent", "opened", "intake_started", "plan_finished", "paid"] as const;

/** A shareable code. Personal = 5 uses; partner/admin = unlimited (maxUses null); system = issued from the queue or a backing. */
export const inviteCodes = mysqlTable("invite_codes", {
  code: varchar("code", { length: 32 }).primaryKey(), // lower-case
  type: mysqlEnum("type", INVITE_TYPES).notNull(),
  ownerUserId: fk("owner_user_id"),
  partnerCode: varchar("partner_code", { length: 32 }), // partner_codes.code (25% commission)
  maxUses: int("max_uses"),
  uses: int("uses").notNull().default(0),
  active: tinyint("active").notNull().default(1),
  createdAt: createdAt(),
}, (t) => [index("invite_codes_owner_idx").on(t.ownerUserId)]);

/** One invitation journey (a code opened by one person). */
export const invites = mysqlTable("invites", {
  id: id(),
  code: varchar("code", { length: 32 }).notNull(),
  codeType: mysqlEnum("code_type", INVITE_TYPES).notNull(),
  inviterUserId: fk("inviter_user_id"),
  partnerCode: varchar("partner_code", { length: 32 }),
  inviteePhone: varchar("invitee_phone", { length: 20 }),
  inviteeUserId: fk("invitee_user_id"),
  intakeId: char("intake_id", { length: 32 }),
  status: mysqlEnum("status", INVITE_STATUSES).notNull().default("opened"),
  sentAt: datetime("sent_at"),
  openedAt: datetime("opened_at"),
  intakeStartedAt: datetime("intake_started_at"),
  planFinishedAt: datetime("plan_finished_at"),
  paidAt: datetime("paid_at"),
  createdAt: createdAt(),
}, (t) => [index("invites_code_idx").on(t.code), index("invites_inviter_idx").on(t.inviterUserId), index("invites_invitee_idx").on(t.inviteeUserId), index("invites_partner_idx").on(t.partnerCode)]);

/** "Request an invite" queue; released in daily batches. */
export const inviteRequests = mysqlTable("invite_requests", {
  id: id(),
  phone: varchar("phone", { length: 20 }).notNull(),
  name: varchar("name", { length: 120 }),
  answer: text("answer"), // "What do you want 2027 to be?" → pre-fills the intake
  edition: mysqlEnum("edition", EDITIONS).notNull(),
  locale: mysqlEnum("locale", LOCALES).notNull(),
  status: mysqlEnum("status", ["queued", "released", "started"]).notNull().default("queued"),
  code: varchar("code", { length: 32 }),
  releasedAt: datetime("released_at"),
  startedAt: datetime("started_at"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("invite_requests_phone_uq").on(t.phone), index("invite_requests_status_idx").on(t.status, t.createdAt)]);

/** Admin-editable key/value settings (invite batch time/size, …). */
export const settings = mysqlTable("settings", {
  key: varchar("setting_key", { length: 64 }).primaryKey(),
  value: text("value").notNull(),
  updatedAt: datetime("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

/** Free general resume (the per-job tailored versions are paid). One per user. */
export const resumes = mysqlTable("resumes", {
  userId: int("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  data: json("data").notNull(),
  aiDay: varchar("ai_day", { length: 10 }),
  aiUses: int("ai_uses").notNull().default(0),
  createdAt: datetime("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: datetime("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
