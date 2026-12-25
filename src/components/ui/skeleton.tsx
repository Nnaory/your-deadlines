"use client";

import { Loader } from "./loader";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-skeleton rounded-md bg-surface-muted ${className}`}
    />
  );
}

/** Fallback while a workspace page loads: the planet loader, shown after a short delay. */
export function PageSkeleton() {
  return (
    <div className="loader-delayed flex min-h-[55vh] items-center justify-center">
      <Loader size="lg" />
    </div>
  );
}