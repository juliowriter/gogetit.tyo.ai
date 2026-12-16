import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";

/** Normalize to E.164. Returns null when not a valid mobile-capable number. */
export function normalizePhone(raw: string, defaultCountry: CountryCode = "US"): string | null {
  const cleaned = raw.trim();
  const p = parsePhoneNumberFromString(cleaned.startsWith("+") ? cleaned : cleaned, defaultCountry);
  if (!p || !p.isValid()) return null;
  const type = p.getType();
  if (type && !["MOBILE", "FIXED_LINE_OR_MOBILE", "PERSONAL_NUMBER", "VOIP"].includes(type)) return null;
  return p.number; // E.164
}

export const maskPhone = (e164: string) => e164.replace(/^(\+\d{1,3})\d+(\d{4})$/, "$1 ••• $2");
