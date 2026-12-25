"use client";

import { useState } from "react";
import Image from "next/image";
import { UserRound } from "lucide-react";
import { characterImage, type Emotion } from "@/lib/character/emotions";

/**
 * The anime character, half body. The image is decorative (the words next to it say the same thing).
 * The picture is resized by Next.js, so the browser downloads a small file instead of the 1 MB original.
 * If the file is missing, a plain silhouette is shown and nothing else breaks.
 */
export function Character({ emotion, className = "" }: { emotion: Emotion; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div aria-hidden="true" className={`flex aspect-square items-end justify-center text-line-strong ${className}`}>
        <UserRound className="size-full" strokeWidth={1} />
      </div>
    );
  }

  return (
    <Image
      src={characterImage(emotion)}
      alt=""
      aria-hidden="true"
      width={1000}
      height={1000}
      loading="eager"
      sizes="(min-width: 1024px) 200px, 168px"
      draggable={false}
      onError={() => setFailed(true)}
      className={`h-auto select-none ${className}`}
    />
  );
}