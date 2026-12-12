/**
 * Checks the body of a chat request (POST /api/chat). Pure, so it can be checked by a script.
 * The client sends its own local date, time, and time zone, so "today" and "now" are right.
 */
import { isValidDate } from "@/lib/schedule/dates";
import { AI_LIMITS } from "./limits";

export type ChatTurn = { role: "user" | "model"; text: string };
export type ChatNow = { date: string; time: string; timeZone: string };
export type ChatRequest = { question: string; history: ChatTurn[]; now: ChatNow };

export type RequestError = "question_empty" | "question_long" | "bad_request";

function validZone(zone: unknown): zone is string {
  if (typeof zone !== "string" || zone.length === 0 || zone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export function parseChatRequest(body: unknown): { value: ChatRequest } | { error: RequestError } {
  if (!body || typeof body !== "object") return { error: "bad_request" };
  const b = body as Record<string, unknown>;
  const question = typeof b.question === "string" ? b.question.trim() : null;
  if (question === null) return { error: "bad_request" };
  if (!question) return { error: "question_empty" };
  if (question.length > AI_LIMITS.question) return { error: "question_long" };

  const now = b.now as Record<string, unknown> | undefined;
  if (!now || !isValidDate(now.date) || typeof now.time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(now.time) || !validZone(now.timeZone)) {
    return { error: "bad_request" };
  }

  const rawHistory = Array.isArray(b.history) ? b.history : [];
  const history: ChatTurn[] = rawHistory
    .filter((t): t is { role: string; text: string } => !!t && typeof t === "object" && typeof (t as ChatTurn).text === "string")
    .filter((t) => t.role === "user" || t.role === "model")
    .map((t) => ({ role: t.role as ChatTurn["role"], text: t.text.trim().slice(0, AI_LIMITS.historyText) }))
    .filter((t) => t.text.length > 0)
    .slice(-AI_LIMITS.historyTurns);

  return { value: { question, history, now: { date: now.date as string, time: now.time as string, timeZone: now.timeZone as string } } };
}
