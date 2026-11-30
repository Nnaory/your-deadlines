"use client";

import Link from "next/link";
import { useActionState } from "react";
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
        <h1 className="mb-6 text-3xl font-semibold">{copy.title}</h1>

        <form action={formAction} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1">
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
              className="rounded-md border px-3 py-2"
            />
          </div>

          <div className="flex flex-col gap-1">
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
              className="rounded-md border px-3 py-2"
            />
            {mode === "signup" && (
              <p className="text-xs opacity-70">At least 8 characters.</p>
            )}
          </div>

          <div aria-live="polite" className="min-h-5 text-sm">
            {state.error && <p role="alert">{state.error}</p>}
            {state.message && <p>{state.message}</p>}
          </div>

          <button
            type="submit"
            disabled={pending}
            className="rounded-md border px-3 py-2 font-medium disabled:opacity-60"
          >
            {pending ? copy.pending : copy.submit}
          </button>
        </form>

        <p className="mt-6 text-sm">
          {copy.switchText}{" "}
          <Link href={copy.switchHref} className="underline">
            {copy.switchLabel}
          </Link>
        </p>
      </div>
    </main>
  );
}
