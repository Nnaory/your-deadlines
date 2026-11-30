import { isValidDate } from "@/lib/schedule/dates";

/** Limits mirror the CHECK constraint on public.notes. */
export const NOTE_LIMITS = { body: 5000 } as const;

export type NoteDraft = { note_date: string; body: string };
export type NoteInput = { note_date: string; body: string };
export type NoteErrors = Partial<Record<keyof NoteDraft, string>>;

export function validateNote(draft: Partial<NoteDraft>): { value?: NoteInput; errors: NoteErrors } {
  const errors: NoteErrors = {};
  const date = String(draft.note_date ?? "").trim();
  const body = String(draft.body ?? "").trim();

  if (!isValidDate(date)) errors.note_date = "Choose a date.";
  if (!body) errors.body = "Write something first.";
  else if (body.length > NOTE_LIMITS.body) errors.body = `Keep it under ${NOTE_LIMITS.body} characters.`;

  if (Object.keys(errors).length > 0) return { errors };
  return { errors, value: { note_date: date, body } };
}
