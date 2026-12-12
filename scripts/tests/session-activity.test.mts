// Checks for the automatic sign-out of old sessions. Run: npx tsx scripts/tests/session-activity.test.mts
import {
  FUTURE_SKEW_MS, IDLE_LIMIT_MS, TOUCH_INTERVAL_MS, checkSessionActivity, parseLastSeen,
} from "../../src/lib/auth/session-activity";

const results: boolean[] = [];
const check = (name: string, ok: boolean, extra = "") => { results.push(ok); console.log(ok ? "ok  " : "FAIL", name, extra); };

const NOW = 1_800_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

check("the idle limit is 7 days", IDLE_LIMIT_MS === 7 * DAY);

// --- parsing
check("a plain number parses", parseLastSeen(String(NOW)) === NOW);
check("missing value is null", parseLastSeen(undefined) === null && parseLastSeen(null) === null && parseLastSeen("") === null);
check("text is null", parseLastSeen("abc") === null && parseLastSeen("12ab") === null);
check("negative, decimal, and exponent forms are null", parseLastSeen("-5") === null && parseLastSeen("1.5") === null && parseLastSeen("1e12") === null);
check("zero is null", parseLastSeen("0") === null);
check("a huge number is null", parseLastSeen("9".repeat(20)) === null);

// --- decisions
check("no cookie: start over (touch), nobody is signed out", checkSessionActivity(undefined, NOW) === "touch");
check("corrupt cookie: touch", checkSessionActivity("not-a-time", NOW) === "touch");
check("just seen: keep (throttled)", checkSessionActivity(String(NOW - 1000), NOW) === "keep");
check("one minute ago: keep", checkSessionActivity(String(NOW - 60_000), NOW) === "keep");
check("just under the throttle interval: keep", checkSessionActivity(String(NOW - (TOUCH_INTERVAL_MS - 1)), NOW) === "keep");
check("exactly the throttle interval: touch", checkSessionActivity(String(NOW - TOUCH_INTERVAL_MS), NOW) === "touch");
check("one day ago: touch", checkSessionActivity(String(NOW - DAY), NOW) === "touch");
check("6 days 23 hours ago: touch (still signed in)", checkSessionActivity(String(NOW - (7 * DAY - 3_600_000)), NOW) === "touch");
check("exactly 7 days ago: touch (not longer than the limit)", checkSessionActivity(String(NOW - IDLE_LIMIT_MS), NOW) === "touch");
check("7 days and 1 ms ago: expired", checkSessionActivity(String(NOW - IDLE_LIMIT_MS - 1), NOW) === "expired");
check("30 days ago: expired", checkSessionActivity(String(NOW - 30 * DAY), NOW) === "expired");
check("a time a little ahead (inside the skew): keep", checkSessionActivity(String(NOW + 60_000), NOW) === "keep");
check("exactly at the skew: keep", checkSessionActivity(String(NOW + FUTURE_SKEW_MS), NOW) === "keep");
check("clearly in the future: touch (clock changed), never expired", checkSessionActivity(String(NOW + FUTURE_SKEW_MS + 1), NOW) === "touch");
check("far future: touch", checkSessionActivity(String(NOW + 400 * DAY), NOW) === "touch");
check("a custom limit is used", checkSessionActivity(String(NOW - 2 * DAY), NOW, DAY) === "expired" && checkSessionActivity(String(NOW - 2 * DAY), NOW, 3 * DAY) === "touch");

const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
