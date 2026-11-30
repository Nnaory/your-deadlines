"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Clock, Pencil, Plus, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Deadline } from "@/lib/data/deadlines";
import { groupDeadlines, type DeadlineGroupKey } from "@/lib/deadlines/groups";
import { suggestWork } from "@/lib/deadlines/suggestions";
import { formatLongDate } from "@/lib/schedule/dates";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import type { FormResult } from "@/lib/validation/form-result";
import { PRIORITY_LABELS, type DeadlineDraft } from "@/lib/validation/deadline";
import { createDeadlineAction, deleteDeadlineAction, setDeadlineDoneAction, updateDeadlineAction } from "./actions";
import { DeadlineForm } from "./deadline-form";
import { SuggestionPanel } from "./suggestion-panel";

type Editing = { mode: "add" } | { mode: "edit"; deadline: Deadline } | null;

const GROUPS: { key: DeadlineGroupKey; title: string; empty: string }[] = [
  { key: "overdue", title: "Overdue", empty: "Nothing overdue." },
  { key: "today", title: "Today", empty: "Nothing due today." },
  { key: "upcoming", title: "Upcoming", empty: "Nothing coming up." },
  { key: "completed", title: "Completed", empty: "Nothing completed yet." },
];



function draftFrom(deadline?: Deadline): DeadlineDraft {
  return {
    title: deadline?.title ?? "",
    due_date: deadline?.due_date ?? "",
    due_time: deadline?.due_time?.slice(0, 5) ?? "",
    priority: deadline?.priority ?? "medium",
    notes: deadline?.notes ?? "",
  };
}

type DeadlineListProps = { semesterId: string; semesterNumber: number; deadlines: Deadline[] };

