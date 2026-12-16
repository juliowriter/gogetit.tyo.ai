"use server";

import { getSession } from "@/server/auth/session";
import { track } from "@/server/events";
import { cleanProps, isClientEvent } from "@/domain/funnel";

/** Browser-side funnel events (allowlisted names, flat props). Works signed out too (public page). */
export async function trackClient(name: string, props?: Record<string, unknown>) {
  if (!isClientEvent(name)) return;
  const s = await getSession().catch(() => null);
  track(name, { userId: s?.user.id, edition: s?.user.edition, props: cleanProps(props) });
}
