"use client";

import { useState } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Course } from "@/lib/data/courses";
import type { FileLink } from "@/lib/data/files";
import type { Meeting } from "@/lib/data/meetings";
import { FILE_CATEGORIES, FILE_CATEGORY_LABELS, urlDomain, type FileCategory, type FileDraft } from "@/lib/validation/file";
import type { FormResult } from "@/lib/validation/form-result";
import { createFileAction, deleteFileAction, markFileOpenedAction, updateFileAction } from "./actions";
import { FileForm } from "./file-form";

type Editing = { mode: "add" } | { mode: "edit"; file: FileLink } | null;
type Filter = "all" | FileCategory;

type FileListProps = {
  semesterNumber: number;
  /** The folder being shown. Only its links are listed. */
  course: Course;
  courses: Course[];
  meetings: Meeting[];
  files: FileLink[];
};

export function FileList({ semesterNumber, course, courses, meetings, files }: FileListProps) {
  const [filter, setFilter] = useState<Filter>("all");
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

  const meetingById = new Map(meetings.map((meeting) => [meeting.id, meeting]));
  const visible = files.filter((file) => filter === "all" || file.category === filter);
  const count = (category: Filter) => (category === "all" ? files.length : files.filter((f) => f.category === category).length);

  const addButton = (
    <button type="button" onClick={() => setEditing({ mode: "add" })} className={buttonClasses("primary")}>
      <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
      Add link
    </button>
  );

  const draftFor = (file?: FileLink): FileDraft => ({
    course_id: file?.course_id ?? course.id,
    meeting_id: file?.meeting_id ?? "",
    category: file?.category ?? (filter === "all" ? "material" : filter),
    title: file?.title ?? "",
    url: file?.url ?? "",
  });

  /** Fire and forget: the link opens either way. */
  const remember = (file: FileLink) => {
    markFileOpenedAction(file.id).catch(() => {});
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter by type" className="flex flex-wrap gap-2">
          {(["all", ...FILE_CATEGORIES] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              onClick={() => setFilter(option)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors ${
                filter === option
                  ? "border-accent bg-accent text-accent-contrast"
                  : "border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted"
              }`}
            >
              {option === "all" ? "All" : FILE_CATEGORY_LABELS[option]}
              <span className="font-mono text-xs">{count(option)}</span>
            </button>
          ))}
        </div>
        {files.length > 0 && addButton}
      </div>

      <StatusMessage message={status.message} />

      {files.length === 0 ? (
        <EmptyState
          title="This folder is empty."
          description={`Add links to materials, tasks, and summaries of ${course.name}.`}
          action={addButton}
        />
      ) : visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-6 text-sm text-ink-secondary">
          No {FILE_CATEGORY_LABELS[filter as FileCategory].toLowerCase()} links in this folder.{" "}
          <button type="button" className="font-medium text-accent underline" onClick={() => setFilter("all")}>
            Show all
          </button>
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {visible.map((file) => {
            const meeting = file.meeting_id ? meetingById.get(file.meeting_id) : undefined;
            return (
              <li key={file.id} className="flex items-center gap-1 px-2 py-1 sm:px-3">
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => remember(file)}
                  onAuxClick={() => remember(file)}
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
        description={editing?.mode === "add" ? `${course.code} · Semester ${semesterNumber}` : undefined}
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
