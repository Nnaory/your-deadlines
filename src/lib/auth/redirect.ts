/**
 * Only same-origin relative paths are allowed after sign-in, to prevent open redirects.
 * Rejects "//host", "/\host" (browsers read a backslash as a slash), and anything with control characters.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return "/";
  return value;
}
