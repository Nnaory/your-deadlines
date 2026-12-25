import type { ReactNode } from "react";
import { HeaderClock } from "./header-clock";

type PageHeaderProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
};

export function PageHeader({ title, eyebrow, description, actions }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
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
