import { isValidDate } from "@/lib/schedule/dates";

/** Limits mirror the CHECK constraints on public.schedules. */
export const SCHEDULE_LIMITS = { title: 200, location: 200, notes: 5000 } as const;

export const CATEGORIES = ["class", "study", "other"] as const;
export const REPEATS = ["none", "weekly"] as const;

export const CATEGORY_LABELS: Record<(typeof CATEGORIES)[number], string> = {
  class: "Class",
  study: "Study",
  other: "Other",
};

export type ScheduleInput = {
  course_id: string | null;
  title: string;
  category: (typeof CATEGORIES)[number];
  date: string;
  start_time: string;
  end_time: string;
  location: string | null;
  notes: string | null;
  repeat: (typeof REPEATS)[number];
  repeat_until: string | null;
};

/** `course_id` is "" when the event is not tied to a course. */
export type ScheduleDraft = {
  course_id: string;
  title: string;
  category: string;
  date: string;
  start_time: string;
  end_time: string;
  location: string;
  notes: string;
  repeat: string;
  repeat_until: string;
};

export type ScheduleErrors = Partial<Record<keyof ScheduleDraft, string>>;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateSchedule(draft: Partial<ScheduleDraft>): { value?: ScheduleInput; errors: ScheduleErrors } {
  const errors: ScheduleErrors = {};
  const text = (value: unknown) => String(value ?? "").trim();

  const courseId = text(draft.course_id);
  const title = text(draft.title);
  const category = text(draft.category);
  const date = text(draft.date);
  const start = text(draft.start_time).slice(0, 5);
  const end = text(draft.end_time).slice(0, 5);
  const location = text(draft.location);
  const notes = text(draft.notes);
  const repeat = text(draft.repeat) || "none";
  const repeatUntil = text(draft.repeat_until);

  if (courseId && !UUID_PATTERN.test(courseId)) errors.course_id = "Choose a course from the list.";
  if (!title) errors.title = "Enter the event name.";
  else if (title.length > SCHEDULE_LIMITS.title) errors.title = `Keep it under ${SCHEDULE_LIMITS.title} characters.`;

  if (!(CATEGORIES as readonly string[]).includes(category)) errors.category = "Choose a category.";

  if (!isValidDate(date)) errors.date = "Enter a valid date.";

  if (!TIME_PATTERN.test(start)) errors.start_time = "Enter the start time.";
  if (!TIME_PATTERN.test(end)) errors.end_time = "Enter the end time.";
  if (!errors.start_time && !errors.end_time && end <= start) errors.end_time = "End time must be after the start time.";

  if (location.length > SCHEDULE_LIMITS.location)
    errors.location = `Keep it under ${SCHEDULE_LIMITS.location} characters.`;
  if (notes.length > SCHEDULE_LIMITS.notes) errors.notes = `Keep it under ${SCHEDULE_LIMITS.notes} characters.`;

  if (!(REPEATS as readonly string[]).includes(repeat)) errors.repeat = "Choose how it repeats.";
  else if (repeat === "weekly" && repeatUntil) {
    if (!isValidDate(repeatUntil)) errors.repeat_until = "Enter a valid date.";
    else if (!errors.date && repeatUntil < date) errors.repeat_until = "Choose a date on or after the first date.";
  }

  if (Object.keys(errors).length > 0) return { errors };

  return {
    errors,
    value: {
      course_id: courseId || null,
      title,
      category: category as ScheduleInput["category"],
      date,
      start_time: start,
      end_time: end,
      location: location || null,
      notes: notes || null,
      repeat: repeat as ScheduleInput["repeat"],
      // An end date only means something for repeating events.
      repeat_until: repeat === "weekly" && repeatUntil ? repeatUntil : null,
    },
  };
}
