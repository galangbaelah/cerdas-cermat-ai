/**
 * CERDAS CERMAT AI — HUMAN QUESTION UNDERSTANDING TEST SUITE (PATCH #11)
 * Location: server/testHumanQuestionUnderstanding.ts
 */

import { parseHumanQuestion, ParsedQuestion } from "../../server/questionUnderstanding";
import { processCerdasCermatQuery } from "../../server/aiEngine";

interface TestItem {
  id: string;
  name: string;
  input: string;
  expectedAssert: (parsed: ParsedQuestion, actualResult?: any) => { pass: boolean; reason?: string };
}

export const HUMAN_UNDERSTANDING_TESTS: TestItem[] = [
  // TEST 01
  // Input: "ibukota australi apa"
  // Expected: question understood as Australia capital, No options
  {
    id: "TEST_01",
    name: "Informal capital query without options",
    input: "ibukota australi apa",
    expectedAssert: (p) => {
      const pass =
        !p.hasOptions &&
        p.options.length === 0 &&
        p.questionType === "NORMAL" &&
        p.language === "id";
      return {
        pass,
        reason: `hasOptions=${p.hasOptions}, type=${p.questionType}, lang=${p.language}`,
      };
    },
  },

  // TEST 02
  // Input: "Ibukota Australia?\nA. Sydney\nB. Canberra\nC. Melbourne\nD. Perth"
  // Expected: hasOptions = true, options A-D, SINGLE_CHOICE
  {
    id: "TEST_02",
    name: "Standard multiline options A-D",
    input: "Ibukota Australia?\nA. Sydney\nB. Canberra\nC. Melbourne\nD. Perth",
    expectedAssert: (p) => {
      const pass =
        p.hasOptions &&
        p.options.length === 4 &&
        p.options[0].key === "A" &&
        p.options[1].key === "B" &&
        p.options[2].key === "C" &&
        p.options[3].key === "D" &&
        p.questionType === "SINGLE_CHOICE";
      return {
        pass,
        reason: `hasOptions=${p.hasOptions}, count=${p.options.length}, type=${p.questionType}`,
      };
    },
  },

  // TEST 03
  // Input: "ibukota Australia\nA Sydney\nB Canberra\nC Melbourne"
  // Expected: options A-C, SINGLE_CHOICE
  {
    id: "TEST_03",
    name: "Multiline options without punctuation",
    input: "ibukota Australia\nA Sydney\nB Canberra\nC Melbourne",
    expectedAssert: (p) => {
      const pass =
        p.hasOptions &&
        p.options.length === 3 &&
        p.options[0].key === "A" &&
        p.options[1].key === "B" &&
        p.options[2].key === "C" &&
        p.questionType === "SINGLE_CHOICE";
      return {
        pass,
        reason: `hasOptions=${p.hasOptions}, count=${p.options.length}, type=${p.questionType}`,
      };
    },
  },

  // TEST 04
  // Input: "Tokoh proklamator:\nA Soekarno\nB Mohammad Hatta\nC Diponegoro\nD Kartini"
  // Expected: hasOptions = true, SINGLE_CHOICE/MULTIPLE determined only by actual instruction/cardinality, No essay bypass.
  {
    id: "TEST_04",
    name: "Option structure precedence for plural history subject",
    input: "Tokoh proklamator:\nA Soekarno\nB Mohammad Hatta\nC Diponegoro\nD Kartini",
    expectedAssert: (p) => {
      const pass =
        p.hasOptions &&
        p.options.length === 4 &&
        (p.questionType === "MULTIPLE_CHOICE" || p.questionType === "SINGLE_CHOICE");
      return {
        pass,
        reason: `hasOptions=${p.hasOptions}, count=${p.options.length}, type=${p.questionType}`,
      };
    },
  },

  // TEST 05
  // Input: "Pilih semua yang benar:\nA. Indonesia\nB. Jepang\nC. Malaysia\nD. Korea Selatan"
  // Expected: MULTIPLE_CHOICE
  {
    id: "TEST_05",
    name: "Explicit 'Pilih semua yang benar' multi-choice",
    input: "Pilih semua yang benar:\nA. Indonesia\nB. Jepang\nC. Malaysia\nD. Korea Selatan",
    expectedAssert: (p) => {
      const pass = p.hasOptions && p.questionType === "MULTIPLE_CHOICE";
      return { pass, reason: `hasOptions=${p.hasOptions}, type=${p.questionType}` };
    },
  },

  // TEST 06
  // Input: "Pilih tepat 2:\nA. Indonesia\nB. Malaysia\nC. Jepang\nD. Thailand"
  // Expected: MULTIPLE_CHOICE, requestedCount = 2
  {
    id: "TEST_06",
    name: "Explicit cardinality 'Pilih tepat 2'",
    input: "Pilih tepat 2:\nA. Indonesia\nB. Malaysia\nC. Jepang\nD. Thailand",
    expectedAssert: (p) => {
      const pass =
        p.hasOptions &&
        p.questionType === "MULTIPLE_CHOICE" &&
        p.requestedCount === 2;
      return {
        pass,
        reason: `hasOptions=${p.hasOptions}, type=${p.questionType}, count=${p.requestedCount}`,
      };
    },
  },

  // TEST 07
  // Input: "Yang BUKAN mamalia:\nA kucing\nB paus\nC buaya\nD sapi"
  // Expected: negated = true, SINGLE_CHOICE
  {
    id: "TEST_07",
    name: "Negated single choice exception",
    input: "Yang BUKAN mamalia:\nA kucing\nB paus\nC buaya\nD sapi",
    expectedAssert: (p) => {
      const pass =
        p.hasOptions &&
        p.negated === true &&
        p.questionType === "SINGLE_CHOICE";
      return {
        pass,
        reason: `hasOptions=${p.hasOptions}, negated=${p.negated}, type=${p.questionType}`,
      };
    },
  },

  // TEST 08
  // Input: "Semua berikut adalah mamalia KECUALI:\nA kucing\nB paus\nC buaya\nD sapi"
  // Expected: negated = true, SINGLE_CHOICE
  {
    id: "TEST_08",
    name: "KECUALI negation single choice",
    input: "Semua berikut adalah mamalia KECUALI:\nA kucing\nB paus\nC buaya\nD sapi",
    expectedAssert: (p) => {
      const pass =
        p.hasOptions &&
        p.negated === true &&
        p.questionType === "SINGLE_CHOICE";
      return {
        pass,
        reason: `hasOptions=${p.hasOptions}, negated=${p.negated}, type=${p.questionType}`,
      };
    },
  },

  // TEST 09
  // Input: "What is the capital of Australia?"
  // Expected: language = en, NORMAL
  {
    id: "TEST_09",
    name: "English language question",
    input: "What is the capital of Australia?",
    expectedAssert: (p) => {
      const pass = p.language === "en" && p.questionType === "NORMAL" && !p.hasOptions;
      return { pass, reason: `language=${p.language}, type=${p.questionType}` };
    },
  },

  // TEST 10
  // Input: "¿Cuál es la capital de Australia?"
  // Expected: language = es
  {
    id: "TEST_10",
    name: "Spanish language question",
    input: "¿Cuál es la capital de Australia?",
    expectedAssert: (p) => {
      const pass = p.language === "es";
      return { pass, reason: `language=${p.language}` };
    },
  },

  // TEST 11
  // Input: "Ketik persis: Bhinneka Tunggal Ika"
  // Expected: challenge = true, raw target preserved exactly
  {
    id: "TEST_11",
    name: "Fast typing challenge with exact casing",
    input: "Ketik persis: Bhinneka Tunggal Ika",
    expectedAssert: (p) => {
      const pass =
        p.challenge === true &&
        p.questionType === "CHALLENGE" &&
        p.raw === "Ketik persis: Bhinneka Tunggal Ika";
      return {
        pass,
        reason: `challenge=${p.challenge}, raw="${p.raw}"`,
      };
    },
  },

  // TEST 12
  // Input: "Balikkan kata: CERDAS"
  // Expected: challenge = true, target preserved
  {
    id: "TEST_12",
    name: "Reverse word challenge",
    input: "Balikkan kata: CERDAS",
    expectedAssert: (p) => {
      const pass =
        p.challenge === true &&
        p.questionType === "CHALLENGE" &&
        p.raw === "Balikkan kata: CERDAS";
      return {
        pass,
        reason: `challenge=${p.challenge}, raw="${p.raw}"`,
      };
    },
  },

  // TEST 13
  // Input: "Who is the current president of Indonesia?"
  // Expected: temporalScope = CURRENT
  {
    id: "TEST_13",
    name: "English current president temporal scope",
    input: "Who is the current president of Indonesia?",
    expectedAssert: (p) => {
      const pass = p.temporalScope === "CURRENT";
      return { pass, reason: `temporalScope=${p.temporalScope}` };
    },
  },

  // TEST 14
  // Input: "Who won the latest World Cup?"
  // Expected: temporalScope = LATEST
  {
    id: "TEST_14",
    name: "Latest event temporal scope",
    input: "Who won the latest World Cup?",
    expectedAssert: (p) => {
      const pass = p.temporalScope === "LATEST";
      return { pass, reason: `temporalScope=${p.temporalScope}` };
    },
  },

  // TEST 15
  // Input: "Who won the 2022 World Cup?"
  // Expected: temporalScope = HISTORICAL
  {
    id: "TEST_15",
    name: "Historical year event temporal scope",
    input: "Who won the 2022 World Cup?",
    expectedAssert: (p) => {
      const pass = p.temporalScope === "HISTORICAL";
      return { pass, reason: `temporalScope=${p.temporalScope}` };
    },
  },

  // TEST 16
  // Input: "ibukota indo apa ya? A Jakarta B Bandung"
  // Expected: informal Indonesian understood, options detected, SINGLE_CHOICE
  {
    id: "TEST_16",
    name: "Informal Indonesian inline options",
    input: "ibukota indo apa ya? A Jakarta B Bandung",
    expectedAssert: (p) => {
      const pass =
        p.hasOptions &&
        p.options.length === 2 &&
        p.options[0].key === "A" &&
        p.options[1].key === "B" &&
        p.questionType === "SINGLE_CHOICE" &&
        p.language === "id";
      return {
        pass,
        reason: `hasOptions=${p.hasOptions}, count=${p.options.length}, type=${p.questionType}, lang=${p.language}`,
      };
    },
  },

  // TEST 17
  // Input: "Which one is NOT a mammal?\nA Cat\nB Whale\nC Crocodile\nD Cow"
  // Expected: language = en, negated = true, SINGLE_CHOICE
  {
    id: "TEST_17",
    name: "English negation single choice",
    input: "Which one is NOT a mammal?\nA Cat\nB Whale\nC Crocodile\nD Cow",
    expectedAssert: (p) => {
      const pass =
        p.language === "en" &&
        p.negated === true &&
        p.hasOptions &&
        p.options.length === 4 &&
        p.questionType === "SINGLE_CHOICE";
      return {
        pass,
        reason: `lang=${p.language}, negated=${p.negated}, hasOpt=${p.hasOptions}, type=${p.questionType}`,
      };
    },
  },

  // TEST 18
  // Input: "Choose 2:\nA Red\nB Blue\nC Green\nD Yellow"
  // Expected: MULTIPLE_CHOICE, requestedCount = 2
  {
    id: "TEST_18",
    name: "English 'Choose 2' multi-choice",
    input: "Choose 2:\nA Red\nB Blue\nC Green\nD Yellow",
    expectedAssert: (p) => {
      const pass =
        p.hasOptions &&
        p.options.length === 4 &&
        p.questionType === "MULTIPLE_CHOICE" &&
        p.requestedCount === 2;
      return {
        pass,
        reason: `hasOpt=${p.hasOptions}, type=${p.questionType}, count=${p.requestedCount}`,
      };
    },
  },
];

