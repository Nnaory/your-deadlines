"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Course } from "@/lib/data/courses";
import type { FileLink } from "@/lib/data/files";
import type { Meeting } from "@/lib/data/meetings";
import { FILE_CATEGORIES, FILE_CATEGORY_LABELS, urlDomain, type FileDraft } from "@/lib/validation/file";
import type { FormResult } from "@/lib/validation/form-result";
import { createFileAction, deleteFileAction, updateFileAction } from "./actions";
import { FileForm } from "./file-form";

type Editing = { mode: "add" } | { mode: "edit"; file: FileLink } | null;

type FileListProps = { semesterNumber: number; courses: Course[]; meetings: Meeting[]; files: FileLink[] };

export function FileList({ semesterNumber, courses, meetings, files }: FileListProps) {
  const [courseFilter, setCourseFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<FileLink | null>(null);
  const status = useStatusMessage();
  const serverUpdate = useServerUpdate(files);

  async function mutate<T extends FormResult<string>>(action: () => Promise<T>): Promise<T> {
    const wait = serverUpdate.begin();
    const result = await action();
    if (result.ok) await wait();
    return result;
  }

  if (courses.length === 0) {
    return (
      <EmptyState
        title="Add a course first."
        description={`Links are organized by course. Semester ${semesterNumber} has none yet.`}
        action={
          <Link href="/courses" className={buttonClasses("primary")}>
            Go to Courses
          </Link>
        }
      />
    );
  }

  const courseById = new Map(courses.map((course) => [course.id, course]));
  const meetingById = new Map(meetings.map((meeting) => [meeting.id, meeting]));
  const visible = files.filter(
    (file) => (!courseFilter || file.course_id === courseFilter) && (!categoryFilter || file.category === categoryFilter),
  );
  const filtered = courseFilter !== "" || categoryFilter !== "";

  const addButton = (
    <button type="button" onClick={() => setEditing({ mode: "add" })} className={buttonClasses("primary")}>
      <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
      Add link
    </button>
  );

  const draftFor = (file?: FileLink): FileDraft => ({
    course_id: file?.course_id ?? (courseFilter || (courses.length === 1 ? courses[0].id : "")),
    meeting_id: file?.meeting_id ?? "",
    category: file?.category ?? (categoryFilter || "material"),
    title: file?.title ?? "",
    url: file?.url ?? "",
  });

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <div className="w-52 max-w-full">
            <Select label="Course" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
              <option value="">All courses</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code} · {course.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-40 max-w-full">
            <Select label="Category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All categories</option>
              {FILE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {FILE_CATEGORY_LABELS[category]}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {files.length > 0 && addButton}
      </div>

      <StatusMessage message={status.message} />

      {files.length === 0 ? (
        <EmptyState
          title="No links yet."
          description="Keep Google Drive links to materials, tasks, and summaries in one place."
          action={addButton}
        />
      ) : visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-6 text-sm text-ink-secondary">
          No links match these filters.{" "}
          {filtered && (
            <button
              type="button"
              className="font-medium text-accent underline"
              onClick={() => {
                setCourseFilter("");
                setCategoryFilter("");
              }}
            >
              Clear filters
            </button>
          )}
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {visible.map((file) => {
            const course = courseById.get(file.course_id);
            const meeting = file.meeting_id ? meetingById.get(file.meeting_id) : undefined;
            return (
              <li key={file.id} className="flex items-center gap-1 px-2 py-1 sm:px-3">
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-muted"
                >
                  <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-ink-secondary" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {file.title}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </span>
                    <span className="flex flex-wrap items-center gap-x-3 text-sm text-ink-secondary">
                      <span>{FILE_CATEGORY_LABELS[file.category]}</span>
                      {course && <span className="font-mono">{course.code}</span>}
                      {meeting && <span>Meeting {meeting.number}</span>}
                      <span className="truncate font-mono">{urlDomain(file.url)}</span>
                    </span>
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => setEditing({ mode: "edit", file })}
                  aria-label={`Edit ${file.title}`}
                  className={buttonClasses("ghost", "px-3")}
                >
                  <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(file)}
                  aria-label={`Delete ${file.title}`}
                  className={buttonClasses("ghost", "px-3 hover:text-danger")}
                >
                  <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.mode === "edit" ? "Edit link" : "Add link"}
        description={editing?.mode === "add" ? `Semester ${semesterNumber}` : undefined}
      >
        {editing?.mode === "add" && (
          <FileForm
            initial={draftFor()}
            courses={courses}
            meetings={meetings}
            submitLabel="Add link"
            pendingLabel="Adding…"
            onSubmit={(file) => mutate(() => createFileAction({ file }))}
            onDone={() => {
              setEditing(null);
              status.show("Link added.");
            }}
            onCancel={() => setEditing(null)}
          />
        )}
        {editing?.mode === "edit" && (
          <FileForm
            initial={draftFor(editing.file)}
            courses={courses}
            meetings={meetings}
            submitLabel="Save changes"
            pendingLabel="Saving…"
            onSubmit={(file) => mutate(() => updateFileAction({ id: editing.file.id, file }))}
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
        title={`Delete ${deleting?.title ?? "link"}?`}
        description="Only the link is removed from this app. The file itself stays where it is."
        confirmLabel="Delete link"
        onConfirm={async () => {
          if (!deleting) return;
          const file = deleting;
          const result = await mutate(() => deleteFileAction(file.id));
          if (!result.ok) return result.error ?? "Couldn’t delete the link.";
          status.show("Link deleted.");
        }}
      />
    </>
  );
}
