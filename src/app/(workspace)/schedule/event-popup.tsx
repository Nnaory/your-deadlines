"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ClipboardCheck, MapPin, Pencil, Plus, Repeat, Trash2, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Course } from "@/lib/data/courses";
import type { Meeting } from "@/lib/data/meetings";
import { msg, type Msg } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { shortTime, type ScheduleEvent } from "@/lib/schedule/occurrences";
import {
  canRecordNow,
  checkState,
  defaultMeetingId,
  findCheck,
  isClassWithCourse,
  meetingTakenBy,
  type ScheduleCheck,
} from "@/lib/schedule/presence";
import { FILE_CATEGORIES, FILE_CATEGORY_LABELS } from "@/lib/validation/file";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";
import { PRESENCE_MAX_FILES, type PresenceFileDraft } from "@/lib/validation/presence";
import { CATEGORY_LABELS, type ScheduleDraft } from "@/lib/validation/schedule";
import { recordClassAttendanceAction, removeClassCheckAction, updateScheduleAction } from "./actions";
import { ScheduleForm } from "./schedule-form";

export type Panel = "edit" | "attendance";
/** What the popup shows: one day of one event, and optionally a panel beside it. */
export type PopupTarget = { event: ScheduleEvent; date: string; panel: Panel | null };

