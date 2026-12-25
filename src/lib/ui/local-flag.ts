"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * A true/false choice kept in `localStorage` (for example "the card is minimized").
 * The value is null on the server and during the first client render, so nothing depends on it before the browser is ready.
 * `fallback` gives the value while nothing is saved yet (for example "minimized on phones").
 */
export function useLocalFlag(key: string, fallback: () => boolean = () => false): [boolean | null, (value: boolean) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      try {
        const saved = window.localStorage.getItem(key);
        return saved === null ? fallback() : saved === "1";
      } catch {
        return false;
      }
    },
    () => null,
  );
  const set = useCallback(
    (next: boolean) => {
      try {
        window.localStorage.setItem(key, next ? "1" : "0");
      } catch {
        // the choice is only remembered while the page stays open
      }
      listeners.forEach((listener) => listener());
    },
    [key],
  );
  return [value, set];
}