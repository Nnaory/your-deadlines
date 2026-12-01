"use client";

import { useState, useTransition } from "react";
import { Trash2, TriangleAlert } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import type { Msg } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { UNEXPECTED_ERROR } from "@/lib/validation/form-result";
import { deleteAccountAction, type DeleteAccountDraft } from "./actions";

/** "Danger zone": deletes the account and everything in it. docs/V1_1_PLAN.md section 3. */
export function DeleteAccount({ email }: { email: string }) {
  const { t, tm } = useT();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DeleteAccountDraft>({ email: "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof DeleteAccountDraft, Msg>>>({});
  const [formError, setFormError] = useState<Msg>();
  const [pending, startTransition] = useTransition();

  const ready = draft.email.trim().toLowerCase() === email.toLowerCase() && draft.password.length > 0;
  const busy = pending;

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
        const result = await deleteAccountAction(draft);
        if (!result.ok) {
          setErrors(result.fieldErrors ?? {});
          setFormError(result.error);
        }
      } catch {
        setFormError(UNEXPECTED_ERROR);
      }
    });
  }

  return (
    <section aria-labelledby="danger-heading" className="rounded-xl border border-danger bg-surface p-6">
      <h2 id="danger-heading" className="mb-1 flex items-center gap-2 font-display text-xl font-semibold text-danger">
        <TriangleAlert aria-hidden="true" className="size-5" />
        {t("del.title")}
      </h2>
      <p className="mb-4 text-sm text-ink-secondary">{t("del.body")}</p>
      <button type="button" onClick={() => setOpen(true)} className={buttonClasses("secondary", "border-danger text-danger")}>
        <Trash2 aria-hidden="true" className="size-4" />
        {t("del.open")}
      </button>

      <Dialog open={open} onClose={close} title={t("del.dialogTitle")} description={t("del.dialogBody")}>
        <ul className="mb-3 list-disc space-y-1 pl-5 text-sm">
          <li>{t("del.item1")}</li>
          <li>{t("del.item2")}</li>
          <li>{t("del.item3")}</li>
        </ul>
        <p className="mb-4 text-sm font-medium">{t("del.noUndo")}</p>
        <p className="mb-5 text-xs text-ink-muted">{t("del.backupNote")}</p>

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
          <Field
            label={t("del.passwordLabel")}
            type="password"
            autoComplete="current-password"
            value={draft.password}
            onChange={(e) => setDraft((d) => ({ ...d, password: e.target.value }))}
            error={tm(errors.password)}
            disabled={busy}
          />
          {formError && (
            <p role="alert" className="text-sm text-danger">
              {tm(formError)}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={close} disabled={busy} className={buttonClasses("secondary")}>
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={!ready || busy} className={buttonClasses("destructive")}>
              {busy ? t("del.deleting") : t("del.confirm")}
            </button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}