export function draftFromEvent(event: ScheduleEvent): ScheduleDraft {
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

type EventPopupProps = {
  target: PopupTarget | null;
  onClose: () => void;
  /** Called with a short text after a save, shown by the page once the popup is closed. */
  onStatus: (text: string) => void;
  events: ScheduleEvent[];
  courses: Course[];
  meetings: Meeting[];
  checks: ScheduleCheck[];
  /** The user's local date and time ("YYYY-MM-DD", "HH:MM"). */
  now: { date: string; time: string };
};

/**
 * Detail of one day of an event, with an Edit and (for classes) an Attendance panel.
 * Large screens: the detail moves to the left and the panel opens on its right.
 * Small screens: the panel replaces the detail, with a Back button.
 * One native <dialog>: focus trap, inert page. Escape closes the panel first, then the detail.
 * docs/V1_2_PLAN.md section 4.4.
 */
export function EventPopup(props: EventPopupProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = props.target !== null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    // Next.js keeps a hidden copy of the previous page; a modal left open there would block every page.
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={props.target?.event.title}
      onClose={(e) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
      className="m-auto max-h-[92dvh] w-full max-w-md overflow-hidden rounded-xl border border-line bg-surface-raised p-0 text-ink shadow-xl backdrop:bg-(--overlay) max-sm:mb-0 max-sm:max-w-none max-sm:rounded-b-none lg:mt-[8vh] lg:mb-auto lg:max-h-[84dvh] lg:w-[26rem] lg:max-w-[calc(100vw-2rem)] lg:transition-[width] lg:duration-300 lg:ease-out lg:has-[[data-panel]]:w-[56rem]"
    >
      {props.target && <PopupBody key={`${props.target.event.id}-${props.target.date}`} {...props} target={props.target} dialogRef={ref} />}
    </dialog>
  );
}

function PopupBody({
  target,
  onClose,
  onStatus,
  events,
  courses,
  meetings,
  checks,
  now,
  dialogRef,
}: EventPopupProps & { target: PopupTarget; dialogRef: React.RefObject<HTMLDialogElement | null> }) {
  const { t, fmt } = useT();
  const { event, date } = target;
  const [panel, setPanel] = useState<Panel | null>(target.panel);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const course = event.course_id ? courses.find((c) => c.id === event.course_id) : undefined;
  const check = findCheck(checks, event.id, date);
  const state = checkState(check, meetings);
  const isClass = event.category === "class";

  // Move focus to the heading of what just appeared (the panel, or the detail when the panel closes).
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current && panel === null) {
      firstRender.current = false;
      return; // the dialog focuses its first button by itself
    }
    firstRender.current = false;
    // preventScroll: the popup is still widening, and a scroll here would make the detail jump sideways.
    (panel ? panelHeading : detailHeading).current?.focus({ preventScroll: true });
  }, [panel]);

  // Escape closes the panel first.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onCancel = (e: Event) => {
      if (panel) {
        e.preventDefault();
        setPanel(null);
      }
    };
    dialog.addEventListener("cancel", onCancel);
    return () => dialog.removeEventListener("cancel", onCancel);
  }, [panel, dialogRef]);

  const finish = (text: string) => {
    onClose();
    onStatus(text);
  };

  const stateLabel =
    state === "present" ? t("pr.stateAttended") : state === "absent" ? t("pr.stateAbsent") : state === "checked" ? t("pr.stateChecked") : t("pr.stateNone");

  return (
    <div {...(panel ? { "data-panel": panel } : {})} className={`max-h-[92dvh] lg:flex lg:max-h-[84dvh] lg:items-stretch ${panel ? "lg:w-[56rem]" : ""}`}>
      {/* Detail. On small screens it is hidden while a panel is open. */}
      <section aria-labelledby={titleId} className={`max-h-[92dvh] overflow-y-auto p-6 lg:max-h-[84dvh] lg:w-[26rem] lg:shrink-0 ${panel ? "max-lg:hidden lg:border-r lg:border-line" : ""}`}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id={titleId} ref={detailHeading} tabIndex={-1} className="font-display text-2xl leading-tight font-semibold outline-none">
            {event.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="-mt-1 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-muted hover:text-ink"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-ink-secondary">{t("ev.date")}</dt>
          <dd className="font-mono">{fmt.long(date)}</dd>
          <dt className="text-ink-secondary">{t("ev.time")}</dt>
          <dd className="font-mono">
            {shortTime(event.start_time)}
            <span aria-hidden="true">–</span>
            <span className="sr-only"> {t("sch.to")} </span>
            {shortTime(event.end_time)}
            {event.repeat === "weekly" && (
              <span className="ml-2 inline-flex items-center gap-1 font-sans text-ink-secondary">
                <Repeat aria-hidden="true" className="size-3.5" />
                {t("sch.weekly")}
              </span>
            )}
          </dd>
          <dt className="text-ink-secondary">{t("ev.category")}</dt>
          <dd>{t(CATEGORY_LABELS[event.category])}</dd>
          {course && (
            <>
              <dt className="text-ink-secondary">{t("ev.course")}</dt>
              <dd>
                <span className="font-mono">{course.code}</span> · {course.name}
              </dd>
            </>
          )}
          {event.location && (
            <>
              <dt className="text-ink-secondary">{t("ev.location")}</dt>
              <dd className="inline-flex items-center gap-1">
                <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                {event.location}
              </dd>
            </>
          )}
          {isClass && (
            <>
              <dt className="text-ink-secondary">{t("ev.state")}</dt>
              <dd>
                <CheckBadge state={state} label={stateLabel} />
              </dd>
            </>
          )}
          {event.notes && (
            <>
              <dt className="text-ink-secondary">{t("ev.notes")}</dt>
              <dd className="break-words whitespace-pre-wrap">{event.notes}</dd>
            </>
          )}
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" aria-pressed={panel === "edit"} onClick={() => setPanel("edit")} className={buttonClasses(panel === "edit" ? "primary" : "secondary")}>
            <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t("ev.edit")}
          </button>
          {isClass && (
            <button
              type="button"
              aria-pressed={panel === "attendance"}
              onClick={() => setPanel("attendance")}
              className={buttonClasses(panel === "attendance" ? "primary" : "secondary")}
            >
              <ClipboardCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("ev.attendance")}
            </button>
          )}
        </div>
      </section>

      {panel && (
        <section
          aria-labelledby={`${titleId}-panel`}
          className="ev-panel-in max-h-[92dvh] overflow-y-auto p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:max-h-[84dvh] lg:w-[30rem] lg:shrink-0"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <button type="button" onClick={() => setPanel(null)} className={buttonClasses("ghost", "-ml-3 mb-1 lg:hidden")}>
                <ArrowLeft aria-hidden="true" className="size-4" />
                {t("ev.back")}
              </button>
              <h2 id={`${titleId}-panel`} ref={panelHeading} tabIndex={-1} className="font-display text-2xl leading-tight font-semibold outline-none">
                {panel === "edit" ? t("sch.editTitle") : check ? t("pr.editTitle") : t("pr.title")}
              </h2>
              {panel === "attendance" && (
                <p className="mt-1 text-sm text-ink-secondary">
                  {event.title}
                  {course && (
                    <>
                      {" · "}
                      <span className="font-mono">{course.code}</span>
                    </>
                  )}
                  {" · "}
                  <span className="font-mono">{fmt.long(date)}</span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPanel(null)}
              aria-label={t("ev.closePanel")}
              className="-mt-1 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-muted hover:text-ink max-lg:hidden"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>

          {panel === "edit" ? (
            <EditPanel event={event} events={events} courses={courses} onDone={() => finish(t("common.changesSaved"))} onCancel={() => setPanel(null)} />
          ) : (
            <PresencePanel
              event={event}
              date={date}
              meetings={meetings}
              checks={checks}
              check={check}
              now={now}
              onEditEvent={() => setPanel("edit")}
              onDone={finish}
              onCancel={() => setPanel(null)}
            />
          )}
        </section>
      )}
    </div>
  );
}

