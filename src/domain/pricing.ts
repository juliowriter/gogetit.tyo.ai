import type { Edition } from "./types";

/** GoGetIt prices: one payment for 12 months of Daily Coach, both editions on Stripe (no installments). */
export const PRICES = {
  us: { amountCents: 5900, currency: "USD", installments: 1, installmentCents: 5900 }, // less than $5/month
  br: { amountCents: 19700, currency: "BRL", installments: 1, installmentCents: 19700 }, // less than R$20/month
} as const satisfies Record<Edition, { amountCents: number; currency: string; installments: number; installmentCents: number }>;

/** Paid access runs 12 months from payment. */
export const COACH_MONTHS = 12;
export function coachEndsAt(paidAt: Date): Date {
  const d = new Date(paidAt);
  d.setUTCMonth(d.getUTCMonth() + COACH_MONTHS);
  return d;
}

export const PARTNER_COMMISSION_PCT = 25;

export function commissionCents(amountCents: number, pct = PARTNER_COMMISSION_PCT) {
  return Math.round((amountCents * pct) / 100);
}

/** Partner codes: 3–32 chars, letters/digits/dash, stored upper-case. */
export function normalizePartnerCode(raw: string | null | undefined): string | null {
  const c = (raw || "").trim().toUpperCase();
  return /^[A-Z0-9-]{3,32}$/.test(c) ? c : null;
}

/** The offer counts if the order was created before the per-phone expiry. */
export function offerActive(expiresAt: Date | null | undefined, now = new Date()) {
  return !!expiresAt && expiresAt.getTime() > now.getTime();
}

/** Founding Class bonuses (only while the founding offer is open; final list is an open decision). */
export const OFFER_BONUSES: Record<Edition, { en: string; pt: string }[]> = {
  us: [
    { en: "A second GoGetIt to gift to someone", pt: "Um segundo GoGetIt para presentear" },
    { en: "Extra tailored resumes and cover letters", pt: "Currículos e cartas sob medida extras" },
    { en: "AI Services Launch Kit", pt: "Kit de Lançamento de Serviços com IA" },
  ],
  br: [
    { en: "A second GoGetIt to gift to someone", pt: "Um segundo GoGetIt para presentear" },
    { en: "AI Services Launch Kit", pt: "Kit de Lançamento de Serviços com IA" },
    { en: "Founding Class badge on your page", pt: "Selo de Turma Fundadora na sua página" },
  ],
};
