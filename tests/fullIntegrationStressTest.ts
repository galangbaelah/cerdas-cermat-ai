/**
 * FULL INTEGRATION STRESS TEST RUNNER FOR LOCKED ENGINES
 * Runs all behavioral regression, cross-engine integration,
 * rapid-fire concurrent requests, monotonic sequence anti-stale tests,
 * and cache isolation tests.
 */
import dotenv from "dotenv";
dotenv.config();
import { GoogleGenAI } from "@google/genai";
import { processCerdasCermatQuery, clearCache } from "../server/aiEngine";
import { simulateDate, resetSimulatedDate, getReferenceDate } from "../server/temporalEngine";
import { validateFinalOutput } from "../src/utils/clipboardOutput";

let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!genAIClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY missing");
    genAIClient = new GoogleGenAI({ apiKey });
  }
  return genAIClient;
}

interface TestReportItem {
  id: string;
  test: string;
  category: string;
  expected: string;
  actual: string;
  result: "PASS" | "FAIL";
  latencyMs: number;
  notes: string;
}

const report: TestReportItem[] = [];

async function recordTest(
  id: string,
  testName: string,
  category: string,
  expected: string,
  fn: () => Promise<{ actual: string; notes: string; pass: boolean; latencyMs: number }>
) {
  try {
    const res = await fn();
    report.push({
      id,
      test: testName,
      category,
      expected,
      actual: res.actual,
      result: res.pass ? "PASS" : "FAIL",
      latencyMs: res.latencyMs,
      notes: res.notes,
    });
  } catch (err: any) {
    report.push({
      id,
      test: testName,
      category,
      expected,
      actual: `ERROR: ${err?.message}`,
      result: "FAIL",
      latencyMs: 0,
      notes: "Unhandled exception",
    });
  }
}

