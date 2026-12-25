"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Settings, UserRound } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { Avatar } from "@/components/profile/avatar";
import { Popover, popoverItem } from "@/components/ui/popover";
import { useT } from "@/lib/i18n/client";
import { isActive } from "./nav";
import { RAIL_CENTER, RAIL_LABEL } from "./rail";

/**
 * The profile chip at the bottom of the sidebar: photo and name. It opens a menu with Profile, Settings,
 * and Log out (docs/DESIGN_NEW.md sections 5.3 and 7.9). In the rail only the photo is drawn and the menu opens to the right.
 */
export function ProfileChip({ url, name, email }: { url: string | null; name: string | null; email: string | null }) {
  const { t } = useT();
  const pathname = usePathname();
  const active = isActive(pathname, "/profile");
  const label = name ?? email ?? "Profile";
  const shown = name ?? t("pf.yourProfile");

  return (
    <Popover
      placement={{ base: "above", rail: "rightUp" }}
      panelClassName="w-60"
      triggerClassName={`flex min-h-11 w-full items-center gap-3 rounded-sm px-3 py-1.5 text-left transition-colors ${RAIL_CENTER} ${
        active ? "bg-selected" : "hover:bg-hover"
      }`}
      trigger={
        <>
          <Avatar url={url} label={label} />
          <span className={`min-w-0 ${RAIL_LABEL}`}>
            <span className="block truncate text-body font-medium">{shown}</span>
            {email && <span className="block truncate text-caption text-ink-secondary">{email}</span>}
            {/* The name comes from the visible text (WCAG 2.5.3); this only adds what the button opens. */}
            <span className="sr-only">, {t("nav.account")}</span>
          </span>
        </>
      }
    >
      {(close) => (
        <>
          <Link href="/profile" onClick={close} aria-current={active ? "page" : undefined} className={popoverItem}>
            <UserRound aria-hidden="true" className="size-4 text-ink-secondary" strokeWidth={1.75} />
            {t("nav.profile")}
          </Link>
          <Link
            href="/settings"
            onClick={close}
            aria-current={isActive(pathname, "/settings") ? "page" : undefined}
            className={popoverItem}
          >
            <Settings aria-hidden="true" className="size-4 text-ink-secondary" strokeWidth={1.75} />
            {t("nav.settings")}
          </Link>
          <form action={signOut} className="mt-1 border-t border-line pt-1">
            <button type="submit" className={popoverItem}>
              <LogOut aria-hidden="true" className="size-4 text-ink-secondary" strokeWidth={1.75} />
              {t("auth.logout")}
            </button>
          </form>
        </>
      )}
    </Popover>
  );
}