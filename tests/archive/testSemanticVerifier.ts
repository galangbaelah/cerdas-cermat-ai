/**
 * CERDAS CERMAT AI — SEMANTIC VERIFIER TEST SUITE (Patch #13)
 * Location: server/testSemanticVerifier.ts
 *
 * Validates the 18 minimum semantic verification and context reasoning tests.
 */

import { verifyAnswer, SemanticVerificationInput, SemanticVerificationResult } from "../../server/semanticVerifier";

interface TestCase {
  id: string;
  description: string;
  input: SemanticVerificationInput;
  validate: (result: SemanticVerificationResult) => boolean;
  expectedStatus: string;
}

const TEST_CASES: TestCase[] = [
  // TEST 01: 6.5 vs 13/2 => SEMANTIC_EQUIVALENT
  {
    id: "TEST_01",
    description: "6.5 vs 13/2 => SEMANTIC_EQUIVALENT",
    input: {
      question: "2,75 × 4 − 3,6 ÷ 0,6 + 1,5",
      answer: "13/2",
      expected: "6.5",
    },
    validate: (res) => res.status === "SEMANTIC_EQUIVALENT" && res.equivalent === true,
    expectedStatus: "SEMANTIC_EQUIVALENT",
  },

  // TEST 02: 6,5 vs 13/2 => SEMANTIC_EQUIVALENT
  {
    id: "TEST_02",
    description: "6,5 vs 13/2 => SEMANTIC_EQUIVALENT",
    input: {
      question: "Hitung hasil operasi pecahan",
      answer: "6,5",
      expected: "13/2",
    },
    validate: (res) => res.status === "SEMANTIC_EQUIVALENT" && res.equivalent === true,
    expectedStatus: "SEMANTIC_EQUIVALENT",
  },

  // TEST 03: B. Canberra vs Canberra => FORMAT_EQUIVALENT
  {
    id: "TEST_03",
    description: "B. Canberra vs Canberra => FORMAT_EQUIVALENT",
    input: {
      question: "Ibukota Australia:\nA. Sydney\nB. Canberra\nC. Melbourne\nD. Brisbane",
      answer: "Canberra",
      expected: "B. Canberra",
    },
    validate: (res) => res.status === "FORMAT_EQUIVALENT" && res.equivalent === true,
    expectedStatus: "FORMAT_EQUIVALENT",
  },

  // TEST 04: A, B, D vs D, A, B => SEMANTIC_EQUIVALENT
  {
    id: "TEST_04",
    description: "A, B, D vs D, A, B => SEMANTIC_EQUIVALENT",
    input: {
      question: "Pilih 3 tokoh kemerdekaan",
      answer: "A, B, D",
      expected: "D, A, B",
    },
    validate: (res) => res.status === "SEMANTIC_EQUIVALENT" && res.equivalent === true,
    expectedStatus: "SEMANTIC_EQUIVALENT",
  },

  // TEST 05: A, B vs A, B, D => CONFLICT
  {
    id: "TEST_05",
    description: "A, B vs A, B, D => CONFLICT (Cardinality mismatch)",
    input: {
      question: "Pilih 3 tokoh kemerdekaan",
      answer: "A, B",
      expected: "A, B, D",
    },
    validate: (res) => res.status === "CONFLICT" && res.equivalent === false,
    expectedStatus: "CONFLICT",
  },

  // TEST 06: 5x + 8 = 3x + 34, answer 13 => correct
  {
    id: "TEST_06",
    description: "5x + 8 = 3x + 34, answer 13 => correct",
    input: {
      question: "5x + 8 = 3x + 34. Berapakah x?",
      answer: "13",
    },
    validate: (res) => (res.status === "EXACT" || res.status === "SEMANTIC_EQUIVALENT") && res.equivalent === true,
    expectedStatus: "EXACT / SEMANTIC_EQUIVALENT",
  },

  // TEST 07: 5x + 8 = 3x + 34, answer 1/4 => CONFLICT
  {
    id: "TEST_07",
    description: "5x + 8 = 3x + 34, answer 1/4 => CONFLICT",
    input: {
      question: "5x + 8 = 3x + 34. Berapakah x?",
      answer: "1/4",
    },
    validate: (res) => res.status === "CONFLICT" && res.equivalent === false,
    expectedStatus: "CONFLICT",
  },

  // TEST 08: 'apa bahasa Inggrisnya cat?' answer 'paint' => correct
  {
    id: "TEST_08",
    description: "apa bahasa Inggrisnya cat? answer 'paint' => correct",
    input: {
      question: "apa bahasa Inggrisnya cat?",
      answer: "paint",
    },
    validate: (res) => (res.status === "SEMANTIC_EQUIVALENT" || res.status === "EXACT") && res.equivalent === true,
    expectedStatus: "SEMANTIC_EQUIVALENT / EXACT",
  },

  // TEST 09: 'apa bahasa Inggrisnya cat?' answer 'kucing' => CONFLICT
  {
    id: "TEST_09",
    description: "apa bahasa Inggrisnya cat? answer 'kucing' => CONFLICT",
    input: {
      question: "apa bahasa Inggrisnya cat?",
      answer: "kucing",
    },
    validate: (res) => res.status === "CONFLICT" && res.equivalent === false,
    expectedStatus: "CONFLICT",
  },

  // TEST 10: 'apa bahasa Indonesianya main?' answer 'utama' => correct for adjective context
  {
    id: "TEST_10",
    description: "apa bahasa Indonesianya main? answer 'utama' => correct",
    input: {
      question: "apa bahasa Indonesianya main?",
      answer: "utama",
    },
    validate: (res) => (res.status === "SEMANTIC_EQUIVALENT" || res.status === "EXACT") && res.equivalent === true,
    expectedStatus: "SEMANTIC_EQUIVALENT",
  },

  // TEST 11: riddle 'punya banyak gigi tapi tidak bisa menggigit' answer 'sisir' => correct
  {
    id: "TEST_11",
    description: "riddle 'punya banyak gigi tapi tidak bisa menggigit' answer 'sisir' => correct",
    input: {
      question: "Apa yang punya banyak gigi tapi tidak bisa menggigit?",
      answer: "sisir",
      category: "TEBAK-TEBAKAN",
    },
    validate: (res) => (res.status === "SEMANTIC_EQUIVALENT" || res.status === "EXACT") && res.equivalent === true,
    expectedStatus: "SEMANTIC_EQUIVALENT",
  },

  // TEST 12: same riddle answer 'gigi' => conflict/unknown, never automatic pass
  {
    id: "TEST_12",
    description: "same riddle answer 'gigi' => CONFLICT / UNKNOWN",
    input: {
      question: "Apa yang punya banyak gigi tapi tidak bisa menggigit?",
      answer: "gigi",
      category: "TEBAK-TEBAKAN",
    },
    validate: (res) => (res.status === "CONFLICT" || res.status === "UNKNOWN") && res.equivalent === false,
    expectedStatus: "CONFLICT",
  },

  // TEST 13: negation mammal question, C. Buaya => correct
  {
    id: "TEST_13",
    description: "negation mammal question, C. Buaya => correct",
    input: {
      question: "Yang TIDAK termasuk mamalia:\nA. Kucing\nB. Paus\nC. Buaya\nD. Sapi",
      answer: "C. Buaya",
    },
    validate: (res) => (res.status === "EXACT" || res.status === "FORMAT_EQUIVALENT" || res.status === "SEMANTIC_EQUIVALENT") && res.equivalent === true,
    expectedStatus: "EQUIVALENT",
  },

  // TEST 14: negation mammal question, A. Kucing => conflict
  {
    id: "TEST_14",
    description: "negation mammal question, A. Kucing => CONFLICT",
    input: {
      question: "Yang TIDAK termasuk mamalia:\nA. Kucing\nB. Paus\nC. Buaya\nD. Sapi",
      answer: "A. Kucing",
    },
    validate: (res) => res.status === "CONFLICT" && res.equivalent === false,
    expectedStatus: "CONFLICT",
  },

  // TEST 15: historical president: 'Soekarno' vs 'Ir. Soekarno' => equivalent
  {
    id: "TEST_15",
    description: "historical president: 'Soekarno' vs 'Ir. Soekarno' => equivalent",
    input: {
      question: "Siapa presiden pertama Indonesia?",
      answer: "Soekarno",
      expected: "Ir. Soekarno",
    },
    validate: (res) => (res.status === "SEMANTIC_EQUIVALENT" || res.status === "FORMAT_EQUIVALENT") && res.equivalent === true,
    expectedStatus: "SEMANTIC_EQUIVALENT",
  },

  // TEST 16: unrelated entity: 'Soekarno' vs 'Jakarta' => conflict
  {
    id: "TEST_16",
    description: "unrelated entity: 'Soekarno' vs 'Jakarta' => CONFLICT",
    input: {
      question: "Siapa presiden pertama Indonesia?",
      answer: "Soekarno",
      expected: "Jakarta",
    },
    validate: (res) => res.status === "CONFLICT" && res.equivalent === false,
    expectedStatus: "CONFLICT",
  },

  // TEST 17: unknown ambiguous synonym => UNKNOWN
  {
    id: "TEST_17",
    description: "unknown ambiguous synonym => UNKNOWN",
    input: {
      question: "Apa nama konsep ini?",
      answer: "xyz123_arbitrary_term",
      expected: "abc987_other_term",
    },
    validate: (res) => res.status === "UNKNOWN" && res.equivalent === false && res.confidence <= 60,
    expectedStatus: "UNKNOWN",
  },

  // TEST 18: future unresolved event => UNKNOWN / suppressed
  {
    id: "TEST_18",
    description: "future unresolved event => UNKNOWN / suppressed",
    input: {
      question: "Siapa juara Piala Dunia 2026?",
      answer: "Brasil",
    },
    validate: (res) => res.status === "UNKNOWN" && res.equivalent === false,
    expectedStatus: "UNKNOWN",
  },

  // TEST 19: biological specificity: 'Klorofil a' vs 'Klorofil' in photosynthesis context => SEMANTIC_EQUIVALENT
  {
    id: "TEST_19",
    description: "biological specificity: 'Klorofil a' vs 'Klorofil' => SEMANTIC_EQUIVALENT",
    input: {
      question: "Pigmen hijau pada tumbuhan yang berperan utama menyerap energi cahaya dalam fotosintesis adalah?",
      answer: "Klorofil a",
      expected: "Klorofil",
    },
    validate: (res) => res.status === "SEMANTIC_EQUIVALENT" && res.equivalent === true,
    expectedStatus: "SEMANTIC_EQUIVALENT",
  },

  // TEST 20: biological anti-conflation: 'Klorofil a' vs 'Klorofil b' => CONFLICT
  {
    id: "TEST_20",
    description: "biological anti-conflation: 'Klorofil a' vs 'Klorofil b' => CONFLICT",
    input: {
      question: "Sebutkan pigmen fotosintesis pelengkap yang menyerap cahaya pada panjang gelombang berbeda!",
      answer: "Klorofil a",
      expected: "Klorofil b",
    },
    validate: (res) => res.status === "CONFLICT" && res.equivalent === false,
    expectedStatus: "CONFLICT",
  },

  // TEST 21: compound slash synonym: 'Ptialin/amilase' vs 'ptialin' => SEMANTIC_EQUIVALENT
  {
    id: "TEST_21",
    description: "compound slash synonym: 'Ptialin/amilase' vs 'ptialin' => SEMANTIC_EQUIVALENT",
    input: {
      question: "Enzim pada air liur yang mengubah amilum menjadi maltosa adalah?",
      answer: "ptialin/amilase",
      expected: "ptialin",
    },
    validate: (res) => res.status === "SEMANTIC_EQUIVALENT" && res.equivalent === true,
    expectedStatus: "SEMANTIC_EQUIVALENT",
  },

  // TEST 22: compound slash synonym: 'Ptialin/amilase' vs 'amilase' => SEMANTIC_EQUIVALENT
  {
    id: "TEST_22",
    description: "compound slash synonym: 'Ptialin/amilase' vs 'amilase' => SEMANTIC_EQUIVALENT",
    input: {
      question: "Enzim pada air liur yang mengubah amilum menjadi maltosa adalah?",
      answer: "ptialin/amilase",
      expected: "amilase",
    },
    validate: (res) => res.status === "SEMANTIC_EQUIVALENT" && res.equivalent === true,
    expectedStatus: "SEMANTIC_EQUIVALENT",
  },

  // TEST 23: compound anti-conflation: 'Mitosis/meiosis' vs 'mitosis' => CONFLICT
  {
    id: "TEST_23",
    description: "compound anti-conflation: 'Mitosis/meiosis' vs 'mitosis' => CONFLICT",
    input: {
      question: "Pembelahan sel somatik disebut?",
      answer: "Mitosis/meiosis",
      expected: "mitosis",
    },
    validate: (res) => res.status === "CONFLICT" && res.equivalent === false,
    expectedStatus: "CONFLICT",
  },

  // TEST 24: chemical vitamin synonym: 'Asam askorbat' vs 'Vitamin C' => SEMANTIC_EQUIVALENT
  {
    id: "TEST_24",
    description: "chemical vitamin synonym: 'Asam askorbat' vs 'Vitamin C' => SEMANTIC_EQUIVALENT",
    input: {
      question: "Vitamin yang mencegah skorbut adalah?",
      answer: "Asam askorbat",
      expected: "Vitamin C",
    },
    validate: (res) => res.status === "SEMANTIC_EQUIVALENT" && res.equivalent === true,
    expectedStatus: "SEMANTIC_EQUIVALENT",
  },

  // TEST 25: biological confusable enzymes: 'Amilase' vs 'Lipase' => CONFLICT
  {
    id: "TEST_25",
    description: "biological anti-conflation: 'Amilase' vs 'Lipase' => CONFLICT",
    input: {
      question: "Enzim pencernaan pemecah amilum adalah?",
      answer: "Lipase",
      expected: "Amilase",
    },
    validate: (res) => res.status === "CONFLICT" && res.equivalent === false,
    expectedStatus: "CONFLICT",
  },
];

