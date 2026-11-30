/**
 * Faces for the dashboard expression card (docs/V1_PLAN.md F3).
 * Plain text faces (kaomoji, ASCII plus one Latin-1 sign) so they stay crisp at any size
 * and need no special font. Each face has a short motion that plays when it appears.
 */
export type Motion = "bounce" | "pop" | "shift-left" | "shift-right" | "tilt" | "tilt-back" | "sleep" | "shake-soft" | "wobble" | "shake";
export type Face = { id: string; text: string; motion: Motion };

export const CALM_FACES: readonly Face[] = [
  { id: "calm", text: "(^_^)", motion: "bounce" },
  { id: "happy", text: "(^o^)", motion: "pop" },
  { id: "glance-left", text: "(o_o)", motion: "shift-left" },
  { id: "glance-right", text: "(o_o)", motion: "shift-right" },
  { id: "peek", text: "(o_O)", motion: "tilt" },
  { id: "peek-back", text: "(O_o)", motion: "tilt-back" },
  { id: "surprised", text: "(O_O)", motion: "pop" },
  { id: "odd", text: "(¬_¬)", motion: "tilt" },
  { id: "wink", text: "(^_~)", motion: "bounce" },
  { id: "sleepy", text: "(-_-)", motion: "sleep" },
  { id: "squint", text: "(>_<)", motion: "shake-soft" },
  { id: "shy", text: "(^_^;)", motion: "wobble" },
  { id: "dizzy", text: "(@_@)", motion: "wobble" },
  { id: "starry", text: "(*_*)", motion: "pop" },
];

export const PANIC_FACES: readonly Face[] = [
  { id: "panic-1", text: "(O_O;)", motion: "shake" },
  { id: "panic-2", text: "(>_<;)", motion: "shake" },
  { id: "panic-3", text: "(@_@;)", motion: "shake" },
  { id: "panic-4", text: "(;_;)", motion: "shake" },
  { id: "panic-5", text: "(!_!)", motion: "shake" },
  { id: "panic-6", text: "(O_o;)", motion: "shake" },
];

/** A random face that is not the current one. `random` returns a number from 0 up to (not including) 1. */
export function nextFace(pool: readonly Face[], currentId: string | null, random: () => number = Math.random): Face {
  const options = pool.length > 1 ? pool.filter((face) => face.id !== currentId) : pool;
  return options[Math.min(options.length - 1, Math.floor(random() * options.length))];
}

/** Milliseconds until the next face: calm faces change slowly, panic faces quickly. */
export function nextDelay(panic: boolean, random: () => number = Math.random): number {
  return panic ? 450 + random() * 600 : 1600 + random() * 2400;
}

/** How many greeting sentences exist (keys gr.1 to gr.N in the language files). */
export const GREETING_COUNT = 14;