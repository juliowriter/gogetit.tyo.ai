import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { inviteRequests } from "@/server/db/schema";
import { openInvite, resolveInvite } from "@/server/invites";
import { INVITE } from "@/domain/invites";
import { inviteCard, inviteCopy, PREVIEW_BOTS } from "@/server/invite-card";
import { track } from "@/server/events";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Link-preview bots get the invitation card (title, text, image) and never open or use the invite. */
async function previewHtml(code: string, app: string) {
  const c = (await inviteCard(code)) ?? { name: null, theme: null, locale: "en" as const, usable: false };
  const t = inviteCopy(c, c.locale);
  const url = `${app}/i/${encodeURIComponent(code)}`;
  const img = `${url}/og`;
  const desc = c.theme ? `“${c.theme}”. ${t.description}` : t.description;
  return `<!DOCTYPE html><html lang="${c.locale === "pt" ? "pt-BR" : "en"}"><head><meta charset="utf-8"><title>${esc(t.title)}</title>
<meta name="description" content="${esc(desc)}"><meta name="robots" content="noindex">
<meta property="og:type" content="website"><meta property="og:site_name" content="GoGetIt"><meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(t.title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(t.title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">
</head><body><a href="${esc(url)}">${esc(t.title)}</a></body></html>`;
}

/** Invitation link: gogetit.tyo.ai/i/{code}. Keeps the code on this browser through intake, phone and checkout. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const app = process.env.APP_URL!;
  const code = (await params).code;
  if (PREVIEW_BOTS.test(req.headers.get("user-agent") || "")) {
    track("invite_preview_fetched", { props: { code } });
    return new NextResponse(await previewHtml(code, app), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=600" } });
  }
  const r = await resolveInvite(code);
  if (!r || r.usability === "inactive") return NextResponse.redirect(new URL("/invite?bad=1", app));
  if (r.usability === "used_up") {
    const u = new URL("/invite", app);
    u.searchParams.set("used", "1");
    if (r.inviterName) u.searchParams.set("by", r.inviterName);
    return NextResponse.redirect(u);
  }

  let wish: string | null = null;
  if (r.type === "system") {
    const [rq] = await db.select({ answer: inviteRequests.answer }).from(inviteRequests).where(eq(inviteRequests.code, r.code)).limit(1);
    wish = rq?.answer ?? null;
  }
  const inviteId = await openInvite(r, wish);
  const res = NextResponse.redirect(new URL("/", app));
  res.cookies.set(INVITE.cookie, `${r.code}.${inviteId}`, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * INVITE.cookieDays });
  return res;
}
