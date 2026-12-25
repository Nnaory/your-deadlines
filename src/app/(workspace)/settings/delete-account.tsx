"use client";

import { useActionState, useState, useTransition } from "react";
import { RotateCcw, Trash2, TriangleAlert } from "lucide-react";
import { continueWithGoogle } from "@/app/(auth)/actions";
import { GoogleMark } from "@/components/brand/google-mark";
import { buttonClasses } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import type { Msg, MessageKey } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";
import { deleteAccountAction, resetAccountAction, type DeleteAccountDraft } from "./actions";

type Kind = "reset" | "delete";

/** The texts and the action of each card. Both ask for the email and the password. */
const KINDS: Record<
  Kind,
  {
    title: MessageKey;
    body: MessageKey;
    open: MessageKey;
    dialogTitle: MessageKey;
    dialogBody: MessageKey;
    items: MessageKey[];
    noUndo: MessageKey;
    note?: MessageKey;
    confirm: MessageKey;
    busy: MessageKey;
    action: (draft: DeleteAccountDraft) => Promise<FormResult<keyof DeleteAccountDraft>>;
  }
> = {
  reset: {
    title: "rst.title",
    body: "rst.body",
    open: "rst.open",
    dialogTitle: "rst.dialogTitle",
    dialogBody: "rst.dialogBody",
    items: ["rst.item1", "rst.item2", "rst.item3"],
    noUndo: "rst.noUndo",
    confirm: "rst.confirm",
    busy: "rst.resetting",
    action: resetAccountAction,
  },
  delete: {
    title: "del.open",
    body: "del.body",
    open: "del.open",
    dialogTitle: "del.dialogTitle",
    dialogBody: "del.dialogBody",
    items: ["del.item1", "del.item2", "del.item3"],
    noUndo: "del.noUndo",
    note: "del.backupNote",
    confirm: "del.confirm",
    busy: "del.deleting",
    action: deleteAccountAction,
  },
};

/**
 * "Danger zone": reset the account (delete the data, keep the account) and delete the account.
 * docs/V1_1_PLAN.md section 3 and docs/V1_2_PLAN.md section 3.
 */
export function DangerZone({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const { t } = useT();
  return (
    <section aria-labelledby="danger-heading" className="rounded-md border border-danger bg-surface p-4 sm:p-5">
      <h2 id="danger-heading" className="mb-4 flex items-center gap-2 font-display text-h3 text-danger">
        <TriangleAlert aria-hidden="true" className="size-5" />
        {t("del.title")}
      </h2>
      <div className="flex flex-col gap-6">
        <DangerAction kind="reset" email={email} hasPassword={hasPassword} />
        <div className="border-t border-line" />
        <DangerAction kind="delete" email={email} hasPassword={hasPassword} />
      </div>
    </section>
  );
}

function DangerAction({ kind, email, hasPassword }: { kind: Kind; email: string; hasPassword: boolean }) {
  const { t, tm } = useT();
  const k = KINDS[kind];
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DeleteAccountDraft>({ email: "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof DeleteAccountDraft, Msg>>>({});
  const [formError, setFormError] = useState<Msg>();
  const [pending, startTransition] = useTransition();
  const [, reauthAction, reauthPending] = useActionState(continueWithGoogle, {});

  // An account that signs in with Google only has no password: it confirms with the email and a recent sign-in.
  const ready = draft.email.trim().toLowerCase() === email.toLowerCase() && (!hasPassword || draft.password.length > 0);
  const busy = pending || reauthPending;
  const headingId = `danger-${kind}-heading`;
  const needsRecentSignIn = formError?.key === "del.errRecent";
  // An account without a password keeps "your Google sign-in" instead of "your password" (only the reset card says what is kept).
  const dialogBody: MessageKey = !hasPassword && kind === "reset" ? "rst.dialogBodyGoogle" : k.dialogBody;
  const items: MessageKey[] = k.items.map((item) => (!hasPassword && item === "rst.item3" ? "rst.item3Google" : item));

  function close() {
    if (busy) return;
    setOpen(false);
    setDraft({ email: "", password: "" });
    setErrors({});
    setFormError(undefined);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || busy) return;
    setFormError(undefined);
    startTransition(async () => {
      try {
        // On success the action redirects to the login page itself.
        const result = await k.action(draft);
        if (!result.ok) {
          setErrors(result.fieldErrors ?? {});
          setFormError(result.error);
        }
      } catch {
        setFormError(UNEXPECTED_ERROR);
      }
    });
  }

  const Icon = kind === "reset" ? RotateCcw : Trash2;

  return (
    <div aria-labelledby={headingId} role="group">
      <h3 id={headingId} className="mb-1 font-medium">
        {t(k.title)}
      </h3>
      <p className="mb-4 text-body text-ink-secondary">{t(k.body)}</p>
      <button type="button" onClick={() => setOpen(true)} className={buttonClasses("danger-outline")}>
        <Icon aria-hidden="true" className="size-4" />
        {t(k.open)}
      </button>

      <Dialog open={open} onClose={close} title={t(k.dialogTitle)} description={t(dialogBody)}>
        <ul className="mb-3 list-disc space-y-1 pl-5 text-body">
          {items.map((item) => (
            <li key={item}>{t(item)}</li>
          ))}
        </ul>
        <p className={`${k.note ? "mb-4" : "mb-5"} text-body font-medium`}>{t(k.noUndo)}</p>
        {k.note && <p className="mb-5 text-caption text-ink-muted">{t(k.note)}</p>}

        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <Field
            label={t("del.emailLabel", { email })}
            type="email"
            autoComplete="off"
            value={draft.email}
            onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
            error={tm(errors.email)}
            disabled={busy}
          />
          {hasPassword ? (
            <Field
              label={t("del.passwordLabel")}
              type="password"
              autoComplete="current-password"
              value={draft.password}
              onChange={(e) => setDraft((d) => ({ ...d, password: e.target.value }))}
              error={tm(errors.password)}
              disabled={busy}
            />
          ) : (
            <p className="text-body text-ink-secondary">{t("del.googleNote")}</p>
          )}
          {formError && (
            <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-body text-danger">
              {tm(formError)}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={close} disabled={busy} className={buttonClasses("secondary")}>
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={!ready || busy} className={buttonClasses("destructive")}>
              {pending ? t(k.busy) : t(k.confirm)}
            </button>
          </div>
        </form>

        {needsRecentSignIn && (
          // Outside the form above: forms cannot be nested. Signs in with Google again, then returns to Settings.
          <form action={reauthAction} className="mt-4 border-t border-line pt-4">
            <input type="hidden" name="next" value="/settings" />
            <input type="hidden" name="reauth" value="1" />
            <button type="submit" disabled={busy} className={buttonClasses("secondary", "w-full")}>
              <GoogleMark />
              {reauthPending ? t("auth.googleOpening") : t("del.signInAgain")}
            </button>
          </form>
        )}
      </Dialog>
    </div>
  );
}
