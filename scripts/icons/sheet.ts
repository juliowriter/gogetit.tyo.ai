/** Contact sheet of public/icons → PNG (for review). npx tsx scripts/icons/sheet.ts out.png */
import { readdirSync } from "node:fs";
import puppeteer from "puppeteer-core";
async function main() {
  const files = readdirSync("public/icons").filter((f) => f.endsWith(".svg")).sort();
  const html = `<body style="margin:0;font:12px system-ui;display:grid;grid-template-columns:repeat(6,150px);gap:8px;padding:12px;background:#fff">${files
    .map((f) => `<div style="text-align:center"><img src="file://${process.cwd()}/public/icons/${f}" style="width:96px;height:96px;background:#f0f2f5;border-radius:16px;padding:6px"><div>${f.replace(".svg", "")}</div></div>`).join("")}</body>`;
  const b = await puppeteer.launch({ executablePath: "/usr/bin/chromium-browser", args: ["--no-sandbox"] });
  const p = await b.newPage();
  await p.setViewport({ width: 960, height: 200 });
  const { writeFileSync } = await import("node:fs");
  const tmp = `${process.argv[2] || "/tmp/icons.png"}.html`;
  writeFileSync(tmp, html);
  await p.goto(`file://${tmp}`, { waitUntil: "networkidle0" });
  await p.screenshot({ path: process.argv[2] || "/tmp/icons.png", fullPage: true });
  await b.close();
}
main();
