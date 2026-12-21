"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Logo } from "@/components/brand/logo";
import { GoogleMark } from "@/components/brand/google-mark";
import { Credit } from "@/components/brand/credit";
import { LanguageSwitch } from "@/components/i18n/language-switch";
import { buttonClasses } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n";
import { continueWithGoogle, type AuthFormState } from "./actions";

type AuthFormProps = {
  mode: "login" | "signup";
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  /** A short confirmation shown above the form, for example after an account was deleted. */
  notice?: MessageKey;
};

const COPY = {
  login: {
    title: "auth.login",
    submit: "auth.login",
    pending: "auth.loggingIn",
    switchText: "auth.noAccount",
    switchLabel: "auth.createOne",
    switchHref: "/signup",
    autoComplete: "current-password",
  },
  signup: {
    title: "auth.signup",
    submit: "auth.signup",
    pending: "auth.creating",
    switchText: "auth.haveAccount",
    switchLabel: "auth.login",
    switchHref: "/login",
    autoComplete: "new-password",
  },
} as const;

export function AuthForm({ mode, action, notice }: AuthFormProps) {
  const { t, tm } = useT();
  const [state, formAction, pending] = useActionState(action, {});
  const [googleState, googleAction, googlePending] = useActionState(continueWithGoogle, {});
  const copy = COPY[mode];

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-5 flex items-center gap-3">
          <Logo size={44} />
          <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t("common.appName")}</p>
        </div>
        <h1 className="mb-8 font-display text-4xl font-semibold tracking-tight">
          {t(copy.title)}
        </h1>

        <form action={formAction} className="flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium">
              {t("auth.email")}
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              defaultValue={state.email}
              aria-describedby={state.error ? "form-status" : undefined}
              className={inputClasses}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              {t("auth.password")}
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={copy.autoComplete}
              required
              minLength={mode === "signup" ? 8 : undefined}
              aria-describedby={mode === "signup" ? "password-hint" : undefined}
              className={inputClasses}
            />
            {mode === "signup" && (
              <p id="password-hint" className="text-xs text-ink-muted">
                {t("auth.passwordHint")}
              </p>
            )}
          </div>

          <div id="form-status" aria-live="polite" className="min-h-5 text-sm">
            {state.error && (
              <p role="alert" className="text-danger">
                {tm(state.error)}
              </p>
            )}
            {state.message && <p className="text-success">{tm(state.message)}</p>}
            {notice && !state.error && !state.message && <p className="text-success">{t(notice)}</p>}
          </div>

          <button type="submit" disabled={pending} className={buttonClasses("primary")}>
            {pending ? t(copy.pending) : t(copy.submit)}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-ink-muted" role="separator" aria-label={t("auth.or")}>
          <span aria-hidden="true" className="h-px flex-1 bg-line" />
          <span aria-hidden="true">{t("auth.or")}</span>
          <span aria-hidden="true" className="h-px flex-1 bg-line" />
        </div>

        <form action={googleAction} className="flex flex-col gap-2">
          <button type="submit" disabled={googlePending || pending} className={buttonClasses("secondary", "w-full")}>
            <GoogleMark />
            {googlePending ? t("auth.googleOpening") : t("auth.google")}
          </button>
          <div aria-live="polite" className="min-h-5 text-sm">
            {googleState.error && (
              <p role="alert" className="text-danger">
                {tm(googleState.error)}
              </p>
            )}
          </div>
        </form>

        <p className="mt-6 text-sm text-ink-secondary">
          {t(copy.switchText)}{" "}
          <Link
            href={copy.switchHref}
            className="inline-flex min-h-11 min-w-11 items-center justify-center font-medium text-accent underline underline-offset-4"
          >
            {t(copy.switchLabel)}
          </Link>
        </p>

        <div className="mt-6">
          <LanguageSwitch compact />
        </div>
        <Credit className="mt-8" />
      </div>
    </main>
  );
}

const inputClasses =
  "min-h-11 rounded-lg border border-line-input bg-surface-raised px-3 text-ink transition-colors duration-150 hover:border-ink-secondary focus-visible:border-accent";