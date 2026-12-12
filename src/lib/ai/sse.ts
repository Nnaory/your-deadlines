/**
 * Reads the server-sent events of the Gemini Interactions API (stream: true). Pure, script-checked.
 * Only the text of "step.delta" events with a "text" delta is kept; thoughts and signatures are skipped.
 * https://ai.google.dev/gemini-api/docs/streaming (event format as documented in 2026).
 */

export type SseEvent = { event: string | null; data: string };

/** Splits a buffer into complete events. Returns the events and the unfinished rest. */
export function splitSse(buffer: string): { events: SseEvent[]; rest: string } {
  const normalized = buffer.replace(/\r\n/g, "\n");
  const blocks = normalized.split("\n\n");
  const rest = blocks.pop() ?? "";
  const events: SseEvent[] = [];
  for (const block of blocks) {
    let event: string | null = null;
    const data: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
    }
    if (data.length || event) events.push({ event, data: data.join("\n") });
  }
  return { events, rest };
}

export type SseResult = { kind: "text"; text: string } | { kind: "done" } | { kind: "error"; message: string } | { kind: "other" };

export function readSseEvent(e: SseEvent): SseResult {
  if (e.data === "[DONE]" || e.event === "done") return { kind: "done" };
  let json: { event_type?: string; delta?: { type?: string; text?: string }; error?: { message?: string }; interaction?: { status?: string } };
  try {
    json = JSON.parse(e.data);
  } catch {
    return { kind: "other" };
  }
  const type = json.event_type ?? e.event;
  if (type === "error" || json.error) return { kind: "error", message: json.error?.message ?? "error" };
  if (type === "step.delta" && json.delta?.type === "text" && typeof json.delta.text === "string") return { kind: "text", text: json.delta.text };
  if (type === "interaction.completed") return { kind: "done" };
  if (type === "interaction.status_update" && (json.interaction?.status === "failed" || (json as { status?: string }).status === "failed")) {
    return { kind: "error", message: "failed" };
  }
  return { kind: "other" };
}
