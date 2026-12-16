import { eq } from "drizzle-orm";
import { db } from "./db";
import { pages, plans, users } from "./db/schema";
import { resolveInvite } from "./invites";
import type { Locale } from "@/domain/types";

/** What a link preview may show about an invitation: inviter's first name and, only if they made a public page, their theme. */
export async function inviteCard(code: string): Promise<{ name: string | null; theme: string | null; locale: Locale; usable: boolean } | null> {
  const r = await resolveInvite(code);
  if (!r) return null;
  let theme: string | null = null;
  let locale: Locale = "en";
  if (r.ownerUserId) {
    const [u] = await db.select({ locale: users.locale }).from(users).where(eq(users.id, r.ownerUserId)).limit(1);
    locale = u?.locale ?? "en";
    // Their theme is already public on their 2027 page; only show it if that page exists.
    const [page] = await db.select({ id: pages.id }).from(pages).where(eq(pages.userId, r.ownerUserId)).limit(1);
    if (page) {
      const [p] = await db.select({ theme: plans.theme }).from(plans).where(eq(plans.userId, r.ownerUserId)).limit(1);
      theme = p?.theme ?? null;
    }
  }
  return { name: r.type === "personal" ? r.inviterName : null, theme, locale, usable: r.usability === "ok" };
}

export const PREVIEW_BOTS = /facebookexternalhit|facebot|whatsapp|twitterbot|telegrambot|slackbot|linkedinbot|discordbot|applebot|skypeuripreview|pinterest|redditbot|googlebot|bingbot|embedly|iframely|vkshare|snapchat|bot\b|crawler|spider|preview/i;

export function inviteCopy(c: { name: string | null; theme: string | null }, locale: Locale) {
  const pt = locale === "pt";
  return {
    title: c.name ? (pt ? `${c.name} convidou você para o GoGetIt` : `${c.name} invited you to GoGetIt`) : (pt ? "Você foi convidado(a) para o GoGetIt" : "You're invited to GoGetIt"),
    description: pt ? "Seu plano para 2027 em 7 minutos, grátis. Depois, um coach no WhatsApp te ajuda a cumprir, um passo pequeno por dia."
      : "Your 2027 plan in 7 minutes, free. Then a coach on WhatsApp helps you do it, one small step a day.",
    free: pt ? "Grátis · 7 minutos · Só com convite" : "Free · 7 minutes · Invitation only",
  };
}
