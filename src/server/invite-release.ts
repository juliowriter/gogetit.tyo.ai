import { eq } from "drizzle-orm";
import { db } from "./db";
import { inviteRequests, invites } from "./db/schema";
import { createSystemCode, queuedRequests } from "./invites";
import { sendTemplate } from "./messaging";
import { track } from "./events";

/** Release up to `size` queued invite requests (oldest first): personal code + "Your invitation is here" on WhatsApp. */
export async function releaseInvites(size: number): Promise<number> {
  const rows = await queuedRequests(size);
  let n = 0;
  for (const r of rows) {
    const code = await createSystemCode();
    const claimed = await db.update(inviteRequests).set({ status: "released", code, releasedAt: new Date() })
      .where(eq(inviteRequests.id, r.id));
    if (!claimed[0].affectedRows) continue;
    const now = new Date();
    await db.insert(invites).values({ code, codeType: "system", inviteePhone: r.phone, status: "sent", sentAt: now });
    const link = `${process.env.APP_URL}/i/${code}`;
    const pt = r.locale === "pt";
    const name = r.name || (pt ? "olá" : "there");
    await sendTemplate({
      to: r.phone, locale: r.locale, edition: r.edition, template: "invite_ready", vars: { 1: name, 2: link },
      fallbackText: pt ? `Oi ${name}, seu convite do GoGetIt chegou: ${link}` : `Hi ${name}, your GoGetIt invitation is here: ${link}`,
    });
    track("invite_released", { edition: r.edition, props: { inviteCode: code, inviteType: "system" } });
    n++;
  }
  return n;
}
