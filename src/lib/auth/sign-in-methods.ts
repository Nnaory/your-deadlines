/**
 * Pure rules about how an account signs in (docs/V1_3_PLAN.md section 2).
 * No clock and no server access in here: the caller passes the time in.
 */

/** An identity as Supabase Auth lists it for a user (only the part used here). */
export type IdentityLike = { provider: string };

/** How recent the last sign-in must be before delete or reset account works for a Google-only account (plan A2, 10 minutes). */
export const RECENT_SIGN_IN_LIMIT_MS = 10 * 60 * 1000;
/** A last sign-in a little in the future (clock difference between servers) still counts as just now. */
const FUTURE_SKEW_MS = 60 * 1000;

/** The account can sign in with an email and a password. */
export function hasPasswordIdentity(identities: readonly IdentityLike[] | null | undefined): boolean {
  return (identities ?? []).some((identity) => identity.provider === "email");
}

export function hasGoogleIdentity(identities: readonly IdentityLike[] | null | undefined): boolean {
  return (identities ?? []).some((identity) => identity.provider === "google");
}

/** True when `lastSignInAt` (an ISO time from Auth) is at most `limitMs` before `now`. Missing or unreadable times are not recent. */
export function isRecentSignIn(lastSignInAt: string | null | undefined, now: number, limitMs: number = RECENT_SIGN_IN_LIMIT_MS): boolean {
  if (!lastSignInAt) return false;
  const time = Date.parse(lastSignInAt);
  if (!Number.isFinite(time)) return false;
  const age = now - time;
  return age >= -FUTURE_SKEW_MS && age <= limitMs;
}

/** Longest profile name the database accepts (see `PROFILE_LIMITS`). Kept here so this file stays free of imports. */
const NAME_MAX = 60;

/**
 * The name Google sends in the user metadata, cut to the profile limit.
 * Returns null when there is no usable name. Never reads the photo (plan A4).
 */
export function nameFromGoogleMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const record = metadata as Record<string, unknown>;
  for (const key of ["full_name", "name"]) {
    const value = record[key];
    if (typeof value !== "string") continue;
    const name = Array.from(value.replace(/\s+/g, " ").trim()).slice(0, NAME_MAX).join("").trim();
    if (name) return name;
  }
  return null;
}
