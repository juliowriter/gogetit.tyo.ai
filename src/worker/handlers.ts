import { releaseInvites } from "@/server/invite-release";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/server/db";
import { offers, orders, tasks, users, waTemplates } from "@/server/db/schema";
import { inWaWindow, sendEmailMessage, sendTemplate, sendWhatsAppFree } from "@/server/messaging";
import { COACH } from "@/content/coach-messages";
import { createMagicLink } from "@/server/auth/magic";
import { hasCoach } from "@/server/payments/orders";
import { enqueue, registerHandler } from "./queue";

const firstName = (n: string | null) => (n || "").trim().split(/\s+/)[0] || "";

/** Template not approved yet → throw so the queue retries later; other failures are final (logged in messages_log). */
function check(res: { ok: boolean; error?: string }) {
  if (!res.ok && res.error?.startsWith("no approved template")) throw new Error(res.error);
  return res.ok;
}

registerHandler("daily.send", async ({ taskId }) => {
  const [row] = await db.select({ t: tasks, u: users }).from(tasks).innerJoin(users, eq(users.id, tasks.userId)).where(eq(tasks.id, Number(taskId)));
  if (!row || row.t.sentAt || !row.u.waOptIn || row.u.deletedAt) return;
  const link = await createMagicLink(row.u.id, "daily", "/year");
  // Window open (they wrote to us in the last 24h) → free-form message; otherwise the approved template.
  const res = inWaWindow(row.u.waLastInboundAt) ? await sendWhatsAppFree({
    to: row.u.phone, userId: row.u.id, edition: row.u.edition, locale: row.u.locale, template: "daily_task_free",
    body: COACH.daily(row.u.locale, { name: firstName(row.u.name), minutes: row.t.minutes, title: row.t.title, minimum: row.t.minimum, link }),
  }) : await sendTemplate({
    to: row.u.phone, userId: row.u.id, edition: row.u.edition, locale: row.u.locale, template: "daily_task",
    vars: { 1: firstName(row.u.name) || "👋", 2: String(row.t.minutes), 3: row.t.title, 4: row.t.minimum, 5: link },
    fallbackText: `${row.t.title} (${row.t.minutes} min) · ${link}`,
  });
  check(res);
  await db.update(tasks).set({ sentAt: new Date() }).where(eq(tasks.id, row.t.id));
});

registerHandler("checkin.send", async ({ taskId }) => {
  const [row] = await db.select({ t: tasks, u: users }).from(tasks).innerJoin(users, eq(users.id, tasks.userId)).where(eq(tasks.id, Number(taskId)));
  if (!row || row.t.checkinSentAt || row.t.status !== "pending" || !row.u.waOptIn || row.u.deletedAt) return;
  const res = inWaWindow(row.u.waLastInboundAt) ? await sendWhatsAppFree({
    to: row.u.phone, userId: row.u.id, edition: row.u.edition, locale: row.u.locale, template: "checkin_free",
    body: COACH.checkin(row.u.locale, { name: firstName(row.u.name), title: row.t.title }),
  }) : await sendTemplate({
    to: row.u.phone, userId: row.u.id, edition: row.u.edition, locale: row.u.locale, template: "checkin",
    vars: { 1: firstName(row.u.name) || "👋", 2: row.t.title }, fallbackText: `check-in: ${row.t.title}`,
  });
  check(res);
  await db.update(tasks).set({ checkinSentAt: new Date() }).where(eq(tasks.id, row.t.id));
});

registerHandler("letter.write", async ({ userId }) => {
  const { ensureFutureLetter } = await import("@/server/letter");
  await ensureFutureLetter(Number(userId));
});

/** Dec 31, 2027: the future-self letter comes home. Free-form inside the window, template otherwise. */
registerHandler("kickoff.send", async ({ userId }) => {
  const [u] = await db.select().from(users).where(eq(users.id, Number(userId)));
  if (!u || !u.waOptIn || u.deletedAt) return;
  // Free-form only: no approved template for this yet (outside the 24h window we skip it).
  if (!inWaWindow(u.waLastInboundAt)) { console.log(`[kickoff] skipped ${u.id}: outside 24h window`); return; }
  const paid = await hasCoach(u.id);
  const link = paid ? "" : await createMagicLink(u.id, "upgrade", "/upgrade?from=kickoff", 48);
  check(await sendWhatsAppFree({ to: u.phone, userId: u.id, edition: u.edition, locale: u.locale, template: "kickoff_free", body: COACH.kickoff(u.locale, { name: firstName(u.name), paid, link }) }));
});

registerHandler("letter.send", async ({ userId }) => {
  const { ensureFutureLetter, letterMessage } = await import("@/server/letter");
  const { latestPlan } = await import("@/server/plan/materialize");
  const { plans } = await import("@/server/db/schema");
  const [u] = await db.select().from(users).where(eq(users.id, Number(userId)));
  if (!u || !u.waOptIn || u.deletedAt) return;
  const plan = await latestPlan(u.id);
  if (!plan || plan.letterFinalAt) return;
  const letter = await ensureFutureLetter(u.id);
  if (!letter) return;
  const link = await createMagicLink(u.id, "letter_final", "/letter", 24 * 7);
  const res = inWaWindow(u.waLastInboundAt)
    ? await sendWhatsAppFree({ to: u.phone, userId: u.id, edition: u.edition, locale: u.locale, template: "future_letter_free", body: letterMessage(u.locale, "final", letter, link) })
    : await sendTemplate({ to: u.phone, userId: u.id, edition: u.edition, locale: u.locale, template: "future_letter", vars: { 1: firstName(u.name) || "👋", 2: link }, fallbackText: `future letter · ${link}` });
  check(res);
  await db.update(plans).set({ letterFinalAt: new Date() }).where(eq(plans.id, plan.id));
});

