"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Check, Loader2 } from "lucide-react";
import { completeTaskAction } from "@/app/reveal/actions";
import type { TaskView } from "@/server/plan/view";
import { cn } from "@/lib/utils";
import { WinOverlay } from "@/components/win/WinOverlay";
import type { WinId } from "@/domain/wins";

export function TodayCard({ task, ifThen }: { task: TaskView | null; ifThen?: string | null }) {
  const t = useTranslations("year");
  const router = useRouter();
  const locale = useLocale() === "pt" ? "pt" : "en";
  const [status, setStatus] = useState(task?.status ?? "pending");
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const [win, setWin] = useState<WinId | null>(null);
  const [pending, start] = useTransition();
  if (!task) return <p className="rounded-3xl bg-white p-5 text-ink/60 ring-1 ring-ink/10">{t("nothing_today")}</p>;
  const save = (st: "done" | "partial" | "skipped", n?: string) => {
    setStatus(st);
    setAsking(false);
    start(async () => { const r = await completeTaskAction(task.id, st, n); if (r.win) setWin(r.win); else router.refresh(); });
  };
  const finished = status !== "pending";
  return (
    <>
    {win && <WinOverlay win={win} locale={locale} onClose={() => { setWin(null); router.refresh(); }} />}
    <div className={cn("rounded-3xl p-5 shadow-sm ring-1 transition-colors", status === "done" ? "bg-leaf/10 ring-leaf/40" : "bg-white ring-ink/10")}>
      <p className="text-xs font-bold tracking-wider text-ink/45 uppercase">{t("today_title")} · {task.minutes} min</p>
      <p className="mt-2 text-xl leading-snug font-semibold">{task.title}</p>
      <p className="mt-2 text-sm text-ink/55">{t("min_version", { text: task.minimum })}</p>
      {ifThen && <p className="mt-1 text-sm text-ink/55">{t("if_then", { text: ifThen })}</p>}
      {task.tool === "resume" && <a href="/resume" className="mt-4 flex h-12 items-center justify-center rounded-xl bg-brand-50 font-semibold text-brand-700">{t("open_resume")}</a>}
      {!finished && !asking && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button type="button" disabled={pending} onClick={() => save("done")} className="flex h-12 items-center justify-center gap-1 rounded-xl bg-leaf font-semibold text-white"><Check className="size-4" strokeWidth={3} />{t("done")}</button>
          <button type="button" disabled={pending} onClick={() => save("partial")} className="h-12 rounded-xl bg-sun/80 font-semibold">{t("partly")}</button>
          <button type="button" disabled={pending} onClick={() => setAsking(true)} className="h-12 rounded-xl bg-ink/5 font-semibold">{t("not_today")}</button>
        </div>
      )}
      {asking && (
        <div className="mt-4">
          <p className="mb-2 text-[15px] font-medium">{t("why_not")}</p>
          <textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="w-full resize-none rounded-xl bg-paper p-3 ring-1 ring-ink/10 focus:ring-2 focus:ring-brand-500 focus:outline-none" />
          <button type="button" onClick={() => save("skipped", note)} className="mt-2 h-12 w-full rounded-xl bg-ink font-semibold text-white">{t("save")}</button>
        </div>
      )}
      {finished && <p className="mt-4 flex items-center gap-2 font-semibold">{pending && <Loader2 className="size-4 animate-spin" />}{t(`status_${status}` as "status_done")}</p>}
    </div>
    </>
  );
}
