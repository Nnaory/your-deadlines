"use client";

import { useT } from "@/lib/i18n/client";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-surface-muted ${className}`}
    />
  );
}

/** Fallback while a workspace page loads. Mirrors PageHeader + content. */
export function PageSkeleton() {
  const { t } = useT();
  return (
    <div role="status" aria-label={t("common.loading")}>
      <div className="mb-8 border-b border-line pb-6">
        <Skeleton className="mb-3 h-3 w-24" />
        <Skeleton className="h-9 w-64" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    </div>
  );
}
