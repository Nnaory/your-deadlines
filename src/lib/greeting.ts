import "server-only";
import { GREETING_COUNT } from "@/lib/expressions";

/** A new greeting sentence for each time the footer card is rendered. Chosen on the server so the browser agrees. */
export function pickGreeting(): { phraseIndex: number } {
  return { phraseIndex: 1 + Math.floor(Math.random() * GREETING_COUNT) };
}