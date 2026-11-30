"use client";

import { useState, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useT } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n";
import {
  readThemePreference,
  saveThemePreference,
  THEME_OPTIONS,
  type ThemePreference,
} from "@/lib/theme";

const LABELS: Record<ThemePreference, { key: MessageKey; icon: typeof Sun }> = {
  light: { key: "theme.light", icon: Sun },
  dark: { key: "theme.dark", icon: Moon },
  system: { key: "theme.system", icon: Monitor },
};

const subscribe = () => () => {};

/** Light / Dark / System. docs/DESIGN.md §6.3 */
export function ThemeSelector() {
  const { t } = useT();
  // Stored preference is only known in the browser; render nothing selected on the server.
  const stored = useSyncExternalStore(subscribe, readThemePreference, () => null);
  const [choice, setChoice] = useState<ThemePreference | null>(null);
  const current = choice ?? stored;

  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium">{t("theme.legend")}</legend>
      <div className="inline-flex rounded-lg border border-line bg-surface p-1">
        {THEME_OPTIONS.map((option) => {
          const { key, icon: Icon } = LABELS[option];
          const checked = current === option;
          return (
            <label
              key={option}
              className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-3 text-sm transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--focus-ring) ${
                checked ? "bg-accent-soft font-semibold text-ink" : "text-ink-secondary hover:text-ink"
              }`}
            >
              <input
                type="radio"
                name="theme"
                value={option}
                checked={checked}
                onChange={() => {
                  setChoice(option);
                  saveThemePreference(option);
                }}
                className="sr-only"
              />
              <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t(key)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
