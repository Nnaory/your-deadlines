/**
 * Button styles shared by <button> and <Link>. docs/DESIGN_NEW.md section 7.1.
 * A class helper instead of a component, so links and form buttons can use
 * the same look without wrapping each other.
 *
 * Height is 44 px everywhere (AGENTS.md: touch targets of at least 44 px), also on desktop.
 * Disabled is shown with its own colors (muted text on a muted surface), never with opacity.
 */
export type ButtonVariant = "primary" | "secondary" | "soft" | "ghost" | "destructive" | "danger-outline";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm px-4 text-label whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:border disabled:border-line disabled:bg-surface-muted disabled:text-ink-disabled aria-disabled:cursor-not-allowed";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-active",
  secondary:
    "border border-line-input bg-surface text-ink hover:border-accent hover:bg-hover active:bg-selected",
  soft: "bg-accent-soft text-accent-soft-text hover:bg-selected active:bg-selected",
  ghost: "text-ink-secondary hover:bg-hover hover:text-ink active:bg-selected",
  destructive: "bg-danger-solid text-on-primary hover:brightness-95 active:brightness-90",
  "danger-outline": "border border-danger bg-surface text-danger hover:bg-danger-soft active:bg-danger-soft",
};

export function buttonClasses(variant: ButtonVariant = "primary", extra = "") {
  return `${base} ${variants[variant]} ${extra}`.trim();
}