import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { MORE_NAV } from "@/components/shell/nav";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { getT } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "More · Your Deadlines" };

/** Mobile "More" menu. docs/DESIGN.md 5.3 */
export default function MorePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MoreContent />
    </Suspense>
  );
}

async function MoreContent() {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t("nav.more")} />
      <nav aria-label={t("nav.more")}>
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {MORE_NAV.map(({ href, labelKey, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-14 items-center gap-3 px-4 transition-colors duration-150 hover:bg-surface-muted"
              >
                <Icon aria-hidden="true" className="size-5 text-ink-secondary" strokeWidth={1.75} />
                <span className="flex-1 font-medium">{t(labelKey)}</span>
                <ChevronRight aria-hidden="true" className="size-4 text-ink-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}