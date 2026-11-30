"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BOTTOM_NAV, MORE_NAV, isActive } from "./nav";

export function BottomNav() {
  const pathname = usePathname();
  const inMore = MORE_NAV.some((item) => isActive(pathname, item.href));

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface-raised pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {BOTTOM_NAV.map((item) => {
          const active =
            item.href === "/more"
              ? isActive(pathname, "/more") || inMore
              : isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs transition-colors duration-150 ${
                  active ? "font-semibold text-accent" : "text-ink-secondary hover:text-ink"
                }`}
              >
                <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
