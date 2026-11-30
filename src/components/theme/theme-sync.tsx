"use client";

import { useLayoutEffect } from "react";
import { applyTheme, readThemePreference } from "@/lib/theme";

/**
 * Keeps data-theme correct after hydration:
 * - re-applies it after React's dev Strict Mode remount clears it
 * - follows OS changes while the preference is "system"
 */
export function ThemeSync() {
  useLayoutEffect(() => {
    applyTheme(readThemePreference());

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (readThemePreference() === "system") applyTheme("system");
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return null;
}
