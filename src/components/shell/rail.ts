/**
 * Class names for the sidebar in its three forms (docs/DESIGN_NEW.md sections 4.2 and 5.2):
 * the full sidebar (1200 px and wider, or opened as an overlay), and the 64 px rail (768 to 1199 px).
 * The `<aside>` in frames.tsx carries `group/side` and `data-expanded`; each nav item carries `group/item`.
 * Each class is written out in full: Tailwind finds class names by reading the source, so they cannot be built from parts.
 */

/** A text label that stays for screen readers but is not drawn in the rail. */
export const RAIL_LABEL = "max-desk:group-data-[expanded=false]/side:sr-only";
/** Centers an icon-only item in the rail. */
export const RAIL_CENTER =
  "max-desk:group-data-[expanded=false]/side:justify-center max-desk:group-data-[expanded=false]/side:px-0";
/** Hides a block that has no rail form (the semester switcher, until its rail button exists). */
export const RAIL_HIDE = "max-desk:group-data-[expanded=false]/side:hidden";
/** Narrower side padding for the rail (64 px wide). */
export const RAIL_PAD = "max-desk:group-data-[expanded=false]/side:px-2";
/** Lets tooltips leave the scrolling nav area. */
export const RAIL_OVERFLOW = "max-desk:group-data-[expanded=false]/side:overflow-visible";
/** Tooltip drawn right of a rail item on hover or keyboard focus. Decorative: the real name is the sr-only label. */
export const RAIL_TOOLTIP =
  "pointer-events-none absolute top-1/2 left-full z-50 ml-2 hidden -translate-y-1/2 rounded-sm bg-ink px-2 py-1 text-caption whitespace-nowrap text-background shadow-pop " +
  "max-desk:group-data-[expanded=false]/side:group-hover/item:block max-desk:group-data-[expanded=false]/side:group-focus-visible/item:block";