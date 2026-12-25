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

/** Light / Dark / System. docs/DESIGN.md section 6.15 */
export function ThemeSelector({ compact = false }: { compact?: boolean }) {
  const { t } = useT();
  // Stored preference is only known in the browser; render nothing selected on the server.
  const stored = useSyncExternalStore(subscribe, readThemePreference, () => null);
  const [choice, setChoice] = useState<ThemePreference | null>(null);
  const current = choice ?? stored;

  return (
    <fieldset>
      <legend className={compact ? "sr-only" : "mb-3 text-label"}>{t("theme.legend")}</legend>
      <div className="inline-flex rounded-sm border border-line bg-surface-muted p-0.5">
        {THEME_OPTIONS.map((option) => {
          const { key, icon: Icon } = LABELS[option];
          const checked = current === option;
          return (
            <label
              key={option}
              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xs border px-3 text-label transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--focus-ring) ${
                checked ? "border-line-strong bg-surface font-medium text-ink" : "border-transparent text-ink-secondary hover:text-ink"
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
