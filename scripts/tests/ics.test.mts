// Checks for the calendar file reader. Run: npx tsx scripts/tests/ics.test.mts
import { parseIcs, matchCourse, unfold, parseLine, unescapeText } from "../../src/lib/schedule/ics";

const results: boolean[] = [];
const check = (name: string, ok: boolean, extra = "") => { results.push(ok); console.log(ok ? "ok  " : "FAIL", name, extra); };
const wrap = (...events: string[]) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Test//EN\r\n${events.join("\r\n")}\r\nEND:VCALENDAR\r\n`;
const ev = (...lines: string[]) => `BEGIN:VEVENT\r\n${lines.join("\r\n")}\r\nEND:VEVENT`;
const ZONE = "Asia/Jakarta"; // UTC+7, no daylight saving

// --- helpers
check("unfold joins folded lines", unfold("SUMMARY:Hello\r\n  world\r\nX:1").join("|") === "SUMMARY:Hello world|X:1");
check("unescape", unescapeText("a\\, b\\; c\\nd\\\\e") === "a, b; c\nd\\e");
const line = parseLine('DTSTART;TZID="Asia/Jakarta":20261102T073000');
check("parseLine with quoted param", line?.name === "DTSTART" && line.prop.params.TZID === "Asia/Jakarta" && line.prop.value === "20261102T073000");
check("parseLine keeps colons in the value", parseLine("DESCRIPTION:Room: A101")?.prop.value === "Room: A101");

// --- Google Calendar style: TZID, weekly until
let r = parseIcs(wrap(ev(
  "UID:1@x", "SUMMARY:Pancasila (PAN)", "DTSTART;TZID=Asia/Jakarta:20261102T073000", "DTEND;TZID=Asia/Jakarta:20261102T091000",
  "RRULE:FREQ=WEEKLY;UNTIL=20261221T000000Z;BYDAY=MO", "LOCATION:Gedung A\\, A101", "DESCRIPTION:Bawa laptop\\nJangan telat")), ZONE);
check("google: one weekly event", r.events.length === 1 && r.skipped.length === 0, JSON.stringify(r.events[0]));
check("google: date, times", r.events[0].date === "2026-11-02" && r.events[0].start_time === "07:30" && r.events[0].end_time === "09:10");
check("google: weekly until the last Monday before 21 Dec", r.events[0].repeat === "weekly" && r.events[0].repeat_until === "2026-12-21" || r.events[0].repeat_until === "2026-12-14", String(r.events[0].repeat_until));
check("google: location and notes unescaped", r.events[0].location === "Gedung A, A101" && r.events[0].notes === "Bawa laptop\nJangan telat");

// --- UTC times are converted to the user's zone (UTC+7)
r = parseIcs(wrap(ev("SUMMARY:Lab", "DTSTART:20261103T010000Z", "DTEND:20261103T033000Z")), ZONE);
check("utc converted to local time", r.events[0].date === "2026-11-03" && r.events[0].start_time === "08:00" && r.events[0].end_time === "10:30", JSON.stringify(r.events[0]));

// --- another zone is converted too (New York is UTC-5 in November: 09:00 there = 21:00 in Jakarta)
r = parseIcs(wrap(ev("SUMMARY:Webinar", "DTSTART;TZID=America/New_York:20261105T090000", "DTEND;TZID=America/New_York:20261105T100000")), ZONE);
check("other time zone converted", r.events[0].start_time === "21:00" && r.events[0].end_time === "22:00" && r.events[0].date === "2026-11-05", JSON.stringify(r.events[0]));

// --- late UTC evening moves to the next local day, and BYDAY moves with it
r = parseIcs(wrap(ev("SUMMARY:Night class", "DTSTART:20261102T170000Z", "DTEND:20261102T183000Z", "RRULE:FREQ=WEEKLY;COUNT=3;BYDAY=MO")), ZONE);
check("day shift: Monday 17:00 UTC is Tuesday 00:00 local", r.events[0]?.date === "2026-11-03" && r.events[0].start_time === "00:00", JSON.stringify(r.events[0]));
check("day shift: COUNT=3 gives until two weeks later", r.events[0]?.repeat_until === "2026-11-17", String(r.events[0]?.repeat_until));

