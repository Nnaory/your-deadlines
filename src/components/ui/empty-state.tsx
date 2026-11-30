import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Use "h2" inside a section that already has a page h1. */
  as?: "h1" | "h2" | "h3";
};

/** docs/DESIGN.md §12: title, one sentence, one relevant action. */
export function EmptyState({ title, description, action, as: Heading = "h2" }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-line-strong bg-surface px-6 py-10">
      <Heading className="font-display text-xl font-semibold">{title}</Heading>
      {description && <p className="max-w-prose text-sm text-ink-secondary">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
