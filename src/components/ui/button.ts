/**
 * Button styles shared by <button> and <Link>. docs/DESIGN.md §8.1.
 * A class helper instead of a component, so links and form buttons can use
 * the same look without wrapping each other.
 */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-contrast hover:opacity-90 active:opacity-80",
  secondary:
    "border border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted",
  ghost: "text-ink-secondary hover:bg-surface-muted hover:text-ink",
  destructive: "bg-danger text-accent-contrast hover:opacity-90",
};

export function buttonClasses(variant: ButtonVariant = "primary", extra = "") {
  return `${base} ${variants[variant]} ${extra}`.trim();
}
