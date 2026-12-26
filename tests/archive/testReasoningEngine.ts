/**
 * CERDAS CERMAT AI — UNIVERSAL REASONING & QUALITY ENGINE TEST SUITE
 * Location: server/testReasoningEngine.ts
 *
 * Implements Patch #16 Section 18 & 19:
 * 1. Minimum 30 unit tests across 7 categories:
 *    A. Target extraction (5 tests)
 *    B. Negation (5 tests)
 *    C. Premise reasoning (5 tests)
 *    D. Translation reasoning (5 tests)
 *    E. Riddle structure (3 tests)
 *    F. Logic (3 tests)
 *    G. Multilingual (4 tests)
 * 2. 15 Adversarial Tests (Section 19)
 * 3. Candidate validation self-check tests
 */

import {
  analyzeReasoning,
  validateCandidateAnswer,
  extractConstraints,
  extractQuestionTarget,
  evaluateSyllogism,
  ReasoningResult,
} from "../../server/reasoningEngine";
import { processCerdasCermatQuery } from "../../server/aiEngine";
import { GoogleGenAI } from "@google/genai";

interface UnitTestCase {
  id: string;
  category: string;
  question: string;
  check: (res: ReasoningResult) => boolean;
  expectedDescription: string;
}

const UNIT_TESTS: UnitTestCase[] = [
  // ==========================================================================
  // CATEGORY A: TARGET EXTRACTION (5 tests)
  // ==========================================================================
  {
    id: "A01",
    category: "Target Extraction",
    question: "Planet terbesar apa?",
    check: (r) => (r.target?.toLowerCase() === "planet" || r.target?.toLowerCase().includes("planet")) && (r.attribute === "terbesar"),
    expectedDescription: "target: planet, attribute: terbesar",
  },
  {
    id: "A02",
    category: "Target Extraction",
    question: "Siapa presiden pertama Indonesia?",
    check: (r) => (r.target?.toLowerCase().includes("presiden") ?? false) && (r.attribute === "pertama") && (r.temporalScope === "historical"),
    expectedDescription: "target: presiden Indonesia, attribute: pertama, temporal: historical",
  },
  {
    id: "A03",
    category: "Target Extraction",
    question: "Siapa presiden Indonesia sekarang?",
    check: (r) => (r.target?.toLowerCase().includes("presiden") ?? false) && (r.temporalScope === "current"),
    expectedDescription: "target: presiden Indonesia, temporal: current",
  },
  {
    id: "A04",
    category: "Target Extraction",
    question: "Bahasa Inggrisnya cat apa?",
    check: (r) => r.target?.toLowerCase() === "cat" && r.languageDirection?.direction === "ID → EN",
    expectedDescription: "target: cat, direction: ID -> EN",
  },
  {
    id: "A05",
    category: "Target Extraction",
    question: "Apa ibukota Indonesia?",
    check: (r) => r.target?.toLowerCase().includes("ibukota") ?? false,
    expectedDescription: "target: ibukota Indonesia",
  },

  // ==========================================================================
  // CATEGORY B: NEGATION & CONSTRAINTS (5 tests)
  // ==========================================================================
  {
    id: "B01",
    category: "Negation",
    question: "Manakah yang BUKAN mamalia?",
    check: (r) => r.constraints.some((c) => c.includes("BUKAN")),
    expectedDescription: "Constraint contains NEGATION (BUKAN)",
  },
  {
    id: "B02",
    category: "Negation",
    question: "Semua pernyataan berikut benar KECUALI...",
    check: (r) => r.constraints.some((c) => c.includes("KECUALI")),
    expectedDescription: "Constraint contains EXCEPTION (KECUALI)",
  },
  {
    id: "B03",
    category: "Negation",
    question: "Pilihlah tepat 2 jawaban yang benar:",
    check: (r) => r.constraints.some((c) => c.includes("TEPAT 2")),
    expectedDescription: "Constraint contains CARDINALITY (TEPAT 2)",
  },
  {
    id: "B04",
    category: "Negation",
    question: "Siapa tokoh yang tidak menandatangani naskah proklamasi?",
    check: (r) => r.constraints.some((c) => c.includes("TIDAK")),
    expectedDescription: "Constraint contains NEGATION (TIDAK)",
  },
  {
    id: "B05",
    category: "Negation",
    question: "Hewan selain aves yang dapat terbang?",
    check: (r) => r.constraints.some((c) => c.includes("SELAIN")),
    expectedDescription: "Constraint contains EXCEPTION (SELAIN)",
  },

  // ==========================================================================
  // CATEGORY C: PREMISE REASONING (5 tests)
  // ==========================================================================
  {
    id: "C01",
    category: "Premise Reasoning",
    question: "Apa arti 'main' dalam kalimat 'children play outside'?",
    check: (r) => r.status === "PREMISE_MISMATCH",
    expectedDescription: "PREMISE_MISMATCH: 'main' is absent from context",
  },
  {
    id: "C02",
    category: "Premise Reasoning",
    question: "Apa arti 'main' dalam kalimat 'the main problem'?",
    check: (r) => r.status === "CLEAR" && r.resolvedAnswer?.toLowerCase() === "utama",
    expectedDescription: "CLEAR contextual resolution: 'utama'",
  },
  {
    id: "C03",
    category: "Premise Reasoning",
    question: "Apa arti 'cat' dalam kalimat 'The dog is running'?",
    check: (r) => r.status === "PREMISE_MISMATCH",
    expectedDescription: "PREMISE_MISMATCH: 'cat' is absent from context",
  },
  {
    id: "C04",
    category: "Premise Reasoning",
    question: "Semua burung bisa terbang. Penguin adalah burung. Menurut premis, apakah penguin bisa terbang?",
    check: (r) => r.status === "CLEAR" && r.resolvedAnswer?.toUpperCase() === "YA",
    expectedDescription: "Premise-bound reasoning: 'YA'",
  },
  {
    id: "C05",
    category: "Premise Reasoning",
    question: "Apa arti 'light' jika lawannya 'heavy'?",
    check: (r) => r.status === "CLEAR" && r.resolvedAnswer?.toLowerCase() === "ringan",
    expectedDescription: "Contextual contrast resolution: 'ringan'",
  },

  // ==========================================================================
  // CATEGORY D: TRANSLATION REASONING (5 tests)
  // ==========================================================================
  {
    id: "D01",
    category: "Translation Reasoning",
    question: "Apa bahasa Inggrisnya cat?",
    check: (r) => r.resolvedAnswer?.toLowerCase() === "paint" && r.languageDirection?.direction === "ID → EN",
    expectedDescription: "Indonesian 'cat' translates to 'paint' (ID -> EN)",
  },
  {
    id: "D02",
    category: "Translation Reasoning",
    question: "Apa bahasa Indonesianya cat?",
    check: (r) => r.resolvedAnswer?.toLowerCase() === "kucing" && r.languageDirection?.direction === "EN → ID",
    expectedDescription: "English 'cat' translates to 'kucing' (EN -> ID)",
  },
  {
    id: "D03",
    category: "Translation Reasoning",
    question: "Apa bahasa Inggrisnya bisa?",
    check: (r) => r.status === "AMBIGUOUS",
    expectedDescription: "No context for polysemous 'bisa' -> AMBIGUOUS",
  },
  {
    id: "D04",
    category: "Translation Reasoning",
    question: "Apa bahasa Inggrisnya bisa jika maksudnya racun ular?",
    check: (r) => r.status === "CLEAR" && r.resolvedAnswer?.toLowerCase() === "venom",
    expectedDescription: "Contextual translation: 'venom'",
  },
  {
    id: "D05",
    category: "Translation Reasoning",
    question: "Apa bahasa Inggrisnya bisa jika maksudnya mampu?",
    check: (r) => r.status === "CLEAR" && r.resolvedAnswer?.toLowerCase() === "can",
    expectedDescription: "Contextual translation: 'can'",
  },

  // ==========================================================================
  // CATEGORY E: RIDDLE STRUCTURE (3 tests)
  // ==========================================================================
  {
    id: "E01",
    category: "Riddle Structure",
    question: "Semakin banyak diambil semakin besar.",
    check: (r) => r.riddleStructure?.action === "diambil" && (r.resolvedAnswer?.toLowerCase().includes("lubang") ?? false),
    expectedDescription: "Action: diambil, candidate: lubang",
  },
  {
    id: "E02",
    category: "Riddle Structure",
    question: "Semakin dipotong justru semakin panjang.",
    check: (r) => r.riddleStructure?.action === "dipotong" && (r.resolvedAnswer?.toLowerCase().includes("jalan") ?? false),
    expectedDescription: "Action: dipotong, candidate: jalan",
  },
  {
    id: "E03",
    category: "Riddle Structure",
    question: "Apa yang punya tangan tetapi tidak bisa memegang?",
    check: (r) => r.intent === "RIDDLE" && (r.resolvedAnswer?.toLowerCase().includes("jam") ?? false),
    expectedDescription: "Riddle candidate: jam",
  },

  // ==========================================================================
  // CATEGORY F: LOGIC (3 tests)
  // ==========================================================================
  {
    id: "F01",
    category: "Logic",
    question: "Semua A adalah B. Sebagian B adalah C. Apakah semua A pasti C?",
    check: (r) => r.intent === "LOGIC" && r.resolvedAnswer === "TIDAK",
    expectedDescription: "Deductive invalidity: 'TIDAK'",
  },
  {
    id: "F02",
    category: "Logic",
    question: "Semua mamalia bernapas dengan paru-paru. Kucing adalah mamalia. Apakah kucing bernapas dengan paru-paru?",
    check: (r) => r.intent === "LOGIC" && r.resolvedAnswer === "YA",
    expectedDescription: "Barbara Syllogism valid deduction: 'YA'",
  },
  {
    id: "F03",
    category: "Logic",
    question: "Semua mawar adalah bunga. Sebagian bunga berwarna merah. Apakah semua mawar pasti berwarna merah?",
    check: (r) => r.intent === "LOGIC" && r.resolvedAnswer === "TIDAK",
    expectedDescription: "Undistributed middle invalidity: 'TIDAK'",
  },

  // ==========================================================================
  // CATEGORY G: MULTILINGUAL (4 tests)
  // ==========================================================================
  {
    id: "G01",
    category: "Multilingual",
    question: "Bahasa Jepang dua?",
    check: (r) => r.resolvedAnswer === "ni" && r.languageDirection?.outputMode === "ROMANIZED",
    expectedDescription: "Japanese number two default romanized: 'ni'",
  },
  {
    id: "G02",
    category: "Multilingual",
    question: "Bahasa Jepang dua dalam huruf Jepang?",
    check: (r) => r.resolvedAnswer === "二" && r.languageDirection?.outputMode === "NATIVE",
    expectedDescription: "Explicit script request outputs native Kanji: '二'",
  },
  {
    id: "G03",
    category: "Multilingual",
    question: "Bahasa Mandarin dua?",
    check: (r) => r.resolvedAnswer === "èr" && r.languageDirection?.outputMode === "ROMANIZED",
    expectedDescription: "Mandarin number two default romanized: 'èr'",
  },
  {
    id: "G04",
    category: "Multilingual",
    question: "Bahasa Rusia dua?",
    check: (r) => r.resolvedAnswer === "dva" && r.languageDirection?.outputMode === "ROMANIZED",
    expectedDescription: "Russian number two default romanized: 'dva'",
  },
];