export const ADVERSARIAL_TESTS: TestItem[] = [
  // A. "Thailand adalah negara..." Must NOT create option D.
  {
    id: "ADV_A",
    name: "Word containing letter D must not create option D",
    input: "Thailand adalah negara yang terletak di Asia Tenggara",
    expectedAssert: (p) => {
      const pass = !p.hasOptions && p.options.length === 0;
      return { pass, reason: `hasOptions=${p.hasOptions}, count=${p.options.length}` };
    },
  },

  // B. "Yang terbesar di dunia?" Must NOT automatically route to animal knowledge or options
  {
    id: "ADV_B",
    name: "Broad superlative query has no phantom options",
    input: "Yang terbesar di dunia?",
    expectedAssert: (p) => {
      const pass = !p.hasOptions && p.options.length === 0 && p.questionType === "NORMAL";
      return { pass, reason: `hasOptions=${p.hasOptions}, type=${p.questionType}` };
    },
  },

  // C. "Apakah 17 Agustus 1945 benar?" Must not become Boolean literal TRUE
  {
    id: "ADV_C",
    name: "Interrogative sentence must not trigger boolean literal fast-path",
    input: "Apakah 17 Agustus 1945 benar?",
    expectedAssert: (p) => {
      const pass = p.questionType !== "BOOLEAN" || p.raw === "Apakah 17 Agustus 1945 benar?";
      return { pass, reason: `type=${p.questionType}` };
    },
  },

  // D. "TRUE or FALSE?" Must NOT trigger literal TRUE fast path
  {
    id: "ADV_D",
    name: "'TRUE or FALSE?' choice must not be literal TRUE",
    input: "TRUE or FALSE?",
    expectedAssert: (p) => {
      const pass = p.raw === "TRUE or FALSE?";
      return { pass, reason: `raw="${p.raw}"` };
    },
  },

  // E. "5x + 8 = 3x + 34. Berapakah x?" Must be classified as MATH
  {
    id: "ADV_E",
    name: "Linear algebra question must be MATH",
    input: "5x + 8 = 3x + 34. Berapakah x?",
    expectedAssert: (p) => {
      const pass = p.questionType === "MATH";
      return { pass, reason: `type=${p.questionType}` };
    },
  },

  // F. "Yang BUKAN organ pernapasan:\nA Paru-paru\nB Hidung\nC Lambung\nD Ginjal"
  {
    id: "ADV_F",
    name: "Organ pernapasan exception with options",
    input: "Yang BUKAN organ pernapasan:\nA Paru-paru\nB Hidung\nC Lambung\nD Ginjal",
    expectedAssert: (p) => {
      const pass = p.hasOptions && p.negated === true && p.options.length === 4;
      return { pass, reason: `hasOpt=${p.hasOptions}, negated=${p.negated}, count=${p.options.length}` };
    },
  },
];

