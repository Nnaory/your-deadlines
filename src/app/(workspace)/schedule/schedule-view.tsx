"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { CalendarDays, ChevronLeft, FileUp, ChevronRight, MapPin, Pencil, Plus, Repeat, Trash2 } from "lucide-react";
import { LoaderBlock } from "@/components/ui/loader";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Course } from "@/lib/data/courses";
import { msg } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { addDays, addMonths, dayOfMonth, monthGridDays, startOfMonth, weekDays } from "@/lib/schedule/dates";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import { groupByDate, occurrencesInRange, shortTime, type Occurrence, type ScheduleEvent } from "@/lib/schedule/occurrences";
import type { FormResult } from "@/lib/validation/form-result";
import { CATEGORY_LABELS, type ScheduleDraft } from "@/lib/validation/schedule";
import { createScheduleAction, deleteScheduleAction, updateScheduleAction } from "./actions";
import { ScheduleForm } from "./schedule-form";
import { ScheduleImport } from "./schedule-import";

type Mode = "month" | "week";
type Side = "past" | "upcoming";
type Editing = { mode: "add"; date: string } | { mode: "edit"; event: ScheduleEvent } | null;

/** How far the side list looks back and ahead. Weekly events can repeat without an end. */
const LIST_DAYS = 30;
const SIDES: { value: Side; key: "sch.past" | "sch.upcoming" }[] = [
  { value: "past", key: "sch.past" },
  { value: "upcoming", key: "sch.upcoming" },
];

const CATEGORY_DOT: Record<ScheduleEvent["category"], string> = {
  class: "bg-accent",
  study: "bg-info",
  other: "bg-accent-secondary",
};

