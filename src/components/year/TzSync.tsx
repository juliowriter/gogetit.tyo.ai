"use client";

import { useEffect } from "react";
import { syncTimezoneAction } from "@/app/settings/actions";

/** Once per browser session: if the device's time zone differs from the account's, update it. */
export function TzSync({ current }: { current: string }) {
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz || tz === current || sessionStorage.getItem("g27_tz") === tz) return;
    sessionStorage.setItem("g27_tz", tz);
    void syncTimezoneAction(tz).catch(() => {});
  }, [current]);
  return null;
}
