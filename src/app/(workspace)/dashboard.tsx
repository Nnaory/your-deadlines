"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, ClipboardCheck, Clock, MapPin, Repeat } from "lucide-react";
import { CourseQuickPanel } from "@/components/course/course-quick-panel";
import { LoaderBlock } from "@/components/ui/loader";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { PomodoroTimer } from "@/components/pomodoro/pomodoro-timer";
import type { CourseCard } from "@/lib/courses/cards";
import type { Deadline } from "@/lib/data/deadlines";
import type { FileLink } from "@/lib/data/files";
import type { Meeting } from "@/lib/data/meetings";
import type { Note } from "@/lib/data/notes";
import { suggestWork } from "@/lib/deadlines/suggestions";
import { useT } from "@/lib/i18n/client";
import { addDays, dayOfMonth, startOfWeek } from "@/lib/schedule/dates";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import { occurrencesInRange, shortTime, type ScheduleEvent } from "@/lib/schedule/occurrences";
import { checkState, findCheck, isClassWithCourse, type ScheduleCheck } from "@/lib/schedule/presence";
import { FILE_CATEGORY_LABELS, urlDomain } from "@/lib/validation/file";
import { CATEGORY_LABELS } from "@/lib/validation/schedule";
import { PRIORITY_LABELS } from "@/lib/validation/deadline";
import { markFileOpenedAction } from "./files/actions";
import { CheckBadge, EventPopup, type PopupTarget } from "./schedule/event-popup";

const MAX_DEADLINES = 5;
const MAX_FILES = 5;

type DashboardProps = {
  /** The newest time note, if any. */
  note: Note | null;
  events: ScheduleEvent[];
  deadlines: Deadline[];
  courses: CourseCard[];
  files: FileLink[];
  meetings: Meeting[];
  /** Checked days of class events (attendance shortcut). */
  checks: ScheduleCheck[];
  /** Server-rendered quote card. It streams in by itself. */
  quote: ReactNode;
};

const sectionTitle = "mb-3 text-xs font-semibold tracking-wider text-ink-muted uppercase";
const card = "rounded-xl border border-line bg-surface";