/** The check state in words, with an icon: never color alone. */
export function CheckBadge({ state, label, compact = false }: { state: ReturnType<typeof checkState>; label: string; compact?: boolean }) {
  if (state === null) return <span className="text-ink-secondary">{label}</span>;
  const Icon = state === "absent" ? X : Check;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold ${compact ? "px-2 py-0 text-xs" : "px-2.5 py-0.5 text-xs"} ${
        state === "absent" ? "border-danger text-danger" : "border-success text-success"
      }`}
    >
      <Icon aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
      {label}
    </span>
  );
}

function EditPanel({
  event,
  events,
  courses,
  onDone,
  onCancel,
}: {
  event: ScheduleEvent;
  events: ScheduleEvent[];
  courses: Course[];
  onDone: () => void;
  onCancel: () => void;
}) {
  const { t } = useT();
  const serverUpdate = useServerUpdate(events);
  return (
    <ScheduleForm
      courses={courses}
      initial={draftFromEvent(event)}
      notice={event.repeat === "weekly" ? msg("sch.weeklyNotice") : undefined}
      submitLabel={t("common.saveChanges")}
      pendingLabel={t("common.saving")}
      onSubmit={async (draft) => {
        const wait = serverUpdate.begin();
        const result = await updateScheduleAction({ id: event.id, event: draft });
        if (result.ok) await wait();
        return result;
      }}
      onDone={onDone}
      onCancel={onCancel}
    />
  );
}

const emptyRow = (): PresenceFileDraft => ({ category: "material", title: "", url: "" });

function PresencePanel({
  event,
  date,
  meetings,
  checks,
  check,
  now,
  onEditEvent,
  onDone,
  onCancel,
}: {
  event: ScheduleEvent;
  date: string;
  meetings: Meeting[];
  checks: ScheduleCheck[];
  check: ScheduleCheck | undefined;
  now: { date: string; time: string };
  onEditEvent: () => void;
  onDone: (text: string) => void;
  onCancel: () => void;
}) {
  const { t, tm, fmt } = useT();
  const serverUpdate = useServerUpdate(checks);
  const own = event.course_id ? meetings.filter((m) => m.course_id === event.course_id).sort((a, b) => a.number - b.number) : [];
  const initialMeeting = event.course_id ? defaultMeetingId(meetings, event.course_id, date, checks, check) : null;
  const initialStatus = check?.meeting_id ? (meetings.find((m) => m.id === check.meeting_id)?.attendance ?? "") : "";
  const [meetingId, setMeetingId] = useState(initialMeeting ?? "");
  const [status, setStatus] = useState<string>(initialStatus);
  const [rows, setRows] = useState<PresenceFileDraft[]>([]);
  const [errors, setErrors] = useState<Record<string, Msg>>({});
  const [formError, setFormError] = useState<Msg>();
  const [pending, startTransition] = useTransition();
  const statusName = useId();

  if (!isClassWithCourse(event)) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm">{t("pr.noCourse")}</p>
        <button type="button" onClick={onEditEvent} className={buttonClasses("secondary")}>
          <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {t("pr.editEvent")}
        </button>
      </div>
    );
  }
  if (!canRecordNow(event, date, now)) {
    return <p className="text-sm">{t("pr.notStarted", { time: shortTime(event.start_time) })}</p>;
  }
  if (own.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm">{t("pr.noMeetings")}</p>
        <Link href={`/attendance#course-${event.course_id}`} className={buttonClasses("secondary")}>
          {t("pr.goAttendance")}
        </Link>
      </div>
    );
  }

  const taken = meetingId ? meetingTakenBy(checks, meetingId, event.id, date) : undefined;
  const takenMeeting = taken ? own.find((m) => m.id === meetingId) : undefined;

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (pending || taken) return;
    setFormError(undefined);
    startTransition(async () => {
      try {
        const wait = serverUpdate.begin();
        const result: FormResult = await recordClassAttendanceAction({ scheduleId: event.id, date, draft: { meeting_id: meetingId, status, files: rows } });
        if (!result.ok) {
          setErrors((result.fieldErrors ?? {}) as Record<string, Msg>);
          setFormError(result.error);
          return;
        }
        await wait();
        onDone(t("pr.saved"));
      } catch {
        setFormError(UNEXPECTED_ERROR);
      }
    });
  }

  function removeCheck() {
    if (pending) return;
    setFormError(undefined);
    startTransition(async () => {
      try {
        const wait = serverUpdate.begin();
        const result = await removeClassCheckAction({ scheduleId: event.id, date });
        if (!result.ok) {
          setFormError(result.error ?? msg("pr.errRemove"));
          return;
        }
        await wait();
        onDone(t("pr.removed"));
      } catch {
        setFormError(msg("pr.errRemove"));
      }
    });
  }

  const setRow = (i: number, patch: Partial<PresenceFileDraft>) => setRows((list) => list.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-5">
      {/* A day that already passed can still be recorded (the student may have been busy); a checked day can be changed. */}
      {check ? (
        <p className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">
          {t("pr.editing")}{" "}
          <Link href={`/files/${event.course_id}`} className="font-medium text-accent underline">
            {t("pr.openFiles")}
          </Link>
        </p>
      ) : (
        date < now.date && <p className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">{t("pr.late", { date: fmt.long(date) })}</p>
      )}
      <fieldset aria-describedby={errors.status ? `${statusName}-error` : undefined}>
        <legend className="mb-2 text-sm font-medium">{t("pr.status")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["present", "absent"] as const).map((value) => {
            const Icon = value === "present" ? Check : X;
            const chosen = status === value;
            return (
              <label
                key={value}
                className={`flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 px-3 font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--focus-ring) ${
                  chosen
                    ? value === "present"
                      ? "border-success bg-success text-accent-contrast"
                      : "border-danger bg-danger text-accent-contrast"
                    : "border-line-input hover:border-ink-secondary"
                }`}
              >
                <input type="radio" name={statusName} value={value} checked={chosen} onChange={() => setStatus(value)} className="sr-only" disabled={pending} />
                <Icon aria-hidden="true" className="size-5" strokeWidth={2.5} />
                {t(value === "present" ? "attendance.present" : "attendance.absent")}
              </label>
            );
          })}
        </div>
        {errors.status && (
          <p id={`${statusName}-error`} className="mt-1 text-xs text-danger">
            {tm(errors.status)}
          </p>
        )}
      </fieldset>

      <div>
        <Select
          label={t("pr.meeting")}
          value={meetingId}
          onChange={(e) => setMeetingId(e.target.value)}
          error={tm(errors.meeting_id)}
          disabled={pending}
        >
          {!meetingId && <option value="">—</option>}
          {own.map((m) => {
            const other = meetingTakenBy(checks, m.id, event.id, date);
            const extra = [m.date ? t("pr.optDate", { date: fmt.dayMonthYear(m.date) }) : "", other ? t("pr.optTaken") : ""].filter(Boolean).join(", ");
            return (
              <option key={m.id} value={m.id}>
                {t("pr.meetingOption", { number: m.number })}
                {extra ? ` (${extra})` : ""}
              </option>
            );
          })}
        </Select>
        {taken && takenMeeting && (
          <p role="alert" className="mt-1 text-sm text-danger">
            {t("pr.meetingTaken", { number: takenMeeting.number, date: fmt.dayMonthYear(taken.occurrence_date) })}
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium">{t("pr.files")}</legend>
        <p className="-mt-1 text-xs text-ink-muted">{t("pr.filesHelp")}</p>
        {rows.map((row, i) => (
          <fieldset key={i} className="rounded-lg border border-line p-3">
            <legend className="px-1 text-xs font-semibold text-ink-secondary">{t("pr.linkN", { n: i + 1 })}</legend>
            <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
              <Select label={t("pr.linkCategory")} value={row.category} onChange={(e) => setRow(i, { category: e.target.value })} error={tm(errors[`file${i}.category`])} disabled={pending}>
                {FILE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t(FILE_CATEGORY_LABELS[c])}
                  </option>
                ))}
              </Select>
              <Field label={t("pr.linkTitle")} value={row.title} onChange={(e) => setRow(i, { title: e.target.value })} error={tm(errors[`file${i}.title`])} disabled={pending} />
            </div>
            <div className="mt-3 flex items-end gap-2">
              <Field
                className="min-w-0 flex-1"
                label={t("pr.linkUrl")}
                type="url"
                inputMode="url"
                value={row.url}
                onChange={(e) => setRow(i, { url: e.target.value })}
                error={tm(errors[`file${i}.url`])}
                disabled={pending}
              />
              <button
                type="button"
                onClick={() => setRows((list) => list.filter((_, j) => j !== i))}
                aria-label={t("pr.removeLink", { n: i + 1 })}
                className={buttonClasses("ghost", "px-3 hover:text-danger")}
                disabled={pending}
              >
                <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </button>
            </div>
          </fieldset>
        ))}
        {errors.files && <p className="text-xs text-danger">{tm(errors.files)}</p>}
        {rows.length < PRESENCE_MAX_FILES && (
          <button type="button" onClick={() => setRows((list) => [...list, emptyRow()])} className={buttonClasses("secondary", "self-start")} disabled={pending}>
            <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t("pr.addLink")}
          </button>
        )}
      </fieldset>

      {formError && (
        <p role="alert" className="text-sm text-danger">
          {tm(formError)}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:flex-wrap sm:justify-end">
        <button type="button" onClick={onCancel} disabled={pending} className={buttonClasses("secondary")}>
          {t("common.cancel")}
        </button>
        {check && (
          <button type="button" onClick={removeCheck} disabled={pending} className={buttonClasses("secondary", "border-danger text-danger")}>
            {t("pr.removeCheck")}
          </button>
        )}
        <button type="submit" disabled={pending || !!taken} className={buttonClasses("primary")}>
          {pending ? t("pr.saving") : check ? t("common.saveChanges") : t("pr.save")}
        </button>
      </div>
    </form>
  );
}
