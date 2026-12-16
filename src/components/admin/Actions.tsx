"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { loginLinkAction, refreshTemplatesAction, refundAction, releaseNowAction, saveBatchAction } from "@/app/admin/actions";

const btn = "inline-flex h-9 items-center justify-center rounded-lg px-3 text-sm font-semibold disabled:opacity-50";

export function LoginLink({ userId, canSend }: { userId: number; canSend: boolean }) {
  const [pending, start] = useTransition();
  const [out, setOut] = useState<{ link?: string; msg?: string } | null>(null);
  const go = (send: boolean) => start(async () => {
    const r = await loginLinkAction(userId, send);
    if (!r.ok) return setOut({ msg: r.error });
    setOut({ link: r.link, msg: r.sent ? "Sent on WhatsApp." : ("note" in r && r.note) || "Link created (24h). Copy it and send it yourself." });
  });
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={() => go(false)} className={`${btn} bg-white ring-1 ring-ink/15`}>Create login link</button>
        <button type="button" disabled={pending || !canSend} onClick={() => go(true)} title={canSend ? "" : "Only inside their 24h WhatsApp window"} className={`${btn} bg-[#1fa855] text-white`}>Send it on WhatsApp</button>
      </div>
      {out?.msg && <p className="text-sm text-ink/70">{out.msg}</p>}
      {out?.link && <input readOnly value={out.link} onFocus={(e) => e.currentTarget.select()} className="w-full rounded-lg bg-paper px-2 py-1.5 font-mono text-xs ring-1 ring-ink/10" />}
    </div>
  );
}

export function BatchForm({ time, size }: { time: string; size: number }) {
  const router = useRouter();
  const [t, setT] = useState(time);
  const [s, setS] = useState(String(size));
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); start(async () => { await saveBatchAction({ time: t, size: Number(s) }); setMsg("Saved."); router.refresh(); }); }}>
      <label className="text-sm"><span className="block text-xs font-semibold text-ink/55">Daily release time</span><input type="time" value={t} onChange={(e) => setT(e.target.value)} className="mt-1 h-9 rounded-lg bg-white px-2 ring-1 ring-ink/15" /></label>
      <label className="text-sm"><span className="block text-xs font-semibold text-ink/55">People per day</span><input type="number" min={0} max={5000} value={s} onChange={(e) => setS(e.target.value)} className="mt-1 h-9 w-24 rounded-lg bg-white px-2 ring-1 ring-ink/15" /></label>
      <button disabled={pending} className={`${btn} bg-ink text-white`}>Save</button>
      {msg && <span className="text-sm text-leaf">{msg}</span>}
    </form>
  );
}

export function ReleaseNow({ queued }: { queued: number }) {
  const router = useRouter();
  const [n, setN] = useState(String(Math.min(10, queued) || 1));
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="text-sm"><span className="block text-xs font-semibold text-ink/55">Release now</span><input type="number" min={1} max={500} value={n} onChange={(e) => setN(e.target.value)} className="mt-1 h-9 w-24 rounded-lg bg-white px-2 ring-1 ring-ink/15" /></label>
      <button type="button" disabled={pending || !queued} className={`${btn} bg-brand-500 text-white`}
        onClick={() => { if (!confirm(`Send invitations to the next ${n} people on WhatsApp?`)) return; start(async () => { const r = await releaseNowAction(Number(n)); setMsg(`Released ${r.released}.`); router.refresh(); }); }}>
        Send invitations
      </button>
      {msg && <span className="text-sm text-leaf">{msg}</span>}
    </div>
  );
}

export function RefundButton({ orderId, label }: { orderId: string; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" disabled={pending} className={`${btn} h-7 bg-danger/10 text-danger`}
        onClick={() => { if (!confirm(`Refund ${label} in full and remove their Daily Coach?`)) return; start(async () => { const r = await refundAction(orderId); setMsg(r.ok ? "Refunded" : r.error ?? "Failed"); router.refresh(); }); }}>
        Refund
      </button>
      {msg && <span className="text-xs text-ink/60">{msg}</span>}
    </span>
  );
}

export function RefreshTemplates() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" disabled={pending} className={`${btn} bg-white ring-1 ring-ink/15`}
        onClick={() => start(async () => { const r = await refreshTemplatesAction(); setMsg(`Checked ${r.checked}, ${r.changed} changed.`); router.refresh(); })}>
        {pending ? "Checking…" : "Refresh from Twilio"}
      </button>
      {msg && <span className="text-xs text-ink/60">{msg}</span>}
    </span>
  );
}
