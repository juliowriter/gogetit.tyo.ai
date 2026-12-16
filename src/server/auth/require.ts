import { redirect } from "next/navigation";
import { getSession, type Session } from "./session";

export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/login");
  return s;
}

/** For server actions: throw instead of redirect. */
export async function sessionOrThrow(): Promise<Session> {
  const s = await getSession();
  if (!s) throw new Error("unauthorized");
  return s;
}
