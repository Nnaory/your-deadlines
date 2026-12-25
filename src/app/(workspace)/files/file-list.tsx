"use client";

import { useState } from "react";
import { ExternalLink, FolderOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Course } from "@/lib/data/courses";
import type { FileLink } from "@/lib/data/files";
import { useT } from "@/lib/i18n/client";
import type { Meeting } from "@/lib/data/meetings";
import { FILE_CATEGORIES, FILE_CATEGORY_LABELS, urlDomain, type FileCategory, type FileDraft } from "@/lib/validation/file";
import type { FormResult } from "@/lib/validation/form-result";
import { createFileAction, deleteFileAction, markFileOpenedAction, updateFileAction } from "./actions";
import { FileForm } from "./file-form";

type Editing = { mode: "add" } | { mode: "edit"; file: FileLink } | null;
type Filter = "all" | FileCategory;

/** Link kinds as badges (docs/DESIGN_NEW.md section 3.1 domain mapping): material blue, summary violet, task info. */
const CATEGORY_TONE: Record<FileCategory, BadgeTone> = { material: "accent", summary: "violet", task: "info" };

type FileListProps = {
  semesterNumber: number;
  /** The folder being shown. Only its links are listed. */
  course: Course;
  courses: Course[];
  meetings: Meeting[];
  files: FileLink[];
};

