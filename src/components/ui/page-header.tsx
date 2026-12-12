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
    <header className="mb-8 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="mb-2 font-mono text-xs font-semibold tracking-wider text-accent uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-prose text-ink-secondary">{description}</p>
        )}
      </div>
      <div className="flex flex-col gap-3 sm:items-end sm:justify-between sm:self-stretch">
        <HeaderClock />
        {actions && <div className="flex gap-2">{actions}</div>}
      </div>
    </header>
  );
}
