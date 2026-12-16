// Dev only: render logo candidates (an HTML file of SVGs) to PNGs, plus a WhatsApp-style preview sheet.
// Usage: npx tsx scripts/dev/logo-shots.ts <dir-with-logos.html>
import puppeteer from "puppeteer-core";
import path from "node:path";

async function main() {
  const dir = process.argv[2];
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/chromium-browser", args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 640, height: 2000 });
  await page.goto(`file://${path.join(dir, "logos.html")}`, { waitUntil: "networkidle0" });
  await page.evaluate(() => document.fonts.ready);
  const ids = await page.$$eval("svg.l", (e) => e.map((x) => x.id));
  const srcs: string[] = [];
  for (const id of ids) {
    const el = await page.$(`#${id}`);
    const file = path.join(dir, `${id}.png`);
    await el!.screenshot({ path: file });
    srcs.push(file);
  }
  // Preview: how each looks as a round WhatsApp avatar (chat list size and profile size).
  const rows = srcs.map((s, i) => `
    <div style="display:flex;align-items:center;gap:28px;padding:22px 28px;border-bottom:1px solid #eee">
      <b style="font:600 28px system-ui;width:40px;color:#888">${i + 1}</b>
      <img src="file://${s}" style="width:200px;height:200px;border-radius:50%">
      <div style="display:flex;align-items:center;gap:14px">
        <img src="file://${s}" style="width:56px;height:56px;border-radius:50%">
        <div style="font:16px system-ui"><b>GoGetIt</b><div style="color:#667">Today's step: walk 15 minutes</div></div>
      </div>
    </div>`).join("");
  await page.setViewport({ width: 820, height: 260 * srcs.length });
  await page.setContent(`<body style="margin:0;background:#fff">${rows}</body>`);
  await page.screenshot({ path: path.join(dir, "preview.png"), fullPage: true });
  await browser.close();
  console.log(srcs.join("\n") + "\n" + path.join(dir, "preview.png"));
}
main().catch((e) => { console.error(e); process.exit(1); });
