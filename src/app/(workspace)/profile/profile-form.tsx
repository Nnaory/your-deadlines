"use client";

import { useId, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field, inputClasses } from "@/components/ui/field";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { UNEXPECTED_ERROR } from "@/lib/validation/form-result";
import { PROFILE_LIMITS, type ProfileDraft } from "@/lib/validation/profile";
import { saveProfileAction } from "./actions";

export function ProfileForm({ initial }: { initial: ProfileDraft }) {
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileDraft, string>>>({});
  const [formError, setFormError] = useState<string>();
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
          status.show("Profile saved.");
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
        label="Name"
        value={draft.display_name}
        onChange={(e) => setDraft((d) => ({ ...d, display_name: e.target.value }))}
        maxLength={PROFILE_LIMITS.displayName}
        autoComplete="name"
        hint="Shown in the sidebar and in the dashboard greeting."
        error={errors.display_name}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={bioId} className="text-sm font-medium">
          Bio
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
        <p id={countId} className="text-xs text-ink-muted">
          <span className="font-mono">{draft.bio.length}</span> / {PROFILE_LIMITS.bio}
        </p>
        {errors.bio && <p className="text-xs text-danger">{errors.bio}</p>}
      </div>

      {formError && (
        <p role="alert" className="text-sm text-danger">
          {formError}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClasses("primary")}>
          {pending ? "Saving…" : "Save profile"}
        </button>
        <StatusMessage message={status.message} />
      </div>
    </form>
  );
}
