// Dev only: render one logo SVG (from logo-source.html) to the 1024 px master PNG used by the app icons and WhatsApp.
// Usage: npx tsx scripts/dev/logo-master.ts <dir-with-logo-source.html> <svg-id> <out.png>
import puppeteer from "puppeteer-core";
import path from "node:path";

async function main() {
  const [dir, id, out] = process.argv.slice(2);
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/chromium-browser", args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 640, height: 2000, deviceScaleFactor: 1.6 });
  await page.goto(`file://${path.join(dir, "logo-source.html")}`, { waitUntil: "networkidle0" });
  await page.evaluate(() => document.fonts.ready);
  await (await page.$(`#${id}`))!.screenshot({ path: out });
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
