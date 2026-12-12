/**
 * Semester statistics (docs/V1_2_PLAN.md section 5). Pure functions: no clock, no database.
 * "Today" and local times are passed in by the caller (the page reads them on the client).
 *
 * Rules:
 * - Missing data is null ("no data yet"), never 0. A share with a zero denominator is null.
 * - A meeting "has been held" when it has an attendance record. A meeting without a record is
 *   "not held or not recorded" and never counts as an absence.
 * - Attendance and documentation are separate indicators and are never merged into one number.
 */
import { addDays, daysBetween, startOfWeek, weekdayIndex } from "@/lib/schedule/dates";
import { occurrencesInRange, type ScheduleEvent } from "@/lib/schedule/occurrences";

export type StatCourse = { id: string; name: string; code: string; sks: number };
export type StatMeeting = { id: string; course_id: string; number: number; date: string | null; attendance: "present" | "absent" | null };
export type StatFile = { course_id: string; meeting_id: string | null; category: "material" | "task" | "summary" };
export type StatDeadline = {
  id: string;
  due_date: string;
  due_time: string | null;
  priority: "low" | "medium" | "high";
  is_done: boolean;
  /** When it was marked done, in the user's local time ("YYYY-MM-DD HH:MM"). Null when open or unknown. */
  completed_local: string | null;
};

/** A share: `value` is 0 to 100 (rounded), with the counts it came from. */
export type Rate = { value: number; part: number; whole: number };

export function rate(part: number, whole: number): Rate | null {
  if (whole <= 0) return null;
  return { value: Math.round((part / whole) * 100), part, whole };
}

/** The items with the highest (or lowest) score. Ties are returned together. Null scores are skipped. */
function extremes<T>(items: T[], score: (item: T) => number | null, pick: "max" | "min"): T[] {
  const scored = items.map((item) => ({ item, s: score(item) })).filter((x): x is { item: T; s: number } => x.s !== null);
  if (scored.length === 0) return [];
  const best = pick === "max" ? Math.max(...scored.map((x) => x.s)) : Math.min(...scored.map((x) => x.s));
  return scored.filter((x) => x.s === best).map((x) => x.item);
}

// ---------------------------------------------------------------- overview

export function academicOverview(courses: StatCourse[], meetings: StatMeeting[]) {
  const present = meetings.filter((m) => m.attendance === "present").length;
  const recorded = meetings.filter((m) => m.attendance !== null).length;
  return {
    courses: courses.length,
    sks: courses.reduce((sum, c) => sum + c.sks, 0),
    attendance: rate(present, recorded),
  };
}

// ---------------------------------------------------------------- documentation

export type CourseDocumentation = {
  course: StatCourse;
  /** Meetings with an attendance record. */
  held: number;
  /** Held meetings with at least one Material link / held meetings. */
  material: Rate | null;
  /** Held meetings with Material and Summary / held meetings with Material. */
  summary: Rate | null;
  /** Average of the two coverages that exist. Null when no meeting was held. Task links are not part of it. */
  score: number | null;
  materialFiles: number;
  summaryFiles: number;
  taskFiles: number;
};

export function courseDocumentation(courses: StatCourse[], meetings: StatMeeting[], files: StatFile[]) {
  const byMeeting = new Map<string, Set<StatFile["category"]>>();
  for (const f of files) {
    if (!f.meeting_id) continue;
    const set = byMeeting.get(f.meeting_id) ?? new Set();
    set.add(f.category);
    byMeeting.set(f.meeting_id, set);
  }

  const rows: CourseDocumentation[] = courses.map((course) => {
    const held = meetings.filter((m) => m.course_id === course.id && m.attendance !== null);
    const withMaterial = held.filter((m) => byMeeting.get(m.id)?.has("material"));
    const withBoth = withMaterial.filter((m) => byMeeting.get(m.id)?.has("summary"));
    const material = rate(withMaterial.length, held.length);
    const summary = rate(withBoth.length, withMaterial.length);
    const parts = [material, summary].filter((r): r is Rate => r !== null).map((r) => r.value);
    const own = files.filter((f) => f.course_id === course.id);
    return {
      course,
      held: held.length,
      material,
      summary,
      score: held.length > 0 && parts.length > 0 ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : null,
      materialFiles: own.filter((f) => f.category === "material").length,
      summaryFiles: own.filter((f) => f.category === "summary").length,
      taskFiles: own.filter((f) => f.category === "task").length,
    };
  });

  const ranked = rows.filter((r) => r.score !== null);
  return {
    rows,
    best: extremes(ranked, (r) => r.score, "max"),
    /** The course with the most task links, used as the 100% of the task bars. 0 when there are none. */
    maxTaskFiles: Math.max(0, ...rows.map((r) => r.taskFiles)),
    totals: {
      material: files.filter((f) => f.category === "material").length,
      summary: files.filter((f) => f.category === "summary").length,
      task: files.filter((f) => f.category === "task").length,
    },
  };
}

// ---------------------------------------------------------------- attendance

export type CourseAttendance = {
  course: StatCourse;
  present: number;
  absent: number;
  notRecorded: number;
  rate: Rate | null;
  /** Meetings in number order, for the grid. */
  meetings: StatMeeting[];
};

