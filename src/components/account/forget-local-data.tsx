"use client";

import { useEffect } from "react";
import { clearPomodoro } from "@/lib/pomodoro/store";

/**
 * Shown on the login page after an account was deleted. Removes what the app kept
 * in this browser for that account (the Pomodoro timer).
 */
export function ForgetLocalData() {
  useEffect(() => {
    clearPomodoro();
  }, []);
  return null;
}