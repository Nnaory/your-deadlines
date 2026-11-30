import { isValidDate } from "@/lib/schedule/dates";

/** Limits mirror the CHECK constraints on public.meetings. */
export const MEETING_LIMITS = { number: { min: 1, max: 100 }, addAtOnce: { min: 1, max: 30 } } as const;

export type AttendanceStatus = "present" | "absent";
export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = { present: "Present", absent: "Absent" };

export type MeetingDraft = { number: string; date: string };
export type MeetingErrors = Partial<Record<keyof MeetingDraft, string>>;
export type MeetingInput = { number: number; date: string | null };

function toInteger(value: unknown): number | null {
  const text = String(value ?? "").trim();
  return /^\d+$/.test(text) ? Number(text) : null;
}

export function isAttendanceStatus(value: unknown): value is AttendanceStatus {
  return value === "present" || value === "absent";
}

/** How many meetings to add in one step. */
export function parseMeetingCount(value: unknown): { value?: number; error?: string } {
  const { min, max } = MEETING_LIMITS.addAtOnce;
  const count = toInteger(value);
  if (count === null) return { error: "Enter how many meetings to add." };
  if (count < min || count > max) return { error: `Add ${min} to ${max} meetings at a time.` };
  return { value: count };
}

export function validateMeeting(draft: Partial<MeetingDraft>): { value?: MeetingInput; errors: MeetingErrors } {
  const errors: MeetingErrors = {};
  const number = toInteger(draft.number);
  const date = String(draft.date ?? "").trim();
  const { min, max } = MEETING_LIMITS.number;

  if (number === null) errors.number = "Enter the meeting number.";
  else if (number < min || number > max) errors.number = `Use a number from ${min} to ${max}.`;

  if (date && !isValidDate(date)) errors.date = "Enter a valid date.";

  if (Object.keys(errors).length > 0) return { errors };
  return { errors, value: { number: number!, date: date || null } };
}
