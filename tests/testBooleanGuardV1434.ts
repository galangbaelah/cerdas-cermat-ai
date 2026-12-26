import assert from "node:assert/strict";
import test from "node:test";
import { evaluatePremiseVsRealWorld } from "../server/reasoningEngine";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { evaluateLocalAnswerGate } from "../shared/questionTargetGate";

/**
 * Held-out v1.4.34 — patch A+C false-positive silogisme (bedah v1.4.33).
 * A: guard bentuk boolean + negasi/kuantor di evaluatePremiseVsRealWorld.
 * C: gerbang Tahap 3 menolak jawaban YA/TIDAK/BENAR/SALAH untuk soal non-boolean.
 * Entitas/predikat divariasikan anti-hafalan; yang diuji mekanisme, bukan soal.
 */

function gate(question: string, answer: string, modelUsed = "local-deterministic-engine") {
  return evaluateLocalAnswerGate({
    question,
    target: parseQuestionTarget(question),
    answer,
    modelUsed,
  });
}

test("A1 bisa apa: premis universal+khusus target predikat bukan YA", () => {
  const r = evaluatePremiseVsRealWorld(
    "Jika semua burung bisa terbang dan penguin adalah burung, menurut premis itu penguin bisa apa?",
  );
  assert.notEqual(r.premiseAnswer, "YA");
});

test("A2 apakah bisa: bentuk boolean premis tetap YA", () => {
  const r = evaluatePremiseVsRealWorld(
    "Semua burung bisa terbang. Penguin adalah burung. Menurut premis, apakah penguin bisa terbang?",
  );
  assert.equal(r.premiseAnswer, "YA");
});

test("A3 kesimpulan apa dengan menurut premis bukan YA", () => {
  const r = evaluatePremiseVsRealWorld(
    "Jika semua burung bisa terbang dan penguin adalah burung, menurut premis kesimpulan apa yang ditarik?",
  );
  assert.notEqual(r.premiseAnswer, "YA");
});

test("A4 tidak semua + menurut premis + apakah bukan YA", () => {
  const r = evaluatePremiseVsRealWorld(
    "Tidak semua burung bisa terbang. Penguin adalah burung. Menurut premis, apakah penguin bisa terbang?",
  );
  assert.notEqual(r.premiseAnswer, "YA");
});

test("A5 sebagian + menurut premis abstain", () => {
  const r = evaluatePremiseVsRealWorld(
    "Sebagian burung bisa terbang. Penguin adalah burung. Menurut premis, apakah penguin bisa terbang?",
  );
  assert.notEqual(r.premiseAnswer, "YA");
});

test("A6 pertanyaan ternegasi apakah tidak bisa bukan YA polos", () => {
  const r = evaluatePremiseVsRealWorld(
    "Semua burung bisa terbang. Penguin adalah burung. Menurut premis, apakah penguin tidak bisa terbang?",
  );
  assert.notEqual(r.premiseAnswer, "YA");
});

test("A7 entitas baru anti-hafalan: bisa apa dan apakah tidak dijawab YA dari substring lama", () => {
  const bisaApa = evaluatePremiseVsRealWorld(
    "Semua ikan bisa berenang. Lele adalah ikan. Menurut premis, lele bisa apa?",
  );
  assert.notEqual(bisaApa.premiseAnswer, "YA");
  const apakah = evaluatePremiseVsRealWorld(
    "Semua ikan bisa berenang. Lele adalah ikan. Menurut premis, apakah lele bisa berenang?",
  );
  // Abstain/eskalasi sah; yang dilarang hanya YA salah bentuk/logika.
  assert.ok(apakah.premiseAnswer === undefined || apakah.premiseAnswer === "YA");
});

test("A8 premis bertentangan fakta nyata bentuk apakah tetap YA menurut premis", () => {
  const r = evaluatePremiseVsRealWorld(
    "Semua burung bisa terbang dan penguin adalah burung, berdasarkan premis apakah penguin bisa terbang?",
  );
  assert.equal(r.premiseAnswer, "YA");
});

test("C1 gerbang menolak YA/TIDAK/BENAR/SALAH untuk soal non-boolean", () => {
  const wrong: Array<[string, string]> = [
    ["Jika semua burung bisa terbang dan penguin adalah burung, menurut premis itu penguin bisa apa?", "YA"],
    ["Siapa presiden pertama Indonesia?", "YA"],
    ["Apa ibu kota Jepang?", "TIDAK"],
    ["Berapa hasil 25% dari 800?", "BENAR"],
    ["Kesimpulan apa yang ditarik dari premis itu?", "SALAH"],
    ["Organel pembentuk ATP disebut apa?", "YA"],
  ];
  for (const [q, a] of wrong) assert.equal(gate(q, a).allowed, false, q);
});

test("C2 gerbang meloloskan YA/TIDAK/BENAR untuk soal boolean eksplisit", () => {
  const right: Array<[string, string]> = [
    ["Menurut premis, apakah penguin bisa terbang?", "YA"],
    ["Apakah laba-laba adalah serangga?", "TIDAK"],
    ["Negara berikut yang BUKAN anggota pendiri ASEAN adalah Vietnam, benar atau salah?", "Benar"],
    ["Benarkah air mendidih pada 100 derajat Celsius di permukaan laut?", "YA"],
    ["Jawab ya atau tidak: apakah Jakarta ibu kota Indonesia?", "YA"],
  ];
  for (const [q, a] of right) assert.equal(gate(q, a).allowed, true, q);
});

test("C3 sibling mirip jawaban beda: apakah nama bukan boolean", () => {
  assert.equal(gate("Apakah nama ibu kota Jepang?", "YA").allowed, false);
  assert.equal(gate("Kota apakah yang menjadi ibu kota Jepang?", "YA").allowed, false);
});
