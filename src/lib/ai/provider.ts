import "server-only";
import { GEMINI_API_REVISION, aiConfig, thinkingLevelFor } from "./config";
import { AI_LIMITS } from "./limits";
import { readSseEvent, splitSse } from "./sse";

export class AiError extends Error {
  /** A short code for the logs. Never the question, the answer, or the data. */
  constructor(public code: "not_configured" | "http" | "rate_limited" | "timeout" | "silent" | "stream" | "empty") {
    super(code);
  }
}

type Ask = { system: string; input: string; signal: AbortSignal };

/** How long a model may stay silent before the fallback model is asked instead. */
const FIRST_TEXT_MS = 15_000;

/**
 * Streams the answer as text pieces. The one place that talks to the AI provider, so the checks can
 * replace it (AI_FAKE=1 outside production).
 * If the main model is busy (429 or 503) or gives no text within 15 seconds, the fallback model is asked
 * once, inside the same overall time limit. Once text has started, there is no switch.
 */
export async function* askAi(ask: Ask): AsyncGenerator<string> {
  const config = aiConfig();
  if (config.mode === "off") throw new AiError("not_configured");
  if (config.mode === "fake") {
    yield* fakeAnswer(ask);
    return;
  }
  const models = config.fallback ? [config.model, config.fallback] : [config.model];
  for (let i = 0; i < models.length; i++) {
    const last = i === models.length - 1;
    const attempt = streamModel(config.apiKey, models[i], ask, last ? null : FIRST_TEXT_MS);
    let started = false;
    try {
      for await (const piece of attempt) {
        started = true;
        yield piece;
      }
      return;
    } catch (error) {
      const retry = !started && !last && error instanceof AiError && (error.code === "rate_limited" || error.code === "silent" || error.code === "http");
      if (!retry || ask.signal.aborted) throw error instanceof AiError && error.code === "silent" ? new AiError("timeout") : error;
    }
  }
}

async function* streamModel(apiKey: string, model: string, ask: Ask, firstTextMs: number | null): AsyncGenerator<string> {
  // Its own controller: the overall limit (ask.signal) and, for the main model, the silence limit.
  const controller = new AbortController();
  const stop = () => controller.abort();
  ask.signal.addEventListener("abort", stop, { once: true });
  let silent = false;
  const silence = firstTextMs ? setTimeout(() => ((silent = true), controller.abort()), firstTextMs) : null;
  const failure = (fallback: AiError["code"]) => new AiError(silent ? "silent" : ask.signal.aborted ? "timeout" : fallback);

  try {
    let response: Response;
    try {
      response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions?alt=sse", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": apiKey,
          "api-revision": GEMINI_API_REVISION,
        },
        body: JSON.stringify({
          model,
          system_instruction: ask.system,
          input: ask.input,
          stream: true,
          // The chat is history-free on the provider side: the app sends the context itself.
          store: false,
          generation_config: { max_output_tokens: AI_LIMITS.outputTokens, thinking_level: thinkingLevelFor(model) },
        }),
        signal: controller.signal,
        cache: "no-store",
      });
    } catch {
      throw failure("http");
    }
    // 429: over the free-tier limits; 503: the model is busy ("high demand"). Both: try again later.
    if (response.status === 429 || response.status === 503) throw new AiError("rate_limited");
    if (!response.ok || !response.body) throw new AiError("http");

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let any = false;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const { events, rest } = splitSse(buffer);
        buffer = rest;
        for (const event of events) {
          const result = readSseEvent(event);
          if (result.kind === "text" && result.text) {
            if (!any && silence) clearTimeout(silence);
            any = true;
            yield result.text;
          } else if (result.kind === "error") {
            throw new AiError("stream");
          } else if (result.kind === "done") {
            if (!any) throw new AiError("empty");
            return;
          }
        }
      }
    } catch (error) {
      if (error instanceof AiError) throw error;
      throw failure("stream");
    } finally {
      reader.releaseLock();
    }
    if (!any) throw new AiError("empty");
  } finally {
    if (silence) clearTimeout(silence);
    ask.signal.removeEventListener("abort", stop);
  }
}

/**
 * A stand-in answer for browser checks (AI_FAKE=1, development only). It reads a little of the app data,
 * so a check can see that the data reached the "AI", and it can fail on request.
 */
async function* fakeAnswer({ system, input, signal }: Ask): AsyncGenerator<string> {
  const question = input.split("STUDENT'S QUESTION:\n").pop() ?? "";
  const indonesian = /Reply only in Indonesian/.test(system);
  if (/fail please/i.test(question)) throw new AiError("http");
  let text: string;
  if (/weather|cuaca|capital of/i.test(question)) {
    text = indonesian ? "Maaf, aku hanya bisa membantu soal jadwal dan tugasmu di aplikasi ini. Mau tahu tenggat terdekatmu?" : "Sorry, I can only help with your own schedule and tasks in this app. Want to know your next deadline?";
  } else {
    const courses = input.match(/Total: (\d+) courses, (\d+) SKS/);
    const open = input.split("## Open deadlines")[1]?.split("## ")[0] ?? "";
    const first = open.match(/^- (\S+).*? (.+?), priority/m);
    text = `(fake answer) You have ${courses ? `${courses[1]} courses with ${courses[2]} SKS` : "no courses yet"}.${first ? ` Your next deadline is "${first[2]}" on ${first[1]}.` : " No open deadlines."}\n- Check the Deadlines page for more.`;
  }
  for (let i = 0; i < text.length; i += 12) {
    const piece = text.slice(i, i + 12);
    if (signal.aborted) throw new AiError("timeout");
    await new Promise((r) => setTimeout(r, 40));
    yield piece;
  }
}
