import { useId, type InputHTMLAttributes } from "react";
import { CircleAlert } from "lucide-react";

export const inputClasses =
  "min-h-11 w-full rounded-sm border bg-surface px-3 text-body text-ink transition-colors hover:border-accent focus-visible:border-accent aria-invalid:border-danger disabled:border-line disabled:bg-surface-muted disabled:text-ink-disabled disabled:hover:border-line";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  error?: string;
  hint?: string;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
};

/** Label, input, hint, and error wired together. The error has an icon, so it is not shown by color alone. docs/DESIGN.md section 7.2 */
export function Field({ label, error, hint, hideLabel, className = "", ...input }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "text-label"}>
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
        <p id={hintId} className="text-small text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-small text-danger">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
