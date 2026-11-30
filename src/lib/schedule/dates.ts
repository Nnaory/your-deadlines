/**
 * Calendar-date helpers on "YYYY-MM-DD" strings.
 * Dates are plain calendar days with no time zone, matching the `date`
 * column type, so all math runs in UTC and never shifts by a local offset.
 * Weeks start on Monday.
 */

const DAY_MS = 86_400_000;

export function parseDate(value: string): number {
  const [year, month, day] = value.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function formatDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** True for a real calendar day in YYYY-MM-DD form (rejects 2026-02-31). */
export function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return formatDate(parseDate(value)) === value;
}

export function addDays(value: string, days: number): string {
  return formatDate(parseDate(value) + days * DAY_MS);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseDate(to) - parseDate(from)) / DAY_MS);
}

/** 0 = Monday ... 6 = Sunday. */
export function weekdayIndex(value: string): number {
  return (new Date(parseDate(value)).getUTCDay() + 6) % 7;
}

export function startOfWeek(value: string): string {
  return addDays(value, -weekdayIndex(value));
}

export function startOfMonth(value: string): string {
  return `${value.slice(0, 7)}-01`;
}

export function addMonths(value: string, months: number): string {
  const [year, month] = value.split("-").map(Number);
  const index = year * 12 + (month - 1) + months;
  const nextYear = Math.floor(index / 12);
  const nextMonth = (index % 12) + 1;
  return `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
}

/** Days shown by a month grid: whole Monday-to-Sunday weeks covering the month. */
export function monthGridDays(anchor: string): string[] {
  const first = startOfMonth(anchor);
  const next = addMonths(first, 1);
  const lastDay = addDays(next, -1);
  const start = startOfWeek(first);
  const end = addDays(startOfWeek(lastDay), 6);
  return Array.from({ length: daysBetween(start, end) + 1 }, (_, i) => addDays(start, i));
}

export function weekDays(anchor: string): string[] {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function dayOfMonth(value: string): number {
  return Number(value.slice(8, 10));
}

const longDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const monthYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const shortDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const weekdayLong = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });

export const formatLongDate = (value: string) => longDate.format(parseDate(value));
export const formatMonthYear = (value: string) => monthYear.format(parseDate(value));
export const formatWeekday = (value: string) => weekdayLong.format(parseDate(value));

export function formatWeekRange(anchor: string): string {
  const days = weekDays(anchor);
  const first = days[0];
  const last = days[6];
  const year = last.slice(0, 4);
  return `${shortDay.format(parseDate(first))} to ${shortDay.format(parseDate(last))} ${year}`;
}

const shortWeekdayDay = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** "Today", "Tomorrow", "Yesterday", or a short date such as "Mon, 2 Nov". */
export function relativeDayLabel(value: string, today: string): string {
  const diff = daysBetween(today, value);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return shortWeekdayDay.format(parseDate(value));
}

export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
