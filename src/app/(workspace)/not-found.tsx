"use client";

import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

/**
 * Inside the workspace shell: a wrong address, or an id that belongs to another semester (docs/DESIGN_NEW.md section 6.17).
 * A client component so it needs no data and reads the language from the root layout.
 */
export default function WorkspaceNotFound() {
  const { t } = useT();
  return (
    <div className="flex flex-col items-start gap-3 rounded-md border border-line bg-surface px-6 py-10">
      <FileQuestion aria-hidden="true" className="size-10 text-ink-muted" strokeWidth={1.5} />
      <h1 className="font-display text-h2">{t("error.notFoundTitle")}</h1>
      <p className="max-w-prose text-body text-ink-secondary">{t("error.notFoundBody")}</p>
      <Link href="/" className={buttonClasses("primary", "mt-2")}>
        {t("error.toDashboard")}
      </Link>
    </div>
  );
}