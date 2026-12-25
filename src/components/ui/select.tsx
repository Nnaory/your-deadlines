import { useId, type SelectHTMLAttributes } from "react";
import { CircleAlert } from "lucide-react";
import { inputClasses } from "./field";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string };

/** Label, select, and error wired together; same look as Field. */
export function Select({ label, error, children, ...props }: SelectProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-label">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClasses} ${error ? "border-danger" : "border-line-input"}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={`${id}-error`} className="flex items-start gap-1.5 text-small text-danger">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}