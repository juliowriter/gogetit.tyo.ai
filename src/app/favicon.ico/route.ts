import { NextResponse } from "next/server";

/** Browsers and in-app webviews still probe /favicon.ico; point them at the generated icon. */
export function GET() {
  return NextResponse.redirect(new URL("/icon-192", process.env.APP_URL), { status: 308, headers: { "Cache-Control": "public, max-age=604800" } });
}
