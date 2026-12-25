"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronsUpDown, Loader2, Plus, Settings2 } from "lucide-react";
import { switchSemester } from "@/app/(workspace)/actions";
import { Popover, popoverItem } from "@/components/ui/popover";
import { useT } from "@/lib/i18n/client";
import type { SemesterSummary } from "@/lib/data/semesters";

type SemesterSelectProps = {
  semesters: SemesterSummary[];
  activeId: string;
  /** The short form for the phone top bar ("Sem 5"). */
  compact?: boolean;
};

/** Pages that belong to one course of the old semester; after a switch the user goes to their parent. */
const CHILD_PAGES = [/^\/courses\/[^/]+/, /^\/files\/[^/]+/];

/**
 * The semester switcher above the navigation. docs/DESIGN_NEW.md section 5.3.
 * A button that opens a popover: the active semester with its course count and SKS, all semesters with a
 * check on the active one, then "New semester" and "Manage semesters" (rename and delete live on /semesters).
 * In the 64 px rail the button shows only the number and the popover opens to the right.
 */
export function SemesterSelect({ semesters, activeId, compact = false }: SemesterSelectProps) {
  const { t, tp } = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const active = semesters.find((s) => s.id === activeId) ?? semesters[0];

  const choose = (id: string, close: () => void) => {
    close();
    if (id === activeId) return;
    startTransition(async () => {
      await switchSemester(id);
      const child = CHILD_PAGES.find((pattern) => pattern.test(pathname));
      if (child) router.push(pathname.startsWith("/courses") ? "/courses" : "/files");
    });
  };

  const name = t("semester.name", { number: active.number });
  const busy = pending ? (
    <Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin text-ink-muted" />
  ) : (
    <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
  );

  const trigger = compact ? (
    <>
      <span className="font-mono text-label">{t("semester.short", { number: active.number })}</span>
      {busy}
    </>
  ) : (
    <>
      <span className="flex-1 truncate text-left font-mono text-body font-medium max-desk:group-data-[expanded=false]/side:hidden">
        {name}
      </span>
      <span className="hidden font-mono text-body font-medium max-desk:group-data-[expanded=false]/side:inline">
        {active.number}
      </span>
      <span className="max-desk:group-data-[expanded=false]/side:hidden">{busy}</span>
    </>
  );

  return (
    <div>
      <Popover
        trigger={trigger}
        // The accessible name starts with the visible text (WCAG 2.5.3, label in name).
        triggerLabel={`${compact ? t("semester.short", { number: active.number }) : name}, ${t("semester.choose")}`}
        disabled={pending}
        placement={compact ? "below" : { base: "below", rail: "right" }}
        panelClassName={`w-66 ${compact ? "right-0 left-auto" : ""}`}
        triggerClassName={`flex min-h-11 w-full items-center gap-2 rounded-sm border border-line-input bg-surface px-3 text-ink transition-colors hover:border-accent disabled:cursor-wait max-desk:group-data-[expanded=false]/side:justify-center max-desk:group-data-[expanded=false]/side:px-0 ${
          compact ? "w-auto" : ""
        }`}
      >
        {(close) => (
          <>
            <div className="px-3 pt-1 pb-2">
              <p className="font-mono text-body font-medium">{name}</p>
              <p className="text-caption text-ink-muted">
                {t("semester.summary", { courses: tp("sem.courseCount", active.courseCount), sks: active.totalSks })}
              </p>
            </div>
            <ul className="border-t border-line pt-1">
              {semesters.map((semester) => {
                const isActive = semester.id === activeId;
                return (
                  <li key={semester.id}>
                    <button
                      type="button"
                      aria-current={isActive ? "true" : undefined}
                      data-autofocus={isActive ? "" : undefined}
                      onClick={() => choose(semester.id, close)}
                      className={`${popoverItem} ${isActive ? "font-medium" : ""}`}
                    >
                      <span className="flex-1 font-mono">{t("semester.name", { number: semester.number })}</span>
                      {isActive && <Check aria-hidden="true" className="size-4 text-link" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-1 border-t border-line pt-1">
              <Link href="/semesters/new" onClick={close} className={`${popoverItem} text-link`}>
                <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {t("sem.new")}
              </Link>
              <Link href="/semesters" onClick={close} className={popoverItem}>
                <Settings2 aria-hidden="true" className="size-4 text-ink-secondary" strokeWidth={1.75} />
                {t("semester.manage")}
              </Link>
            </div>
          </>
        )}
      </Popover>
      <p aria-live="polite" className="sr-only">
        {pending ? t("semester.switching") : ""}
      </p>
    </div>
  );
}