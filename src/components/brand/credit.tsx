import { useT } from "@/lib/i18n/client";

/** Small credit line: who made the app, and when. */
export function Credit({ className = "" }: { className?: string }) {
  const { t } = useT();
  return (
    <p className={`text-xs text-ink-muted ${className}`}>
      {t("common.appName")} · {t("about.credit")}{" "}
      <a
        href="https://github.com/Nnaory"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-6 items-center underline underline-offset-2 hover:text-ink"
      >
        Nnaory
      </a>{" "}
      · {t("about.year")}
    </p>
  );
}