export async function runSemanticVerifierTests() {
  console.log("========================================");
  console.log("RUNNING SEMANTIC VERIFIER TESTS (Patch #13)");
  console.log(`Total tests: ${TEST_CASES.length}`);
  console.log("========================================");

  let passed = 0;
  let failed = 0;
  let totalLatency = 0;

  for (const tc of TEST_CASES) {
    const tStart = performance.now();
    const res = verifyAnswer(tc.input);
    const latency = performance.now() - tStart;
    totalLatency += latency;

    const ok = tc.validate(res);
    if (ok) {
      passed++;
      console.log(`✅ [PASS] ${tc.id}: ${tc.description} (${latency.toFixed(2)}ms) -> status: ${res.status}`);
    } else {
      failed++;
      console.log(`❌ [FAIL] ${tc.id}: ${tc.description} (${latency.toFixed(2)}ms) -> got status: ${res.status}, equivalent: ${res.equivalent}, reason: ${res.reason}`);
    }
  }

  const avgLatency = (totalLatency / TEST_CASES.length).toFixed(3);
  console.log("----------------------------------------");
  console.log(`Verifier Tests Finished: ${passed} passed, ${failed} failed.`);
  console.log(`Average Verifier Latency: ${avgLatency} ms`);
  console.log("----------------------------------------");

  if (failed > 0) {
    throw new Error(`Semantic Verifier tests failed: ${failed} failed.`);
  }

  return { passed, failed, avgLatency };
}

// If invoked directly
if (process.argv[1]?.endsWith("testSemanticVerifier.ts")) {
  runSemanticVerifierTests()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
