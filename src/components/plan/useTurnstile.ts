"use client";

import { useCallback, useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      execute: (id: string) => void;
      reset: (id: string) => void;
      remove: (id: string) => void;
    };
    __g27TsLoad?: Promise<void>;
  }
}

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!window.__g27TsLoad) {
    window.__g27TsLoad = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("turnstile"));
      document.head.appendChild(s);
    });
  }
  return window.__g27TsLoad;
}

/** Invisible Turnstile: call getToken() right before sending a code. Resolves "" if Cloudflare is unreachable. */
export function useTurnstile(siteKey: string) {
  const el = useRef<HTMLDivElement | null>(null);
  const widget = useRef<string | null>(null);
  const waiter = useRef<((t: string) => void) | null>(null);

  useEffect(() => {
    if (!siteKey) return; // Turnstile disabled: don't load Cloudflare's script at all
    let cancelled = false;
    loadScript().then(() => {
      if (cancelled || !el.current || !window.turnstile || widget.current) return;
      widget.current = window.turnstile.render(el.current, {
        sitekey: siteKey,
        execution: "execute",
        appearance: "interaction-only",
        callback: (t: string) => { waiter.current?.(t); waiter.current = null; },
        "error-callback": () => { waiter.current?.(""); waiter.current = null; },
      });
    }).catch(() => {});
    return () => {
      cancelled = true;
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, [siteKey]);

  const getToken = useCallback(() => new Promise<string>((resolve) => {
    if (!window.turnstile || !widget.current) return resolve("");
    const timer = setTimeout(() => { waiter.current = null; resolve(""); }, 12_000);
    waiter.current = (t) => { clearTimeout(timer); resolve(t); };
    window.turnstile.reset(widget.current);
    window.turnstile.execute(widget.current);
  }), []);

  return { el, getToken };
}
