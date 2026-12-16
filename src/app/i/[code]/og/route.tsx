import { ImageResponse } from "next/og";
import { ogFonts } from "@/server/og-fonts";
import { inviteCard, inviteCopy } from "@/server/invite-card";

/** Link-preview image for an invitation (WhatsApp, iMessage, Instagram, Facebook). 1200×630. */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const c = (await inviteCard((await params).code)) ?? { name: null, theme: null, locale: "en" as const, usable: false };
  const copy = inviteCopy(c, c.locale);
  const theme = c.theme && c.theme.length > 90 ? `${c.theme.slice(0, 87)}…` : c.theme;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#ffffff", padding: "64px 72px", fontFamily: "Open Sans" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: "#1877f2", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 800 }}>G</div>
          <div style={{ fontSize: 36, fontWeight: 800, color: "#1c1e21", letterSpacing: -1 }}>GoGetIt</div>
        </div>
        <div style={{ display: "flex", marginTop: 56, fontSize: 68, fontWeight: 800, color: "#1c1e21", lineHeight: 1.05, letterSpacing: -2 }}>{copy.title}</div>
        {theme ? (
          <div style={{ display: "flex", marginTop: 28, fontSize: 36, color: "#0b5bc4", lineHeight: 1.25, borderLeft: "6px solid #1877f2", paddingLeft: 24 }}>“{theme}”</div>
        ) : (
          <div style={{ display: "flex", marginTop: 28, fontSize: 34, color: "#4b4f56", lineHeight: 1.3 }}>{copy.description}</div>
        )}
        <div style={{ display: "flex", marginTop: "auto", alignSelf: "flex-start", background: "#e7f0fd", color: "#0b5bc4", fontSize: 30, fontWeight: 700, borderRadius: 999, padding: "14px 28px" }}>{copy.free}</div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await ogFonts(), headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
