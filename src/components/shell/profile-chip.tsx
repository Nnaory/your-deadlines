"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "@/components/profile/avatar";
import { useT } from "@/lib/i18n/client";
import { isActive } from "./nav";
import { RAIL_CENTER, RAIL_LABEL, RAIL_TOOLTIP } from "./rail";

/** Sidebar link to the profile: photo, name, and email. In the rail only the photo is drawn. */
export function ProfileChip({ url, name, email }: { url: string | null; name: string | null; email: string | null }) {
  const { t } = useT();
  const active = isActive(usePathname(), "/profile");
  const label = name ?? email ?? "Profile";

  return (
    <Link
      href="/profile"
      aria-current={active ? "page" : undefined}
      className={`group/item relative flex min-h-11 items-center gap-3 rounded-sm px-3 py-1.5 transition-colors ${RAIL_CENTER} ${
        active ? "bg-selected" : "hover:bg-hover"
      }`}
    >
      <Avatar url={url} label={label} />
      <span className={`min-w-0 ${RAIL_LABEL}`}>
        <span className="block truncate text-body font-medium">{name ?? t("pf.yourProfile")}</span>
        {email && <span className="block truncate text-caption text-ink-secondary">{email}</span>}
        <span className="sr-only"> {t("pf.openProfile")}</span>
      </span>
      <span aria-hidden="true" className={RAIL_TOOLTIP}>
        {name ?? t("pf.yourProfile")}
      </span>
    </Link>
  );
}