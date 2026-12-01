"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Emotion } from "@/lib/character/emotions";
import {
  INACTIVE_AFTER_MS,
  LINGER_MS,
  TYPE_MS_PER_CHAR,
  baseEmotion,
  groupFor,
  nextBlinkDelay,
  nextMomentDelay,
  pickClickEmotion,
  pickLineNumber,
  pickMoment,
  registerClick,
  type LineGroup,
} from "@/lib/character/engine";
import type { MessageKey } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";

export type Speech = {
  /** The emotion shown while this line is spoken. */
  emotion: Emotion;
  text: string;
  /** Changes with every new line, so an effect can start again. */
  key: number;
  /** True when the user caused it (a click). Only those lines are announced to screen readers. */
  manual: boolean;
};

const GREETED_KEY = "yd-card-greeted";

const subscribeMotion = (onChange: () => void) => {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** True when the user asked for less motion. False on the server. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

type Situation = {
  panic: boolean;
  /** Local hour, 0 to 23. */
  hour: number;
  /** Local date, YYYY-MM-DD. */
  today: string;
  /** How many deadlines are done. When it goes up, the character is happy. */
  doneCount: number;
};

/**
 * The character's brain: which emotion to show and what to say.
 * The rules are in `src/lib/character/engine.ts` (pure, script-checked). This hook only holds the
 * timers and the state: blinking, random moments, sleepiness, the first greeting of the day,
 * clicks, and typing a line out. One small timer each, all cleared when the card closes.
 */
export function useCharacter({ panic, hour, today, doneCount }: Situation) {
  const { t } = useT();
  const reducedMotion = usePrefersReducedMotion();
  const [speech, setSpeech] = useState<Speech | null>(null);
  const [typed, setTyped] = useState(0);
  const [blink, setBlink] = useState(false);
  const [flap, setFlap] = useState(false);
  const [inactive, setInactive] = useState(false);

  const base = baseEmotion({ panic, hour, inactive });
  const length = speech?.text.length ?? 0;
  const speaking = speech !== null && typed < length;

  // The timers read the latest values from these (updated after every render).
  const live = useRef({ base, speech, inactive });
  useEffect(() => {
    live.current = { base, speech, inactive };
  });
  const lastEmotion = useRef<Emotion | null>(null);
  const lastLine = useRef<Partial<Record<LineGroup, number>>>({});
  const counter = useRef(0);
  const clicks = useRef<number[]>([]);
  const lastInput = useRef(0);

  const speak = useCallback(
    (emotion: Emotion, group: LineGroup, manual: boolean) => {
      const number = pickLineNumber(group, lastLine.current[group] ?? null, Math.random);
      lastLine.current[group] = number;
      lastEmotion.current = emotion;
      counter.current += 1;
      setTyped(0);
      setSpeech({ emotion, text: t(`ch.${group}.${number}` as MessageKey), key: counter.current, manual });
    },
    [t],
  );

  /** A click on the character. */
  const click = useCallback(() => {
    const { recent, blush } = registerClick(clicks.current, Date.now());
    clicks.current = recent;
    lastInput.current = Date.now();
    setInactive(false);
    const emotion = pickClickEmotion({ base: live.current.base, previous: lastEmotion.current, blush }, Math.random);
    speak(emotion, groupFor(emotion), true);
  }, [speak]);

  // Type the line out, then let it stay for a moment and go away.
  useEffect(() => {
    if (!speech) return;
    const total = speech.text.length;
    const typeMs = reducedMotion ? 0 : total * TYPE_MS_PER_CHAR;
    // With reduced motion the whole line appears at once; otherwise one letter at a time.
    const showAll = reducedMotion ? setTimeout(() => setTyped(total), 0) : undefined;
    const interval = reducedMotion ? undefined : setInterval(() => setTyped((n) => Math.min(total, n + 1)), TYPE_MS_PER_CHAR);
    const end = setTimeout(() => setSpeech(null), typeMs + LINGER_MS);
    return () => {
      clearTimeout(showAll);
      clearInterval(interval);
      clearTimeout(end);
    };
  }, [speech, reducedMotion]);

  // The mouth opens and closes while a neutral line is typed.
  const talkingLine = speech?.emotion === "talking";
  useEffect(() => {
    if (!speaking || !talkingLine || reducedMotion) return;
    const interval = setInterval(() => setFlap((f) => !f), 170);
    return () => clearInterval(interval);
  }, [speaking, talkingLine, reducedMotion]);

  // Blink now and then, only while resting with open eyes.
  useEffect(() => {
    if (reducedMotion) return;
    let timer: ReturnType<typeof setTimeout>;
    let open: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        const state = live.current;
        if (document.visibilityState === "visible" && state.base === "idle" && !state.speech) {
          setBlink(true);
          open = setTimeout(() => setBlink(false), 140);
        }
        schedule();
      }, nextBlinkDelay(Math.random));
    };
    schedule();
    return () => {
      clearTimeout(timer);
      clearTimeout(open);
    };
  }, [reducedMotion]);

  // When it is quiet, do something small on its own. Not in panic, not while sleepy, not with reduced motion.
  useEffect(() => {
    if (reducedMotion) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        const state = live.current;
        if (document.visibilityState === "visible" && state.base === "idle" && !state.speech) {
          const emotion = pickMoment(lastEmotion.current, Math.random);
          speak(emotion, groupFor(emotion), false);
        }
        schedule();
      }, nextMomentDelay(Math.random));
    };
    schedule();
    return () => clearTimeout(timer);
  }, [reducedMotion, speak]);

  // No input for two minutes: sleepy. Any input wakes it up.
  useEffect(() => {
    lastInput.current = Date.now();
    const wake = () => {
      lastInput.current = Date.now();
      if (live.current.inactive) setInactive(false);
    };
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach((name) => window.addEventListener(name, wake, { passive: true }));
    const check = setInterval(() => {
      if (Date.now() - lastInput.current >= INACTIVE_AFTER_MS) setInactive(true);
    }, 15_000);
    return () => {
      events.forEach((name) => window.removeEventListener(name, wake));
      clearInterval(check);
    };
  }, []);

  // The first time the card shows on a new day, wave and say hello.
  useEffect(() => {
    if (panic) return;
    let greeted: string | null = null;
    try {
      greeted = window.localStorage.getItem(GREETED_KEY);
    } catch {
      greeted = null;
    }
    if (greeted === today) return;
    const timer = setTimeout(() => {
      speak("waving", "waving", false);
      try {
        window.localStorage.setItem(GREETED_KEY, today);
      } catch {
        // it may greet again after a refresh
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [panic, today, speak]);

  // A deadline was just finished: be happy.
  const previousDone = useRef(doneCount);
  useEffect(() => {
    const before = previousDone.current;
    previousDone.current = doneCount;
    if (doneCount <= before || panic) return;
    const timer = setTimeout(() => speak("happy", "done", false), 300);
    return () => clearTimeout(timer);
  }, [doneCount, panic, speak]);

  // What the picture shows now.
  let shown: Emotion;
  if (speech) {
    shown = speech.emotion === "talking" ? (speaking && flap ? "talking" : base === "worried" ? "worried" : base) : speech.emotion;
  } else {
    shown = base === "idle" && blink ? "blink" : base;
  }

  return { shown, base, speech, typed, speaking, click, reducedMotion };
}
