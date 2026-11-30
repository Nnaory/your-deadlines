"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Course } from "@/lib/data/courses";
import type { FormResult } from "@/lib/validation/form-result";
import { createCourseAction, deleteCourseAction, updateCourseAction } from "./actions";
import { CourseForm } from "./course-form";

type CourseListProps = {
  semesterId: string;
  semesterNumber: number;
  courses: Course[];
};

type Editing = { mode: "add" } | { mode: "edit"; course: Course } | null;

export function CourseList({ semesterId, semesterNumber, courses }: CourseListProps) {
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
        {courses.length > 0 && addButton}
      </div>

      <StatusMessage message={status.message} />

      {courses.length === 0 ? (
        <EmptyState
          title="No courses yet."
          description={`Add the courses you take in Semester ${semesterNumber}.`}
          action={addButton}
        />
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

