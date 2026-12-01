"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { Armchair, Brain, CircleCheck, Coffee, Pause, Play, RotateCcw, Settings2, SkipForward } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import { updatePomodoro, usePomodoroData, useSecondsLeft, type PomodoroData } from "@/lib/pomodoro/store";
import {
  LIMITS,
  MAX_LABEL,
  applySettings,
  complete,
  formatClock,
  pause,
  progress,
  reset,
  rollover,
  sanitizeSettings,
  setLabel,
  skip,
  start,
  type Phase,
  type PomodoroSettings,
  type PomodoroState,
} from "@/lib/pomodoro/timer";
import { localToday, subscribeMinute } from "@/lib/schedule/local";

const RING = 150;
const STROKE = 10;
const RADIUS = (RING - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const PHASE_ICON = { focus: Brain, short: Coffee, long: Armchair } as const;

/** Three short tones, made in the browser. No sound file. */
function playChime() {
  try {
    const context = new AudioContext();
    [0, 0.22, 0.44].forEach((offset, index) => {
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.frequency.value = [660, 784, 988][index];
      gain.gain.setValueAtTime(0.0001, context.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.2, context.currentTime + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + offset + 0.2);
      tone.connect(gain).connect(context.destination);
      tone.start(context.currentTime + offset);
      tone.stop(context.currentTime + offset + 0.22);
    });
    setTimeout(() => context.close().catch(() => {}), 1000);
  } catch {
    // sound is optional
  }
}

/** Reads the newest saved data, applies one change to the state, and saves it. */
function changeState(change: (state: PomodoroState, data: PomodoroData, now: number) => PomodoroState) {
  return updatePomodoro((data, now, today) => {
    const base = rollover(data.state, today);
    const state = change(base, data, now);
    return state === data.state ? data : { ...data, state };
  });
}

function changeSettings(patch: Partial<PomodoroSettings>) {
  updatePomodoro((data, _now, today) => {
    const settings = sanitizeSettings({ ...data.settings, ...patch });
    return { settings, state: applySettings(rollover(data.state, today), settings) };
  });
}

/**
 * The Pomodoro timer. Shown on the dashboard and in the profile; both show the same saved timer.
 * `headingLevel` is the heading level of its title, so each page keeps a correct outline.
 */
export function PomodoroTimer({ headingLevel = "h2" }: { headingLevel?: "h2" | "h3" }) {
  const { t, tp } = useT();
  const titleId = useId();
  const data = usePomodoroData();
  const today = useSyncExternalStore(subscribeMinute, localToday, () => null);
  const running = data?.state.status === "running";
  const endsAt = data?.state.endsAt ?? null;
  const secondsLeft = useSecondsLeft(running ? endsAt : null);

  // End the phase when its time is up (also right after a refresh, or when the tab was asleep).
  useEffect(() => {
    if (!running || endsAt === null) return;
    const timer = setTimeout(
      () => {
        const { previous, next } = changeState((state, d, now) => complete(state, now, d.settings, localToday()));
        const justEnded = previous.state.status === "running" && next.state.finished !== null;
        if (justEnded && next.settings.sound && Date.now() - endsAt < 15_000) playChime();
      },
      Math.max(0, endsAt - Date.now()) + 50,
    );
    return () => clearTimeout(timer);
  }, [running, endsAt]);

  const phase = data?.state.phase ?? "focus";
  const phaseNames: Record<Phase, string> = {
    focus: t("pom.phase.focus"),
    short: t("pom.phase.short"),
    long: t("pom.phase.long"),
  };
  const leftMs = data ? (running && endsAt !== null ? secondsLeft * 1000 : data.state.remainingMs) : 0;
  const clock = formatClock(leftMs);

  // While it runs, the time also shows in the browser tab.
  useEffect(() => {
    if (!running) return;
    const original = document.title;
    return () => {
      document.title = original;
    };
  }, [running]);
  useEffect(() => {
    if (running) document.title = t("pom.tabTitle", { time: clock, phase: phaseNames[phase] });
  });

  if (!data || !today) {
    return <div aria-hidden="true" className="min-h-72 rounded-xl border border-line bg-surface" />;
  }

  const { settings } = data;
  const state = rollover(data.state, today);
  const Title = headingLevel;
  const Icon = PHASE_ICON[state.phase];
  const completedRounds = state.phase === "focus" ? state.round - 1 : state.phase === "short" ? state.round : settings.rounds;
  const fraction = progress(state, settings, running && endsAt !== null ? endsAt - secondsLeft * 1000 : 0);
  const status = state.status;
  const message = state.finished ? (state.finished === "focus" ? t("pom.doneFocus") : t("pom.doneBreak")) : "";

  return (
    <section aria-labelledby={titleId} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Title id={titleId} className="font-display text-lg font-semibold">
          {t("pom.title")}
        </Title>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            state.phase === "focus" ? "border-accent text-accent" : "border-success text-success"
          }`}
        >
          <Icon aria-hidden="true" className="size-3.5" />
          {phaseNames[state.phase]}
        </span>
      </div>

      <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-8">
        <div className="relative size-[150px] shrink-0">
          <svg viewBox={`0 0 ${RING} ${RING}`} aria-hidden="true" className="size-full -rotate-90">
            <circle cx={RING / 2} cy={RING / 2} r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-line" />
            <circle
              cx={RING / 2}
              cy={RING / 2}
              r={RADIUS}
              fill="none"
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
              className={`motion-safe:transition-[stroke-dashoffset] motion-safe:duration-1000 motion-safe:ease-linear ${
                state.phase === "focus" ? "stroke-accent" : "stroke-success"
              }`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            {/* role="timer" is not announced every second */}
            <span role="timer" aria-label={t("pom.remaining")} className="font-mono text-3xl font-medium tabular-nums">
              {clock}
            </span>
          </div>
        </div>

        <div className="flex w-full min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-sm font-medium">
              {t("pom.round", { current: state.round, total: settings.rounds })}
            </p>
            <span aria-hidden="true" className="flex items-center gap-1.5">
              {Array.from({ length: settings.rounds }, (_, i) => (
                <span
                  key={i}
                  className={`size-2.5 rounded-full border ${
                    i < completedRounds
                      ? "border-accent bg-accent"
                      : i === state.round - 1 && state.phase === "focus"
                        ? "border-accent"
                        : "border-line-strong"
                  }`}
                />
              ))}
            </span>
          </div>

          <Field
            label={t("pom.label")}
            hideLabel
            placeholder={t("pom.labelPlaceholder")}
            maxLength={MAX_LABEL}
            value={state.label}
            onChange={(event) => changeState((s) => setLabel(s, event.target.value))}
          />

          <div className="flex flex-wrap gap-2">
            {status === "running" ? (
              <button type="button" onClick={() => changeState((s, _d, now) => pause(s, now))} className={buttonClasses("primary")}>
                <Pause aria-hidden="true" className="size-4" />
                {t("pom.pause")}
              </button>
            ) : (
              <button type="button" onClick={() => changeState((s, _d, now) => start(s, now))} className={buttonClasses("primary")}>
                <Play aria-hidden="true" className="size-4" />
                {status === "paused" ? t("pom.resume") : t("pom.start")}
              </button>
            )}
            <button type="button" onClick={() => changeState((s, d) => reset(s, d.settings))} className={buttonClasses("secondary")}>
              <RotateCcw aria-hidden="true" className="size-4" />
              {t("pom.reset")}
            </button>
            <button
              type="button"
              aria-label={t("pom.skipLabel")}
              onClick={() => changeState((s, d) => skip(s, d.settings))}
              className={buttonClasses("ghost")}
            >
              <SkipForward aria-hidden="true" className="size-4" />
              {t("pom.skip")}
            </button>
          </div>

          <p className="text-sm text-ink-secondary">{tp("pom.today", state.todayCount)}</p>
          {/* One polite announcement when a phase ends. Not updated every second. */}
          <p role="status" className="flex min-h-5 items-center gap-1.5 text-sm font-medium text-success">
            {message && <CircleCheck aria-hidden="true" className="size-4 shrink-0" />}
            {message}
          </p>
        </div>
      </div>

      <details className="mt-3 border-t border-line pt-1">
        <summary className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
          <Settings2 aria-hidden="true" className="size-4" />
          {t("pom.settings")}
        </summary>
        <div className="grid gap-3 pt-2 sm:grid-cols-2">
          <NumberSetting label={t("pom.focusMin")} value={settings.focusMin} limits={LIMITS.focusMin} onCommit={(n) => changeSettings({ focusMin: n })} />
          <NumberSetting label={t("pom.shortMin")} value={settings.shortMin} limits={LIMITS.shortMin} onCommit={(n) => changeSettings({ shortMin: n })} />
          <NumberSetting label={t("pom.longMin")} value={settings.longMin} limits={LIMITS.longMin} onCommit={(n) => changeSettings({ longMin: n })} />
          <NumberSetting label={t("pom.rounds")} value={settings.rounds} limits={LIMITS.rounds} onCommit={(n) => changeSettings({ rounds: n })} />
        </div>
        <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={settings.sound}
            onChange={(event) => changeSettings({ sound: event.target.checked })}
            className="size-5 accent-accent"
          />
          {t("pom.sound")}
        </label>
        <p className="text-xs text-ink-muted">{t("pom.settingsNote")}</p>
      </details>
    </section>
  );
}

function NumberSetting({
  label,
  value,
  limits,
  onCommit,
}: {
  label: string;
  value: number;
  limits: { min: number; max: number };
  onCommit: (value: number) => void;
}) {
  const { t } = useT();
  // null means "show the saved value"; while typing, the draft is shown even if it is not valid yet.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? String(value);
  const number = Number(text);
  const valid = text.trim() !== "" && Number.isInteger(number) && number >= limits.min && number <= limits.max;
  const range = t("pom.range", { min: limits.min, max: limits.max });

  return (
    <Field
      label={label}
      type="number"
      inputMode="numeric"
      min={limits.min}
      max={limits.max}
      value={text}
      hint={range}
      error={valid ? undefined : range}
      onChange={(event) => setDraft(event.target.value)}
      // Saved when the field is left, so typing "500" does not pass through 5 and 50.
      onBlur={() => {
        if (valid) onCommit(number);
        setDraft(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && valid) {
          onCommit(number);
          setDraft(null);
        }
      }}
    />
  );
}
