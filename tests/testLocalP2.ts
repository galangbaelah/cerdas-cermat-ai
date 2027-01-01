import test from "node:test";
import assert from "node:assert/strict";
import { readQuizStream } from "../src/utils/readQuizStream";
import { parseGeminiJsonResponse } from "../server/geminiResponseParser";
import { ENTITY_GRAPH, processDeepReasoningGraph } from "../server/deepReasoningGraph";
import { parseUniversalQuestionIR } from "../server/universalQuestionParser";
import { RIDDLE_AND_TRICK_BANK, solveInstantRiddleBank } from "../src/utils/knowledge/riddleAndTrickBank";

function stream(text: string) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const byte of new TextEncoder().encode(text)) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    },
  });
}

test("P2: SSE terpotong per byte, UTF-8, CRLF dan final tanpa baris kosong", async () => {
  const previews: string[] = [];
  const body = stream('event: partial\r\ndata: {"answer":"m²"}\r\n\r\nevent: final\ndata: {"answer":\ndata: "24 m²"}');
  const result = await readQuizStream(body, p => previews.push(p.answer));
  assert.deepEqual(previews, ["m²"]);
  assert.deepEqual(result, { ok: true, status: 200, json: { answer: "24 m²" } });
  assert.equal(body.locked, false);
});

test("P2: SSE gagal dan koneksi tanpa final", async () => {
  const error = await readQuizStream(stream('event: error\ndata: {"status":429}\n\n'), () => {});
  assert.equal(error?.ok, false);
  assert.equal(error?.status, 429);
  assert.equal(await readQuizStream(stream(": heartbeat\n\n"), () => {}), null);
});

test("P2: parser jawaban JSON dan teks biasa", () => {
  assert.equal(parseGeminiJsonResponse('Berikut {"answer":"B"}', "AUTO").answer, "B");
  assert.equal(parseGeminiJsonResponse("Jakarta", "AUTO").detected_type, "AUTO");
});

test("P2: data graf dan bank teka-teki tetap tersedia", () => {
  assert.ok(Object.keys(ENTITY_GRAPH).length >= 255);
  assert.ok(RIDDLE_AND_TRICK_BANK.length >= 225);
  assert.equal(solveInstantRiddleBank("Benda apa yang punya banyak gigi tapi tidak bisa menggigit?")?.id, "k_sisir");
  assert.ok(RIDDLE_AND_TRICK_BANK.some(r => r.id === "e_kotak_penalti"));
});

test("P2: indeks alias mempertahankan urutan dan hasil penalaran", () => {
  const cases = [
    ["Apa ibu kota negara tempat Menara Eiffel berada?", "Paris"],
    ["Planet mana yang lebih besar, Mars atau Jupiter?", "Jupiter"],
    ["Di benua mana negara yang memiliki Taj Mahal berada?", "Asia"],
    ["Manakah yang lebih luas, Australia atau Jepang?", "Australia"],
  ];
  for (const [q, expected] of cases) {
    assert.equal(processDeepReasoningGraph(q, parseUniversalQuestionIR(q))?.answer, expected);
  }
});
