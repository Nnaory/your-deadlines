"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronDown, Send, TriangleAlert } from "lucide-react";
import { findUrgent } from "@/lib/deadlines/urgent";
import type { MessageKey } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import { useLocalFlag } from "@/lib/ui/local-flag";
import { Character } from "./character";

type OpenDeadline = { id: string; title: string; due_date: string; due_time: string | null; is_done: boolean };

type GreetingCardProps = {
  name: string | null;
  /** Greeting sentence number (1 to 14), chosen on the server. */
  phraseIndex: number;
  /** Deadlines that are not done yet. */
  deadlines: OpenDeadline[];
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
export function GreetingCard({ name, phraseIndex, deadlines }: GreetingCardProps) {
  const { t, tp } = useT();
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

  const greeting = `${t(greetingKey(Number(nowText.slice(11, 13))))}${name ? `, ${name.split(" ")[0]}` : ""}.`;

  return (
    <aside
      aria-label={t("ex.cardAria")}
      className={`${ANCHOR} card-in w-[min(21rem,calc(100vw-1.5rem))] [--cw:7rem] sm:w-[22rem] sm:[--cw:9.5rem] lg:w-[24rem] lg:[--cw:11rem]`}
    >
      {announcement}
      <div className="relative">
        <div
          className={`relative min-h-[calc(var(--cw)*0.62)] rounded-2xl border p-4 pr-[calc(var(--cw)-0.5rem)] shadow-lg ${
            panic ? "expr-alert border-danger bg-danger text-accent-contrast" : "border-line bg-surface-raised"
          }`}
        >
          {panic ? (
            <>
              <p className="font-display text-base leading-tight font-semibold lg:text-lg">{urgentTitle}</p>
              <p className="mt-1 text-sm">
                {first.minutesLeft < 0 ? t("ex.lateBy", { time: timeText }) : t("ex.dueIn", { time: timeText })}
              </p>
              {urgent.length > 1 && <p className="mt-1 text-xs">{tp("ex.more", urgent.length - 1)}</p>}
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
        <Character
          emotion={panic ? "worried" : "idle"}
          className="pointer-events-none absolute right-0 bottom-0 z-10 w-(--cw) max-w-none drop-shadow-md"
        />

        <button
          type="button"
          onClick={() => setMinimized(true)}
          aria-label={t("card.minimize")}
          className="absolute -top-4 -left-4 z-20 grid size-8 place-items-center rounded-full border border-line-strong bg-surface-raised text-ink shadow before:absolute before:-inset-2 before:content-[''] hover:bg-surface-muted"
        >
          <ChevronDown aria-hidden="true" className="size-4" />
        </button>
      </div>
    </aside>
  );
}