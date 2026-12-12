// Checks for the presence box rules. Run: npx tsx scripts/tests/presence.test.mts
import {
  canRecordNow, checkState, defaultMeetingId, findCheck, isClassWithCourse, isOccurrence, meetingTakenBy, type MeetingLike, type ScheduleCheck,
} from "../../src/lib/schedule/presence";
import { isEmptyFileRow, validatePresence } from "../../src/lib/validation/presence";

const results: boolean[] = [];
const check = (name: string, ok: boolean, extra = "") => { results.push(ok); console.log(ok ? "ok  " : "FAIL", name, extra); };

// --- occurrences (weekly on Mondays from 2026-11-02 to 2026-11-30)
const weekly = { date: "2026-11-02", repeat: "weekly" as const, repeat_until: "2026-11-30" };
check("first day", isOccurrence(weekly, "2026-11-02"));
check("a week later", isOccurrence(weekly, "2026-11-09"));
check("the last day (repeat_until is inclusive)", isOccurrence(weekly, "2026-11-30"));
check("a week after repeat_until", !isOccurrence(weekly, "2026-12-07"));
check("a wrong weekday", !isOccurrence(weekly, "2026-11-10"));
check("before the first day", !isOccurrence(weekly, "2026-10-26"));
check("no end: far in the future still a day", isOccurrence({ ...weekly, repeat_until: null }, "2027-06-07"));
check("over a month and year change", isOccurrence({ date: "2026-12-28", repeat: "weekly", repeat_until: null }, "2027-01-04"));
const once = { date: "2026-11-03", repeat: "none" as const, repeat_until: null };
check("one-off: its day", isOccurrence(once, "2026-11-03"));
check("one-off: a week later is not a day", !isOccurrence(once, "2026-11-10"));

// --- class with course
check("class with course", isClassWithCourse({ category: "class", course_id: "c" }));
check("class without course", !isClassWithCourse({ category: "class", course_id: null }));
check("study with course", !isClassWithCourse({ category: "study", course_id: "c" }));

// --- can record now
const ev = { start_time: "08:00:00" };
const now = { date: "2026-11-09", time: "07:59" };
check("before the start: no", !canRecordNow(ev, "2026-11-09", now));
check("at the start: yes", canRecordNow(ev, "2026-11-09", { ...now, time: "08:00" }));
check("later the same day: yes", canRecordNow(ev, "2026-11-09", { ...now, time: "13:00" }));
check("an earlier day: yes", canRecordNow(ev, "2026-11-02", now));
check("tomorrow: no", !canRecordNow(ev, "2026-11-10", { ...now, time: "23:59" }));

// --- default meeting
const C = "course";
const meetings: MeetingLike[] = [
  { id: "m3", course_id: C, number: 3, date: null, attendance: null },
  { id: "m1", course_id: C, number: 1, date: "2026-11-02", attendance: "present" },
  { id: "m2", course_id: C, number: 2, date: null, attendance: null },
  { id: "x1", course_id: "other", number: 1, date: "2026-11-09", attendance: null },
];
const none: ScheduleCheck[] = [];
check("the meeting with the same date", defaultMeetingId(meetings, C, "2026-11-02", none) === "m1");
check("else the first one without attendance, by number", defaultMeetingId(meetings, C, "2026-11-09", none) === "m2");
check("a meeting of another course is never chosen", defaultMeetingId(meetings, C, "2026-11-09", none) !== "x1");
const checks: ScheduleCheck[] = [{ schedule_id: "e", occurrence_date: "2026-11-16", meeting_id: "m2" }];
check("a meeting checked by another day is skipped", defaultMeetingId(meetings, C, "2026-11-09", checks) === "m3");
const current: ScheduleCheck = { schedule_id: "e", occurrence_date: "2026-11-09", meeting_id: "m3" };
check("a checked day keeps its meeting", defaultMeetingId(meetings, C, "2026-11-09", [...checks, current], current) === "m3");
check("nothing free: null", defaultMeetingId([meetings[1]], C, "2026-11-23", [{ schedule_id: "e", occurrence_date: "2026-11-02", meeting_id: "m1" }]) === null);
check("no meetings: null", defaultMeetingId([], C, "2026-11-09", none) === null);

// --- taken, find, state
check("taken by another day", meetingTakenBy(checks, "m2", "e", "2026-11-09")?.occurrence_date === "2026-11-16");
check("not taken by its own day", meetingTakenBy(checks, "m2", "e", "2026-11-16") === undefined);
check("find the check of a day", findCheck(checks, "e", "2026-11-16")?.meeting_id === "m2" && findCheck(checks, "e", "2026-11-09") === undefined);
check("state follows the attendance of the meeting", checkState({ schedule_id: "e", occurrence_date: "d", meeting_id: "m1" }, meetings) === "present");
check("state without attendance or meeting: checked", checkState({ schedule_id: "e", occurrence_date: "d", meeting_id: null }, meetings) === "checked");
check("no check: null", checkState(undefined, meetings) === null);

// --- validation
const id = "2b1c6f0e-6a64-4a5b-9a51-2f2d6f0f7c11";
const ok = validatePresence({ meeting_id: id, status: "present", files: [] });
check("valid without files", !!ok.value && ok.value.files.length === 0);
check("status is required", !!validatePresence({ meeting_id: id, status: "", files: [] }).errors.status);
check("a meeting is required", !!validatePresence({ meeting_id: "", status: "absent", files: [] }).errors.meeting_id);
const withRows = validatePresence({
  meeting_id: id,
  status: "absent",
  files: [{ category: "material", title: " Slides ", url: " https://drive.google.com/a " }, { category: "task", title: "", url: "" }],
});
check("empty rows are ignored, text is trimmed", withRows.value?.files.length === 1 && withRows.value.files[0].title === "Slides" && withRows.value.files[0].url === "https://drive.google.com/a");
check("an empty row is empty", isEmptyFileRow({ category: "task", title: " ", url: "" }));
const bad = validatePresence({ meeting_id: id, status: "present", files: [{ category: "material", title: "T", url: "javascript:alert(1)" }, { category: "summary", title: "", url: "https://x.example" }] });
check("a bad address and a missing title are field errors", !!bad.errors["file0.url"] && !!bad.errors["file1.title"] && !bad.value);
check("an unknown category is an error", !!validatePresence({ meeting_id: id, status: "present", files: [{ category: "photo", title: "T", url: "https://x.example" }] }).errors["file0.category"]);
const six = Array.from({ length: 6 }, (_, i) => ({ category: "task", title: `T${i}`, url: `https://x.example/${i}` }));
check("six links are too many", !!validatePresence({ meeting_id: id, status: "present", files: six }).errors.files);
check("five links are fine", validatePresence({ meeting_id: id, status: "present", files: six.slice(0, 5) }).value?.files.length === 5);

const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
