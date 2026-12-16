import PDFDocument from "pdfkit";
import { join } from "node:path";
import type { Resume } from "@/domain/resume";
import type { Edition, Locale } from "@/domain/types";

const L = {
  en: { summary: "Professional summary", experience: "Experience", education: "Education", skills: "Skills", languages: "Languages" },
  pt: { summary: "Resumo profissional", experience: "Experiência profissional", education: "Formação", skills: "Habilidades", languages: "Idiomas" },
};
const FONT = (f: string) => join(process.cwd(), "src/assets/fonts", f);
const INK = "#1c1e21", BLUE = "#0b5bc4", MUTED = "#555555", RULE = "#d0e2fc";

/** Free resume as a real PDF, in pure JS (no browser). One column, real text: ATS friendly. Letter (US) / A4 (BR). */
export function renderResumePdf(r: Resume, locale: Locale, edition: Edition): Promise<Buffer> {
  const t = L[locale === "pt" ? "pt" : "en"];
  const doc = new PDFDocument({
    size: edition === "us" ? "LETTER" : "A4",
    margins: { top: 43, bottom: 43, left: 47, right: 47 },
    info: { Title: r.name || "Resume", Author: r.name || "", Creator: "GoGetIt" },
    lang: locale === "pt" ? "pt-BR" : "en-US",
  });
  doc.registerFont("R", FONT("OpenSans-Regular.ttf"));
  doc.registerFont("B", FONT("OpenSans-Bold.ttf"));
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((res, rej) => { doc.on("end", () => res(Buffer.concat(chunks))); doc.on("error", rej); });

  const left = doc.page.margins.left;
  const width = doc.page.width - left - doc.page.margins.right;

  const heading = (title: string) => {
    doc.moveDown(0.7).font("B").fontSize(10).fillColor(BLUE).text(title.toUpperCase(), left, doc.y, { characterSpacing: 0.8 });
    const y = doc.y + 1;
    doc.moveTo(left, y).lineTo(left + width, y).lineWidth(0.8).strokeColor(RULE).stroke();
    doc.y = y + 5;
  };
  /** "Title · Company" on the left, dates on the right, same line. */
  const row = (strong: string, rest: string, dates: string) => {
    const y = doc.y;
    const dw = dates ? doc.font("R").fontSize(9).widthOfString(dates) + 6 : 0;
    if (dates) doc.font("R").fontSize(9).fillColor("#666666").text(dates, left + width - dw + 6, y + 1, { width: dw, lineBreak: false });
    doc.font("B").fontSize(10.5).fillColor(INK).text(strong, left, y, { width: width - dw, continued: !!rest });
    if (rest) doc.font("R").text(` · ${rest}`);
  };

  doc.font("B").fontSize(21).fillColor(INK).text(r.name || " ", left, doc.y);
  if (r.headline) doc.font("B").fontSize(12).fillColor(BLUE).text(r.headline);
  const contact = [r.city, r.phone, r.email].filter(Boolean).join("  ·  ");
  if (contact) doc.moveDown(0.15).font("R").fontSize(9.5).fillColor(MUTED).text(contact);

  if (r.summary.trim()) { heading(t.summary); doc.font("R").fontSize(10.5).fillColor(INK).text(r.summary, { lineGap: 1.5 }); }

  const jobs = r.experience.filter((e) => e.title || e.company);
  if (jobs.length) {
    heading(t.experience);
    jobs.forEach((e, i) => {
      if (i) doc.moveDown(0.45);
      row(e.title || e.company, e.title ? e.company : "", [e.start, e.end].filter(Boolean).join(" – "));
      for (const b of e.bullets) {
        doc.moveDown(0.12);
        const y = doc.y;
        doc.circle(left + 5, y + 7.6, 1.6).fillColor(INK).fill();
        doc.font("R").fontSize(10.5).fillColor(INK).text(b, left + 14, y, { width: width - 14, lineGap: 1 });
      }
    });
  }

  const edu = r.education.filter((e) => e.school || e.degree);
  if (edu.length) {
    heading(t.education);
    edu.forEach((e, i) => { if (i) doc.moveDown(0.25); row(e.degree || e.school, e.degree ? e.school : "", e.year); });
  }

  if (r.skills.length) { heading(t.skills); doc.font("R").fontSize(10.5).fillColor(INK).text(r.skills.join("  ·  "), left, doc.y, { width }); }
  if (r.languages.trim()) { heading(t.languages); doc.font("R").fontSize(10.5).fillColor(INK).text(r.languages, left, doc.y, { width }); }

  doc.end();
  return done;
}
