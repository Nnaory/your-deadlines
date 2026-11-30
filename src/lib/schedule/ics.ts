/**
 * Reads an iCalendar (.ics) file and turns it into schedule events (docs/V1_PLAN.md F1).
 *
 * Pure functions, no network, no file access. The text of the file is untrusted data.
 *
 * Supported: title, start and end (or duration), location, description, weekly repeat
 * (UNTIL, COUNT, BYDAY with several days), time zones (converted to the user's time zone).
 * Skipped with a reason: all-day events, events that end on another day, repeat rules other
 * than weekly, repeats every N weeks, single changed occurrences, cancelled events.
 * Note (warning, not skipped): dates left out of a repeating event (EXDATE) are not left out here.
 */
import { msg, type Msg } from "@/lib/i18n";
import { addDays, daysBetween, formatDate, isValidDate, parseDate, weekdayIndex } from "./dates";

export const ICS_LIMITS = { maxBytes: 1024 * 1024, maxEvents: 500, maxBlocks: 3000 } as const;

export type ImportEvent = {
  title: string;
  date: string;
  start_time: string;
  end_time: string;
  location: string | null;
  notes: string | null;
  repeat: "none" | "weekly";
  repeat_until: string | null;
  warnings: Msg[];
};
export type SkippedEvent = { title: string; reason: Msg };
export type IcsResult = { events: ImportEvent[]; skipped: SkippedEvent[]; error?: Msg };

type Prop = { value: string; params: Record<string, string> };
type Wall = { date: string; time: string };

// ---------------------------------------------------------------------------- text level

/** Joins folded lines: a line that starts with a space or tab continues the one before. */
export function unfold(text: string): string[] {
  return text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
}

export function unescapeText(value: string): string {
  return value.replace(/\\([nN,;\\])/g, (_, c: string) => (c === "n" || c === "N" ? "\n" : c));
}

/** "DTSTART;TZID=Asia/Jakarta:20261102T073000" -> name, params, value. Colons inside quotes are not separators. */
export function parseLine(line: string): { name: string; prop: Prop } | null {
  let inQuotes = false;
  let colon = -1;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === ":" && !inQuotes) {
      colon = i;
      break;
    }
  }
  if (colon < 1) return null;

  const head = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const parts: string[] = [];
  let current = "";
  inQuotes = false;
  for (const ch of head) {
    if (ch === '"') inQuotes = !inQuotes;
    if (ch === ";" && !inQuotes) {
      parts.push(current);
      current = "";
    } else current += ch;
  }
  parts.push(current);

  const params: Record<string, string> = {};
  for (const part of parts.slice(1)) {
    const eq = part.indexOf("=");
    if (eq > 0) params[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1).replace(/^"|"$/g, "");
  }
  return { name: parts[0].toUpperCase(), prop: { value, params } };
}

// ---------------------------------------------------------------------------- time zones

function isValidZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function zoneParts(ms: number, zone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(ms));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: get("year"), mo: get("month"), d: get("day"), h: get("hour"), mi: get("minute"), s: get("second") };
}

function zoneOffsetMs(ms: number, zone: string): number {
  const p = zoneParts(ms, zone);
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000;
}

/** The moment (UTC milliseconds) when a clock in `zone` shows this date and time. */
function wallToUtc(date: string, hour: number, minute: number, zone: string): number {
  const guess = parseDate(date) + (hour * 60 + minute) * 60_000;
  const first = guess - zoneOffsetMs(guess, zone);
  return guess - zoneOffsetMs(first, zone);
}

function utcToWall(ms: number, zone: string): Wall {
  const p = zoneParts(ms, zone);
  const pad = (n: number) => String(n).padStart(2, "0");
  return { date: `${p.y}-${pad(p.mo)}-${pad(p.d)}`, time: `${pad(p.h)}:${pad(p.mi)}` };
}

type Stamp = { kind: "date" } | { kind: "datetime"; wall: Wall; /** the date as written in the file, before any conversion */ written: string };

/** Reads DTSTART, DTEND, or UNTIL into the user's time zone. */
function readStamp(prop: Prop, userZone: string): Stamp | "badDate" | "badZone" {
  const value = prop.value.trim();
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return "badDate";
  const date = `${m[1]}-${m[2]}-${m[3]}`;
  if (!isValidDate(date)) return "badDate";
  if (m[4] === undefined || prop.params.VALUE === "DATE") return { kind: "date" };

  const hour = Number(m[4]);
  const minute = Number(m[5]);
  if (hour > 23 || minute > 59) return "badDate";
  const wall = { date, time: `${m[4]}:${m[5]}` };

  if (m[7] === "Z") {
    return { kind: "datetime", wall: utcToWall(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), hour, minute), userZone), written: date };
  }
  const zone = prop.params.TZID;
  if (!zone || zone === userZone) return { kind: "datetime", wall, written: date };
  if (!isValidZone(zone)) return "badZone";
  return { kind: "datetime", wall: utcToWall(wallToUtc(date, hour, minute, zone), userZone), written: date };
}

