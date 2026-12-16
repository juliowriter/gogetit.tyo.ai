import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { createIntake, INTAKE_COOKIE } from "@/server/intake";
import { EDITION_COOKIE, LOCALE_COOKIE, parseAcceptLanguage, resolveLocale, type Edition } from "@/i18n/locales";
import { visitorEdition } from "@/server/geo";
import { track } from "@/server/events";
import { currentInvite, setInviteStatus } from "@/server/invites";
import { db } from "@/server/db";
import { inviteRequests } from "@/server/db/schema";
import { TRACKS, type Track } from "@/domain/types";

/** Tapping a goal card on the first screen: needs an invitation; creates the intake with that goal checked. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const app = process.env.APP_URL!;
  const invite = await currentInvite();
  if (!invite || invite.usability !== "ok") return NextResponse.redirect(new URL(invite?.usability === "used_up" ? "/invite?used=1" : "/invite", app));

  // Price follows the country; language follows the browser (or the switch on the first screen).
  const edition: Edition = await visitorEdition();
  const locale = resolveLocale([req.cookies.get(LOCALE_COOKIE)?.value, ...parseAcceptLanguage(req.headers.get("accept-language"))]);
  // Goals picked on the first screen, in tap order ("job,health"); the first is the default anchor.
  const goals: Track[] = [...new Set((q.get("g") ?? "").split(",").map((x) => x.trim()))].filter((x): x is Track => (TRACKS as readonly string[]).includes(x));
  let wish: string | null = null;
  if (invite.type === "system") {
    const [rq] = await db.select({ answer: inviteRequests.answer }).from(inviteRequests).where(eq(inviteRequests.code, invite.code)).limit(1);
    wish = rq?.answer ?? null;
  }

  const id = await createIntake(edition, locale, { partner: invite.partnerCode ?? undefined, inviteCode: invite.code, inviteId: invite.inviteId, goals, wish });
  if (invite.inviteId) await setInviteStatus(invite.inviteId, "intake_started", { intakeId: id });
  track("intake_start", { intakeId: id, edition, props: { inviteCode: invite.code, inviteType: invite.type, goal: goals[0] ?? null, goals } });

  const res = NextResponse.redirect(new URL("/start", app));
  const opts = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 30 };
  res.cookies.set(INTAKE_COOKIE, id, opts);
  res.cookies.set(EDITION_COOKIE, edition, { ...opts, httpOnly: false });
  // Keep the page language identical to the intake language for the whole flow.
  res.cookies.set(LOCALE_COOKIE, locale, { ...opts, httpOnly: false, maxAge: 60 * 60 * 24 * 365 });
  return res;
}
