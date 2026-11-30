import "server-only";
import { CALM_FACES, GREETING_COUNT } from "@/lib/expressions";

/** A new greeting sentence and first face for each page open. Chosen on the server so the browser agrees. */
export function pickGreeting(): { phraseIndex: number; faceIndex: number } {
  return {
    phraseIndex: 1 + Math.floor(Math.random() * GREETING_COUNT),
    faceIndex: Math.floor(Math.random() * CALM_FACES.length),
  };
}