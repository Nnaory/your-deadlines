"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { ChatPopup } from "@/components/chat/chat-popup";
import Link from "next/link";
import { ChevronDown, Flame, Send, TriangleAlert } from "lucide-react";
import { findUrgent } from "@/lib/deadlines/urgent";
import type { Emotion } from "@/lib/character/emotions";
import type { PanicLevel } from "@/lib/character/engine";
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

/** Phones (below 768 px) start with the card minimized until the user opens it. */
const narrowScreen = () => window.matchMedia("(max-width: 47.99rem)").matches;

/** Where the card sits: bottom right, above the bottom navigation on small screens. */
const ANCHOR = "fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 md:right-6 md:bottom-5";

/**
 * The greeting card, fixed at the bottom right of every workspace page, above the page content.
 * A half-body character stands on the card's bottom line and rises above its top edge.
 * Calm: a greeting, a friendly sentence, and a chat box that is not available yet.
 * Urgent (an open deadline is less than 3 hours away, or passed up to 3 hours ago): the card turns
 * a striking color, names the task, and asks the user to finish it. Level 1 (1 to 3 hours left) is
 * worried; level 2 (less than 1 hour left, or passed) is angry, firmer, and pulses harder.
 * It can be minimized in both states. docs/V1_1_PLAN.md section 4, docs/V1_2_PLAN.md section 2.
 */
