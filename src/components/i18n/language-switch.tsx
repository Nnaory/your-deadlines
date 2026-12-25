"use client";

import { useTransition } from "react";
import { setLanguageAction } from "@/lib/i18n/actions";
import { LANGUAGES, type Language } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";

/** Language choice as a small radio group. Used in Settings and on the login pages. */
export function LanguageSwitch({ compact = false }: { compact?: boolean }) {
  const { t, language } = useT();
  const [pending, startTransition] = useTransition();

  function choose(next: Language) {
    if (next === language) return;
    startTransition(async () => {
      await setLanguageAction(next);
    });
  }

  return (
    <fieldset disabled={pending}>
      <legend className={compact ? "sr-only" : "mb-3 text-label"}>{t("lang.label")}</legend>
      <div className="inline-flex rounded-sm border border-line bg-surface-muted p-0.5">
        {LANGUAGES.map((option) => {
          const checked = language === option;
          return (
            <label
              key={option}
              className={`flex min-h-10 cursor-pointer items-center rounded-xs border px-3 text-label transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--focus-ring) ${
                checked ? "border-line-strong bg-surface font-medium text-ink" : "border-transparent text-ink-secondary hover:text-ink"
              }`}
            >
              <input
                type="radio"
                name="language"
                value={option}
                checked={checked}
                onChange={() => choose(option)}
                className="sr-only"
              />
              {t(option === "en" ? "lang.en" : "lang.id")}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}