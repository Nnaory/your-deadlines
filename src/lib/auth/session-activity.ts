/**
 * Automatic sign-out of old sessions (docs/V1_2_PLAN.md section 11.2).
 *
 * Supabase keeps a session alive for as long as the user comes back, and its own inactivity
 * timeout is a Pro plan feature. So the proxy remembers when the user was last seen in a small
 * cookie and signs the user out when the gap is longer than the idle limit.
 *
 * Pure functions only (no cookies, no clock), so they can be checked by a script.
 */

/** Name of the cookie that holds the time (milliseconds since 1970) of the last allowed request. */
export const LAST_SEEN_COOKIE = "yd_last_seen";

/** How long the user may stay away before the session ends. Owner's decision: 7 days. */
export const IDLE_LIMIT_MS = 7 * 24 * 60 * 60 * 1000;

/** The cookie is rewritten at most this often, so not every request sets a cookie. */
export const TOUCH_INTERVAL_MS = 10 * 60 * 1000;

/** A cookie time this far ahead of the server clock is accepted as is (small clock differences). */
export const FUTURE_SKEW_MS = 5 * 60 * 1000;

/** The cookie itself may live a little longer than the longest allowed gap; the check above is the real rule. */
export const LAST_SEEN_COOKIE_MAX_AGE_S = 400 * 24 * 60 * 60;

export type SessionActivity =
  /** Away longer than the limit: sign out. */
  | "expired"
  /** Write the cookie with the current time (first visit, corrupt value, clock change, or the throttle passed). */
  | "touch"
  /** Do nothing. */
  | "keep";

/** The time in the cookie, or null when it is missing or not a plain positive whole number. */
export function parseLastSeen(raw: string | null | undefined): number | null {
  if (!raw || !/^\d{1,15}$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

/**
 * Decides what to do for a request of a signed-in user.
 * - No cookie, a corrupt cookie, or a time clearly in the future: start over with the current time
 *   (so nobody is signed out by the first deployment or by a clock change).
 * - Away for longer than the limit (exactly the limit still counts as present): expired.
 * - Otherwise refresh the cookie, but only when the throttle interval has passed.
 */
export function checkSessionActivity(
  raw: string | null | undefined,
  now: number,
  limitMs: number = IDLE_LIMIT_MS,
): SessionActivity {
  const lastSeen = parseLastSeen(raw);
  if (lastSeen === null) return "touch";
  if (lastSeen - now > FUTURE_SKEW_MS) return "touch";
  const away = now - lastSeen;
  if (away > limitMs) return "expired";
  if (away >= TOUCH_INTERVAL_MS) return "touch";
  return "keep";
}
