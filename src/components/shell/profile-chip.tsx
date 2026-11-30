"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "@/components/profile/avatar";
import { useT } from "@/lib/i18n/client";
import { isActive } from "./nav";

/** Sidebar link to the profile: photo, name, and email. */
export function ProfileChip({ url, name, email }: { url: string | null; name: string | null; email: string | null }) {
  const { t } = useT();
  const active = isActive(usePathname(), "/profile");
  const label = name ?? email ?? "Profile";

  return (
    <Link
      href="/profile"
      aria-current={active ? "page" : undefined}
      className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-1.5 transition-colors duration-150 ${
        active ? "bg-surface-muted" : "hover:bg-surface-muted"
      }`}
    >
      <Avatar url={url} label={label} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{name ?? t("pf.yourProfile")}</span>
        {email && <span className="block truncate text-xs text-ink-secondary">{email}</span>}
        <span className="sr-only"> {t("pf.openProfile")}</span>
      </span>
    </Link>
  );
}
