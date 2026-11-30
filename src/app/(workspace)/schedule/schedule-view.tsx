"use client";

import { useState, useSyncExternalStore } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, Pencil, Plus, Repeat, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import {
  WEEKDAY_LABELS,
  addDays,
  addMonths,
  dayOfMonth,
  formatLongDate,
  formatMonthYear,
  formatWeekRange,
  formatWeekday,
  monthGridDays,
  startOfMonth,
  weekDays,
} from "@/lib/schedule/dates";
import { groupByDate, occurrencesInRange, shortTime, type Occurrence, type ScheduleEvent } from "@/lib/schedule/occurrences";
import type { FormResult } from "@/lib/validation/form-result";
import { CATEGORY_LABELS, type ScheduleDraft } from "@/lib/validation/schedule";
import { createScheduleAction, deleteScheduleAction, updateScheduleAction } from "./actions";
import { ScheduleForm } from "./schedule-form";

type Mode = "month" | "week";
type Editing = { mode: "add"; date: string } | { mode: "edit"; event: ScheduleEvent } | null;

const CATEGORY_DOT: Record<ScheduleEvent["category"], string> = {
  class: "bg-accent",
  study: "bg-info",
  other: "bg-accent-secondary",
};

/** Today's date on the user's device. The server render gets null, so nothing mismatches. */
function localToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
const subscribeNever = () => () => {};

function draftFromEvent(event: ScheduleEvent): ScheduleDraft {
  return {
    title: event.title,
    category: event.category,
    date: event.date,
    start_time: shortTime(event.start_time),
    end_time: shortTime(event.end_time),
    location: event.location ?? "",
    notes: event.notes ?? "",
    repeat: event.repeat,
    repeat_until: event.repeat_until ?? "",
  };
}

function emptyDraft(date: string): ScheduleDraft {
  return {
    title: "",
    category: "class",
    date,
    start_time: "08:00",
    end_time: "09:40",
    location: "",
    notes: "",
    repeat: "none",
    repeat_until: "",
  };
}

type ScheduleViewProps = { semesterId: string; semesterNumber: number; events: ScheduleEvent[] };