export function DeadlineList({ semesterId, semesterNumber, deadlines }: DeadlineListProps) {
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Deadline | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const status = useStatusMessage();
  const serverUpdate = useServerUpdate(deadlines);

  async function mutate<T extends FormResult<string>>(action: () => Promise<T>): Promise<T> {
    const wait = serverUpdate.begin();
    const result = await action();
    if (result.ok) await wait();
    return result;
  }

  async function toggle(deadline: Deadline) {
    setToggling(deadline.id);
    setToggleError(null);
    try {
      const result = await mutate(() => setDeadlineDoneAction({ id: deadline.id, isDone: !deadline.is_done }));
      if (!result.ok) setToggleError(result.error ?? "Couldn’t update the deadline.");
      else status.show(deadline.is_done ? "Marked as not done." : "Marked as done.");
    } catch {
      setToggleError("Couldn’t update the deadline. Check your connection and try again.");
    } finally {
      setToggling(null);
    }
  }

  if (!nowText) {
    return <div aria-hidden="true" className="h-64 animate-pulse rounded-xl border border-line bg-surface" />;
  }

  const [date, time] = nowText.split(" ");
  const groups = groupDeadlines(deadlines, { date, time });
  const openCount = deadlines.length - groups.completed.length;
  const suggestions = suggestWork(deadlines, { date, time });

  const addButton = (
    <button type="button" onClick={() => setEditing({ mode: "add" })} className={buttonClasses("primary")}>
      <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
      Add deadline
    </button>
  );

  return (
    <>
      <div className={deadlines.length > 0 ? "grid gap-6 lg:grid-cols-3 lg:items-start" : ""}>
      <div className="order-2 min-w-0 lg:order-1 lg:col-span-2">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-secondary">
          <span className="font-mono text-ink">{openCount}</span> open
          {groups.overdue.length > 0 && (
            <>
              {" · "}
              <span className="font-medium text-danger">
                <span className="font-mono">{groups.overdue.length}</span> overdue
              </span>
            </>
          )}
        </p>
        {deadlines.length > 0 && addButton}
      </div>

      <StatusMessage message={status.message} />
      {toggleError && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {toggleError}
        </p>
      )}

      {deadlines.length === 0 ? (
        <EmptyState
          title="No deadlines yet."
          description={`Add assignments and due dates for Semester ${semesterNumber}.`}
          action={addButton}
        />
      ) : (
        <div className="flex flex-col gap-6">
          {GROUPS.map(({ key, title, empty }) => {
            const items = groups[key];
            return (
              <section key={key} aria-labelledby={`group-${key}`}>
                <h2 id={`group-${key}`} className="mb-2 flex items-baseline gap-2 font-display text-xl font-semibold">
                  <span className={key === "overdue" && items.length > 0 ? "text-danger" : ""}>{title}</span>
                  <span className="font-mono text-sm font-normal text-ink-secondary">{items.length}</span>
                </h2>
                {items.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-4 text-sm text-ink-secondary">
                    {empty}
                  </p>
                ) : (
                  <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                    {items.map((deadline) => (
                      <li key={deadline.id} className="flex items-center gap-1 px-2 py-1 sm:px-3">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={deadline.is_done}
                          aria-label={`${deadline.title}, mark as ${deadline.is_done ? "not done" : "done"}`}
                          disabled={toggling === deadline.id}
                          onClick={() => toggle(deadline)}
                          className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-surface-muted disabled:opacity-60"
                        >
                          <span
                            className={`flex size-5 items-center justify-center rounded border-2 ${
                              deadline.is_done ? "border-success bg-success text-accent-contrast" : "border-line-input"
                            }`}
                          >
                            {deadline.is_done && <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />}
                          </span>
                        </button>
                        <div className="min-w-0 flex-1 py-2">
                          <p className={`truncate font-medium ${deadline.is_done ? "text-ink-secondary line-through" : ""}`}>
                            {deadline.title}
                          </p>
                          <p className="flex flex-wrap items-center gap-x-3 text-sm text-ink-secondary">
                            <span className="inline-flex items-center gap-1">
                              <Clock aria-hidden="true" className="size-3.5" />
                              {formatLongDate(deadline.due_date)}
                              {deadline.due_time && (
                                <span className="font-mono"> {deadline.due_time.slice(0, 5)}</span>
                              )}
                            </span>
                            <span className={deadline.priority === "high" && !deadline.is_done ? "font-medium text-danger" : ""}>
                              {PRIORITY_LABELS[deadline.priority]} priority
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditing({ mode: "edit", deadline })}
                          aria-label={`Edit ${deadline.title}`}
                          className={buttonClasses("ghost", "px-3")}
                        >
                          <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(deadline)}
                          aria-label={`Delete ${deadline.title}`}
                          className={buttonClasses("ghost", "px-3 hover:text-danger")}
                        >
                          <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      </div>
      {deadlines.length > 0 && (
        <aside aria-label="Work suggestion" className="order-1 lg:sticky lg:top-6 lg:order-2">
          <SuggestionPanel suggestions={suggestions} />
        </aside>
      )}
      </div>

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.mode === "edit" ? "Edit deadline" : "Add deadline"}
        description={editing?.mode === "add" ? `Semester ${semesterNumber}` : undefined}
      >
        {editing?.mode === "add" && (
          <DeadlineForm
            initial={{ ...draftFrom(), due_date: date }}
            submitLabel="Add deadline"
            pendingLabel="Adding…"
            onSubmit={(deadline) => mutate(() => createDeadlineAction({ semesterId, deadline }))}
            onDone={() => {
              setEditing(null);
              status.show("Deadline added.");
            }}
            onCancel={() => setEditing(null)}
          />
        )}
        {editing?.mode === "edit" && (
          <DeadlineForm
            initial={draftFrom(editing.deadline)}
            submitLabel="Save changes"
            pendingLabel="Saving…"
            onSubmit={(deadline) => mutate(() => updateDeadlineAction({ id: editing.deadline.id, deadline }))}
            onDone={() => {
              setEditing(null);
              status.show("Changes saved.");
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={`Delete ${deleting?.title ?? "deadline"}?`}
        description="This can’t be undone."
        confirmLabel="Delete deadline"
        onConfirm={async () => {
          if (!deleting) return;
          const deadline = deleting;
          const result = await mutate(() => deleteDeadlineAction(deadline.id));
          if (!result.ok) return result.error ?? "Couldn’t delete the deadline.";
          status.show("Deadline deleted.");
        }}
      />
    </>
  );
}
