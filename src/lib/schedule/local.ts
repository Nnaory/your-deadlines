/**
 * Today's date on the user's device, for useSyncExternalStore.
 * Pass `() => null` as the server snapshot, so the server render and the
 * first client render match and nothing reads the clock during prerender.
 */
export function localToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export const subscribeNever = () => () => {};

/** Local "YYYY-MM-DD HH:MM", for useSyncExternalStore with a null server snapshot. */
export function localNow(): string {
  const now = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}:${p(now.getMinutes())}`;
}

/** Notifies twice a minute so a displayed clock minute never lags long. */
export function subscribeMinute(onChange: () => void) {
  const timer = setInterval(onChange, 30_000);
  return () => clearInterval(timer);
}
