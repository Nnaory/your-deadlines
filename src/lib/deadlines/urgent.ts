type Deadlineish = { id: string; title: string; due_date: string; due_time: string | null; is_done: boolean };

/** Open deadlines closer than this (in minutes) make the expression card panic. */
export const URGENT_WITHIN_MINUTES = 3 * 60;
/** A deadline that has just passed (less than this many minutes ago) still counts as urgent. */
export const URGENT_LATE_MINUTES = 3 * 60;
/** Less than this many minutes left (or already passed) is level 2: the character is angry. Level 1 (worried) is above it. */
export const URGENT_ANGRY_MINUTES = 60;
const END_OF_DAY = 23 * 60 + 59;

const toMs = (date: string) => Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));

export type Urgent<T extends Deadlineish> = {
  deadline: T;
  /** Minutes until the deadline. Negative when it has just passed. */
  minutesLeft: number;
  /** 1: 1 to 3 hours left (worried). 2: less than 1 hour left, or passed up to 3 hours ago (angry). */
  level: 1 | 2;
};

/**
 * Open deadlines that are less than 3 hours away (or passed up to 3 hours ago),
 * nearest first, each with a level (see `Urgent.level`). Exactly 3 hours away is not urgent yet;
 * exactly 1 hour away is still level 1; exactly 3 hours past is still urgent. A deadline without a time is due at the end of its day.
 * `now` is the user's local date (YYYY-MM-DD) and time (HH:MM).
 */
export function findUrgent<T extends Deadlineish>(deadlines: T[], now: { date: string; time: string }): Urgent<T>[] {
  const nowMinutes = Number(now.time.slice(0, 2)) * 60 + Number(now.time.slice(3, 5));
  const nowMs = toMs(now.date) + nowMinutes * 60_000;

  return deadlines
    .filter((d) => !d.is_done)
    .map((deadline) => {
      const dueMinutes = deadline.due_time
        ? Number(deadline.due_time.slice(0, 2)) * 60 + Number(deadline.due_time.slice(3, 5))
        : END_OF_DAY;
      const minutesLeft = Math.round((toMs(deadline.due_date) + dueMinutes * 60_000 - nowMs) / 60_000);
      return { deadline, minutesLeft, level: minutesLeft < URGENT_ANGRY_MINUTES ? (2 as const) : (1 as const) };
    })
    .filter((u) => u.minutesLeft < URGENT_WITHIN_MINUTES && u.minutesLeft >= -URGENT_LATE_MINUTES)
    .sort((a, b) => a.minutesLeft - b.minutesLeft);
}