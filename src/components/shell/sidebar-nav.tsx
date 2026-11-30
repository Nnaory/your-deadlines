"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n";
import { MAIN_NAV, SEMESTERS_NAV, SETTINGS_NAV, isActive } from "./nav";

const GROUPS = {
  main: { items: MAIN_NAV, labelKey: "nav.main" as MessageKey },
  settings: { items: [SEMESTERS_NAV, SETTINGS_NAV], labelKey: "nav.account" as MessageKey },
};

/** Takes a group key instead of items: icons are functions and cannot be passed from a Server Component. */

export function SidebarNav({ group }: { group: keyof typeof GROUPS }) {
  const { t } = useT();
  const pathname = usePathname();
  const { items, labelKey } = GROUPS[group];

  return (
    <nav aria-label={t(labelKey)}>
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150 ${
                  active
                    ? "bg-surface-muted font-semibold text-ink"
                    : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-accent"
                  />
                )}
                <Icon
                  aria-hidden="true"
                  className={`size-4.5 shrink-0 ${active ? "text-accent" : ""}`}
                  strokeWidth={1.75}
                />
                {t(item.labelKey)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
