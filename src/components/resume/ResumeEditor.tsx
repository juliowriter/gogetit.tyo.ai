"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Download, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { polishAction, saveResumeAction } from "@/app/resume/actions";
import { resumeProgress, type Resume } from "@/domain/resume";

type Exp = Resume["experience"][number];
type Edu = Resume["education"][number];
const newExp = (): Exp => ({ title: "", company: "", start: "", end: "", raw: "", bullets: [] });
const newEdu = (): Edu => ({ school: "", degree: "", year: "" });

const input = "mt-1.5 h-12 w-full rounded-xl bg-white px-3.5 text-[16px] ring-1 ring-ink/10 focus:ring-2 focus:ring-brand-500 focus:outline-none";
const area = "mt-1.5 w-full resize-none rounded-xl bg-white p-3.5 text-[16px] leading-snug ring-1 ring-ink/10 focus:ring-2 focus:ring-brand-500 focus:outline-none";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="mt-4 block text-[14px] font-semibold text-ink/75">{label}{children}</label>;
}

export function ResumeEditor({ initial, paid }: { initial: Resume; paid: boolean }) {
  const t = useTranslations("resume");
  const [r, setR] = useState<Resume>(initial);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [, start] = useTransition();
  const [dl, setDl] = useState(false);
  const first = useRef(true);
  const [skillsText, setSkillsText] = useState(initial.skills.join(", "));

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setSaved("saving");
    const h = setTimeout(() => start(async () => { await saveResumeAction(r); setSaved("saved"); }), 800);
    return () => clearTimeout(h);
  }, [r]);

  const set = <K extends keyof Resume>(k: K, v: Resume[K]) => setR((x) => ({ ...x, [k]: v }));
  const setExp = (i: number, patch: Partial<Exp>) => setR((x) => ({ ...x, experience: x.experience.map((e, j) => (j === i ? { ...e, ...patch } : e)) }));
  const setEdu = (i: number, patch: Partial<Edu>) => setR((x) => ({ ...x, education: x.education.map((e, j) => (j === i ? { ...e, ...patch } : e)) }));

  const polish = (i: number) => {
    const e = r.experience[i];
    setErr(null); setBusy(i);
    start(async () => {
      const res = await polishAction({ title: e.title, company: e.company, raw: e.raw, current: !e.end || /present|atual/i.test(e.end), resume: r });
      setBusy(null);
      if (res.ok) setExp(i, { bullets: res.bullets });
      else setErr(t(`err_${res.error}`));
    });
  };
  const pct = resumeProgress(r);

  return (
    <>
      <div className="sticky top-0 z-10 -mx-5 mt-4 bg-paper/90 px-5 py-2 backdrop-blur">
        <div className="flex items-center justify-between text-xs font-semibold text-ink/55">
          <span>{t("progress", { pct })}</span>
          <span>{saved === "saving" ? t("saving") : saved === "saved" ? t("saved") : ""}</span>
        </div>
        <div className="mt-1.5 h-1.5 rounded-full bg-ink/10"><div className="h-1.5 rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} /></div>
      </div>

      <section className="mt-4">
        <h2 className="text-lg font-bold">{t("sec_you")}</h2>
        <Field label={t("name")}><input className={input} value={r.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></Field>
        <Field label={t("headline")}><input className={input} value={r.headline} onChange={(e) => set("headline", e.target.value)} placeholder={t("headline_ph")} /></Field>
        <Field label={t("city")}><input className={input} value={r.city} onChange={(e) => set("city", e.target.value)} placeholder={t("city_ph")} autoComplete="address-level2" /></Field>
        <Field label={t("phone")}><input className={input} value={r.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" autoComplete="tel" /></Field>
        <Field label={t("email")}><input className={input} value={r.email} onChange={(e) => set("email", e.target.value)} inputMode="email" autoComplete="email" /></Field>
        <Field label={t("summary")}><textarea className={area} rows={5} value={r.summary} onChange={(e) => set("summary", e.target.value)} placeholder={t("summary_ph")} /></Field>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold">{t("sec_exp")}</h2>
        <p className="mt-1 text-[14px] text-ink/55">{t("exp_help")}</p>
        {r.experience.map((e, i) => (
          <div key={i} className="mt-4 rounded-2xl bg-mist p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-ink/60">{t("job_n", { n: i + 1 })}</p>
              <button type="button" onClick={() => setR((x) => ({ ...x, experience: x.experience.filter((_, j) => j !== i) }))} aria-label={t("remove")} className="grid size-9 place-items-center rounded-full text-ink/45 active:bg-ink/5"><Trash2 className="size-4" /></button>
            </div>
            <Field label={t("job_title")}><input className={input} value={e.title} onChange={(v) => setExp(i, { title: v.target.value })} /></Field>
            <Field label={t("company")}><input className={input} value={e.company} onChange={(v) => setExp(i, { company: v.target.value })} placeholder={t("company_ph")} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("start")}><input className={input} value={e.start} onChange={(v) => setExp(i, { start: v.target.value })} placeholder="2019" /></Field>
              <Field label={t("end")}><input className={input} value={e.end} onChange={(v) => setExp(i, { end: v.target.value })} placeholder={t("present")} /></Field>
            </div>
            <Field label={t("raw")}><textarea className={area} rows={3} value={e.raw} onChange={(v) => setExp(i, { raw: v.target.value })} placeholder={t("raw_ph")} /></Field>
            <button type="button" onClick={() => polish(i)} disabled={busy !== null || e.raw.trim().length < 8}
              className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 font-semibold text-white disabled:opacity-40">
              {busy === i ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} {t(e.bullets.length ? "polish_again" : "polish")}
            </button>
            {e.bullets.length > 0 && (
              <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-ink/10">
                {e.bullets.map((b, k) => (
                  <textarea key={k} className="w-full resize-none border-0 bg-transparent p-1 text-[15px] leading-snug focus:outline-none" rows={2} value={`• ${b}`}
                    onChange={(v) => setExp(i, { bullets: e.bullets.map((x, j) => (j === k ? v.target.value.replace(/^•\s?/, "") : x)).filter((x, j) => j !== k || x.trim()) })} />
                ))}
              </div>
            )}
          </div>
        ))}
        {r.experience.length < 8 && (
          <button type="button" onClick={() => set("experience", [...r.experience, newExp()])} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl font-semibold text-brand-600 ring-1 ring-brand-100"><Plus className="size-4" />{t("add_job")}</button>
        )}
        {err && <p className="mt-3 text-sm text-danger">{err}</p>}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold">{t("sec_edu")}</h2>
        {r.education.map((e, i) => (
          <div key={i} className="mt-3 rounded-2xl bg-mist p-4">
            <Field label={t("degree")}><input className={input} value={e.degree} onChange={(v) => setEdu(i, { degree: v.target.value })} placeholder={t("degree_ph")} /></Field>
            <Field label={t("school")}><input className={input} value={e.school} onChange={(v) => setEdu(i, { school: v.target.value })} /></Field>
            <div className="flex items-end gap-3">
              <div className="flex-1"><Field label={t("year")}><input className={input} value={e.year} onChange={(v) => setEdu(i, { year: v.target.value })} /></Field></div>
              <button type="button" onClick={() => setR((x) => ({ ...x, education: x.education.filter((_, j) => j !== i) }))} aria-label={t("remove")} className="mb-1 grid size-10 place-items-center rounded-full text-ink/45"><Trash2 className="size-4" /></button>
            </div>
          </div>
        ))}
        {r.education.length < 5 && (
          <button type="button" onClick={() => set("education", [...r.education, newEdu()])} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl font-semibold text-brand-600 ring-1 ring-brand-100"><Plus className="size-4" />{t("add_edu")}</button>
        )}
        <Field label={t("skills")}><input className={input} value={skillsText} onChange={(e) => { setSkillsText(e.target.value); set("skills", e.target.value.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 20)); }} placeholder={t("skills_ph")} /></Field>
        <Field label={t("languages")}><input className={input} value={r.languages} onChange={(e) => set("languages", e.target.value)} placeholder={t("languages_ph")} /></Field>
      </section>

      {!paid && (
        <a href="/upgrade?from=resume" className="mt-8 block rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100">
          <p className="font-semibold">{t("tailor_title")}</p>
          <p className="mt-1 text-[14px] leading-snug text-ink/65">{t("tailor_body")}</p>
        </a>
      )}

      <div className="fixed inset-x-0 bottom-0 bg-paper/95 px-5 pt-3 pb-[max(env(safe-area-inset-bottom),14px)] backdrop-blur">
        <a href="/resume/pdf" onClick={async (e) => { e.preventDefault(); setDl(true); await saveResumeAction(r).catch(() => {}); setDl(false); window.location.href = new URL("/resume/pdf", window.location.href).href; }} aria-busy={dl} className="mx-auto flex h-14 max-w-md items-center justify-center gap-2 rounded-2xl bg-brand-500 text-lg font-semibold text-white shadow-lg shadow-brand-500/25">
          {dl ? <Loader2 className="size-5 animate-spin" /> : <Download className="size-5" />} {t("download")}
        </a>
      </div>
    </>
  );
}
