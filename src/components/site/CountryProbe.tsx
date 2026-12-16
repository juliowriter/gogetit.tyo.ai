import { BR_ZONE_LIST } from "@/domain/geo";

/**
 * No Cloudflare country: derive it once from the browser time zone (inline script, no bundle cost).
 * Reloads only when the answer changes the price (Brazil).
 */
export function CountryProbe({ known }: { known: boolean }) {
  if (known) return null;
  const js = `(function(){try{if(document.cookie.indexOf('g27_country=')>-1)return;var z=Intl.DateTimeFormat().resolvedOptions().timeZone;var c=${JSON.stringify(BR_ZONE_LIST)}.indexOf(z)>-1?'BR':'ZZ';document.cookie='g27_country='+c+'; path=/; max-age=31536000; samesite=lax; secure';if(c==='BR')location.reload();}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}
