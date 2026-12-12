/**
 * The compact text of the user's own app data that is sent with a question (docs/V1_2_PLAN.md 7.2).
 * Pure: the route reads the data with the user's own session (row-level security applies) and passes it in.
 *
 * Included: name and email, semesters, courses and SKS, the weekly schedule and the next 14 days (with event notes),
 * open deadlines and those done in the last 14 days, attendance numbers per course (from the statistics
 * rules, so the AI repeats the app's numbers) with the latest records, and file link TITLES per course.
 * Never included: file addresses (URLs), time notes, the profile photo, passwords or tokens, other users.
 * The nearest things come first; the text is cut at a fixed size.
 */
import { addDays, daysBetween, formatLongDate, weekdayIndex } from "@/lib/schedule/dates";
import { occurrencesInRange, shortTime, type ScheduleEvent } from "@/lib/schedule/occurrences";
import { attendanceStats, isOverdue } from "@/lib/statistics";
import { AI_LIMITS } from "./limits";
import type { ChatNow } from "./request";

export type SnapshotInput = {
  now: ChatNow;
  name: string | null;
  email: string | null;
  semesters: { number: number }[];
  activeSemester: number | null;
  courses: { id: string; name: string; code: string; sks: number }[];
  meetings: { id: string; course_id: string; number: number; date: string | null; attendance: "present" | "absent" | null }[];
  events: ScheduleEvent[];
  deadlines: {
    title: string;
    due_date: string;
    due_time: string | null;
    priority: "low" | "medium" | "high";
    is_done: boolean;
    notes: string | null;
    /** The local day it was marked done, when known. */
    completed_day: string | null;
  }[];
  files: { course_id: string; meeting_id: string | null; category: "material" | "task" | "summary"; title: string }[];
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const UPCOMING_DAYS = 14;
const RECENT_DONE_DAYS = 14;
const LATEST_RECORDS = 3;
/** One line of user text never gets longer than this. */
const LINE_TEXT = 160;

const clip = (text: string, max = LINE_TEXT) => {
  const one = text.replace(/\s+/g, " ").trim();
  return one.length > max ? `${one.slice(0, max - 1)}…` : one;
};

export function buildSnapshot(input: SnapshotInput, maxChars: number = AI_LIMITS.snapshot): string {
  const { now } = input;
  const code = new Map(input.courses.map((c) => [c.id, c.code]));
  const meetingNumber = new Map(input.meetings.map((m) => [m.id, m.number]));
  const sections: { title: string; lines: string[] }[] = [];

  sections.push({
    title: "Now",
    lines: [`Today is ${formatLongDate(now.date, "en-US")} (${now.date}), local time ${now.time}, time zone ${now.timeZone}.`],
  });
  sections.push({
    title: "Student",
    lines: [
      `Name: ${input.name ? clip(input.name, 60) : "not set"}`,
      `Email: ${input.email ?? "unknown"}`,
      `Semesters: ${input.semesters.length ? input.semesters.map((s) => s.number).join(", ") : "none"}; active semester: ${input.activeSemester ?? "none"}`,
    ],
  });
  sections.push({
    title: "Courses of the active semester",
    lines: input.courses.length
      ? [
          ...input.courses.map((c) => `${clip(c.code, 20)}: ${clip(c.name, 80)}, ${c.sks} SKS`),
          `Total: ${input.courses.length} courses, ${input.courses.reduce((s, c) => s + c.sks, 0)} SKS`,
        ]
      : ["No courses yet."],
  });

  const eventLine = (e: ScheduleEvent) =>
    `${shortTime(e.start_time)}-${shortTime(e.end_time)} ${clip(e.title, 80)} (${e.category}${e.course_id && code.get(e.course_id) ? `, ${code.get(e.course_id)}` : ""}${e.location ? `, at ${clip(e.location, 60)}` : ""})${e.notes ? `; notes: ${clip(e.notes, 120)}` : ""}`;
  const upcoming = occurrencesInRange(input.events, now.date, addDays(now.date, UPCOMING_DAYS - 1));
  sections.push({
    title: `Schedule for the next ${UPCOMING_DAYS} days (today first)`,
    lines: upcoming.length
      ? upcoming.map((o) => {
          const ended = o.date === now.date && o.event.end_time.slice(0, 5) <= now.time;
          return `${o.date} ${WEEKDAYS[weekdayIndex(o.date)]} ${eventLine(o.event)}${ended ? " [finished]" : ""}`;
        })
      : ["Nothing scheduled."],
  });

  const open = input.deadlines
    .filter((d) => !d.is_done)
    .sort((a, b) => `${a.due_date} ${a.due_time ?? "23:59"}`.localeCompare(`${b.due_date} ${b.due_time ?? "23:59"}`));
  sections.push({
    title: "Open deadlines (soonest first)",
    lines: open.length
      ? open.map(
          (d) =>
            `${d.due_date}${d.due_time ? ` ${shortTime(d.due_time)}` : " (end of day)"} ${clip(d.title, 100)}, priority ${d.priority}${isOverdue(d, now) ? " [OVERDUE]" : ""}${d.notes ? `; notes: ${clip(d.notes, 120)}` : ""}`,
        )
      : ["No open deadlines."],
  });

  const stats = attendanceStats(input.courses, input.meetings);
  sections.push({
    title: "Attendance per course (a meeting without a record is not held or not recorded, never an absence)",
    lines: stats.rows.length
      ? stats.rows.map((r) => {
          const latest = r.meetings
            .filter((m) => m.attendance !== null)
            .sort((a, b) => b.number - a.number)
            .slice(0, LATEST_RECORDS)
            .map((m) => `meeting ${m.number} ${m.attendance}${m.date ? ` (${m.date})` : ""}`);
          return `${r.course.code}: present ${r.present}, absent ${r.absent}, not recorded ${r.notRecorded}, rate ${r.rate ? `${r.rate.value}%` : "no data yet"}${latest.length ? `; latest: ${latest.join(", ")}` : ""}`;
        })
      : ["No courses."],
  });

  const weekly = input.events.filter((e) => e.repeat === "weekly").sort((a, b) => weekdayIndex(a.date) - weekdayIndex(b.date) || a.start_time.localeCompare(b.start_time));
  sections.push({
    title: "Weekly schedule (repeats every week)",
    lines: weekly.length
      ? weekly.map((e) => `${WEEKDAYS[weekdayIndex(e.date)]} ${eventLine(e)}, from ${e.date}${e.repeat_until ? ` until ${e.repeat_until}` : ""}`)
      : ["No weekly events."],
  });

  const recentDone = input.deadlines.filter((d) => d.is_done && d.completed_day && daysBetween(d.completed_day, now.date) <= RECENT_DONE_DAYS);
  sections.push({
    title: `Deadlines finished in the last ${RECENT_DONE_DAYS} days`,
    lines: recentDone.length ? recentDone.map((d) => `${clip(d.title, 100)}, due ${d.due_date}, finished ${d.completed_day}`) : ["None."],
  });

  sections.push({
    title: "File links per course (titles only)",
    lines: input.courses.length
      ? input.courses.map((c) => {
          const own = input.files.filter((f) => f.course_id === c.id);
          if (own.length === 0) return `${c.code}: no links`;
          return `${c.code}: ${own
            .map((f) => `${f.category} "${clip(f.title, 60)}"${f.meeting_id && meetingNumber.get(f.meeting_id) ? ` (meeting ${meetingNumber.get(f.meeting_id)})` : ""}`)
            .join("; ")}`;
        })
      : ["No courses."],
  });

  // Join in order, cutting at the size limit. Earlier sections are the nearest and most useful.
  const marker = "\n[More data was left out because of the size limit.]";
  let out = "";
  for (const section of sections) {
    const head = `${out ? "\n" : ""}## ${section.title}\n`;
    if (out.length + head.length > maxChars - marker.length) return out + marker;
    out += head;
    for (const line of section.lines) {
      const next = `- ${line}\n`;
      if (out.length + next.length > maxChars - marker.length) return out + marker;
      out += next;
    }
  }
  return out.trimEnd();
}
