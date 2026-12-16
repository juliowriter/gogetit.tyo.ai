/**
 * Pay E2E (Stripe test mode, both editions): login with the dev test phone → /upgrade → redirect to Stripe Checkout.
 * EDITION=br uses the Brazil test phone (R$197 in BRL, card or PIX); default US ($59).
 * With ORDER_ID set (after a simulated webhook), also renders /upgrade/done for that order.
 * Requires a user for +12025550143 (run e2e.ts us first).
 */
import puppeteer from "puppeteer-core";

const BASE = process.env.BASE || "https://dev-gogetit.tyo.ai";
const OUT = process.env.OUT || "/tmp";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const BR = process.env.EDITION === "br";

async function main() {
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/chromium-browser", args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.setUserAgent("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36");
  let n = 0;
  const shot = async (name: string) => { await sleep(400); await page.screenshot({ path: `${OUT}/pay-${String(++n).padStart(2, "0")}-${name}.png` }); };

  if (BR) await page.setCookie({ name: "g27_dev_country", value: "BR", domain: new URL(BASE).hostname, path: "/", secure: true });
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle0" });
  await page.type("input[type=tel]", BR ? "11955550143" : "2025550143");
  await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /Send code|Receber código/.test(x.textContent || "")) as HTMLElement | undefined; b?.click(); });
  await page.waitForSelector("input[autocomplete=one-time-code]");
  await page.type("input[autocomplete=one-time-code]", "424242");
  await page.waitForFunction(() => location.pathname === "/year", { timeout: 20000 });

  // FROM=day5 etc. tags the moment (recorded with checkout_start and the purchase).
  await page.goto(`${BASE}/upgrade${process.env.FROM ? `?from=${process.env.FROM}` : ""}`, { waitUntil: "networkidle0" });
  // Benefit screens first, then the summary with the form.
  for (let k = 0; k < 12 && !(await page.$("#email")); k++) {
    await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /See everything together|Next benefit|Ver tudo junto|Próximo benefício/.test(x.textContent || "")) as HTMLElement | undefined; b?.click(); });
    await sleep(350);
  }
  await page.waitForSelector("#email");
  await page.$eval("#email", (el) => ((el as HTMLInputElement).value = ""));
  await page.type("#email", "qa+plan2027@example.com");
  await shot("upgrade");
  const price = await page.evaluate(() => document.querySelector("p.font-display")?.textContent || "");
  console.log("price shown:", price);
  await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /^(Pay|Pagar)/.test(x.textContent?.trim() || "")) as HTMLElement | undefined; b?.click(); });
  await page.waitForFunction(() => location.hostname.includes("stripe.com"), { timeout: 30000 });
  await sleep(10000);
  await shot("stripe");
  const orderUrl = new URL(await page.evaluate(() => location.href));
  console.log("reached Stripe:", orderUrl.hostname);
  // Card entry happens on Stripe's hosted page (hCaptcha blocks headless). Simulate the payment with a signed webhook
  // (scripts/dev/stripe-webhook.ts), then check our return page.
  const orderId = process.env.ORDER_ID;
  if (orderId) {
    await page.goto(`${BASE}/upgrade/done?o=${orderId}`, { waitUntil: "networkidle0" });
    await shot("done");
  }
  console.log("PAY E2E:", (await page.$eval("h1", (h) => h.textContent)) ?? "");
  await browser.close();
}
main().catch(async (e) => { console.error("PAY E2E FAIL", String(e).slice(0, 300)); process.exit(1); });
