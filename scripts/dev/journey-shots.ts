// Dev: screenshots of the public Journey at each phase. Usage: npx tsx scripts/dev/journey-shots.ts <slug> <out-prefix>
import puppeteer from "puppeteer-core";
const [slug, out] = [process.argv[2], process.argv[3]];
(async () => {
  const b = await puppeteer.launch({ executablePath: "/usr/bin/chromium-browser", args: ["--no-sandbox", "--lang=en-US"] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await p.goto(`https://dev-gogetit.tyo.ai/p/${slug}`, { waitUntil: "networkidle0" });
  await p.screenshot({ path: `${out}-0card.png` });
  const btn = await p.$("main button");
  await btn!.click();
  await p.waitForSelector("[data-phase]");
  await p.evaluate(() => document.querySelector("[data-phase]")!.scrollIntoView());
  for (const [ms, n] of [[1500, "1"], [3500, "2"], [3500, "3"], [3000, "4summit"], [1800, "5done"]] as const) {
    await new Promise((r) => setTimeout(r, ms));
    const ph = await p.$eval("[data-phase]", (e) => e.getAttribute("data-phase"));
    await p.screenshot({ path: `${out}-${n}-${ph}.png` });
  }
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.screenshot({ path: `${out}-6end.png` });
  const html = await p.content();
  console.log("private leak:", /debt|dívida|Because|Porque/i.test(html));
  await b.close();
})();
