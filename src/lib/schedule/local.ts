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
