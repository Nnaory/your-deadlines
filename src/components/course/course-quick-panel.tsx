"use client";

import Link from "next/link";
import { CalendarDays, ClipboardCheck, FolderOpen, Info, Pencil, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { courseLinks, type CourseCard } from "@/lib/courses/cards";
import { useT } from "@/lib/i18n/client";
import type { ScheduleEvent } from "@/lib/schedule/occurrences";
import { MeetingStripMini } from "./meeting-strip";
import { useNextClass } from "./next-class";

type CourseQuickPanelProps = {
  course: CourseCard | null;
  /** Events of the semester. Only the ones of this course are used. */
  events: ScheduleEvent[];
  onClose: () => void;
  onEdit?: (course: CourseCard) => void;
  onDelete?: (course: CourseCard) => void;
};

const shortcut = buttonClasses("secondary", "justify-start");

/**
 * Short summary of one course with shortcuts to the pages that know more about it.
 * Shared by the course cards and the dashboard tiles. docs/FEATURES.md 16.1, 16.4; docs/DESIGN_NEW.md section 7.4 (CourseQuickPanel):
 * code, name, SKS, four rows of numbers, the meeting strip, four shortcuts.
 */
export function CourseQuickPanel({ course, events, onClose, onEdit, onDelete }: CourseQuickPanelProps) {
  const { t } = useT();
  const nextClass = useNextClass(course?.id ?? null, events);
  const links = course ? courseLinks(course.id) : null;
  const p = course?.progress;

  return (
    <Dialog open={course !== null} onClose={onClose} title={course?.name ?? ""} description={course ? `${course.code} · ${course.sks} SKS` : undefined}>
      {course && p && links && (
        <div className="flex flex-col gap-5">
          <dl className="divide-y divide-line rounded-md border border-line">
            <Row label={t("course.panelAttendance")}>
              <span className="font-mono">{p.present}</span> {t("course.present")} · <span className="font-mono">{p.absent}</span> {t("course.absent")} ·{" "}
              <span className="font-mono">{p.notRecorded}</span> {t("course.notRecorded")}
              {p.attendedPercent !== null && <> · {t("course.attendedPct", { percent: p.attendedPercent })}</>}
              <MeetingStripMini states={course.strip} className="mt-2" />
            </Row>
            <Row label={t("course.panelSummaries")}>
              {p.withMaterial === 0 ? (
                t("course.panelNoMaterial")
              ) : (
                <>
                  <span className="font-mono">{t("course.summaryProgress", { done: p.summarized, total: p.withMaterial })}</span>
                  {p.withMaterial - p.summarized > 0 && ` · ${t("course.panelRemaining", { count: p.withMaterial - p.summarized })}`}
                </>
              )}
            </Row>
            <Row label={t("course.panelNextClass")}>{nextClass ?? "…"}</Row>
            <Row label={t("course.panelLinks")}>{t("course.panelInFiles", { count: course.fileCount })}</Row>
          </dl>

          <nav aria-label={t("course.shortcutsAria", { name: course.name })} className="grid gap-2 sm:grid-cols-2">
            <Link href={links.attendance} onClick={onClose} className={shortcut}>
              <ClipboardCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("course.shortcutAttendance")}
            </Link>
            <Link href={links.files} onClick={onClose} className={shortcut}>
              <FolderOpen aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("course.shortcutFiles")}
            </Link>
            <Link href={links.schedule} onClick={onClose} className={shortcut}>
              <CalendarDays aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("course.shortcutSchedule")}
            </Link>
            <Link href={links.detail} onClick={onClose} className={shortcut}>
              <Info aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("course.shortcutDetail")}
            </Link>
          </nav>

          {(onEdit || onDelete) && (
            <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-between">
              {onDelete && (
                <button type="button" onClick={() => onDelete(course)} className={buttonClasses("danger-outline")}>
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

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 px-3 py-2.5 sm:grid-cols-[8rem_1fr] sm:gap-3">
      <dt className="text-label text-ink-secondary">{label}</dt>
      <dd className="text-body">{children}</dd>
    </div>
  );
}