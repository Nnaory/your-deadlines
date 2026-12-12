import type { Emotion } from "./emotions";

/**
 * The character's behavior as pure functions (docs/V1_1_PLAN.md section 4.2). No clock, no timers, no React.
 * The component feeds them the situation and a random source, so they can be checked by a script.
 *
 * Priority when several things want the face: panic (angry or worried) > a click > sleepy (night or idle too long)
 * > the first greeting of the day > random moments.
 */

/** Which line bank a spoken line comes from. Most banks are named after an emotion; `done` is for a finished deadline. */
export type LineGroup = Exclude<Emotion, "idle" | "blink"> | "done";

/** 0: calm. 1: a deadline is 1 to 3 hours away (worried). 2: less than 1 hour away or just passed (angry). */
export type PanicLevel = 0 | 1 | 2;

/** How many lines each bank has (keys `ch.<group>.1` to `ch.<group>.N` in the language files). */
export const LINE_COUNTS: Record<LineGroup, number> = {
  happy: 5,
  waving: 4,
  thinking: 5,
  blushing: 5,
  worried: 4,
  angry: 4,
  sleepy: 4,
  talking: 6,
  done: 3,
};

/** Night hours (00:00 to 04:59) make the character sleepy. */
export const NIGHT_UNTIL_HOUR = 5;
/** No input for this long makes the character sleepy. */
export const INACTIVE_AFTER_MS = 2 * 60_000;
/** This many clicks within the window make the character blush. */
export const BLUSH_CLICKS = 5;
export const BLUSH_WINDOW_MS = 8000;

export type Random = () => number;

function choose<T>(items: readonly T[], random: Random): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

/** The resting emotion when nothing else is going on. */
export function baseEmotion(situation: { panic: PanicLevel; hour: number; inactive: boolean }): Emotion {
  if (situation.panic === 2) return "angry";
  if (situation.panic === 1) return "worried";
  if (situation.hour < NIGHT_UNTIL_HOUR || situation.inactive) return "sleepy";
  return "idle";
}

/** Drops clicks that are too old and tells whether the new click makes five in a short time. */
export function registerClick(recent: readonly number[], now: number): { recent: number[]; blush: boolean } {
  const kept = recent.filter((time) => now - time <= BLUSH_WINDOW_MS);
  kept.push(now);
  if (kept.length >= BLUSH_CLICKS) return { recent: [], blush: true };
  return { recent: kept, blush: false };
}

/**
 * The emotion a click brings. Never the same twice in a row.
 * In panic the character stays worried (level 1) or angry (level 2). Many clicks make it blush.
 */
export function pickClickEmotion(input: { base: Emotion; previous: Emotion | null; blush: boolean }, random: Random): Emotion {
  if (input.base === "worried" || input.base === "angry") return input.base;
  if (input.blush) return input.previous === "blushing" ? "happy" : "blushing";
  const pool: Emotion[] = input.base === "sleepy" ? ["sleepy", "happy", "thinking", "talking"] : ["happy", "waving", "thinking", "talking"];
  const options = pool.filter((emotion) => emotion !== input.previous);
  return choose(options, random);
}

/** What the character does when it has been quiet for a while. Never the same twice in a row. */
export function pickMoment(previous: Emotion | null, random: Random): Emotion {
  const pool: Emotion[] = ["thinking", "waving", "talking"];
  return choose(pool.filter((emotion) => emotion !== previous), random);
}

/** A line number (1 to N) from a bank, different from the last one used when the bank has more than one line. */
export function pickLineNumber(group: LineGroup, last: number | null, random: Random): number {
  const count = LINE_COUNTS[group];
  const options = Array.from({ length: count }, (_, i) => i + 1).filter((n) => count === 1 || n !== last);
  return choose(options, random);
}

/** The bank a spoken emotion uses. `idle` and `blink` never speak, so they borrow the neutral bank. */
export function groupFor(emotion: Emotion): LineGroup {
  return emotion === "idle" || emotion === "blink" ? "talking" : emotion;
}

/** Milliseconds until the next blink and the next random moment. */
export function nextBlinkDelay(random: Random): number {
  return 3000 + random() * 3000;
}
export function nextMomentDelay(random: Random): number {
  return 12_000 + random() * 18_000;
}

/** Time to type a line out, and how long it stays after that. */
export const TYPE_MS_PER_CHAR = 28;
export const LINGER_MS = 3500;
