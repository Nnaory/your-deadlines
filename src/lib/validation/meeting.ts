import { msg, type MessageKey, type Msg } from "@/lib/i18n";
import { isValidDate } from "@/lib/schedule/dates";

/** Limits mirror the CHECK constraints on public.meetings. */
export const MEETING_LIMITS = { number: { min: 1, max: 100 }, addAtOnce: { min: 1, max: 30 } } as const;

export type AttendanceStatus = "present" | "absent";
export const ATTENDANCE_LABELS: Record<AttendanceStatus, MessageKey> = { present: "attendance.present", absent: "attendance.absent" };

export type MeetingDraft = { number: string; date: string };
export type MeetingErrors = Partial<Record<keyof MeetingDraft, Msg>>;
export type MeetingInput = { number: number; date: string | null };

function toInteger(value: unknown): number | null {
  const text = String(value ?? "").trim();
  return /^\d+$/.test(text) ? Number(text) : null;
}

export function isAttendanceStatus(value: unknown): value is AttendanceStatus {
  return value === "present" || value === "absent";
}

/** How many meetings to add in one step. */
export function parseMeetingCount(value: unknown): { value?: number; error?: Msg } {
  const { min, max } = MEETING_LIMITS.addAtOnce;
  const count = toInteger(value);
  if (count === null) return { error: msg("v.meetingCount") };
  if (count < min || count > max) return { error: msg("v.meetingCountRange", { min, max }) };
  return { value: count };
}

export function validateMeeting(draft: Partial<MeetingDraft>): { value?: MeetingInput; errors: MeetingErrors } {
  const errors: MeetingErrors = {};
  const number = toInteger(draft.number);
  const date = String(draft.date ?? "").trim();
  const { min, max } = MEETING_LIMITS.number;

  if (number === null) errors.number = msg("v.meetingNumber");
  else if (number < min || number > max) errors.number = msg("v.numberRange", { min, max });

  if (date && !isValidDate(date)) errors.date = msg("v.date");

  if (Object.keys(errors).length > 0) return { errors };
  return { errors, value: { number: number!, date: date || null } };
}
