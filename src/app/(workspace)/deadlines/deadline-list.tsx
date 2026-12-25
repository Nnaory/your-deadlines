"use client";

import { useState, useSyncExternalStore } from "react";
import { CircleAlert, Check, Clock, ListChecks, NotebookText, Pencil, Plus, SignalHigh, SignalLow, SignalMedium, Trash2 } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { LoaderBlock } from "@/components/ui/loader";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Deadline } from "@/lib/data/deadlines";
import { useT } from "@/lib/i18n/client";
import { msg, type MessageKey, type Msg } from "@/lib/i18n";
import { groupDeadlines, type DeadlineGroupKey } from "@/lib/deadlines/groups";
import { suggestWork } from "@/lib/deadlines/suggestions";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import type { FormResult } from "@/lib/validation/form-result";
import { PRIORITY_LABELS, type DeadlineDraft } from "@/lib/validation/deadline";
import { createDeadlineAction, deleteDeadlineAction, setDeadlineDoneAction, updateDeadlineAction } from "./actions";
import { DeadlineForm } from "./deadline-form";
import { SuggestionPanel } from "./suggestion-panel";

type Editing = { mode: "add" } | { mode: "edit"; deadline: Deadline } | null;

const GROUPS: { key: DeadlineGroupKey; title: MessageKey }[] = [
  { key: "overdue", title: "dl.group.overdue" },
  { key: "today", title: "dl.group.today" },
  { key: "upcoming", title: "dl.group.upcoming" },
  { key: "completed", title: "dl.group.completed" },
];

