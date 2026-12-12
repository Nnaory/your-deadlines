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

const DEFAULT_LOCALE = "en-US";

const formatters = new Map<string, Intl.DateTimeFormat>();
/** Cached Intl formatter. Dates are plain calendar days, so everything is formatted in UTC. */
function formatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let found = formatters.get(key);
  if (!found) {
    found = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
    formatters.set(key, found);
  }
  return found;
}

/** "Monday, November 30, 2026" (English order: weekday, month, day, year) */
export const formatLongDate = (value: string, locale = DEFAULT_LOCALE) =>
  formatter(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(parseDate(value));
/** "November 2026" */
export const formatMonthYear = (value: string, locale = DEFAULT_LOCALE) =>
  formatter(locale, { month: "long", year: "numeric" }).format(parseDate(value));
/** "Monday" */
export const formatWeekday = (value: string, locale = DEFAULT_LOCALE) =>
  formatter(locale, { weekday: "long" }).format(parseDate(value));
/** "November 30, 2026" (no weekday) */
export const formatDayMonthYear = (value: string, locale = DEFAULT_LOCALE) =>
  formatter(locale, { day: "numeric", month: "long", year: "numeric" }).format(parseDate(value));
/** "Mon, Nov 30, 2026" for the page header clock */
export const formatShortDate = (value: string, locale = DEFAULT_LOCALE) =>
  formatter(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(parseDate(value));

export function formatWeekRange(anchor: string, locale = DEFAULT_LOCALE): string {
  const days = weekDays(anchor);
  const short = formatter(locale, { day: "numeric", month: "short" });
  const withYear = formatter(locale, { day: "numeric", month: "short", year: "numeric" });
  return `${short.format(parseDate(days[0]))} – ${withYear.format(parseDate(days[6]))}`;
}

/**
 * "Today", "Tomorrow", "Yesterday", or a short date such as "Mon, Nov 2".
 * `words` holds the three translated words, so this file does not know the language.
 */
export function relativeDayLabel(
  value: string,
  today: string,
  words: { today: string; tomorrow: string; yesterday: string },
  locale = DEFAULT_LOCALE,
): string {
  const diff = daysBetween(today, value);
  if (diff === 0) return words.today;
  if (diff === 1) return words.tomorrow;
  if (diff === -1) return words.yesterday;
  return formatter(locale, { weekday: "short", day: "numeric", month: "short" }).format(parseDate(value));
}

/**
 * "Today", "Tomorrow", "Yesterday", or the full weekday name such as "Monday".
 * Used where the full date is printed next to it, so the date is not repeated.
 */
export function relativeWeekdayLabel(
  value: string,
  today: string,
  words: { today: string; tomorrow: string; yesterday: string },
  locale = DEFAULT_LOCALE,
): string {
  const diff = daysBetween(today, value);
  if (diff === 0) return words.today;
  if (diff === 1) return words.tomorrow;
  if (diff === -1) return words.yesterday;
  return formatWeekday(value, locale);
}

/** Short weekday names, Monday first: ["Mon", "Tue", ...] or ["Sen", "Sel", ...]. */
export function weekdayLabels(locale = DEFAULT_LOCALE): string[] {
  const monday = "2026-11-02";
  return Array.from({ length: 7 }, (_, i) => formatter(locale, { weekday: "short" }).format(parseDate(addDays(monday, i))));
}