/**
 * Round 30 Regression & Generalization Tests (2026-12-18)
 * Covers all 5 P0 patches from docs/audit-bangunweb-5-patch-p0-untuk-google-ai-studio.md:
 *   P0-1: Multi-step local math confidence gate (net-rate debit/bocor + calorimetry Q=m*c*dT + temp/algebra guards)
 *   P0-2: Temporal facts & "Belum ada" milestone status + DATED_STATE_OFFICIALS + learnedCache/semanticCache isolation
 *   P0-3: Explicit intent routing (NEGATION, FRESH_FACT, ENTITY_TARGET) + institutional-role guards + 2-provider cap
 *   P0-4: Per-stage numeric latency profiler (zero Q/A content in logs) + bounded session map
 *   P0-5: BangunWeb token ledger audit fields (reasoning_effort, billingDeltaTokens, rawUsageKeys, 10-call reconciliation)
 *   Invariants: version 1.4.36, ENGINE_CACHE_VERSION 20261215.67, Sugarbloom theme & logo intact
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { solveBrowserWordMath } from "../src/utils/browserWordMath";
import { solveDebitVolume } from "../server/engineBoostSolvers";
import { solveLocalMath, solveDeterministicMath } from "../server/localMath";
import { solveLocalGeneralKnowledge } from "../server/localGeneralKnowledge";
import {
  DATED_STATE_OFFICIALS,
  DATED_OFFICIAL_STATUS_MILESTONES,
  resolveDatedOfficialFact,
  resolveDatedOfficialStatusMilestone,
  resolveTemporalFact,
  getProductionRuntimeDate,
} from "../server/temporalEngine";
import {
  ENGINE_CACHE_VERSION,
  buildSemanticCacheKey,
  cacheWithSemanticTtl,
  updateSemanticCacheEntry,
  getSemanticCache,
  getLearnedSemanticCache,
  clearAllSemanticCache,
  isEligibleForPersistentCache,
} from "../server/semanticCache";
import { getLearnedCache, setLearnedCache } from "../server/learnedCache";
import {
  classifyExplicitIntent,
  routeQuestionWithIntent,
  isNegationQuery,
} from "../server/autoRouter";
import { validateAndTransformAnswer } from "../server/entityValidator";
import {
  MAX_LIVE_LLM_PROVIDERS_PER_QUERY,
  processCerdasCermatQuery,
  getRecentStageTimings,
  clearRecentStageTimings,
  type EngineAnswerResult,
} from "../server/aiEngine";
import {
  queryBangunWebDeepSeek,
  clearBangunWebTokenLedger,
  getBangunWebTokenLedgerSummary,
  extractBangunWebUsageKeys,
} from "../server/bangunWebEngine";
import {
  updateSessionContext,
  getSessionContext,
} from "../server/conversationContext";

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`  PASS: ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`  FAIL: ${name}\n    ${err?.message || err}`);
  }
}

function makeFakeResult(overrides: Partial<EngineAnswerResult>): EngineAnswerResult {
  return {
    answer: "Contoh",
    category: "UMUM",
    confidence: 95,
    explanation: "Penjelasan singkat.",
    mode: "AUTO",
    detectedType: "FAKTUAL",
    question: "Pertanyaan contoh?",
    latencyMs: 100,
    timestamp: new Date().toISOString(),
    modelUsed: "deepseek-v4-flash",
    engine: "DEEPSEEK",
    fallbackUsed: false,
    cached: false,
    ...overrides,
  };
}

async function run() {
  console.log("=== Round 30 P0-1..P0-5 Verification Suite ===");

  // ---------------------------------------------------------------------------
  // P0-1: Multi-step math confidence gate (net-rate & calorimetry)
  // ---------------------------------------------------------------------------
  await test("P0-1.1: Net-rate tank with leak (liter/menit)", () => {
    const q = "Tangki berkapasitas 360 liter diisi 18 liter/menit, tetapi bocor 6 liter/menit. Berapa menit sampai penuh?";
    assert.equal(solveDebitVolume(q), null, "solveDebitVolume must reject leak problems");
    const hit = solveBrowserWordMath(q);
    assert.ok(hit, "solveBrowserWordMath should solve clean net-rate");
    assert.equal(hit.answer, "30 menit");
  });

  await test("P0-1.2: Net-rate short 'L' unit & 'berapa lama' wording", () => {
    const q = "Tangki 450 L, isi 20 L/menit, bocor 5 L/menit. Berapa lama penuh?";
    const hit = solveBrowserWordMath(q);
    assert.ok(hit);
    assert.equal(hit.answer, "30 menit");
  });

  await test("P0-1.3: Net-rate reversed clause order (outflow before inflow)", () => {
    const q = "Bak 180 L bocor 4 L/menit, diisi 13 L/menit. Berapa menit penuh?";
    const hit = solveBrowserWordMath(q);
    assert.ok(hit);
    assert.equal(hit.answer, "20 menit");
  });

  await test("P0-1.4: Net-rate with m3 volume and mixed rates", () => {
    const q = "Kolam 1,2 m3 diisi 50 liter/menit, bocor 10 liter/menit. Berapa menit sampai penuh?";
    const hit = solveBrowserWordMath(q);
    assert.ok(hit);
    assert.equal(hit.answer, "30 menit");
  });

  await test("P0-1.5: Net-rate leak >= inflow returns 'Tidak pernah penuh'", () => {
    const q1 = "Wadah 100 liter diisi 6 liter/menit, tetapi bocor 9 liter/menit. Berapa lama penuh?";
    assert.equal(solveBrowserWordMath(q1)?.answer, "Tidak pernah penuh");
    const q2 = "Wadah 100 liter diisi 7 liter/menit, bocor 7 liter/menit. Berapa lama penuh?";
    assert.equal(solveBrowserWordMath(q2)?.answer, "Tidak pernah penuh");
  });

  await test("P0-1.6: Single rate + leak cue rejects (returns null across all local solvers)", () => {
    const q = "Tangki 240 liter diisi 15 liter/menit dan mengalami bocor. Berapa menit sampai penuh?";
    assert.equal(solveDebitVolume(q), null);
    assert.equal(solveBrowserWordMath(q), null);
    assert.equal(solveDeterministicMath(q), null);
  });

  await test("P0-1.7: Multi-stage tank problem ('setelah 5 menit ditutup') rejects safely", () => {
    const q = "Tangki 240 liter diisi 15 liter/menit, bocor 3 liter/menit. Setelah 5 menit keran ditutup. Berapa menit penuh?";
    assert.equal(solveDebitVolume(q), null);
    assert.equal(solveBrowserWordMath(q), null);
  });

  await test("P0-1.8: Plain single-rate debit still works", () => {
    const q = "Bak bervolume 600 liter diisi dengan debit 20 liter/menit. Berapa menit sampai penuh?";
    const hit = solveDebitVolume(q);
    assert.ok(hit);
    assert.equal(hit.answer, "30 menit");
  });

  await test("P0-1.9: Calorimetry Q=m*c*dT in kalori (g, kal/g°C) — never '1' or '293 K'", () => {
    const q = "Air 400 g dipanaskan dari 15°C menjadi 65°C, kalor jenis air c = 1 kal/g°C. Berapa kalor yang dibutuhkan?";
    const hit = solveBrowserWordMath(q);
    assert.ok(hit);
    assert.equal(hit.answer, "20.000 kalori");
    const det = solveDeterministicMath(q);
    assert.ok(!det || (!det.answer.includes("K") && det.answer !== "1"), `det returned bad ${det?.answer}`);
  });

  await test("P0-1.10: Calorimetry in kkal, J, and kJ with varied numbers", () => {
    const qKkal = "Air 500 g dipanaskan dari 20°C menjadi 60°C, c = 1 kal/g°C. Berapa kkal kalor yang dibutuhkan?";
    assert.equal(solveBrowserWordMath(qKkal)?.answer, "20 kkal");

    const qJ = "Air 2 kg dipanaskan dari 25°C menjadi 75°C dengan kalor jenis 4200 J/kg°C. Berapa kalor yang dibutuhkan?";
    assert.equal(solveBrowserWordMath(qJ)?.answer, "420.000 J");

    const qKj = "Air 3 kg dipanaskan dari 10°C menjadi 60°C, c = 4.200 J/kg°C. Berapa kJ kalor yang diperlukan?";
    assert.equal(solveBrowserWordMath(qKj)?.answer, "630 kJ");

    const qKgToG = "Logam 1,5 kg dipanaskan dari 20°C menjadi 40°C, c = 0,2 kal/g°C. Berapa kalor yang dibutuhkan?";
    assert.equal(solveBrowserWordMath(qKgToG)?.answer, "6.000 kalori");
  });

  await test("P0-1.11: Calorimetry temperature-converter regression ('20°C, kalor') never returns '293 K'", () => {
    const q = "Benda 250 g pada 20°C, kalor jenis 0,5 kal/g°C, dipanaskan ke 40°C. Berapa joule?";
    const det = solveDeterministicMath(q);
    const lm = solveLocalMath(q);
    const bw = solveBrowserWordMath(q);
    assert.equal(bw, null, "kal->joule ambiguity (4.18 vs 4.2) must escalate");
    assert.ok(!det || !/\b293\s*K\b/i.test(det.answer), `solveDeterministicMath leaked ${det?.answer}`);
    assert.ok(!lm || !/\b293\s*K\b/i.test(lm.answer), `solveLocalMath leaked ${lm?.answer}`);
  });

  await test("P0-1.12: Phase-change & inverse calorimetry (suhu akhir) reject safely", () => {
    const qIce = "Es 200 g dipanaskan dari -10°C hingga mencair pada 0°C, c = 0,5 kal/g°C. Berapa kalor?";
    assert.equal(solveBrowserWordMath(qIce), null);
    const qInv = "Berapa suhu akhir air 500 g suhu awal 20°C jika diberi kalor 10000 kalori, c = 1 kal/g°C?";
    assert.equal(solveBrowserWordMath(qInv), null);
    const qUnit = "Apa satuan SI dari kalor?";
    assert.equal(solveBrowserWordMath(qUnit), null);
  });

  await test("P0-1.13: Pure temperature conversion & real linear algebra remain intact", () => {
    const t1 = solveBrowserWordMath("25°C berapa Kelvin?");
    assert.ok(t1 && t1.answer.includes("298"), `got ${t1?.answer}`);
    const t2 = solveLocalMath("100°C ke Fahrenheit");
    assert.ok(t2 && t2.answer.includes("212"), `got ${t2?.answer}`);
    const a1 = solveBrowserWordMath("Jika 2x + 6 = 14, berapa nilai x?");
    assert.equal(a1?.answer, "4");
    const aTrivial = solveBrowserWordMath("Diketahui c = 1, hitung kalor total.");
    assert.equal(aTrivial, null);
  });

  // ---------------------------------------------------------------------------
  // P0-2: Temporal facts & "Belum ada" status + cache isolation
  // ---------------------------------------------------------------------------
  await test("P0-2.1: IKN first resident president returns 'Belum ada' (not Soekarno)", () => {
    const ref = new Date("2026-12-18T00:00:00Z");
    const variants = [
      "Presiden pertama yang berkantor di IKN?",
      "Siapa presiden pertama yang menjabat di Ibu Kota Nusantara?",
      "Siapa presiden pertama yang berkantor secara permanen di IKN?",
      "Presiden pertama di Ibu Kota Nusantara?",
    ];
    for (const q of variants) {
      const gk = solveLocalGeneralKnowledge(q);
      assert.ok(!gk || !/soekarno/i.test(gk.answer), `GK returned Soekarno for: ${q}`);
      const tHit = resolveTemporalFact(q, ref);
      assert.ok(tHit, `temporalEngine missed: ${q}`);
      assert.equal(tHit.answer, "Belum ada", `wrong answer for: ${q} -> ${tHit.answer}`);
    }
  });

  await test("P0-2.2: Non-resident IKN traps do NOT falsely return 'Belum ada' or 'Soekarno'", () => {
    const ref = new Date("2026-12-18T00:00:00Z");
    const traps = [
      "Siapa presiden pertama yang mengunjungi IKN?",
      "Siapa presiden pertama yang meresmikan Istana Negara di IKN?",
      "Siapa presiden pertama yang memimpin upacara 17 Agustus di IKN?",
    ];
    for (const q of traps) {
      const hit = resolveDatedOfficialStatusMilestone(q, ref);
      assert.equal(hit, null, `milestone falsely matched trap: ${q}`);
      const gk = solveLocalGeneralKnowledge(q);
      assert.ok(!gk || !/soekarno/i.test(gk.answer), `GK leaked Soekarno for trap: ${q}`);
    }
  });

  await test("P0-2.3: IKN milestone expires past effectiveUntil (escalates to search)", () => {
    const expiredRef = new Date("2028-01-15T00:00:00Z");
    const hit = resolveDatedOfficialStatusMilestone("Siapa presiden pertama yang berkantor di IKN?", expiredRef);
    assert.equal(hit, null);
    for (const m of DATED_OFFICIAL_STATUS_MILESTONES) {
      assert.ok(m.verifiedAsOf && m.effectiveUntil && m.source, `milestone ${m.id} missing metadata`);
    }
  });

  await test("P0-2.4: Plain 'presiden pertama Indonesia' remains Ir. Soekarno", () => {
    const gk = solveLocalGeneralKnowledge("Siapa presiden pertama Indonesia?");
    assert.ok(gk && /soekarno/i.test(gk.answer));
  });

  await test("P0-2.5: DATED_STATE_OFFICIALS all have startedAt + source & Menkeu date routing", () => {
    for (const rec of DATED_STATE_OFFICIALS) {
      assert.ok(rec.startedAt && /^\d{4}-\d{2}-\d{2}$/.test(rec.startedAt), `${rec.id} missing valid startedAt`);
      assert.ok(rec.source && rec.source.trim().length > 5, `${rec.id} missing source`);
    }
    const dec2026 = resolveDatedOfficialFact("Siapa Menteri Keuangan RI pada Desember 2026?", new Date("2026-12-18T00:00:00Z"));
    assert.ok(dec2026 && /suahasil/i.test(dec2026.answer));
    assert.ok(dec2026.explanation.includes("97/P"), "Menkeu 2026 should cite Keppres 97/P");

    const dec2025 = resolveDatedOfficialFact("Siapa Menteri Keuangan RI pada Desember 2025?", new Date("2026-12-18T00:00:00Z"));
    assert.ok(dec2025 && /purbaya/i.test(dec2025.answer));

    const dec2024 = resolveDatedOfficialFact("Siapa Menteri Keuangan RI pada Desember 2024?", new Date("2026-12-18T00:00:00Z"));
    assert.ok(dec2024 && /sri mulyani/i.test(dec2024.answer));

    const unseen = resolveDatedOfficialFact("Siapa Menteri Kelautan dan Perikanan RI pada Desember 2026?", new Date("2026-12-18T00:00:00Z"));
    assert.equal(unseen, null, "unseen official must escalate");
  });

  await test("P0-2.6: PRODUCTION_RUNTIME_DATE follows live clock (not frozen in past)", () => {
    const prod = getProductionRuntimeDate();
    assert.ok(Math.abs(prod.getTime() - Date.now()) < 60_000, "runtime date should track live clock when env override is unset");
  });

  await test("P0-2.7: Freshness/temporal/officeholder/'Belum ada' NEVER persisted to learnedCache (including updateSemanticCacheEntry)", () => {
    clearAllSemanticCache(true);
    const qOffice = "Siapa Menteri Luar Negeri RI pada Desember 2026?";
    const kOffice = buildSemanticCacheKey({ mode: "AUTO", question: qOffice });
    const resOffice = makeFakeResult({ question: qOffice, answer: "Sugiono" });
    assert.equal(isEligibleForPersistentCache(resOffice, qOffice, kOffice), false);
    cacheWithSemanticTtl(kOffice, resOffice, qOffice);
    assert.equal(getLearnedCache(kOffice), null, "cacheWithSemanticTtl must skip learnedCache for dated 2026 officeholder");
    updateSemanticCacheEntry(qOffice, resOffice, "AUTO");
    assert.equal(getLearnedCache(kOffice), null, "updateSemanticCacheEntry must skip learnedCache for dated 2026 officeholder");
    assert.ok(getSemanticCache(kOffice, qOffice), "short-TTL in-memory cache still holds external fresh answer");

    const qStatus = "Siapa presiden pertama yang berkantor di IKN?";
    const kStatus = buildSemanticCacheKey({ mode: "AUTO", question: qStatus });
    const resStatus = makeFakeResult({ question: qStatus, answer: "Belum ada" });
    cacheWithSemanticTtl(kStatus, resStatus, qStatus);
    assert.equal(getLearnedCache(kStatus), null, "'Belum ada' must not persist in learnedCache");

    // Pre-seeded stale learnedCache entry for a temporal query is evicted on read
    setLearnedCache(kOffice, resOffice);
    assert.equal(getLearnedSemanticCache(kOffice), null, "getLearnedSemanticCache must reject & evict stale temporal entry");
    assert.equal(getLearnedCache(kOffice), null, "stale temporal entry should be invalidated");

    // Static historical fact still persists cleanly
    const qStatic = "Apa nama ibu kota resmi negara Portugal yang diakui secara internasional?";
    const kStatic = buildSemanticCacheKey({ mode: "AUTO", question: qStatic });
    const resStatic = makeFakeResult({ question: qStatic, answer: "Lisbon" });
    assert.equal(isEligibleForPersistentCache(resStatic, qStatic, kStatic), true);
    clearAllSemanticCache(true);
  });

  // ---------------------------------------------------------------------------
  // P0-3: Explicit intent routing & institutional-role guards
  // ---------------------------------------------------------------------------
  await test("P0-3.1: Explicit intent categories distinguish NEGATION, FRESH_FACT, ENTITY_TARGET, MATH, RIDDLE", () => {
    assert.equal(isNegationQuery("Manakah yang BUKAN negara ASEAN? A. Laos B. Jepang C. Thailand D. Vietnam"), true);
    assert.equal(classifyExplicitIntent({ question: "Manakah yang BUKAN planet dalam?" }), "NEGATION");
    assert.equal(classifyExplicitIntent({ question: "Siapa pemenang Nobel Perdamaian 2026?" }), "FRESH_FACT");
    assert.equal(classifyExplicitIntent({ question: "Lembaga pengawas pemilu di Indonesia adalah?" }), "ENTITY_TARGET");
    assert.equal(classifyExplicitIntent({ question: "Bahasa resmi negara Brasil adalah?" }), "ENTITY_TARGET");
    assert.equal(classifyExplicitIntent({ question: "Berapa hasil 24 * 15?" }), "MATH");
    assert.equal(classifyExplicitIntent({ question: "Aku punya leher tapi tidak punya kepala. Apakah aku?" }), "RIDDLE");
  });

  await test("P0-3.2: routeQuestionWithIntent preserves DeepSeek-first priority in AUTO", () => {
    const decision = routeQuestionWithIntent({
      question: "Apa nama bangunan kuno di Verona yang terkenal?",
      mode: "AUTO",
      deepseekAvailable: true,
      groqAvailable: true,
      skipLocalChecks: true,
    });
    assert.equal(decision.engine, "DEEPSEEK");
    assert.equal(MAX_LIVE_LLM_PROVIDERS_PER_QUERY, 2);
  });

  await test("P0-3.3: General institutional-role guard catches swapped pairs & skips negation/attributes", () => {
    const v1 = validateAndTransformAnswer("Lembaga pengawas pemilu di Indonesia adalah?", "KPU", "PPKN");
    assert.ok(v1.isValid && v1.transformedAnswer?.includes("Bawaslu"));

    const v2 = validateAndTransformAnswer("Lembaga penyelenggara pemilu di Indonesia adalah?", "Bawaslu", "PPKN");
    assert.ok(v2.isValid && v2.transformedAnswer?.includes("KPU"));

    const v3 = validateAndTransformAnswer("Lembaga penegak kode etik pemilu di Indonesia adalah?", "KPU", "PPKN");
    assert.ok(v3.isValid && v3.transformedAnswer?.includes("DKPP"));

    const v4 = validateAndTransformAnswer("Lembaga yang bertugas memeriksa pengelolaan keuangan negara adalah?", "Kemenkeu", "PPKN");
    assert.ok(v4.isValid && v4.transformedAnswer?.includes("BPK"));

    const v5 = validateAndTransformAnswer("Lembaga pengawas sektor jasa keuangan di Indonesia adalah?", "Bank Indonesia", "EKONOMI");
    assert.ok(v5.isValid && v5.transformedAnswer?.includes("OJK"));

    const v6 = validateAndTransformAnswer("Lembaga penjamin simpanan nasabah bank di Indonesia adalah?", "OJK", "EKONOMI");
    assert.ok(v6.isValid && v6.transformedAnswer?.includes("LPS"));

    const v7 = validateAndTransformAnswer("Lembaga yang mengawasi perilaku hakim dan kehormatan hakim adalah?", "Mahkamah Agung", "PPKN");
    assert.ok(v7.isValid && v7.transformedAnswer?.includes("Komisi Yudisial"));

    // Negation trap must NOT be rewritten
    const vNeg = validateAndTransformAnswer("Yang BUKAN lembaga pengawas pemilu adalah?", "KPU", "PPKN");
    assert.ok(!vNeg.transformedAnswer, "negation query must not be rewritten to Bawaslu");
  });

  await test("P0-3.4: Negation MCQ solved correctly end-to-end without leaking", async () => {
    const r = await processCerdasCermatQuery({
      question: "Manakah yang BUKAN merupakan negara ASEAN? A. Laos B. Kamboja C. Jepang D. Brunei",
      localOnly: true,
    });
    assert.ok(/C\.\s*Jepang|Jepang/i.test(r.answer), `got ${r.answer}`);
  });

  await test("P0-3.5: End-to-end localOnly returns 'Belum ada' for IKN & '20 menit' for tank leak", async () => {
    clearAllSemanticCache(true);
    const rIkn = await processCerdasCermatQuery({
      question: "Siapa presiden pertama yang berkantor di IKN?",
      localOnly: true,
    });
    assert.equal(rIkn.answer, "Belum ada");

    const rTank = await processCerdasCermatQuery({
      question: "Tangki berkapasitas 240 liter diisi 15 liter/menit, tetapi bocor 3 liter/menit. Berapa menit sampai penuh?",
      localOnly: true,
    });
    assert.equal(rTank.answer, "20 menit");

    const rKalor = await processCerdasCermatQuery({
      question: "Air 500 g dipanaskan dari 20°C menjadi 60°C, kalor jenis air c = 1 kal/g°C. Berapa kalor yang dibutuhkan?",
      localOnly: true,
    });
    assert.equal(rKalor.answer, "20.000 kalori");
  });

  // ---------------------------------------------------------------------------
  // P0-4: Per-stage numeric latency profiler & bounded session context
  // ---------------------------------------------------------------------------
  await test("P0-4.1: Stage timing profiler logs strictly numeric/categorical JSON with ZERO Q/A text", async () => {
    clearRecentStageTimings();
    clearAllSemanticCache(true);
    const sentinelQ = "Tangki 120 L, isi 10 L/menit, bocor 2 L/menit. Berapa menit penuh?";
    const capturedLogs: string[] = [];
    const origLog = console.log;
    console.log = (...args: any[]) => {
      capturedLogs.push(args.map((a) => String(a)).join(" "));
    };
    let res: EngineAnswerResult;
    try {
      res = await processCerdasCermatQuery({ question: sentinelQ, localOnly: true });
    } finally {
      console.log = origLog;
    }
    assert.equal(res.answer, "15 menit");
    assert.ok(res.stageTimingsMs && typeof res.stageTimingsMs.totalMs === "number");
    assert.ok(typeof res.stageTimingsMs.normalizeMs === "number");
    assert.ok(typeof res.stageTimingsMs.cacheMs === "number");
    assert.ok(typeof res.stageTimingsMs.localSolversMs === "number");
    assert.ok(typeof res.stageTimingsMs.postProcessMs === "number");

    const timingLines = capturedLogs.filter((l) => l.startsWith("[STAGE TIMING]"));
    assert.equal(timingLines.length, 1);
    const line = timingLines[0];
    assert.ok(!line.includes("Tangki"), "stage timing log must NOT contain question text");
    assert.ok(!line.includes("15 menit"), "stage timing log must NOT contain answer text");
    assert.ok(!line.includes("bocor"), "stage timing log must NOT contain question words");
    const recent = getRecentStageTimings(5);
    assert.equal(recent.length, 1);
    assert.equal(recent[0].engine, "LOCAL");
  });

  await test("P0-4.2: sessionContextMap enforces 200-session LRU cap", () => {
    for (let i = 0; i < 230; i++) {
      updateSessionContext(`round30_sess_${i}`, { previousAnswer: `Ans ${i}` });
    }
    assert.equal(getSessionContext("round30_sess_0"), null, "oldest session should be evicted");
    assert.ok(getSessionContext("round30_sess_229"), "newest session should remain");
  });

  // ---------------------------------------------------------------------------
  // P0-5: BangunWeb token ledger audit fields & 10-call reconciliation
  // ---------------------------------------------------------------------------
  await test("P0-5.1: queryBangunWebDeepSeek sends reasoning_effort:'none', records billingDeltaTokens & rawUsageKeys faithfully across 10 calls", async () => {
    clearBangunWebTokenLedger();
    let seenBodies: any[] = [];
    const mockFetch: typeof fetch = async (_url, init) => {
      const body = JSON.parse(String(init?.body || "{}"));
      seenBodies.push(body);
      const idx = seenBodies.length;
      const promptTokens = 650 + idx;
      const completionTokens = 18;
      const extraGap = idx % 2 === 0 ? 500 : 0; // simulate router billing gap on even calls
      const billedTokens = promptTokens + completionTokens + extraGap;
      return new Response(
        JSON.stringify({
          model: "deepseek-v4-flash",
          choices: [
            {
              message: {
                content: JSON.stringify({
                  answer: "Lisbon",
                  category: "GEOGRAFI",
                  confidence: 98,
                  explanation: "Ibu kota Portugal adalah Lisbon.",
                }),
              },
            },
          ],
          usage: {
            prompt_tokens: promptTokens,
            completion_tokens: completionTokens,
            total_tokens: promptTokens + completionTokens,
            billed_tokens: billedTokens,
            completion_tokens_details: { reasoning_tokens: 0 },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    const origLog = console.log;
    console.log = () => {};
    try {
      for (let i = 1; i <= 10; i++) {
        const out = await queryBangunWebDeepSeek({
          question: `Ibu kota Portugal versi ${i}?`,
          maxRetries: 0,
          overrideApiKey: "test-key",
          fetchImpl: mockFetch,
          requestId: `r30_req_${i}`,
        });
        assert.equal(out.success, true);
      }
    } finally {
      console.log = origLog;
    }

    assert.equal(seenBodies.length, 10, "zero silent retries when maxRetries: 0");
    for (const b of seenBodies) {
      assert.equal(b.reasoning_effort, "none");
      assert.equal(b.model, "deepseek-v4-flash");
    }

    const summary = getBangunWebTokenLedgerSummary(20);
    assert.equal(summary.totalEntries, 10);
    assert.equal(summary.totalRequests, 10);
    assert.equal(summary.successCount, 10);
    assert.equal(summary.totalBillingDeltaTokens, 2500, "5 even calls * 500 gap = 2500");
    assert.equal(summary.requestsWithPositiveDelta, 5);
    assert.equal(summary.totalBilledTokens, summary.totalPromptTokens + summary.totalCompletionTokens + 2500);
    assert.equal(summary.reasoningEffortCounts["none"], 10);
    const sample = summary.recentEntries[0];
    assert.equal(sample.reasoningEffortSent, "none");
    assert.equal(sample.maxRetriesConfigured, 0);
    assert.equal(sample.streamUsed, false);
    assert.ok(Array.isArray(sample.rawUsageKeys) && sample.rawUsageKeys.includes("billed_tokens"));
    assert.ok(sample.rawUsageKeys.includes("completion_tokens_details.reasoning_tokens"));
    assert.ok(typeof sample.promptChars === "number" && sample.promptChars > 0);
    // Ensure extractBangunWebUsageKeys never emits values
    const keys = extractBangunWebUsageKeys({ prompt_tokens: 999, custom_secret_val: "abc" });
    assert.deepEqual(keys, ["custom_secret_val", "prompt_tokens"]);
    clearBangunWebTokenLedger();
  });

  // ---------------------------------------------------------------------------
  // Invariants: version, cache version, Sugarbloom theme & logo
  // ---------------------------------------------------------------------------
  await test("INV.1: Version & ENGINE_CACHE_VERSION synced, BrandLockup logo & DOM IDs intact", () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve("package.json"), "utf-8"));
    const appVerSrc = fs.readFileSync(path.resolve("src/constants/appVersion.ts"), "utf-8");
    assert.equal(/^\d+\.\d+\.\d+$/.test(pkg.version), true);
    assert.equal(appVerSrc.includes(`APP_VERSION_NUMBER = '${pkg.version}'`), true);
    assert.equal(/^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
    const appSrc = fs.readFileSync(path.resolve("src/App.tsx"), "utf-8");
    const chatSrc = fs.readFileSync(path.resolve("src/components/ChatThread.tsx"), "utf-8");
    assert.ok(fs.existsSync(path.resolve("src/components/BrandMark.tsx")), "BrandMark component must exist");
    assert.ok(chatSrc.includes("BrandLockup"), "ChatThread must reference BrandLockup logo");
    assert.ok(appSrc.includes("main-answer-text") || chatSrc.includes("main-answer-text"), "main-answer-text DOM ID must exist");
    assert.ok(appSrc.includes("engine-badge") || chatSrc.includes("engine-badge"), "engine-badge DOM ID must exist");
  });

  console.log(`\n=== Round 30 Summary: ${passed} passed, ${failed} failed ===`);
  if (failed > 0) process.exit(1);
}

await run().catch((err) => {
  console.error(err);
  process.exit(1);
});
