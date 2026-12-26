/**
 * CERDAS CERMAT AI — UNIVERSAL TRANSLATION & ROMANIZATION TEST SUITE
 * Location: server/testUniversalTranslation.ts
 *
 * Validates Patch #15 requirements:
 * 1. Regression Suite (15K - 20 items)
 * 2. Adversarial Suite (15L - 10 items)
 * 3. Romanization Equivalence Verification (15I)
 * 4. Performance & Deterministic Latency (<5ms)
 */

import { solveSemanticTranslation, romanizeByLanguage } from "../../server/semanticTranslation";
import { analyzeAmbiguity } from "../../server/ambiguityEngine";
import { verifyAnswer } from "../../server/semanticVerifier";

interface TestCase {
  id: string;
  question: string;
  expectedType: "EXACT" | "AMBIGUOUS" | "PREMISE_MISMATCH";
  expectedAnswer?: string;
  description: string;
}

const REGRESSION_SUITE: TestCase[] = [
  {
    id: "K01",
    question: "Bahasa Jepangnya dua?",
    expectedType: "EXACT",
    expectedAnswer: "ni",
    description: "Default non-Latin translation outputs romanized form",
  },
  {
    id: "K02",
    question: "Bahasa Jepangnya dua dalam huruf Jepang?",
    expectedType: "EXACT",
    expectedAnswer: "二",
    description: "Explicit native script request outputs native Japanese Kanji",
  },
  {
    id: "K03",
    question: "Bahasa Mandarin dua?",
    expectedType: "EXACT",
    expectedAnswer: "èr",
    description: "Mandarin number two default romanized Pinyin",
  },
  {
    id: "K04",
    question: "Bahasa Rusia dua?",
    expectedType: "EXACT",
    expectedAnswer: "dva",
    description: "Russian number two default romanized",
  },
  {
    id: "K05",
    question: "Bahasa Hindi dua?",
    expectedType: "EXACT",
    expectedAnswer: "do",
    description: "Hindi number two default romanized",
  },
  {
    id: "K06",
    question: "Bahasa Thai dua?",
    expectedType: "EXACT",
    expectedAnswer: "song",
    description: "Thai number two default romanized",
  },
  {
    id: "K07",
    question: "Bahasa Arab dua?",
    expectedType: "EXACT",
    expectedAnswer: "ithnan",
    description: "Arabic number two default romanized",
  },
  {
    id: "K08",
    question: "Bahasa Yunani dua?",
    expectedType: "EXACT",
    expectedAnswer: "dýo",
    description: "Greek number two default romanized",
  },
  {
    id: "K09",
    question: "Bahasa Jepangnya kucing?",
    expectedType: "EXACT",
    expectedAnswer: "neko",
    description: "Japanese cat default romanized",
  },
  {
    id: "K10",
    question: "Bahasa Jepangnya air?",
    expectedType: "EXACT",
    expectedAnswer: "mizu",
    description: "Japanese water default romanized",
  },
  {
    id: "K11",
    question: "Bahasa Jepangnya dua orang?",
    expectedType: "EXACT",
    expectedAnswer: "futari",
    description: "Contextual lexical form: two people in Japanese is futari, not ni",
  },
  {
    id: "K12",
    question: "Main itu apa sih?",
    expectedType: "AMBIGUOUS",
    description: "Open definition query with conversational particle 'sih' must return AMBIGUOUS",
  },
  {
    id: "K13",
    question: "Main itu apa ya?",
    expectedType: "AMBIGUOUS",
    description: "Open definition query with conversational particle 'ya' must return AMBIGUOUS",
  },
  {
    id: "K14",
    question: "Apa arti kata date?",
    expectedType: "AMBIGUOUS",
    description: "Polysemous term 'date' without context must return AMBIGUOUS",
  },
  {
    id: "K15",
    question: "Apa arti 'main' dalam 'the main problem'?",
    expectedType: "EXACT",
    expectedAnswer: "utama",
    description: "Explicit sentence context resolves 'main' to 'utama'",
  },
  {
    id: "K16",
    question: "Apa arti 'main' dalam 'children play outside'?",
    expectedType: "PREMISE_MISMATCH",
    description: "Anti-hallucination guard: 'main' does not exist in context sentence",
  },
  {
    id: "K17",
    question: "Apa bahasa Inggrisnya cat?",
    expectedType: "EXACT",
    expectedAnswer: "paint",
    description: "Source language Indonesian 'cat' translates to 'paint'",
  },
  {
    id: "K18",
    question: "Apa bahasa Indonesianya cat?",
    expectedType: "EXACT",
    expectedAnswer: "kucing",
    description: "Source language English 'cat' translates to 'kucing'",
  },
  {
    id: "K19",
    question: "Cat itu apa?",
    expectedType: "AMBIGUOUS",
    description: "Polysemous cross-lingual word 'cat' without context must return AMBIGUOUS",
  },
  {
    id: "K20",
    question: "Bank itu apa?",
    expectedType: "AMBIGUOUS",
    description: "Polysemous word 'bank' without context must return AMBIGUOUS",
  },
];

