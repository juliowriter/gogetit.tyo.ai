/**
 * Create WhatsApp templates in Twilio Content API and request Meta approval.
 *   npx tsx --env-file=.env scripts/wa/submit-templates.ts welcome_paid invite_ready
 * If the key/locale already has an approved template, the new one is stored as `<key>~next`;
 * templates.sync swaps it in once Meta approves it, so sending never breaks.
 * Meta rules learned: no emoji in buttons; no variable at the very start or end of the body.
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { waTemplates } from "@/server/db/schema";
import type { Locale } from "@/domain/types";

type Def = { category: "UTILITY" | "MARKETING"; variables: Record<string, string>; types: Record<string, unknown> };
const LANG: Record<Locale, string> = { en: "en", pt: "pt_BR", es: "es_MX" } as Record<Locale, string>;

const DEFS: Record<string, Partial<Record<Locale, Def>>> = {
  welcome_paid: {
    en: { category: "UTILITY", variables: { 1: "Maria", 2: "https://gogetit.tyo.ai/year" }, types: { "twilio/text": { body: "Payment confirmed, {{1}}. Your GoGetIt access is active through December 31, 2027. Your plan: {{2}} . Bonus setup is in progress; we will message you when it is ready." } } },
    pt: { category: "UTILITY", variables: { 1: "Maria", 2: "https://gogetit.tyo.ai/year" }, types: { "twilio/text": { body: "Pagamento confirmado, {{1}}. Seu acesso ao GoGetIt está ativo até 31 de dezembro de 2027. Seu plano: {{2}} . A configuração dos bônus está em andamento; avisaremos quando estiver pronta." } } },
  },
  offer_reminder: {
    en: { category: "MARKETING", variables: { 1: "Maria", 2: "6", 3: "https://gogetit.tyo.ai/upgrade" }, types: { "twilio/text": { body: "Hi {{1}}, your GoGetIt founding bonus ends in {{2}} hours. Unlock your Daily Coach and every tool for all of 2027, plus the bonuses: {{3}}\n\nThis offer won't come back. Reply STOP to opt out." } } },
    pt: { category: "MARKETING", variables: { 1: "Maria", 2: "6", 3: "https://gogetit.tyo.ai/upgrade" }, types: { "twilio/text": { body: "Oi {{1}}, seu bônus de fundador do GoGetIt acaba em {{2}} horas. Libere seu Coach Diário e todas as ferramentas em 2027, mais os bônus: {{3}}\n\nEssa oferta não volta. Responda PARAR para sair." } } },
  },
  future_letter: {
    en: { category: "UTILITY", variables: { 1: "Maria", 2: "https://gogetit.tyo.ai/letter" }, types: { "twilio/text": { body: "Hi {{1}}, it's December 31. The letter from your future self, written when you started your 2027 plan, is here: {{2}}" } } },
    pt: { category: "UTILITY", variables: { 1: "Maria", 2: "https://gogetit.tyo.ai/letter" }, types: { "twilio/text": { body: "Oi {{1}}, hoje é 31 de dezembro. A carta do seu eu do futuro, escrita quando você começou seu plano de 2027, está aqui: {{2}}" } } },
  },
  invite_ready: {
    en: { category: "UTILITY", variables: { 1: "Maria", 2: "https://gogetit.tyo.ai/i/abc123" }, types: { "twilio/text": { body: "Hi {{1}}, your GoGetIt invitation request was approved. Your personal invitation link: {{2}} . It is just for you and starts your free 2027 plan." } } },
    pt: { category: "UTILITY", variables: { 1: "Maria", 2: "https://gogetit.tyo.ai/i/abc123" }, types: { "twilio/text": { body: "Oi {{1}}, seu pedido de convite do GoGetIt foi aprovado. Seu link de convite pessoal: {{2}} . Ele é só seu e abre seu plano 2027 grátis." } } },
  },
};

const sid = process.env.TWILIO_ACCOUNT_SID!, tok = process.env.TWILIO_AUTH_TOKEN!;
const auth = `Basic ${Buffer.from(`${sid}:${tok}`).toString("base64")}`;
async function tw(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { authorization: auth, "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await res.json();
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(j)}`);
  return j as { sid: string };
}

async function main() {
  const keys = process.argv.slice(2);
  if (!keys.length) throw new Error(`usage: submit-templates.ts <key...>  (known: ${Object.keys(DEFS).join(", ")})`);
  const stamp = new Date().toISOString().slice(5, 10).replace("-", "");
  for (const key of keys) {
    for (const [locale, d] of Object.entries(DEFS[key] ?? {}) as [Locale, Def][]) {
      const name = `gogetit_${key}_${stamp}_${LANG[locale].toLowerCase()}`;
      const c = await tw("https://content.twilio.com/v1/Content", { friendly_name: name, language: LANG[locale], variables: d.variables, types: d.types });
      await tw(`https://content.twilio.com/v1/Content/${c.sid}/ApprovalRequests/whatsapp`, { name, category: d.category, allow_category_change: false });
      const [live] = await db.select().from(waTemplates).where(and(eq(waTemplates.key, key), eq(waTemplates.locale, locale), eq(waTemplates.status, "approved")));
      const rowKey = live ? `${key}~next` : key;
      await db.delete(waTemplates).where(and(eq(waTemplates.key, rowKey), eq(waTemplates.locale, locale)));
      await db.insert(waTemplates).values({ key: rowKey, locale, contentSid: c.sid, status: "pending", category: d.category.toLowerCase() });
      console.log(`${rowKey}/${locale} → ${c.sid} (${d.category})`);
    }
  }
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
