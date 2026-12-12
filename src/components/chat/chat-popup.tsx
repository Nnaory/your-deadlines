"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { RotateCcw, Send, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Character } from "@/components/greeting/character";
import { usePrefersReducedMotion } from "@/components/greeting/use-character";
import type { Emotion } from "@/lib/character/emotions";
import { AI_LIMITS } from "@/lib/ai/limits";
import type { MessageKey } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { localNow } from "@/lib/schedule/local";
import { AiSwitch } from "./ai-switch";

type Turn = { role: "user" | "model"; text: string; error?: boolean };
type Status = { configured: boolean; enabled: boolean; left: number; limit: number };
type Phase = "idle" | "waiting" | "streaming" | "done" | "error";

/** The conversation lives only in this tab (sessionStorage), never in the database. */
const STORE_KEY = "yd-chat";

function loadTurns(): Turn[] {
  try {
    const raw = window.sessionStorage.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((t) => t && (t.role === "user" || t.role === "model") && typeof t.text === "string").slice(-40) : [];
  } catch {
    return [];
  }
}
function saveTurns(turns: Turn[]) {
  try {
    window.sessionStorage.setItem(STORE_KEY, JSON.stringify(turns.slice(-40)));
  } catch {
    // the chat is only kept while the popup stays open
  }
}

const ERROR_KEYS: Record<string, MessageKey> = {
  limit: "chat.errLimit",
  busy: "chat.errBusy",
  not_enabled: "chat.errNotEnabled",
  not_configured: "chat.notConfigured",
  question_long: "chat.errLong",
  question_empty: "chat.errEmpty",
  rate_limited: "chat.errRate",
};

/**
 * The chat with the character (docs/V1_2_PLAN.md section 7.1). A popup over the page that grows out of
 * the greeting card, like the notes wall. Focus stays inside; Escape and the close button close it.
 * Answers are plain text; they are typed out as they arrive (at once with reduced motion), and a
 * finished answer is announced once to screen readers. The character's face follows the state.
 */
