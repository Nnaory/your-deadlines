// Checks for the semester statistics. Run: npx tsx scripts/tests/statistics.test.mts
import {
  ACTIVITY_MAX_WEEKS, academicOverview, activityStats, attendanceStats, courseDocumentation, deadlineStats, isOverdue, rate, semesterHighlights,
  type StatCourse, type StatDeadline, type StatFile, type StatMeeting,
} from "../../src/lib/statistics";
import type { ScheduleEvent } from "../../src/lib/schedule/occurrences";

const results: boolean[] = [];
const check = (name: string, ok: boolean, extra = "") => { results.push(ok); console.log(ok ? "ok  " : "FAIL", name, extra); };

// --- rate
check("rate rounds", rate(2, 3)?.value === 67 && rate(2, 3)?.part === 2 && rate(2, 3)?.whole === 3);
check("zero denominator is no data, not 0", rate(0, 0) === null);
check("zero part is 0 %", rate(0, 4)?.value === 0);

// --- data
const A: StatCourse = { id: "A", name: "Algorithms", code: "IF101", sks: 3 };
const B: StatCourse = { id: "B", name: "Databases", code: "IF102", sks: 2 };
const C: StatCourse = { id: "C", name: "Calculus", code: "MA101", sks: 4 };
const m = (id: string, course: string, number: number, attendance: StatMeeting["attendance"]): StatMeeting => ({ id, course_id: course, number, date: null, attendance });
const meetings: StatMeeting[] = [
  m("a1", "A", 1, "present"), m("a2", "A", 2, "present"), m("a3", "A", 3, "absent"), m("a4", "A", 4, null),
  m("b1", "B", 1, "present"), m("b2", "B", 2, "absent"), m("b3", "B", 3, "absent"),
  m("c1", "C", 1, null), m("c2", "C", 2, null),
];
const f = (course: string, meeting: string | null, category: StatFile["category"]): StatFile => ({ course_id: course, meeting_id: meeting, category });
const files: StatFile[] = [
  f("A", "a1", "material"), f("A", "a1", "summary"), f("A", "a2", "material"), f("A", "a4", "material"), f("A", null, "task"), f("A", null, "task"),
  f("B", "b1", "material"), f("B", "b2", "summary"), f("B", null, "task"),
  f("C", "c1", "material"),
];

// --- overview
const ov = academicOverview([A, B, C], meetings);
check("overview: courses and SKS", ov.courses === 3 && ov.sks === 9);
check("overview: attendance = present / recorded (unrecorded never absent)", ov.attendance?.part === 3 && ov.attendance?.whole === 6 && ov.attendance?.value === 50);
check("overview: no meetings recorded is no data", academicOverview([C], meetings.filter((x) => x.course_id === "C")).attendance === null);
check("overview: an empty semester", academicOverview([], []).courses === 0 && academicOverview([], []).attendance === null);

// --- documentation
const doc = courseDocumentation([A, B, C], meetings, files);
const dA = doc.rows.find((r) => r.course.id === "A")!;
const dB = doc.rows.find((r) => r.course.id === "B")!;
const dC = doc.rows.find((r) => r.course.id === "C")!;
check("material coverage counts held meetings only (a4 is not held)", dA.held === 3 && dA.material?.part === 2 && dA.material?.whole === 3 && dA.material.value === 67);
check("summary coverage = with summary / with material", dA.summary?.part === 1 && dA.summary?.whole === 2 && dA.summary.value === 50);
check("a summary without material does not count", dB.summary?.part === 0 && dB.summary?.whole === 1);
check("score = average of the two coverages", dA.score === 59 && dB.score === 17, `${dA.score} ${dB.score}`);
check("a course with no held meeting is not ranked", dC.held === 0 && dC.material === null && dC.score === null);
check("file counts per type include links without a meeting", dA.materialFiles === 3 && dA.taskFiles === 2 && dA.summaryFiles === 1);
check("best documented", doc.best.length === 1 && doc.best[0].course.id === "A");
check("task bar scale", doc.maxTaskFiles === 2);
check("totals", doc.totals.material === 5 && doc.totals.summary === 2 && doc.totals.task === 3);
const tie = courseDocumentation([A, B], [m("x", "A", 1, "present"), m("y", "B", 1, "absent")], [f("A", "x", "material"), f("B", "y", "material")]);
check("ties are shown together", tie.best.length === 2);
check("no files at all: coverage 0 %, summary no data", courseDocumentation([A], [m("x", "A", 1, "present")], []).rows[0].material?.value === 0 && courseDocumentation([A], [m("x", "A", 1, "present")], []).rows[0].summary === null);