export function attendanceStats(courses: StatCourse[], meetings: StatMeeting[]) {
  const rows: CourseAttendance[] = courses.map((course) => {
    const own = meetings.filter((m) => m.course_id === course.id).sort((a, b) => a.number - b.number);
    const present = own.filter((m) => m.attendance === "present").length;
    const absent = own.filter((m) => m.attendance === "absent").length;
    return { course, present, absent, notRecorded: own.length - present - absent, rate: rate(present, present + absent), meetings: own };
  });
  const withRate = rows.filter((r) => r.rate !== null);
  const spread = withRate.length >= 2 && new Set(withRate.map((r) => r.rate!.value)).size > 1;
  const mostAbsent = Math.max(0, ...rows.map((r) => r.absent));
  return {
    overall: academicOverview(courses, meetings).attendance,
    rows,
    best: extremes(withRate, (r) => r.rate!.value, "max"),
    /** Only when at least two courses differ, so one course is never "lowest" on its own. */
    lowest: spread ? extremes(withRate, (r) => r.rate!.value, "min") : [],
    mostAbsences: mostAbsent > 0 ? rows.filter((r) => r.absent === mostAbsent) : [],
  };
}

// ---------------------------------------------------------------- deadlines

const END_OF_DAY = "23:59";
const dueAt = (d: Pick<StatDeadline, "due_date" | "due_time">) => `${d.due_date} ${d.due_time ? d.due_time.slice(0, 5) : END_OF_DAY}`;

/** Open and past its due moment. A deadline without a time is due at the end of its day. */
export function isOverdue(d: Pick<StatDeadline, "due_date" | "due_time" | "is_done">, now: { date: string; time: string }): boolean {
  return !d.is_done && dueAt(d) < `${now.date} ${now.time}`;
}

export function deadlineStats(deadlines: StatDeadline[], now: { date: string; time: string }) {
  const done = deadlines.filter((d) => d.is_done);
  const timed = done.filter((d) => d.completed_local !== null);
  const byPriority = (["high", "medium", "low"] as const).map((priority) => {
    const items = deadlines.filter((d) => d.priority === priority);
    return { priority, total: items.length, done: items.filter((d) => d.is_done).length };
  });
  return {
    total: deadlines.length,
    done: done.length,
    open: deadlines.length - done.length,
    overdue: deadlines.filter((d) => isOverdue(d, now)).length,
    completion: rate(done.length, deadlines.length),
    byPriority,
    onTime: timed.filter((d) => d.completed_local! <= dueAt(d)).length,
    late: timed.filter((d) => d.completed_local! > dueAt(d)).length,
    /** Done before v1.2 kept the time: shown as "finished (time unknown)", never late or on time. */
    timeUnknown: done.length - timed.length,
  };
}

// ---------------------------------------------------------------- activity

/** The activity grid never grows past this many weeks. */
export const ACTIVITY_MAX_WEEKS = 26;

export function activityStats(events: ScheduleEvent[], today: string) {
  const categories = { class: 0, study: 0, other: 0 };
  for (const e of events) categories[e.category] += 1;
  if (events.length === 0) return { events: 0, categories, range: null };

  // From the first event day to the latest of today, the last one-off day, and the last repeat end.
  const first = events.reduce((min, e) => (e.date < min ? e.date : min), events[0].date);
  let last = today;
  for (const e of events) {
    const end = e.repeat === "weekly" ? e.repeat_until : e.date;
    if (end && end > last) last = end;
  }
  let from = startOfWeek(first);
  const to = addDays(startOfWeek(last), 6);
  // Keep the most recent weeks when the span is longer than the limit.
  const weeks = Math.floor(daysBetween(from, to) / 7) + 1;
  if (weeks > ACTIVITY_MAX_WEEKS) from = addDays(startOfWeek(last), -(ACTIVITY_MAX_WEEKS - 1) * 7);

  const occurrences = occurrencesInRange(events, from, to);
  const perDay = new Map<string, number>();
  const perWeekday = [0, 0, 0, 0, 0, 0, 0];
  const byCategory = { class: 0, study: 0, other: 0 };
  for (const o of occurrences) {
    perDay.set(o.date, (perDay.get(o.date) ?? 0) + 1);
    perWeekday[weekdayIndex(o.date)] += 1;
    byCategory[o.event.category] += 1;
  }
  const weekStarts: string[] = [];
  for (let w = from; w <= to; w = addDays(w, 7)) weekStarts.push(w);
  const perWeek = weekStarts.map((start) => ({
    start,
    count: Array.from({ length: 7 }, (_, i) => perDay.get(addDays(start, i)) ?? 0).reduce((a, b) => a + b, 0),
  }));
  const top = Math.max(...perWeekday);

  return {
    events: events.length,
    categories,
    range: {
      from,
      to,
      occurrences: occurrences.length,
      byCategory,
      perDay,
      perWeek,
      /** Weekday indexes (0 = Monday) with the most activities; empty when there are none. */
      busiestWeekdays: top > 0 ? perWeekday.flatMap((n, i) => (n === top ? [i] : [])) : [],
      busiestCount: top,
      maxPerDay: Math.max(0, ...perDay.values()),
    },
  };
}

// ---------------------------------------------------------------- highlights

export type AttentionReason = "attendance" | "documentation";

export function semesterHighlights(
  documentation: ReturnType<typeof courseDocumentation>,
  attendance: ReturnType<typeof attendanceStats>,
) {
  const ranked = documentation.rows.filter((r) => r.score !== null);
  const docSpread = ranked.length >= 2 && new Set(ranked.map((r) => r.score)).size > 1;
  const lowestDoc = docSpread ? extremes(ranked, (r) => r.score, "min") : [];

  const attention = new Map<string, { course: StatCourse; reasons: AttentionReason[] }>();
  const add = (course: StatCourse, reason: AttentionReason) => {
    const entry = attention.get(course.id) ?? { course, reasons: [] };
    entry.reasons.push(reason);
    attention.set(course.id, entry);
  };
  attendance.lowest.forEach((r) => add(r.course, "attendance"));
  lowestDoc.forEach((r) => add(r.course, "documentation"));

  return {
    bestDocumented: documentation.best.map((r) => r.course),
    bestAttendance: attendance.best.map((r) => r.course),
    needsAttention: [...attention.values()],
  };
}
