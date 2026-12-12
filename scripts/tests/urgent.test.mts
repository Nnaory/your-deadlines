// Checks for the urgent deadline rule and its two levels. Run: npx tsx scripts/tests/urgent.test.mts
import { URGENT_ANGRY_MINUTES, URGENT_LATE_MINUTES, URGENT_WITHIN_MINUTES, findUrgent } from "../../src/lib/deadlines/urgent";

const results: boolean[] = [];
const check = (name: string, ok: boolean, extra = "") => { results.push(ok); console.log(ok ? "ok  " : "FAIL", name, extra); };

const NOW = { date: "2026-12-12", time: "12:00" };
/** A deadline `minutes` after NOW (negative: before). All on the same or the next day, so the time is easy to read. */
function at(minutes: number, extra: Partial<{ id: string; is_done: boolean; due_time: string | null; due_date: string }> = {}) {
  const total = 12 * 60 + minutes;
  const day = Math.floor(total / (24 * 60));
  const rest = ((total % (24 * 60)) + 24 * 60) % (24 * 60);
  const date = `2026-12-${String(12 + day).padStart(2, "0")}`;
  const time = `${String(Math.floor(rest / 60)).padStart(2, "0")}:${String(rest % 60).padStart(2, "0")}`;
  return { id: extra.id ?? `d${minutes}`, title: `T${minutes}`, due_date: extra.due_date ?? date, due_time: extra.due_time === undefined ? time : extra.due_time, is_done: extra.is_done ?? false };
}
const one = (minutes: number) => findUrgent([at(minutes)], NOW)[0];

check("constants: 3 h, 1 h, 3 h late", URGENT_WITHIN_MINUTES === 180 && URGENT_ANGRY_MINUTES === 60 && URGENT_LATE_MINUTES === 180);

// --- boundaries
check("4 hours away: calm", findUrgent([at(240)], NOW).length === 0);
check("exactly 3 hours away: not urgent yet", findUrgent([at(180)], NOW).length === 0);
check("3 hours minus a minute: level 1", one(179)?.level === 1);
check("2 hours away: level 1", one(120)?.level === 1);
check("exactly 1 hour away: still level 1", one(60)?.level === 1);
check("1 hour minus a minute: level 2", one(59)?.level === 2);
check("30 minutes away: level 2", one(30)?.level === 2);
check("due right now (0 minutes): level 2", one(0)?.level === 2 && one(0)?.minutesLeft === 0);
check("1 minute past: level 2 (angry)", one(-1)?.level === 2 && one(-1)?.minutesLeft === -1);
check("2 hours past: level 2", one(-120)?.level === 2);
check("exactly 3 hours past: still urgent, level 2", one(-180)?.level === 2);
check("3 hours and 1 minute past: no longer urgent", findUrgent([at(-181)], NOW).length === 0);
check("a day past: not urgent", findUrgent([at(-1500)], NOW).length === 0);

// --- other rules
check("a done deadline is ignored", findUrgent([at(30, { is_done: true })], NOW).length === 0);
const noTime = { id: "n", title: "No time", due_date: "2026-12-12", due_time: null, is_done: false };
check("no time means end of day (23:59): 11 h 59 min away, calm", findUrgent([noTime], NOW).length === 0);
check("no time, at 21:30 it is 2 h 29 min away: level 1", findUrgent([noTime], { date: "2026-12-12", time: "21:30" })[0]?.level === 1);
check("no time, at 23:30 it is 29 min away: level 2", findUrgent([noTime], { date: "2026-12-12", time: "23:30" })[0]?.level === 2);
check("the next day at 00:30 a no-time deadline of the day before is 31 min past: level 2", findUrgent([noTime], { date: "2026-12-13", time: "00:30" })[0]?.level === 2);

const mixed = findUrgent([at(150), at(20), at(-30), at(300), at(90, { is_done: true })], NOW);
check("nearest first: the most overdue comes before the closest", mixed.map((u) => u.minutesLeft).join(",") === "-30,20,150", mixed.map((u) => u.minutesLeft).join(","));
check("the first item carries the highest level", mixed[0].level === 2 && mixed[mixed.length - 1].level === 1);
check("the list has level 1 only when nothing is closer", findUrgent([at(150), at(100)], NOW)[0].level === 1);

const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