// --- attendance
const att = attendanceStats([A, B, C], meetings);
const aA = att.rows.find((r) => r.course.id === "A")!;
check("per course counts", aA.present === 2 && aA.absent === 1 && aA.notRecorded === 1 && aA.rate?.value === 67);
check("grid is in meeting order", aA.meetings.map((x) => x.number).join(",") === "1,2,3,4");
check("best attendance", att.best.length === 1 && att.best[0].course.id === "A");
check("lowest attendance", att.lowest.length === 1 && att.lowest[0].course.id === "B");
check("most absences", att.mostAbsences.length === 1 && att.mostAbsences[0].course.id === "B");
check("a course with nothing recorded has no rate", att.rows.find((r) => r.course.id === "C")!.rate === null);
const one = attendanceStats([A], meetings.filter((x) => x.course_id === "A"));
check("one course is never 'lowest' on its own", one.lowest.length === 0 && one.best.length === 1);
check("no absences: nobody has the most", attendanceStats([A], [m("x", "A", 1, "present")]).mostAbsences.length === 0);

// --- deadlines
const now = { date: "2026-12-12", time: "13:00" };
const d = (id: string, due_date: string, due_time: string | null, priority: StatDeadline["priority"], is_done: boolean, completed_local: string | null): StatDeadline => ({ id, due_date, due_time, priority, is_done, completed_local });
const deadlines = [
  d("1", "2026-12-10", "10:00", "high", true, "2026-12-10 09:00"),   // on time
  d("2", "2026-12-10", null, "medium", true, "2026-12-11 08:00"),    // late (end of day 10th)
  d("3", "2026-12-10", null, "medium", true, null),                  // time unknown
  d("4", "2026-12-12", "12:00", "high", false, null),                // overdue (12:00 < 13:00)
  d("5", "2026-12-12", null, "low", false, null),                    // due end of today: not overdue
  d("6", "2026-12-20", "09:00", "low", false, null),                 // open
];
const ds = deadlineStats(deadlines, now);
check("deadline counts", ds.total === 6 && ds.done === 3 && ds.open === 3, JSON.stringify(ds));
check("overdue: past its time, open", ds.overdue === 1);
check("no time means end of day", !isOverdue(deadlines[4], now) && isOverdue(deadlines[4], { date: "2026-12-13", time: "00:00" }));
check("completion rate", ds.completion?.value === 50);
check("on time, late, time unknown", ds.onTime === 1 && ds.late === 1 && ds.timeUnknown === 1);
check("done exactly at the due time is on time", deadlineStats([d("x", "2026-12-10", "10:00", "low", true, "2026-12-10 10:00")], now).onTime === 1);
check("by priority", ds.byPriority.find((p) => p.priority === "high")!.total === 2 && ds.byPriority.find((p) => p.priority === "high")!.done === 1);
check("no deadlines: completion is no data", deadlineStats([], now).completion === null && deadlineStats([], now).total === 0);

// --- activity
const ev = (id: string, category: ScheduleEvent["category"], date: string, repeat: ScheduleEvent["repeat"], repeat_until: string | null = null): ScheduleEvent =>
  ({ id, title: id, category, course_id: null, location: null, notes: null, date, start_time: "08:00:00", end_time: "09:00:00", repeat, repeat_until });
const events = [ev("w", "class", "2026-11-02", "weekly", "2026-11-30"), ev("s", "study", "2026-11-04", "none"), ev("o", "other", "2026-11-04", "none")];
const act = activityStats(events, "2026-12-12");
check("registered events by category", act.events === 3 && act.categories.class === 1 && act.categories.study === 1 && act.categories.other === 1);
check("range from the first week to the week of today", act.range?.from === "2026-11-02" && act.range?.to === "2026-12-13");
check("occurrences: 5 weekly + 2 one-off", act.range?.occurrences === 7 && act.range.byCategory.class === 5);
check("busiest weekday: Monday (5)", act.range?.busiestWeekdays.join(",") === "0" && act.range.busiestCount === 5);
check("per week counts", act.range?.perWeek[0].count === 3 && act.range.perWeek.length === 6);
check("per day", act.range?.perDay.get("2026-11-04") === 2 && act.range.maxPerDay === 2);
check("no events: no range", activityStats([], "2026-12-12").range === null && activityStats([], "2026-12-12").events === 0);
const long = activityStats([ev("w", "class", "2025-01-06", "weekly", null)], "2026-12-12");
check(`the grid is capped at ${ACTIVITY_MAX_WEEKS} weeks, ending with the current week`, long.range?.perWeek.length === ACTIVITY_MAX_WEEKS && long.range.to === "2026-12-13", String(long.range?.perWeek.length));
const future = activityStats([ev("f", "class", "2026-12-01", "weekly", "2027-01-26")], "2026-12-12");
check("a repeat end after today extends the range", future.range?.to === "2027-01-31");

// --- highlights
const hl = semesterHighlights(doc, att);
check("highlights: best documented and best attendance", hl.bestDocumented[0].id === "A" && hl.bestAttendance[0].id === "A");
check("needs attention names B with both reasons", hl.needsAttention.length === 1 && hl.needsAttention[0].course.id === "B" && hl.needsAttention[0].reasons.join(",") === "attendance,documentation", JSON.stringify(hl.needsAttention));
const solo = semesterHighlights(courseDocumentation([A], meetings, files), attendanceStats([A], meetings));
check("one course: nothing needs attention", solo.needsAttention.length === 0);

const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
