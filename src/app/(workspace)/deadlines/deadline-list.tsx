"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Clock, Pencil, Plus, Trash2 } from "lucide-react";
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

const GROUPS: { key: DeadlineGroupKey; title: MessageKey; empty: MessageKey }[] = [
  { key: "overdue", title: "dl.group.overdue", empty: "dl.empty.overdue" },
  { key: "today", title: "dl.group.today", empty: "dl.empty.today" },
  { key: "upcoming", title: "dl.group.upcoming", empty: "dl.empty.upcoming" },
  { key: "completed", title: "dl.group.completed", empty: "dl.empty.completed" },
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
        <p className="text-sm text-ink-secondary">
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
        <p role="alert" className="mb-3 text-sm text-danger">
          {tm(toggleError)}
        </p>
      )}

      {deadlines.length === 0 ? (
        <EmptyState
          title={t("dl.emptyTitle")}
          description={t("dl.emptyBody", { number: semesterNumber })}
          action={addButton}
        />
      ) : (
        <div className="flex flex-col gap-6">
          {GROUPS.map(({ key, title, empty }) => {
            const items = groups[key];
            return (
              <section key={key} aria-labelledby={`group-${key}`}>
                <h2 id={`group-${key}`} className="mb-2 flex items-baseline gap-2 font-display text-xl font-semibold">
                  <span className={key === "overdue" && items.length > 0 ? "text-danger" : ""}>{t(title)}</span>
                  <span className="font-mono text-sm font-normal text-ink-secondary">{items.length}</span>
                </h2>
                {items.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-4 text-sm text-ink-secondary">
                    {t(empty)}
                  </p>
                ) : (
                  <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                    {items.map((deadline) => (
                      <li key={deadline.id} className="flex items-center gap-1 px-2 py-1 sm:px-3">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={deadline.is_done}
                          aria-label={t(deadline.is_done ? "dl.markUndone" : "dl.markDone", { title: deadline.title })}
                          disabled={toggling === deadline.id}
                          onClick={() => toggle(deadline)}
                          className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-surface-muted disabled:cursor-wait disabled:text-ink-disabled"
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
                              <span className="font-mono">{fmt.long(deadline.due_date)}</span>
                              {deadline.due_time && (
                                <span className="font-mono"> {deadline.due_time.slice(0, 5)}</span>
                              )}
                            </span>
                            <span className={`font-mono ${deadline.priority === "high" && !deadline.is_done ? "font-medium text-danger" : ""}`}>
                              {t("dl.priorityText", { priority: t(PRIORITY_LABELS[deadline.priority]) })}
                            </span>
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
