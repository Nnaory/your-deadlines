import { msg, type MessageKey, type Msg } from "@/lib/i18n";
import { isValidDate } from "@/lib/schedule/dates";

/** Limits mirror the CHECK constraints on public.deadlines. */
export const DEADLINE_LIMITS = { title: 200, notes: 5000 } as const;

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PRIORITY_LABELS: Record<Priority, MessageKey> = { low: "priority.low", medium: "priority.medium", high: "priority.high" };

export type DeadlineInput = {
  title: string;
  due_date: string;
  due_time: string | null;
  priority: Priority;
  notes: string | null;
};

export type DeadlineDraft = {
  title: string;
  due_date: string;
  due_time: string;
  priority: string;
  notes: string;
};

export type DeadlineErrors = Partial<Record<keyof DeadlineDraft, Msg>>;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateDeadline(draft: Partial<DeadlineDraft>): { value?: DeadlineInput; errors: DeadlineErrors } {
  const errors: DeadlineErrors = {};
  const text = (value: unknown) => String(value ?? "").trim();

  const title = text(draft.title);
  const dueDate = text(draft.due_date);
  const dueTime = text(draft.due_time).slice(0, 5);
  const priority = text(draft.priority);
  const notes = text(draft.notes);

  if (!title) errors.title = msg("v.deadlineTitle");
  else if (title.length > DEADLINE_LIMITS.title) errors.title = msg("v.maxChars", { max: DEADLINE_LIMITS.title });

  if (!isValidDate(dueDate)) errors.due_date = msg("v.date");
  if (dueTime && !TIME_PATTERN.test(dueTime)) errors.due_time = msg("v.time");
  if (!(PRIORITIES as readonly string[]).includes(priority)) errors.priority = msg("v.priority");
  if (notes.length > DEADLINE_LIMITS.notes) errors.notes = msg("v.maxChars", { max: DEADLINE_LIMITS.notes });

  if (Object.keys(errors).length > 0) return { errors };

  return {
    errors,
    value: { title, due_date: dueDate, due_time: dueTime || null, priority: priority as Priority, notes: notes || null },
  };
}
