import { ImageResponse } from "next/og";
import { ogFonts } from "@/server/og-fonts";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "GoGetIt: your 2027 plan, and a coach to help you do it";

/** Default link preview for the site (shared pages, homepage). */
export default async function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#ffffff", padding: "64px 72px", fontFamily: "Open Sans" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: "#1877f2", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 800 }}>G</div>
          <div style={{ fontSize: 36, fontWeight: 800, color: "#1c1e21", letterSpacing: -1 }}>GoGetIt</div>
        </div>
        <div style={{ display: "flex", marginTop: 64, fontSize: 76, fontWeight: 800, color: "#1c1e21", lineHeight: 1.05, letterSpacing: -2 }}>What do you want to achieve in 2027?</div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 34, color: "#4b4f56", lineHeight: 1.3 }}>Your plan in 7 minutes. Then a coach helps you do it, one small step a day.</div>
        <div style={{ display: "flex", marginTop: "auto", alignSelf: "flex-start", background: "#e7f0fd", color: "#0b5bc4", fontSize: 30, fontWeight: 700, borderRadius: 999, padding: "14px 28px" }}>Free · 7 minutes · Invitation only</div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
