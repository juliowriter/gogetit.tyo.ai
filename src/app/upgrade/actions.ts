"use server";

import { invitePartnerFor } from "@/server/invites";
import { z } from "zod";
import { cookies } from "next/headers";
import { sessionOrThrow } from "@/server/auth/require";
import { startCheckout, hasCoach } from "@/server/payments/orders";
import { currentIntake } from "@/server/intake";
import { toMoment } from "@/domain/funnel";

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(255), partnerCode: z.string().max(32).optional(), from: z.string().max(16).optional() });

export async function startCheckoutAction(input: z.infer<typeof schema>): Promise<{ ok: true; url: string } | { ok: false; error: "email" | "bad_code" | "unavailable" | "already" }> {
  const s = await sessionOrThrow();
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, error: "email" };
  if (await hasCoach(s.user.id)) return { ok: false, error: "already" };
  // Partner code typed by the buyer wins; otherwise the one they arrived with (?p=CODE on the landing).
  const arrived = (await currentIntake())?.partnerCode ?? (await invitePartnerFor(s.user.id)) ?? (await cookies()).get("g27_partner")?.value;
  try {
    const r = await startCheckout(s.user, { email: p.data.email, partnerCode: p.data.partnerCode || arrived, moment: toMoment(p.data.from) });
    return r.ok ? { ok: true, url: r.url } : { ok: false, error: r.error };
  } catch (e) {
    console.error("[checkout]", s.user.id, e);
    return { ok: false, error: "unavailable" };
  }
}
