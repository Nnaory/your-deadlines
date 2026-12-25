"use client";

import { Flame, Sparkles } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { Deadline } from "@/lib/data/deadlines";
import type { Suggestion, Urgency } from "@/lib/deadlines/suggestions";
import { useT } from "@/lib/i18n/client";
import { PRIORITY_LABELS } from "@/lib/validation/deadline";

const URGENCY_TONE: Record<Urgency, BadgeTone> = {
  overdue: "danger",
  today: "warning",
  soon: "accent",
  week: "neutral",
  later: "neutral",
};

/**
 * Work suggestion: what to do next, ranked by priority and time left. docs/FEATURES.md 16.3, docs/DESIGN_NEW.md section 6.7:
 * a numbered list of three, each with its reason. The score itself is never shown.
 */
export function SuggestionPanel({ suggestions }: { suggestions: Suggestion<Deadline>[] }) {
  const { t, tm } = useT();
  const [first, ...rest] = suggestions;
  const next = rest.slice(0, 2);

  return (
    <section aria-labelledby="suggestion-title" className="rounded-md border border-line bg-surface p-4 sm:p-5">
      <h2 id="suggestion-title" className="mb-0.5 flex items-center gap-2 font-display text-h3">
        <Sparkles aria-hidden="true" className="size-4 text-link" strokeWidth={1.75} />
        {t("sg.title")}
      </h2>
      <p className="mb-4 text-small text-ink-secondary">{t("sg.subtitle")}</p>

      {!first ? (
        <p className="text-body text-ink-secondary">{t("sg.nothing")}</p>
      ) : (
        <ol className="flex flex-col gap-1">
          <li className="flex gap-3 rounded-sm border border-line bg-surface-muted p-3">
            <span aria-hidden="true" className="font-mono text-body font-medium text-link">1</span>
            <div className="min-w-0">
              <Badge tone={URGENCY_TONE[first.urgency]} icon={first.urgency === "overdue" ? Flame : undefined} className="mb-1.5">
                {tm(first.advice)}
              </Badge>
              <p className="font-medium">{first.deadline.title}</p>
              <p className="text-small text-ink-secondary">
                {tm(first.reason)} · {t("dl.priorityText", { priority: t(PRIORITY_LABELS[first.deadline.priority]) })}
              </p>
              {first.deadline.notes && <p className="mt-1 line-clamp-3 text-small text-ink-secondary">{first.deadline.notes}</p>}
            </div>
          </li>
          {next.map((s, index) => (
            <li key={s.deadline.id} className="flex gap-3 px-3 py-2">
              <span aria-hidden="true" className="font-mono text-body text-ink-secondary">
                {index + 2}
              </span>
              <div className="min-w-0">
                <p className="text-body font-medium">{s.deadline.title}</p>
                <p className="text-small text-ink-secondary">
                  {tm(s.advice)} · {tm(s.reason)} · {t("dl.priorityText", { priority: t(PRIORITY_LABELS[s.deadline.priority]) })}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}