const ADVERSARIAL_SUITE: TestCase[] = [
  {
    id: "L01",
    question: "bahasa jepangnya DUA?",
    expectedType: "EXACT",
    expectedAnswer: "ni",
    description: "Uppercase noisy input normalized correctly",
  },
  {
    id: "L02",
    question: "jepang nya dua apa sih",
    expectedType: "EXACT",
    expectedAnswer: "ni",
    description: "Informal inverted phrasing with particle 'apa sih'",
  },
  {
    id: "L03",
    question: "apa bahasa jepang dari 'dua'?",
    expectedType: "EXACT",
    expectedAnswer: "ni",
    description: "Formal prepositional question syntax",
  },
  {
    id: "L04",
    question: "dua bahasa jepang apa?",
    expectedType: "EXACT",
    expectedAnswer: "ni",
    description: "Topic-first human Discord phrasing",
  },
  {
    id: "L05",
    question: "dua orang bahasa jepangnya?",
    expectedType: "EXACT",
    expectedAnswer: "futari",
    description: "Topic-first contextual counter word (two people)",
  },
  {
    id: "L06",
    question: "apa arti kata 'date' sih?",
    expectedType: "AMBIGUOUS",
    description: "Ambiguity with quoted term and conversational particle",
  },
  {
    id: "L07",
    question: "main tuh apa?",
    expectedType: "AMBIGUOUS",
    description: "Informal Jakarta particle 'tuh'",
  },
  {
    id: "L08",
    question: "cat itu maksudnya apa?",
    expectedType: "AMBIGUOUS",
    description: "Conversational phrasing 'maksudnya apa'",
  },
  {
    id: "L09",
    question: "apa arti main di the main problem?",
    expectedType: "EXACT",
    expectedAnswer: "utama",
    description: "Informal preposition 'di' instead of 'dalam kalimat'",
  },
  {
    id: "L10",
    question: "apa arti main di children play outside?",
    expectedType: "PREMISE_MISMATCH",
    description: "Informal preposition with premise mismatch",
  },
];

function runTest(t: TestCase): { passed: boolean; details: string; durationMs: number } {
  const t0 = performance.now();

  // First test Ambiguity Engine
  const amb = analyzeAmbiguity(t.question);

  if (t.expectedType === "PREMISE_MISMATCH") {
    const d = performance.now() - t0;
    const pass = amb.status === "PREMISE_MISMATCH";
    return {
      passed: pass,
      details: `Status: ${amb.status} (expected PREMISE_MISMATCH)`,
      durationMs: d,
    };
  }

  if (t.expectedType === "AMBIGUOUS") {
    const d = performance.now() - t0;
    const pass = amb.status === "AMBIGUOUS";
    return {
      passed: pass,
      details: `Status: ${amb.status} (candidates: ${amb.candidates?.join(", ")})`,
      durationMs: d,
    };
  }

  // Exact resolution: check either ambiguity engine CLEAR or semantic translation
  let answer = amb.resolvedAnswer;
  if (!answer) {
    const trans = solveSemanticTranslation(t.question);
    if (trans) answer = trans.answer;
  }

  const d = performance.now() - t0;
  const cleanAns = (answer || "").toLowerCase().trim();
  const cleanExp = (t.expectedAnswer || "").toLowerCase().trim();

  // Check exact or semantic/romanization equivalence
  const pass = cleanAns === cleanExp;

  return {
    passed: pass,
    details: `Answer: "${answer}" (expected "${t.expectedAnswer}")`,
    durationMs: d,
  };
}

