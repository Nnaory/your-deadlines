"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, Clock, ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { Course } from "@/lib/data/courses";
import type { FileLink } from "@/lib/data/files";
import type { Meeting } from "@/lib/data/meetings";
import { formatLongDate } from "@/lib/schedule/dates";
import { localToday, subscribeNever } from "@/lib/schedule/local";
import { FILE_CATEGORIES, FILE_CATEGORY_LABELS, urlDomain } from "@/lib/validation/file";
import type { FormResult } from "@/lib/validation/form-result";
import { ATTENDANCE_LABELS, type AttendanceStatus } from "@/lib/validation/meeting";
import { addMeetingsAction, deleteMeetingAction, setAttendanceAction, updateMeetingAction } from "./actions";
import { AddMeetingsForm, EditMeetingForm } from "./meeting-forms";

type TileState = "present" | "absent" | "unrecorded" | "upcoming";

const TILE_CLASSES: Record<TileState, string> = {
  present: "border border-success bg-success text-accent-contrast",
  absent: "border-2 border-danger bg-surface text-danger",
  unrecorded: "border border-line-strong bg-surface-muted text-ink-secondary",
  upcoming: "border border-dashed border-line-strong bg-transparent text-ink-muted",
};

const STATE_LABELS: Record<TileState, string> = {
  present: "Present",
  absent: "Absent",
  unrecorded: "Not recorded",
  upcoming: "Upcoming",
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
  return <span aria-hidden="true" className={`${className} text-center leading-none`}>·</span>;
}

type Dialogs =
  | { kind: "detail"; meetingId: string }
  | { kind: "edit"; meetingId: string }
  | { kind: "add"; courseId: string }
  | null;

type AttendanceViewProps = { semesterNumber: number; courses: Course[]; meetings: Meeting[]; files: FileLink[] };

