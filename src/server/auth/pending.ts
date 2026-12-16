import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

/** Short-lived signed cookie holding the phone a code was sent to (so verify can't switch numbers). */
const COOKIE = "g27_otp";
const key = () => new TextEncoder().encode(`${process.env.SESSION_SECRET}:otp`);

export async function setPending(phone: string, purpose: string) {
  const token = await new SignJWT({ phone, purpose }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("20m").sign(key());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 1200 });
}

export async function getPending(): Promise<{ phone: string; purpose: string } | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, key(), { algorithms: ["HS256"] });
    return { phone: String(payload.phone), purpose: String(payload.purpose) };
  } catch {
    return null;
  }
}

export async function clearPending() {
  (await cookies()).delete(COOKIE);
}
