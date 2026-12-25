"use client";

import { useState, useTransition } from "react";
import { useT } from "@/lib/i18n/client";
import { setAiEnabledAction } from "./actions";

/**
 * The opt-in switch for the AI chat, with what is and is not sent. Used in Settings and in the chat popup.
 * A real switch (role="switch"): the state is in the words, not only in the color.
 */
export function AiSwitch({ enabled, onChange }: { enabled: boolean; onChange?: (enabled: boolean) => void }) {
  const { t } = useT();
  const [on, setOn] = useState(enabled);
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function toggle() {
    const next = !on;
    setOn(next);
    setFailed(false);
    startTransition(async () => {
      try {
        await setAiEnabledAction(next);
        onChange?.(next);
      } catch {
        setOn(!next);
        setFailed(true);
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="list-disc space-y-1 pl-5 text-small text-ink-secondary">
        <li>{t("ai.sent")}</li>
        <li>{t("ai.notSent")}</li>
        <li>{t("ai.provider")}</li>
        <li>{t("ai.limit")}</li>
      </ul>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        disabled={pending}
        onClick={toggle}
        className="flex min-h-11 w-fit items-center gap-3 rounded-sm pr-2 text-left disabled:cursor-wait"
      >
        <span aria-hidden="true" className={`relative h-6 w-11 shrink-0 rounded-full border-2 transition-colors ${on ? "border-primary bg-primary" : "border-line-input bg-surface-muted"}`}>
          <span className={`absolute top-0.5 size-4 rounded-full transition-transform ${on ? "translate-x-5 bg-on-primary" : "translate-x-0.5 bg-ink-secondary"}`} />
        </span>
        <span className="font-medium">{t("ai.switch")}</span>
        <span className="text-small text-ink-secondary">{on ? t("ai.on") : t("ai.off")}</span>
      </button>
      {failed && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-body text-danger">
          {t("ai.switchFailed")}
        </p>
      )}
    </div>
  );
}
