"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, Clock, ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import { LoaderBlock } from "@/components/ui/loader";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Course } from "@/lib/data/courses";
import type { FileLink } from "@/lib/data/files";
import type { Meeting } from "@/lib/data/meetings";
import type { MessageKey } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { localToday, subscribeNever } from "@/lib/schedule/local";
import { FILE_CATEGORIES, FILE_CATEGORY_LABELS, urlDomain } from "@/lib/validation/file";
import type { FormResult } from "@/lib/validation/form-result";
import { ATTENDANCE_LABELS, type AttendanceStatus } from "@/lib/validation/meeting";
import { addMeetingsAction, deleteMeetingAction, setAttendanceAction, updateMeetingAction } from "./actions";
import { AddMeetingsForm, EditMeetingForm } from "./meeting-forms";

type TileState = "present" | "absent" | "unrecorded" | "upcoming";

const TILE_CLASSES: Record<TileState, string> = {
  present: "border border-success bg-success-soft text-success",
  absent: "border border-danger bg-danger-soft text-danger",
  unrecorded: "border border-dashed border-line-input bg-surface text-ink-secondary",
  upcoming: "border border-dashed border-line bg-transparent text-ink-muted",
};

const STATE_LABELS: Record<TileState, MessageKey> = {
  present: "attendance.present",
  absent: "attendance.absent",
  unrecorded: "at.unrecorded",
  upcoming: "at.upcoming",
};

function tileState(meeting: Meeting, today: string): TileState {
  if (meeting.attendance) return meeting.attendance;
  if (meeting.date && meeting.date > today) return "upcoming";
  return "unrecorded";
}

function StateIcon({ state, className }: { state: TileState; className: string }) {
  if (state === "present") return <Check aria-hidden="true" className={className} strokeWidth={3} />;
  if (state === "absent") return <X aria-hidden="true" className={className} strokeWidth={3} />;
  if (state === "upcoming") return <Clock aria-hidden="true" className={className} />;
  return (
    <span aria-hidden="true" className={`${className} text-center leading-none`}>
      ·
    </span>
  );
}

type Dialogs =
  | { kind: "detail"; meetingId: string }
  | { kind: "edit"; meetingId: string }
  | { kind: "add"; courseId: string }
  | null;

type AttendanceViewProps = { semesterNumber: number; courses: Course[]; meetings: Meeting[]; files: FileLink[] };