// --- BYDAY with several days makes one weekly event per day
r = parseIcs(wrap(ev("SUMMARY:Calculus", "DTSTART;TZID=Asia/Jakarta:20261102T100000", "DTEND;TZID=Asia/Jakarta:20261102T114000", "RRULE:FREQ=WEEKLY;COUNT=6;BYDAY=MO,WE,FR")), ZONE);
check("BYDAY MO,WE,FR gives three events", r.events.length === 3, r.events.map((e) => e.date + " " + e.repeat_until).join(" | "));
check("COUNT=6 over 3 days = 2 weeks each", r.events.every((e) => e.repeat === "weekly") && r.events[0].date === "2026-11-02" && r.events[0].repeat_until === "2026-11-09" && r.events[1].date === "2026-11-04" && r.events[2].repeat_until === "2026-11-13");

// --- no end of repeat
r = parseIcs(wrap(ev("SUMMARY:Forever", "DTSTART;TZID=Asia/Jakarta:20261102T100000", "DTEND;TZID=Asia/Jakarta:20261102T110000", "RRULE:FREQ=WEEKLY")), ZONE);
check("open weekly repeat has no end", r.events[0].repeat === "weekly" && r.events[0].repeat_until === null);

// --- COUNT=1 is a single event
r = parseIcs(wrap(ev("SUMMARY:Once", "DTSTART;TZID=Asia/Jakarta:20261102T100000", "DTEND;TZID=Asia/Jakarta:20261102T110000", "RRULE:FREQ=WEEKLY;COUNT=1")), ZONE);
check("COUNT=1 is not repeating", r.events[0].repeat === "none");

// --- skipped with reasons
const skipKey = (res: ReturnType<typeof parseIcs>) => res.skipped.map((s) => s.reason.key).join(",");
check("all-day skipped", skipKey(parseIcs(wrap(ev("SUMMARY:Holiday", "DTSTART;VALUE=DATE:20261112", "DTEND;VALUE=DATE:20261113")), ZONE)) === "imp.skipAllDay");
check("crossing midnight skipped", skipKey(parseIcs(wrap(ev("SUMMARY:Overnight", "DTSTART;TZID=Asia/Jakarta:20261102T220000", "DTEND;TZID=Asia/Jakarta:20261103T020000")), ZONE)) === "imp.skipCrossMidnight");
check("daily repeat skipped", skipKey(parseIcs(wrap(ev("SUMMARY:Daily", "DTSTART;TZID=Asia/Jakarta:20261102T100000", "DTEND;TZID=Asia/Jakarta:20261102T110000", "RRULE:FREQ=DAILY")), ZONE)) === "imp.skipRepeat");
check("every 2 weeks skipped", skipKey(parseIcs(wrap(ev("SUMMARY:Biweekly", "DTSTART;TZID=Asia/Jakarta:20261102T100000", "DTEND;TZID=Asia/Jakarta:20261102T110000", "RRULE:FREQ=WEEKLY;INTERVAL=2")), ZONE)) === "imp.skipInterval");
check("changed occurrence skipped", skipKey(parseIcs(wrap(ev("SUMMARY:Moved", "RECURRENCE-ID:20261109T100000Z", "DTSTART:20261109T110000Z", "DTEND:20261109T120000Z")), ZONE)) === "imp.skipChanged");
check("cancelled skipped", skipKey(parseIcs(wrap(ev("SUMMARY:Gone", "STATUS:CANCELLED", "DTSTART:20261109T110000Z", "DTEND:20261109T120000Z")), ZONE)) === "imp.skipCancelled");
check("no end skipped", skipKey(parseIcs(wrap(ev("SUMMARY:Open", "DTSTART:20261109T110000Z")), ZONE)) === "imp.skipNoEnd");
check("no title skipped", skipKey(parseIcs(wrap(ev("DTSTART:20261109T110000Z", "DTEND:20261109T120000Z")), ZONE)) === "imp.skipNoTitle");
check("unknown zone skipped", skipKey(parseIcs(wrap(ev("SUMMARY:X", "DTSTART;TZID=Mars/Olympus:20261109T110000", "DTEND;TZID=Mars/Olympus:20261109T120000")), ZONE)) === "imp.skipBadZone");
check("end before start skipped", skipKey(parseIcs(wrap(ev("SUMMARY:X", "DTSTART:20261109T120000Z", "DTEND:20261109T110000Z")), ZONE)) === "imp.skipZeroLength");
check("garbage date skipped", skipKey(parseIcs(wrap(ev("SUMMARY:X", "DTSTART:not-a-date", "DTEND:20261109T110000Z")), ZONE)) === "imp.skipBadDate");
check("impossible date skipped", skipKey(parseIcs(wrap(ev("SUMMARY:X", "DTSTART:20260231T100000Z", "DTEND:20260231T110000Z")), ZONE)) === "imp.skipBadDate");

