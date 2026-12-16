import { after } from "next/server";
import { readTwilioForm } from "@/server/messaging/twilio-signature";
import { handleInbound } from "@/server/messaging/inbound";

const empty = () => new Response("<Response/>", { headers: { "content-type": "text/xml" } });

/** Inbound WhatsApp + SMS for the GoGetIt number. Replies are sent via REST after we ack Twilio. */
export async function POST(req: Request) {
  const p = await readTwilioForm(req, "/api/webhooks/twilio");
  if (!p) return new Response("bad signature", { status: 403 });
  const wa = (p.From || "").startsWith("whatsapp:");
  const from = (p.From || "").replace(/^whatsapp:/, "");
  if (!from) return empty();
  after(() => handleInbound({ from, channel: wa ? "whatsapp" : "sms", body: p.Body || "", payload: p.ButtonPayload, sid: p.MessageSid, profileName: p.ProfileName })
    .catch((e) => console.error("[twilio inbound]", e)));
  return empty();
}
