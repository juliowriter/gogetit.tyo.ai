"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

type MicState = "idle" | "recording" | "uploading" | "short" | "busy" | "error";

/**
 * Text answer with optional voice. Tap-to-toggle recording (more reliable than press-and-hold
 * inside Instagram/WhatsApp in-app browsers). Audio is transcribed server-side and the original
 * clip is kept (returned key) for the My 2027 page.
 */
export function VoiceText({
  value, onChange, onVoice, placeholder, voice = true, rows = 4,
}: {
  value: string;
  onChange: (v: string) => void;
  /** A transcript arrived (the parent appends it to the latest answer, with the clip key). */
  onVoice: (text: string, key: string) => void;
  placeholder?: string;
  voice?: boolean;
  rows?: number;
}) {
  const t = useTranslations("intake");
  const [state, setState] = useState<MicState>("idle");
  const [supported, setSupported] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const started = useRef(0);
  // The recorder's onstop is created when recording starts; read the newest callback when the text arrives.
  const onVoiceRef = useRef(onVoice);
  useEffect(() => { onVoiceRef.current = onVoice; }, [onVoice]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection after hydration
    setSupported(typeof window !== "undefined" && "MediaRecorder" in window && !!navigator.mediaDevices?.getUserMedia);
  }, []);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((m) => MediaRecorder.isTypeSupported(m));
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      chunks.current = [];
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        void upload(new Blob(chunks.current, { type: r.mimeType || "audio/webm" }));
      };
      rec.current = r;
      // eslint-disable-next-line react-hooks/purity -- runs in an event handler, not render
      started.current = Date.now();
      r.start();
      setState("recording");
      navigator.vibrate?.(15);
    } catch {
      setState("error");
    }
  }

  function stop() {
    rec.current?.stop();
    rec.current = null;
  }

  async function upload(blob: Blob) {
    if (Date.now() - started.current < 700 || blob.size < 2000) { setState("short"); return; }
    setState("uploading");
    try {
      const fd = new FormData();
      fd.append("audio", blob, "answer");
      const res = await fetch("/api/upload/voice", { method: "POST", body: fd });
      if (res.status === 429) { setState("busy"); return; }
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { text: string; key: string };
      if (!data.text?.trim()) { setState("short"); return; }
      onVoiceRef.current(data.text.trim(), data.key);
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? t("type_here")}
        rows={rows}
        maxLength={1500}
        className="w-full resize-none rounded-2xl border-0 bg-white p-4 text-[17px] shadow-sm ring-1 ring-ink/10 placeholder:text-ink/35 focus:ring-2 focus:ring-brand-500 focus:outline-none"
      />
      {voice && supported && (
        <button
          type="button"
          onClick={state === "recording" ? stop : start}
          disabled={state === "uploading"}
          className={cn(
            "flex h-12 items-center justify-center gap-2 rounded-2xl text-[15px] font-semibold transition",
            state === "recording" ? "animate-pulse bg-brand-500 text-white" : "bg-ink/5 text-ink/80 active:bg-ink/10",
          )}
        >
          {state === "uploading" ? <Loader2 className="size-5 animate-spin" /> : <Mic className="size-5" />}
          {state === "recording" ? t("mic_recording") : state === "uploading" ? t("mic_transcribing") : t("mic_start")}
        </button>
      )}
      {state === "error" && <p role="alert" className="text-sm text-danger">{t("mic_error")}</p>}
      {state === "short" && <p role="alert" className="text-sm text-ink/60">{t("mic_short")}</p>}
      {state === "busy" && <p role="alert" className="text-sm text-ink/60">{t("mic_busy")}</p>}
    </div>
  );
}