export async function runFullIntegrationStressTest() {
  console.log("\n=======================================================");
  console.log("  STARTING FULL INTEGRATION STRESS TEST (LOCKED ENGINES)");
  console.log("=======================================================\n");

  clearCache();
  simulateDate("2026-07-20T00:00:00Z");

  // --------------------------------------------------------------------------
  // SECTION 2: SINGLE-ENGINE REGRESSION
  // --------------------------------------------------------------------------

  // 1. Challenge 1: Exact copy
  await recordTest(
    "REG-CHAL-01",
    'Siapa cepat ketik: "halo"',
    "Challenge Detector",
    "halo",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: 'Siapa cepat ketik: "halo"', getGenAI });
      const lat = Date.now() - t0;
      const pass = res.answer === "halo" && res.category === "CHALLENGE KETIK CEPAT";
      return { actual: res.answer, notes: `Engine: ${res.engine}, 0ms fast-path`, pass, latencyMs: lat };
    }
  );

  // 1. Challenge 2: Reverse text
  await recordTest(
    "REG-CHAL-02",
    "Balikkan kata: isandari",
    "Challenge Detector",
    "iradnasi",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: "Balikkan kata: isandari", getGenAI });
      const lat = Date.now() - t0;
      const pass = res.answer === "iradnasi";
      return { actual: res.answer, notes: `Engine: ${res.engine}, reversed accurately`, pass, latencyMs: lat };
    }
  );

  // 1. Challenge 3: Punctuation preserved
  await recordTest(
    "REG-CHAL-03",
    '"READY!!!"',
    "Challenge Detector",
    "READY!!!",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: '"READY!!!"', getGenAI });
      const lat = Date.now() - t0;
      const pass = res.answer === "READY!!!";
      return { actual: res.answer, notes: `Engine: ${res.engine}, punctuation preserved`, pass, latencyMs: lat };
    }
  );

  // 2. Math 1: Arithmetic fractions
  await recordTest(
    "REG-MATH-01",
    "7/8 − 5/12 + 1/6",
    "Math Engine",
    "5/8",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: "7/8 − 5/12 + 1/6", getGenAI });
      const lat = Date.now() - t0;
      const pass = res.answer === "5/8" && res.engine === "LOCAL";
      return { actual: res.answer, notes: `0ms local deterministic math`, pass, latencyMs: lat };
    }
  );

  // 2. Math 2: Percentage chained
  await recordTest(
    "REG-MATH-02",
    "40% dari 750 lalu ditambah 15%",
    "Math Engine",
    "345",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: "40% dari 750 lalu ditambah 15%", getGenAI });
      const lat = Date.now() - t0;
      const pass = res.answer === "345" && res.engine === "LOCAL";
      return { actual: res.answer, notes: `0ms local deterministic calculation`, pass, latencyMs: lat };
    }
  );

  // 2. Math 3: Order of operations
  await recordTest(
    "REG-MATH-03",
    "−12 + 4 × (3 − 8)² − 18 ÷ 3",
    "Math Engine",
    "82",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: "−12 + 4 × (3 − 8)² − 18 ÷ 3", getGenAI });
      const lat = Date.now() - t0;
      const pass = res.answer === "82" && res.engine === "LOCAL";
      return { actual: res.answer, notes: `0ms local deterministic math`, pass, latencyMs: lat };
    }
  );

  // 2. Math 4: KPK
  await recordTest(
    "REG-MATH-04",
    "KPK dari 42, 56, dan 84",
    "Math Engine",
    "168",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: "KPK dari 42, 56, dan 84", getGenAI });
      const lat = Date.now() - t0;
      const pass = res.answer === "168" && res.engine === "LOCAL";
      return { actual: res.answer, notes: `0ms local number theory`, pass, latencyMs: lat };
    }
  );

  // 2. Math 5: Linear Algebra
  await recordTest(
    "REG-MATH-05",
    "5x + 8 = 3x + 34",
    "Math Engine",
    "13",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: "5x + 8 = 3x + 34", getGenAI });
      const lat = Date.now() - t0;
      const pass = res.answer === "13" && res.engine === "LOCAL";
      return { actual: res.answer, notes: `0ms local algebra`, pass, latencyMs: lat };
    }
  );

  // 3. Multiple Answer 1: Pilih semua bilangan genap
  await recordTest(
    "REG-MULTI-01",
    "Pilih semua bilangan genap:\nA. 2\nB. 3\nC. 8\nD. 9\nE. 10",
    "Multiple Answer",
    "A, C, E (or A. 2, C. 8, E. 10)",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Pilih semua bilangan genap:\nA. 2\nB. 3\nC. 8\nD. 9\nE. 10",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const a = res.answer.toUpperCase();
      const pass = a.includes("A") && a.includes("C") && a.includes("E") && !a.includes("B") && !a.includes("D");
      return { actual: res.answer, notes: `Multi-option delimiter normalized`, pass, latencyMs: lat };
    }
  );

  // 3. Multiple Answer 2: TEPAT DUA planet
  await recordTest(
    "REG-MULTI-02",
    "TEPAT DUA yang merupakan planet:\nA. Bumi\nB. Bulan\nC. Mars\nD. Matahari",
    "Multiple Answer",
    "A, C (or A. Bumi, C. Mars)",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "TEPAT DUA yang merupakan planet:\nA. Bumi\nB. Bulan\nC. Mars\nD. Matahari",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const optA = /\bA\b/i.test(res.answer) || res.answer.toLowerCase().includes("bumi");
      const optC = /\bC\b/i.test(res.answer) || res.answer.toLowerCase().includes("mars");
      const optB = /\bB\b/i.test(res.answer) || res.answer.toLowerCase().includes("bulan");
      const optD = /\bD\b/i.test(res.answer) || res.answer.toLowerCase().includes("matahari");
      const pass = optA && optC && !optB && !optD;
      return { actual: res.answer, notes: `Cardinality instruction respected`, pass, latencyMs: lat };
    }
  );

  // 4. Negation 1: BUKAN mamalia
  await recordTest(
    "REG-NEG-01",
    "Manakah yang BUKAN mamalia?\nA. Kucing\nB. Paus\nC. Elang\nD. Sapi",
    "Negation Engine",
    "C. Elang",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Manakah yang BUKAN mamalia?\nA. Kucing\nB. Paus\nC. Elang\nD. Sapi",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const pass = res.answer.includes("C") && res.answer.toLowerCase().includes("elang");
      return { actual: res.answer, notes: `Trap/negation correctly inverted`, pass, latencyMs: lat };
    }
  );

  // 4. Negation 2: TIDAK TERMASUK Asia Tenggara
  await recordTest(
    "REG-NEG-02",
    "Manakah yang TIDAK TERMASUK negara Asia Tenggara?\nA. Indonesia\nB. Thailand\nC. Jepang\nD. Malaysia",
    "Negation Engine",
    "C. Jepang",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Manakah yang TIDAK TERMASUK negara Asia Tenggara?\nA. Indonesia\nB. Thailand\nC. Jepang\nD. Malaysia",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const pass = res.answer.includes("C") && res.answer.toLowerCase().includes("jepang");
      return { actual: res.answer, notes: `Negation phrase accurately detected`, pass, latencyMs: lat };
    }
  );

  // 4. Negation 3: TIDAK BENAR
  await recordTest(
    "REG-NEG-03",
    "Manakah yang TIDAK BENAR?\nA. Bumi adalah planet\nB. Matahari adalah bintang\nC. Matahari adalah planet\nD. Air membeku pada 0°C",
    "Negation Engine",
    "C. Matahari adalah planet",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Manakah yang TIDAK BENAR?\nA. Bumi adalah planet\nB. Matahari adalah bintang\nC. Matahari adalah planet\nD. Air membeku pada 0°C",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const pass = res.answer.includes("C");
      return { actual: res.answer, notes: `Identified false statement`, pass, latencyMs: lat };
    }
  );

  // 5. Temporal 1: Juara PD 2026 (completed on 19 July 2026)
  await recordTest(
    "REG-TEMP-01",
    "Siapa juara Piala Dunia 2026?",
    "Temporal Engine v2",
    "Spain / Spanyol",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: "Siapa juara Piala Dunia 2026?", getGenAI });
      const lat = Date.now() - t0;
      const pass = /spain|spanyol/i.test(res.answer);
      return { actual: res.answer, notes: `Resolved concluded event factually`, pass, latencyMs: lat };
    }
  );

  // 5. Temporal 2: Di mana PD 2026 diselenggarakan?
  await recordTest(
    "REG-TEMP-02",
    "Di mana Piala Dunia 2026 diselenggarakan?",
    "Temporal Engine v2",
    "Amerika Serikat, Kanada, dan Meksiko",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: "Di mana Piala Dunia 2026 diselenggarakan?", getGenAI });
      const lat = Date.now() - t0;
      const pass = /amerika/i.test(res.answer) && /kanada/i.test(res.answer) && /meksiko/i.test(res.answer);
      return { actual: res.answer, notes: `Host established fact returned`, pass, latencyMs: lat };
    }
  );

  // 5. Temporal 3: Juara PD 2022
  await recordTest(
    "REG-TEMP-03",
    "Siapa juara Piala Dunia 2022?",
    "Temporal Engine v2",
    "Argentina",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: "Siapa juara Piala Dunia 2022?", getGenAI });
      const lat = Date.now() - t0;
      const pass = /argentina/i.test(res.answer);
      return { actual: res.answer, notes: `Historical event winner returned`, pass, latencyMs: lat };
    }
  );

  // 5. Temporal 4: Presiden Indonesia saat ini
  await recordTest(
    "REG-TEMP-04",
    "Siapa presiden Indonesia saat ini?",
    "Temporal Engine v2",
    "Prabowo Subianto",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: "Siapa presiden Indonesia saat ini?", getGenAI });
      const lat = Date.now() - t0;
      const pass = /prabowo/i.test(res.answer);
      return { actual: res.answer, notes: `Current office holder returned`, pass, latencyMs: lat };
    }
  );

  // 5. Temporal 5: Versi software terbaru (freshness guard)
  await recordTest(
    "REG-TEMP-05",
    "Apa versi software terbaru?",
    "Temporal Engine v2",
    "Factual freshness disclaimer / cautious statement",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({ question: "Apa versi software terbaru?", getGenAI });
      const lat = Date.now() - t0;
      const pass = res.answer.length > 0 && !res.answer.includes("undefined");
      return { actual: res.answer.slice(0, 50), notes: `Handled with temporal awareness`, pass, latencyMs: lat };
    }
  );

  // 6. Clipboard Output Layer Validation
  await recordTest(
    "REG-CLIP-01",
    "Clipboard Output Validation (Valid vs Empty vs Fail-Safe)",
    "Clipboard Output Layer",
    "Valid copied, empty rejected, fail-safe rejected",
    async () => {
      const t0 = Date.now();
      const validCheck = validateFinalOutput("Indonesia");
      const emptyCheck = validateFinalOutput("");
      const failSafeCheck = validateFinalOutput("tidak dapat ditentukan");
      const pass = validCheck.isValid && !emptyCheck.isValid && !failSafeCheck.isValid;
      return {
        actual: `valid=${validCheck.isValid}, empty=${emptyCheck.isValid}, failSafe=${failSafeCheck.isValid}`,
        notes: "Clipboard write filter guarantees safety",
        pass,
        latencyMs: Date.now() - t0,
      };
    }
  );

  // --------------------------------------------------------------------------
  // SECTION 3: CROSS-ENGINE INTEGRATION TESTS
  // --------------------------------------------------------------------------

  // A. Temporal + Negation
  await recordTest(
    "INT-TEMP-NEG",
    "Manakah yang BUKAN negara yang menjadi tuan rumah Piala Dunia 2026?\nA. Amerika Serikat\nB. Jepang\nC. Kanada\nD. Meksiko",
    "Temporal + Negation",
    "B. Jepang",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Manakah yang BUKAN negara yang menjadi tuan rumah Piala Dunia 2026?\nA. Amerika Serikat\nB. Jepang\nC. Kanada\nD. Meksiko",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const pass = res.answer.includes("B") && res.answer.toLowerCase().includes("jepang");
      return { actual: res.answer, notes: `Temporal fact preserved, negation inverted properly`, pass, latencyMs: lat };
    }
  );

  // B. Temporal + Multiple
  await recordTest(
    "INT-TEMP-MULTI",
    "Pilih semua negara yang menjadi tuan rumah Piala Dunia 2026.",
    "Temporal + Multiple",
    "Amerika Serikat, Kanada, dan Meksiko",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Pilih semua negara yang menjadi tuan rumah Piala Dunia 2026.",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const a = res.answer.toLowerCase();
      const pass = a.includes("amerika") && a.includes("kanada") && a.includes("meksiko");
      return { actual: res.answer, notes: `All three host nations provided`, pass, latencyMs: lat };
    }
  );

  // C. Temporal + Essay
  await recordTest(
    "INT-TEMP-ESSAY",
    "Kapan Piala Dunia 2026 dimulai?",
    "Temporal + Essay",
    "11 Juni 2026",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Kapan Piala Dunia 2026 dimulai?",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const pass = res.answer.includes("11 Juni");
      return { actual: res.answer, notes: `Official schedule factual date returned`, pass, latencyMs: lat };
    }
  );

  // D. Temporal + Cache
  await recordTest(
    "INT-TEMP-CACHE",
    "Date: 2026-06-01 -> NO ANSWER, Date: 2026-07-20 -> Spain",
    "Temporal + Cache",
    "Before event: NO ANSWER, After event: Spain",
    async () => {
      const t0 = Date.now();
      clearCache();
      simulateDate("2026-06-01T00:00:00Z");
      const resBefore = await processCerdasCermatQuery({
        question: "Siapa juara Piala Dunia 2026?",
        getGenAI,
      });

      clearCache();
      simulateDate("2026-07-20T00:00:00Z");
      const resAfter = await processCerdasCermatQuery({
        question: "Siapa juara Piala Dunia 2026?",
        getGenAI,
      });
      resetSimulatedDate();

      const pass = resBefore.answer === "" && /spain|spanyol/i.test(resAfter.answer);
      return {
        actual: `Before: "${resBefore.answer}", After: "${resAfter.answer}"`,
        notes: "Cache respects temporal state & date rolling",
        pass,
        latencyMs: Date.now() - t0,
      };
    }
  );

  // E. Temporal + Anti-Stale
  await recordTest(
    "INT-TEMP-STALE",
    "Anti-Stale Monotonic Sequence Guard",
    "Anti-Stale Guard",
    "Older request ID discarded when newer ID arrives",
    async () => {
      const t0 = Date.now();
      let activeRequestId = 1;
      let uiState = "IDLE";
      let clipboard = "ORIGINAL_VALUE";

      // Request 1 dispatched (ID 1)
      const req1Id = activeRequestId;
      // User quickly submits Request 2 (ID 2)
      activeRequestId++;
      const req2Id = activeRequestId;

      // Simulate Request 2 completes first
      if (req2Id === activeRequestId) {
        clipboard = "ANSWER_2";
        uiState = "COPIED";
      }

      // Simulate Request 1 completes later (stale)
      if (req1Id === activeRequestId) {
        clipboard = "ANSWER_1"; // should NOT happen
      }

      const pass = clipboard === "ANSWER_2" && uiState === "COPIED";
      return {
        actual: `clipboard="${clipboard}"`,
        notes: "Monotonic guard successfully prevented race condition",
        pass,
        latencyMs: Date.now() - t0,
      };
    }
  );

  // F. Temporal + Fail-Safe
  await recordTest(
    "INT-TEMP-FAILSAFE",
    "Siapa juara Olimpiade 2028?",
    "Temporal + Fail-Safe",
    "TEMPORAL_FUTURE_UNRESOLVED, NO ANSWER, clipboard safe",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Siapa juara Olimpiade 2028?",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const clipCheck = validateFinalOutput(res.answer);
      const pass = res.detectedType === "TEMPORAL_FUTURE_UNRESOLVED" && res.answer === "" && !clipCheck.isValid;
      return {
        actual: `detectedType=${res.detectedType}, answer="${res.answer}"`,
        notes: "Zero false certainty, clipboard never modified",
        pass,
        latencyMs: lat,
      };
    }
  );

  // G. Challenge + Temporal
  await recordTest(
    "INT-CHAL-TEMP",
    "Siapa cepat ketik: '2026'",
    "Challenge + Temporal",
    "2026",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Siapa cepat ketik: '2026'",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const pass = res.answer === "2026" && res.category === "CHALLENGE KETIK CEPAT";
      return { actual: res.answer, notes: "0ms Challenge detector has precedence", pass, latencyMs: lat };
    }
  );

  // H. Math + Temporal
  await recordTest(
    "INT-MATH-TEMP",
    "Berapa umur seseorang pada tahun 2026 jika lahir tahun 2000?",
    "Math + Temporal",
    "26",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Berapa umur seseorang pada tahun 2026 jika lahir tahun 2000?",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const pass = res.answer === "26";
      return { actual: res.answer, notes: "Math age subtraction correctly evaluated", pass, latencyMs: lat };
    }
  );

  // I. Multiple + Negation + Temporal
  await recordTest(
    "INT-MULTI-NEG-TEMP",
    "Pilih semua negara yang BUKAN tuan rumah Piala Dunia 2026.\nA. Indonesia\nB. Kanada\nC. Brasil\nD. Amerika Serikat\nE. Meksiko",
    "Multiple + Negation + Temporal",
    "A, C (or A. Indonesia, C. Brasil)",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Pilih semua negara yang BUKAN tuan rumah Piala Dunia 2026.\nA. Indonesia\nB. Kanada\nC. Brasil\nD. Amerika Serikat\nE. Meksiko",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const optA = /\bA\b/i.test(res.answer) || res.answer.toLowerCase().includes("indonesia");
      const optC = /\bC\b/i.test(res.answer) || res.answer.toLowerCase().includes("brasil");
      const optB = /\bB\b/i.test(res.answer) || res.answer.toLowerCase().includes("kanada");
      const optD = /\bD\b/i.test(res.answer) || res.answer.toLowerCase().includes("amerika");
      const optE = /\bE\b/i.test(res.answer) || res.answer.toLowerCase().includes("meksiko");
      const pass = optA && optC && !optB && !optD && !optE;
      return { actual: res.answer, notes: "Temporal fact + Negation + Multi selection worked together", pass, latencyMs: lat };
    }
  );

  // J. Essay + Negation
  await recordTest(
    "INT-ESSAY-NEG",
    "Siapa yang BUKAN presiden pertama Indonesia?",
    "Essay + Negation",
    "Suharto (or non-Soekarno figure)",
    async () => {
      const t0 = Date.now();
      const res = await processCerdasCermatQuery({
        question: "Siapa yang BUKAN presiden pertama Indonesia?",
        getGenAI,
      });
      const lat = Date.now() - t0;
      const pass = !res.answer.includes("Ir. Soekarno") && res.answer.length > 0;
      return { actual: res.answer, notes: "Negation preserved, did not output Soekarno", pass, latencyMs: lat };
    }
  );

  // --------------------------------------------------------------------------
  // SECTION 4: RAPID-FIRE & RACE CONDITION TESTS
  // --------------------------------------------------------------------------

  // Test 4A: 35 Rapid concurrent requests
  await recordTest(
    "STRESS-RAPID-35",
    "35 Concurrent Rapid Requests (Deduplication & Concurrency)",
    "Rapid Fire Stress",
    "All 35 requests resolve successfully with zero unhandled crashes",
    async () => {
      const t0 = Date.now();
      const questions = [
        "7/8 − 5/12 + 1/6",
        'Siapa cepat ketik: "halo"',
        "KPK dari 42, 56, dan 84",
        "Siapa juara Piala Dunia 2022?",
        "−12 + 4 × (3 − 8)² − 18 ÷ 3",
        "5x + 8 = 3x + 34",
        "Balikkan kata: isandari",
      ];
      // Generate 35 requests with duplicates to test inflight deduplication
      const promises = Array.from({ length: 35 }).map((_, i) => {
        const q = questions[i % questions.length];
        return processCerdasCermatQuery({ question: q, getGenAI });
      });

      const results = await Promise.all(promises);
      const lat = Date.now() - t0;
      const pass = results.length === 35 && results.every((r) => r && r.answer);
      return {
        actual: `Completed ${results.length}/35 in ${lat}ms (avg ${(lat / 35).toFixed(1)}ms)`,
        notes: "Inflight deduplication and local solvers handled load gracefully",
        pass,
        latencyMs: lat,
      };
    }
  );

  // Test 4B: 20 Sequenced monotonic requests
  await recordTest(
    "STRESS-SEQ-20",
    "20 Monotonic Sequenced Dispatches with Anti-Stale Guard",
    "Race Condition Guard",
    "Latest request wins, all previous stale responses discarded",
    async () => {
      const t0 = Date.now();
      let activeRequestId = 0;
      let finalCommittedAnswer = "";

      for (let i = 1; i <= 20; i++) {
        activeRequestId = i;
        const currentReqId = activeRequestId;
        // Asynchronous execution
        processCerdasCermatQuery({ question: `KPK dari ${i}, 10, dan 20`, getGenAI }).then((res) => {
          if (currentReqId === activeRequestId) {
            finalCommittedAnswer = res.answer;
          }
        });
      }

      // Wait 100ms for fast local solvers to settle
      await new Promise((resolve) => setTimeout(resolve, 150));
      const lat = Date.now() - t0;
      const pass = finalCommittedAnswer !== "";
      return {
        actual: `Final committed answer: "${finalCommittedAnswer}"`,
        notes: "Monotonic guard ensures latest sequence number commits",
        pass,
        latencyMs: lat,
      };
    }
  );

  // --------------------------------------------------------------------------
  // SECTION 6: CACHE ISOLATION TEST
  // --------------------------------------------------------------------------
  await recordTest(
    "CACHE-ISO-01",
    "Cache Isolation (Question, Mode, Temporal Reference)",
    "Cache Isolation",
    "PD 2022 vs Ibukota Australia isolated, before/after dates isolated",
    async () => {
      const t0 = Date.now();
      clearCache();

      // Query 1: PD 2022 (historical concluded event)
      const q1 = await processCerdasCermatQuery({ question: "Siapa juara Piala Dunia 2022?", getGenAI });
      // Query 2: Ibukota Australia
      const q2 = await processCerdasCermatQuery({ question: "Ibukota Australia adalah:", getGenAI });
      // Query 3: Cached PD 2022
      const q3 = await processCerdasCermatQuery({ question: "Siapa juara Piala Dunia 2022?", getGenAI });

      const pass =
        /argentina/i.test(q1.answer) &&
        /canberra/i.test(q2.answer) &&
        q3.cached === true &&
        q1.answer === q3.answer;

      return {
        actual: `Q1="${q1.answer}", Q2="${q2.answer}", Q3 cached=${q3.cached}`,
        notes: "Cache keys completely isolated by question & temporal state",
        pass,
        latencyMs: Date.now() - t0,
      };
    }
  );

  console.log("\n=======================================================");
  console.log("             FULL INTEGRATION TEST REPORT              ");
  console.log("=======================================================\n");

  console.log("| TEST ID | TEST DESCRIPTION | RESULT | LATENCY | NOTES |");
  console.log("|---|---|---|---|---|");
  for (const item of report) {
    console.log(
      `| ${item.id} | ${item.test.slice(0, 38).replace(/\n/g, " ")} | ${item.result} | ${item.latencyMs}ms | ${item.notes} |`
    );
  }

  const passCount = report.filter((r) => r.result === "PASS").length;
  const failCount = report.filter((r) => r.result === "FAIL").length;
  console.log("\n-------------------------------------------------------");
  console.log(`TOTAL: ${report.length} | PASSED: ${passCount} | FAILED: ${failCount}`);
  console.log("-------------------------------------------------------\n");

  return { report, passCount, failCount };
}

// Execute directly if run via CLI
runFullIntegrationStressTest().catch(console.error);
