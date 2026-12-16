import { NextResponse, type NextRequest } from "next/server";

/**
 * Country (price) and language are separate: country comes from Cloudflare / the browser time zone,
 * language from the browser or the user's choice. The old Brazil entry /br just goes to /.
 */
export function proxy(req: NextRequest) {
  const url = new URL("/", req.url);
  req.nextUrl.searchParams.forEach((v, k) => url.searchParams.set(k, v));
  return NextResponse.redirect(url, 308);
}

export const config = {
  matcher: ["/br", "/br/:path*"],
};