export function GreetingCard({ name, phraseIndex, deadlines, doneCount }: GreetingCardProps) {
  const { t } = useT();
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);
  // Phones start with the card minimized (DESIGN_NEW.md section 6.19); a choice the user made wins.
  const [minimized, setMinimized] = useLocalFlag("yd-card-min", narrowScreen);

  // The clock and the saved choice exist only in the browser. Nothing is drawn before that.
  if (!nowText || minimized === null) return null;

  const urgent = findUrgent(deadlines, { date: nowText.slice(0, 10), time: nowText.slice(11, 16) });
  const first = urgent[0];
  // The list is nearest first, so the first one has the highest level.
  const level: PanicLevel = first ? first.level : 0;
  const panic = level > 0;
  const minutes = first ? Math.abs(first.minutesLeft) : 0;
  const timeText = minutes >= 60 ? t("ex.timeHM", { hours: Math.floor(minutes / 60), minutes: minutes % 60 }) : t("ex.timeM", { minutes });
  const urgentTitle = first ? t("ex.urgentTitle", { title: first.deadline.title }) : "";

  const dueText = !panic
    ? ""
    : first.minutesLeft < 0
      ? t("ex.lateBy", { time: timeText })
      : level === 2
        ? t("ex.dueInNow", { time: timeText })
        : t("ex.dueIn", { time: timeText });
  // The state in words (never color alone): overdue, urgent (less than 1 hour), or due soon (1 to 3 hours).
  const levelText = !panic ? "" : first.minutesLeft < 0 ? t("ex.levelLate") : level === 2 ? t("ex.levelNow") : t("ex.levelSoon");

  // Said to screen readers when the panic state starts, and again when it rises to level 2 (the key makes a new element).
  const announcement = panic ? (
    <p key={level} role="alert" className="sr-only">{`${levelText}. ${urgentTitle} ${dueText}`}</p>
  ) : null;

  if (minimized) {
    return (
      <div className={ANCHOR}>
        {announcement}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMinimized(false)}
            aria-label={t("card.restore")}
            className={`relative block size-14 overflow-hidden rounded-full border-2 shadow-pop ${
              panic ? `${level === 2 ? "expr-alert-hot" : "expr-alert"} ${level === 2 ? "border-danger-solid bg-danger-solid" : "border-warning bg-warning-soft"}` : "border-line-strong bg-accent-soft"
            }`}
          >
            {/* The square picture is enlarged so the face fills the round tab. */}
            <Character
              emotion={level === 2 ? "angry" : level === 1 ? "worried" : "idle"}
              className="absolute top-[-34%] left-[-50%] h-auto w-[200%] max-w-none"
            />
          </button>
          {panic && (
            <span className="pointer-events-none absolute -right-2 -bottom-2 inline-flex items-center gap-0.5 rounded-full border-2 border-surface-raised bg-danger-solid px-1.5 py-0.5 text-[10px] leading-none font-bold text-on-primary">
              {level === 2 ? <Flame aria-hidden="true" className="size-3" strokeWidth={2.5} /> : <TriangleAlert aria-hidden="true" className="size-3" strokeWidth={2.5} />}
              {levelText}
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
      panic={level}
      levelText={levelText}
      urgentTitle={urgentTitle}
      dueText={dueText}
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
  panic: PanicLevel;
  levelText: string;
  urgentTitle: string;
  dueText: string;
  moreCount: number;
  announcement: React.ReactNode;
  onMinimize: () => void;
};

/** The open card. It holds the character's state, so it starts fresh each time the card is opened. */
function CardBody({ name, phraseIndex, today, hour, doneCount, panic, levelText, urgentTitle, dueText, moreCount, announcement, onMinimize }: CardBodyProps) {
  const { t, tp } = useT();
  const { shown, base, speech, typed, speaking, click, reducedMotion } = useCharacter({ panic, hour, today, doneCount });

  const [chatFrom, setChatFrom] = useState<DOMRect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const fx = !reducedMotion && speech ? (FX_FOR[speech.emotion] ?? null) : null;
  const mood = !reducedMotion && !fx ? (base === "worried" ? "worried" : base === "angry" ? "angry" : base === "sleepy" ? "sleepy" : null) : null;
  const greeting = `${t(greetingKey(hour))}${name ? `, ${name.split(" ")[0]}` : ""}.`;

  return (
    <aside
      aria-label={t("ex.cardAria")}
      className={`${ANCHOR} card-in w-[min(21.5rem,calc(100vw-1.5rem))] [--cw:7.5rem] sm:w-[24rem] sm:[--cw:10.5rem] lg:w-[26rem] lg:[--cw:12.5rem]`}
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
            <div className="relative rounded-lg border border-line-strong bg-surface-raised px-3 py-2 text-body text-ink shadow-pop">
              <span className="invisible block">{speech.text}</span>
              <span className="absolute inset-0 px-3 py-2">{speech.text.slice(0, typed)}</span>
              <span className="absolute -right-1.5 bottom-3 size-3 rotate-45 border-t border-r border-line-strong bg-surface-raised" />
            </div>
          </div>
        )}

        <div
          ref={cardRef}
          className={`relative min-h-[calc(var(--cw)*0.62)] rounded-lg border p-4 pr-[calc(var(--cw)-0.5rem)] shadow-pop ${
            panic === 2
              ? "expr-alert-hot border-danger-solid bg-danger-solid text-on-primary"
              : panic === 1
                ? "expr-alert border-warning bg-warning-soft text-ink"
                : "border-line bg-surface-raised"
          }`}
        >
          {panic ? (
            <>
              <p className={`mb-1 inline-flex items-center gap-1 text-label ${panic === 1 ? "text-warning" : ""}`}>
                {panic === 2 ? <Flame aria-hidden="true" className="size-3.5" strokeWidth={2.5} /> : <TriangleAlert aria-hidden="true" className="size-3.5" strokeWidth={2.5} />}
                {levelText}
              </p>
              <p className="font-display text-base leading-tight font-semibold lg:text-lg">{urgentTitle}</p>
              <p className="mt-1 text-sm">{dueText}</p>
              {moreCount > 0 && <p className="mt-1 text-caption">{tp("ex.more", moreCount)}</p>}
              <Link
                href="/deadlines"
                className={`mt-2 inline-flex min-h-11 items-center rounded-sm px-4 text-label ${
                  panic === 2 ? "bg-on-primary text-danger-solid hover:bg-danger-soft" : "bg-primary text-on-primary hover:bg-primary-hover"
                }`}
              >
                {t("db.openDeadlines")}
              </Link>
            </>
          ) : (
            <>
              <p className="font-display text-base leading-tight font-semibold lg:text-lg">{greeting}</p>
              <p className="mt-1 text-sm text-ink-secondary">{t(`gr.${phraseIndex}` as MessageKey)}</p>
              {/* Opens the chat with the character (docs/V1_2_PLAN.md section 7). It looks like a field and is a button. */}
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setChatFrom(cardRef.current?.getBoundingClientRect() ?? new DOMRect())}
                className="mt-3 flex min-h-11 w-full items-center gap-1.5 rounded-sm border border-line-input bg-surface px-2.5 text-left text-caption text-ink-secondary hover:border-accent"
              >
                <span className="min-w-0 flex-1 truncate">{t("chat.placeholder")}</span>
                <Send aria-hidden="true" className="size-4 shrink-0 text-accent" />
              </button>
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
          className="absolute -top-4 -left-4 z-20 grid size-8 place-items-center rounded-full border border-line-strong bg-surface-raised text-ink shadow-pop before:absolute before:-inset-2 before:content-[''] hover:bg-hover"
        >
          <ChevronDown aria-hidden="true" className="size-4" />
        </button>
      </div>
      {chatFrom && <ChatPopup from={chatFrom} onClose={() => setChatFrom(null)} />}
    </aside>
  );
}