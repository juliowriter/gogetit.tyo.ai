/** Cloudflare Turnstile server-side check (invisible bot check before sending a code). */
export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  // Off until real widgets exist (TURNSTILE_ENABLED=false). Per-phone/IP/global OTP limits still apply.
  if (process.env.TURNSTILE_ENABLED === "false") return true;
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return process.env.APP_ENV !== "prod";
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(8_000),
    });
    const data = (await res.json()) as { success?: boolean };
    return !!data.success;
  } catch {
    // Cloudflare unreachable: fail open in dev, closed in prod.
    return process.env.APP_ENV !== "prod";
  }
}
