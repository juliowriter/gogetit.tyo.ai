import { NextResponse } from "next/server";
import { getSession } from "@/server/auth/session";
import { loadResume } from "@/server/resume";
import { renderResumePdf } from "@/server/resume-pdf";
import { track } from "@/server/events";

export const dynamic = "force-dynamic";

/** Free resume as a PDF, built in pure JS (pdfkit): no browser on the server, works in in-app browsers. */
export async function GET() {
  const s = await getSession().catch(() => null);
  if (!s) return NextResponse.redirect(new URL("/login?next=/resume", process.env.APP_URL!));
  const r = await loadResume(s.user);
  const file = `${(r.name || "resume").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "resume"}.pdf`;
  const pdf = await renderResumePdf(r, s.user.locale, s.user.edition);
  track("resume_pdf", { userId: s.user.id, edition: s.user.edition });
  return new NextResponse(new Uint8Array(pdf), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${file}"`, "cache-control": "private, no-store" } });
}
