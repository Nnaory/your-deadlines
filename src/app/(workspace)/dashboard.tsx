"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Clock, MapPin, Repeat } from "lucide-react";
import { CourseQuickPanel } from "@/components/course/course-quick-panel";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { Note } from "@/lib/data/notes";
import type { Deadline } from "@/lib/data/deadlines";
import type { FileLink } from "@/lib/data/files";
import type { CourseCard } from "@/lib/courses/cards";
import { suggestWork } from "@/lib/deadlines/suggestions";
import { WEEKDAY_LABELS, addDays, dayOfMonth, formatLongDate, startOfWeek, relativeDayLabel } from "@/lib/schedule/dates";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import { occurrencesInRange, shortTime, type ScheduleEvent } from "@/lib/schedule/occurrences";
import { FILE_CATEGORY_LABELS, urlDomain } from "@/lib/validation/file";
import { CATEGORY_LABELS } from "@/lib/validation/schedule";
import { markFileOpenedAction } from "./files/actions";

const MAX_DEADLINES = 5;
const MAX_FILES = 5;

type DashboardProps = {
  /** Name from the profile, used in the greeting. */
  name: string | null;
  /** The newest time note, if any. */
  note: Note | null;
  events: ScheduleEvent[];
  deadlines: Deadline[];
  courses: CourseCard[];
  files: FileLink[];
  /** Server-rendered quote card. It streams in by itself. */
  quote: ReactNode;
};

const sectionTitle = "mb-3 text-xs font-semibold tracking-wider text-ink-muted uppercase";
const card = "rounded-xl border border-line bg-surface";

function greeting(hour: number) {
  if (hour < 11) return "Good morning";
  if (hour < 15) return "Good afternoon";
  if (hour < 19) return "Good evening";
  return "Good night";
}

