import { addDays, daysBetween } from "./dates";

export type ScheduleEvent = {
  id: string;
  title: string;
  category: "class" | "study" | "other";
  course_id: string | null;
  location: string | null;
  notes: string | null;
  date: string;
  start_time: string;
  end_time: string;
  repeat: "none" | "weekly";
  repeat_until: string | null;
};

export type Occurrence = { event: ScheduleEvent; date: string };

/**
 * Expands events into the concrete days they fall on within [from, to]
 * (inclusive, YYYY-MM-DD). Weekly events repeat every 7 days from their
 * first date, up to `repeat_until` when set, otherwise without end.
 * Sorted by day, then start time.
 */
export function occurrencesInRange(events: ScheduleEvent[], from: string, to: string): Occurrence[] {
  const result: Occurrence[] = [];

  for (const event of events) {
    if (event.repeat !== "weekly") {
      if (event.date >= from && event.date <= to) result.push({ event, date: event.date });
      continue;
    }

    const last = event.repeat_until && event.repeat_until < to ? event.repeat_until : to;
    let current = event.date;
    if (current < from) current = addDays(current, Math.ceil(daysBetween(current, from) / 7) * 7);
    for (; current <= last; current = addDays(current, 7)) {
      result.push({ event, date: current });
    }
  }

  return result.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.event.start_time.localeCompare(b.event.start_time) ||
      a.event.title.localeCompare(b.event.title),
  );
}

export function groupByDate(occurrences: Occurrence[]): Map<string, Occurrence[]> {
  const map = new Map<string, Occurrence[]>();
  for (const occurrence of occurrences) {
    const list = map.get(occurrence.date);
    if (list) list.push(occurrence);
    else map.set(occurrence.date, [occurrence]);
  }
  return map;
}

/** "08:00:00" -> "08:00" */
export const shortTime = (value: string) => value.slice(0, 5);
