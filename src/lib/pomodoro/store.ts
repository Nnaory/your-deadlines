"use client";

import { useCallback, useSyncExternalStore } from "react";
import { localToday } from "@/lib/schedule/local";
import {
  initialState,
  sanitizeSettings,
  sanitizeState,
  type PomodoroSettings,
  type PomodoroState,
} from "./timer";

/**
 * The timer's saved data. One copy in `localStorage`, shared by every place that shows the timer
 * (dashboard card, profile section) and by every open tab. No database.
 */
export type PomodoroData = { settings: PomodoroSettings; state: PomodoroState };

const KEY = "yd-pomodoro";
const listeners = new Set<() => void>();

let memoryRaw: string | null = null; // used when localStorage is not available
let cachedRaw: string | null | undefined;
let cachedValue: PomodoroData | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY) ?? memoryRaw;
  } catch {
    return memoryRaw;
  }
}

function parse(raw: string | null): PomodoroData {
  const today = localToday();
  let json: unknown = null;
  if (raw) {
    try {
      json = JSON.parse(raw);
    } catch {
      json = null;
    }
  }
  const obj = (json && typeof json === "object" ? json : {}) as Record<string, unknown>;
  const settings = sanitizeSettings(obj.settings);
  return { settings, state: raw ? sanitizeState(obj.state, settings, today) : initialState(settings, today) };
}

/** Same object while the stored text did not change, as `useSyncExternalStore` requires. */
function snapshot(): PomodoroData {
  const raw = readRaw();
  if (cachedValue && raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  cachedValue = parse(raw);
  return cachedValue;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Reads the latest saved data, applies `change`, and saves the result.
 * Reading again right before writing keeps two tabs from overwriting each other.
 * Returns the data before and after, so the caller can tell what happened.
 */
export function updatePomodoro(change: (data: PomodoroData, now: number, today: string) => PomodoroData) {
  const previous = snapshot();
  const next = change(previous, Date.now(), localToday());
  if (next !== previous) {
    const raw = JSON.stringify(next);
    memoryRaw = raw;
    try {
      window.localStorage.setItem(KEY, raw);
    } catch {
      // storage full or blocked: the timer still works until the page is closed
    }
    cachedRaw = raw;
    cachedValue = parse(raw);
    listeners.forEach((listener) => listener());
  }
  return { previous, next: snapshot() };
}

/** Removes the saved timer (used when an account is deleted). */
export function clearPomodoro() {
  memoryRaw = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // nothing to clear
  }
  cachedValue = null;
  listeners.forEach((listener) => listener());
}

/** The saved data, or null on the server and during the first client render. */
export function usePomodoroData(): PomodoroData | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}

/**
 * Whole seconds left until `endsAt`, rounded up, or 0 when not running.
 * It updates exactly when the displayed second changes, so a timer that starts at 25:00
 * shows 25:00 (not 25:01) and then 24:59 one second later.
 */
export function useSecondsLeft(endsAt: number | null): number {
  const subscribeBoundary = useCallback(
    (onChange: () => void) => {
      if (endsAt === null) return () => {};
      let timer: ReturnType<typeof setTimeout>;
      const schedule = () => {
        const left = endsAt - Date.now();
        // wake up just after the next whole second of time left
        const wait = left > 0 ? (left % 1000 || 1000) + 5 : 1000;
        timer = setTimeout(() => {
          onChange();
          schedule();
        }, wait);
      };
      schedule();
      return () => clearTimeout(timer);
    },
    [endsAt],
  );
  return useSyncExternalStore(
    subscribeBoundary,
    () => (endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))),
    () => 0,
  );
}