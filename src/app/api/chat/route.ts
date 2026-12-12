import { aiConfig } from "@/lib/ai/config";
import { AI_LIMITS } from "@/lib/ai/limits";
import { buildInput, buildSystemInstruction, toPlainText } from "@/lib/ai/prompt";
import { AiError, askAi } from "@/lib/ai/provider";
import { parseChatRequest } from "@/lib/ai/request";
import { buildSnapshot } from "@/lib/ai/snapshot";
import { beginChatQuestion, finishChatQuestion, getChatStatus, loadSnapshotInput } from "@/lib/data/chat";
import { getLanguage } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

/**
 * The AI chat (docs/V1_2_PLAN.md section 7).
 *   GET  -> { configured, enabled, left, limit }
 *   POST -> the answer as a plain text stream, or a JSON error { error } with a status code.
 * Only signed-in users, only from this site. Read only: the AI cannot change anything.
 * Nothing of the question, the answer, or the data is ever logged, only an error code.
 */

type ErrorCode = "unauthorized" | "forbidden" | "not_enabled" | "not_configured" | "limit" | "busy" | "question_empty" | "question_long" | "bad_request" | "failed" | "rate_limited";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const fail = (error: ErrorCode, status: number) => json({ error }, status);

async function currentUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
}

/** Requests must come from this site (the browser sends Origin on POST). */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host || new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function GET() {
  const user = await currentUser();
  if (!user) return fail("unauthorized", 401);
  const status = await getChatStatus();
  return json({ configured: aiConfig().mode !== "off", enabled: status.enabled, left: status.left, limit: AI_LIMITS.daily });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("forbidden", 403);
  const user = await currentUser();
  if (!user) return fail("unauthorized", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("bad_request", 400);
  }
  const parsed = parseChatRequest(body);
  if ("error" in parsed) return fail(parsed.error, 400);

  if (aiConfig().mode === "off") return fail("not_configured", 503);
  const status = await getChatStatus();
  if (!status.enabled) return fail("not_enabled", 403);

  const started = await beginChatQuestion();
  if (started === "limit") return fail("limit", 429);
  if (started === "busy") return fail("busy", 409);

  const { question, history, now } = parsed.value;
  let pieces: AsyncGenerator<string>;
  let first: IteratorResult<string>;
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), AI_LIMITS.timeoutMs);
  try {
    const [language, input] = await Promise.all([getLanguage(), loadSnapshotInput(user, now)]);
    pieces = askAi({ system: buildSystemInstruction(language), input: buildInput(buildSnapshot(input), history, question), signal: timeout.signal });
    // Wait for the first piece, so an early failure can still be a clean error response.
    first = await pieces.next();
  } catch (error) {
    clearTimeout(timer);
    await finishChatQuestion(false).catch(() => undefined);
    const code = error instanceof AiError ? error.code : "server";
    console.error(`[chat] failed before the answer: ${code}`);
    if (error instanceof AiError && error.code === "rate_limited") return fail("rate_limited", 503);
    if (error instanceof AiError && error.code === "not_configured") return fail("not_configured", 503);
    return fail("failed", 502);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let ok = false;
      try {
        let current = first;
        while (!current.done) {
          controller.enqueue(encoder.encode(toPlainText(current.value)));
          current = await pieces.next();
        }
        ok = true;
      } catch (error) {
        console.error(`[chat] failed during the answer: ${error instanceof AiError ? error.code : "server"}`);
      } finally {
        clearTimeout(timer);
        // Only a whole answer counts. A cut answer is an error for the client and costs nothing.
        await finishChatQuestion(ok).catch(() => undefined);
        if (ok) controller.close();
        else controller.error(new Error("failed"));
      }
    },
    cancel() {
      timeout.abort();
    },
  });

  return new Response(stream, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}
