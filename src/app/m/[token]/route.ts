import { NextResponse } from "next/server";
import { resolveMagicLink } from "@/server/auth/magic";
import { createSession, getSession } from "@/server/auth/session";
import { clientIp, userAgent } from "@/server/request";
import { track } from "@/server/events";

const BOT = /facebookexternalhit|WhatsApp|Twitterbot|Slackbot|TelegramBot|Discordbot|LinkedInBot|bot|crawler|preview/i;

/** Daily-message link → light session → target page. Link-preview bots get a plain redirect, no session. */
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const app = process.env.APP_URL!;
  const ua = await userAgent();
  if (BOT.test(ua) && !/Mobile.*Safari|Android.*Chrome/i.test(ua)) return NextResponse.redirect(new URL("/", app));
  const link = await resolveMagicLink(token);
  if (!link) return NextResponse.redirect(new URL("/login", app));
  const s = await getSession();
  if (!s || s.user.id !== link.userId) await createSession(link.userId, "light", { ip: await clientIp(), ua });
  const target = link.target?.startsWith("/") ? link.target : "/year";
  // Which message brought them back (daily, upgrade_ask_5, letter_day7…); first open only.
  if (!link.usedAt) track("magic_link_open", { userId: link.userId, props: { purpose: link.purpose } });
  return NextResponse.redirect(new URL(target, app));
}
