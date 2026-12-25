import { Suspense, type ReactNode } from "react";
import { MailboxButton } from "@/components/mailbox/mailbox-button";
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
        <div className="flex items-center gap-2 sm:justify-end">
          <HeaderClock />
          {/* Small screens have the mailbox in the top bar. */}
          <span className="hidden lg:inline-flex">
            <Suspense fallback={<span className="size-11" />}>
              <MailboxButton />
            </Suspense>
          </span>
        </div>
        {actions && <div className="flex gap-2">{actions}</div>}
      </div>
    </header>
  );
}
