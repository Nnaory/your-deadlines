"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n";
import { MAIN_NAV, SEMESTERS_NAV, SETTINGS_NAV, isActive } from "./nav";
import { RAIL_CENTER, RAIL_LABEL, RAIL_TOOLTIP } from "./rail";

const GROUPS = {
  main: { items: MAIN_NAV, labelKey: "nav.main" as MessageKey },
  settings: { items: [SEMESTERS_NAV, SETTINGS_NAV], labelKey: "nav.account" as MessageKey },
};

/**
 * Sidebar and rail links. docs/DESIGN_NEW.md section 5.2.
 * Takes a group key instead of items: icons are functions and cannot be passed from a Server Component.
 * Items are 44 px high (touch target, AGENTS.md), not the 36 px of the specification.
 */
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
                className={`group/item relative flex min-h-11 items-center gap-3 rounded-sm px-3 text-body transition-colors ${RAIL_CENTER} ${
                  active
                    ? "bg-selected font-medium text-ink"
                    : "text-ink-secondary hover:bg-hover hover:text-ink"
                }`}
              >
                {active && (
                  <span aria-hidden="true" className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-primary" />
                )}
                <Icon aria-hidden="true" className={`size-5 shrink-0 ${active ? "text-link" : ""}`} strokeWidth={1.75} />
                <span className={RAIL_LABEL}>{t(item.labelKey)}</span>
                <span aria-hidden="true" className={RAIL_TOOLTIP}>
                  {t(item.labelKey)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}