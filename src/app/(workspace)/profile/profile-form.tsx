"use client";

import { useId, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field, inputClasses } from "@/components/ui/field";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useT } from "@/lib/i18n/client";
import type { Msg } from "@/lib/i18n";
import { UNEXPECTED_ERROR } from "@/lib/validation/form-result";
import { PROFILE_LIMITS, type ProfileDraft } from "@/lib/validation/profile";
import { saveProfileAction } from "./actions";

export function ProfileForm({ initial }: { initial: ProfileDraft }) {
  const { t, tm } = useT();
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileDraft, Msg>>>({});
  const [formError, setFormError] = useState<Msg>();
  const [pending, startTransition] = useTransition();
  const status = useStatusMessage();
  const bioId = useId();
  const countId = useId();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    startTransition(async () => {
      try {
        const result = await saveProfileAction(draft);
        if (result.ok) {
          setErrors({});
          status.show(t("pf.saved"));
        } else {
          setErrors(result.fieldErrors ?? {});
          setFormError(result.error);
        }
      } catch {
        setFormError(UNEXPECTED_ERROR);
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field
        label={t("pf.name")}
        value={draft.display_name}
        onChange={(e) => setDraft((d) => ({ ...d, display_name: e.target.value }))}
        maxLength={PROFILE_LIMITS.displayName}
        autoComplete="name"
        hint={t("pf.nameHint")}
        error={tm(errors.display_name)}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={bioId} className="text-label">
          {t("pf.bio")}
        </label>
        <textarea
          id={bioId}
          rows={4}
          value={draft.bio}
          onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))}
          maxLength={PROFILE_LIMITS.bio}
          aria-describedby={countId}
          aria-invalid={errors.bio ? true : undefined}
          className={`${inputClasses} py-2 ${errors.bio ? "border-danger" : "border-line-input"}`}
        />
        <p id={countId} className="text-caption text-ink-muted">
          <span className="font-mono">{draft.bio.length}</span> / {PROFILE_LIMITS.bio}
        </p>
        {errors.bio && <p className="text-caption text-danger">{tm(errors.bio)}</p>}
      </div>

      {formError && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-body text-danger">
          {tm(formError)}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClasses("primary")}>
          {pending ? t("common.saving") : t("pf.saveProfile")}
        </button>
        <StatusMessage message={status.message} />
      </div>
    </form>
  );
}
