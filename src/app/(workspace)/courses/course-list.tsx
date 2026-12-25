"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { BookOpen, LayoutGrid, List, Pencil, Plus, Trash2 } from "lucide-react";
import { CourseQuickPanel } from "@/components/course/course-quick-panel";
import { MeetingStripMini } from "@/components/course/meeting-strip";
import { Segmented } from "@/components/ui/segmented";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Course } from "@/lib/data/courses";
import { useT } from "@/lib/i18n/client";
import type { CourseCard } from "@/lib/courses/cards";
import type { ScheduleEvent } from "@/lib/schedule/occurrences";
import type { FormResult } from "@/lib/validation/form-result";
import { createCourseAction, deleteCourseAction, updateCourseAction } from "./actions";
import { CourseForm } from "./course-form";

type CourseListProps = {
  semesterId: string;
  semesterNumber: number;
  courses: CourseCard[];
  events: ScheduleEvent[];
};

type View = "list" | "cards";
const VIEW_KEY = "yd-courses-view";

/** The chosen view is kept in this browser. The server render always starts with the list. */
function subscribeView(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("yd-courses-view", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("yd-courses-view", onChange);
  };
}
const readView = (): View => (localStorage.getItem(VIEW_KEY) === "cards" ? "cards" : "list");
function saveView(view: View) {
  localStorage.setItem(VIEW_KEY, view);
  window.dispatchEvent(new Event("yd-courses-view"));
}

type Editing = { mode: "add" } | { mode: "edit"; course: Course } | null;

