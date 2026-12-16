/**
 * Dev only: admin check. Logs in with the US test phone (?next=/admin) and screenshots every admin page.
 * EXPECT=404 checks that a non-admin gets a 404. Usage: [EXPECT=404] npx tsx scripts/dev/admin-check.ts
 */
import puppeteer from "puppeteer-core";

const BASE = process.env.BASE || "https://dev-gogetit.tyo.ai";
const OUT = process.env.OUT || "/tmp";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/chromium-browser", args: ["--no-sandbox", "--lang=en-US"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(`${BASE}/admin`, { waitUntil: "networkidle0" });
  if (!page.url().includes("/login?next=/admin")) throw new Error(`not sent to login: ${page.url()}`);
  await page.type("input[type=tel]", "2025550143");
  await page.evaluate(() => [...document.querySelectorAll("button")].find((x) => /Send code/.test(x.textContent || ""))?.click());
  await page.waitForSelector("input[autocomplete=one-time-code]");
  await page.type("input[autocomplete=one-time-code]", "424242");
  await sleep(4000);
  if (process.env.EXPECT === "404") {
    const r = await page.goto(`${BASE}/admin`, { waitUntil: "networkidle0" });
    console.log("non-admin /admin status:", r?.status());
    await browser.close();
    process.exit(r?.status() === 404 ? 0 : 1);
  }
  console.log("after login:", new URL(page.url()).pathname);
  for (const [path, name] of [["/admin", "funnel"], ["/admin/people", "people"], ["/admin/invites", "invites"], ["/admin/payments", "payments"], ["/admin/whatsapp", "whatsapp"]] as const) {
    const r = await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0" });
    await page.screenshot({ path: `${OUT}/admin-${name}.png`, fullPage: true });
    console.log(path, r?.status());
  }
  await page.goto(`${BASE}/admin/people`, { waitUntil: "networkidle0" });
  await page.evaluate(() => (document.querySelector('a[href^="/admin/people/"]') as HTMLElement)?.click());
  await page.waitForFunction(() => /\/admin\/people\/\d+/.test(location.pathname));
  await page.waitForSelector("h1");
  await page.evaluate(() => [...document.querySelectorAll("button")].find((x) => /Create login link/.test(x.textContent || ""))?.click());
  await page.waitForFunction(() => !!document.querySelector("input[readonly]"), { timeout: 15000 });
  const link = await page.$eval("input[readonly]", (i) => (i as HTMLInputElement).value);
  console.log("login link:", link.replace(/[\w-]{12,}$/, "…"));
  await page.screenshot({ path: `${OUT}/admin-person.png`, fullPage: true });
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
