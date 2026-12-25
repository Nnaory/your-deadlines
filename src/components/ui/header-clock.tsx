"use client";

import { useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n/client";
import { localNow, subscribeMinute } from "@/lib/schedule/local";

/**
 * The real date and time of the user's device, small, for the right side of a page header.
 * The server render shows nothing (it must not read the clock), then the browser fills it in.
 */
export function HeaderClock() {
  const { fmt } = useT();
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);
  if (!nowText) return <p aria-hidden="true" className="h-5" />;

  return (
    <p className="text-small text-ink-secondary" suppressHydrationWarning>
      <span>{fmt.short(nowText.slice(0, 10))}</span>
      <span aria-hidden="true"> · </span>
      <span className="font-mono text-ink">{nowText.slice(11, 16)}</span>
    </p>
  );
}