export function ChatPopup({ from, onClose }: { from: DOMRect | null; onClose: () => void }) {
  const { t, tp } = useT();
  const reducedMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLDialogElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [status, setStatus] = useState<Status | null>(null);
  const [statusFailed, setStatusFailed] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [question, setQuestion] = useState("");
  const [announce, setAnnounce] = useState("");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/chat", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setStatus(await res.json());
      setStatusFailed(false);
    } catch {
      setStatusFailed(true);
    }
  }, []);

  // Open as a modal, growing out of the card. Load the conversation of this tab and the status.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    if (from && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const to = dialog.getBoundingClientRect();
      dialog.style.setProperty("--fx", `${from.left - to.left}px`);
      dialog.style.setProperty("--fy", `${from.top - to.top}px`);
      dialog.style.setProperty("--fsx", String(from.width / to.width));
      dialog.style.setProperty("--fsy", String(from.height / to.height));
      dialog.classList.add("wall-expand");
    }
    setTurns(loadTurns());
    void refresh();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [from, refresh]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [turns]);

  const busy = phase === "waiting" || phase === "streaming";
  const canAsk = !!status && status.configured && status.enabled && status.left > 0 && !busy;

  async function ask(event?: React.FormEvent) {
    event?.preventDefault();
    const q = question.trim();
    if (!q || !canAsk) return;
    if (q.length > AI_LIMITS.question) return;
    const history = turns.filter((x) => !x.error).slice(-AI_LIMITS.historyTurns).map(({ role, text }) => ({ role, text }));
    const withQuestion: Turn[] = [...turns, { role: "user", text: q }];
    setTurns(withQuestion);
    saveTurns(withQuestion);
    setQuestion("");
    setPhase("waiting");
    setAnnounce("");
    const nowText = localNow();
    const now = { date: nowText.slice(0, 10), time: nowText.slice(11, 16), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };

    const fail = (key: MessageKey) => {
      const next: Turn[] = [...withQuestion, { role: "model", text: t(key), error: true }];
      setTurns(next);
      saveTurns(next);
      setPhase("error");
      setAnnounce(t(key));
    };

    let res: Response;
    try {
      res = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, history, now }) });
    } catch {
      fail("chat.errNetwork");
      return;
    }
    if (!res.ok || !res.body) {
      const code = await res.json().then((b: { error?: string }) => b.error ?? "").catch(() => "");
      fail(ERROR_KEYS[code] ?? "chat.errFailed");
      void refresh();
      return;
    }

    setPhase("streaming");
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let answer = "";
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        if (!reducedMotion) setTurns([...withQuestion, { role: "model", text: answer }]);
      }
      answer += decoder.decode();
    } catch {
      fail("chat.errFailed");
      void refresh();
      return;
    }
    const finished: Turn[] = [...withQuestion, { role: "model", text: answer.trim() || t("chat.errFailed"), error: !answer.trim() }];
    setTurns(finished);
    saveTurns(finished);
    setPhase("done");
    setAnnounce(answer.trim());
    void refresh();
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function newChat() {
    setTurns([]);
    saveTurns([]);
    setPhase("idle");
    setAnnounce("");
    inputRef.current?.focus();
  }

  const emotion: Emotion =
    phase === "waiting" ? "thinking" : phase === "streaming" ? "talking" : phase === "error" ? "worried" : phase === "done" ? "happy" : status && status.left === 0 ? "worried" : "idle";

  const notice = !status
    ? null
    : !status.configured
      ? t("chat.notConfigured")
      : !status.enabled
        ? null
        : status.left === 0
          ? t("chat.errLimit")
          : null;

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={(e) => {
        // Ignore a close that was undone at once (React runs the open effect twice in development).
        if (e.target === e.currentTarget && !e.currentTarget.open) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 m-auto flex h-[min(44rem,calc(100dvh-2rem))] max-h-none w-[min(40rem,calc(100vw-1.5rem))] max-w-none flex-col overflow-hidden rounded-2xl border border-line bg-surface-raised p-0 text-ink shadow-xl backdrop:bg-black/60"
    >
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span aria-hidden="true" className="relative block size-14 shrink-0 overflow-hidden rounded-full border-2 border-line-strong bg-accent-soft">
          <Character emotion={emotion} className="absolute top-[-34%] left-[-50%] h-auto w-[200%] max-w-none" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-display text-xl leading-tight font-semibold">
            {t("chat.title")}
          </h2>
          <p className="text-xs text-ink-secondary">
            {status && status.configured && status.enabled ? (
              <span className="font-mono">{t("chat.left", { left: status.left, limit: status.limit })}</span>
            ) : (
              t("chat.subtitle")
            )}
          </p>
        </div>
        <button type="button" onClick={newChat} disabled={busy || turns.length === 0} className={buttonClasses("ghost", "px-3")} aria-label={t("chat.new")}>
          <RotateCcw aria-hidden="true" className="size-4" />
          <span className="max-sm:sr-only">{t("chat.new")}</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-muted hover:text-ink"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </header>

      <div ref={listRef} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        {statusFailed && <p className="text-sm text-danger">{t("chat.errStatus")}</p>}
        {status && status.configured && !status.enabled && (
          <section aria-labelledby={`${titleId}-optin`} className="rounded-xl border border-line bg-surface p-4">
            <h3 id={`${titleId}-optin`} className="mb-2 font-semibold">
              {t("chat.optInTitle")}
            </h3>
            <AiSwitch enabled={false} onChange={() => void refresh()} />
          </section>
        )}
        {turns.length === 0 && status?.enabled && status.configured && <p className="text-sm text-ink-secondary">{t("chat.empty")}</p>}
        <ol className="flex flex-col gap-3">
          {turns.map((turn, i) => (
            <li key={i} className={`flex ${turn.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap ${
                  turn.role === "user"
                    ? "rounded-br-md bg-accent text-accent-contrast"
                    : turn.error
                      ? "rounded-bl-md border border-danger bg-surface text-danger"
                      : "rounded-bl-md border border-line bg-surface"
                }`}
              >
                <span className="sr-only">{turn.role === "user" ? t("chat.you") : t("chat.character")}: </span>
                {turn.text}
              </div>
            </li>
          ))}
          {phase === "waiting" && (
            <li className="flex justify-start">
              <div className="rounded-2xl rounded-bl-md border border-line bg-surface px-3.5 py-2 text-sm text-ink-secondary">{t("chat.thinking")}</div>
            </li>
          )}
        </ol>
        {notice && <p className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">{notice}</p>}
      </div>

      {/* Said once when an answer is finished (the typing itself is not read out). */}
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      <form onSubmit={ask} className="border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-end gap-2">
          <label htmlFor={`${titleId}-q`} className="sr-only">
            {t("chat.label")}
          </label>
          <textarea
            ref={inputRef}
            id={`${titleId}-q`}
            rows={2}
            value={question}
            maxLength={AI_LIMITS.question}
            disabled={!canAsk}
            placeholder={canAsk ? t("chat.placeholderAsk") : ""}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void ask();
              }
            }}
            className="min-h-11 flex-1 resize-none rounded-lg border border-line-input bg-surface-raised px-3 py-2 text-sm text-ink hover:border-ink-secondary focus-visible:border-accent disabled:cursor-not-allowed disabled:bg-surface-muted"
          />
          <button type="submit" disabled={!canAsk || !question.trim()} aria-label={t("chat.send")} className={buttonClasses("primary", "w-11 px-0")}>
            <Send aria-hidden="true" className="size-4" />
          </button>
        </div>
        <p className="mt-1.5 flex justify-between gap-3 text-xs text-ink-secondary">
          <span>{t("chat.canBeWrong")}</span>
          <span className="font-mono">
            {question.length}/{AI_LIMITS.question}
          </span>
        </p>
        {status && status.configured && status.enabled && status.left > 0 && status.left <= 3 && (
          <p className="sr-only">{tp("chat.leftFew", status.left)}</p>
        )}
      </form>
    </dialog>
  );
}