function durationMinutes(value: string): number | null {
  const m = value.trim().match(/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!m) return null;
  const [, w, d, h, mi] = m;
  if (w || d) return null; // days or weeks: not a same-day class
  return Number(h ?? 0) * 60 + Number(mi ?? 0);
}

// ---------------------------------------------------------------------------- repeat rules

const DAY_CODES: Record<string, number> = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };

type Rule =
  | { ok: true; weekdays: number[] | null; until: string | null; count: number | null }
  | { ok: false; reason: Msg };

function parseRule(value: string, userZone: string): Rule {
  const map: Record<string, string> = {};
  for (const part of value.split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0) map[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1);
  }
  const freq = (map.FREQ ?? "").toUpperCase();
  if (freq !== "WEEKLY") return { ok: false, reason: msg("imp.skipRepeat", { rule: freq || "?" }) };
  const interval = map.INTERVAL ? Number(map.INTERVAL) : 1;
  if (!Number.isInteger(interval) || interval !== 1) return { ok: false, reason: msg("imp.skipInterval", { n: map.INTERVAL }) };

  let weekdays: number[] | null = null;
  if (map.BYDAY) {
    weekdays = [];
    for (const token of map.BYDAY.split(",")) {
      const code = token.trim().toUpperCase();
      if (!(code in DAY_CODES)) return { ok: false, reason: msg("imp.skipRepeat", { rule: `BYDAY=${token}` }) };
      weekdays.push(DAY_CODES[code]);
    }
  }

  let until: string | null = null;
  if (map.UNTIL) {
    const stamp = readStamp({ value: map.UNTIL, params: {} }, userZone);
    if (stamp === "badDate" || stamp === "badZone") return { ok: false, reason: msg("imp.skipBadDate") };
    until = stamp.kind === "date" ? formatDate(parseDate(`${map.UNTIL.slice(0, 4)}-${map.UNTIL.slice(4, 6)}-${map.UNTIL.slice(6, 8)}`)) : stamp.wall.date;
  }
  const count = map.COUNT ? Number(map.COUNT) : null;
  if (count !== null && (!Number.isInteger(count) || count < 1)) return { ok: false, reason: msg("imp.skipBadDate") };

  return { ok: true, weekdays, until, count };
}

type Series = { date: string; repeat: "none" | "weekly"; repeat_until: string | null };

/** Turns one weekly rule into the series the app can store (one per weekday). */
function buildSeries(start: string, dayShift: number, rule: Extract<Rule, { ok: true }>): Series[] {
  const startDay = weekdayIndex(start);
  const days = (rule.weekdays ?? [(startDay - dayShift + 7) % 7]).map((d) => (d + dayShift + 7) % 7);
  const unique = [...new Set(days)].sort((a, b) => a - b);

  // every date of the rule, in order, within the limits
  const MAX_WEEKS = 520;
  const dates: string[] = [];
  const open = rule.count === null && rule.until === null;
  const weeks = open ? 1 : MAX_WEEKS;
  const weekStart = addDays(start, -startDay);
  outer: for (let w = 0; w < weeks; w++) {
    for (const d of unique) {
      const date = addDays(weekStart, w * 7 + d);
      if (date < start) continue;
      if (rule.until && date > rule.until) break outer;
      dates.push(date);
      if (rule.count !== null && dates.length >= rule.count) break outer;
    }
  }

  return unique.flatMap((d): Series[] => {
    const own = dates.filter((date) => weekdayIndex(date) === d);
    if (own.length === 0) return [];
    if (open) return [{ date: own[0], repeat: "weekly", repeat_until: null }];
    if (own.length === 1) return [{ date: own[0], repeat: "none", repeat_until: null }];
    return [{ date: own[0], repeat: "weekly", repeat_until: own[own.length - 1] }];
  });
}

// ---------------------------------------------------------------------------- the file