function ago(iso: string, nowMs: number) {
  const minutes = Math.floor((nowMs - Date.parse(iso)) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

export function Dashboard({ name, note, events, deadlines, courses, files, quote }: DashboardProps) {
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);
  const [openCourse, setOpenCourse] = useState<CourseCard | null>(null);

  if (!nowText) {
    return (
      <div aria-hidden="true" className="grid gap-6 lg:grid-cols-12">
        <div className="h-64 animate-pulse rounded-xl border border-line bg-surface lg:col-span-7" />
        <div className="h-64 animate-pulse rounded-xl border border-line bg-surface lg:col-span-5" />
      </div>
    );
  }

  const today = nowText.slice(0, 10);
  const time = nowText.slice(11, 16);
  const nowMs = new Date(nowText.replace(" ", "T")).getTime();
  const courseById = new Map(courses.map((course) => [course.id, course]));

  const todayEvents = occurrencesInRange(events, today, today);
  const nextIndex = todayEvents.findIndex((o) => o.event.start_time.slice(0, 5) > time);

  const suggestions = suggestWork(deadlines, { date: today, time });
  const shownDeadlines = suggestions.slice(0, MAX_DEADLINES);

  const weekStart = startOfWeek(today);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekEvents = occurrencesInRange(events, weekDays[0], weekDays[6]);

  const recentAdded = [...files].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, MAX_FILES);
  const recentOpened = files
    .filter((file) => file.last_opened_at)
    .sort((a, b) => (b.last_opened_at ?? "").localeCompare(a.last_opened_at ?? ""))
    .slice(0, MAX_FILES);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="font-display text-2xl text-ink-secondary sm:text-3xl">{greeting(Number(time.slice(0, 2)))}
          {name ? `, ${name.split(" ")[0]}` : ""}.
        </p>
        <p className="text-sm text-ink-secondary">{formatLongDate(today)}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Today */}
        <section aria-labelledby="today-heading" className="lg:col-span-7">
          <h2 id="today-heading" className={sectionTitle}>
            Today’s Schedule
          </h2>
          {todayEvents.length === 0 ? (
            <EmptyState
              as="h3"
              title="No schedule for today."
              description="Classes and study sessions for today will show up here."
              action={
                <Link href="/schedule" className={buttonClasses("secondary")}>
                  Go to Schedule
                </Link>
              }
            />
          ) : (
            <>
              <ol className={`${card} divide-y divide-line overflow-hidden`}>
                {todayEvents.map(({ event }, index) => {
                  const ended = event.end_time.slice(0, 5) <= time;
                  const started = event.start_time.slice(0, 5) <= time;
                  const state = ended ? "Finished" : started ? "Now" : index === nextIndex ? "Next" : null;
                  const course = event.course_id ? courseById.get(event.course_id) : undefined;
                  return (
                    <li key={event.id} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                      <div className="shrink-0 font-mono text-sm text-ink-secondary sm:w-24">
                        {shortTime(event.start_time)}
                        <span aria-hidden="true">–</span>
                        <span className="sr-only"> to </span>
                        {shortTime(event.end_time)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`font-medium ${ended ? "text-ink-secondary line-through decoration-1" : ""}`}>
                          {event.title}
                        </p>
                        <p className="flex flex-wrap items-center gap-x-3 text-sm text-ink-secondary">
                          <span>{CATEGORY_LABELS[event.category]}</span>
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
                              Weekly
                            </span>
                          )}
                        </p>
                      </div>
                      {state && (
                        <span
                          className={`w-fit shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            state === "Now"
                              ? "border-accent bg-accent text-accent-contrast"
                              : state === "Next"
                                ? "border-accent text-accent"
                                : "border-line text-ink-secondary"
                          }`}
                        >
                          {state}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
              <p className="mt-2 text-sm">
                <Link href="/schedule" className="inline-flex min-h-11 items-center font-medium text-accent underline">
                  Open Schedule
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
                {note ? `Your latest note · ${relativeDayLabel(note.note_date, today)}` : "Time notes"}
              </h2>
              <Link href="/profile#notes" className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline">
                {note ? "All notes" : "Add a note"}
              </Link>
            </div>
            <p className={`line-clamp-4 text-sm leading-relaxed whitespace-pre-wrap ${note ? "" : "text-ink-secondary"}`}>
              {note ? note.body : "Leave a short note about today. The newest one stays here."}
            </p>
          </section>
        </div>

        {/* Deadlines */}
        <section aria-labelledby="deadlines-heading" className="lg:col-span-7">
          <h2 id="deadlines-heading" className={sectionTitle}>
            Upcoming Deadlines
          </h2>
          {shownDeadlines.length === 0 ? (
            <EmptyState
              as="h3"
              title={deadlines.length === 0 ? "Nothing due yet." : "Everything is done."}
              description={
                deadlines.length === 0
                  ? "Deadlines that are coming up soon will show up here."
                  : "No open deadlines. New ones will show up here."
              }
              action={
                <Link href="/deadlines" className={buttonClasses("secondary")}>
                  Go to Deadlines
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
                          <span className={s.urgency === "overdue" ? "font-medium text-danger" : ""}>
                            {s.urgency === "overdue" && "Overdue · "}
                            {relativeDayLabel(s.deadline.due_date, today)}
                          </span>
                          {s.deadline.due_time && <span className="font-mono">{s.deadline.due_time.slice(0, 5)}</span>}
                        </span>
                        <span className={s.deadline.priority === "high" ? "font-medium text-danger" : ""}>
                          {s.deadline.priority.charAt(0).toUpperCase() + s.deadline.priority.slice(1)} priority
                        </span>
                      </p>
                    </div>
                    {index === 0 && (
                      <span className="shrink-0 rounded-full border border-accent px-2.5 py-0.5 text-xs font-semibold text-accent">
                        {s.advice}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm">
                <Link href="/deadlines" className="inline-flex min-h-11 items-center font-medium text-accent underline">
                  {suggestions.length > shownDeadlines.length
                    ? `View all ${suggestions.length} open deadlines`
                    : "Open Deadlines"}
                </Link>
              </p>
            </>
          )}
        </section>

        {/* This week at a glance */}
        <section aria-labelledby="week-heading" className="lg:col-span-5">
          <h2 id="week-heading" className={sectionTitle}>
            This week at a glance
          </h2>
          <ol className={`${card} divide-y divide-line overflow-hidden`}>
            {weekDays.map((day, index) => {
              const classCount = weekEvents.filter((o) => o.date === day).length;
              const dueCount = deadlines.filter((d) => !d.is_done && d.due_date === day).length;
              const isToday = day === today;
              const parts = [
                `${classCount} ${classCount === 1 ? "event" : "events"}`,
                `${dueCount} ${dueCount === 1 ? "deadline" : "deadlines"}`,
              ];
              return (
                <li
                  key={day}
                  aria-current={isToday ? "date" : undefined}
                  className={`flex items-center gap-3 px-4 py-2.5 ${isToday ? "bg-accent-soft" : ""}`}
                >
                  <span className="w-10 text-sm font-medium text-ink-secondary">{WEEKDAY_LABELS[index]}</span>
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
                    {parts[0]}
                    {dueCount > 0 && `, ${parts[1]}`}
                    {isToday && <span className="sr-only"> (today)</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-2 flex items-center gap-4 text-xs text-ink-secondary" aria-hidden="true">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-accent" /> Event
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rotate-45 bg-ink" /> Deadline
            </span>
          </p>
        </section>
      </div>

      {/* Courses */}
      <section aria-labelledby="courses-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="courses-heading" className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
            Your courses
          </h2>
          <Link href="/courses" className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline">
            All courses
          </Link>
        </div>
        {courses.length === 0 ? (
          <EmptyState
            as="h3"
            title="No courses yet."
            description="Add the courses you take this semester."
            action={
              <Link href="/courses" className={buttonClasses("secondary")}>
                Go to Courses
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
                      <span className="sr-only"> (open summary)</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="size-4 text-ink-muted" />
                  </span>
                  <span>
                    <span className="block font-display text-base leading-snug font-semibold">{course.name}</span>
                    <span className="mt-1 block text-xs text-ink-secondary">
                      {course.progress.attendedPercent !== null ? (
                        <>
                          <span className="font-mono">{course.progress.attendedPercent}%</span> attended
                        </>
                      ) : (
                        "No attendance yet"
                      )}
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
          title="Recently added links"
          empty="Links you add in Files will show up here."
          files={recentAdded}
          stamp={(file) => `Added ${ago(file.created_at, nowMs)}`}
          courseById={courseById}
        />
        <RecentFiles
          id="recent-opened"
          title="Recently opened links"
          empty="Links you open from this app will show up here."
          files={recentOpened}
          stamp={(file) => `Opened ${ago(file.last_opened_at ?? file.created_at, nowMs)}`}
          courseById={courseById}
        />
      </div>

      <CourseQuickPanel course={openCourse} events={events} onClose={() => setOpenCourse(null)} />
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
  return (
    <section aria-labelledby={id}>
      <div className="mb-3 flex items-center justify-between">
        <h2 id={id} className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          {title}
        </h2>
        <Link href="/files" className="inline-flex min-h-11 min-w-11 items-center justify-center text-sm font-medium text-accent underline">
          Files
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
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
                <span className="flex flex-wrap items-center gap-x-3 text-xs text-ink-secondary">
                  <span className="font-mono">{courseById.get(file.course_id)?.code}</span>
                  <span>{FILE_CATEGORY_LABELS[file.category]}</span>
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
