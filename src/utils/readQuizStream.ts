import { recordHandledCatch } from "../../shared/catchTelemetry";

interface Preview {
  answer: string;
  engine?: string;
  providerDisplay?: string;
  complete: boolean;
}

interface StreamResult {
  ok: boolean;
  status: number;
  json: Record<string, unknown>;
}

// Both speculative requests and explicit submissions use the same SSE protocol.
export async function readQuizStream(
  body: ReadableStream<Uint8Array>,
  onPartial: (preview: Preview) => void,
): Promise<StreamResult | null> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  let result: StreamResult | null = null;

  function consume(block: string) {
    let event = "message";
    const data: string[] = [];
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
    }
    if (!data.length) return;
    try {
      const json = JSON.parse(data.join("\n"));
      if (!json || typeof json !== "object") return;
      if (event === "partial" && json.answer && !result) {
        onPartial({
          answer: String(json.answer),
          engine: json.engine,
          providerDisplay: json.providerDisplay,
          complete: Boolean(json.complete),
        });
      } else if (event === "final") {
        result = { ok: true, status: 200, json };
      } else if (event === "error") {
        result = { ok: false, status: typeof json.status === "number" ? json.status : 500, json };
      }
    } catch (err) {
      recordHandledCatch("src.readQuizStream", err);
    }
  }

  try {
    while (true) {
      const { value, done } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      const blocks = pending.split(/\r?\n\r?\n/);
      pending = blocks.pop() ?? "";
      for (const block of blocks) consume(block);
      if (done) break;
    }
    if (pending.trim()) consume(pending);
    return result;
  } finally {
    reader.releaseLock();
  }
}
