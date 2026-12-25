"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, ClipboardCheck, Clock, MapPin, Repeat } from "lucide-react";
import { CourseQuickPanel } from "@/components/course/course-quick-panel";
import { MeetingStripMini } from "@/components/course/meeting-strip";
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

/** A bordered panel with its title and an optional action on the right. docs/DESIGN_NEW.md section 7.4 */
function Panel({ id, title, action, children, className = "" }: { id: string; title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`flex flex-col rounded-md border border-line bg-surface ${className}`}>
      <div className="flex min-h-14 items-center justify-between gap-3 px-4 pt-2 sm:px-5">
        <h2 id={id} className="font-display text-h3">
          {title}
        </h2>
        {action}
      </div>
      <div className="flex-1 px-2 pb-3 sm:px-3">{children}</div>
    </section>
  );
}

/** The link on the right of a panel title. */
function PanelLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center text-label text-link hover:underline">
      {children}
    </Link>
  );
}

/** An empty panel: one sentence and one action, inside the panel (no card in a card). */
function PanelEmpty({ title, body, action }: { title: string; body: string; action: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 px-2 pt-1 pb-3 sm:px-2">
      <p className="text-body font-medium">{title}</p>
      <p className="text-body text-ink-secondary">{body}</p>
      <div className="mt-1">{action}</div>
    </div>
  );
}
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

  const todayPanel = (
    <Panel id="today-heading" title={t("db.today")} action={<PanelLink href="/schedule">{t("db.openSchedule")}</PanelLink>} className="lg:col-span-8">
      {todayEvents.length === 0 ? (
        <PanelEmpty
          title={t("db.noSchedule")}
          body={t("db.noScheduleBody")}
          action={
            <Link href="/schedule" className={buttonClasses("soft")}>
              {t("db.goSchedule")}
            </Link>
          }
        />
      ) : (
        <>
          <ol className="flex flex-col">
            {todayEvents.map(({ event, date }, index) => {
              const ended = event.end_time.slice(0, 5) <= time;
              const started = event.start_time.slice(0, 5) <= time;
              const state: "finished" | "now" | "next" | null = ended ? "finished" : started ? "now" : index === nextIndex ? "next" : null;
              const stateText = { finished: t("sch.finished"), now: t("db.stateNow"), next: t("db.stateNext") };
              const course = event.course_id ? courseById.get(event.course_id) : undefined;
              const checked = checkState(findCheck(checks, event.id, date), meetings);
              return (
                <li key={event.id} className="relative flex items-center gap-1">
                  {state === "now" && <span aria-hidden="true" className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-primary" />}
                  {/* The row opens the event detail. */}
                  <button
                    type="button"
                    onClick={() => setPopup({ event, date, panel: null })}
                    className="flex min-h-12 min-w-0 flex-1 flex-col gap-0.5 rounded-sm px-2 py-2 text-left transition-colors hover:bg-hover sm:flex-row sm:items-center sm:gap-4"
                  >
                    <span className={`block shrink-0 font-mono text-data sm:w-26 ${ended ? "text-ink-muted" : "text-ink-secondary"}`}>
                      {shortTime(event.start_time)}
                      <span aria-hidden="true">–</span>
                      <span className="sr-only"> {t("sch.to")} </span>
                      {shortTime(event.end_time)}
                    </span>
                    <span className="block min-w-0 flex-1">
                      <span className={`block font-medium ${ended ? "text-ink-muted" : ""}`}>{event.title}</span>
                      <span className="flex flex-wrap items-center gap-x-3 text-small text-ink-secondary">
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
                            className={`rounded-xs px-1.5 py-0.5 text-caption font-medium ${
                              state === "now" ? "bg-accent-soft text-accent-soft-text" : state === "next" ? "border border-accent text-link" : "bg-surface-muted text-ink-muted"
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
        </>
      )}
    </Panel>
  );

  const deadlinePanel = (
    <Panel
      id="deadlines-heading"
      title={t("db.upcomingDeadlines")}
      action={
        <PanelLink href="/deadlines">
          {suggestions.length > shownDeadlines.length ? t("db.viewAll", { count: suggestions.length }) : t("db.openDeadlines")}
        </PanelLink>
      }
      className="lg:col-span-4"
    >
      {shownDeadlines.length === 0 ? (
        <PanelEmpty
          title={deadlines.length === 0 ? t("db.nothingDue") : t("db.allDone")}
          body={deadlines.length === 0 ? t("db.nothingDueBody") : t("db.allDoneBody")}
          action={
            <Link href="/deadlines" className={buttonClasses("soft")}>
              {t("db.goDeadlines")}
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {shownDeadlines.map((s, index) => (
            <li key={s.deadline.id} className="flex min-h-12 items-start gap-3 px-2 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{s.deadline.title}</p>
                <p className="flex flex-wrap items-center gap-x-3 text-small text-ink-secondary">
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
                {index === 0 && (
                  <span className="mt-1.5 inline-block rounded-xs bg-accent-soft px-1.5 py-0.5 text-caption font-medium text-accent-soft-text">
                    {tm(s.advice)}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {todayPanel}
        {deadlinePanel}
      </div>

      {/* Courses */}
      <section aria-labelledby="courses-heading">
        <div className="mb-2 flex items-center justify-between">
          <h2 id="courses-heading" className="font-display text-h3">
            {t("db.courses")}
          </h2>
          <PanelLink href="/courses">{t("db.allCourses")}</PanelLink>
        </div>
        {courses.length === 0 ? (
          <EmptyState
            as="h3"
            title={t("db.noCourses")}
            description={t("db.noCoursesBody")}
            action={
              <Link href="/courses" className={buttonClasses("soft")}>
                {t("fl.goCourses")}
              </Link>
            }
          />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))]">
            {courses.map((course) => (
              <li key={course.id}>
                <button
                  type="button"
                  onClick={() => setOpenCourse(course)}
                  className={`flex min-h-30 w-full flex-col justify-between gap-3 rounded-md border bg-surface p-4 text-left transition-colors hover:border-accent ${
                    openCourse?.id === course.id ? "border-2 border-primary p-[15px]" : "border-line"
                  }`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-mono text-caption text-ink-secondary">
                      {course.code}
                      <span className="sr-only"> {t("course.openSummary")}</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="size-4 text-ink-muted" />
                  </span>
                  <span>
                    <span className="line-clamp-2 font-display text-h3">{course.name}</span>
                    <MeetingStripMini states={course.strip} className="mt-2" />
                    <span className="mt-1.5 block text-caption text-ink-secondary">
                      <span className="font-mono">{course.sks}</span> SKS ·{" "}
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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* This week at a glance */}
        <Panel id="week-heading" title={t("db.week")} action={<PanelLink href="/schedule">{t("db.openSchedule")}</PanelLink>} className="lg:col-span-8">
          <ol className="grid grid-cols-7 gap-1 px-1">
            {weekDays.map((day, index) => {
              const classCount = weekEvents.filter((o) => o.date === day).length;
              const dueCount = deadlines.filter((d) => !d.is_done && d.due_date === day).length;
              const isToday = day === today;
              return (
                <li
                  key={day}
                  aria-current={isToday ? "date" : undefined}
                  className={`flex min-h-24 flex-col items-center gap-1 rounded-sm px-0.5 py-2 text-center ${isToday ? "bg-selected" : ""}`}
                >
                  <span className={`text-caption ${isToday ? "font-medium text-link" : "text-ink-secondary"}`}>{weekdayNames[index]}</span>
                  <span className="font-mono text-body font-medium">{dayOfMonth(day)}</span>
                  <span className="hidden text-caption text-ink-muted sm:block">{tp("sch.eventCount", classCount)}</span>
                  {dueCount > 0 && <span className="hidden text-caption text-warning sm:block">{tp("sch.deadlineCount", dueCount)}</span>}
                  <span className="flex flex-wrap justify-center gap-1 sm:hidden" aria-hidden="true">
                    {Array.from({ length: Math.min(classCount, 3) }, (_, i) => (
                      <span key={i} className="size-1.5 rounded-full bg-accent" />
                    ))}
                    {dueCount > 0 && <span className="size-1.5 rotate-45 bg-warning" />}
                  </span>
                  <span className="sr-only sm:hidden">
                    {tp("sch.eventCount", classCount)}
                    {dueCount > 0 && `, ${tp("sch.deadlineCount", dueCount)}`}
                  </span>
                  {isToday && <span className="text-caption font-medium text-link">{t("common.today")}</span>}
                </li>
              );
            })}
          </ol>
        </Panel>

        {/* The newest time note. Not tied to the semester. */}
        <Panel
          id="note-heading"
          title={note ? t("db.latestNote", { when: fmt.relative(note.note_date, today) }) : t("db.timeNotes")}
          action={<PanelLink href="/profile#wall">{note ? t("db.allNotes") : t("db.addNote")}</PanelLink>}
          className="lg:col-span-4"
        >
          <p className={`line-clamp-4 px-2 pb-1 text-body whitespace-pre-wrap ${note ? "" : "text-ink-secondary"}`}>
            {note ? note.body : t("db.noteEmpty")}
          </p>
        </Panel>
      </div>

      {/* Quote, streams in on its own. No frame. */}
      {quote}

      {/* Recent files */}
      <div className="grid gap-6 md:grid-cols-2">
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
    <Panel id={id} title={title} action={<PanelLink href="/files">{t("nav.files")}</PanelLink>}>
      {files.length === 0 ? (
        <p className="px-2 pb-2 text-body text-ink-secondary">{empty}</p>
      ) : (
        <ul className="flex flex-col">
          {files.map((file) => (
            <li key={file.id}>
              <a
                href={file.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => markFileOpenedAction(file.id).catch(() => {})}
                onAuxClick={() => markFileOpenedAction(file.id).catch(() => {})}
                className="flex min-h-12 flex-col justify-center rounded-sm px-2 py-1.5 transition-colors hover:bg-hover"
              >
                <span className="truncate text-body font-medium">
                  {file.title}
                  <span className="sr-only"> {t("cd.opensNewTab")}</span>
                </span>
                <span className="flex flex-wrap items-center gap-x-3 text-caption text-ink-secondary">
                  <span>{courseById.get(file.course_id)?.name}</span>
                  <span>{t(FILE_CATEGORY_LABELS[file.category])}</span>
                  <span className="font-mono">{urlDomain(file.url)}</span>
                  <span>{stamp(file)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}