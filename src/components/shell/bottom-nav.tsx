"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n/client";
import { BOTTOM_NAV, MORE_ITEM, MORE_NAV, isActive } from "./nav";
import { SignOutButton } from "./sign-out-button";

/**
 * Bottom navigation on phones (below 768 px). docs/DESIGN_NEW.md section 5.4.
 * Four items; "More" opens a sheet with the other pages and Log out.
 */
export function BottomNav() {
  const { t } = useT();
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const inMore = MORE_NAV.some((item) => isActive(pathname, item.href));
  const MoreIcon = MORE_ITEM.icon;

  const itemClass = (active: boolean) =>
    `flex min-h-16 w-full flex-col items-center justify-center gap-1 text-caption transition-colors ${
      active ? "font-medium text-link" : "text-ink-secondary hover:text-ink"
    }`;
  const pill = (active: boolean) =>
    `flex h-7 w-12 items-center justify-center rounded-full transition-colors ${active ? "bg-selected" : ""}`;

  return (
    <>
      <nav
        aria-label={t("nav.main")}
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-sidebar pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-4">
          {BOTTOM_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={active ? "page" : undefined} className={itemClass(active)}>
                  <span className={pill(active)}>
                    <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
                  </span>
                  {t(item.labelKey)}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-current={inMore ? "page" : undefined}
              onClick={() => setMoreOpen(true)}
              className={itemClass(inMore)}
            >
              <span className={pill(inMore)}>
                <MoreIcon aria-hidden="true" className="size-6" strokeWidth={1.75} />
              </span>
              {t(MORE_ITEM.labelKey)}
            </button>
          </li>
        </ul>
      </nav>

      <Dialog open={moreOpen} onClose={() => setMoreOpen(false)} title={t(MORE_ITEM.labelKey)}>
        <nav aria-label={t(MORE_ITEM.labelKey)}>
          <ul className="-mx-2 flex flex-col">
            {MORE_NAV.map(({ href, labelKey, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMoreOpen(false)}
                    className={`flex min-h-12 items-center gap-3 rounded-sm px-3 transition-colors hover:bg-hover ${
                      active ? "bg-selected font-medium" : ""
                    }`}
                  >
                    <Icon aria-hidden="true" className={`size-5 ${active ? "text-link" : "text-ink-secondary"}`} strokeWidth={1.75} />
                    <span className="flex-1">{t(labelKey)}</span>
                    <ChevronRight aria-hidden="true" className="size-4 text-ink-muted" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="mt-2 -mx-2 border-t border-line pt-2">
          <SignOutButton variant="ghost" />
        </div>
      </Dialog>
    </>
  );
}