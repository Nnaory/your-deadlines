"use client";

import { useRef, useState } from "react";
import { Maximize2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import type { Note } from "@/lib/data/notes";
import { useT } from "@/lib/i18n/client";
import { BOARD, NOTE, paperIndex } from "@/lib/notes/board";
import { WallBoard } from "./wall-board";

/**
 * The small wall card on the profile page. It shows a tiny picture of the board and opens the full board.
 * The board grows out of this card (the card's position is passed on when it opens).
 */
export function WallCard({ notes }: { notes: Note[] }) {
  const { t } = useT();
  const cardRef = useRef<HTMLElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState<DOMRect | null>(null);

  const onBoard = notes.filter((n) => n.on_board && n.board_x !== null && n.board_y !== null);
  const stored = notes.length - onBoard.length;

  return (
    <section ref={cardRef} aria-labelledby="wall-heading" className="rounded-md border border-line bg-surface p-5 sm:p-6">
      <h2 id="wall-heading" className="mb-1 font-display text-h3">
        {t("wall.title")}
      </h2>
      <p className="mb-4 text-body text-ink-secondary">{t("wall.cardBody")}</p>

      {/* A tiny picture of the board. Decorative: the counts below say the same in words. */}
      <div aria-hidden="true" className="wall-grid relative mb-3 aspect-[3/2] overflow-hidden rounded-sm border border-line">
        {onBoard.slice(0, 40).map((n) => (
          <span
            key={n.id}
            className={`paper-${paperIndex(n.id)} absolute rounded-[1px] shadow-[0_1px_2px_rgb(0_0_0/0.25)]`}
            style={{
              left: `${((n.board_x as number) / BOARD.width) * 100}%`,
              top: `${((n.board_y as number) / BOARD.height) * 100}%`,
              width: `${(NOTE.width / BOARD.width) * 100}%`,
              height: `${(NOTE.height / BOARD.height) * 100}%`,
              zIndex: n.board_z,
            }}
          />
        ))}
      </div>
      <p className="mb-4 text-body font-medium">{t("wall.counts", { board: onBoard.length, stored })}</p>

      <button
        ref={openRef}
        type="button"
        onClick={() => {
          // Read the card's position in the click, not while rendering.
          setFrom(cardRef.current?.getBoundingClientRect() ?? null);
          setOpen(true);
        }}
        className={buttonClasses("primary")}
      >
        <Maximize2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {t("wall.open")}
      </button>

      {open && (
        <WallBoard
          notes={notes}
          from={from}
          onClose={() => {
            setOpen(false);
            openRef.current?.focus();
          }}
        />
      )}
    </section>
  );
}
