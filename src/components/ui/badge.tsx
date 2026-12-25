import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info" | "violet";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-ink-secondary",
  accent: "bg-accent-soft text-accent-soft-text",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  violet: "bg-violet-soft text-violet",
};

/**
 * A small label: 20 px high, 4 px radius, soft background with the tone's text color. docs/DESIGN_NEW.md section 7.6.
 * A badge that carries a status also gets an icon, so the status is never shown by color alone.
 */
export function Badge({ tone = "neutral", icon: Icon, children, className = "" }: { tone?: BadgeTone; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex h-5 shrink-0 items-center gap-1 rounded-xs px-1.5 text-caption font-medium whitespace-nowrap ${TONES[tone]} ${className}`}>
      {Icon && <Icon aria-hidden="true" className="size-3" strokeWidth={2.25} />}
      {children}
    </span>
  );
}