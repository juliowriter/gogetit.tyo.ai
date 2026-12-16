/**
 * Dev only: voice answer check with Chrome's fake microphone playing a WAV.
 * Health goal → "Why does this matter?" → tap the mic, speak (WAV), tap stop → the transcript must land in the box and stay.
 * Usage: npx tsx scripts/dev/voice-check.ts <speech.wav (48 kHz mono)>
 */
import puppeteer from "puppeteer-core";

const BASE = process.env.BASE || "https://dev-gogetit.tyo.ai";
const INVITE = process.env.INVITE || process.env.INVITE_ADMIN_CODE || "";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const wav = process.argv[2];
  const browser = await puppeteer.launch({
    executablePath: "/usr/bin/chromium-browser",
    args: ["--no-sandbox", "--lang=en-US", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${wav}`],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(`${BASE}/i/${INVITE}`, { waitUntil: "networkidle0" });
  await page.evaluate(() => (document.querySelectorAll("main [role=checkbox]")[5] as HTMLElement).click()); // health
  await sleep(300);
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /^Continue/.test(b.textContent || ""))?.click());
  await page.waitForFunction(() => location.pathname === "/start");
  await page.goto(`${BASE}/start?s=g.health.why`, { waitUntil: "networkidle0" });
  await page.type("textarea", "I want energy.");
  const mic = () => page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Tap to talk|tap to stop/i.test(b.textContent || ""))?.click());
  await mic();
  await sleep(4500);
  await mic();
  await page.waitForFunction(() => !/Writing it down/.test(document.body.innerText), { timeout: 60000 });
  await sleep(2000); // the audio key and save land after the text
  const text = await page.$eval("textarea", (t) => (t as HTMLTextAreaElement).value);
  const alert = await page.evaluate(() => document.querySelector("[role=alert]")?.textContent ?? "");
  await page.screenshot({ path: `${process.env.OUT || "/tmp"}/voice-check.png` });
  console.log("textarea:", JSON.stringify(text), alert ? `alert: ${alert}` : "");
  const ok = text.startsWith("I want energy.") && text.length > "I want energy.".length + 10;
  console.log(ok ? "VOICE OK" : "VOICE FAIL");
  await browser.close();
  process.exit(ok ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(1); });
