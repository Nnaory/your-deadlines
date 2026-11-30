"use client";

import { useT } from "@/lib/i18n/client";

export function SkipLink() {
  const { t } = useT();
  return (
    <a
      href="#main"
      className="sr-only z-50 rounded-lg bg-surface-raised px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      {t("nav.skip")}
    </a>
  );
}

/** The desktop sidebar. A client component only so its landmark label can be translated. */
export function SidebarFrame({ children }: { children: React.ReactNode }) {
  const { t } = useT();
  return (
    <aside
      aria-label={t("nav.sidebar")}
      className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-surface lg:flex"
    >
      {children}
    </aside>
  );
}