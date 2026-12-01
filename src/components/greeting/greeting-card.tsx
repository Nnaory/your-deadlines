"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronDown, Send, TriangleAlert } from "lucide-react";
import { findUrgent } from "@/lib/deadlines/urgent";
import type { Emotion } from "@/lib/character/emotions";
import type { MessageKey } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import { useLocalFlag } from "@/lib/ui/local-flag";
import { Character } from "./character";
import { CharacterStage, type FxKind } from "./character-stage";
import { useCharacter } from "./use-character";

type OpenDeadline = { id: string; title: string; due_date: string; due_time: string | null; is_done: boolean };

type GreetingCardProps = {
  name: string | null;
  /** Greeting sentence number (1 to 14), chosen on the server. */
  phraseIndex: number;
  /** Deadlines that are not done yet. */
  deadlines: OpenDeadline[];
  /** How many deadlines are done. When it grows, the character is happy. */
  doneCount: number;
};

function greetingKey(hour: number): MessageKey {
  if (hour < 11) return "db.morning";
  if (hour < 15) return "db.afternoon";
  if (hour < 19) return "db.evening";
  return "db.night";
}

/** Where the card sits: bottom right, above the bottom navigation on small screens. */
const ANCHOR = "fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 lg:right-6 lg:bottom-5";

/**
 * The greeting card, fixed at the bottom right of every workspace page, above the page content.
 * A half-body character stands on the card's bottom line and rises above its top edge.
 * Calm: a greeting, a friendly sentence, and a chat box that is not available yet.
 * Urgent (an open deadline is less than 3 hours away, or passed less than 3 hours ago): the card turns
 * a striking color, names the task, and asks the user to finish it. It can be minimized in both states.
 * docs/V1_1_PLAN.md section 4.
 */
export function GreetingCard({ name, phraseIndex, deadlines, doneCount }: GreetingCardProps) {
  const { t } = useT();
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);
  const [minimized, setMinimized] = useLocalFlag("yd-card-min");

  // The clock and the saved choice exist only in the browser. Nothing is drawn before that.
  if (!nowText || minimized === null) return null;

  const urgent = findUrgent(deadlines, { date: nowText.slice(0, 10), time: nowText.slice(11, 16) });
  const panic = urgent.length > 0;
  const first = urgent[0];
  const minutes = first ? Math.abs(first.minutesLeft) : 0;
  const timeText = minutes >= 60 ? t("ex.timeHM", { hours: Math.floor(minutes / 60), minutes: minutes % 60 }) : t("ex.timeM", { minutes });
  const urgentTitle = first ? t("ex.urgentTitle", { title: first.deadline.title }) : "";

  // Said once to screen readers when the panic state starts. The visible card carries the same words.
  const announcement = panic ? <p role="alert" className="sr-only">{`${urgentTitle} ${first.minutesLeft < 0 ? t("ex.lateBy", { time: timeText }) : t("ex.dueIn", { time: timeText })}`}</p> : null;

  if (minimized) {
    return (
      <div className={ANCHOR}>
        {announcement}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMinimized(false)}
            aria-label={t("card.restore")}
            className={`block size-14 overflow-hidden rounded-full border-2 shadow-lg ${
              panic ? "expr-alert border-danger bg-danger" : "border-line-strong bg-accent-soft"
            }`}
          >
            <Character emotion={panic ? "worried" : "idle"} className="size-full object-cover object-top" />
          </button>
          {panic && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1 -right-1 grid size-6 place-items-center rounded-full border-2 border-surface-raised bg-danger text-accent-contrast"
            >
              <TriangleAlert className="size-3" strokeWidth={2.5} />
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <CardBody
      name={name}
      phraseIndex={phraseIndex}
      today={nowText.slice(0, 10)}
      hour={Number(nowText.slice(11, 13))}
      doneCount={doneCount}
      panic={panic}
      urgentTitle={urgentTitle}
      dueText={panic ? (first.minutesLeft < 0 ? t("ex.lateBy", { time: timeText }) : t("ex.dueIn", { time: timeText })) : ""}
      moreCount={urgent.length - 1}
      announcement={announcement}
      onMinimize={() => setMinimized(true)}
    />
  );
}

const FX_FOR: Partial<Record<Emotion, FxKind>> = { happy: "sparkle", blushing: "heart", thinking: "think", talking: "note" };

type CardBodyProps = {
  name: string | null;
  phraseIndex: number;
  today: string;
  hour: number;
  doneCount: number;
  panic: boolean;
  urgentTitle: string;
  dueText: string;
  moreCount: number;
  announcement: React.ReactNode;
  onMinimize: () => void;
};

