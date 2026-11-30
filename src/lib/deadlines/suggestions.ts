import { msg, type Msg } from "@/lib/i18n";
import { parseDate } from "@/lib/schedule/dates";

type Suggestible = {
  id: string;
  title: string;
  due_date: string;
  due_time: string | null;
  priority: "low" | "medium" | "high";
  is_done: boolean;
};

export type Urgency = "overdue" | "today" | "soon" | "week" | "later";

export type Suggestion<T extends Suggestible> = {
  deadline: T;
  score: number;
  urgency: Urgency;
  /** Whole hours until the deadline. Negative when overdue. */
  hoursLeft: number;
  /** Short advice, for example "Do this first". `count` values go to `tp()`. */
  advice: Msg;
  /** Plain reason, for example "Overdue by 3 days". */
  reason: Msg;
};

const PRIORITY_WEIGHT = { low: 1, medium: 2, high: 3 } as const;
const URGENCY_WEIGHT: Record<Urgency, number> = { overdue: 5, today: 4, soon: 3, week: 2, later: 1 };
const END_OF_DAY = 23 * 60 + 59;

function minutesOf(time: string | null): number {
  if (!time) return END_OF_DAY;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** A reason with a count. Picks the singular or plural text the same way `tp()` does. */
function counted(base: "sg.overdueHours" | "sg.overdueDays" | "sg.dueInHours" | "sg.dueInDays", count: number): Msg {
  return msg(count === 1 ? `${base}_one` : `${base}_other`, { count });
}
function describe(urgency: Urgency, hoursLeft: number, daysLeft: number): { advice: Msg; reason: Msg } {
  if (urgency === "overdue") {
    const late = -hoursLeft;
    return {
      advice: msg("sg.doFirst"),
      reason: late < 24 ? counted("sg.overdueHours", Math.max(1, late)) : counted("sg.overdueDays", Math.floor(late / 24)),
    };
  }
  if (urgency === "today") {
    return { advice: msg("sg.finishToday"), reason: hoursLeft < 1 ? msg("sg.dueWithinHour") : counted("sg.dueInHours", hoursLeft) };
  }
  if (urgency === "soon") return { advice: msg("sg.startToday"), reason: counted("sg.dueInDays", Math.max(1, daysLeft)) };
  if (urgency === "week") return { advice: msg("sg.planWeek"), reason: counted("sg.dueInDays", daysLeft) };
  return { advice: msg("sg.keepInView"), reason: counted("sg.dueInDays", daysLeft) };
}
/**
 * Ranks open deadlines by priority and time left.
 *   score = priority weight (low 1, medium 2, high 3) x urgency weight
 *   urgency: overdue 5, within 24 hours 4, within 3 days 3, within 7 days 2, later 1
 * A deadline without a time is due at the end of its day. Ties go to the
 * earlier deadline, then to the higher priority. Done deadlines are ignored.
 * `now` is the user's local date (YYYY-MM-DD) and time (HH:MM).
 */
export function suggestWork<T extends Suggestible>(deadlines: T[], now: { date: string; time: string }): Suggestion<T>[] {
  const nowMs = parseDate(now.date) + minutesOf(now.time) * 60_000;

  return deadlines
    .filter((d) => !d.is_done)
    .map((deadline) => {
      const dueMs = parseDate(deadline.due_date) + minutesOf(deadline.due_time) * 60_000;
      const hoursLeft = Math.floor((dueMs - nowMs) / 3_600_000);
      const daysLeft = Math.ceil((dueMs - nowMs) / 86_400_000);
      const urgency: Urgency =
        dueMs < nowMs ? "overdue" : hoursLeft < 24 ? "today" : hoursLeft < 72 ? "soon" : hoursLeft < 168 ? "week" : "later";
      return {
        deadline,
        score: PRIORITY_WEIGHT[deadline.priority] * URGENCY_WEIGHT[urgency],
        urgency,
        hoursLeft,
        ...describe(urgency, hoursLeft, daysLeft),
        dueMs,
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.dueMs - b.dueMs ||
        PRIORITY_WEIGHT[b.deadline.priority] - PRIORITY_WEIGHT[a.deadline.priority] ||
        a.deadline.title.localeCompare(b.deadline.title),
    )
    .map((s) => ({ deadline: s.deadline, score: s.score, urgency: s.urgency, hoursLeft: s.hoursLeft, advice: s.advice, reason: s.reason }));
}
