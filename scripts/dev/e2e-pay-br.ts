/**
 * BR pay E2E (PagBank sandbox): login (+55 test phone) → /upgrade → PagBank hosted checkout. Screenshots to $OUT.
 * PAY=card tries the sandbox test card; default stops on the PagBank page.
 */
import puppeteer from "puppeteer-core";

const BASE = process.env.BASE || "https://dev-gogetit.tyo.ai";
const OUT = process.env.OUT || "/tmp";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/chromium-browser", args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.setUserAgent("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36");
  let n = 0;
  const shot = async (name: string) => { await sleep(500); await page.screenshot({ path: `${OUT}/br-${String(++n).padStart(2, "0")}-${name}.png`, fullPage: true }); };
  const click = async (text: string) => {
    const ok = await page.evaluate((t) => { const b = [...document.querySelectorAll("button, a")].find((x) => x.textContent?.includes(t)) as HTMLElement | undefined; b?.click(); return !!b; }, text);
    if (!ok) throw new Error(`not found: ${text}`);
  };
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle0" });
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent?.includes("+55"))?.click());
  await page.type("input[type=tel]", "11955550143");
  await click("WhatsApp");
  await page.waitForSelector("input[autocomplete=one-time-code]");
  await page.type("input[autocomplete=one-time-code]", "424242");
  await page.waitForFunction(() => location.pathname === "/year", { timeout: 20000 });
  await page.goto(`${BASE}/upgrade`, { waitUntil: "networkidle0" });
  await page.$eval("#email", (el) => ((el as HTMLInputElement).value = ""));
  await page.type("#email", "comprador.teste@example.com");
  await shot("upgrade");
  await click("Pagar com PIX");
  await page.waitForFunction(() => location.hostname.includes("pagbank") || location.hostname.includes("pagseguro"), { timeout: 30000 });
  await sleep(6000);
  await shot("pagbank");
  console.log("reached:", new URL(page.url()).hostname);
  console.log(await page.evaluate(() => document.body.innerText.slice(0, 600)));
  await browser.close();
}
main().catch((e) => { console.error("BR PAY FAIL", String(e).slice(0, 300)); process.exit(1); });
