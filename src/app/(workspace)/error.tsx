"use client";

import { buttonClasses } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

export default function WorkspaceError({ retry }: { error: unknown; retry: () => void }) {
  const { t } = useT();
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface px-6 py-10">
      <h1 className="font-display text-2xl font-semibold">{t("error.workspaceTitle")}</h1>
      <p className="max-w-prose text-sm text-ink-secondary">{t("error.workspaceBody")}</p>
      <button type="button" onClick={() => retry()} className={buttonClasses("secondary", "mt-2")}>
        {t("error.retry")}
      </button>
    </div>
  );
}