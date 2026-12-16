import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** Fonts for link-preview images (Open Sans, OFL). The built-in OG font has a single weight. */
let cache: Promise<{ name: string; data: Buffer; weight: 400 | 800; style: "normal" }[]> | null = null;
export function ogFonts() {
  cache ??= Promise.all([
    readFile(join(process.cwd(), "src/assets/fonts/OpenSans-Regular.ttf")).then((data) => ({ name: "Open Sans", data, weight: 400 as const, style: "normal" as const })),
    readFile(join(process.cwd(), "src/assets/fonts/OpenSans-ExtraBold.ttf")).then((data) => ({ name: "Open Sans", data, weight: 800 as const, style: "normal" as const })),
  ]);
  return cache;
}
