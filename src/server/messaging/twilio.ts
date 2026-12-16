/** Twilio REST without the SDK. */
export interface SendResult { ok: boolean; providerId?: string; error?: string; permanent?: boolean; optedOut?: boolean }

const sid = () => process.env.TWILIO_ACCOUNT_SID!;
const auth = () => Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");

async function post(form: URLSearchParams): Promise<SendResult> {
  if (process.env.APP_URL) form.set("StatusCallback", `${process.env.APP_URL}/api/webhooks/twilio/status`);
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid()}/Messages.json`, {
      method: "POST",
      headers: { authorization: `Basic ${auth()}`, "content-type": "application/x-www-form-urlencoded" },
      body: form,
      signal: AbortSignal.timeout(15_000),
    });
    const b = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.ok) return { ok: true, providerId: String(b.sid ?? "") };
    const code = Number(b.code ?? 0);
    return {
      ok: false,
      permanent: res.status >= 400 && res.status < 500 && res.status !== 429,
      optedOut: code === 21610 || code === 63024,
      error: `twilio ${res.status} ${code} ${String(b.message ?? "")}`.slice(0, 300),
    };
  } catch (e) {
    return { ok: false, error: `twilio ${e instanceof Error ? e.message : String(e)}`.slice(0, 300) };
  }
}

export function sendSms(to: string, body: string) {
  const form = new URLSearchParams({ To: to, Body: body });
  if (process.env.TWILIO_MESSAGING_SERVICE_SID) form.set("MessagingServiceSid", process.env.TWILIO_MESSAGING_SERVICE_SID);
  else form.set("From", process.env.TWILIO_SMS_FROM!);
  return post(form);
}

/** Template message (outside the 24h window): Twilio Content API. */
export function sendWhatsAppTemplate(to: string, contentSid: string, vars: Record<string, string>) {
  return post(new URLSearchParams({
    To: `whatsapp:${to}`,
    From: `whatsapp:${process.env.TWILIO_WA_FROM}`,
    ContentSid: contentSid,
    ContentVariables: JSON.stringify(vars),
  }));
}

/** Free-form message (only inside the 24h customer-service window). */
export function sendWhatsAppText(to: string, body: string, mediaUrl?: string) {
  const form = new URLSearchParams({ To: `whatsapp:${to}`, From: `whatsapp:${process.env.TWILIO_WA_FROM}`, Body: body });
  if (mediaUrl) form.set("MediaUrl", mediaUrl);
  return post(form);
}
