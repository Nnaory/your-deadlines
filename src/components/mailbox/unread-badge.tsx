"use client";

import { useT } from "@/lib/i18n/client";

/** The unread count of the mailbox: a number (never only a dot) and a text for screen readers. */
/** `label={false}` when the button around it already says the count. */
export function UnreadBadge({ count, label = true, className = "" }: { count: number; label?: boolean; className?: string }) {
  const { tp } = useT();
  if (count <= 0) return null;
  return (
    <span className={`inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 font-mono text-xs leading-5 font-semibold text-accent-contrast ${className}`}>
      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
      {label && <span className="sr-only">{tp("mb.unread", count)}</span>}
    </span>
  );
}