"use client";

import type { LucideIcon } from "lucide-react";

type Option<T extends string> = { value: T; label: string; icon?: LucideIcon };

type SegmentedProps<T extends string> = {
  /** Name of the group for screen readers. */
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Show only the icons; the labels stay for screen readers. */
  iconOnly?: boolean;
};

/**
 * A row of buttons where one is chosen (List / Cards, Month / Week, ...). docs/DESIGN_NEW.md section 7.3.
 * The container is muted; the chosen option is a raised surface with a border and medium weight, so it is not shown by color alone.
 * Buttons are 44 px high (touch target).
 */
export function Segmented<T extends string>({ label, options, value, onChange, iconOnly = false }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-sm border border-line bg-surface-muted p-0.5">
      {options.map(({ value: optionValue, label: optionLabel, icon: Icon }) => {
        const active = optionValue === value;
        return (
          <button
            key={optionValue}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(optionValue)}
            title={iconOnly ? optionLabel : undefined}
            className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xs border px-3 text-label transition-colors ${
              active ? "border-line-strong bg-surface font-medium text-ink" : "border-transparent text-ink-secondary hover:text-ink"
            } ${iconOnly ? "min-w-10 px-2" : ""}`}
          >
            {Icon && <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />}
            <span className={iconOnly ? "sr-only" : ""}>{optionLabel}</span>
          </button>
        );
      })}
    </div>
  );
}