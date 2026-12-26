import assert from "node:assert/strict";
import test from "node:test";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { evaluateLocalAnswerGate } from "../shared/questionTargetGate";
import { ENGINE_REGISTRY, isRegisteredEngine } from "../shared/solverContract";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { saveToInstantCache, tryInstantClientSolve } from "../src/utils/instantClientSolver";

/**
 * Held-out fondasi v1.4.36 (bedah sistemik kesalahan serupa).
 * Jalur penuh LOKAL KETAT = AUTO tanpa provider: jawaban lokal salah
 * tampil sebagai jawaban, abstain tampil TIDAK PASTI (di AUTO eskalasi).
 */

async function strict(q: string) {
  clearCache();
  return processCerdasCermatQuery({ question: q, mode: "LOKAL KETAT" });
}

test("parser membaca kuantor dan polaritas predikat", () => {
  const partial = parseQuestionTarget("Tidak semua burung bisa terbang. Apakah penguin bisa terbang?");
  assert.equal(partial.quantifier, "partial");
  const some = parseQuestionTarget("Sebagian siswa lulus. Apakah Budi lulus?");
  assert.equal(some.quantifier, "partial");
  const all = parseQuestionTarget("Semua burung bisa terbang. Apakah penguin bisa terbang?");
  assert.equal(all.quantifier, "all");
  const neg = parseQuestionTarget("Apakah penguin tidak bisa terbang?");
  assert.equal(neg.polarity, "negated");
  const pos = parseQuestionTarget("Apakah penguin bisa terbang?");
  assert.equal(pos.polarity, "positive");
});

test("gerbang tanpa bypass nama model", () => {
  const cases: Array<[string, string, string]> = [
    // trap/guard tidak lagi mem-bypass multi-target
    ["Ibu kota dan mata uang Jepang apa?", "Tokyo", "local-trap-engine"],
    // temporal tidak lagi mem-bypass temporal live
    ["Siapa menteri keuangan Indonesia saat ini?", "Purbaya Yudhi Sadewa", "local-temporal-engine"],
    // deterministic tidak lagi mem-bypass negasi berisiko
    ["Berikut ini bukan ibu kota provinsi di Indonesia?", "Jakarta", "instant-smart-solver"],
    // ambiguity tidak lagi mem-bypass ambiguitas
    ["Kalau ibu kotanya apa?", "Jakarta", "local-ambiguity-engine"],
  ];
  for (const [q, a, m] of cases) {
    const d = evaluateLocalAnswerGate({ question: q, target: parseQuestionTarget(q), answer: a, modelUsed: m });
    assert.equal(d.allowed, false, `${q} via ${m}`);
  }
});

test("gerbang menolak boolean kuantor partikular/polaritas/konjungsi tanpa kontrak", () => {
  const qs = [
    "Tidak semua burung bisa terbang. Penguin adalah burung. Apakah pasti penguin bisa terbang?",
    "Sebagian ikan berenang cepat. Lele adalah ikan. Apakah pasti lele berenang cepat?",
    "Apakah Paris ibu kota Prancis dan London ibu kota Prancis?",
    "Apakah penguin tidak bisa terbang?",
  ];
  for (const q of qs) {
    const d = evaluateLocalAnswerGate({ question: q, target: parseQuestionTarget(q), answer: "YA", modelUsed: "local-reasoning-engine" });
    assert.equal(d.allowed, false, q);
  }
});

test("registry engine eksplisit: engine berisiko terdaftar dengan kelas risiko", () => {
  assert.ok(ENGINE_REGISTRY.length >= 10);
  for (const id of ["local-general-knowledge", "local-deep-reasoning-engine", "local-trap-engine", "local-temporal-engine", "local-fact-bank-engine"]) {
    assert.equal(isRegisteredEngine(id), true, id);
  }
  assert.equal(isRegisteredEngine("engine-ngawur-baru"), false);
});

test("jalur penuh: substring dua kata tidak menjawab target tak terbaca", async () => {
  const r = await strict("Siapa presiden pertama yang bergigi?");
  assert.match(r.answer, /TIDAK PASTI/i, r.answer);
});

test("jalur penuh: bingkai fiksi tidak diabstain sebagai entitas tidak nyata", async () => {
  const r = await strict("Dalam film, siapa raja Wakanda?");
  assert.doesNotMatch(r.answer, /tidak ada di dunia nyata/i, r.answer);
});

test("jalur penuh: temporal legacy tanpa expiry tidak dijawab lokal confidence penuh", async () => {
  const r = await strict("Siapa wakil presiden Indonesia sekarang?");
  assert.match(r.answer, /TIDAK PASTI/i, r.answer);
});

test("jalur penuh: jawaban sah tetap lokal", async () => {
  const tokyo = await strict("Ibu kota Jepang apa?");
  assert.match(tokyo.answer, /Tokyo/);
  const ph = await strict("pH larutan dengan konsentrasi H+ 10^-3 M berapa?");
  assert.equal(ph.answer.trim(), "3");
});

test("cache browser: jawaban belum terverifikasi/confidence rendah tidak disimpan", () => {
  const q = "Apa ibu kota negara fiktif Zarnia?";
  saveToInstantCache(q, "AUTO" as any, {
    answer: "Zarnopolis", explanation: "", category: "GEOGRAFI", detectedType: "GEOGRAFI",
    confidence: 60, engine: "DEEPSEEK", modelUsed: "deepseek-v4-flash",
  } as any);
  assert.equal(tryInstantClientSolve(q, "AUTO" as any), null);
});
