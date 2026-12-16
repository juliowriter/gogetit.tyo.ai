import { cookies, headers } from "next/headers";
import { countryFromHeader, editionForCountry } from "@/domain/geo";
import type { Edition } from "@/domain/types";

export const COUNTRY_COOKIE = "g27_country";
/** Dev/QA only (only when APP_ENV=dev): pose as a visitor from another country, e.g. the Brazil E2E run. */
const DEV_COUNTRY_COOKIE = "g27_dev_country";

/** Visitor country: Cloudflare header first, then the cookie set from the browser time zone. */
export async function visitorCountry(): Promise<string | null> {
  if (process.env.APP_ENV === "dev") {
    const dev = (await cookies()).get(DEV_COUNTRY_COOKIE)?.value;
    if (dev && /^[A-Z]{2}$/.test(dev)) return dev;
  }
  const cf = countryFromHeader((await headers()).get("cf-ipcountry"));
  if (cf) return cf;
  const c = (await cookies()).get(COUNTRY_COOKIE)?.value;
  return c && /^[A-Z]{2}$/.test(c) ? c : null;
}

export const visitorEdition = async (): Promise<Edition> => editionForCountry(await visitorCountry());