export function AttendanceView({ semesterNumber, courses, meetings, files }: AttendanceViewProps) {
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
        title="Add a course first."
        description={`Meetings belong to a course. Semester ${semesterNumber} has none yet.`}
        action={
          <Link href="/courses" className={buttonClasses("primary")}>
            Go to Courses
          </Link>
        }
      />
    );
  }

  if (!today) return <div aria-hidden="true" className="h-64 animate-pulse rounded-xl border border-line bg-surface" />;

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
      if (!result.ok) setRecordError(result.error ?? "Couldn’t save attendance.");
      else status.show(next ? `Meeting ${meeting.number} marked ${ATTENDANCE_LABELS[next].toLowerCase()}.` : "Attendance cleared.");
    } catch {
      setRecordError("Couldn’t save attendance. Check your connection and try again.");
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
              Add meetings
            </button>
          );

          return (
            <section
              key={course.id}
              aria-labelledby={`course-${course.id}`}
              className="rounded-xl border border-line bg-surface p-4 sm:p-5"
            >
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id={`course-${course.id}`} className="font-display text-xl font-semibold">
                    {course.name}
                  </h2>
                  <p className="font-mono text-sm text-ink-secondary">{course.code}</p>
                </div>
                {list.length > 0 && addButton}
              </div>

              {list.length === 0 ? (
                <div className="flex flex-col items-start gap-3">
                  <p className="text-sm text-ink-secondary">No meetings yet. Add them to start recording attendance.</p>
                  {addButton}
                </div>
              ) : (
                <>
                  <p className="mb-3 text-sm text-ink-secondary">
                    <span className="font-mono text-ink">{list.length}</span> {list.length === 1 ? "meeting" : "meetings"} ·{" "}
                    <span className="font-mono text-ink">{present}</span> present ·{" "}
                    <span className="font-mono text-ink">{absent}</span> absent ·{" "}
                    <span className="font-mono text-ink">{list.length - recorded}</span> not recorded
                    {recorded > 0 && (
                      <>
                        {" · "}
                        <span className="font-mono text-ink">{Math.round((present / recorded) * 100)}%</span> attended
                      </>
                    )}
                  </p>
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-2">
                    {list.map((meeting) => {
                      const state = tileState(meeting, today);
                      return (
                        <li key={meeting.id}>
                          <button
                            type="button"
                            onClick={() => setDialog({ kind: "detail", meetingId: meeting.id })}
                            aria-label={`Meeting ${meeting.number}, ${STATE_LABELS[state].toLowerCase()}${
                              meeting.date ? `, ${formatLongDate(meeting.date)}` : ""
                            }`}
                            title={`Meeting ${meeting.number} · ${STATE_LABELS[state]}`}
                            className={`flex h-12 w-full min-w-12 flex-col items-center justify-center gap-0.5 rounded-lg transition-opacity hover:opacity-80 ${TILE_CLASSES[state]}`}
                          >
                            <span className="font-mono text-sm leading-none font-medium">{meeting.number}</span>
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
        title={open ? `Meeting ${open.number}` : "Meeting"}
        description={
          open && openCourse
            ? `${openCourse.code} · ${openCourse.name}${open.date ? ` · ${formatLongDate(open.date)}` : ""}`
            : undefined
        }
      >
        {open && (
          <div className="flex flex-col gap-5">
            <div>
              <p id="attendance-label" className="mb-2 text-sm font-medium">
                Attendance
              </p>
              <div role="group" aria-labelledby="attendance-label" className="grid grid-cols-2 gap-2">
                {(["present", "absent"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={open.attendance === option}
                    disabled={recording}
                    onClick={() => record(open, option)}
                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors disabled:opacity-60 ${
                      open.attendance === option
                        ? option === "present"
                          ? "border-success bg-success text-accent-contrast"
                          : "border-danger border-2 bg-surface text-danger"
                        : "border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted"
                    }`}
                  >
                    <StateIcon state={option} className="size-4" />
                    {ATTENDANCE_LABELS[option]}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-sm text-ink-secondary">
                  {open.attendance ? "Tap the other option to change it." : "Not recorded yet."}
                  {" "}Illness or permission counts as absent.
                </p>
                {open.attendance && (
                  <button
                    type="button"
                    disabled={recording}
                    onClick={() => record(open, null)}
                    className={buttonClasses("ghost", "shrink-0")}
                  >
                    Clear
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
                Delete meeting
              </button>
              <button
                type="button"
                onClick={() => setDialog({ kind: "edit", meetingId: open.id })}
                className={buttonClasses("secondary")}
              >
                <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
                Edit number or date
              </button>
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={dialog?.kind === "edit" && !!open}
        onClose={closeDialog}
        title="Edit meeting"
        description={openCourse ? `${openCourse.code} · ${openCourse.name}` : undefined}
      >
        {dialog?.kind === "edit" && open && (
          <EditMeetingForm
            initial={{ number: String(open.number), date: open.date ?? "" }}
            onSubmit={(meeting) => mutate(() => updateMeetingAction({ id: open.id, meeting }))}
            onDone={() => {
              closeDialog();
              status.show("Changes saved.");
            }}
            onCancel={() => setDialog({ kind: "detail", meetingId: open.id })}
          />
        )}
      </Dialog>

      <Dialog
        open={dialog?.kind === "add" && !!addCourse}
        onClose={closeDialog}
        title="Add meetings"
        description={addCourse ? `${addCourse.code} · ${addCourse.name}` : undefined}
      >
        {dialog?.kind === "add" && addCourse && (
          <AddMeetingsForm
            initialCount={meetings.some((m) => m.course_id === addCourse.id) ? "1" : "16"}
            onSubmit={(count) => mutate(() => addMeetingsAction({ courseId: addCourse.id, count }))}
            onDone={() => {
              closeDialog();
              status.show("Meetings added.");
            }}
            onCancel={closeDialog}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={`Delete meeting ${deleting?.number ?? ""}?`}
        description="Its attendance record is deleted too. Links to this meeting stay in Files, without the meeting."
        confirmLabel="Delete meeting"
        onConfirm={async () => {
          if (!deleting) return;
          const meeting = deleting;
          const result = await mutate(() => deleteMeetingAction(meeting.id));
          if (!result.ok) return result.error ?? "Couldn’t delete the meeting.";
          status.show("Meeting deleted.");
        }}
      />
    </>
  );
}

function Legend() {
  const states: TileState[] = ["present", "absent", "unrecorded", "upcoming"];
  return (
    <ul aria-label="Legend" className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-secondary">
      {states.map((state) => (
        <li key={state} className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={`flex size-6 items-center justify-center rounded-md ${TILE_CLASSES[state]}`}
          >
            <StateIcon state={state} className="size-3" />
          </span>
          {STATE_LABELS[state]}
        </li>
      ))}
    </ul>
  );
}

function MeetingFiles({ files, onNavigate }: { files: FileLink[]; onNavigate: () => void }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">Links</p>
      {files.length === 0 ? (
        <p className="text-sm text-ink-secondary">
          No links for this meeting. Add one in{" "}
          <Link href="/files" onClick={onNavigate} className="font-medium text-accent underline">
            Files
          </Link>{" "}
          and choose this meeting.
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
          {FILE_CATEGORIES.flatMap((category) => files.filter((file) => file.category === category)).map((file) => (
            <li key={file.id}>
              <a
                href={file.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-3 px-3 py-2 hover:bg-surface-muted"
              >
                <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-ink-secondary" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {file.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </span>
                  <span className="text-xs text-ink-secondary">
                    {FILE_CATEGORY_LABELS[file.category]} · <span className="font-mono">{urlDomain(file.url)}</span>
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
