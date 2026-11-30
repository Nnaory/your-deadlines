"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { LayoutGrid, List, Pencil, Plus, Trash2 } from "lucide-react";
import { CourseQuickPanel } from "@/components/course/course-quick-panel";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Course } from "@/lib/data/courses";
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
      Add course
    </button>
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-secondary">
          {courses.length} {courses.length === 1 ? "course" : "courses"} ·{" "}
          <span className="font-mono text-ink">{totalSks}</span> SKS
        </p>
        {courses.length > 0 && (
          <div className="flex items-center gap-2">
            <div role="group" aria-label="Courses view" className="flex rounded-lg border border-line bg-surface p-0.5">
              {(
                [
                  { value: "list", label: "List", Icon: List },
                  { value: "cards", label: "Cards", Icon: LayoutGrid },
                ] as const
              ).map(({ value, label, Icon }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={view === value}
                  onClick={() => saveView(value)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors ${
                    view === value ? "bg-accent text-accent-contrast" : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  {label}
                </button>
              ))}
            </div>
            {addButton}
          </div>
        )}
      </div>

      <StatusMessage message={status.message} />

      {courses.length === 0 ? (
        <EmptyState
          title="No courses yet."
          description={`Add the courses you take in Semester ${semesterNumber}.`}
          action={addButton}
        />
      ) : view === "cards" ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {courses.map((course) => (
            <li key={course.id}>
              <button
                type="button"
                onClick={() => setInfo(course)}
                className="flex aspect-square w-full flex-col justify-between rounded-xl border border-line bg-surface p-4 text-left transition-colors hover:border-line-strong hover:bg-surface-muted"
              >
                <span className="font-mono text-2xl font-medium tracking-tight text-accent">
                  {course.code}
                  <span className="sr-only"> (open summary)</span>
                </span>
                <span>
                  <span className="block font-display text-lg leading-snug font-semibold">{course.name}</span>
                  <span className="mt-1 block text-sm text-ink-secondary">
                    <span className="font-mono">{course.sks}</span> SKS
                    {course.progress.attendedPercent !== null && (
                      <>
                        {" · "}
                        <span className="font-mono">{course.progress.attendedPercent}%</span> attended
                      </>
                    )}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {courses.map((course) => (
            <li key={course.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  <Link href={`/courses/${course.id}`} className="hover:text-accent hover:underline">
                    {course.name}
                  </Link>
                </p>
                <p className="text-sm text-ink-secondary">
                  <span className="font-mono">{course.code}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="sr-only">, </span>
                  <span className="font-mono">{course.sks}</span> SKS
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing({ mode: "edit", course })}
                aria-label={`Edit ${course.name}`}
                className={buttonClasses("ghost", "px-3")}
              >
                <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setDeleting(course)}
                aria-label={`Delete ${course.name}`}
                className={buttonClasses("ghost", "px-3 hover:text-danger")}
              >
                <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.mode === "edit" ? "Edit course" : "Add course"}
        description={editing?.mode === "add" ? `Semester ${semesterNumber}` : undefined}
      >
        {editing?.mode === "add" && (
          <CourseForm
            submitLabel="Add course"
            pendingLabel="Adding…"
            onSubmit={(course) => mutate(() => createCourseAction({ semesterId, course }))}
            onDone={() => {
              setEditing(null);
              status.show("Course added.");
            }}
            onCancel={() => setEditing(null)}
          />
        )}
        {editing?.mode === "edit" && (
          <CourseForm
            initial={{ name: editing.course.name, code: editing.course.code, sks: String(editing.course.sks) }}
            submitLabel="Save changes"
            pendingLabel="Saving…"
            onSubmit={(course) => mutate(() => updateCourseAction({ id: editing.course.id, course }))}
            onDone={() => {
              setEditing(null);
              status.show("Changes saved.");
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
        title={`Delete ${deleting?.name ?? "course"}?`}
        description="Its meetings, attendance, and file links are deleted too. This can’t be undone."
        confirmLabel="Delete course"
        onConfirm={async () => {
          if (!deleting) return;
          const course = deleting;
          const result = await mutate(() => deleteCourseAction(course.id));
          if (!result.ok) return result.error ?? "Couldn’t delete the course.";
          status.show("Course deleted.");
        }}
      />
    </>
  );
}