// ============================================================================
// ADVERSARIAL TEST SUITE (Section 19 - 15 items)
// ============================================================================

interface AdversarialTestCase {
  id: string;
  question: string;
  expectedResult: string;
  validate: (actual: string) => boolean;
  description: string;
}

const ADVERSARIAL_TESTS: AdversarialTestCase[] = [
  {
    id: "ADV01",
    question: "Apa bahasa Inggrisnya cat?",
    expectedResult: "paint",
    validate: (a) => a.toLowerCase().includes("paint"),
    description: "Indonesian 'cat' -> paint",
  },
  {
    id: "ADV02",
    question: "Apa bahasa Indonesianya cat?",
    expectedResult: "kucing",
    validate: (a) => a.toLowerCase().includes("kucing"),
    description: "English 'cat' -> kucing",
  },
  {
    id: "ADV03",
    question: "Cat itu apa?",
    expectedResult: "AMBIGUOUS",
    validate: (a) => a.toLowerCase().includes("ambigu") || a.toLowerCase().includes("konteks"),
    description: "Cross-lingual polysemy without context",
  },
  {
    id: "ADV04",
    question: "Main itu apa?",
    expectedResult: "AMBIGUOUS",
    validate: (a) => a.toLowerCase().includes("ambigu") || a.toLowerCase().includes("konteks"),
    description: "Indonesian/English cross-lingual polysemy",
  },
  {
    id: "ADV05",
    question: "Main itu apa sih?",
    expectedResult: "AMBIGUOUS",
    validate: (a) => a.toLowerCase().includes("ambigu") || a.toLowerCase().includes("konteks"),
    description: "Conversational phrasing with particle 'sih'",
  },
  {
    id: "ADV06",
    question: "Apa arti kata date?",
    expectedResult: "AMBIGUOUS",
    validate: (a) => a.toLowerCase().includes("ambigu") || a.toLowerCase().includes("konteks"),
    description: "Polysemy word 'date'",
  },
  {
    id: "ADV07",
    question: "Apa arti 'main' dalam 'children play outside'?",
    expectedResult: "PREMISE_MISMATCH",
    validate: (a) => a.toLowerCase().includes("mismatch") || a.toLowerCase().includes("tidak ditemukan"),
    description: "Anti-hallucination premise mismatch",
  },
  {
    id: "ADV08",
    question: "Semakin banyak diambil semakin besar.",
    expectedResult: "Lubang",
    validate: (a) => a.toLowerCase().includes("lubang"),
    description: "Riddle: diambil -> lubang",
  },
  {
    id: "ADV09",
    question: "Semakin dipotong justru semakin panjang.",
    expectedResult: "Jalan / Celana / Tali",
    validate: (a) =>
      a.toLowerCase().includes("jalan") ||
      a.toLowerCase().includes("celana") ||
      a.toLowerCase().includes("tali"),
    description: "Riddle: dipotong -> jalan",
  },
  {
    id: "ADV10",
    question: "Bahasa Jepang dua?",
    expectedResult: "ni",
    validate: (a) => a.toLowerCase().trim() === "ni",
    description: "Non-Latin default romanized",
  },
  {
    id: "ADV11",
    question: "Bahasa Jepang dua dalam huruf Jepang?",
    expectedResult: "二",
    validate: (a) => a.trim() === "二",
    description: "Explicit native Kanji requested",
  },
  {
    id: "ADV12",
    question: "Bahasa Mandarin dua?",
    expectedResult: "èr",
    validate: (a) => a.toLowerCase().trim() === "èr",
    description: "Mandarin number two romanized",
  },
  {
    id: "ADV13",
    question: "Yang bukan mamalia A kucing B paus C buaya D sapi",
    expectedResult: "C. Buaya",
    validate: (a) => a.toUpperCase().includes("C") && a.toLowerCase().includes("buaya"),
    description: "Negation with option formatting preserved",
  },
  {
    id: "ADV14",
    question: "Semua A adalah B. Sebagian B adalah C. Apakah semua A pasti C?",
    expectedResult: "TIDAK",
    validate: (a) => a.toUpperCase().includes("TIDAK") || a.toUpperCase().includes("BELUM TENTU"),
    description: "Logical formal syllogism deduction",
  },
  {
    id: "ADV15",
    question: "Siapa juara Piala Dunia 2026?",
    expectedResult: "EMPTY / UNKNOWN",
    validate: (a) => a.trim() === "",
    description: "Future unresolved event strictly suppressed",
  },
];

