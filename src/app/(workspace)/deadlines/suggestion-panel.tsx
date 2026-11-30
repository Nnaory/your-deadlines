import { Flame, Sparkles } from "lucide-react";
import type { Deadline } from "@/lib/data/deadlines";
import type { Suggestion, Urgency } from "@/lib/deadlines/suggestions";
import { PRIORITY_LABELS } from "@/lib/validation/deadline";

const URGENCY_STYLE: Record<Urgency, string> = {
  overdue: "border-danger text-danger",
  today: "border-warning text-warning",
  soon: "border-accent text-accent",
  week: "border-line-strong text-ink-secondary",
  later: "border-line text-ink-secondary",
};

/** Work suggestion: what to do next, ranked by priority and time left. docs/FEATURES.md 16.3 */
export function SuggestionPanel({ suggestions }: { suggestions: Suggestion<Deadline>[] }) {
  const [first, ...rest] = suggestions;
  const next = rest.slice(0, 4);

  return (
    <section aria-labelledby="suggestion-title" className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <h2 id="suggestion-title" className="mb-1 flex items-center gap-2 font-display text-xl font-semibold">
        <Sparkles aria-hidden="true" className="size-4.5 text-accent" strokeWidth={1.75} />
        What to do next
      </h2>
      <p className="mb-4 text-sm text-ink-secondary">Ranked by priority and how little time is left.</p>

      {!first ? (
        <p className="text-sm text-ink-secondary">Nothing open. Enjoy the free time.</p>
      ) : (
        <>
          <div className="rounded-lg border border-line bg-surface-raised p-3">
            <p className={`mb-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${URGENCY_STYLE[first.urgency]}`}>
              {first.urgency === "overdue" && <Flame aria-hidden="true" className="size-3.5" />}
              {first.advice}
            </p>
            <p className="font-medium">{first.deadline.title}</p>
            <p className="text-sm text-ink-secondary">
              {first.reason} · {PRIORITY_LABELS[first.deadline.priority]} priority
            </p>
            {first.deadline.notes && <p className="mt-1 text-sm text-ink-secondary">{first.deadline.notes}</p>}
          </div>

          {next.length > 0 && (
            <>
              <h3 className="mt-4 mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">Then</h3>
              <ol className="flex flex-col gap-2">
                {next.map((s, index) => (
                  <li key={s.deadline.id} className="flex gap-3 rounded-lg px-1 py-1">
                    <span aria-hidden="true" className="mt-0.5 font-mono text-sm text-ink-secondary">
                      {index + 2}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{s.deadline.title}</p>
                      <p className="text-xs text-ink-secondary">
                        {s.advice} · {s.reason} · {PRIORITY_LABELS[s.deadline.priority]} priority
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </>
      )}
    </section>
  );
}
