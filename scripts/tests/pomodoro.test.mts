// Checks for the Pomodoro timer logic. Run: npx tsx scripts/tests/pomodoro.test.mts
import {
  DEFAULT_SETTINGS, applySettings, complete, formatClock, initialState, nextPhase, pause, phaseMs, progress,
  remaining, reset, rollover, sanitizeSettings, sanitizeState, setLabel, skip, start,
} from "../../src/lib/pomodoro/timer";

const results: boolean[] = [];
const check = (name: string, ok: boolean, extra = "") => { results.push(ok); console.log(ok ? "ok  " : "FAIL", name, extra); };
const S = DEFAULT_SETTINGS;
const T0 = 1_000_000;
const DAY = "2026-12-01";

// --- settings
check("defaults 25/5/15/4", S.focusMin === 25 && S.shortMin === 5 && S.longMin === 15 && S.rounds === 4);
const bad = sanitizeSettings({ focusMin: 999, shortMin: 0, longMin: "x", rounds: 1, sound: "yes" });
check("sanitize clamps and falls back", bad.focusMin === 120 && bad.shortMin === 1 && bad.longMin === 15 && bad.rounds === 2 && bad.sound === false, JSON.stringify(bad));
check("sanitize rounds decimals", sanitizeSettings({ focusMin: 25.6 }).focusMin === 26);
check("sanitize junk input", sanitizeSettings(null).focusMin === 25 && sanitizeSettings("a").rounds === 4);

// --- clock
check("format 25:00", formatClock(25 * 60_000) === "25:00");
check("format rounds up", formatClock(1) === "00:01" && formatClock(59_001) === "01:00" && formatClock(0) === "00:00");
check("format negative", formatClock(-5) === "00:00");
check("format 120 min", formatClock(120 * 60_000) === "120:00");

// --- start, pause, resume
let s = initialState(S, DAY);
check("initial is idle focus, full length", s.status === "idle" && s.phase === "focus" && s.remainingMs === 25 * 60_000 && s.round === 1);
s = start(s, T0);
check("start sets endsAt", s.status === "running" && s.endsAt === T0 + 25 * 60_000);
check("remaining counts down from timestamps", remaining(s, T0 + 60_000) === 24 * 60_000);
check("remaining never negative", remaining(s, T0 + 99 * 60_000) === 0);
check("start while running changes nothing", start(s, T0 + 5000) === s);
const p = pause(s, T0 + 5 * 60_000);
check("pause keeps what is left", p.status === "paused" && p.endsAt === null && p.remainingMs === 20 * 60_000);
check("remaining while paused is fixed", remaining(p, T0 + 99 * 60_000) === 20 * 60_000);
const r = start(p, T0 + 10 * 60_000);
check("resume continues from what was left", r.endsAt === T0 + 30 * 60_000);
check("pause when not running changes nothing", pause(initialState(S, DAY), T0).status === "idle");

// --- progress
check("progress idle is 0", progress(initialState(S, DAY), S, T0) === 0);
check("progress halfway", Math.abs(progress(start(initialState(S, DAY), T0), S, T0 + 12.5 * 60_000) - 0.5) < 1e-9);

// --- complete
check("complete before the end does nothing", complete(s, T0 + 60_000, S, DAY) === s);
let c = complete(s, T0 + 25 * 60_000, S, DAY);
check("focus ends: short break prepared, not started", c.phase === "short" && c.status === "idle" && c.remainingMs === 5 * 60_000 && c.finished === "focus");
check("focus round is counted", c.todayCount === 1);
c = complete(start(c, T0), T0 + 5 * 60_000, S, DAY);
check("break ends: back to focus, round 2, count unchanged", c.phase === "focus" && c.round === 2 && c.todayCount === 1 && c.finished === "short");
check("starting clears the finished mark", start(c, T0).finished === null);

// --- the long break after the 4th round
let L = initialState(S, DAY);
const order: string[] = [];
let t = T0;
for (let i = 0; i < 8; i++) {
  L = start(L, t);
  t = L.endsAt!;
  L = complete(L, t, S, DAY);
  order.push(L.phase);
}
check("cycle: short, focus, short, focus, short, focus, long, focus", order.join(",") === "short,focus,short,focus,short,focus,long,focus", order.join(","));
check("after the long break the round restarts at 1", L.round === 1 && L.phase === "focus");
check("4 focus rounds counted", L.todayCount === 4, String(L.todayCount));
check("nextPhase after last round is long", nextPhase("focus", 4, 4).phase === "long" && nextPhase("focus", 3, 4).phase === "short");
check("custom rounds = 2", nextPhase("focus", 2, 2).phase === "long");

// --- complete does not run when paused or idle
check("complete ignores paused", complete(p, T0 + 99 * 60_000, S, DAY) === p);
check("complete ignores idle", complete(initialState(S, DAY), T0 + 99 * 60_000, S, DAY).todayCount === 0);

// --- skip and reset
let k = skip(start(initialState(S, DAY), T0), S);
check("skip focus goes to a short break, no count, stopped", k.phase === "short" && k.status === "idle" && k.todayCount === 0 && k.endsAt === null);
k = skip(k, S);
check("skip a break goes to the next focus round", k.phase === "focus" && k.round === 2);
const rs = reset(pause(start(initialState(S, DAY), T0), T0 + 60_000), S);
check("reset restores the full length, stopped", rs.status === "idle" && rs.remainingMs === 25 * 60_000 && rs.phase === "focus");

// --- day change
const old = { ...initialState(S, "2026-11-30"), todayCount: 3 };
check("rollover resets the count on a new day", rollover(old, DAY).todayCount === 0 && rollover(old, DAY).today === DAY);
check("rollover keeps the count on the same day", rollover(old, "2026-11-30") === old);
const crossing = complete({ ...start(old, T0) }, T0 + 25 * 60_000, S, DAY);
check("a round finished after midnight counts for the new day", crossing.todayCount === 1 && crossing.today === DAY);

// --- changing settings
const idle2 = applySettings(initialState(S, DAY), { ...S, focusMin: 50 });
check("new length applies at once while stopped", idle2.remainingMs === 50 * 60_000);
const run2 = applySettings(start(initialState(S, DAY), T0), { ...S, focusMin: 50 });
check("new length waits while running", run2.endsAt === T0 + 25 * 60_000);
check("round is capped by the new round count", applySettings({ ...initialState(S, DAY), round: 4 }, { ...S, rounds: 2 }).round === 2);
check("phaseMs", phaseMs("long", { ...S, longMin: 20 }) === 20 * 60_000);

// --- label
check("label is cut to 60", setLabel(initialState(S, DAY), "x".repeat(100)).label.length === 60);

// --- stored data from the browser is not trusted
check("sanitizeState: junk gives a fresh state", sanitizeState("nope", S, DAY).status === "idle");
check("sanitizeState: running without endsAt becomes idle", sanitizeState({ status: "running", phase: "short" }, S, DAY).status === "idle");
const ok = sanitizeState({ phase: "short", status: "running", endsAt: T0, remainingMs: 1, round: 99, label: "Math", finished: "focus", today: DAY, todayCount: 2 }, S, DAY);
check("sanitizeState: keeps valid data, clamps the round", ok.phase === "short" && ok.endsAt === T0 && ok.round === 4 && ok.label === "Math" && ok.todayCount === 2);
check("sanitizeState: unknown phase falls back to focus", sanitizeState({ phase: "evil" }, S, DAY).phase === "focus");
check("sanitizeState: negative remaining is clamped", sanitizeState({ status: "paused", remainingMs: -5 }, S, DAY).remainingMs === 0);

const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
