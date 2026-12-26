/**
 * v1.4.43 — hedged fallback + validator jawaban eksternal.
 * Jalur penuh race dengan provider mock bertiming (bukan live/BangunWeb):
 * baseline berurutan (timeout penuh -> fallback) vs hedged.
 */
import assert from "node:assert/strict";
import test from "node:test";
import {
  raceHedged,
  validateExternalAnswer,
  requiredAnswerSlots,
  hedgeDelayMs,
  getHedgeMetrics,
  resetHedgeMetrics,
} from "../server/hedgedExternal";
import { recordProviderOutcome, isProviderHealthy, resetProviderHealth } from "../server/providerHealth";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

test("validator: soal dua slot dijawab satu slot ditolak, lengkap lolos", () => {
  assert.equal(requiredAnswerSlots("Sebutkan dua hewan yang bukan mamalia"), 2);
  assert.equal(requiredAnswerSlots("Bahasa resmi Jepang dan Korea Selatan apa?"), 2);
  assert.equal(requiredAnswerSlots("Negara X berada di benua apa saja?"), 2);
  assert.equal(requiredAnswerSlots("Ibu kota Prancis apa?"), 1);
  assert.equal(validateExternalAnswer("Bahasa resmi Jepang dan Korea Selatan apa?", "Bahasa Korea").valid, false);
  assert.equal(validateExternalAnswer("Bahasa resmi Jepang dan Korea Selatan apa?", "Bahasa Jepang dan Bahasa Korea").valid, true);
  assert.equal(validateExternalAnswer("Ibu kota Prancis apa?", "Paris").valid, true);
});

test("validator temporal: jawaban basi vs fact bank ditolak", () => {
  const q = "Mata uang negara Y saat ini apa?";
  assert.equal(validateExternalAnswer(q, "Dolar Lama", { expectedTemporalAnswer: "ZiG" }).valid, false);
  assert.equal(validateExternalAnswer(q, "ZiG", { expectedTemporalAnswer: "ZiG" }).valid, true);
  // tanpa expected (fact bank abstain) tidak mengarang penolakan
  assert.equal(validateExternalAnswer(q, "Dolar Lama").valid, true);
});

test("hedge: primary cepat -> hedge tidak pernah mulai", async () => {
  resetHedgeMetrics();
  let hedgeStarted = false;
  const r = await raceHedged({
    hedgeAfterMs: 50,
    primary: async () => { await sleep(10); return "DS"; },
    hedge: async () => { hedgeStarted = true; return "GROQ"; },
  });
  assert.equal(r.winner, "primary");
  assert.equal(r.hedged, false);
  assert.equal(hedgeStarted, false);
});

test("hedge: primary lambat -> hedge menang, primary dibatalkan", async () => {
  resetHedgeMetrics();
  let primaryAborted = false;
  const t0 = Date.now();
  const r = await raceHedged({
    hedgeAfterMs: 30,
    primary: async (signal) => {
      signal.addEventListener("abort", () => { primaryAborted = true; });
      await sleep(300);
      return "DS-LAMBAT";
    },
    hedge: async () => { await sleep(20); return "GROQ"; },
  });
  const elapsed = Date.now() - t0;
  assert.equal(r.winner, "hedge");
  assert.equal(r.value, "GROQ");
  assert.equal(primaryAborted, true);
  assert.ok(elapsed < 150, `hedged ${elapsed}ms harus jauh di bawah timeout berurutan 300ms+`);
  assert.equal(getHedgeMetrics().hedgeWins, 1);
});

test("hedge: jawaban hedge tidak lengkap tidak menang atas primary sah", async () => {
  const q = "Bahasa resmi Jepang dan Korea Selatan apa?";
  const r = await raceHedged({
    hedgeAfterMs: 20,
    primary: async () => { await sleep(80); return "Bahasa Jepang dan Bahasa Korea"; },
    hedge: async () => { await sleep(5); return "Bahasa Korea"; },
    validate: (v) => validateExternalAnswer(q, v),
  });
  assert.equal(r.winner, "primary");
});

test("hedge: primary error sesudah hedge mulai -> hedge tetap menang", async () => {
  const r = await raceHedged({
    hedgeAfterMs: 20,
    primary: async () => { await sleep(40); throw new Error("DS error"); },
    hedge: async () => { await sleep(60); return "GROQ"; },
  });
  assert.equal(r.winner, "hedge");
});

test("ambang hedge dari env, 0 = mati (rollback)", () => {
  assert.equal(hedgeDelayMs({}), 0); // v1.4.43 default mati
  assert.equal(hedgeDelayMs({ CERDAS_HEDGE_MS: "0" }), 0);
  assert.equal(hedgeDelayMs({ CERDAS_HEDGE_MS: "1800" }), 1800);
});

test("circuit breaker: 2 gagal beruntun -> cooldown, sukses reset", () => {
  resetProviderHealth();
  recordProviderOutcome({ engine: "DEEPSEEK", latencyMs: 4200, success: false, errorType: "TIMEOUT" });
  assert.equal(isProviderHealthy("DEEPSEEK"), true);
  recordProviderOutcome({ engine: "DEEPSEEK", latencyMs: 4200, success: false, errorType: "TIMEOUT" });
  assert.equal(isProviderHealthy("DEEPSEEK"), false);
  resetProviderHealth();
  assert.equal(isProviderHealthy("DEEPSEEK"), true);
});

test("mock p95: hedged memotong ekor fallback berurutan", async () => {
  // 20 soal mock: 15 DS cepat 40ms, 5 DS timeout 300ms lalu Groq 60ms.
  const runSeq = async (slow: boolean) => {
    const t0 = Date.now();
    if (slow) { await sleep(300); await sleep(60); } else await sleep(40);
    return Date.now() - t0;
  };
  const runHedge = async (slow: boolean) => {
    const t0 = Date.now();
    await raceHedged({
      hedgeAfterMs: 80,
      primary: async () => { await sleep(slow ? 300 : 40); return "DS"; },
      hedge: async () => { await sleep(60); return "GROQ"; },
    });
    return Date.now() - t0;
  };
  const seq: number[] = [], hed: number[] = [];
  for (let i = 0; i < 20; i++) { seq.push(await runSeq(i >= 15)); }
  for (let i = 0; i < 20; i++) { hed.push(await runHedge(i >= 15)); }
  const p95 = (a: number[]) => [...a].sort((x, y) => x - y)[Math.ceil(0.95 * a.length) - 1];
  console.log(`[mock-latency] sequential p95=${p95(seq)}ms hedged p95=${p95(hed)}ms seqAvg=${Math.round(seq.reduce((s, v) => s + v, 0) / 20)} hedAvg=${Math.round(hed.reduce((s, v) => s + v, 0) / 20)}`);
  assert.ok(p95(hed) < p95(seq) * 0.6, `p95 hedged ${p95(hed)} vs sequential ${p95(seq)}`);
});
