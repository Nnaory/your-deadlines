/** The ten emotions of the character. One image per emotion: `public/characters/<id>/<emotion>.webp`. */
export const EMOTIONS = ["idle", "blink", "talking", "happy", "thinking", "worried", "angry", "sleepy", "waving", "blushing"] as const;
export type Emotion = (typeof EMOTIONS)[number];

export const DEFAULT_CHARACTER = "default";

export function characterImage(emotion: Emotion, character: string = DEFAULT_CHARACTER): string {
  return `/characters/${character}/${emotion}.webp`;
}