"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { CalendarDays, ClipboardCheck, FolderOpen, Info, Pencil, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { courseLinks, type CourseCard } from "@/lib/courses/cards";
import { useT } from "@/lib/i18n/client";
import { addDays } from "@/lib/schedule/dates";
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
  const { t, fmt } = useT();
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
      ? `${fmt.relative(next.date, today)}, ${shortTime(next.event.start_time)}–${shortTime(next.event.end_time)}${
          next.event.location ? ` · ${next.event.location}` : ""
        }`
      : t("course.panelNoClass");
  }

  const links = course ? courseLinks(course.id) : null;
  const p = course?.progress;

  return (
    <Dialog
      open={course !== null}
      onClose={onClose}
      title={course?.name ?? ""}
      description={course ? `${course.code} · ${course.sks} SKS` : undefined}
    >
      {course && p && links && (
        <div className="flex flex-col gap-5">
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="text-ink-secondary">{t("course.panelAttendance")}</dt>
              <dd>
                <span className="font-mono">{p.present}</span> {t("course.present")} · <span className="font-mono">{p.absent}</span> {t("course.absent")} ·{" "}
                <span className="font-mono">{p.notRecorded}</span> {t("course.notRecorded")}
                {p.attendedPercent !== null && (
                  <>
                    {" · "}
                    {t("course.attendedPct", { percent: p.attendedPercent })}
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-ink-secondary">{t("course.panelSummaries")}</dt>
              <dd>
                {p.withMaterial === 0 ? (
                  t("course.panelNoMaterial")
                ) : (
                  <>
                    <span className="font-mono">{t("course.summaryProgress", { done: p.summarized, total: p.withMaterial })}</span>
                    {p.withMaterial - p.summarized > 0 && ` · ${t("course.panelRemaining", { count: p.withMaterial - p.summarized })}`}
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-ink-secondary">{t("course.panelNextClass")}</dt>
              <dd>{nextClass ?? "…"}</dd>
            </div>
            <div>
              <dt className="text-ink-secondary">{t("course.panelLinks")}</dt>
              <dd>
                {t("course.panelInFiles", { count: course.fileCount })}
              </dd>
            </div>
          </dl>

          <nav aria-label={t("course.shortcutsAria", { name: course.name })} className="grid gap-2 sm:grid-cols-2">
            <Link href={links.attendance} onClick={onClose} className={shortcut()}>
              <ClipboardCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("course.shortcutAttendance")}
            </Link>
            <Link href={links.files} onClick={onClose} className={shortcut()}>
              <FolderOpen aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("course.shortcutFiles")}
            </Link>
            <Link href={links.schedule} onClick={onClose} className={shortcut()}>
              <CalendarDays aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("course.shortcutSchedule")}
            </Link>
            <Link href={links.detail} onClick={onClose} className={shortcut()}>
              <Info aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("course.shortcutDetail")}
            </Link>
          </nav>

          {(onEdit || onDelete) && (
            <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-between">
              {onDelete && (
                <button type="button" onClick={() => onDelete(course)} className={buttonClasses("ghost", "hover:text-danger")}>
                  <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  {t("common.delete")}
                </button>
              )}
              {onEdit && (
                <button type="button" onClick={() => onEdit(course)} className={buttonClasses("secondary")}>
                  <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  {t("course.editTitle")}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
