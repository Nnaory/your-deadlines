/**
 * Pomodoro timer logic (docs/V1_1_PLAN.md section 2). Pure functions, no clock and no storage.
 * Time is kept as an end timestamp (`endsAt`), so it stays right in a background tab and after a refresh.
 */

export type Phase = "focus" | "short" | "long";
export type Status = "idle" | "running" | "paused";

export type PomodoroSettings = {
  /** Minutes. */
  focusMin: number;
  shortMin: number;
  longMin: number;
  /** Focus rounds before a long break. */
  rounds: number;
  /** Play a short sound when a phase ends. */
  sound: boolean;
};

export type PomodoroState = {
  phase: Phase;
  status: Status;
  /** Epoch ms when the running phase ends. Null unless running. */
  endsAt: number | null;
  /** Time left in the phase. Exact while idle or paused, a snapshot while running. */
  remainingMs: number;
  /** Number of the current focus round, 1 to `settings.rounds`. */
  round: number;
  /** Free text, not linked to any course or deadline. */
  label: string;
  /** The phase that just ended, until the user starts again. */
  finished: Phase | null;
  /** Local date (YYYY-MM-DD) that `todayCount` belongs to. */
  today: string;
  /** Focus rounds finished on `today`. */
  todayCount: number;
};

export const LIMITS = {
  focusMin: { min: 1, max: 120 },
  shortMin: { min: 1, max: 60 },
  longMin: { min: 1, max: 60 },
  rounds: { min: 2, max: 8 },
} as const;

export const MAX_LABEL = 60;

export const DEFAULT_SETTINGS: PomodoroSettings = { focusMin: 25, shortMin: 5, longMin: 15, rounds: 4, sound: false };

export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number.NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function sanitizeSettings(raw: unknown): PomodoroSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    focusMin: clampInt(r.focusMin, LIMITS.focusMin.min, LIMITS.focusMin.max, DEFAULT_SETTINGS.focusMin),
    shortMin: clampInt(r.shortMin, LIMITS.shortMin.min, LIMITS.shortMin.max, DEFAULT_SETTINGS.shortMin),
    longMin: clampInt(r.longMin, LIMITS.longMin.min, LIMITS.longMin.max, DEFAULT_SETTINGS.longMin),
    rounds: clampInt(r.rounds, LIMITS.rounds.min, LIMITS.rounds.max, DEFAULT_SETTINGS.rounds),
    sound: r.sound === true,
  };
}

export function phaseMs(phase: Phase, settings: PomodoroSettings): number {
  const minutes = phase === "focus" ? settings.focusMin : phase === "short" ? settings.shortMin : settings.longMin;
  return minutes * 60_000;
}

export function initialState(settings: PomodoroSettings, today: string): PomodoroState {
  return {
    phase: "focus",
    status: "idle",
    endsAt: null,
    remainingMs: phaseMs("focus", settings),
    round: 1,
    label: "",
    finished: null,
    today,
    todayCount: 0,
  };
}

/** The phase that follows `phase`, and the round number it belongs to. */
export function nextPhase(phase: Phase, round: number, rounds: number): { phase: Phase; round: number } {
  if (phase === "focus") return { phase: round >= rounds ? "long" : "short", round };
  if (phase === "long") return { phase: "focus", round: 1 };
  return { phase: "focus", round: round + 1 };
}

/** Time left right now. */
export function remaining(state: PomodoroState, now: number): number {
  if (state.status === "running" && state.endsAt !== null) return Math.max(0, state.endsAt - now);
  return state.remainingMs;
}

/** Share of the phase already done, 0 to 1. */
export function progress(state: PomodoroState, settings: PomodoroSettings, now: number): number {
  const total = phaseMs(state.phase, settings);
  if (state.status === "idle" || total <= 0) return 0;
  return Math.min(1, Math.max(0, 1 - remaining(state, now) / total));
}

