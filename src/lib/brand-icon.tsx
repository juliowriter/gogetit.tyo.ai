import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

// The master logo (G with a summit flag) is drawn once from src/assets/brand/logo-source.html
// (scripts/dev/logo-master.ts) and scaled here for every icon size. Same image as the WhatsApp profile photo.
let master: string | null = null;
function logo() {
  master ??= `data:image/png;base64,${readFileSync(path.join(process.cwd(), "src/assets/brand/logo-1024.png")).toString("base64")}`;
  return master;
}

export function brandIcon(size: number) {
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo()} width={size} height={size} alt="" />,
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=604800, immutable" } },
  );
}
