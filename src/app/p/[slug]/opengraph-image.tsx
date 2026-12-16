import { ImageResponse } from "next/og";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { pages, users } from "@/server/db/schema";
import { ogFonts } from "@/server/og-fonts";
import { journeyFor } from "@/server/journey";
import { MOUNTAIN, RANGE, SNOW, SUMMIT, TRAIL_D, pointAt, stopsFor } from "@/domain/journey";

export const alt = "GoGetIt journey";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
const COLORS = ["#ffd166", "#7dd3fc", "#f9a8d4"];

/** Link preview for a shared page: "See Julio's Journey" + the mountain with their flags. Public goals only. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [row] = /^[A-Za-z0-9_-]{6,16}$/.test(slug)
    ? await db.select({ userId: users.id, locale: users.locale }).from(pages).innerJoin(users, eq(users.id, pages.userId)).where(eq(pages.slug, slug)).limit(1)
    : [];
  const j = row ? await journeyFor(row.userId, "public") : null;
  const pt = row?.locale === "pt";
  const name = j?.name || "";
  const title = name ? (pt ? `Veja a jornada de ${name}` : `See ${name}'s Journey`) : (pt ? "Minha jornada de 2027" : "My 2027 journey");
  const theme = j?.theme && j.theme.length > 80 ? `${j.theme.slice(0, 77)}…` : j?.theme;
  const stops = j ? stopsFor(j.goals) : [];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "linear-gradient(180deg, #0a1630 0%, #13244d 45%, #f59e8b 100%)", fontFamily: "Open Sans", color: "#fff" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 640, padding: "64px 0 64px 72px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: "#1877f2", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 800 }}>G</div>
            <div style={{ fontSize: 32, fontWeight: 800 }}>GoGetIt</div>
          </div>
          <div style={{ display: "flex", marginTop: 60, fontSize: 64, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>{title}</div>
          {theme && <div style={{ display: "flex", marginTop: 24, fontSize: 32, lineHeight: 1.3, color: "#ffe3a3" }}>“{theme}”</div>}
          <div style={{ display: "flex", marginTop: "auto", fontSize: 28, fontWeight: 700, color: "#ffd166" }}>{pt ? "Do primeiro passo até o topo" : "From the first step to the top"}</div>
        </div>
        <svg width="560" height="630" viewBox="-75 10 510 574">
          <polygon points={RANGE} fill="#4d6db5" fillOpacity="0.5" />
          <polygon points={MOUNTAIN} fill="#1b3068" />
          <polygon points={SNOW} fill="#e8f0ff" />
          <path d={TRAIL_D} fill="none" stroke="#ffd166" strokeWidth="4" strokeLinecap="round" />
          {stops.map((s, i) => {
            const p = pointAt(s.t);
            return (
              <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
                <line x1="0" y1="0" x2="0" y2="-20" stroke="#fff" strokeWidth="1.6" />
                <path d="M0 -20 L14 -15.5 L0 -11 Z" fill={COLORS[s.goalIndex] ?? COLORS[0]} />
              </g>
            );
          })}
          <circle cx={SUMMIT.x} cy={SUMMIT.y} r="9" fill="#ffd166" />
        </svg>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