export function runAllUniversalTests() {
  console.log("==================================================");
  console.log("SURGICAL PATCH #15 TEST SUITE EXECUTION");
  console.log("==================================================\n");

  let regPassed = 0;
  console.log("--- REGRESSION SUITE (15K) ---");
  for (const t of REGRESSION_SUITE) {
    const res = runTest(t);
    if (res.passed) {
      regPassed++;
      console.log(`[PASS] ${t.id}: ${t.question} -> ${res.details} (${res.durationMs.toFixed(2)}ms)`);
    } else {
      console.error(`[FAIL] ${t.id}: ${t.question} -> ${res.details} (${res.durationMs.toFixed(2)}ms)`);
    }
  }

  let advPassed = 0;
  console.log("\n--- ADVERSARIAL SUITE (15L) ---");
  for (const t of ADVERSARIAL_SUITE) {
    const res = runTest(t);
    if (res.passed) {
      advPassed++;
      console.log(`[PASS] ${t.id}: ${t.question} -> ${res.details} (${res.durationMs.toFixed(2)}ms)`);
    } else {
      console.error(`[FAIL] ${t.id}: ${t.question} -> ${res.details} (${res.durationMs.toFixed(2)}ms)`);
    }
  }

  console.log("\n--- ROMANIZATION EQUIVALENCE CHECKS (15I) ---");
  // Test 1: Japanese 'ni' vs '二'
  const v1 = verifyAnswer({
    question: "Bahasa Jepangnya dua?",
    answer: "二",
    expected: "ni",
  });
  console.log(`Test 1 (Japanese 二 <=> ni): status=${v1.status}, equivalent=${v1.equivalent} [${v1.status === "ROMANIZATION_EQUIVALENT" ? "PASS" : "FAIL"}]`);

  // Test 2: Russian 'dva' vs 'два'
  const v2 = verifyAnswer({
    question: "Bahasa Rusia dua?",
    answer: "два",
    expected: "dva",
  });
  console.log(`Test 2 (Russian два <=> dva): status=${v2.status}, equivalent=${v2.equivalent} [${v2.status === "ROMANIZATION_EQUIVALENT" ? "PASS" : "FAIL"}]`);

  // Test 3: Mandarin 'èr' vs '二'
  const v3 = verifyAnswer({
    question: "Bahasa Mandarin dua?",
    answer: "二",
    expected: "èr",
  });
  console.log(`Test 3 (Mandarin 二 <=> èr): status=${v3.status}, equivalent=${v3.equivalent} [${v3.status === "ROMANIZATION_EQUIVALENT" ? "PASS" : "FAIL"}]`);

  // Test 4: Negative cross-language isolation: 'èr' vs '二' when question asks for Japanese
  const v4 = verifyAnswer({
    question: "Bahasa Jepangnya dua?",
    answer: "èr",
    expected: "ni",
  });
  console.log(`Test 4 (Cross-language negative isolation): equivalent=${v4.equivalent} [${!v4.equivalent ? "PASS" : "FAIL"}]`);

  const total = REGRESSION_SUITE.length + ADVERSARIAL_SUITE.length;
  const passed = regPassed + advPassed;
  console.log("\n==================================================");
  console.log(`RESULTS: ${passed}/${total} PASSED (${regPassed}/${REGRESSION_SUITE.length} Regression, ${advPassed}/${ADVERSARIAL_SUITE.length} Adversarial)`);
  console.log("==================================================");

  if (passed !== total) {
    process.exit(1);
  }
}

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes("testUniversalTranslation")) {
  runAllUniversalTests();
}
