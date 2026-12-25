import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { HeaderClock } from "./header-clock";

type PageHeaderProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
  /** For pages under a list (course detail, course folder): a breadcrumb "List / This page", on phones a back link. docs/DESIGN_NEW.md section 5.6 */
  back?: { href: string; label: string; navLabel: string };
};

export function PageHeader({ title, eyebrow, description, actions, back }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <nav aria-label={back.navLabel} className="mb-1 text-small text-ink-secondary">
            <ol className="hidden items-center gap-1.5 md:flex">
              <li>
                <Link href={back.href} className="inline-flex min-h-11 items-center hover:text-link hover:underline">
                  {back.label}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="truncate text-ink">
                {title}
              </li>
            </ol>
            <Link href={back.href} className="-ml-1 inline-flex min-h-11 items-center gap-0.5 hover:text-link md:hidden">
              <ChevronLeft aria-hidden="true" className="size-4" />
              {back.label}
            </Link>
          </nav>
        )}
        {eyebrow && !back && (
          <p className="mb-1 font-mono text-caption text-ink-muted">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-xl font-semibold sm:text-h1">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-prose text-body text-ink-secondary">{description}</p>
        )}
      </div>
      <div className="flex flex-col gap-3 sm:items-end sm:justify-between sm:self-stretch">
        {/* Phones have no header bar: the date and time sit here, the mailbox is in the top bar. */}
        <div className="md:hidden">
          <HeaderClock />
        </div>
        {actions && <div className="flex gap-2">{actions}</div>}
      </div>
    </header>
  );
}
