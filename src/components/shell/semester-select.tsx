"use client";

import { useId, useTransition } from "react";
import { ChevronsUpDown } from "lucide-react";
import { switchSemester } from "@/app/(workspace)/actions";
import { useT } from "@/lib/i18n/client";
import type { Semester } from "@/lib/data/semesters";

type SemesterSelectProps = {
  semesters: Semester[];
  activeId: string;
  compact?: boolean;
};

export function SemesterSelect({ semesters, activeId, compact = false }: SemesterSelectProps) {
  const { t } = useT();
  const id = useId();
  const [pending, startTransition] = useTransition();

  return (
    <div className={compact ? "" : "flex flex-col gap-1.5"}>
      <label
        htmlFor={id}
        className={
          compact
            ? "sr-only"
            : "text-xs font-semibold tracking-wider text-ink-muted uppercase"
        }
      >
        {t("semester.active")}
      </label>
      <div className="relative">
        <select
          id={id}
          value={activeId}
          disabled={pending}
          onChange={(event) => {
            const next = event.target.value;
            startTransition(() => switchSemester(next));
          }}
          className={`w-full cursor-pointer appearance-none rounded-lg border border-line-input bg-surface-raised pr-9 font-medium text-ink transition-colors duration-150 hover:border-ink-secondary disabled:cursor-wait disabled:opacity-70 ${
            compact ? "min-h-11 pl-3 text-sm" : "min-h-11 pl-3 font-display text-lg"
          }`}
        >
          {semesters.map((semester) => (
            <option key={semester.id} value={semester.id}>
              {t("semester.name", { number: semester.number })}
            </option>
          ))}
        </select>
        <ChevronsUpDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted"
        />
      </div>
      <p aria-live="polite" className={pending ? "text-xs text-ink-muted" : "sr-only"}>
        {pending ? t("semester.switching") : ""}
      </p>
    </div>
  );
}
