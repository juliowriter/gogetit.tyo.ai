import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * X-Twilio-Signature = base64(HMAC-SHA1(authToken, url + sorted(key+value)…)).
 * `url` must be exactly the public URL Twilio called (we rebuild it from APP_URL, not the proxied request).
 */
export function twilioSignatureValid(authToken: string, url: string, params: Record<string, string>, signature: string | null): boolean {
  if (!signature || !authToken) return false;
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
  const expected = Buffer.from(createHmac("sha1", authToken).update(data, "utf8").digest("base64"));
  const got = Buffer.from(signature);
  return expected.length === got.length && timingSafeEqual(expected, got);
}

/** Parse a Twilio form POST and verify it. Returns null if the signature is wrong. */
export async function readTwilioForm(req: Request, path: string): Promise<Record<string, string> | null> {
  const form = await req.formData();
  const params: Record<string, string> = {};
  form.forEach((v, k) => { if (typeof v === "string") params[k] = v; });
  const qs = new URL(req.url).search;
  const url = `${process.env.APP_URL}${path}${qs}`;
  return twilioSignatureValid(process.env.TWILIO_AUTH_TOKEN || "", url, params, req.headers.get("x-twilio-signature")) ? params : null;
}
