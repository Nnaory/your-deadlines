"use client";

import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useT } from "@/lib/i18n/client";
import { RAIL_CENTER, RAIL_LABEL, RAIL_PAD } from "./rail";

export function SkipLink() {
  const { t } = useT();
  return (
    <a
      href="#main"
      className="sr-only z-50 rounded-sm bg-surface-raised px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      {t("nav.skip")}
    </a>
  );
}

/**
 * The sidebar, in the three forms of docs/DESIGN_NEW.md section 4.2:
 * full (1200 px and wider), a 64 px rail (768 to 1199 px), and the rail opened as an overlay with a button.
 * One element, so the server-rendered content inside is not duplicated; `data-expanded` and
 * the `group/side` variants in rail.ts decide what is drawn. Below 768 px the bottom navigation is used instead.
 * A client component because it holds the open state and translates its landmark label.
 */
export function SidebarFrame({ children }: { children: ReactNode }) {
  const { t } = useT();
  const [expanded, setExpanded] = useState(false);

  const closeOnNavigate = (event: MouseEvent<HTMLElement>) => {
    if (expanded && (event.target as HTMLElement).closest("a, button[type=submit]")) setExpanded(false);
  };
  const closeOnEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (expanded && event.key === "Escape") setExpanded(false);
  };

  return (
    <div className="hidden shrink-0 md:block md:w-(--size-rail) desk:w-(--size-sidebar)">
      {expanded && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-30 bg-(--overlay) desk:hidden"
        />
      )}
      <aside
        id="sidebar"
        aria-label={t("nav.sidebar")}
        data-expanded={expanded}
        onClick={closeOnNavigate}
        onKeyDown={closeOnEscape}
        className={`group/side flex h-screen flex-col border-r border-line bg-sidebar ${
          expanded
            ? "fixed top-0 left-0 z-40 w-(--size-sidebar) shadow-pop desk:z-auto desk:shadow-none"
            : "sticky top-0 w-(--size-rail)"
        } desk:sticky desk:w-(--size-sidebar)`}
      >
        {children}
        <div className={`border-t border-line px-3 py-2 desk:hidden ${RAIL_PAD}`}>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls="sidebar"
            onClick={() => setExpanded((open) => !open)}
            className={`flex min-h-11 w-full items-center gap-3 rounded-sm px-3 text-label text-ink-secondary hover:bg-hover hover:text-ink ${RAIL_CENTER}`}
          >
            {expanded ? (
              <PanelLeftClose aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
            ) : (
              <PanelLeftOpen aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
            )}
            <span className={RAIL_LABEL}>{expanded ? t("nav.collapse") : t("nav.expand")}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}