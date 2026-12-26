/**
 * CERDAS CERMAT AI — AMBIGUITY & PREMISE GUARD v2 TEST SUITE
 * Location: server/testAmbiguityEngine.ts
 *
 * Verifies all 18 test cases specified in Surgical Patch #14:
 * A. Polysemy (1-5)
 * B. Context resolution (6-10)
 * C. Premise mismatch (11-12)
 * D. Translation direction (13-14)
 * E. Existing riddles (15-18)
 */

import { analyzeAmbiguity } from "../../server/ambiguityEngine";
import { solveRiddle } from "../../server/riddleEngine";
import { processCerdasCermatQuery } from "../../server/aiEngine";

interface TestCase {
  id: number;
  category: "Polysemy" | "Context resolution" | "Premise mismatch" | "Translation direction" | "Riddles";
  question: string;
  expectedStatus?: "AMBIGUOUS" | "CLEAR" | "PREMISE_MISMATCH";
  expectedAnswer?: string;
  validate?: (result: { status?: string; answer?: string; isRiddle?: boolean }) => boolean;
}

const TEST_CASES: TestCase[] = [
  // A. Polysemy
  {
    id: 1,
    category: "Polysemy",
    question: "Cat itu apa?",
    expectedStatus: "AMBIGUOUS",
  },
  {
    id: 2,
    category: "Polysemy",
    question: "Main itu apa?",
    expectedStatus: "AMBIGUOUS",
  },
  {
    id: 3,
    category: "Polysemy",
    question: "Bank itu apa?",
    expectedStatus: "AMBIGUOUS",
  },
  {
    id: 4,
    category: "Polysemy",
    question: "Jaguar itu apa?",
    expectedStatus: "AMBIGUOUS",
  },
  {
    id: 5,
    category: "Polysemy",
    question: "Apa bahasa Inggrisnya bisa?",
    expectedStatus: "AMBIGUOUS",
  },

  // B. Context resolution
  {
    id: 6,
    category: "Context resolution",
    question: 'Apa arti "main" dalam "the main problem"?',
    expectedStatus: "CLEAR",
    expectedAnswer: "utama",
  },
  {
    id: 7,
    category: "Context resolution",
    question: 'Apa arti "light" jika lawannya "heavy"?',
    expectedStatus: "CLEAR",
    expectedAnswer: "ringan",
  },
  {
    id: 8,
    category: "Context resolution",
    question: 'Apa bahasa Inggrisnya "cat" dalam "Saya sedang mengecat tembok"?',
    expectedStatus: "CLEAR",
    validate: (res) => {
      const a = (res.answer || "").toLowerCase();
      return a.includes("paint") || a.includes("to paint");
    },
  },
  {
    id: 9,
    category: "Context resolution",
    question: 'Apa bahasa Inggrisnya "bisa" jika maksudnya mampu?',
    expectedStatus: "CLEAR",
    expectedAnswer: "can",
  },
  {
    id: 10,
    category: "Context resolution",
    question: 'Apa bahasa Inggrisnya "bisa" jika maksudnya racun ular?',
    expectedStatus: "CLEAR",
    expectedAnswer: "venom",
  },

  // C. Premise mismatch
  {
    id: 11,
    category: "Premise mismatch",
    question: 'Apa arti "main" dalam "children play outside"?',
    expectedStatus: "PREMISE_MISMATCH",
  },
  {
    id: 12,
    category: "Premise mismatch",
    question: 'Apa arti "cat" dalam "The dog is running"?',
    expectedStatus: "PREMISE_MISMATCH",
  },

  // D. Translation direction
  {
    id: 13,
    category: "Translation direction",
    question: 'Apa bahasa Inggrisnya "cat"?',
    expectedStatus: "CLEAR",
    expectedAnswer: "paint",
  },
  {
    id: 14,
    category: "Translation direction",
    question: 'Apa bahasa Indonesianya "cat"?',
    expectedStatus: "CLEAR",
    expectedAnswer: "kucing",
  },

  // E. Existing riddles
  {
    id: 15,
    category: "Riddles",
    question: "Apa yang semakin banyak diambil semakin besar?",
    expectedAnswer: "Lubang",
    validate: (res) => (res.answer || "").toLowerCase().includes("lubang"),
  },
  {
    id: 16,
    category: "Riddles",
    question: "Apa yang punya tangan tetapi tidak bisa memegang?",
    expectedAnswer: "Jam",
    validate: (res) => (res.answer || "").toLowerCase().includes("jam"),
  },
  {
    id: 17,
    category: "Riddles",
    question: "Apa yang selalu naik tetapi tidak pernah turun?",
    expectedAnswer: "Umur",
    validate: (res) => (res.answer || "").toLowerCase().includes("umur") || (res.answer || "").toLowerCase().includes("usia"),
  },
  {
    id: 18,
    category: "Riddles",
    question: "Apa yang semakin dipotong justru semakin panjang?",
    validate: (res) => {
      const a = (res.answer || "").toLowerCase();
      // MUST NOT automatically resolve to Lubang!
      const notHole = !a.includes("lubang");
      const isRoadOrPants = a.includes("jalan") || a.includes("celana") || a.includes("tali") || a.includes("parit");
      return notHole && isRoadOrPants;
    },
  },
];

async function runAmbiguityTests() {
  console.log("=== RUNNING SURGICAL PATCH #14 AMBIGUITY & PREMISE TESTS ===");
  let passedCount = 0;
  const total = TEST_CASES.length;

  for (const tc of TEST_CASES) {
    const start = Date.now();
    let passed = false;
    let actualStatus = "";
    let actualAnswer = "";

    if (tc.category === "Riddles") {
      const riddleRes = solveRiddle(tc.question);
      actualAnswer = riddleRes?.answer || "";
      if (tc.validate) {
        passed = tc.validate({ answer: actualAnswer, isRiddle: !!riddleRes });
      } else if (tc.expectedAnswer) {
        passed = actualAnswer.toLowerCase().includes(tc.expectedAnswer.toLowerCase());
      }
    } else {
      const analysis = analyzeAmbiguity(tc.question);
      actualStatus = analysis.status;
      actualAnswer = analysis.resolvedAnswer || "";

      if (tc.expectedStatus && analysis.status !== tc.expectedStatus) {
        passed = false;
      } else if (tc.validate) {
        passed = tc.validate({ status: analysis.status, answer: actualAnswer });
      } else if (tc.expectedAnswer) {
        passed = actualAnswer.toLowerCase() === tc.expectedAnswer.toLowerCase();
      } else {
        passed = true;
      }
    }

    const duration = Date.now() - start;
    if (passed) {
      passedCount++;
      console.log(`[PASS] Case #${tc.id.toString().padStart(2, "0")} (${tc.category}): "${tc.question}" -> Status: ${actualStatus || "OK"}, Answer: "${actualAnswer}" (${duration}ms)`);
    } else {
      console.error(`[FAIL] Case #${tc.id.toString().padStart(2, "0")} (${tc.category}): "${tc.question}" -> Got Status: ${actualStatus}, Answer: "${actualAnswer}" | Expected Status: ${tc.expectedStatus}, Expected Answer: ${tc.expectedAnswer}`);
    }
  }

  console.log(`\n==================================================`);
  console.log(`AMBIGUITY TEST RESULTS: ${passedCount} / ${total} (${((passedCount / total) * 100).toFixed(1)}%)`);
  console.log(`==================================================`);

  if (passedCount !== total) {
    process.exit(1);
  }
}

// Execute tests
runAmbiguityTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
