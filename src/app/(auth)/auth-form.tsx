"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonClasses } from "@/components/ui/button";
import type { AuthFormState } from "./actions";

type AuthFormProps = {
  mode: "login" | "signup";
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
};

const COPY = {
  login: {
    title: "Log in",
    submit: "Log in",
    pending: "Logging in…",
    switchText: "No account yet?",
    switchLabel: "Create one",
    switchHref: "/signup",
    autoComplete: "current-password",
  },
  signup: {
    title: "Create account",
    submit: "Create account",
    pending: "Creating account…",
    switchText: "Already have an account?",
    switchLabel: "Log in",
    switchHref: "/login",
    autoComplete: "new-password",
  },
} as const;

export function AuthForm({ mode, action }: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const copy = COPY[mode];

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <p className="mb-2 text-xs font-semibold tracking-wider text-accent uppercase">
          Your Deadlines
        </p>
        <h1 className="mb-8 font-display text-4xl font-semibold tracking-tight">
          {copy.title}
        </h1>

        <form action={formAction} className="flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium">
              Email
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
              Password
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
                At least 8 characters.
              </p>
            )}
          </div>

          <div id="form-status" aria-live="polite" className="min-h-5 text-sm">
            {state.error && (
              <p role="alert" className="text-danger">
                {state.error}
              </p>
            )}
            {state.message && <p className="text-success">{state.message}</p>}
          </div>

          <button type="submit" disabled={pending} className={buttonClasses("primary")}>
            {pending ? copy.pending : copy.submit}
          </button>
        </form>

        <p className="mt-8 text-sm text-ink-secondary">
          {copy.switchText}{" "}
          <Link
            href={copy.switchHref}
            className="font-medium text-accent underline underline-offset-4"
          >
            {copy.switchLabel}
          </Link>
        </p>
      </div>
    </main>
  );
}

const inputClasses =
  "min-h-11 rounded-lg border border-line-input bg-surface-raised px-3 text-ink transition-colors duration-150 hover:border-ink-secondary focus-visible:border-accent";
