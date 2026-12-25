"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CircleAlert, Info } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { GoogleMark } from "@/components/brand/google-mark";
import { Credit } from "@/components/brand/credit";
import { LanguageSwitch } from "@/components/i18n/language-switch";
import { buttonClasses } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n";
import { continueWithGoogle, type AuthFormState } from "./actions";

type AuthFormProps = {
  mode: "login" | "signup";
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  /** A short notice shown above the form, for example after an account was deleted or a session ended. */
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

/**
 * Log in and sign up. docs/DESIGN_NEW.md sections 6.1 and 6.2: logo, title, one line about the app, an optional notice,
 * then a 400 px card with Google first, a divider, and the email form. On phones the card has no border.
 */
export function AuthForm({ mode, action, notice }: AuthFormProps) {
  const { t, tm } = useT();
  const [state, formAction, pending] = useActionState(action, {});
  const [googleState, googleAction, googlePending] = useActionState(continueWithGoogle, {});
  const copy = COPY[mode];

  return (
    <main className="flex min-h-screen justify-center px-4 pt-8 pb-12 sm:items-center sm:py-16">
      <div className="w-full max-w-auth">
        <div className="mb-6 flex items-center gap-3">
          <Logo size={40} />
          <p className="font-display text-h3">{t("common.appName")}</p>
        </div>
        <h1 className="font-display text-display">{t(copy.title)}</h1>
        <p className="mt-1 text-body text-ink-secondary">{t("auth.tagline")}</p>

        {notice && !state.error && !state.message && (
          <p className="mt-5 flex items-start gap-2 rounded-md bg-info-soft px-3 py-2.5 text-body text-ink">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-info" />
            {t(notice)}
          </p>
        )}

        <div className="mt-6 sm:rounded-lg sm:border sm:border-line sm:bg-surface sm:p-6">
          <form action={googleAction} className="flex flex-col gap-2">
            <button type="submit" disabled={googlePending || pending} className={buttonClasses("secondary", "w-full")}>
              <GoogleMark />
              {googlePending ? t("auth.googleOpening") : t("auth.google")}
            </button>
            <div aria-live="polite">
              {googleState.error && <ErrorBox>{tm(googleState.error)}</ErrorBox>}
            </div>
          </form>

          <div className="my-4 flex items-center gap-3 text-caption text-ink-muted" role="separator" aria-label={t("auth.or")}>
            <span aria-hidden="true" className="h-px flex-1 bg-line" />
            <span aria-hidden="true">{t("auth.or")}</span>
            <span aria-hidden="true" className="h-px flex-1 bg-line" />
          </div>

          <form action={formAction} className="flex flex-col gap-4" noValidate>
            <div id="form-status" aria-live="polite">
              {state.error && <ErrorBox>{tm(state.error)}</ErrorBox>}
              {state.message && (
                <p className="flex items-start gap-2 rounded-md bg-success-soft px-3 py-2.5 text-body text-success">
                  {tm(state.message)}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-label">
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
                className={`${inputClasses} border-line-input`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-label">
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
                className={`${inputClasses} border-line-input`}
              />
              {mode === "signup" && (
                <p id="password-hint" className="text-small text-ink-muted">
                  {t("auth.passwordHint")}
                </p>
              )}
            </div>

            <button type="submit" disabled={pending} className={buttonClasses("primary", "mt-1 w-full")}>
              {pending ? t(copy.pending) : t(copy.submit)}
            </button>
          </form>
        </div>

        <p className="mt-4 text-body text-ink-secondary">
          {t(copy.switchText)}{" "}
          <Link href={copy.switchHref} className="inline-flex min-h-11 items-center font-medium text-link underline underline-offset-4">
            {t(copy.switchLabel)}
          </Link>
        </p>

        <div className="mt-4">
          <LanguageSwitch compact />
        </div>
        <Credit className="mt-8" />
      </div>
    </main>
  );
}

function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-md bg-danger-soft px-3 py-2.5 text-body text-danger">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}