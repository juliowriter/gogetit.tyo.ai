/**
 * Generate icons with Recraft v3 SVG on Replicate (~$0.08 each). Skips existing files unless --force.
 *   npx tsx --env-file=.env scripts/icons/generate.ts [--force] [id ...]
 */
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { ICONS, ICON_STYLE } from "@/content/icons";

const TOKEN = process.env.REPLICATE_API_TOKEN!;
const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => !a.startsWith("--"));

/** One palette for every icon: dark → brand blue, mid tones → pale blue, light stays white. */
function recolor(svg: string) {
  return svg.replace(/fill="rgb\((\d+),\s*(\d+),\s*(\d+)\)"/g, (_, r, g, b) => {
    const lum = 0.2126 * +r + 0.7152 * +g + 0.0722 * +b;
    return `fill="${lum < 110 ? "#1877F2" : lum < 225 ? "#CFE0FB" : "#FFFFFF"}"`;
  });
}

/** Drop the full-canvas white background Recraft adds, so icons sit on any surface. */
function clean(svg: string) {
  return svg
    .replace(/<\?xml[^>]*>\s*/g, "")
    .replace(/<metadata>[\s\S]*?<\/metadata>/g, "")
    .replace(/\s(width|height)="1024"/g, "")
    .replace(/\sxmlns:c2pa="[^"]*"/g, "")
    .replace(/ preserveAspectRatio="none"/, "")
    .replace(/(\d+)\.\d+/g, "$1") // 2048-unit canvas: decimals are invisible
    .replace(/ transform="translate\(0,0\)"/g, "")
    .replace(/>\s+</g, "><")
    .replace(/<path[^>]*fill="(?:rgb\(25[0-5],\s*25[0-5],\s*25[0-5]\)|#fff(?:fff)?|white)"[^>]*d="M\s*0[ ,]0[^"]*"[^>]*\/>/i, "")
    .replace(/<rect[^>]*width="100%"[^>]*height="100%"[^>]*\/>/i, "")
    .trim();
}

async function gen(id: string, subject: string) {
  const res = await fetch("https://api.replicate.com/v1/models/recraft-ai/recraft-v3-svg/predictions", {
    method: "POST",
    headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json", prefer: "wait=60" },
    body: JSON.stringify({ input: { prompt: `Icon of ${subject}. ${ICON_STYLE}`, size: "1024x1024", style: process.env.ICON_STYLE_PRESET || "line_art" } }),
  });
  let p = (await res.json()) as { id: string; status: string; output?: string | string[]; error?: string; urls?: { get: string } };
  while (p.status === "starting" || p.status === "processing") {
    await new Promise((r) => setTimeout(r, 2000));
    p = await (await fetch(p.urls!.get, { headers: { authorization: `Bearer ${TOKEN}` } })).json();
  }
  if (p.status !== "succeeded") throw new Error(`${id}: ${p.status} ${p.error ?? ""}`);
  const url = Array.isArray(p.output) ? p.output[0] : p.output!;
  const svg = recolor(clean(await (await fetch(url)).text()));
  await writeFile(`public/icons/${id}.svg`, svg);
  console.log(`${id} ✓ ${(svg.length / 1024).toFixed(1)} KB`);
}

async function main() {
  if (args.includes("--recolor")) { // re-process files already on disk (no API calls)
    const { readFile } = await import("node:fs/promises");
    for (const id of only.length ? only : Object.keys(ICONS)) {
      if (!existsSync(`public/icons/${id}.svg`)) continue;
      await writeFile(`public/icons/${id}.svg`, recolor(clean(await readFile(`public/icons/${id}.svg`, "utf8"))));
    }
    return;
  }
  const ids = (only.length ? only : Object.keys(ICONS)).filter((id) => force || !existsSync(`public/icons/${id}.svg`));
  for (let i = 0; i < ids.length; i += 4) {
    await Promise.all(ids.slice(i, i + 4).map((id) => gen(id, ICONS[id]).catch((e) => console.error(String(e)))));
  }
}
main();
