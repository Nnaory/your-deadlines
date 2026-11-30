import { useId, type InputHTMLAttributes } from "react";

export const inputClasses =
  "min-h-11 w-full rounded-lg border bg-surface-raised px-3 text-ink transition-colors duration-150 hover:border-ink-secondary focus-visible:border-accent aria-invalid:border-danger";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  error?: string;
  hint?: string;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
};

/** Label, input, hint, and error wired together. docs/DESIGN.md §8.3 */
export function Field({ label, error, hint, hideLabel, className = "", ...input }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "text-sm font-medium"}>
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${inputClasses} ${error ? "border-danger" : "border-line-input"}`}
        {...input}
      />
      {hint && !error && (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