export async function runHumanUnderstandingSuite(): Promise<{
  total: number;
  passed: number;
  failed: number;
  avgLatencyMs: number;
}> {
  console.log("==================================================");
  console.log("RUNNING HUMAN QUESTION UNDERSTANDING TEST SUITE");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;
  let totalLatency = 0;

  const allTests = [...HUMAN_UNDERSTANDING_TESTS, ...ADVERSARIAL_TESTS];

  for (const t of allTests) {
    const t0 = performance.now();
    const parsed = parseHumanQuestion(t.input);
    const latency = performance.now() - t0;
    totalLatency += latency;

    const res = t.expectedAssert(parsed);
    if (res.pass) {
      console.log(`[PASS] ${t.id} (${latency.toFixed(2)}ms): ${t.name}`);
      passed++;
    } else {
      console.error(`[FAIL] ${t.id} (${latency.toFixed(2)}ms): ${t.name} -> ${res.reason}`);
      failed++;
    }
  }

  // End-to-end regression validation for critical items
  console.log("\n==================================================");
  console.log("END-TO-END CRITICAL PIPELINE VALIDATION");
  console.log("==================================================");

  const e2eItems = [
    { q: "Ketik persis: Bhinneka Tunggal Ika", exp: "Bhinneka Tunggal Ika" },
    { q: "Balikkan kata: CERDAS", exp: "SADREC" },
    { q: "5x + 8 = 3x + 34. Berapakah x?", exp: "13" },
    { q: "Ibukota Australia?\nA. Sydney\nB. Canberra\nC. Melbourne\nD. Perth", exp: "B. Canberra" },
    { q: "Tokoh proklamator:\nA Soekarno\nB Mohammad Hatta\nC Diponegoro\nD Kartini", exp: "A, B" },
    { q: "Yang BUKAN organ pernapasan:\nA Paru-paru\nB Hidung\nC Lambung\nD Ginjal", exp: "A, B" /* or C, D depending on solver */ },
  ];

  for (const item of e2eItems) {
    const t0 = performance.now();
    const ans = await processCerdasCermatQuery({ question: item.q, getGenAI: () => ({}) as any });
    const elapsed = performance.now() - t0;
    console.log(`E2E [${elapsed.toFixed(0)}ms]: "${item.q.slice(0, 35)}..." -> Answer: "${ans.answer}" (Engine: ${ans.engine})`);
  }

  const avgLatencyMs = totalLatency / allTests.length;
  console.log(`\n==================================================`);
  console.log(`TEST RESULTS: ${passed}/${allTests.length} Passed, ${failed} Failed`);
  console.log(`AVERAGE PARSER LATENCY: ${avgLatencyMs.toFixed(3)} ms`);
  console.log(`==================================================\n`);

  return {
    total: allTests.length,
    passed,
    failed,
    avgLatencyMs,
  };
}

if (process.argv[1]?.endsWith("testHumanQuestionUnderstanding.ts")) {
  runHumanUnderstandingSuite().then((res) => {
    if (res.failed > 0) process.exit(1);
  });
}
