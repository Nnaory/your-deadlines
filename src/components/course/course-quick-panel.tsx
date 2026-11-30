"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { CalendarDays, ClipboardCheck, FolderOpen, Info, Pencil, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { courseLinks, type CourseCard } from "@/lib/courses/cards";
import { addDays, relativeDayLabel } from "@/lib/schedule/dates";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import { occurrencesInRange, shortTime, type ScheduleEvent } from "@/lib/schedule/occurrences";

type CourseQuickPanelProps = {
  course: CourseCard | null;
  /** Events of the semester. Only the ones of this course are used. */
  events: ScheduleEvent[];
  onClose: () => void;
  onEdit?: (course: CourseCard) => void;
  onDelete?: (course: CourseCard) => void;
};

const shortcut = (extra = "") => buttonClasses("secondary", `justify-start ${extra}`);

/**
 * Short summary of one course with shortcuts to the pages that know more about it.
 * Shared by the course cards and the dashboard tiles. docs/FEATURES.md 16.1, 16.4
 */
export function CourseQuickPanel({ course, events, onClose, onEdit, onDelete }: CourseQuickPanelProps) {
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);

  let nextClass: string | null = null;
  if (course && nowText) {
    const today = nowText.slice(0, 10);
    const time = nowText.slice(11, 16);
    const next = occurrencesInRange(
      events.filter((event) => event.course_id === course.id),
      today,
      addDays(today, 14),
    ).find((o) => o.date > today || o.event.end_time.slice(0, 5) > time);
    nextClass = next
      ? `${relativeDayLabel(next.date, today)}, ${shortTime(next.event.start_time)}–${shortTime(next.event.end_time)}${
          next.event.location ? ` · ${next.event.location}` : ""
        }`
      : "No class in the next two weeks";
  }

  const links = course ? courseLinks(course.id) : null;
  const p = course?.progress;

  return (
    <Dialog
      open={course !== null}
      onClose={onClose}
      title={course?.name ?? "Course"}
      description={course ? `${course.code} · ${course.sks} SKS` : undefined}
    >
      {course && p && links && (
        <div className="flex flex-col gap-5">
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="text-ink-secondary">Attendance</dt>
              <dd>
                <span className="font-mono">{p.present}</span> present · <span className="font-mono">{p.absent}</span> absent ·{" "}
                <span className="font-mono">{p.notRecorded}</span> not recorded
                {p.attendedPercent !== null && (
                  <>
                    {" · "}
                    <span className="font-mono">{p.attendedPercent}%</span> attended
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-ink-secondary">Summaries</dt>
              <dd>
                {p.withMaterial === 0 ? (
                  "No meeting has material yet"
                ) : (
                  <>
                    <span className="font-mono">
                      Summary {p.summarized}/{p.withMaterial}
                    </span>
                    {p.withMaterial - p.summarized > 0 && ` · ${p.withMaterial - p.summarized} remaining`}
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-ink-secondary">Next class</dt>
              <dd>{nextClass ?? "…"}</dd>
            </div>
            <div>
              <dt className="text-ink-secondary">Links</dt>
              <dd>
                <span className="font-mono">{course.fileCount}</span> in the File Manager
              </dd>
            </div>
          </dl>

          <nav aria-label={`Shortcuts for ${course.name}`} className="grid gap-2 sm:grid-cols-2">
            <Link href={links.attendance} onClick={onClose} className={shortcut()}>
              <ClipboardCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Attendance
            </Link>
            <Link href={links.files} onClick={onClose} className={shortcut()}>
              <FolderOpen aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Files
            </Link>
            <Link href={links.schedule} onClick={onClose} className={shortcut()}>
              <CalendarDays aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Schedule
            </Link>
            <Link href={links.detail} onClick={onClose} className={shortcut()}>
              <Info aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Course detail
            </Link>
          </nav>

          {(onEdit || onDelete) && (
            <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-between">
              {onDelete && (
                <button type="button" onClick={() => onDelete(course)} className={buttonClasses("ghost", "hover:text-danger")}>
                  <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  Delete
                </button>
              )}
              {onEdit && (
                <button type="button" onClick={() => onEdit(course)} className={buttonClasses("secondary")}>
                  <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  Edit course
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