export function ScheduleView({ semesterId, semesterNumber, events }: ScheduleViewProps) {
  const today = useSyncExternalStore(subscribeNever, localToday, () => null);
  const [mode, setMode] = useState<Mode>("month");
  const [anchorState, setAnchor] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<ScheduleEvent | null>(null);
  const status = useStatusMessage();
  const serverUpdate = useServerUpdate(events);

  const anchor = anchorState ?? today;

  async function mutate<T extends FormResult<string>>(action: () => Promise<T>): Promise<T> {
    const wait = serverUpdate.begin();
    const result = await action();
    if (result.ok) await wait();
    return result;
  }

  if (!today || !anchor) {
    return <div aria-hidden="true" className="h-96 animate-pulse rounded-xl border border-line bg-surface" />;
  }

  const days = mode === "month" ? monthGridDays(anchor) : weekDays(anchor);
  const rangeFrom = days[0];
  const rangeTo = days[days.length - 1];
  const occurrences = occurrencesInRange(events, rangeFrom, rangeTo);
  const byDate = groupByDate(occurrences);

  const inPeriod = (date: string) =>
    mode === "month" ? date.slice(0, 7) === anchor.slice(0, 7) : date >= rangeFrom && date <= rangeTo;
  const periodOccurrences = occurrences.filter((o) => inPeriod(o.date));
  const periodLabel = mode === "month" ? formatMonthYear(anchor) : formatWeekRange(anchor);

  function step(direction: -1 | 1) {
    setAnchor(mode === "month" ? addMonths(anchor!, direction) : addDays(anchor!, direction * 7));
    setSelected(null);
  }

  function changeMode(next: Mode) {
    if (next === mode) return;
    // Keep the user's place: the selected day, else today when it is in view, else the anchor.
    const focus = selected ?? (anchor!.slice(0, 7) === today!.slice(0, 7) ? today! : anchor!);
    setAnchor(focus);
    setMode(next);
  }

  const addDate = selected ?? (inPeriod(today) ? today : startOfMonth(anchor));
  const visible = selected ? periodOccurrences.filter((o) => o.date === selected) : periodOccurrences;
  const visibleByDate = [...groupByDate(visible).entries()];

  const addButton = (
    <button type="button" onClick={() => setEditing({ mode: "add", date: addDate })} className={buttonClasses("primary")}>
      <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
      Add event
    </button>
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={mode === "month" ? "Previous month" : "Previous week"}
            className={buttonClasses("secondary", "w-11 px-0")}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={mode === "month" ? "Next month" : "Next week"}
            className={buttonClasses("secondary", "w-11 px-0")}
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAnchor(today);
              setSelected(null);
            }}
            className={buttonClasses("ghost")}
          >
            Today
          </button>
        </div>

        <div role="group" aria-label="Calendar view" className="flex rounded-lg border border-line bg-surface p-0.5">
          {(["month", "week"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={mode === option}
              onClick={() => changeMode(option)}
              className={`min-h-10 rounded-md px-4 text-sm font-medium capitalize transition-colors ${
                mode === option ? "bg-accent text-accent-contrast" : "text-ink-secondary hover:text-ink"
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        {addButton}
      </div>

      <h2 aria-live="polite" className="mb-3 font-display text-2xl font-semibold">
        {periodLabel}
      </h2>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="grid grid-cols-7 border-b border-line bg-surface-muted text-center text-xs font-semibold text-ink-secondary">
          {WEEKDAY_LABELS.map((label) => (
            <div key={label} className="py-2">
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day) => {
            const dayEvents = byDate.get(day) ?? [];
            const outside = mode === "month" && !inPeriod(day);
            const isToday = day === today;
            const isSelected = day === selected;
            const label = `${formatLongDate(day)}, ${
              dayEvents.length === 0 ? "no events" : `${dayEvents.length} ${dayEvents.length === 1 ? "event" : "events"}`
            }${isToday ? ", today" : ""}`;
            const limit = mode === "month" ? 2 : 6;

            return (
              <button
                key={day}
                type="button"
                aria-label={label}
                aria-pressed={isSelected}
                onClick={() => setSelected(isSelected ? null : day)}
                className={`flex flex-col items-center gap-1 border-b border-r border-line p-1 text-left transition-colors hover:bg-surface-muted sm:items-stretch sm:p-1.5 ${
                  mode === "month" ? "min-h-14 sm:min-h-24" : "min-h-20 sm:min-h-48"
                } ${isSelected ? "bg-accent-soft" : ""} ${outside ? "text-ink-muted" : ""}`}
              >
                <span
                  className={`flex size-7 items-center justify-center self-center rounded-full font-mono text-sm sm:self-start ${
                    isToday ? "bg-accent text-accent-contrast" : ""
                  }`}
                >
                  {dayOfMonth(day)}
                </span>

                {/* Small screens: dots only. The list below carries the details. */}
                <span aria-hidden="true" className="flex gap-0.5 sm:hidden">
                  {dayEvents.slice(0, 3).map((o, i) => (
                    <span key={i} className={`size-1.5 rounded-full ${CATEGORY_DOT[o.event.category]}`} />
                  ))}
                </span>

                <span aria-hidden="true" className="hidden min-w-0 flex-col gap-0.5 sm:flex">
                  {dayEvents.slice(0, limit).map((o) => (
                    <span
                      key={o.event.id}
                      className="flex min-w-0 items-center gap-1 rounded bg-surface-raised px-1 py-0.5 text-xs"
                    >
                      <span className={`size-1.5 shrink-0 rounded-full ${CATEGORY_DOT[o.event.category]}`} />
                      <span className="shrink-0 font-mono text-ink-secondary">{shortTime(o.event.start_time)}</span>
                      <span className="truncate">{o.event.title}</span>
                    </span>
                  ))}
                  {dayEvents.length > limit && (
                    <span className="px-1 text-xs text-ink-secondary">+{dayEvents.length - limit} more</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <StatusMessage message={status.message} />

      <section aria-labelledby="schedule-list-title" className="mt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="schedule-list-title" className="font-display text-xl font-semibold">
            {selected ? formatLongDate(selected) : `Events, ${periodLabel}`}
          </h2>
          {selected && (
            <button type="button" onClick={() => setSelected(null)} className={buttonClasses("ghost", "text-accent")}>
              Show whole {mode}
            </button>
          )}
        </div>

        {visible.length === 0 ? (
          events.length === 0 ? (
            <EmptyState
              as="h3"
              title="No events yet."
              description={`Add classes, study sessions, and other plans for Semester ${semesterNumber}.`}
              action={addButton}
            />
          ) : (
            <p className="flex items-center gap-2 rounded-xl border border-dashed border-line-strong bg-surface px-4 py-6 text-sm text-ink-secondary">
              <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
              {selected ? "Nothing planned for this day." : `Nothing planned for this ${mode}.`}
            </p>
          )
        ) : (
          <div className="flex flex-col gap-4">
            {visibleByDate.map(([date, items]) => (
              <div key={date}>
                {!selected && (
                  <h3 className="mb-1.5 text-sm font-semibold text-ink-secondary">
                    {formatWeekday(date)}, {formatLongDate(date).split(", ")[1]}
                  </h3>
                )}
                <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                  {items.map((o) => (
                    <EventRow
                      key={`${o.event.id}-${o.date}`}
                      occurrence={o}
                      onEdit={() => setEditing({ mode: "edit", event: o.event })}
                      onDelete={() => setDeleting(o.event)}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.mode === "edit" ? "Edit event" : "Add event"}
        description={editing?.mode === "add" ? `Semester ${semesterNumber}` : undefined}
      >
        {editing?.mode === "add" && (
          <ScheduleForm
            initial={emptyDraft(editing.date)}
            submitLabel="Add event"
            pendingLabel="Adding…"
            onSubmit={(event) => mutate(() => createScheduleAction({ semesterId, event }))}
            onDone={() => {
              setEditing(null);
              status.show("Event added.");
            }}
            onCancel={() => setEditing(null)}
          />
        )}
        {editing?.mode === "edit" && (
          <ScheduleForm
            initial={draftFromEvent(editing.event)}
            notice={editing.event.repeat === "weekly" ? "Changes apply to every week of this event." : undefined}
            submitLabel="Save changes"
            pendingLabel="Saving…"
            onSubmit={(event) => mutate(() => updateScheduleAction({ id: editing.event.id, event }))}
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
        title={`Delete ${deleting?.title ?? "event"}?`}
        description={
          deleting?.repeat === "weekly"
            ? "Every week of this event is deleted. This can’t be undone."
            : "This can’t be undone."
        }
        confirmLabel="Delete event"
        onConfirm={async () => {
          if (!deleting) return;
          const event = deleting;
          const result = await mutate(() => deleteScheduleAction(event.id));
          if (!result.ok) return result.error ?? "Couldn’t delete the event.";
          status.show("Event deleted.");
        }}
      />
    </>
  );
}

function EventRow({
  occurrence,
  onEdit,
  onDelete,
}: {
  occurrence: Occurrence;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { event } = occurrence;
  return (
    <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
      <div className="w-24 shrink-0 font-mono text-sm text-ink-secondary">
        {shortTime(event.start_time)}
        <span aria-hidden="true">–</span>
        <span className="sr-only"> to </span>
        {shortTime(event.end_time)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{event.title}</p>
        <p className="flex flex-wrap items-center gap-x-3 text-sm text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-2 rounded-full ${CATEGORY_DOT[event.category]}`} />
            {CATEGORY_LABELS[event.category]}
          </span>
          {event.location && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">{event.location}</span>
            </span>
          )}
          {event.repeat === "weekly" && (
            <span className="inline-flex items-center gap-1">
              <Repeat aria-hidden="true" className="size-3.5" />
              Weekly
            </span>
          )}
        </p>
      </div>
      <button type="button" onClick={onEdit} aria-label={`Edit ${event.title}`} className={buttonClasses("ghost", "px-3")}>
        <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${event.title}`}
        className={buttonClasses("ghost", "px-3 hover:text-danger")}
      >
        <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </button>
    </li>
  );
}
