/** Limits of the AI chat (docs/V1_2_PLAN.md section 7.3). One place, so the owner can change them. */
export const AI_LIMITS = {
  /** Questions per user per day. The database has the same number (private.chat_daily_limit). */
  daily: 10,
  /** Characters in one question. */
  question: 500,
  /** Earlier messages sent along for context (user and character together). */
  historyTurns: 6,
  /** Characters of one earlier message that are sent along. */
  historyText: 1500,
  /** Characters of the app data sent with a question. */
  snapshot: 12_000,
  /** Answer length, in tokens (thinking included). */
  outputTokens: 2048,
  /** Time for the whole answer. */
  timeoutMs: 45_000,
} as const;
