import assert from "node:assert/strict";
import test from "node:test";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { evaluateLocalAnswerGate } from "../shared/questionTargetGate";
import { lookupFactBankAnswerForGate } from "../shared/factBank/factBank";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";
import {
  getTargetGateMetrics,
  recordFallbackReason,
  recordTargetGateDecision,
  resetTargetGateMetricsForTest,
} from "../server/questionTargetGateMetrics";

function gate(
  question: string,
  answer: string,
  modelUsed = "local-knowledge-engine",
  options: { includeExpected?: boolean } = {},
) {
  const target = parseQuestionTarget(question);
  return evaluateLocalAnswerGate({
    question,
    target,
    answer,
    modelUsed,
    expectedAnswer: options.includeExpected === false ? undefined : lookupFactBankAnswerForGate(question, target),
  });
}

test("gerbang menolak false-positive lama dan sibling relasi", () => {
  const wrong: Array<[string, string]> = [
    ["Patung Liberty yang berdiri di Amerika Serikat merupakan hadiah dari negara mana?", "Amerika Serikat"],
    ["Apa ibu kota Kerajaan Majapahit?", "Jakarta"],
    ["Mata uang Kerajaan Majapahit apa?", "Rupiah"],
    ["Bahasa resmi Kerajaan Majapahit apa?", "Bahasa Indonesia"],
    ["Larutan HCl 0,01 M, pH larutan itu berapa?", "1/100"],
    ["Organel pembentuk ATP disebut apa?", "Ribosom"],
    ["Taj Mahal dibangun pada masa dinasti apa?", "India"],
  ];
  for (const [q, a] of wrong) assert.equal(gate(q, a).allowed, false, q);
});

test("gerbang menerima jawaban lokal benar fact bank dan deterministik", () => {
  const right: Array<[string, string, string?]> = [
    ["Apa ibu kota Kerajaan Majapahit?", "Trowulan", "fact-bank"],
    ["Patung Liberty merupakan hadiah dari negara mana?", "Prancis", "fact-bank"],
    ["Berapa hasil 25% dari 800?", "200", "instant-advanced-math"],
    ["Turunan 3x²+2x pada x=2 berapa?", "14", "local-derivative-solver"],
    ["Apa ibu kota Jepang?", "Tokyo"],
    ["Siapa presiden pertama Republik Indonesia?", "Soekarno", "fact-bank"],
  ];
  for (const [q, a, m] of right) assert.equal(gate(q, a, m).allowed, true, q);
  // v1.4.38 / v1.4.46: FIRST_OFFICE_HOLDER berisiko; tanpa expectedAnswer/kontrak
  // tetap dieskalasi (sibling entitas baru dan jabatan berbeda tidak boleh bocor).
  assert.equal(gate("Siapa presiden pertama Indonesia?", "Soekarno", "local-knowledge-engine", { includeExpected: false }).allowed, false);
  assert.equal(gate("Siapa presiden pertama negara Zarnia?", "Soekarno").allowed, false);
  assert.equal(gate("Siapa wakil presiden pertama Indonesia?", "Mohammad Hatta").allowed, false);
});

test("ambigu, negasi, temporal live, follow-up tanpa jangkar dieskalasi", () => {
  assert.equal(gate("Ibu kota dan mata uang Jepang apa?", "Tokyo").allowed, false);
  assert.equal(gate("Berikut ini bukan ibu kota provinsi di Indonesia?", "Jakarta").allowed, false);
  assert.equal(gate("Siapa menteri keuangan Indonesia saat ini?", "Purbaya Yudhi Sadewa").allowed, false);
  assert.equal(gate("Kalau ibu kotanya apa?", "Jakarta").allowed, false);
  assert.equal(gate("Harga emas hari ini berapa?", "Rp1.000.000").allowed, false);
});

test("client instant abstain kelas berisiko tak terverifikasi", () => {
  const hit = tryInstantClientSolve(
    "Patung Liberty yang berdiri di Amerika Serikat merupakan hadiah dari negara mana?",
    "AUTO" as never,
  );
  assert.ok(!hit || hit.answer.toLowerCase().includes("prancis"), JSON.stringify(hit));
});

test("metrik agregat hanya metadata dan alasan fallback terhitung", () => {
  resetTargetGateMetricsForTest();
  recordTargetGateDecision({ allowed: false, reason: "expected_answer_mismatch", relation: "CAPITAL", latencyMs: 0.02 });
  recordTargetGateDecision({ allowed: true, reason: "allowed", relation: "CAPITAL", latencyMs: 0.04 });
  recordFallbackReason({ from: "DEEPSEEK", to: "GROQ", reason: "timeout", billedTokens: 123 });
  const m = getTargetGateMetrics();
  assert.equal(m.gate.total, 2);
  assert.equal(m.gate.rejected, 1);
  assert.equal(m.fallback.total, 1);
  assert.equal(m.fallback.byReason.timeout, 1);
  assert.equal(m.ledger.billedTokens, 123);
  assert.equal(JSON.stringify(m).includes("Majapahit"), false);
});

test("latensi gerbang p95 di bawah 1 ms pada corpus lokal", () => {
  const qs = [
    "Apa ibu kota Kerajaan Majapahit?",
    "Berapa hasil 25% dari 800?",
    "Patung Liberty merupakan hadiah dari negara mana?",
    "Turunan 3x²+2x pada x=2 berapa?",
  ];
  const times: number[] = [];
  for (let i = 0; i < 250; i++) {
    for (const q of qs) {
      const t0 = performance.now();
      gate(q, "Trowulan", "fact-bank");
      times.push(performance.now() - t0);
    }
  }
  times.sort((a, b) => a - b);
  const p95 = times[Math.floor(times.length * 0.95)];
  console.log(`gate p95=${p95.toFixed(3)}ms n=${times.length}`);
  assert.ok(p95 < 1, `p95 ${p95}ms`);
});
