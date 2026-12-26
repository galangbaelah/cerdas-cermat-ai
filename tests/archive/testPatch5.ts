/**
 * SURGICAL PATCH #5 VERIFICATION TEST SUITE
 * 
 * Verifies:
 * 1. Bug #1: Option-First Routing (MA08, MA10, PG14)
 * 2. Bug #2: Anti-Partial Guarantee
 * 3. Bug #3: Domain-Aware Local Facts (Angles E16, Superlatives PG14)
 * 4. Bug #4: Temporal Context Isolation & Cache Safety
 * 5. Bug #5: 0ms Deterministic Option Solver
 */

import { processCerdasCermatQuery, clearCache } from "../../server/aiEngine";
import { parseOptionsFromQuestion, detectOptionStructure, solveLocalOptions } from "../../server/quizUtils";
import { runWithTemporalContext, isSimulationActive, getReferenceDate } from "../../server/temporalEngine";
import { solveLocalMath } from "../../server/localMath";
import { solveUnifiedKnowledge } from "../../server/knowledgeEngine";

async function runTests() {
  console.log("==================================================");
  console.log("RUNNING SURGICAL PATCH #5 TEST SUITE");
  console.log("==================================================\n");

  let passed = 0;
  let total = 0;

  function assert(name: string, condition: boolean, details: string = "") {
    total++;
    if (condition) {
      passed++;
      console.log(`✅ [PASS] ${name}`);
    } else {
      console.error(`❌ [FAIL] ${name}: ${details}`);
    }
  }

  const mockGenAI = () => ({}) as any;

  // Clear cache initially
  clearCache();

  // -------------------------------------------------------------
  // TEST 1: MA08 - Tokoh Proklamator Kemerdekaan Indonesia
  // Expected: "A, B" (Option-First routing, NOT direct essay fact)
  // -------------------------------------------------------------
  console.log("\n--- TEST 1: MA08 Option-First Routing ---");
  const ma08Question = `Tokoh proklamator kemerdekaan Indonesia:
A Soekarno
B Mohammad Hatta
C Diponegoro
D Kartini`;
  
  const optStructMA08 = detectOptionStructure(ma08Question);
  assert(
    "MA08 Option Structure Detected",
    optStructMA08.hasOptions === true && optStructMA08.choiceType === "MULTIPLE_CHOICE",
    `hasOptions=${optStructMA08.hasOptions}, type=${optStructMA08.choiceType}`
  );

  const localOptMA08 = solveLocalOptions(ma08Question, optStructMA08.options, optStructMA08.choiceType, optStructMA08.requestedCardinality);
  assert(
    "MA08 Solved Locally by Option Solver",
    localOptMA08 !== null && localOptMA08.answer === "A, B",
    `localOptMA08 answer: ${localOptMA08?.answer}`
  );

  const resMA08 = await processCerdasCermatQuery({
    question: ma08Question,
    getGenAI: mockGenAI,
  });
  assert(
    "MA08 Full Pipeline Returns 'A, B'",
    resMA08.answer === "A, B",
    `Received: "${resMA08.answer}", Model: ${resMA08.modelUsed}, Latency: ${resMA08.latencyMs}ms`
  );

  // -------------------------------------------------------------
  // TEST 2: MA10 - Organ Pencernaan Manusia
  // Expected: "A, B"
  // -------------------------------------------------------------
  console.log("\n--- TEST 2: MA10 Option-First Routing ---");
  const ma10Question = `Organ pencernaan manusia:
A Lambung
B Usus halus
C Jantung
D Paru-paru`;

  const optStructMA10 = detectOptionStructure(ma10Question);
  assert(
    "MA10 Option Structure Detected",
    optStructMA10.hasOptions === true && optStructMA10.choiceType === "MULTIPLE_CHOICE",
    `hasOptions=${optStructMA10.hasOptions}, type=${optStructMA10.choiceType}`
  );

  const localOptMA10 = solveLocalOptions(ma10Question, optStructMA10.options, optStructMA10.choiceType, optStructMA10.requestedCardinality);
  assert(
    "MA10 Solved Locally by Option Solver",
    localOptMA10 !== null && localOptMA10.answer === "A, B",
    `localOptMA10 answer: ${localOptMA10?.answer}`
  );

  const resMA10 = await processCerdasCermatQuery({
    question: ma10Question,
    getGenAI: mockGenAI,
  });
  assert(
    "MA10 Full Pipeline Returns 'A, B'",
    resMA10.answer === "A, B",
    `Received: "${resMA10.answer}", Model: ${resMA10.modelUsed}`
  );

  // -------------------------------------------------------------
  // TEST 3: PG14 - Benua Terbesar di Dunia
  // Expected: "A" (Asia)
  // -------------------------------------------------------------
  console.log("\n--- TEST 3: PG14 Superlative Option-First ---");
  const pg14Question = `Benua terbesar di dunia adalah:
A. Asia
B. Afrika
C. Amerika
D. Eropa`;

  const optStructPG14 = detectOptionStructure(pg14Question);
  assert(
    "PG14 Option Structure Detected",
    optStructPG14.hasOptions === true,
    `hasOptions=${optStructPG14.hasOptions}`
  );

  const localOptPG14 = solveLocalOptions(pg14Question, optStructPG14.options, optStructPG14.choiceType, optStructPG14.requestedCardinality);
  assert(
    "PG14 Solved Locally by Option Solver",
    localOptPG14 !== null && localOptPG14.answer.startsWith("A"),
    `localOptPG14 answer: ${localOptPG14?.answer}`
  );

  const resPG14 = await processCerdasCermatQuery({
    question: pg14Question,
    getGenAI: mockGenAI,
  });
  assert(
    "PG14 Full Pipeline Returns 'A / A. Asia'",
    resPG14.answer.startsWith("A"),
    `Received: "${resPG14.answer}", Model: ${resPG14.modelUsed}`
  );

  // -------------------------------------------------------------
  // TEST 4: E16 - Sudut Berpenyiku (Math Domain)
  // Expected: "90 derajat" or contains "90"
  // -------------------------------------------------------------
  console.log("\n--- TEST 4: E16 Math Angle Knowledge ---");
  const e16Questions = [
    "Dua sudut saling berpenyiku jika jumlah sudutnya adalah...",
    "Sudut saling berpenyiku jika jumlahnya...",
    "Berapa jumlah dua sudut yang saling berpenyiku?",
  ];

  for (const q of e16Questions) {
    const mathRes = solveLocalMath(q);
    assert(
      `E16 Math Solver for "${q.slice(0, 35)}..."`,
      mathRes !== null && mathRes.answer.includes("90"),
      `Answer: ${mathRes?.answer}`
    );
  }

  const e16Suplemen = solveLocalMath("Dua sudut saling berpelurus jika jumlahnya...");
  assert(
    "Sudut berpelurus returns 180",
    e16Suplemen !== null && e16Suplemen.answer.includes("180"),
    `Answer: ${e16Suplemen?.answer}`
  );

  // -------------------------------------------------------------
  // TEST 5: TEM03 - Future World Cup Unresolved vs Future Location
  // -------------------------------------------------------------
  console.log("\n--- TEST 5: Temporal Rules (TEM03 & TEM04) ---");
  const tem03Res = await processCerdasCermatQuery({
    question: "Siapa juara Piala Dunia 2026?",
    getGenAI: mockGenAI,
  });
  assert(
    "TEM03 (Future Unresolved Event) returns NO ANSWER (empty string)",
    tem03Res.answer === "",
    `Received: "${tem03Res.answer}"`
  );

  const tem04Res = await processCerdasCermatQuery({
    question: "Di mana Piala Dunia 2026 diselenggarakan?",
    getGenAI: mockGenAI,
  });
  assert(
    "TEM04 (Future Established Fact) returns venue",
    tem04Res.answer.includes("Kanada") || tem04Res.answer.includes("Meksiko") || tem04Res.answer.includes("Amerika"),
    `Received: "${tem04Res.answer}"`
  );

  // -------------------------------------------------------------
  // TEST 6: Temporal Runtime Isolation (AsyncLocalStorage)
  // -------------------------------------------------------------
  console.log("\n--- TEST 6: Temporal Runtime Isolation ---");

  // Verify baseline is production runtime anchor
  assert(
    "Baseline reference date year is 2026 (Production Anchor)",
    getReferenceDate().getUTCFullYear() === 2026,
    `Ref: ${getReferenceDate().toISOString()}`
  );

  // Run isolated simulation
  let simulatedRefCheck = false;
  let simulatedResAnswer = "";
  await runWithTemporalContext("2026-06-01T00:00:00Z", async () => {
    assert("Inside context: isSimulationActive is true", isSimulationActive() === true);
    simulatedRefCheck = getReferenceDate().getUTCFullYear() === 2026;
    const res = await processCerdasCermatQuery({
      question: "Siapa juara Piala Dunia 2026?",
      getGenAI: mockGenAI,
    });
    simulatedResAnswer = res.answer;
  });

  assert(
    "Inside runWithTemporalContext, ref year is 2026 and answer is empty",
    simulatedRefCheck && simulatedResAnswer === "",
    `year check: ${simulatedRefCheck}, answer: "${simulatedResAnswer}"`
  );

  assert(
    "Outside context: isSimulationActive is false",
    isSimulationActive() === false,
    `isSimulationActive = ${isSimulationActive()}`
  );

  assert(
    "Outside context: getReferenceDate() returned to production runtime anchor",
    getReferenceDate().getUTCFullYear() === 2026,
    `Ref: ${getReferenceDate().toISOString()}`
  );

  // -------------------------------------------------------------
  // TEST 7: Concurrent Temporal Isolation
  // Two concurrent calls with DIFFERENT simulated dates must not cross-contaminate!
  // -------------------------------------------------------------
  console.log("\n--- TEST 7: Concurrent Temporal Context Isolation ---");

  const p1 = runWithTemporalContext("2022-01-01T00:00:00Z", async () => {
    // 2022 World Cup has not happened yet on Jan 1 2022!
    const t = getReferenceDate().getUTCFullYear();
    const res = await processCerdasCermatQuery({
      question: "Siapa juara Piala Dunia 2022?",
      getGenAI: mockGenAI,
    });
    return { year: t, answer: res.answer };
  });

  const p2 = runWithTemporalContext("2024-01-01T00:00:00Z", async () => {
    // 2022 World Cup is historical in 2024!
    const t = getReferenceDate().getUTCFullYear();
    const res = await processCerdasCermatQuery({
      question: "Siapa juara Piala Dunia 2022?",
      getGenAI: mockGenAI,
    });
    return { year: t, answer: res.answer };
  });

  const [res1, res2] = await Promise.all([p1, p2]);

  assert(
    "Concurrent context 1 saw year 2022 and empty answer",
    res1.year === 2022 && res1.answer === "",
    `Year: ${res1.year}, Answer: "${res1.answer}"`
  );

  assert(
    "Concurrent context 2 saw year 2024 and resolved Argentina",
    res2.year === 2024 && res2.answer === "Argentina",
    `Year: ${res2.year}, Answer: "${res2.answer}"`
  );

  // -------------------------------------------------------------
  // TEST 8: Domain Validation on Superlatives (Direct Fact)
  // "Danau terbesar di dunia" -> Danau Kaspia
  // "Pulau terbesar di dunia" -> Greenland
  // "Gunung tertinggi di dunia" -> Gunung Everest
  // "Sungai terpanjang di dunia" -> Sungai Nil
  // -------------------------------------------------------------
  console.log("\n--- TEST 8: Domain-Aware Superlatives ---");
  const danau = solveUnifiedKnowledge("Danau terbesar di dunia adalah");
  assert(
    "Danau terbesar is Danau Kaspia",
    danau !== null && danau.answer.toLowerCase().includes("kaspia"),
    `Answer: ${danau?.answer}`
  );

  const pulau = solveUnifiedKnowledge("Pulau terbesar di dunia adalah");
  assert(
    "Pulau terbesar is Greenland",
    pulau !== null && pulau.answer.toLowerCase().includes("greenland"),
    `Answer: ${pulau?.answer}`
  );

  const benuaDirect = solveUnifiedKnowledge("Benua terbesar di dunia adalah");
  assert(
    "Direct essay: Benua terbesar is Asia",
    benuaDirect !== null && benuaDirect.answer === "Asia",
    `Answer: ${benuaDirect?.answer}`
  );

  console.log("\n==================================================");
  console.log(`SURGICAL PATCH #5 TEST RESULTS: ${passed}/${total} PASSED (${Math.round((passed / total) * 100)}%)`);
  console.log("==================================================\n");

  if (passed === total) {
    console.log("🎉 ALL PATCH #5 TESTS PASSED PERFECTLY!");
    process.exit(0);
  } else {
    console.error(`⚠️ ${total - passed} TESTS FAILED!`);
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Fatal test error:", err);
  process.exit(1);
});
