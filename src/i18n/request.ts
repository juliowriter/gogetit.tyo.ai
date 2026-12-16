import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, parseAcceptLanguage, resolveLocale } from "./locales";

/** Locale: forced by route (/br) → explicit cookie (user choice / edition entry) → Accept-Language → en. */
export default getRequestConfig(async () => {
  const h = await headers();
  const forced = h.get("x-g27-locale");
  const cookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  const accept = parseAcceptLanguage(h.get("accept-language"));
  const locale = resolveLocale([forced, cookie, ...accept]);
  return {
    locale,
    timeZone: "UTC",
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
