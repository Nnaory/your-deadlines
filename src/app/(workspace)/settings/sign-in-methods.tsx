"use client";

import { useActionState } from "react";
import { Check, Minus } from "lucide-react";
import { GoogleMark } from "@/components/brand/google-mark";
import { buttonClasses } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";
import { connectGoogleAction, type ConnectGoogleState } from "./actions";

type Props = { hasPassword: boolean; hasGoogle: boolean };

/**
 * "Sign-in methods" (docs/V1_3_PLAN.md task 1.5): which ways of signing in the account has.
 * The state is written in words and an icon, never by color alone.
 * No "create a password" for a Google-only account (decision A3).
 */
export function SignInMethods({ hasPassword, hasGoogle }: Props) {
  const { t, tm } = useT();
  const [state, connect, pending] = useActionState<ConnectGoogleState>(connectGoogleAction, {});

  return (
    <section aria-labelledby="methods-heading" className="rounded-md border border-line bg-surface p-4 sm:p-5">
      <h2 id="methods-heading" className="mb-1 font-display text-h3">
        {t("settings.methods")}
      </h2>
      <p className="mb-4 text-body text-ink-secondary">{t("settings.methodsHelp")}</p>

      <ul className="flex flex-col divide-y divide-line">
        <MethodRow label={t("settings.methodEmail")} connected={hasPassword} />
        <MethodRow label={t("settings.methodGoogle")} connected={hasGoogle} mark />
      </ul>

      {!hasGoogle && (
        <form action={connect} className="mt-4">
          <button type="submit" disabled={pending} className={buttonClasses("secondary")}>
            <GoogleMark />
            {pending ? t("auth.googleOpening") : t("settings.connectGoogle")}
          </button>
        </form>
      )}
      {!hasPassword && <p className="mt-4 text-body text-ink-secondary">{t("settings.googleOnly")}</p>}
      <div aria-live="polite" className="min-h-5 text-body">
        {state.error && (
          <p role="alert" className="mt-2 text-danger">
            {tm(state.error)}
          </p>
        )}
      </div>
    </section>
  );
}

function MethodRow({ label, connected, mark = false }: { label: string; connected: boolean; mark?: boolean }) {
  const { t } = useT();
  const Icon = connected ? Check : Minus;
  return (
    <li className="flex min-h-11 items-center justify-between gap-3 py-2">
      <span className="flex items-center gap-2 font-medium">
        {mark && <GoogleMark className="size-4" />}
        {label}
      </span>
      <span className={`flex items-center gap-1.5 text-body ${connected ? "text-success" : "text-ink-secondary"}`}>
        <Icon aria-hidden="true" className="size-4" />
        {connected ? t("settings.connected") : t("settings.notConnected")}
      </span>
    </li>
  );
}
