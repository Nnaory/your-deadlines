/**
 * The app logo: a "D" outline with a small diamond, on a rounded tile.
 * Same drawing as src/icons/logo-icon-light.svg and logo-icon-dark.svg. The colors
 * come from the theme tokens (they equal the two files' colors), so one component
 * serves both themes and follows the theme switch with no flash.
 * Decorative next to the app name; pass `title` when it stands alone.
 */
export function Logo({ size = 32, title }: { size?: number; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className="shrink-0"
    >
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="14" fill="var(--background)" stroke="var(--border)" strokeWidth="1.5" />
      <path
        d="M18.5 16H29.5A16 16 0 0 1 29.5 48H18.5Z"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="5"
        strokeLinejoin="miter"
      />
      <path d="M30 26.5L35.5 32L30 37.5L24.5 32Z" fill="var(--accent-secondary)" />
    </svg>
  );
}