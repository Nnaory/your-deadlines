"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * A server action resolves before React has rendered the revalidated server
 * data, so closing a dialog right away shows the old list for a moment.
 *
 * Pass the server-provided value that a mutation should change (e.g. the
 * courses prop). `begin()` snapshots it before the action; the returned
 * `wait()` resolves once a new value has rendered, or after `timeoutMs`.
 *
 *   const wait = track.begin();
 *   const result = await action();
 *   if (result.ok) await wait();
 */
export function useServerUpdate(value: unknown, timeoutMs = 5000) {
  const latest = useRef(value);
  const waiters = useRef<Array<() => void>>([]);

  useEffect(() => {
    latest.current = value;
    const ready = waiters.current;
    waiters.current = [];
    ready.forEach((resolve) => resolve());
  }, [value]);

  const begin = useCallback(() => {
    const snapshot = latest.current;
    return () =>
      new Promise<void>((resolve) => {
        if (latest.current !== snapshot) return resolve();
        const timer = setTimeout(done, timeoutMs);
        function done() {
          clearTimeout(timer);
          waiters.current = waiters.current.filter((waiter) => waiter !== done);
          resolve();
        }
        waiters.current.push(done);
      });
  }, [timeoutMs]);

  return { begin };
}
