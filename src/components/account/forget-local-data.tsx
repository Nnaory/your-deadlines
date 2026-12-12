"use client";

import { useEffect } from "react";
import { clearPomodoro } from "@/lib/pomodoro/store";

/** Browser keys that belong to the account's data (the character's state and the card choice). */
const DATA_KEYS = ["yd-card-greeted", "yd-card-min"];

/**
 * Shown on the login page after an account was deleted or reset. Removes what the app kept
 * in this browser for that account: the Pomodoro timer, the character's first greeting of the day,
 * and the minimized card. Preferences of the person (theme, course view) stay.
 */
export function ForgetLocalData() {
  useEffect(() => {
    clearPomodoro();
    for (const key of DATA_KEYS) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // nothing to clear
      }
    }
    try {
      window.sessionStorage.removeItem("yd-chat");
    } catch {
      // nothing to clear
    }
  }, []);
  return null;
}