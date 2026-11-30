export type DeadlineGroupKey = "overdue" | "today" | "upcoming" | "completed";

type Groupable = { due_date: string; due_time: string | null; is_done: boolean; title: string };

/**
 * Splits deadlines into Overdue, Today, Upcoming, and Completed.
 * `now` is the user's local date (YYYY-MM-DD) and time (HH:MM).
 * A deadline due today with a time that has passed counts as overdue;
 * one due today without a time stays in Today until the day ends.
 * Each group is sorted by due date and time (Completed: newest first).
 */
export function groupDeadlines<T extends Groupable>(
  deadlines: T[],
  now: { date: string; time: string },
): Record<DeadlineGroupKey, T[]> {
  const groups: Record<DeadlineGroupKey, T[]> = { overdue: [], today: [], upcoming: [], completed: [] };

  for (const deadline of deadlines) {
    if (deadline.is_done) groups.completed.push(deadline);
    else if (deadline.due_date < now.date) groups.overdue.push(deadline);
    else if (deadline.due_date > now.date) groups.upcoming.push(deadline);
    else if (deadline.due_time && deadline.due_time.slice(0, 5) < now.time) groups.overdue.push(deadline);
    else groups.today.push(deadline);
  }

  const key = (d: Groupable) => `${d.due_date} ${d.due_time?.slice(0, 5) ?? "99:99"}`;
  const ascending = (a: T, b: T) => key(a).localeCompare(key(b)) || a.title.localeCompare(b.title);
  groups.overdue.sort(ascending);
  groups.today.sort(ascending);
  groups.upcoming.sort(ascending);
  groups.completed.sort((a, b) => ascending(b, a));
  return groups;
}
