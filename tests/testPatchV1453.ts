/** v1.4.53: antrean soal, log lomba lokal, dan isolasi tes dari data asli. */
import assert from "node:assert/strict";
import type { QuizResult, RequestTimingState } from "../src/types";
import { enqueueQuestion, MAX_QUEUED_QUESTIONS, takeNextQuestion, type QueuedQuestion } from "../src/utils/questionQueue";
import {
  appendRaceLog, buildRaceLogEntry, clearRaceLog, markRaceLogWrong, MAX_RACE_LOG_ENTRIES, readRaceLog, summarizeRaceLog,
} from "../src/utils/raceLog";

let passed = 0;
function ok(name: string, run: () => void): void {
  run();
  passed++;
  console.log(`[PASS] ${name}`);
}

const q = (question: string, extra: Partial<QueuedQuestion> = {}): QueuedQuestion => ({ question, autoSubmit: true, enqueuedAt: 0, ...extra });
const fill = (items: QueuedQuestion[], active: QueuedQuestion | null = null) =>
  items.reduce<readonly QueuedQuestion[]>((queue, item) => enqueueQuestion(queue, item, active).queue, []);

ok("10 tempelan beruntun: tidak ada yang hilang dan urutannya tetap", () => {
  let queue = fill(Array.from({ length: 10 }, (_, i) => q(`Soal ${i + 1}?`)));
  const order: string[] = [];
  for (;;) {
    const step = takeNextQuestion(queue, false);
    if (!step.next) break;
    order.push(step.next.question);
    queue = step.queue;
  }
  assert.deepEqual(order, Array.from({ length: 10 }, (_, i) => `Soal ${i + 1}?`));
});

ok("soal yang sedang diproses atau sudah antre tidak digandakan", () => {
  assert.equal(enqueueQuestion([], q(" Soal A? "), q("Soal A?")).outcome, "DUPLICATE");
  assert.equal(enqueueQuestion([q("Soal B?")], q("Soal B?"), null).outcome, "DUPLICATE");
  assert.equal(enqueueQuestion([], q("", { image: "data:2" }), q("", { image: "data:1" })).outcome, "ADDED");
  assert.equal(enqueueQuestion([], q("  "), null).outcome, "EMPTY");
});

ok("antrean penuh ditolak tanpa membuang soal lama", () => {
  const full = fill(Array.from({ length: MAX_QUEUED_QUESTIONS }, (_, i) => q(`S${i}`)));
  const result = enqueueQuestion(full, q("lebih"), null);
  assert.equal(result.outcome, "FULL");
  assert.equal(result.queue, full);
});

ok("draf menunggu kolom kosong dan tidak menahan soal kirim-otomatis", () => {
  const queue = [q("draf", { autoSubmit: false }), q("otomatis")];
  assert.equal(takeNextQuestion(queue, true).next?.question, "otomatis");
  assert.equal(takeNextQuestion([queue[0]], true).next, null);
  assert.equal(takeNextQuestion([queue[0]], false).next?.question, "draf");
});

const submission = { question: "Ibu kota Jepang?", mode: "AUTO", queueMs: 12.4 };
const timing = (t: Partial<RequestTimingState>): RequestTimingState => ({ status: "SUCCESS", totalLatencyMs: 100, engine: "GROQ", ...t });
const result = (answer: string, id = "r1") => ({ id, answer }) as QuizResult;

ok("setiap akhir permintaan dicatat dengan hasil yang benar", () => {
  assert.equal(buildRaceLogEntry(timing({ status: "RUNNING" }), submission, null), null);
  const answered = buildRaceLogEntry(timing({}), submission, result("Tokyo"))!;
  assert.deepEqual([answered.id, answered.outcome, answered.answer, answered.queueMs], ["r1", "ANSWERED", "Tokyo", 12]);
  assert.equal(buildRaceLogEntry(timing({}), submission, result("TIDAK PASTI"))!.outcome, "ABSTAIN");
  assert.equal(buildRaceLogEntry(timing({ status: "CANCELLED" }), submission, null)!.outcome, "CANCELLED");
  // Jawaban soal sebelumnya tidak boleh menempel pada soal yang gagal.
  const failed = buildRaceLogEntry(timing({ status: "TIMEOUT" }), submission, result("Tokyo"))!;
  assert.deepEqual([failed.outcome, failed.status, failed.answer], ["FAILED", "TIMEOUT", ""]);
  assert.notEqual(failed.id, "r1");
});

ok("gambar hanya ditandai, isinya tidak disimpan", () => {
  const entry = buildRaceLogEntry(timing({}), { ...submission, image: "data:image/png;base64,RAHASIA" }, result("Tokyo"))!;
  assert.equal(entry.hasImage, true);
  assert.ok(!JSON.stringify(entry).includes("RAHASIA"));
});

ok("log: ringkasan, tanda salah, batas ukuran, dan hapus", () => {
  const store = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
  });
  try {
    appendRaceLog(buildRaceLogEntry(timing({ engine: "LOCAL", totalLatencyMs: 2 }), submission, result("Tokyo", "a"))!);
    appendRaceLog(buildRaceLogEntry(timing({ totalLatencyMs: 300, fallbackFrom: "GROQ" }), submission, result("Kyoto", "b"))!);
    appendRaceLog(buildRaceLogEntry(timing({ cached: true, totalLatencyMs: 5 }), submission, result("Tokyo", "c"))!);
    appendRaceLog(buildRaceLogEntry(timing({ status: "TIMEOUT", totalLatencyMs: 15000 }), submission, null)!);
    markRaceLogWrong("b");
    const s = summarizeRaceLog(readRaceLog());
    assert.deepEqual(
      [s.total, s.answered, s.failed, s.escalated, s.markedWrong, s.fallbacks, s.p50Ms, s.p95Ms],
      [4, 3, 1, 2, 1, 1, 5, 300]
    );
    store.set("cerdas_cermat_race_log_v1", JSON.stringify(Array.from({ length: MAX_RACE_LOG_ENTRIES }, (_, i) => ({ id: `x${i}` }))));
    appendRaceLog(buildRaceLogEntry(timing({}), submission, result("Tokyo", "baru"))!);
    const entries = readRaceLog();
    assert.deepEqual([entries.length, entries[0].id, entries.at(-1)?.id], [MAX_RACE_LOG_ENTRIES, "x1", "baru"]);
    clearRaceLog();
    assert.deepEqual(readRaceLog(), []);
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

console.log(`\nALL ${passed} v1.4.53 REGRESSION TESTS PASSED`);
