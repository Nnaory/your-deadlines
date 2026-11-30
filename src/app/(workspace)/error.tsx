"use client";

import { buttonClasses } from "@/components/ui/button";

export default function WorkspaceError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface px-6 py-10">
      <h1 className="font-display text-2xl font-semibold">This page couldn’t load</h1>
      <p className="max-w-prose text-sm text-ink-secondary">
        Something went wrong while loading your workspace. Check your connection and try again.
      </p>
      <button type="button" onClick={() => retry()} className={buttonClasses("secondary", "mt-2")}>
        Try again
      </button>
    </div>
  );
}
