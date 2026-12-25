import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Optional 40 px icon above the title. */
  icon?: LucideIcon;
  /** Use "h2" inside a section that already has a page h1. */
  as?: "h1" | "h2" | "h3";
};

/** docs/DESIGN_NEW.md section 7.11: icon, title, one sentence, one relevant action. */
export function EmptyState({ title, description, action, icon: Icon, as: Heading = "h2" }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-md border border-dashed border-line-strong bg-surface px-6 py-10">
      {Icon && <Icon aria-hidden="true" className="size-10 text-ink-muted" strokeWidth={1.5} />}
      <Heading className="font-display text-h3">{title}</Heading>
      {description && <p className="max-w-prose text-body text-ink-secondary">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}