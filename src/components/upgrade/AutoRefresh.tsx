"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Re-runs the server component every `everyMs` (bounded), e.g. while a PIX payment confirms. */
export function AutoRefresh({ everyMs, maxTimes }: { everyMs: number; maxTimes: number }) {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const i = setInterval(() => { if (++n > maxTimes) clearInterval(i); else router.refresh(); }, everyMs);
    return () => clearInterval(i);
  }, [router, everyMs, maxTimes]);
  return null;
}