function draftFromEvent(event: ScheduleEvent): ScheduleDraft {
  return {
    course_id: event.course_id ?? "",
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

function emptyDraft(date: string, courseId: string): ScheduleDraft {
  return {
    course_id: courseId,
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

type ScheduleViewProps = {
  semesterId: string;
  semesterNumber: number;
  events: ScheduleEvent[];
  courses: Course[];
  initialCourse: string;
};

export function ScheduleView({ semesterId, semesterNumber, events: allEvents, courses, initialCourse }: ScheduleViewProps) {
  const { t, tp, tm, fmt } = useT();
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);
  const [mode, setMode] = useState<Mode>("month");
  const [anchorState, setAnchor] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [side, setSide] = useState<Side>("upcoming");
  const [courseFilter, setCourseFilter] = useState(initialCourse);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<ScheduleEvent | null>(null);
  const [importing, setImporting] = useState(false);
  const status = useStatusMessage();
  const serverUpdate = useServerUpdate(allEvents);
  const events = courseFilter ? allEvents.filter((event) => event.course_id === courseFilter) : allEvents;
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const tabRefs = useRef<Record<Side, HTMLButtonElement | null>>({ past: null, upcoming: null });

  const today = nowText?.slice(0, 10) ?? null;
  const time = nowText?.slice(11, 16) ?? null;
  const anchor = anchorState ?? today;

  async function mutate<T extends FormResult<string>>(action: () => Promise<T>): Promise<T> {
    const wait = serverUpdate.begin();
    const result = await action();
    if (result.ok) await wait();
    return result;
  }

  if (!today || !time || !anchor) {
    return <LoaderBlock className="h-96" />;
  }

  const days = mode === "month" ? monthGridDays(anchor) : weekDays(anchor);
  const byDate = groupByDate(occurrencesInRange(events, days[0], days[days.length - 1]));
  const inPeriod = (date: string) =>
    mode === "month" ? date.slice(0, 7) === anchor.slice(0, 7) : date >= days[0] && date <= days[days.length - 1];
  const periodLabel = mode === "month" ? fmt.monthYear(anchor) : fmt.weekRange(anchor);

  // Side list: time based, so it always answers "what is done and what is next".
  const ended = (o: Occurrence) => o.date < today || (o.date === today && o.event.end_time.slice(0, 5) <= time);
  const nearby = occurrencesInRange(events, addDays(today, -LIST_DAYS), addDays(today, LIST_DAYS));
  const pastItems = nearby.filter(ended).reverse();
  const upcomingItems = nearby.filter((o) => !ended(o));
  const sideItems = side === "past" ? pastItems : upcomingItems;
  const selectedItems = selected ? (groupByDate(occurrencesInRange(events, selected, selected)).get(selected) ?? []) : null;
  const listItems = selectedItems ?? sideItems;
  const listGroups = [...groupByDate(listItems).entries()];

  function step(direction: -1 | 1) {
    setAnchor(mode === "month" ? addMonths(anchor!, direction) : addDays(anchor!, direction * 7));
    setSelected(null);
  }

  function changeMode(next: Mode) {
    if (next === mode) return;
    const focus = selected ?? (anchor!.slice(0, 7) === today!.slice(0, 7) ? today! : anchor!);
    setAnchor(focus);
    setMode(next);
  }

  function chooseSide(next: Side, focus = false) {
    setSide(next);
    setSelected(null);
    if (focus) tabRefs.current[next]?.focus();
  }

  const addDate = selected ?? (inPeriod(today) ? today : startOfMonth(anchor));
  const addButton = (
    <button type="button" onClick={() => setEditing({ mode: "add", date: addDate })} className={buttonClasses("primary")}>
      <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
      {t("sch.addEvent")}
    </button>
  );

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        {/* Calendar, about two thirds */}
        <div className="min-w-0 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label={mode === "month" ? t("sch.prevMonth") : t("sch.prevWeek")}
                className={buttonClasses("secondary", "w-11 px-0")}
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label={mode === "month" ? t("sch.nextMonth") : t("sch.nextWeek")}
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
                {t("common.today")}
              </button>
            </div>

            <div role="group" aria-label={t("sch.calendarView")} className="flex rounded-lg border border-line bg-surface p-0.5">
              {(["month", "week"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={mode === option}
                  onClick={() => changeMode(option)}
                  className={`min-h-11 rounded-md px-4 text-sm font-medium capitalize transition-colors ${
                    mode === option ? "bg-accent text-accent-contrast" : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {t(option === "month" ? "sch.month" : "sch.week")}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setImporting(true)} className={buttonClasses("secondary")}>
                <FileUp aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {t("imp.button")}
              </button>
              {addButton}
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <h2 aria-live="polite" className="font-display text-2xl font-semibold">
              {periodLabel}
            </h2>
            {courses.length > 0 && (
              <div className="w-56 max-w-full">
                <Select label={t("sch.course")} value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
                  <option value="">{t("sch.allCourses")}</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} · {course.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="grid grid-cols-7 border-b border-line bg-surface-muted text-center text-xs font-semibold text-ink-secondary">
              {fmt.weekdays().map((label) => (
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
                const label = `${fmt.long(day)}, ${
                  dayEvents.length === 0 ? t("sch.noEvents") : tp("sch.eventCount", dayEvents.length)
                }${isToday ? `, ${t("sch.todaySuffix")}` : ""}`;
                const limit = mode === "month" ? 2 : 6;

                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelected(isSelected ? null : day)}
                    className={`flex flex-col items-center gap-1 border-b border-r border-line p-1 text-left transition-colors hover:bg-surface-muted sm:items-stretch sm:p-1.5 ${
                      mode === "month" ? "min-h-14 sm:min-h-24" : "min-h-20 sm:min-h-48"
                    } ${isSelected ? "bg-accent-soft" : ""} ${outside ? (isSelected ? "text-ink-secondary" : "text-ink-muted") : ""}`}
                  >
                    <span className="sr-only">{label}</span>
                    <span
                      aria-hidden="true"
                      className={`flex size-7 items-center justify-center self-center rounded-full font-mono text-sm sm:self-start ${
                        isToday ? "bg-accent text-accent-contrast" : ""
                      }`}
                    >
                      {dayOfMonth(day)}
                    </span>

                    {/* Small screens: dots only. The list carries the details. */}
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
                          <span className="hidden shrink-0 font-mono text-ink-secondary 2xl:inline">{shortTime(o.event.start_time)}</span>
                          <span className="truncate">{o.event.title}</span>
                        </span>
                      ))}
                      {dayEvents.length > limit && (
                        <span className="px-1 text-xs text-ink-secondary">{t("sch.more", { count: dayEvents.length - limit })}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <StatusMessage message={status.message} />
        </div>

        {/* Event list, about one third. Only this panel scrolls on large screens. */}
        <section
          aria-labelledby="schedule-list-title"
          className="flex min-w-0 flex-col rounded-xl border border-line bg-surface lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)]"
          onTouchStart={(e) => {
            touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          }}
          onTouchEnd={(e) => {
            const start = touchStart.current;
            touchStart.current = null;
            if (!start || selected) return;
            const dx = e.changedTouches[0].clientX - start.x;
            const dy = e.changedTouches[0].clientY - start.y;
            if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
            // Swipe right shows what is on the left (past); swipe left shows upcoming.
            chooseSide(dx > 0 ? "past" : "upcoming");
          }}
        >
          <div className="border-b border-line p-4">
            <h2 id="schedule-list-title" className="mb-3 font-display text-xl font-semibold">
              {selected ? fmt.long(selected) : t("sch.events")}
            </h2>
            {selected ? (
              <button type="button" onClick={() => setSelected(null)} className={buttonClasses("secondary", "w-full")}>
                {side === "past" ? t("sch.backPast") : t("sch.backUpcoming")}
              </button>
            ) : (
              <div
                role="tablist"
                aria-label={t("sch.whichAria")}
                className="grid grid-cols-2 rounded-lg border border-line bg-surface-muted p-0.5"
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") chooseSide("past", true);
                  if (e.key === "ArrowRight") chooseSide("upcoming", true);
                }}
              >
                {SIDES.map(({ value, key }) => (
                  <button
                    key={value}
                    ref={(el) => {
                      tabRefs.current[value] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`side-tab-${value}`}
                    aria-selected={side === value}
                    aria-controls="schedule-list-panel"
                    tabIndex={side === value ? 0 : -1}
                    onClick={() => chooseSide(value)}
                    className={`min-h-11 rounded-md text-sm font-medium transition-colors ${
                      side === value ? "bg-accent text-accent-contrast" : "text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {t(key)}
                    <span className="ml-1.5 font-mono text-xs">{value === "past" ? pastItems.length : upcomingItems.length}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            id="schedule-list-panel"
            role={selected ? undefined : "tabpanel"}
            aria-labelledby={selected ? undefined : `side-tab-${side}`}
            tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto p-4"
          >
            {allEvents.length === 0 ? (
              <EmptyState
                as="h3"
                title={t("sch.emptyTitle")}
                description={t("sch.emptyBody", { number: semesterNumber })}
                action={addButton}
              />
            ) : listItems.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-ink-secondary">
                <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
                {selected
                  ? t("sch.nothingDay")
                  : side === "past"
                    ? t("sch.nonePast", { days: LIST_DAYS })
                    : t("sch.noneUpcoming", { days: LIST_DAYS })}
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {listGroups.map(([date, items]) => (
                  <div key={date}>
                    {!selected && (
                      <h3 className="mb-1.5 text-sm font-semibold text-ink-secondary">
                        {fmt.relativeWeekday(date, today)}
                        <span className="font-mono font-normal"> · {fmt.dayMonthYear(date)}</span>
                      </h3>
                    )}
                    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface-raised">
                      {items.map((o) => (
                        <EventRow
                          key={`${o.event.id}-${o.date}`}
                          occurrence={o}
                          finished={ended(o)}
                          courseCode={o.event.course_id ? courseById.get(o.event.course_id)?.code : undefined}
                          onEdit={() => setEditing({ mode: "edit", event: o.event })}
                          onDelete={() => setDeleting(o.event)}
                        />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.mode === "edit" ? t("sch.editTitle") : t("sch.addEvent")}
        description={editing?.mode === "add" ? t("semester.name", { number: semesterNumber }) : undefined}
      >
        {editing?.mode === "add" && (
          <ScheduleForm
            courses={courses}
            initial={emptyDraft(editing.date, courseFilter)}
            submitLabel={t("sch.addEvent")}
            pendingLabel={t("common.adding")}
            onSubmit={(event) => mutate(() => createScheduleAction({ semesterId, event }))}
            onDone={() => {
              setEditing(null);
              status.show(t("sch.added"));
            }}
            onCancel={() => setEditing(null)}
          />
        )}
        {editing?.mode === "edit" && (
          <ScheduleForm
            courses={courses}
            initial={draftFromEvent(editing.event)}
            notice={editing.event.repeat === "weekly" ? msg("sch.weeklyNotice") : undefined}
            submitLabel={t("common.saveChanges")}
            pendingLabel={t("common.saving")}
            onSubmit={(event) => mutate(() => updateScheduleAction({ id: editing.event.id, event }))}
            onDone={() => {
              setEditing(null);
              status.show(t("common.changesSaved"));
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ScheduleImport
        open={importing}
        onClose={() => setImporting(false)}
        semesterId={semesterId}
        courses={courses}
        existing={allEvents}
        onImported={(count) => {
          setImporting(false);
          status.show(tp("imp.done", count));
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("sch.deleteTitle", { title: deleting?.title ?? "" })}
        description={deleting?.repeat === "weekly" ? t("sch.deleteBodyWeekly") : t("sch.deleteBody")}
        confirmLabel={t("sch.deleteConfirm")}
        onConfirm={async () => {
          if (!deleting) return;
          const event = deleting;
          const result = await mutate(() => deleteScheduleAction(event.id));
          if (!result.ok) return result.error ? tm(result.error) : t("sch.deleteFailed");
          status.show(t("sch.deleted"));
        }}
      />
    </>
  );
}

function EventRow({
  occurrence,
  finished,
  courseCode,
  onEdit,
  onDelete,
}: {
  occurrence: Occurrence;
  finished: boolean;
  courseCode?: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useT();
  const { event } = occurrence;
  return (
    <li className="flex items-center gap-1 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="font-mono text-sm text-ink-secondary">
          {shortTime(event.start_time)}
          <span aria-hidden="true">–</span>
          <span className="sr-only"> {t("sch.to")} </span>
          {shortTime(event.end_time)}
          {finished && <span className="ml-2 font-sans text-xs">{t("sch.finished")}</span>}
        </p>
        <p className={`font-medium ${finished ? "text-ink-secondary" : ""}`}>{event.title}</p>
        <p className="flex flex-wrap items-center gap-x-3 text-sm text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-2 rounded-full ${CATEGORY_DOT[event.category]}`} />
            {t(CATEGORY_LABELS[event.category])}
          </span>
          {courseCode && <span className="font-mono">{courseCode}</span>}
          {event.location && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">{event.location}</span>
            </span>
          )}
          {event.repeat === "weekly" && (
            <span className="inline-flex items-center gap-1">
              <Repeat aria-hidden="true" className="size-3.5" />
              {t("sch.weekly")}
            </span>
          )}
        </p>
      </div>
      <div className="flex shrink-0 flex-col">
        <button type="button" onClick={onEdit} aria-label={t("sch.editAria", { title: event.title })} className={buttonClasses("ghost", "px-3")}>
          <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={t("sch.deleteAria", { title: event.title })}
          className={buttonClasses("ghost", "px-3 hover:text-danger")}
        >
          <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </button>
      </div>
    </li>
  );
}