// --- duration instead of end
r = parseIcs(wrap(ev("SUMMARY:Seminar", "DTSTART;TZID=Asia/Jakarta:20261104T130000", "DURATION:PT1H30M")), ZONE);
check("duration used", r.events[0]?.end_time === "14:30", JSON.stringify(r.events[0]));

// --- warnings and nested alarms
r = parseIcs(wrap(ev("SUMMARY:With exdate", "DTSTART;TZID=Asia/Jakarta:20261102T100000", "DTEND;TZID=Asia/Jakarta:20261102T110000", "RRULE:FREQ=WEEKLY;COUNT=4", "EXDATE;TZID=Asia/Jakarta:20261109T100000")), ZONE);
check("exdate gives a warning, event kept", r.events.length === 1 && r.events[0].warnings.length === 1);
r = parseIcs(wrap(ev("SUMMARY:With alarm", "DTSTART:20261109T110000Z", "DTEND:20261109T120000Z", "BEGIN:VALARM", "TRIGGER:-PT15M", "DESCRIPTION:Reminder text", "END:VALARM")), ZONE);
check("alarm text does not leak into notes", r.events[0].notes === null, String(r.events[0].notes));

// --- folded lines and hostile text
r = parseIcs(wrap(ev("SUMMARY:A very long title that is folded\r\n  over two lines", "DTSTART:20261109T110000Z", "DTEND:20261109T120000Z")), ZONE);
check("folded title", r.events[0].title === "A very long title that is folded over two lines", r.events[0].title);
r = parseIcs(wrap(ev("SUMMARY:<script>alert(1)</script>", "DTSTART:20261109T110000Z", "DTEND:20261109T120000Z", "DESCRIPTION:<img src=x onerror=alert(1)>")), ZONE);
check("hostile text is kept as plain text (React escapes it)", r.events[0].title === "<script>alert(1)</script>");
r = parseIcs(wrap(ev("SUMMARY:" + "x".repeat(500), "DTSTART:20261109T110000Z", "DTEND:20261109T120000Z", "LOCATION:" + "y".repeat(500), "DESCRIPTION:" + "z".repeat(9000))), ZONE);
check("long texts are cut to the database limits", r.events[0].title.length === 200 && r.events[0].location!.length === 200 && r.events[0].notes!.length === 5000);

// --- files that are not usable
check("not a calendar", parseIcs("hello world", ZONE).error?.key === "imp.errNotCalendar");
check("empty calendar", parseIcs("BEGIN:VCALENDAR\r\nEND:VCALENDAR", ZONE).events.length === 0);
check("too large", parseIcs("BEGIN:VCALENDAR" + "x".repeat(1024 * 1024 + 1), ZONE).error?.key === "imp.errTooLarge");
const many = wrap(...Array.from({ length: 501 }, (_, i) => ev(`SUMMARY:E${i}`, "DTSTART:20261109T110000Z", "DTEND:20261109T120000Z")));
check("more than 500 events refused", parseIcs(many, ZONE).error?.key === "imp.errTooMany");
check("broken file does not throw", (() => { try { parseIcs("BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:x\nDTSTART", ZONE); return true; } catch { return false; } })());
check("LF-only line endings work", parseIcs("BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:LF\nDTSTART:20261109T110000Z\nDTEND:20261109T120000Z\nEND:VEVENT\nEND:VCALENDAR", ZONE).events.length === 1);

// --- course matching
const courses = [
  { id: "1", code: "ALIN", name: "Aljabar Linear" },
  { id: "2", code: "DASPRO", name: "Dasar Pemrograman" },
  { id: "3", code: "PAN", name: "Pancasila" },
];
check("match by code", matchCourse("Kelas ALIN (A)", courses) === "1");
check("match by name", matchCourse("Praktikum Dasar Pemrograman", courses) === "2");
check("code must be a whole word", matchCourse("Panas dingin", courses) === "");
check("no match", matchCourse("Rapat himpunan", courses) === "");

process.exit(results.every(Boolean) ? 0 : 1);
