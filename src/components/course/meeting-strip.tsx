import type { AttendanceStatus } from "@/lib/validation/meeting";

/**
 * The meeting strip, the signature element of the design (docs/DESIGN_NEW.md section 7.4, "MeetingStrip").
 * One small box per numbered meeting: filled green for present, red with a line for absent, a dashed outline when
 * nothing is recorded. The mini form has no numbers and is decorative: the same facts are always written next to it.
 */
export function MeetingStripMini({ states, className = "" }: { states: (AttendanceStatus | null)[]; className?: string }) {
  if (states.length === 0) return null;
  return (
    <span aria-hidden="true" className={`flex flex-wrap gap-1 ${className}`}>
      {states.map((state, index) => (
        <span
          key={index}
          className={`size-2 rounded-[2px] ${
            state === "present"
              ? "bg-success"
              : state === "absent"
                ? "bg-danger [background-image:linear-gradient(135deg,transparent_42%,var(--surface)_42%,var(--surface)_58%,transparent_58%)]"
                : "border border-dashed border-line-input"
          }`}
        />
      ))}
    </span>
  );
}