"use client";

import { useEffect } from "react";

/**
 * Registers /sw.js (docs/V1_3_PLAN.md section 3). The worker only shows an offline page when a page load fails;
 * it never caches data (see the rule at the top of public/sw.js).
 * Production only: during `npm run dev` a worker would show the offline page when the dev server is stopped,
 * which is confusing on localhost.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Not critical: the app works the same without the worker.
    });
  }, []);
  return null;
}