/** Reads the text of an .ics file. `userZone` is the time zone the times are shown in (the device's). */
export function parseIcs(text: string, userZone: string): IcsResult {
  if (text.length > ICS_LIMITS.maxBytes) return { events: [], skipped: [], error: msg("imp.errTooLarge") };
  if (!/BEGIN:VCALENDAR/i.test(text)) return { events: [], skipped: [], error: msg("imp.errNotCalendar") };

  const blocks: Prop[][] = [];
  const names: string[][] = [];
  let current: [string, Prop][] | null = null;
  let depth = 0;
  for (const line of unfold(text)) {
    const upper = line.trim().toUpperCase();
    if (upper === "BEGIN:VEVENT") {
      current = [];
      depth = 0;
      continue;
    }
    if (upper === "END:VEVENT") {
      if (current) {
        blocks.push(current.map((c) => c[1]));
        names.push(current.map((c) => c[0]));
      }
      current = null;
      if (blocks.length > ICS_LIMITS.maxBlocks) return { events: [], skipped: [], error: msg("imp.errTooMany", { max: ICS_LIMITS.maxEvents }) };
      continue;
    }
    if (!current) continue;
    // nested components (alarms) are not events: ignore their lines
    if (upper.startsWith("BEGIN:")) depth++;
    else if (upper.startsWith("END:")) depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      const parsed = parseLine(line);
      if (parsed) current.push([parsed.name, parsed.prop]);
    }
  }

  const events: ImportEvent[] = [];
  const skipped: SkippedEvent[] = [];

  blocks.forEach((props, index) => {
    const get = (name: string) => props[names[index].indexOf(name)] as Prop | undefined;
    const has = (name: string) => names[index].includes(name);
    const title = unescapeText(get("SUMMARY")?.value ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
    const skip = (reason: Msg) => skipped.push({ title: title || "—", reason });

    if (!title) return skip(msg("imp.skipNoTitle"));
    if ((get("STATUS")?.value ?? "").toUpperCase() === "CANCELLED") return skip(msg("imp.skipCancelled"));
    if (has("RECURRENCE-ID")) return skip(msg("imp.skipChanged"));

    const startProp = get("DTSTART");
    if (!startProp) return skip(msg("imp.skipBadDate"));
    const start = readStamp(startProp, userZone);
    if (start === "badDate") return skip(msg("imp.skipBadDate"));
    if (start === "badZone") return skip(msg("imp.skipBadZone"));
    if (start.kind === "date") return skip(msg("imp.skipAllDay"));

    let endWall: Wall;
    const endProp = get("DTEND");
    const durationProp = get("DURATION");
    if (endProp) {
      const end = readStamp(endProp, userZone);
      if (end === "badDate") return skip(msg("imp.skipBadDate"));
      if (end === "badZone") return skip(msg("imp.skipBadZone"));
      if (end.kind === "date") return skip(msg("imp.skipAllDay"));
      endWall = end.wall;
    } else if (durationProp) {
      const minutes = durationMinutes(durationProp.value);
      if (minutes === null || minutes <= 0) return skip(msg("imp.skipCrossMidnight"));
      const ms = parseDate(start.wall.date) + (Number(start.wall.time.slice(0, 2)) * 60 + Number(start.wall.time.slice(3, 5)) + minutes) * 60_000;
      endWall = { date: formatDate(Math.floor(ms / 86_400_000) * 86_400_000), time: new Date(ms).toISOString().slice(11, 16) };
    } else {
      return skip(msg("imp.skipNoEnd"));
    }

    if (endWall.date !== start.wall.date) return skip(msg("imp.skipCrossMidnight"));
    if (endWall.time <= start.wall.time) return skip(msg("imp.skipZeroLength"));

    const location = unescapeText(get("LOCATION")?.value ?? "").replace(/\s+/g, " ").trim().slice(0, 200) || null;
    const notes = unescapeText(get("DESCRIPTION")?.value ?? "").trim().slice(0, 5000) || null;
    const base = { title, start_time: start.wall.time, end_time: endWall.time, location, notes };
    const warnings: Msg[] = has("EXDATE") ? [msg("imp.warnExdate")] : [];

    const rrule = get("RRULE");
    if (!rrule) {
      events.push({ ...base, date: start.wall.date, repeat: "none", repeat_until: null, warnings });
      return;
    }

    const rule = parseRule(rrule.value, userZone);
    if (!rule.ok) return skip(rule.reason);
    const dayShift = daysBetween(start.written, start.wall.date);
    for (const series of buildSeries(start.wall.date, dayShift, rule)) {
      events.push({ ...base, ...series, warnings });
    }
  });

  if (events.length > ICS_LIMITS.maxEvents) {
    return { events: [], skipped, error: msg("imp.errTooMany", { max: ICS_LIMITS.maxEvents }) };
  }
  return { events, skipped };
}

// ---------------------------------------------------------------------------- helpers for the screen

/** Proposes the course of an event from its title: the course code as a word, else the course name inside the title. */
export function matchCourse(title: string, courses: { id: string; code: string; name: string }[]): string {
  const lower = title.toLowerCase();
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const byCode = courses.find((c) => new RegExp(`(^|[^a-z0-9])${escape(c.code.toLowerCase())}([^a-z0-9]|$)`).test(lower));
  if (byCode) return byCode.id;
  const byName = courses.find((c) => c.name.length >= 4 && lower.includes(c.name.toLowerCase()));
  return byName?.id ?? "";
}

/** A key that says two events are the same: title, date, and times. */
export const eventKey = (e: { title: string; date: string; start_time: string; end_time: string }) =>
  `${e.title.trim().toLowerCase()}|${e.date}|${e.start_time.slice(0, 5)}|${e.end_time.slice(0, 5)}`;
