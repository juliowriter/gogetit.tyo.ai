import { NextResponse } from "next/server";
import { getSession, logout } from "@/server/auth/session";

export async function POST() {
  const s = await getSession();
  if (s) await logout(s.id);
  return NextResponse.redirect(new URL("/", process.env.APP_URL), 303);
}