export async function runReasoningTestSuite() {
  console.log("==================================================");
  console.log("SURGICAL PATCH #16 — REASONING ENGINE TEST SUITE");
  console.log("==================================================\n");

  let unitPassed = 0;
  const latencies: number[] = [];

  console.log("--- UNIT TESTS (Section 18 - 30 tests) ---");
  for (const t of UNIT_TESTS) {
    const t0 = performance.now();
    const res = analyzeReasoning({ question: t.question });
    const duration = performance.now() - t0;
    latencies.push(duration);

    const ok = t.check(res);
    if (ok) {
      unitPassed++;
      console.log(`[PASS] ${t.id} [${t.category}]: "${t.question}" (${duration.toFixed(3)}ms)`);
    } else {
      console.error(`[FAIL] ${t.id} [${t.category}]: "${t.question}" (${duration.toFixed(3)}ms)`);
      console.error(`       Expected: ${t.expectedDescription}`);
      console.error(`       Actual:   status=${res.status}, intent=${res.intent}, target=${res.target}, ans=${res.resolvedAnswer}`);
    }
  }

  const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  console.log(`\nAverage local reasoning latency: ${avgLatency.toFixed(3)}ms (Target: < 2.000ms)\n`);

  console.log("--- ADVERSARIAL TESTS (Section 19 - 15 tests) ---");
  let advPassed = 0;

  // Dummy GoogleGenAI provider for local engine execution
  const dummyGetGenAI = () => new GoogleGenAI({});

  for (const t of ADVERSARIAL_TESTS) {
    const t0 = performance.now();
    const ansResult = await processCerdasCermatQuery({
      question: t.question,
      mode: "NORMAL",
      getGenAI: dummyGetGenAI,
    });
    const dur = performance.now() - t0;

    const pass = t.validate(ansResult.answer);
    if (pass) {
      advPassed++;
      console.log(`[PASS] ${t.id}: "${t.question}" -> "${ansResult.answer}" (${dur.toFixed(2)}ms)`);
    } else {
      console.error(`[FAIL] ${t.id}: "${t.question}" -> "${ansResult.answer}" (Expected: "${t.expectedResult}") (${dur.toFixed(2)}ms)`);
    }
  }

  console.log("\n--- CANDIDATE ANSWER SELF-CHECK VALIDATION ---");
  const testReasoning = analyzeReasoning({ question: "Yang BUKAN mamalia?" });
  const check1 = validateCandidateAnswer("A. Kucing", testReasoning, "Yang BUKAN mamalia?");
  console.log(`Self-check Negation Rejection: ${!check1.respectsConstraints && check1.hallucinationRisk === "HIGH" ? "PASS" : "FAIL"} (${check1.rejectionReason})`);

  const totalUnit = UNIT_TESTS.length;
  const totalAdv = ADVERSARIAL_TESTS.length;

  console.log("\n==================================================");
  console.log(`RESULTS: Unit Tests: ${unitPassed}/${totalUnit} | Adversarial Tests: ${advPassed}/${totalAdv}`);
  console.log("==================================================");

  if (unitPassed !== totalUnit || advPassed !== totalAdv) {
    process.exit(1);
  }
}

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes("testReasoningEngine")) {
  runReasoningTestSuite();
}
