"use client";

import { useState } from "react";
import Image from "next/image";
import { Droplet, Heart, UserRound } from "lucide-react";
import { EMOTIONS, characterImage, type Emotion } from "@/lib/character/emotions";

export type FxKind = "sparkle" | "heart" | "think" | "note";

/** Emotions that change often and look almost the same: their pictures swap at once instead of fading. */
const QUICK = new Set<Emotion>(["idle", "blink", "talking"]);

/** Positions of the small effects, in percent of the picture (the head is in the upper half). */
const SPARKLES = [
  { left: "10%", top: "16%", delay: "0s" },
  { left: "84%", top: "12%", delay: "0.12s" },
  { left: "92%", top: "34%", delay: "0.25s" },
  { left: "4%", top: "38%", delay: "0.1s" },
  { left: "50%", top: "3%", delay: "0.3s" },
];
const HEARTS = [
  { left: "24%", top: "40%", delay: "0s" },
  { left: "68%", top: "38%", delay: "0.25s" },
  { left: "46%", top: "34%", delay: "0.5s" },
  { left: "80%", top: "44%", delay: "0.75s" },
];

/** The anger mark: four short curved strokes in a cross (the cartoon "vein"). Takes its color from the text color. */
function AngerMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
      <path d="M4 12c5 0 8-3 8-8" />
      <path d="M28 12c-5 0-8-3-8-8" />
      <path d="M4 20c5 0 8 3 8 8" />
      <path d="M28 20c-5 0-8 3-8 8" />
    </svg>
  );
}

type StageProps = {
  /** The picture to show. */
  shown: Emotion;
  /** The emotion that drives the body motion (null = only breathing). */
  motion: Emotion | null;
  /** The mouth is moving: the head nods a little. */
  speaking: boolean;
  /** A one-time effect that starts again whenever `fxKey` changes. */
  fx: FxKind | null;
  fxKey: number;
  /** An effect that goes on while the mood lasts. */
  mood: "worried" | "angry" | "sleepy" | null;
  label: string;
  onClick: () => void;
};

/**
 * The character: ten stacked square pictures (one per emotion, 1:1), a button over them, and small effects.
 * All ten pictures are in the page, so changing emotion needs no download and does not flicker.
 * Only `transform` and `opacity` change, so nothing is laid out again.
 * The pictures are decorative; the speech bubble and the card text carry the words.
 */
export function CharacterStage({ shown, motion, speaking, fx, fxKey, mood, label, onClick }: StageProps) {
  const [failed, setFailed] = useState(false);
  // Remember the previous picture, to decide between a fade and a quick swap.
  const [track, setTrack] = useState({ shown, previous: shown });
  if (track.shown !== shown) setTrack({ shown, previous: track.shown });
  const quick = QUICK.has(shown) && QUICK.has(track.previous);

  const motionClass = speaking ? "ch-m-talking-speaking" : motion && motion !== "idle" && motion !== "blink" && motion !== "talking" ? `ch-m-${motion}` : "";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="absolute right-0 bottom-0 z-10 block w-(--cw) cursor-pointer rounded-lg"
    >
      <div className={`ch-motion ${motionClass}`}>
        <div className="ch-breathe">
          <div className="relative aspect-square w-full">
            {failed ? (
              <UserRound aria-hidden="true" className="size-full text-line-strong" strokeWidth={1} />
            ) : (
              EMOTIONS.map((emotion) => {
                const active = emotion === shown;
                return (
                  <Image
                    key={emotion}
                    src={characterImage(emotion)}
                    alt=""
                    aria-hidden="true"
                    fill
                    loading="eager"
                    sizes="(min-width: 1024px) 200px, 168px"
                    draggable={false}
                    onError={emotion === "idle" ? () => setFailed(true) : undefined}
                    className="pointer-events-none object-contain select-none"
                    style={{
                      opacity: active ? 1 : 0,
                      zIndex: active ? 1 : 0,
                      // The picture coming in fades in over the old one; the old one leaves after that.
                      transition: quick ? "none" : active ? "opacity 160ms ease-out" : "opacity 0s linear 160ms",
                    }}
                  />
                );
              })
            )}

            {/* Effects: tiny elements, removed or invisible when done. At most 5 are on at once. */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
              {fx === "sparkle" &&
                SPARKLES.map((p, i) => (
                  <span key={`${fxKey}-s${i}`} className="ch-fx ch-fx-twinkle text-lg text-accent-secondary" style={{ left: p.left, top: p.top, animationDelay: p.delay }}>
                    ✦
                  </span>
                ))}
              {fx === "heart" &&
                HEARTS.map((p, i) => (
                  <span key={`${fxKey}-h${i}`} className="ch-fx ch-fx-rise text-danger" style={{ left: p.left, top: p.top, animationDelay: p.delay }}>
                    <Heart className="size-4" fill="currentColor" strokeWidth={0} />
                  </span>
                ))}
              {fx === "think" && (
                <>
                  <span key={`${fxKey}-q1`} className="ch-fx ch-fx-rise font-mono text-xl font-bold text-info" style={{ left: "82%", top: "16%" }}>
                    ?
                  </span>
                  <span key={`${fxKey}-q2`} className="ch-fx ch-fx-rise font-mono text-base font-bold text-info" style={{ left: "92%", top: "28%", animationDelay: "0.3s" }}>
                    ?
                  </span>
                </>
              )}
              {fx === "note" && (
                <>
                  <span key={`${fxKey}-n1`} className="ch-fx ch-fx-rise text-xl text-accent" style={{ left: "86%", top: "22%" }}>
                    ♪
                  </span>
                  <span key={`${fxKey}-n2`} className="ch-fx ch-fx-rise text-base text-accent" style={{ left: "4%", top: "30%", animationDelay: "0.25s" }}>
                    ♫
                  </span>
                </>
              )}
              {mood === "worried" && (
                <span className="ch-fx ch-fx-drop text-info" style={{ left: "76%", top: "17%" }}>
                  <Droplet className="size-4" fill="currentColor" strokeWidth={0} />
                </span>
              )}
              {mood === "angry" && (
                <>
                  <span className="ch-fx ch-fx-pop z-[2] text-on-primary" style={{ left: "74%", top: "3%" }}>
                    <AngerMark className="size-9" />
                  </span>
                  <span className="ch-fx ch-fx-drop z-[2] text-on-primary" style={{ left: "82%", top: "26%", animationDelay: "0.5s" }}>
                    <Droplet className="size-3.5" fill="currentColor" strokeWidth={0} />
                  </span>
                </>
              )}
              {mood === "sleepy" &&
                ["0s", "0.9s", "1.8s"].map((delay, i) => (
                  <span key={i} className="ch-fx ch-fx-z font-mono font-bold text-ink-secondary" style={{ left: `${72 + i * 6}%`, top: "10%", animationDelay: delay, fontSize: `${0.8 + i * 0.25}rem` }}>
                    Z
                  </span>
                ))}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}