registerHandler("offer.remind", async ({ phone, stage }) => {
  const [row] = await db.select({ o: offers, u: users }).from(offers).innerJoin(users, eq(users.phone, offers.phone)).where(eq(offers.phone, String(phone)));
  if (!row || row.o.remindersSent >= Number(stage) || row.o.expiresAt <= new Date() || !row.u.waOptIn) return;
  if (await hasCoach(row.u.id)) return;
  const hours = Math.max(1, Math.round((row.o.expiresAt.getTime() - Date.now()) / 3600_000));
  const res = await sendTemplate({
    to: row.u.phone, userId: row.u.id, edition: row.u.edition, locale: row.u.locale, template: "offer_reminder",
    vars: { 1: firstName(row.u.name) || "👋", 2: String(hours), 3: `${process.env.APP_URL}/upgrade?from=reminder` }, fallbackText: `offer reminder ${stage} (${hours}h left)`,
  });
  check(res);
  await db.update(offers).set({ remindersSent: Number(stage) }).where(eq(offers.phone, row.o.phone));
});

registerHandler("order.welcome", async ({ orderId }) => {
  const [row] = await db.select({ o: orders, u: users }).from(orders).innerJoin(users, eq(users.id, orders.userId)).where(eq(orders.id, String(orderId)));
  if (!row || row.o.status !== "paid") return;
  const pt = row.u.locale === "pt";
  const plan = `${process.env.APP_URL}/year`;
  if (row.u.waOptIn) {
    check(await sendTemplate({ to: row.u.phone, userId: row.u.id, edition: row.u.edition, locale: row.u.locale, template: "welcome_paid", vars: { 1: firstName(row.u.name) || "👋", 2: plan }, fallbackText: "welcome_paid" }));
  }
  const email = row.o.email ?? row.u.email;
  if (email) {
    const amount = new Intl.NumberFormat(pt ? "pt-BR" : "en-US", { style: "currency", currency: row.o.currency }).format((row.o.paidAmountCents ?? row.o.amountCents) / 100);
    await sendEmailMessage({
      to: email, userId: row.u.id, edition: row.u.edition, locale: row.u.locale, template: "receipt",
      subject: pt ? "Seu GoGetIt está liberado" : "Your GoGetIt is unlocked",
      html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:20px;color:#14121f">
<h1 style="font-size:22px">${pt ? "Você está dentro!" : "You're in!"}</h1>
<p>${pt ? "O GoGetIt está liberado até 31 de dezembro de 2027." : "GoGetIt is unlocked through December 31, 2027."}</p>
<p style="color:#555">${pt ? "Pedido" : "Order"} ${row.o.id} · ${amount}</p>
<p><a href="${plan}" style="display:inline-block;background:#1877F2;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none">${pt ? "Abrir meu plano" : "Open my plan"}</a></p>
<p style="color:#999;font-size:12px">Tayon INC · support@tayon.ai</p></div>`,
    });
  }
});

/** Partner provisioning endpoints land in M4; until configured, check again every 6h without burning retries. */
for (const kind of ["tayon", "jobapply"] as const) {
  registerHandler(`provision.${kind}`, async (payload) => {
    const url = process.env[kind === "tayon" ? "TAYON_PROVISION_URL" : "JOBAPPLY_GRANT_URL"];
    if (!url) {
      await enqueue(`provision.${kind}`, payload, new Date(Date.now() + 6 * 3600_000), `${kind}:${payload.orderId}:${Math.floor(Date.now() / 21_600_000)}`);
      return;
    }
    throw new Error(`provision.${kind}: client not implemented yet`);
  });
}

/** Mirror Meta approval status of our WhatsApp templates. */
registerHandler("invites.release", async (p) => {
  const n = await releaseInvites(Math.max(0, Math.min(5000, Number(p.size) || 0)));
  if (n) console.log(`[invites] released ${n}`);
});

registerHandler("templates.sync", async () => {
  const sid = process.env.TWILIO_ACCOUNT_SID, tok = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !tok) return;
  const auth = `Basic ${Buffer.from(`${sid}:${tok}`).toString("base64")}`;
  const rows = await db.select().from(waTemplates).where(inArray(waTemplates.status, ["pending", "approved", "paused"]));
  for (const r of rows) {
    const res = await fetch(`https://content.twilio.com/v1/Content/${r.contentSid}/ApprovalRequests`, { headers: { authorization: auth }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) continue;
    const w = ((await res.json()) as { whatsapp?: { status?: string } }).whatsapp;
    const status = w?.status === "approved" ? "approved" : w?.status === "rejected" ? "rejected" : w?.status === "paused" || w?.status === "disabled" ? "paused" : "pending";
    if (status !== r.status) {
      await db.update(waTemplates).set({ status, updatedAt: new Date() }).where(eq(waTemplates.id, r.id));
      console.log(`[templates] ${r.key}/${r.locale}: ${r.status} → ${status}`);
    }
    // A replacement (`key~next`) takes over once Meta approves it.
    if (status === "approved" && r.key.endsWith("~next")) {
      const key = r.key.slice(0, -5);
      await db.delete(waTemplates).where(and(eq(waTemplates.key, key), eq(waTemplates.locale, r.locale)));
      await db.update(waTemplates).set({ key }).where(eq(waTemplates.id, r.id));
      console.log(`[templates] ${key}/${r.locale} now uses ${r.contentSid}`);
    }
  }
});
