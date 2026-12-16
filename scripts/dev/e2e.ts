/**
 * Mobile E2E smoke: first screen (no invite → gate) → /i/{INVITE} → goal card → intake → phone (test number) → reveal → year.
 * Usage: INVITE=<code> npx tsx scripts/dev/e2e.ts [us|br] [en|pt]   (country decides the price; language is separate)
 */
import puppeteer from "puppeteer-core";

const BASE = process.env.BASE || "https://dev-gogetit.tyo.ai";
const OUT = process.env.OUT || "/tmp";
const edition = (process.argv[2] || "us") as "us" | "br";
const lang = (process.argv[3] || (edition === "br" ? "pt" : "en")) as "en" | "pt";
const phone = edition === "br" ? "11955550143" : "2025550143";

async function main() {
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/chromium-browser", args: ["--no-sandbox", "--use-fake-ui-for-media-stream", ...(lang === "pt" ? ["--lang=pt-BR", "--accept-lang=pt-BR,pt"] : ["--lang=en-US"])] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.setUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  let n = 0;
  const shot = async (name: string) => { await new Promise((r) => setTimeout(r, 350)); await page.screenshot({ path: `${OUT}/${edition}-${lang}-${String(++n).padStart(2, "0")}-${name}.png` }); };
  const clickText = async (text: string) => {
    const ok = await page.evaluate((t) => {
      const el = [...document.querySelectorAll("button, a")].find((b) => b.textContent?.trim().includes(t)) as HTMLElement | undefined;
      el?.click();
      return !!el;
    }, text);
    if (!ok) throw new Error(`button not found: ${text}`);
    await new Promise((r) => setTimeout(r, 260));
  };
  const clickNth = async (i: number) => {
    await page.evaluate((idx) => (document.querySelectorAll("main [role=radio], main [role=checkbox]")[idx] as HTMLElement)?.click(), i);
    await new Promise((r) => setTimeout(r, 450)); // a person's pace: the next question has rendered
  };
  const L = lang === "pt";

  // First screen: tap goals (multi-select), then Continue. Card 0 = job, card 6 = language.
  const pickGoals = async (cards: number[]) => {
    for (const c of cards) await clickNth(c);
    await clickText(L ? "Continuar" : "Continue");
  };
  // Brazil run = a visitor in Brazil with a Portuguese browser (country decides the price, language is separate).
  if (edition === "br") {
    await page.setCookie({ name: "g27_dev_country", value: "BR", domain: new URL(BASE).hostname, path: "/", secure: true });
  }
  // No invitation: tapping a goal shows the gate.
  await page.goto(`${BASE}/`, { waitUntil: "networkidle0" });
  await shot("first-screen");
  await pickGoals([0]);
  await page.waitForFunction(() => location.pathname === "/invite");
  await shot("gate");
  // With an invitation link.
  if (!process.env.INVITE) throw new Error("set INVITE=<code>");
  await page.goto(`${BASE}/i/${process.env.INVITE}`, { waitUntil: "networkidle0" });
  await shot("invited");
  await clickNth(0); await clickNth(6); // job + language
  await shot("first-screen-picked");
  await clickText(L ? "Continuar" : "Continue");
  // No second goal list: with 2 goals the intake starts with "which one matters most?".
  await page.waitForFunction(() => location.pathname === "/start");
  await page.waitForSelector("main [role=radio]");
  await shot("anchor");
  await clickNth(0); // anchor = job
  await shot("situation");
  await clickNth(0); // situation: employed
  // anchor job deep-dive: role (text)
  await page.waitForSelector("textarea");
  await page.type("textarea", L ? "Recepcionista bilíngue" : "Bilingual receptionist");
  await clickText(L ? "Continuar" : "Continue");
  await clickNth(1); // resume ready: old
  if (edition === "us") await clickNth(0); // work auth: yes (US edition only)
  await shot("job-now");
  await clickNth(1); // now
  await clickNth(0); // done
  await page.waitForSelector("textarea");
  await page.type("textarea", L ? "Quero dar uma vida melhor para minha filha." : "I want a better life for my daughter.");
  await shot("why");
  await clickText(L ? "Continuar" : "Continue");
  await clickNth(0); await clickText(L ? "Continuar" : "Continue"); // tried (multi)
  await clickText(L ? "Pular" : "Skip"); // have (multi) → skip
  await clickNth(0); // deadline
  await clickNth(1); await clickNth(0); await clickText(L ? "Continuar" : "Continue"); // obstacle (multi, 2 picks)
  await clickNth(1); // english now
  await clickNth(1); // english done
  await clickNth(0); await clickText(L ? "Continuar" : "Continue"); // english obstacle
  // About you, after the goals; money and dependents last (private).
  await clickNth(2); // hours: 4–7
  await page.waitForFunction(() => /hours in 2027|horas em 2027/.test(document.body.innerText));
  await shot("insight-hours");
  await clickNth(1); // 2026
  await clickNth(0); await clickNth(3); // blocker: multi (time + health)
  await shot("blocker-multi");
  await clickText(L ? "Continuar" : "Continue");
  await page.waitForFunction(() => /Only you see this|Só você vê/.test(document.body.innerText));
  await shot("money-private");
  await clickNth(2); // money
  await clickNth(1); // dependents
  await page.waitForSelector("input[autocomplete=given-name]");
  await page.type("input[autocomplete=given-name]", L ? "Ana" : "Maria");
  await shot("name");
  await clickText(L ? "Montar meu plano" : "Build my plan");
  await page.waitForFunction(() => location.pathname === "/plan");
  await shot("building");
  await page.waitForSelector("input[type=tel]", { timeout: 15000 });
  await page.type("input[type=tel]", phone);
  await shot("phone");
  await clickText(L ? "Receber código" : "Send code");
  await page.waitForSelector("input[autocomplete=one-time-code]", { timeout: 20000 });
  await shot("code");
  await page.type("input[autocomplete=one-time-code]", "424242");
  await page.waitForFunction(() => location.pathname === "/reveal", { timeout: 30000 });
  // The Journey: the year as a climb (plays by itself; tap skips).
  await page.waitForSelector("[data-phase]", { timeout: 15000 });
  await new Promise((r) => setTimeout(r, 4500));
  await shot("journey-climb");
  // The climb stops at each milestone flag so the caption can be read.
  await page.waitForFunction(() => /(by the end of Q|até o fim do T)[1-4]/i.test(document.querySelector("[data-phase]")?.textContent || ""), { timeout: 15000 }); // Q1 (en) / T1 (pt)
  await new Promise((r) => setTimeout(r, 700));
  await shot("journey-flag");
  await page.waitForFunction(() => document.querySelector("[data-phase]")?.getAttribute("data-phase") === "done", { timeout: 60000 });
  await shot("journey-summit");
  await clickText(L ? "Ver os detalhes" : "See the details");
  await page.waitForSelector("h1");
  await shot("reveal-year");
  await clickText(L ? "Continuar" : "Continue");
  await shot("reveal-levels");
  await clickText(L ? "Continuar" : "Continue");
  await shot("reveal-first");
  await clickText(L ? "Feito" : "Done");
  await new Promise((r) => setTimeout(r, 1200));
  await shot("reveal-first-done");
  await clickText(L ? "Continuar" : "Continue"); // no auto-advance after the first task
  await new Promise((r) => setTimeout(r, 800));
  // Free sample ("Here's a first taste"): shown when the AI sample is ready.
  if (await page.evaluate(() => /first taste|amostra do que vem/i.test(document.body.innerText))) {
    await shot("reveal-taste");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await shot("reveal-taste-bottom");
    await clickText(L ? "Continuar" : "Continue");
    await new Promise((r) => setTimeout(r, 800));
  } else console.log("note: no sample step (sample not ready)");
  await shot("reveal-sign");
  await clickText(L ? "Alterar" : "Change"); // time zone is visible and editable
  await page.waitForSelector("select");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await shot("reveal-sign-tz");
  const btn = await page.evaluateHandle(() => [...document.querySelectorAll("button")].find((b) => /Hold|Segure/.test(b.textContent || ""))!);
  const box = await (btn as unknown as { boundingBox: () => Promise<{ x: number; y: number; width: number; height: number }> }).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await new Promise((r) => setTimeout(r, 1900));
  await page.mouse.up();
  await new Promise((r) => setTimeout(r, 1500));
  // My 2027 page (switches only: no invites or WhatsApp before the end).
  await shot("reveal-share");
  if (await page.$('a[href^="https://wa.me/"]')) throw new Error("a WhatsApp link shows before the last step");
  await clickText(L ? "Criar minha página" : "Create my page");
  await new Promise((r) => setTimeout(r, 1800));
  // Last: all set + "Say hi to your coach" (wa.me, hello typed in, no emoji) + Go to my plan. No upgrade offer in the reveal.
  await shot("reveal-hello");
  const hello = await page.$eval('a[href^="https://wa.me/"]', (a) => (a as HTMLAnchorElement).href);
  if (!/text=/.test(hello) || /%F0/i.test(hello)) throw new Error(`bad hello link: ${hello}`);
  if (await page.$('a[href*="/upgrade"]')) throw new Error("upgrade link still in the reveal");
  await clickText(L ? "Ir para meu plano" : "Go to my plan");
  await page.waitForFunction(() => location.pathname === "/year", { timeout: 15000 });
  await shot("year-today");
  for (const z of L ? ["Semana", "Ano"] : ["Week", "Year"]) { await clickText(z); await shot(`year-${z}`); }
  // Unlock Daily Coach: one benefit per screen, then the summary offer.
  await page.goto(`${BASE}/upgrade?from=reveal`, { waitUntil: "networkidle0" });
  for (let k = 1; k < 12; k++) {
    await shot(`offer-${k}`);
    const last = await page.evaluate((t) => [...document.querySelectorAll("button")].some((b) => b.textContent?.includes(t)), L ? "Ver tudo junto" : "See everything together");
    await clickText(last ? (L ? "Ver tudo junto" : "See everything together") : (L ? "Próximo benefício" : "Next benefit"));
    if (last) break;
  }
  await page.waitForSelector("input#email");
  await shot("offer-summary");
  await page.goto(`${BASE}/settings`, { waitUntil: "networkidle0" });
  await page.waitForSelector("select[name=timezone]");
  await shot("settings");
  console.log("E2E OK", edition, "errors:", errors.length ? errors : "none");
  await browser.close();
}
main().catch((e) => { console.error("E2E FAIL", e); process.exit(1); });