export function FileList({ semesterNumber, course, courses, meetings, files }: FileListProps) {
  const { t, tm, fmt } = useT();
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
      {t("fl.add")}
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

  const rowActions = (file: FileLink) => (
    <span className="flex shrink-0 items-center">
      <a
        href={file.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => remember(file)}
        aria-label={`${t("cd.openLink", { title: file.title })} ${t("cd.opensNewTab")}`}
        className={buttonClasses("ghost", "px-3")}
      >
        <ExternalLink aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </a>
      <button
        type="button"
        onClick={() => setEditing({ mode: "edit", file })}
        aria-label={t("sch.editAria", { title: file.title })}
        className={buttonClasses("ghost", "px-3")}
      >
        <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        onClick={() => setDeleting(file)}
        aria-label={t("sch.deleteAria", { title: file.title })}
        className={buttonClasses("ghost", "px-3 hover:text-danger")}
      >
        <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </button>
    </span>
  );
  const titleLink = (file: FileLink) => (
    <a
      href={file.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => remember(file)}
      onAuxClick={() => remember(file)}
      className="block min-w-0 py-1 hover:text-link"
    >
      <span className="block truncate font-medium" title={file.title}>
        {file.title}
        <span className="sr-only"> {t("cd.opensNewTab")}</span>
      </span>
      <span className="block truncate font-mono text-caption text-ink-muted">{urlDomain(file.url)}</span>
    </a>
  );
  const meetingText = (file: FileLink) => {
    const meeting = file.meeting_id ? meetingById.get(file.meeting_id) : undefined;
    return meeting ? String(meeting.number).padStart(2, "0") : "—";
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {/* Pill tabs (pattern R1). On phones they scroll sideways inside their own box. */}
        <div role="group" aria-label={t("fl.filterAria")} className="-mx-1 flex max-w-full gap-1 overflow-x-auto px-1 py-0.5 [scrollbar-width:none]">
          {(["all", ...FILE_CATEGORIES] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              onClick={() => setFilter(option)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-label transition-colors ${
                filter === option ? "border-line-strong bg-selected font-medium text-ink" : "border-transparent text-ink-secondary hover:bg-hover hover:text-ink"
              }`}
            >
              {option === "all" ? t("fl.all") : t(FILE_CATEGORY_LABELS[option])}
              <span className="font-mono text-caption">{count(option)}</span>
            </button>
          ))}
        </div>
        {files.length > 0 && addButton}
      </div>

      <StatusMessage message={status.message} />

      {files.length === 0 ? (
        <EmptyState icon={FolderOpen} title={t("fl.emptyTitle")} description={t("fl.emptyBody", { name: course.name })} action={addButton} />
      ) : visible.length === 0 ? (
        <p className="rounded-md border border-dashed border-line-strong bg-surface px-4 py-6 text-body text-ink-secondary">
          {t("fl.noneOfType", { type: t(FILE_CATEGORY_LABELS[filter as FileCategory]).toLowerCase() })}{" "}
          <button type="button" className="inline-flex min-h-11 items-center font-medium text-link underline" onClick={() => setFilter("all")}>
            {t("common.showAll")}
          </button>
        </p>
      ) : (
        <div className="rounded-md border border-line bg-surface">
          <table className="hidden w-full table-fixed text-left md:table">
            <thead className="bg-surface-muted text-label text-ink-secondary">
              <tr className="border-b border-line">
                <th scope="col" className="w-[45%] rounded-tl-md px-4 py-2.5 font-medium">{t("fl.colTitle")}</th>
                <th scope="col" className="px-3 py-2.5 font-medium">{t("sch.fCategory")}</th>
                <th scope="col" className="px-3 py-2.5 font-medium">{t("fl.colMeeting")}</th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium lg:table-cell">{t("fl.colAdded")}</th>
                <th scope="col" className="w-40 rounded-tr-md px-2 py-2.5"><span className="sr-only">{t("course.actions")}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visible.map((file) => (
                <tr key={file.id} className="transition-colors hover:bg-hover">
                  <td className="px-4 py-1">{titleLink(file)}</td>
                  <td className="px-3 py-1">
                    <Badge tone={CATEGORY_TONE[file.category]}>{t(FILE_CATEGORY_LABELS[file.category])}</Badge>
                  </td>
                  <td className="px-3 py-1 font-mono text-data text-ink-secondary">{meetingText(file)}</td>
                  <td className="hidden px-3 py-1 font-mono text-data text-ink-secondary lg:table-cell whitespace-nowrap">{fmt.dayMonthYear(file.created_at.slice(0, 10))}</td>
                  <td className="px-2 py-1 text-right">{rowActions(file)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="divide-y divide-line md:hidden">
            {visible.map((file) => (
              <li key={file.id} className="flex items-center gap-1 px-3 py-1.5">
                <div className="min-w-0 flex-1">
                  {titleLink(file)}
                  <p className="flex items-center gap-2 pb-1 text-caption text-ink-secondary">
                    <Badge tone={CATEGORY_TONE[file.category]}>{t(FILE_CATEGORY_LABELS[file.category])}</Badge>
                    {file.meeting_id && <span>{t("cd.meetingN", { number: meetingById.get(file.meeting_id)?.number ?? "" })}</span>}
                  </p>
                </div>
                {rowActions(file)}
              </li>
            ))}
          </ul>
          <div className="border-t border-line px-2 py-1">
            <button type="button" onClick={() => setEditing({ mode: "add" })} className={buttonClasses("ghost")}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("fl.add")}
            </button>
          </div>
        </div>
      )}
      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.mode === "edit" ? t("fl.editTitle") : t("fl.add")}
        description={editing?.mode === "add" ? `${course.code} · ${t("semester.name", { number: semesterNumber })}` : undefined}
      >
        {editing?.mode === "add" && (
          <FileForm
            initial={draftFor()}
            courses={courses}
            meetings={meetings}
            submitLabel={t("fl.add")}
            pendingLabel={t("common.adding")}
            onSubmit={(file) => mutate(() => createFileAction({ file }))}
            onDone={() => {
              setEditing(null);
              status.show(t("fl.added"));
            }}
            onCancel={() => setEditing(null)}
          />
        )}
        {editing?.mode === "edit" && (
          <FileForm
            initial={draftFor(editing.file)}
            courses={courses}
            meetings={meetings}
            submitLabel={t("common.saveChanges")}
            pendingLabel={t("common.saving")}
            onSubmit={(file) => mutate(() => updateFileAction({ id: editing.file.id, file }))}
            onDone={() => {
              setEditing(null);
              status.show(t("common.changesSaved"));
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("dl.deleteTitle", { title: deleting?.title ?? "" })}
        description={t("fl.deleteBody")}
        confirmLabel={t("fl.deleteConfirm")}
        onConfirm={async () => {
          if (!deleting) return;
          const file = deleting;
          const result = await mutate(() => deleteFileAction(file.id));
          if (!result.ok) return result.error ? tm(result.error) : t("fl.deleteFailed");
          status.show(t("fl.deleted"));
        }}
      />
    </>
  );
}