/** Priority as a badge: color, a bar icon (3, 2, 1 bars), and the word. docs/DESIGN_NEW.md section 3.1 (domain mapping) */
const PRIORITY_BADGE: Record<Deadline["priority"], { tone: BadgeTone; icon: typeof SignalHigh }> = {
  high: { tone: "danger", icon: SignalHigh },
  medium: { tone: "warning", icon: SignalMedium },
  low: { tone: "neutral", icon: SignalLow },
};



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
  const { t, tm, fmt } = useT();
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Deadline | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [toggleError, setToggleError] = useState<Msg | null>(null);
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
      if (!result.ok) setToggleError(result.error ?? msg("dl.updateFailed"));
      else status.show(deadline.is_done ? t("dl.undoneMsg") : t("dl.doneMsg"));
    } catch {
      setToggleError(msg("dl.updateFailedNet"));
    } finally {
      setToggling(null);
    }
  }

  if (!nowText) {
    return <LoaderBlock className="h-64" />;
  }

  const [date, time] = nowText.split(" ");
  const groups = groupDeadlines(deadlines, { date, time });
  const openCount = deadlines.length - groups.completed.length;
  const suggestions = suggestWork(deadlines, { date, time });

  const addButton = (
    <button type="button" onClick={() => setEditing({ mode: "add" })} className={buttonClasses("primary")}>
      <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
      {t("dl.add")}
    </button>
  );

  return (
    <>
      <div className={deadlines.length > 0 ? "grid gap-6 lg:grid-cols-3 lg:items-start" : ""}>
      <div className="order-2 min-w-0 lg:order-1 lg:col-span-2">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-body text-ink-secondary">
          {t("dl.openCount", { count: openCount })}
          {groups.overdue.length > 0 && (
            <>
              {" · "}
              <span className="font-medium text-danger">
                {t("dl.overdueCount", { count: groups.overdue.length })}
              </span>
            </>
          )}
        </p>
        {deadlines.length > 0 && addButton}
      </div>

      <StatusMessage message={status.message} />
      {toggleError && (
        <p role="alert" className="mb-3 rounded-md bg-danger-soft px-3 py-2.5 text-body text-danger">
          {tm(toggleError)}
        </p>
      )}

      {deadlines.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title={t("dl.emptyTitle")}
          description={t("dl.emptyBody", { number: semesterNumber })}
          action={addButton}
        />
      ) : (
        <div className="flex flex-col gap-6">
          {GROUPS.map(({ key, title }) => {
            const items = groups[key];
            // Empty groups are hidden (docs/DESIGN_NEW.md section 6.7).
            if (items.length === 0) return null;
            return (
              <section key={key} aria-labelledby={`group-${key}`}>
                <h2 id={`group-${key}`} className="mb-2 flex items-center gap-2 font-display text-h3">
                  {key === "overdue" && <CircleAlert aria-hidden="true" className="size-4 text-danger" />}
                  <span className={key === "overdue" ? "text-danger" : ""}>{t(title)}</span>
                  <Badge tone={key === "overdue" ? "danger" : "neutral"} className="font-mono">{items.length}</Badge>
                </h2>
                {(
                  <ul className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface">
                    {items.map((deadline) => (
                      <li key={deadline.id} className="flex min-h-14 items-center gap-1 px-1 py-1 sm:px-2">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={deadline.is_done}
                          aria-label={t(deadline.is_done ? "dl.markUndone" : "dl.markDone", { title: deadline.title })}
                          disabled={toggling === deadline.id}
                          onClick={() => toggle(deadline)}
                          className="group/check flex size-11 shrink-0 items-center justify-center rounded-sm hover:bg-hover disabled:cursor-wait"
                        >
                          <span
                            className={`flex size-5 items-center justify-center rounded-xs border ${
                              deadline.is_done ? "border-primary bg-primary text-on-primary" : "border-line-input bg-surface group-hover/check:border-accent"
                            }`}
                          >
                            {deadline.is_done && <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />}
                          </span>
                        </button>
                        <div className="min-w-0 flex-1 py-2">
                          <p className={`flex items-center gap-1.5 font-medium ${deadline.is_done ? "text-ink-secondary line-through" : ""}`}>
                            <span className="truncate">{deadline.title}</span>
                            {deadline.notes && (
                              <NotebookText aria-label={t("dl.hasNotes")} role="img" className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} />
                            )}
                          </p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-ink-secondary">
                            <span className={`inline-flex items-center gap-1 ${key === "overdue" ? "font-medium text-danger" : ""}`}>
                              {key === "overdue" ? <CircleAlert aria-hidden="true" className="size-3.5" /> : <Clock aria-hidden="true" className="size-3.5" />}
                              <span className="font-mono">{fmt.long(deadline.due_date)}</span>
                              {deadline.due_time && <span className="font-mono"> {deadline.due_time.slice(0, 5)}</span>}
                            </span>
                            {!deadline.is_done && (
                              <Badge tone={PRIORITY_BADGE[deadline.priority].tone} icon={PRIORITY_BADGE[deadline.priority].icon}>
                                {t("dl.priorityText", { priority: t(PRIORITY_LABELS[deadline.priority]) })}
                              </Badge>
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditing({ mode: "edit", deadline })}
                          aria-label={t("sch.editAria", { title: deadline.title })}
                          className={buttonClasses("ghost", "px-3")}
                        >
                          <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(deadline)}
                          aria-label={t("sch.deleteAria", { title: deadline.title })}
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
        <aside aria-label={t("sg.aria")} className="order-1 lg:sticky lg:top-6 lg:order-2">
          <SuggestionPanel suggestions={suggestions} />
        </aside>
      )}
      </div>

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.mode === "edit" ? t("dl.editTitle") : t("dl.add")}
        description={editing?.mode === "add" ? t("semester.name", { number: semesterNumber }) : undefined}
      >
        {editing?.mode === "add" && (
          <DeadlineForm
            initial={{ ...draftFrom(), due_date: date }}
            submitLabel={t("dl.add")}
            pendingLabel={t("common.adding")}
            onSubmit={(deadline) => mutate(() => createDeadlineAction({ semesterId, deadline }))}
            onDone={() => {
              setEditing(null);
              status.show(t("dl.added"));
            }}
            onCancel={() => setEditing(null)}
          />
        )}
        {editing?.mode === "edit" && (
          <DeadlineForm
            initial={draftFrom(editing.deadline)}
            submitLabel={t("common.saveChanges")}
            pendingLabel={t("common.saving")}
            onSubmit={(deadline) => mutate(() => updateDeadlineAction({ id: editing.deadline.id, deadline }))}
            onDone={() => {
              setEditing(null);
              status.show(t("common.changesSaved"));
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("dl.deleteTitle", { title: deleting?.title ?? "" })}
        description={t("sch.deleteBody")}
        confirmLabel={t("dl.deleteConfirm")}
        onConfirm={async () => {
          if (!deleting) return;
          const deadline = deleting;
          const result = await mutate(() => deleteDeadlineAction(deadline.id));
          if (!result.ok) return result.error ? tm(result.error) : t("dl.deleteFailed");
          status.show(t("dl.deleted"));
        }}
      />
    </>
  );
}
