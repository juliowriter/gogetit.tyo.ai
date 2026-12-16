import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { messagesLog } from "@/server/db/schema";
import { readTwilioForm } from "@/server/messaging/twilio-signature";

/** Delivery status callbacks (queued → sent → delivered/read/failed/undelivered). Price arrives later and only sometimes. */
export async function POST(req: Request) {
  const p = await readTwilioForm(req, "/api/webhooks/twilio/status");
  if (!p) return new Response("bad signature", { status: 403 });
  if (p.MessageSid && p.MessageStatus) {
    const status = p.ErrorCode ? `${p.MessageStatus}:${p.ErrorCode}` : p.MessageStatus;
    await db.update(messagesLog).set({ status: status.slice(0, 24) }).where(eq(messagesLog.providerId, p.MessageSid));
  }
  return new Response(null, { status: 204 });
}
