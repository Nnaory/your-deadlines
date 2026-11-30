"use client";

import { useOptionalT } from "@/lib/i18n/client";

const SIZES = { sm: 28, md: 72, lg: 112 } as const;

/**
 * Own loading animation: a planet with a dashed ring orbiting it at a slant,
 * so it looks three-dimensional. The back half of the ring passes behind the
 * planet and the front half passes in front of it. The dashes travel fast and
 * slow, again and again (see globals.css). Colors come from the theme tokens.
 * With reduced motion the planet and ring stand still.
 */
export function Loader({ size = "md", label = true }: { size?: keyof typeof SIZES; label?: boolean }) {
  const { t } = useOptionalT();
  const px = SIZES[size];

  return (
    <span role="status" className="inline-flex flex-col items-center gap-2">
      <svg
        width={px}
        height={px}
        viewBox="0 0 96 96"
        aria-hidden="true"
        className="overflow-visible"
      >
        <g transform="translate(48 48) rotate(-24)">
          {/* back half of the ring, behind the planet */}
          <path
            d="M40 0 A40 14 0 0 0 -40 0"
            fill="none"
            stroke="var(--accent)"
            strokeOpacity="0.55"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="7 10"
            className="loader-ring"
          />
          <g transform="rotate(24)">
            <g className="loader-planet">
              <circle r="17" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2.5" />
              {/* a soft band that makes the ball look round */}
              <path d="M-14 -4 Q0 4 14 -4" fill="none" stroke="var(--accent)" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
              <path d="M-11 6 Q0 12 11 6" fill="none" stroke="var(--accent)" strokeOpacity="0.25" strokeWidth="2" strokeLinecap="round" />
            </g>
          </g>
          {/* front half of the ring, in front of the planet */}
          <path
            d="M-40 0 A40 14 0 0 0 40 0"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="7 10"
            className="loader-ring"
          />
        </g>
      </svg>
      {label ? <span className="sr-only">{t("common.loading")}</span> : null}
    </span>
  );
}

/** A box the size of the content that is loading, with the loader in the middle. */
export function LoaderBlock({ className = "h-64" }: { className?: string }) {
  return (
    <div className={`loader-delayed flex items-center justify-center rounded-xl border border-line bg-surface ${className}`}>
      <Loader size="md" />
    </div>
  );
}