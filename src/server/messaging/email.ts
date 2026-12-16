import type { SendResult } from "./twilio";

export async function sendEmail(to: string, subject: string, html: string): Promise<SendResult> {
  const from = process.env.EMAIL_FROM || "GoGetIt <hello@tyo.ai>";
  const m = from.match(/^(.*)<(.+)>$/);
  try {
    const res = await fetch("https://send.rexset.com/send.php", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": process.env.REXSET_API_KEY || "" },
      body: JSON.stringify({ from: m ? m[2].trim() : from, from_name: m ? m[1].trim() : "GoGetIt", to, subject, body: html, is_html: true }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return { ok: false, error: `rexset ${res.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: `rexset ${e instanceof Error ? e.message : String(e)}` };
  }
}