export function CourseList({ semesterId, semesterNumber, courses, events }: CourseListProps) {
  const { t, tp, tm } = useT();
  const view = useSyncExternalStore(subscribeView, readView, (): View => "list");
  const [info, setInfo] = useState<CourseCard | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Course | null>(null);
  const status = useStatusMessage();
  const serverUpdate = useServerUpdate(courses);
  const totalSks = courses.reduce((sum, course) => sum + course.sks, 0);

  /** Runs a mutation and, on success, waits until the updated list has rendered. */
  async function mutate<T extends FormResult<string>>(action: () => Promise<T>): Promise<T> {
    const wait = serverUpdate.begin();
    const result = await action();
    if (result.ok) await wait();
    return result;
  }

  const addButton = (
    <button type="button" onClick={() => setEditing({ mode: "add" })} className={buttonClasses("primary")}>
      <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
      {t("course.add")}
    </button>
  );

  const summaryText = (course: CourseCard) =>
    course.progress.withMaterial === 0
      ? "—"
      : t("course.summaryProgress", { done: course.progress.summarized, total: course.progress.withMaterial });
  const attendanceText = (course: CourseCard) =>
    course.progress.attendedPercent !== null ? t("course.attendedPct", { percent: course.progress.attendedPercent }) : t("db.noAttendance");
  const rowActions = (course: CourseCard) => (
    <span className="flex shrink-0 items-center">
      <button
        type="button"
        onClick={() => setEditing({ mode: "edit", course })}
        aria-label={t("course.editAria", { name: course.name })}
        className={buttonClasses("ghost", "px-3")}
      >
        <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        onClick={() => setDeleting(course)}
        aria-label={t("course.deleteAria", { name: course.name })}
        className={buttonClasses("ghost", "px-3 hover:text-danger")}
      >
        <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </button>
    </span>
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-body text-ink-secondary">
          {tp("sem.courseCount", courses.length)} ·{" "}
          <span className="font-mono text-ink">{totalSks}</span> SKS
        </p>
        {courses.length > 0 && (
          <div className="flex items-center gap-2">
            <Segmented
              label={t("course.viewGroup")}
              value={view}
              onChange={saveView}
              iconOnly
              options={[
                { value: "list", label: t("course.viewList"), icon: List },
                { value: "cards", label: t("course.viewCards"), icon: LayoutGrid },
              ]}
            />
            {addButton}
          </div>
        )}
      </div>

      <StatusMessage message={status.message} />

      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={t("course.emptyTitle")}
          description={t("course.emptyBody", { number: semesterNumber })}
          action={addButton}
        />
      ) : view === "cards" ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))]">
          {courses.map((course) => (
            <li key={course.id}>
              <button
                type="button"
                onClick={() => setInfo(course)}
                className={`flex aspect-square w-full flex-col justify-between rounded-md border bg-surface p-4 text-left transition-colors hover:border-accent ${
                  info?.id === course.id ? "border-2 border-primary p-[15px]" : "border-line"
                }`}
              >
                <span className="font-mono text-caption text-ink-secondary">
                  {course.code}
                  <span className="sr-only"> {t("course.openSummary")}</span>
                </span>
                <span className="flex flex-col gap-2">
                  <span className="line-clamp-2 font-display text-h3">{course.name}</span>
                  <MeetingStripMini states={course.strip} />
                  <span className="text-caption text-ink-secondary">
                    <span className="font-mono">{course.sks}</span> SKS · {attendanceText(course)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-md border border-line bg-surface">
          {/* Wide screens: a table. Phones: two-line rows (docs/DESIGN_NEW.md section 7.5). */}
          <table className="hidden w-full text-left md:table">
            <thead className="bg-surface-muted text-label text-ink-secondary">
              <tr className="border-b border-line">
                <th scope="col" className="rounded-tl-md px-4 py-2.5 font-medium">{t("course.nameLabel")}</th>
                <th scope="col" className="px-3 py-2.5 font-medium">{t("sem.codeLabel")}</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">{t("sem.sksLabel")}</th>
                <th scope="col" className="px-3 py-2.5 font-medium">{t("course.panelAttendance")}</th>
                <th scope="col" className="px-3 py-2.5 font-medium">{t("course.panelSummaries")}</th>
                <th scope="col" className="rounded-tr-md px-2 py-2.5"><span className="sr-only">{t("course.actions")}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {courses.map((course) => (
                <tr key={course.id} className="transition-colors hover:bg-hover">
                  <td className="max-w-0 px-4 py-1.5">
                    <Link href={`/courses/${course.id}`} className="block truncate py-2 font-medium hover:text-link hover:underline" title={course.name}>
                      {course.name}
                    </Link>
                  </td>
                  <td className="px-3 py-1.5 font-mono text-data text-ink-secondary">{course.code}</td>
                  <td className="px-3 py-1.5 text-right font-mono text-data">{course.sks}</td>
                  <td className="px-3 py-1.5">
                    <span className="flex flex-col gap-1">
                      <span className="text-small">{attendanceText(course)}</span>
                      <MeetingStripMini states={course.strip} />
                    </span>
                  </td>
                  <td className="px-3 py-1.5 font-mono text-data text-ink-secondary">{summaryText(course)}</td>
                  <td className="px-2 py-1 text-right">{rowActions(course)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="divide-y divide-line md:hidden">
            {courses.map((course) => (
              <li key={course.id} className="flex items-center gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <Link href={`/courses/${course.id}`} className="block truncate font-medium hover:text-link hover:underline">
                    {course.name}
                  </Link>
                  <p className="text-small text-ink-secondary">
                    <span className="font-mono">{course.code}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="sr-only">, </span>
                    <span className="font-mono">{course.sks}</span> SKS · {attendanceText(course)}
                  </p>
                </div>
                {rowActions(course)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.mode === "edit" ? t("course.editTitle") : t("course.add")}
        description={editing?.mode === "add" ? t("semester.name", { number: semesterNumber }) : undefined}
      >
        {editing?.mode === "add" && (
          <CourseForm
            submitLabel={t("course.add")}
            pendingLabel={t("common.adding")}
            onSubmit={(course) => mutate(() => createCourseAction({ semesterId, course }))}
            onDone={() => {
              setEditing(null);
              status.show(t("course.added"));
            }}
            onCancel={() => setEditing(null)}
          />
        )}
        {editing?.mode === "edit" && (
          <CourseForm
            initial={{ name: editing.course.name, code: editing.course.code, sks: String(editing.course.sks) }}
            submitLabel={t("common.saveChanges")}
            pendingLabel={t("common.saving")}
            onSubmit={(course) => mutate(() => updateCourseAction({ id: editing.course.id, course }))}
            onDone={() => {
              setEditing(null);
              status.show(t("common.changesSaved"));
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <CourseQuickPanel
        course={info}
        events={events}
        onClose={() => setInfo(null)}
        onEdit={(course) => {
          setInfo(null);
          setEditing({ mode: "edit", course });
        }}
        onDelete={(course) => {
          setInfo(null);
          setDeleting(course);
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("course.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("course.deleteBody")}
        confirmLabel={t("course.deleteConfirm")}
        onConfirm={async () => {
          if (!deleting) return;
          const course = deleting;
          const result = await mutate(() => deleteCourseAction(course.id));
          if (!result.ok) return result.error ? tm(result.error) : t("course.deleteFailed");
          status.show(t("course.deleted"));
        }}
      />
    </>
  );
}