/** "MM:SS", rounded up so it never shows 00:00 while time is left. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Start or resume. */
export function start(state: PomodoroState, now: number): PomodoroState {
  if (state.status === "running") return state;
  const left = state.remainingMs > 0 ? state.remainingMs : 1000;
  return { ...state, status: "running", endsAt: now + left, remainingMs: left, finished: null };
}

export function pause(state: PomodoroState, now: number): PomodoroState {
  if (state.status !== "running") return state;
  return { ...state, status: "paused", endsAt: null, remainingMs: remaining(state, now) };
}

/** Restart the current phase from its full length, stopped. */
export function reset(state: PomodoroState, settings: PomodoroSettings): PomodoroState {
  return { ...state, status: "idle", endsAt: null, remainingMs: phaseMs(state.phase, settings), finished: null };
}

function moveTo(state: PomodoroState, settings: PomodoroSettings, next: { phase: Phase; round: number }) {
  return {
    ...state,
    phase: next.phase,
    round: next.round,
    status: "idle" as const,
    endsAt: null,
    remainingMs: phaseMs(next.phase, settings),
  };
}

/** Skip to the next phase without counting the round as finished. */
export function skip(state: PomodoroState, settings: PomodoroSettings): PomodoroState {
  return { ...moveTo(state, settings, nextPhase(state.phase, state.round, settings.rounds)), finished: null };
}

/**
 * Ends the running phase if its time is up. The next phase is prepared but not started:
 * the user decides when to go on. A finished focus round is counted for `today`.
 */
export function complete(state: PomodoroState, now: number, settings: PomodoroSettings, today: string): PomodoroState {
  if (state.status !== "running" || state.endsAt === null || now < state.endsAt) return state;
  const base = rollover(state, today);
  const moved = moveTo(base, settings, nextPhase(state.phase, state.round, settings.rounds));
  return {
    ...moved,
    finished: state.phase,
    todayCount: state.phase === "focus" ? base.todayCount + 1 : base.todayCount,
  };
}

/** Starts a new day's count when the date changed. */
export function rollover(state: PomodoroState, today: string): PomodoroState {
  return state.today === today ? state : { ...state, today, todayCount: 0 };
}

/** New settings take effect at once while stopped, otherwise from the next phase. */
export function applySettings(state: PomodoroState, settings: PomodoroSettings): PomodoroState {
  const round = Math.min(state.round, settings.rounds);
  if (state.status === "idle") return { ...state, round, remainingMs: phaseMs(state.phase, settings) };
  return { ...state, round };
}

export function setLabel(state: PomodoroState, label: string): PomodoroState {
  return { ...state, label: label.slice(0, MAX_LABEL) };
}

/** Reads a state from storage and drops anything that does not make sense. */
export function sanitizeState(raw: unknown, settings: PomodoroSettings, today: string): PomodoroState {
  const fresh = initialState(settings, today);
  if (!raw || typeof raw !== "object") return fresh;
  const r = raw as Record<string, unknown>;
  const phases: Phase[] = ["focus", "short", "long"];
  const phase = phases.includes(r.phase as Phase) ? (r.phase as Phase) : "focus";
  const status: Status = r.status === "running" || r.status === "paused" ? r.status : "idle";
  const endsAt = typeof r.endsAt === "number" && Number.isFinite(r.endsAt) ? r.endsAt : null;
  const total = phaseMs(phase, settings);
  const remainingMs =
    typeof r.remainingMs === "number" && Number.isFinite(r.remainingMs)
      ? Math.min(total * 2, Math.max(0, r.remainingMs))
      : total;
  if (status === "running" && endsAt === null) return { ...fresh, phase, remainingMs: total };
  return {
    phase,
    status,
    endsAt: status === "running" ? endsAt : null,
    remainingMs,
    round: clampInt(r.round, 1, settings.rounds, 1),
    label: typeof r.label === "string" ? r.label.slice(0, MAX_LABEL) : "",
    finished: phases.includes(r.finished as Phase) ? (r.finished as Phase) : null,
    today: typeof r.today === "string" ? r.today : today,
    todayCount: clampInt(r.todayCount, 0, 999, 0),
  };
}
