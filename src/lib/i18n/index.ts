/**
 * Own small language layer (docs/V1_PLAN.md F2).
 * - English is the default. Indonesian must have exactly the same keys
 *   (the type of `id` is `Record<MessageKey, string>`, so a missing key does not compile).
 * - Text can hold `{name}` placeholders.
 * - Counts use two keys, `key_one` and `key_other`, picked by `tp()`.
 * - Server code sends `Msg` objects (a key and values) instead of sentences,
 *   so the screen can translate them in the user's language.
 */
import {
  formatDayMonthYear,
  formatLongDate,
  formatMonthYear,
  formatShortDate,
  formatWeekRange,
  formatWeekday,
  relativeDayLabel,
  relativeWeekdayLabel,
  weekdayLabels,
} from "@/lib/schedule/dates";
import { en } from "./messages/en";
import { id } from "./messages/id";

export type Language = "en" | "id";
export const LANGUAGES: readonly Language[] = ["en", "id"];
export const DEFAULT_LANGUAGE: Language = "en";
export const LANGUAGE_COOKIE = "yd-lang";

export type MessageKey = keyof typeof en;
export type Values = Record<string, string | number>;

/** A message that can cross the server/client boundary. */
export type Msg = { key: MessageKey; values?: Values };
export const msg = (key: MessageKey, values?: Values): Msg => (values ? { key, values } : { key });

type PluralBase<K> = K extends `${infer Base}_one` ? Base : never;
export type PluralKey = PluralBase<MessageKey>;

const dictionaries: Record<Language, Record<MessageKey, string>> = { en, id };

/** Locale used for dates and numbers. Weeks start on Monday in both (own code, not the locale). English uses the English order: weekday, month, day, year. */
export const LOCALES: Record<Language, string> = { en: "en-US", id: "id-ID" };

export function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "id";
}

export function normalizeLanguage(value: unknown): Language {
  return isLanguage(value) ? value : DEFAULT_LANGUAGE;
}

function fill(text: string, values?: Values): string {
  if (!values) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));
}

/** Date helpers already bound to the language. Dates are "YYYY-MM-DD" strings. */
export type DateFormats = {
  /** "Monday, November 30, 2026" */
  long: (date: string) => string;
  /** "November 30, 2026" */
  dayMonthYear: (date: string) => string;
  /** "November 2026" */
  monthYear: (date: string) => string;
  /** "Mon, Nov 30, 2026" */
  short: (date: string) => string;
  /** "Monday" */
  weekday: (date: string) => string;
  /** "Oct 26 – Nov 1, 2026" */
  weekRange: (anchor: string) => string;
  /** "Today", "Tomorrow", "Yesterday", or "Mon, Nov 2" */
  relative: (date: string, today: string) => string;
  /** "Today", "Tomorrow", "Yesterday", or the full weekday ("Monday"), for places that print the full date beside it */
  relativeWeekday: (date: string, today: string) => string;
  /** Short weekday names, Monday first */
  weekdays: () => string[];
};

export type Translator = {
  language: Language;
  locale: string;
  fmt: DateFormats;
  /** Text for a key. */
  t: (key: MessageKey, values?: Values) => string;
  /** Text for a count: uses `<key>_one` for 1 and `<key>_other` otherwise. `{count}` is filled in. */
  tp: (key: PluralKey, count: number, values?: Values) => string;
  /** Text for a message that came from the server. Empty for nothing. */
  tm: (message: Msg | undefined | null) => string;
};

export function createTranslator(language: Language): Translator {
  const dictionary = dictionaries[language];
  const t = (key: MessageKey, values?: Values) => fill(dictionary[key] ?? en[key] ?? key, values);
  const locale = LOCALES[language];
  const fmt: DateFormats = {
    long: (date) => formatLongDate(date, locale),
    dayMonthYear: (date) => formatDayMonthYear(date, locale),
    monthYear: (date) => formatMonthYear(date, locale),
    short: (date) => formatShortDate(date, locale),
    weekday: (date) => formatWeekday(date, locale),
    weekRange: (anchor) => formatWeekRange(anchor, locale),
    relative: (date, today) =>
      relativeDayLabel(date, today, { today: t("common.today"), tomorrow: t("common.tomorrow"), yesterday: t("common.yesterday") }, locale),
    relativeWeekday: (date, today) =>
      relativeWeekdayLabel(date, today, { today: t("common.today"), tomorrow: t("common.tomorrow"), yesterday: t("common.yesterday") }, locale),
    weekdays: () => weekdayLabels(locale),
  };
  return {
    language,
    locale,
    fmt,
    t,
    tp: (key, count, values) => t(`${key}_${count === 1 ? "one" : "other"}` as MessageKey, { count, ...values }),
    tm: (message) => (message ? t(message.key, message.values) : ""),
  };
}