export function AttendanceView({ semesterNumber, courses, meetings, files }: AttendanceViewProps) {
  const { t, tp, tm, fmt } = useT();
  const today = useSyncExternalStore(subscribeNever, localToday, () => null);
  const [dialog, setDialog] = useState<Dialogs>(null);
  const [deleting, setDeleting] = useState<Meeting | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const status = useStatusMessage();
  const serverUpdate = useServerUpdate(meetings);

  async function mutate<T extends FormResult<string>>(action: () => Promise<T>): Promise<T> {
    const wait = serverUpdate.begin();
    const result = await action();
    if (result.ok) await wait();
    return result;
  }

  if (courses.length === 0) {
    return (
      <EmptyState
        title={t("fl.addCourseFirst")}
        description={t("at.noCourseBody", { number: semesterNumber })}
        action={
          <Link href="/courses" className={buttonClasses("primary")}>
            {t("fl.goCourses")}
          </Link>
        }
      />
    );
  }

  if (!today) return <LoaderBlock className="h-64" />;

  const meetingById = new Map(meetings.map((meeting) => [meeting.id, meeting]));
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const open = dialog && dialog.kind !== "add" ? meetingById.get(dialog.meetingId) : undefined;
  const openCourse = open ? courseById.get(open.course_id) : undefined;
  const addCourse = dialog?.kind === "add" ? courseById.get(dialog.courseId) : undefined;

  async function record(meeting: Meeting, next: AttendanceStatus | null) {
    setRecording(true);
    setRecordError(null);
    try {
      const result = await mutate(() => setAttendanceAction({ meetingId: meeting.id, status: next }));
      if (!result.ok) setRecordError(result.error ? tm(result.error) : t("at.saveFailed"));
      else
        status.show(
          next
            ? t("at.marked", { number: meeting.number, status: t(ATTENDANCE_LABELS[next]).toLowerCase() })
            : t("at.cleared"),
        );
    } catch {
      setRecordError(t("at.saveFailedNet"));
    } finally {
      setRecording(false);
    }
  }

  function closeDialog() {
    setDialog(null);
    setRecordError(null);
  }

  return (
    <>
      <Legend />
      <StatusMessage message={status.message} />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {courses.map((course) => {
          const list = meetings.filter((meeting) => meeting.course_id === course.id);
          const present = list.filter((m) => m.attendance === "present").length;
          const absent = list.filter((m) => m.attendance === "absent").length;
          const recorded = present + absent;
          const addButton = (
            <button
              type="button"
              onClick={() => setDialog({ kind: "add", courseId: course.id })}
              className={buttonClasses(list.length === 0 ? "primary" : "secondary")}
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("at.addMeetings")}
            </button>
          );

          return (
            <section
              key={course.id}
              aria-labelledby={`course-${course.id}`}
              className="scroll-mt-20 rounded-md border border-line bg-surface p-4 target:border-primary sm:p-5"
            >
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id={`course-${course.id}`} className="font-display text-h3">
                    {course.name}
                  </h2>
                  <p className="font-mono text-data text-ink-secondary">{course.code}</p>
                </div>
                {list.length > 0 && addButton}
              </div>

              {list.length === 0 ? (
                <div className="flex flex-col items-start gap-3">
                  <p className="text-sm text-ink-secondary">{t("at.noMeetings")}</p>
                  {addButton}
                </div>
              ) : (
                <>
                  <p className="mb-3 text-sm text-ink-secondary">
                    {tp("at.meetingCount", list.length)} · {present} {t("course.present")} · {absent} {t("course.absent")} ·{" "}
                    {list.length - recorded} {t("course.notRecorded")}
                    {recorded > 0 && (
                      <>
                        {" · "}
                        {t("course.attendedPct", { percent: Math.round((present / recorded) * 100) })}
                      </>
                    )}
                  </p>
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
                    {list.map((meeting) => {
                      const state = tileState(meeting, today);
                      return (
                        <li key={meeting.id}>
                          <button
                            type="button"
                            onClick={() => setDialog({ kind: "detail", meetingId: meeting.id })}
                            aria-label={`${t("at.tileAria", { number: String(meeting.number).padStart(2, "0"), state: t(STATE_LABELS[state]).toLowerCase() })}${
                              meeting.date ? `, ${fmt.long(meeting.date)}` : ""
                            }`}
                            title={`${t("cd.meetingN", { number: meeting.number })} · ${t(STATE_LABELS[state])}`}
                            className={`flex h-11 w-full min-w-11 flex-col items-center justify-center gap-0.5 rounded-xs transition-colors hover:border-accent ${TILE_CLASSES[state]}`}
                          >
                            <span className="font-mono text-caption leading-none font-medium">{String(meeting.number).padStart(2, "0")}</span>
                            <StateIcon state={state} className="size-3.5" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </section>
          );
        })}
      </div>

      <Dialog
        open={dialog?.kind === "detail" && !!open}
        onClose={closeDialog}
        title={open ? t("cd.meetingN", { number: open.number }) : ""}
        description={
          open && openCourse
            ? `${openCourse.code} · ${openCourse.name}${open.date ? ` · ${fmt.long(open.date)}` : ""}`
            : undefined
        }
      >
        {open && (
          <div className="flex flex-col gap-5">
            <div>
              <p id="attendance-label" className="mb-2 text-sm font-medium">
                {t("at.attendance")}
              </p>
              <div role="group" aria-labelledby="attendance-label" className="grid grid-cols-2 gap-2">
                {(["present", "absent"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={open.attendance === option}
                    disabled={recording}
                    onClick={() => record(open, option)}
                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border px-4 text-sm font-medium transition-colors disabled:cursor-wait ${
                      open.attendance === option
                        ? option === "present"
                          ? "border-success bg-success-soft text-success"
                          : "border-danger bg-danger-soft text-danger"
                        : "border-line bg-surface text-ink hover:border-line-strong hover:bg-hover"
                    }`}
                  >
                    <StateIcon state={option} className="size-4" />
                    {t(ATTENDANCE_LABELS[option])}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-sm text-ink-secondary">
                  {open.attendance ? t("at.tapOther") : t("at.notRecordedYet")} {t("at.illness")}
                </p>
                {open.attendance && (
                  <button
                    type="button"
                    disabled={recording}
                    onClick={() => record(open, null)}
                    className={buttonClasses("ghost", "shrink-0")}
                  >
                    {t("common.clear")}
                  </button>
                )}
              </div>
              {recordError && (
                <p role="alert" className="mt-2 text-sm text-danger">
                  {recordError}
                </p>
              )}
            </div>

            <MeetingFiles files={files.filter((file) => file.meeting_id === open.id)} onNavigate={closeDialog} />

            <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  setDeleting(open);
                  closeDialog();
                }}
                className={buttonClasses("ghost", "hover:text-danger")}
              >
                <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {t("at.deleteMeeting")}
              </button>
              <button
                type="button"
                onClick={() => setDialog({ kind: "edit", meetingId: open.id })}
                className={buttonClasses("secondary")}
              >
                <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {t("at.editMeeting")}
              </button>
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={dialog?.kind === "edit" && !!open}
        onClose={closeDialog}
        title={t("at.editTitle")}
        description={openCourse ? `${openCourse.code} · ${openCourse.name}` : undefined}
      >
        {dialog?.kind === "edit" && open && (
          <EditMeetingForm
            initial={{ number: String(open.number), date: open.date ?? "" }}
            onSubmit={(meeting) => mutate(() => updateMeetingAction({ id: open.id, meeting }))}
            onDone={() => {
              closeDialog();
              status.show(t("common.changesSaved"));
            }}
            onCancel={() => setDialog({ kind: "detail", meetingId: open.id })}
          />
        )}
      </Dialog>

      <Dialog
        open={dialog?.kind === "add" && !!addCourse}
        onClose={closeDialog}
        title={t("at.addTitle")}
        description={addCourse ? `${addCourse.code} · ${addCourse.name}` : undefined}
      >
        {dialog?.kind === "add" && addCourse && (
          <AddMeetingsForm
            initialCount={meetings.some((m) => m.course_id === addCourse.id) ? "1" : "16"}
            onSubmit={(count) => mutate(() => addMeetingsAction({ courseId: addCourse.id, count }))}
            onDone={() => {
              closeDialog();
              status.show(t("at.added"));
            }}
            onCancel={closeDialog}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("at.deleteTitle", { number: deleting?.number ?? "" })}
        description={t("at.deleteBody")}
        confirmLabel={t("at.deleteMeeting")}
        onConfirm={async () => {
          if (!deleting) return;
          const meeting = deleting;
          const result = await mutate(() => deleteMeetingAction(meeting.id));
          if (!result.ok) return result.error ? tm(result.error) : t("at.deleteFailed");
          status.show(t("at.deleted"));
        }}
      />
    </>
  );
}

function Legend() {
  const { t } = useT();
  const states: TileState[] = ["present", "absent", "unrecorded", "upcoming"];
  return (
    <ul aria-label={t("at.legend")} className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-secondary">
      {states.map((state) => (
        <li key={state} className="flex items-center gap-2">
          <span aria-hidden="true" className={`flex size-6 items-center justify-center rounded-xs ${TILE_CLASSES[state]}`}>
            <StateIcon state={state} className="size-3" />
          </span>
          {t(STATE_LABELS[state])}
        </li>
      ))}
    </ul>
  );
}

function MeetingFiles({ files, onNavigate }: { files: FileLink[]; onNavigate: () => void }) {
  const { t } = useT();
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{t("at.links")}</p>
      {files.length === 0 ? (
        <p className="text-sm text-ink-secondary">
          {t("at.noLinksPre")}{" "}
          <Link href="/files" onClick={onNavigate} className="font-medium text-accent underline">
            {t("nav.files")}
          </Link>{" "}
          {t("at.noLinksPost")}
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-sm border border-line">
          {FILE_CATEGORIES.flatMap((category) => files.filter((file) => file.category === category)).map((file) => (
            <li key={file.id}>
              <a
                href={file.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-3 px-3 py-2 hover:bg-hover"
              >
                <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-ink-secondary" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {file.title}
                    <span className="sr-only"> {t("cd.opensNewTab")}</span>
                  </span>
                  <span className="text-xs text-ink-secondary">
                    {t(FILE_CATEGORY_LABELS[file.category])} · <span className="font-mono">{urlDomain(file.url)}</span>
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