export function Dashboard({ note, events, deadlines, courses, files, meetings, checks, quote }: DashboardProps) {
  const { t, tp, tm, fmt } = useT();
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);
  const [openCourse, setOpenCourse] = useState<CourseCard | null>(null);
  const [popup, setPopup] = useState<PopupTarget | null>(null);
  const status = useStatusMessage();

  if (!nowText) {
    return (
      <LoaderBlock className="h-64" />
    );
  }

  const today = nowText.slice(0, 10);
  const time = nowText.slice(11, 16);
  const nowMs = new Date(nowText.replace(" ", "T")).getTime();
  const courseById = new Map(courses.map((course) => [course.id, course]));

  function ago(iso: string) {
    const minutes = Math.floor((nowMs - Date.parse(iso)) / 60_000);
    if (minutes < 1) return t("db.agoNow");
    if (minutes < 60) return t("db.agoMin", { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t("db.agoHour", { count: hours });
    const days = Math.floor(hours / 24);
    return days === 1 ? t("db.agoYesterday") : t("db.agoDays", { count: days });
  }

  const todayEvents = occurrencesInRange(events, today, today);
  const nextIndex = todayEvents.findIndex((o) => o.event.start_time.slice(0, 5) > time);

  const suggestions = suggestWork(deadlines, { date: today, time });
  const shownDeadlines = suggestions.slice(0, MAX_DEADLINES);

  const weekStart = startOfWeek(today);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekEvents = occurrencesInRange(events, weekDays[0], weekDays[6]);
  const weekdayNames = fmt.weekdays();

  const recentAdded = [...files].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, MAX_FILES);
  const recentOpened = files
    .filter((file) => file.last_opened_at)
    .sort((a, b) => (b.last_opened_at ?? "").localeCompare(a.last_opened_at ?? ""))
    .slice(0, MAX_FILES);

  return (
    <div className="flex flex-col gap-8">

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Today */}
        <section aria-labelledby="today-heading" className="lg:col-span-7">
          <h2 id="today-heading" className={sectionTitle}>
            {t("db.today")}
          </h2>
          {todayEvents.length === 0 ? (
            <EmptyState
              as="h3"
              title={t("db.noSchedule")}
              description={t("db.noScheduleBody")}
              action={
                <Link href="/schedule" className={buttonClasses("secondary")}>
                  {t("db.goSchedule")}
                </Link>
              }
            />
          ) : (
            <>
              <ol className={`${card} divide-y divide-line overflow-hidden`}>
                {todayEvents.map(({ event, date }, index) => {
                  const ended = event.end_time.slice(0, 5) <= time;
                  const started = event.start_time.slice(0, 5) <= time;
                  const state: "finished" | "now" | "next" | null = ended
                    ? "finished"
                    : started
                      ? "now"
                      : index === nextIndex
                        ? "next"
                        : null;
                  const stateText = { finished: t("sch.finished"), now: t("db.stateNow"), next: t("db.stateNext") };
                  const course = event.course_id ? courseById.get(event.course_id) : undefined;
                  const checked = checkState(findCheck(checks, event.id, date), meetings);
                  return (
                    <li key={event.id} className="flex items-center gap-2 px-2 py-1.5 sm:px-3">
                      {/* The row opens the event detail. */}
                      <button
                        type="button"
                        onClick={() => setPopup({ event, date, panel: null })}
                        className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg px-2 py-1.5 text-left hover:bg-surface-muted sm:flex-row sm:items-center sm:gap-4"
                      >
                        <span className="block shrink-0 font-mono text-sm text-ink-secondary sm:w-24">
                          {shortTime(event.start_time)}
                          <span aria-hidden="true">–</span>
                          <span className="sr-only"> {t("sch.to")} </span>
                          {shortTime(event.end_time)}
                        </span>
                        <span className="block min-w-0 flex-1">
                          <span className={`block font-medium ${ended ? "text-ink-secondary line-through decoration-1" : ""}`}>
                            {event.title}
                          </span>
                          <span className="flex flex-wrap items-center gap-x-3 text-sm text-ink-secondary">
                            <span>{t(CATEGORY_LABELS[event.category])}</span>
                            {course && <span className="font-mono">{course.code}</span>}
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
                          </span>
                        </span>
                        {(state || checked) && (
                          <span className="flex w-fit shrink-0 flex-wrap items-center gap-1.5">
                            {checked && (
                              <CheckBadge
                                state={checked}
                                label={checked === "present" ? t("pr.stateAttended") : checked === "absent" ? t("pr.stateAbsent") : t("pr.stateChecked")}
                              />
                            )}
                            {state && (
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                  state === "now"
                                    ? "border-accent bg-accent text-accent-contrast"
                                    : state === "next"
                                      ? "border-accent text-accent"
                                      : "border-line text-ink-secondary"
                                }`}
                              >
                                {stateText[state]}
                              </span>
                            )}
                          </span>
                        )}
                      </button>
                      {isClassWithCourse(event) && (
                        <button
                          type="button"
                          onClick={() => setPopup({ event, date, panel: "attendance" })}
                          aria-label={t("pr.openAria", { title: event.title, date: fmt.long(date) })}
                          className={buttonClasses("ghost", "shrink-0 px-3")}
                        >
                          <ClipboardCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>
              <StatusMessage message={status.message} />
              <p className="mt-2 text-sm">
                <Link href="/schedule" className="inline-flex min-h-11 items-center font-medium text-accent underline">
                  {t("db.openSchedule")}
                </Link>
              </p>
            </>
          )}
        </section>

        {/* Quote, streams in on its own */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {quote}
          <section aria-labelledby="note-heading" className={`${card} p-4 sm:p-5`}>
            <div className="mb-1 flex items-center justify-between gap-3">
              <h2 id="note-heading" className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                {note ? t("db.latestNote", { when: fmt.relative(note.note_date, today) }) : t("db.timeNotes")}
              </h2>
              <Link href="/profile#wall" className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline">
                {note ? t("db.allNotes") : t("db.addNote")}
              </Link>
            </div>
            <p className={`line-clamp-4 text-sm leading-relaxed whitespace-pre-wrap ${note ? "" : "text-ink-secondary"}`}>
              {note ? note.body : t("db.noteEmpty")}
            </p>
          </section>
        </div>

        {/* Deadlines */}
        <section aria-labelledby="deadlines-heading" className="lg:col-span-7">
          <h2 id="deadlines-heading" className={sectionTitle}>
            {t("db.upcomingDeadlines")}
          </h2>
          {shownDeadlines.length === 0 ? (
            <EmptyState
              as="h3"
              title={deadlines.length === 0 ? t("db.nothingDue") : t("db.allDone")}
              description={deadlines.length === 0 ? t("db.nothingDueBody") : t("db.allDoneBody")}
              action={
                <Link href="/deadlines" className={buttonClasses("secondary")}>
                  {t("db.goDeadlines")}
                </Link>
              }
            />
          ) : (
            <>
              <ul className={`${card} divide-y divide-line overflow-hidden`}>
                {shownDeadlines.map((s, index) => (
                  <li key={s.deadline.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{s.deadline.title}</p>
                      <p className="flex flex-wrap items-center gap-x-3 text-sm text-ink-secondary">
                        <span className="inline-flex items-center gap-1">
                          <Clock aria-hidden="true" className="size-3.5" />
                          <span className={`font-mono ${s.urgency === "overdue" ? "font-medium text-danger" : ""}`}>
                            {s.urgency === "overdue" && `${t("dl.overdueLabel")} · `}
                            {fmt.relative(s.deadline.due_date, today)}
                          </span>
                          {s.deadline.due_time && <span className="font-mono">{s.deadline.due_time.slice(0, 5)}</span>}
                        </span>
                        <span className={`font-mono ${s.deadline.priority === "high" ? "font-medium text-danger" : ""}`}>
                          {t("dl.priorityText", { priority: t(PRIORITY_LABELS[s.deadline.priority]) })}
                        </span>
                      </p>
                    </div>
                    {index === 0 && (
                      <span className="shrink-0 rounded-full border border-accent px-2.5 py-0.5 text-xs font-semibold text-accent">
                        {tm(s.advice)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm">
                <Link href="/deadlines" className="inline-flex min-h-11 items-center font-medium text-accent underline">
                  {suggestions.length > shownDeadlines.length
                    ? t("db.viewAll", { count: suggestions.length })
                    : t("db.openDeadlines")}
                </Link>
              </p>
            </>
          )}
        </section>

        {/* This week at a glance */}
        <section aria-labelledby="week-heading" className="lg:col-span-5">
          <h2 id="week-heading" className={sectionTitle}>
            {t("db.week")}
          </h2>
          <ol className={`${card} divide-y divide-line overflow-hidden`}>
            {weekDays.map((day, index) => {
              const classCount = weekEvents.filter((o) => o.date === day).length;
              const dueCount = deadlines.filter((d) => !d.is_done && d.due_date === day).length;
              const isToday = day === today;
              return (
                <li
                  key={day}
                  aria-current={isToday ? "date" : undefined}
                  className={`flex items-center gap-3 px-4 py-2.5 ${isToday ? "bg-accent-soft" : ""}`}
                >
                  <span className="w-10 text-sm font-medium text-ink-secondary">{weekdayNames[index]}</span>
                  <span className="w-7 font-mono text-sm">{dayOfMonth(day)}</span>
                  <span className="flex flex-1 items-center gap-1.5" aria-hidden="true">
                    {Array.from({ length: Math.min(classCount, 8) }, (_, i) => (
                      <span key={i} className="size-2 rounded-full bg-accent" />
                    ))}
                    {Array.from({ length: Math.min(dueCount, 4) }, (_, i) => (
                      <span key={`d${i}`} className="size-2 rotate-45 bg-ink" />
                    ))}
                  </span>
                  <span className="text-xs text-ink-secondary">
                    {tp("sch.eventCount", classCount)}
                    {dueCount > 0 && `, ${tp("sch.deadlineCount", dueCount)}`}
                    {isToday && <span className="sr-only"> {t("db.todaySr")}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-2 flex items-center gap-4 text-xs text-ink-secondary" aria-hidden="true">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-accent" /> {t("db.legendEvent")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rotate-45 bg-ink" /> {t("db.legendDeadline")}
            </span>
          </p>
        </section>
      </div>

      {/* Courses */}
      <section aria-labelledby="courses-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="courses-heading" className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
            {t("db.courses")}
          </h2>
          <Link href="/courses" className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline">
            {t("db.allCourses")}
          </Link>
        </div>
        {courses.length === 0 ? (
          <EmptyState
            as="h3"
            title={t("db.noCourses")}
            description={t("db.noCoursesBody")}
            action={
              <Link href="/courses" className={buttonClasses("secondary")}>
                {t("fl.goCourses")}
              </Link>
            }
          />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {courses.map((course) => (
              <li key={course.id}>
                <button
                  type="button"
                  onClick={() => setOpenCourse(course)}
                  className="flex min-h-28 w-full flex-col justify-between rounded-xl border border-line bg-surface p-4 text-left transition-colors hover:border-line-strong hover:bg-surface-muted"
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-mono text-lg font-medium text-accent">
                      {course.code}
                      <span className="sr-only"> {t("course.openSummary")}</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="size-4 text-ink-muted" />
                  </span>
                  <span>
                    <span className="block font-display text-base leading-snug font-semibold">{course.name}</span>
                    <span className="mt-1 block text-xs text-ink-secondary">
                      {course.progress.attendedPercent !== null
                        ? t("course.attendedPct", { percent: course.progress.attendedPercent })
                        : t("db.noAttendance")}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Recent files */}
      <div className="grid gap-6 lg:grid-cols-2">
        <RecentFiles
          id="recent-added"
          title={t("db.recentAdded")}
          empty={t("db.recentAddedEmpty")}
          files={recentAdded}
          stamp={(file) => t("db.added", { when: ago(file.created_at) })}
          courseById={courseById}
        />
        <RecentFiles
          id="recent-opened"
          title={t("db.recentOpened")}
          empty={t("db.recentOpenedEmpty")}
          files={recentOpened}
          stamp={(file) => t("db.opened", { when: ago(file.last_opened_at ?? file.created_at) })}
          courseById={courseById}
        />
      </div>

      {/* Helper feature: no navigation entry, so it sits at the bottom */}
      <div className="max-w-2xl">
        <PomodoroTimer />
      </div>

      <CourseQuickPanel course={openCourse} events={events} onClose={() => setOpenCourse(null)} />
      <EventPopup
        target={popup}
        onClose={() => setPopup(null)}
        onStatus={(text) => status.show(text)}
        events={events}
        courses={courses}
        meetings={meetings}
        checks={checks}
        now={{ date: today, time }}
      />
    </div>
  );
}

function RecentFiles({
  id,
  title,
  empty,
  files,
  stamp,
  courseById,
}: {
  id: string;
  title: string;
  empty: string;
  files: FileLink[];
  stamp: (file: FileLink) => string;
  courseById: Map<string, CourseCard>;
}) {
  const { t } = useT();
  return (
    <section aria-labelledby={id}>
      <div className="mb-3 flex items-center justify-between">
        <h2 id={id} className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          {title}
        </h2>
        <Link href="/files" className="inline-flex min-h-11 min-w-11 items-center justify-center text-sm font-medium text-accent underline">
          {t("nav.files")}
        </Link>
      </div>
      {files.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-5 text-sm text-ink-secondary">
          {empty}
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {files.map((file) => (
            <li key={file.id}>
              <a
                href={file.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => markFileOpenedAction(file.id).catch(() => {})}
                onAuxClick={() => markFileOpenedAction(file.id).catch(() => {})}
                className="flex min-h-14 flex-col justify-center px-4 py-2 hover:bg-surface-muted"
              >
                <span className="truncate text-sm font-medium">
                  {file.title}
                  <span className="sr-only"> {t("cd.opensNewTab")}</span>
                </span>
                <span className="flex flex-wrap items-center gap-x-3 text-xs text-ink-secondary">
                  <span className="font-mono">{courseById.get(file.course_id)?.code}</span>
                  <span>{t(FILE_CATEGORY_LABELS[file.category])}</span>
                  <span className="font-mono">{urlDomain(file.url)}</span>
                  <span>{stamp(file)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
