import "server-only";

/**
 * AI chat settings from the server environment (docs/V1_2_PLAN.md section 7.6).
 * GEMINI_API_KEY is a server secret: never NEXT_PUBLIC_, never sent to the browser, never logged.
 * Without a key the chat shows "not configured" and nothing else breaks.
 */

/**
 * Models, checked in the official Gemini API docs (December 2026). Both are stable and on the free tier
 * (free input and output) and support near-off thinking ("minimal"):
 * - `gemini-3.5-flash-lite` answers in about a second, steadily, so it is the default.
 * - `gemini-3.6-flash` is a little stronger but sometimes waited 30 seconds or more in the free-tier queue,
 *   so it is the fallback when the first model is busy or silent.
 * `gemini-4-hydrogen` took 25 to 45 seconds and was often refused with "high demand" in the first real run.
 * On the free tier Google may use the content to improve its products, which the Settings switch says.
 */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_GEMINI_FALLBACK_MODEL = "gemini-3.6-flash";

/** Gemini 4 models do not support "minimal" thinking; "low" is their lowest level. */
export function thinkingLevelFor(model: string): "minimal" | "low" {
  return model.startsWith("gemini-4") || model.startsWith("gemini-3.8") ? "low" : "minimal";
}

/** The Interactions API revision the request is written for. */
export const GEMINI_API_REVISION = "2026-05-20";

export type AiConfig = { mode: "gemini"; apiKey: string; model: string; fallback: string | null } | { mode: "fake" } | { mode: "off" };

export function aiConfig(): AiConfig {
  // Browser checks without a real key: only outside production, and only when asked for.
  if (process.env.NODE_ENV !== "production" && process.env.AI_FAKE === "1") return { mode: "fake" };
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return { mode: "off" };
  const valid = (name: string) => /^[a-z0-9.\-]{3,64}$/.test(name);
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  if (!valid(model)) return { mode: "off" };
  // GEMINI_FALLBACK_MODEL=none turns the fallback off.
  const rawFallback = process.env.GEMINI_FALLBACK_MODEL?.trim() || DEFAULT_GEMINI_FALLBACK_MODEL;
  const fallback = rawFallback === "none" || rawFallback === model || !valid(rawFallback) ? null : rawFallback;
  return { mode: "gemini", apiKey, model, fallback };
}

export const isAiConfigured = () => aiConfig().mode !== "off";