/** The open card. It holds the character's state, so it starts fresh each time the card is opened. */
function CardBody({ name, phraseIndex, today, hour, doneCount, panic, urgentTitle, dueText, moreCount, announcement, onMinimize }: CardBodyProps) {
  const { t, tp } = useT();
  const { shown, base, speech, typed, speaking, click, reducedMotion } = useCharacter({ panic, hour, today, doneCount });

  const fx = !reducedMotion && speech ? (FX_FOR[speech.emotion] ?? null) : null;
  const mood = !reducedMotion && !fx ? (base === "worried" ? "worried" : base === "sleepy" ? "sleepy" : null) : null;
  const greeting = `${t(greetingKey(hour))}${name ? `, ${name.split(" ")[0]}` : ""}.`;

  return (
    <aside
      aria-label={t("ex.cardAria")}
      className={`${ANCHOR} card-in w-[min(21rem,calc(100vw-1.5rem))] [--cw:7rem] sm:w-[22rem] sm:[--cw:9.5rem] lg:w-[24rem] lg:[--cw:11rem]`}
    >
      {announcement}
      {/* What the character says after a click. Read out only when the user caused it. */}
      <p role="status" className="sr-only">
        {speech?.manual ? speech.text : ""}
      </p>
      <div className="relative">
        {/* Speech bubble, left of the head. The full text is laid out invisibly first, so the bubble does not jump while typing. */}
        {speech && (
          <div
            key={speech.key}
            aria-hidden="true"
            className="ch-bubble pointer-events-none absolute right-[calc(var(--cw)-0.5rem)] bottom-full z-20 mb-2 w-max max-w-[min(15rem,calc(100vw-2rem))]"
          >
            <div className="relative rounded-2xl border border-line-strong bg-surface-raised px-3 py-2 text-sm text-ink shadow-lg">
              <span className="invisible block">{speech.text}</span>
              <span className="absolute inset-0 px-3 py-2">{speech.text.slice(0, typed)}</span>
              <span className="absolute -right-1.5 bottom-3 size-3 rotate-45 border-t border-r border-line-strong bg-surface-raised" />
            </div>
          </div>
        )}

        <div
          className={`relative min-h-[calc(var(--cw)*0.62)] rounded-2xl border p-4 pr-[calc(var(--cw)-0.5rem)] shadow-lg ${
            panic ? "expr-alert border-danger bg-danger text-accent-contrast" : "border-line bg-surface-raised"
          }`}
        >
          {panic ? (
            <>
              <p className="font-display text-base leading-tight font-semibold lg:text-lg">{urgentTitle}</p>
              <p className="mt-1 text-sm">{dueText}</p>
              {moreCount > 0 && <p className="mt-1 text-xs">{tp("ex.more", moreCount)}</p>}
              <Link
                href="/deadlines"
                className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-accent-contrast px-4 text-sm font-semibold text-danger hover:opacity-90"
              >
                {t("db.openDeadlines")}
              </Link>
            </>
          ) : (
            <>
              <p className="font-display text-base leading-tight font-semibold lg:text-lg">{greeting}</p>
              <p className="mt-1 text-sm text-ink-secondary">{t(`gr.${phraseIndex}` as MessageKey)}</p>
              {/* Chat is planned for the AI helper (docs/FUTURE.md). Nothing here can be used yet. */}
              <div className="mt-3 flex items-center gap-1.5">
                <input
                  type="text"
                  disabled
                  aria-label={t("chat.label")}
                  placeholder={t("chat.placeholder")}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface-muted px-2.5 text-xs text-ink-secondary placeholder:text-ink-secondary"
                />
                <button
                  type="button"
                  disabled
                  aria-label={t("chat.send")}
                  className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-muted text-ink-secondary"
                >
                  <Send aria-hidden="true" className="size-4" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* The character: its bottom edge is the card's bottom line, its head rises above the card. */}
        <CharacterStage
          shown={shown}
          motion={speech?.emotion ?? base}
          speaking={speaking && speech?.emotion === "talking"}
          fx={fx}
          fxKey={speech?.key ?? 0}
          mood={mood}
          label={t("ch.talk")}
          onClick={click}
        />

        <button
          type="button"
          onClick={onMinimize}
          aria-label={t("card.minimize")}
          className="absolute -top-4 -left-4 z-20 grid size-8 place-items-center rounded-full border border-line-strong bg-surface-raised text-ink shadow before:absolute before:-inset-2 before:content-[''] hover:bg-surface-muted"
        >
          <ChevronDown aria-hidden="true" className="size-4" />
        </button>
      </div>
    </aside>
  );
}