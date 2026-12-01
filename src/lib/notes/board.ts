/**
 * The time-notes wall: sizes and pure helpers (docs/V1_1_PLAN.md section 5). No React, no clock.
 * Every note has the same size, so positions are all the board needs.
 */

/** The board is a fixed area the user scrolls around in. Units are CSS pixels. */
export const BOARD = { width: 2400, height: 1600 } as const;
/** Every note on the wall has this size. */
export const NOTE = { width: 176, height: 176 } as const;
/** At most this many notes can be on the board (the database enforces it too). */
export const MAX_ON_BOARD = 60;
/** Arrow keys move a note by this much, with Shift by the bigger step. */
export const KEY_STEP = 8;
export const KEY_STEP_BIG = 48;

export type Point = { x: number; y: number };

/** Keeps a note fully inside the board and on whole pixels. */
export function clampPosition(x: number, y: number): Point {
  const maxX = BOARD.width - NOTE.width;
  const maxY = BOARD.height - NOTE.height;
  const cx = Number.isFinite(x) ? Math.round(x) : 0;
  const cy = Number.isFinite(y) ? Math.round(y) : 0;
  return { x: Math.min(maxX, Math.max(0, cx)), y: Math.min(maxY, Math.max(0, cy)) };
}

/** The z for a note that goes on top of the pile. */
export function topZ(zs: readonly number[]): number {
  return zs.reduce((max, z) => Math.max(max, z), 0) + 1;
}

const STEP = 28;

/**
 * A place for a new note: starting at `origin` (the part of the board the user is looking at),
 * try a diagonal cascade and take the first spot that does not sit almost on top of another note.
 * If every spot is taken, the last one is used (notes may be stacked).
 */
export function findFreeSpot(taken: readonly Point[], origin: Point): Point {
  const start = clampPosition(origin.x, origin.y);
  let candidate = start;
  for (let i = 0; i < 40; i++) {
    candidate = clampPosition(start.x + ((i * STEP) % 280), start.y + ((i * STEP) % 280) + Math.floor((i * STEP) / 280) * 14);
    const crowded = taken.some((p) => Math.abs(p.x - candidate.x) < 20 && Math.abs(p.y - candidate.y) < 20);
    if (!crowded) return candidate;
  }
  return candidate;
}

/** A stable number from a note id, so a note always has the same paper and tilt. */
export function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const PAPER_COUNT = 6;
export function paperIndex(id: string): number {
  return hashId(id) % PAPER_COUNT;
}
/** A small tilt in degrees, from -2.4 to 2.4. */
export function tiltDegrees(id: string): number {
  return ((hashId(id) >>> 8) % 9) * 0.6 - 2.4;
}

export type Rect = { left: number; top: number; right: number; bottom: number };
export function pointInRect(point: Point, rect: Rect): boolean {
  return point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom;
}

/** Notes drawn bottom to top (lowest z first). This is also the reading order for screen readers. */
export function drawOrder<T extends { board_z: number; note_date: string; created_at: string }>(notes: readonly T[]): T[] {
  return [...notes].sort((a, b) => a.board_z - b.board_z || a.note_date.localeCompare(b.note_date) || a.created_at.localeCompare(b.created_at));
}