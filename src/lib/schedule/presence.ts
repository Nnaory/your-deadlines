/**
 * Rules of the presence box (docs/V1_2_PLAN.md section 4). Pure, so they can be checked by a script.
 * The database checks the same rules again (`private.is_occurrence`, `record_class_attendance`).
 */
import { daysBetween } from "./dates";
import type { ScheduleEvent } from "./occurrences";

/** A checked day of a class event, and the meeting it was. */
export type ScheduleCheck = { schedule_id: string; occurrence_date: string; meeting_id: string | null };

/** The fields of a meeting this module needs. */
export type MeetingLike = { id: string; course_id: string; number: number; date: string | null; attendance: "present" | "absent" | null };

/** Is `date` a real day of the event? One-off: its date. Weekly: its date or every 7 days after, up to repeat_until. */
export function isOccurrence(event: Pick<ScheduleEvent, "date" | "repeat" | "repeat_until">, date: string): boolean {
  if (date < event.date) return false;
  if (event.repeat !== "weekly") return date === event.date;
  if (event.repeat_until && date > event.repeat_until) return false;
  return daysBetween(event.date, date) % 7 === 0;
}

/** The presence shortcut is for classes that have a course. */
export function isClassWithCourse(event: Pick<ScheduleEvent, "category" | "course_id">): boolean {
  return event.category === "class" && event.course_id !== null;
}

/** A class can be recorded from its start time on (the user's local clock). Never before, so a future class is never marked absent. */
export function canRecordNow(event: Pick<ScheduleEvent, "start_time">, date: string, now: { date: string; time: string }): boolean {
  if (date < now.date) return true;
  if (date > now.date) return false;
  return event.start_time.slice(0, 5) <= now.time;
}

export function findCheck(checks: ScheduleCheck[], scheduleId: string, date: string): ScheduleCheck | undefined {
  return checks.find((c) => c.schedule_id === scheduleId && c.occurrence_date === date);
}

/**
 * The meeting suggested for a day: the one that already has this date, else the first one (by number)
 * without attendance that no other day has checked. Null when none fits.
 */
export function defaultMeetingId(
  meetings: MeetingLike[],
  courseId: string,
  date: string,
  checks: ScheduleCheck[],
  current?: ScheduleCheck,
): string | null {
  const own = meetings.filter((m) => m.course_id === courseId).sort((a, b) => a.number - b.number);
  if (current?.meeting_id && own.some((m) => m.id === current.meeting_id)) return current.meeting_id;
  const taken = new Set(checks.filter((c) => c !== current && c.meeting_id).map((c) => c.meeting_id));
  const sameDay = own.find((m) => m.date === date && !taken.has(m.id));
  if (sameDay) return sameDay.id;
  const free = own.find((m) => m.attendance === null && !taken.has(m.id));
  return free?.id ?? null;
}

/** The other day that has already checked this meeting, if any (a meeting belongs to one day only). */
export function meetingTakenBy(checks: ScheduleCheck[], meetingId: string, scheduleId: string, date: string): ScheduleCheck | undefined {
  return checks.find((c) => c.meeting_id === meetingId && !(c.schedule_id === scheduleId && c.occurrence_date === date));
}

/** What a checked day shows: the attendance of its meeting. Null when the day is not checked. */
export function checkState(check: ScheduleCheck | undefined, meetings: MeetingLike[]): "present" | "absent" | "checked" | null {
  if (!check) return null;
  const meeting = check.meeting_id ? meetings.find((m) => m.id === check.meeting_id) : undefined;
  return meeting?.attendance ?? "checked";
}
