/**
 * Dev only: intake back button check. Starts an intake (1 goal), answers 2 questions, then:
 * back arrow → previous question (still there after 1.2 s), device back → one more step, back arrow on the first question → "/".
 * Usage: npx tsx scripts/dev/back-check.ts   (needs the team invite on dev)
 */
import puppeteer from "puppeteer-core";

const BASE = process.env.BASE || "https://dev-gogetit.tyo.ai";
const INVITE = process.env.INVITE || process.env.INVITE_ADMIN_CODE || "";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/chromium-browser", args: ["--no-sandbox", "--lang=en-US"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  const title = () => page.evaluate(() => document.querySelector("main h1, main h2")?.textContent?.trim().slice(0, 60) ?? "");
  const where = async () => `${new URL(page.url()).pathname}${new URL(page.url()).search} | ${await title()}`;
  const pick = async (i: number) => { await page.evaluate((x) => (document.querySelectorAll("main [role=radio], main [role=checkbox]")[x] as HTMLElement)?.click(), i); await sleep(1200); };
  const arrow = async () => { await page.evaluate(() => (document.querySelector("header button, button[aria-label]") as HTMLElement)?.click()); };

  await page.goto(`${BASE}/i/${INVITE}`, { waitUntil: "networkidle0" });
  await pick(3); // debt (single-select questions first)
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /^Continue/.test(b.textContent || ""))?.click());
  await page.waitForFunction(() => location.pathname === "/start");
  await sleep(800);
  const q1 = await where();
  await pick(0);
  const q2 = await where();
  await pick(0);
  const q3 = await where();
  console.log("q1:", q1, "\nq2:", q2, "\nq3:", q3);
  await arrow(); await sleep(150);
  const a1 = await where(); await sleep(1200);
  const a1b = await where();
  console.log("arrow →", a1, "\n  +1.2s →", a1b);
  await page.goBack(); await sleep(1200);
  const a2 = await where();
  console.log("device back →", a2);
  await arrow(); await sleep(2500);
  const a3 = await where();
  console.log("arrow on first →", a3);
  // Reload mid-intake: same question, and the arrow still goes one step back.
  await page.goBack(); await sleep(1500); // forward history is gone; re-enter the intake
  await page.goto(`${BASE}/start`, { waitUntil: "networkidle0" }); await pick(0); await pick(0);
  const r0 = await where();
  await page.reload({ waitUntil: "networkidle0" }); await sleep(600);
  const r1 = await where();
  await arrow(); await sleep(1200);
  const r2 = await where();
  console.log("reload:", r0, "→", r1, "→ arrow →", r2);
  const reloadOk = r0 === r1 && r2.split(" | ")[1] !== r1.split(" | ")[1] && r2.startsWith("/start");
  const ok = reloadOk && a1b.endsWith(q2.split(" | ")[1]) && a2.endsWith(q1.split(" | ")[1]) && a3.startsWith("/ ") ;
  console.log(ok ? "BACK OK" : "BACK FAIL");
  await browser.close();
  process.exit(ok ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(1); });
