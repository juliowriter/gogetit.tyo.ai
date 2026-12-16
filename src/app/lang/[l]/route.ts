import { NextResponse, type NextRequest } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { INTAKE_COOKIE } from "@/server/intake";
import { LOCALES, LOCALE_COOKIE, type Locale } from "@/i18n/locales";
import { getSession } from "@/server/auth/session";
import { db } from "@/server/db";
import { intakeSessions, users } from "@/server/db/schema";

const safePath = (p: string | null | undefined) => (p && p.startsWith("/") && !p.startsWith("//") ? p : null);

/**
 * Language switch (flags): /lang/pt[?next=/path]. Changes language only, never the country/price.
 * Without ?next it returns to the page it came from. Signed-in people also get WhatsApp in that language.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ l: string }> }) {
  const l = (await params).l;
  const app = process.env.APP_URL!;
  let back = safePath(req.nextUrl.searchParams.get("next"));
  if (!back) {
    const ref = req.headers.get("referer");
    try { if (ref && new URL(ref).host === new URL(app).host) back = safePath(new URL(ref).pathname + new URL(ref).search); } catch { /* ignore */ }
  }
  const res = NextResponse.redirect(new URL(back || "/", app));
  if ((LOCALES as readonly string[]).includes(l)) {
    res.cookies.set(LOCALE_COOKIE, l, { secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
    const s = await getSession().catch(() => null);
    if (s && s.user.locale !== l) await db.update(users).set({ locale: l as Locale }).where(eq(users.id, s.user.id));
    // An intake in progress switches too (questions and buttons stay in one language).
    const intakeId = req.cookies.get(INTAKE_COOKIE)?.value;
    if (intakeId && /^[a-f0-9]{32}$/.test(intakeId)) {
      await db.update(intakeSessions).set({ locale: l as Locale }).where(and(eq(intakeSessions.id, intakeId), isNull(intakeSessions.completedAt)));
    }
  }
  return res;
}
