"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Deadline } from "@/lib/data/deadlines";
import { findUrgent } from "@/lib/deadlines/urgent";
import { CALM_FACES, PANIC_FACES, nextDelay, nextFace, type Face } from "@/lib/expressions";
import type { MessageKey } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";

type ExpressionCardProps = {
  name: string | null;
  /** Greeting sentence number (1 to 14) and first face, chosen on the server for each page open. */
  phraseIndex: number;
  faceIndex: number;
  deadlines: Deadline[];
  /** The user's local date (YYYY-MM-DD) and time (HH:MM). */
  today: string;
  time: string;
};

function greetingKey(hour: number): MessageKey {
  if (hour < 11) return "db.morning";
  if (hour < 15) return "db.afternoon";
  if (hour < 19) return "db.evening";
  return "db.night";
}

/**
 * Dashboard card with a moving face and a greeting.
 * Calm: the face changes at random every few seconds, the greeting is a new random sentence on every page open.
 * Urgent: an unfinished deadline is less than 3 hours away (or passed less than 3 hours ago).
 * Then the face panics, the card turns a striking color, and it asks the user to finish the task now.
 * The motion stops with `prefers-reduced-motion` and while the tab is hidden.
 */
export function ExpressionCard({ name, phraseIndex, faceIndex, deadlines, today, time }: ExpressionCardProps) {
  const { t, tp } = useT();
  const urgent = findUrgent(deadlines, { date: today, time });
  const panic = urgent.length > 0;

  // One face for calm, one for panic. The face on screen is whichever fits the situation now.
  const [calmFace, setCalmFace] = useState<Face>(CALM_FACES[faceIndex % CALM_FACES.length]);
  const [panicFace, setPanicFace] = useState<Face>(PANIC_FACES[faceIndex % PANIC_FACES.length]);
  const face = panic ? panicFace : calmFace;

  // Change the face at random. Panic faces change faster. Nothing moves with reduced motion or a hidden tab.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pool = panic ? PANIC_FACES : CALM_FACES;
    const setFace = panic ? setPanicFace : setCalmFace;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      timer = setTimeout(() => {
        if (document.visibilityState === "visible") setFace((current) => nextFace(pool, current.id));
        schedule();
      }, nextDelay(panic));
    };
    schedule();
    return () => clearTimeout(timer);
  }, [panic]);
  const greeting = `${t(greetingKey(Number(time.slice(0, 2))))}${name ? `, ${name.split(" ")[0]}` : ""}.`;

  if (!panic) {
    return (
      <section aria-label={t("ex.cardAria")} className="flex items-center gap-5 rounded-2xl border border-line bg-surface p-4 sm:gap-7 sm:p-6">
        <div
          aria-hidden="true"
          className="flex min-h-20 min-w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-accent-soft px-3 font-mono text-3xl text-accent select-none sm:min-w-36 sm:text-4xl"
        >
          <span key={face.id} className={`inline-block whitespace-nowrap expr-${face.motion}`}>
            {face.text}
          </span>
        </div>
        <div className="min-w-0">
          <p className="font-display text-2xl leading-tight font-semibold sm:text-4xl">{greeting}</p>
          <p className="mt-1 text-ink-secondary sm:text-lg">{t(`gr.${phraseIndex}` as MessageKey)}</p>
        </div>
      </section>
    );
  }

  const first = urgent[0];
  const late = first.minutesLeft < 0;
  const minutes = Math.abs(first.minutesLeft);
  const timeText = minutes >= 60 ? t("ex.timeHM", { hours: Math.floor(minutes / 60), minutes: minutes % 60 }) : t("ex.timeM", { minutes });

  return (
    <section
      aria-label={t("ex.cardAria")}
      role="alert"
      className="expr-alert flex items-center gap-5 rounded-2xl border-2 border-danger bg-danger p-4 text-accent-contrast sm:gap-7 sm:p-6"
    >
      <div
        aria-hidden="true"
        className="flex min-h-20 min-w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black/20 px-3 font-mono text-3xl select-none sm:min-w-36 sm:text-4xl"
      >
        <span key={face.id} className={`inline-block whitespace-nowrap expr-${face.motion}`}>
          {face.text}
        </span>
      </div>
      <div className="min-w-0">
        <p className="font-display text-2xl leading-tight font-semibold sm:text-3xl">
          {t("ex.urgentTitle", { title: first.deadline.title })}
        </p>
        <p className="mt-1 sm:text-lg">{late ? t("ex.lateBy", { time: timeText }) : t("ex.dueIn", { time: timeText })}</p>
        {urgent.length > 1 && <p className="mt-1 text-sm">{tp("ex.more", urgent.length - 1)}</p>}
        <Link
          href="/deadlines"
          className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-accent-contrast px-4 text-sm font-semibold text-danger hover:opacity-90"
        >
          {t("db.openDeadlines")}
        </Link>
      </div>
    </section>
  );
}
