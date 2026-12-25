"use client";

import { TriangleAlert } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

/** docs/DESIGN_NEW.md section 6.17: icon, title, one sentence, "Try again". No stack trace. */
export default function WorkspaceError({ retry }: { error: unknown; retry: () => void }) {
  const { t } = useT();
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-md border border-line bg-surface px-6 py-10">
      <TriangleAlert aria-hidden="true" className="size-10 text-warning" strokeWidth={1.5} />
      <h1 className="font-display text-h2">{t("error.workspaceTitle")}</h1>
      <p className="max-w-prose text-body text-ink-secondary">{t("error.workspaceBody")}</p>
      <button type="button" onClick={() => retry()} className={buttonClasses("primary", "mt-2")}>
        {t("error.retry")}
      </button>
    </div>
  );
}