/**
 * CERDAS CERMAT AI — TEMPORAL ENGINE v2 TEST SUITE
 * Verifies runtime date rolling, date boundaries, and intent transitions.
 */

import {
  simulateDate,
  resetSimulatedDate,
  classifyTemporal,
  resolveTemporalFact,
  getReferenceDate,
} from "../server/temporalEngine";
import { processCerdasCermatQuery } from "../server/aiEngine";

async function runTemporalV2Tests() {
  console.log("==================================================");
  console.log("STARTING TEMPORAL ENGINE v2 DATE ROLLING TESTS");
  console.log("==================================================\n");

  let passed = 0;
  let total = 0;

  function assert(title: string, condition: boolean, detail: string) {
    total++;
    if (condition) {
      passed++;
      console.log(`✅ [PASS] ${title}`);
    } else {
      console.error(`❌ [FAIL] ${title} — ${detail}`);
    }
  }

  // Mock Gemini GenAI for aiEngine tests
  const mockGetGenAI = () => ({}) as any;

  // --------------------------------------------------------------------------
  // Test 1: Date: 2026-06-01 (Before World Cup 2026 started)
  // Q: "Siapa juara Piala Dunia 2026?"
  // Expected: FUTURE_UNRESOLVED -> NO ANSWER
  // --------------------------------------------------------------------------
  simulateDate("2026-06-01T12:00:00Z");
  const t1 = classifyTemporal("Siapa juara Piala Dunia 2026?");
  const res1 = await processCerdasCermatQuery({
    question: "Siapa juara Piala Dunia 2026?",
    getGenAI: mockGetGenAI,
  });
  assert(
    "Test 1: 2026-06-01 'Siapa juara Piala Dunia 2026?' -> FUTURE_UNRESOLVED & NO ANSWER",
    t1.category === "TEMPORAL_FUTURE_UNRESOLVED" && t1.isFutureUnresolved === true && res1.answer === "",
    `Category: ${t1.category}, isFutureUnresolved: ${t1.isFutureUnresolved}, answer: "${res1.answer}"`
  );

  // --------------------------------------------------------------------------
  // Test 2: Date: 2026-07-18 (During World Cup 2026, 1 day before Final)
  // Q: "Siapa juara Piala Dunia 2026?"
  // Expected: FUTURE_UNRESOLVED -> NO ANSWER
  // --------------------------------------------------------------------------
  simulateDate("2026-07-18T18:00:00Z");
  const t2 = classifyTemporal("Siapa juara Piala Dunia 2026?");
  const res2 = await processCerdasCermatQuery({
    question: "Siapa juara Piala Dunia 2026?",
    getGenAI: mockGetGenAI,
  });
  assert(
    "Test 2: 2026-07-18 'Siapa juara Piala Dunia 2026?' -> FUTURE_UNRESOLVED & NO ANSWER",
    t2.category === "TEMPORAL_FUTURE_UNRESOLVED" && t2.isFutureUnresolved === true && res2.answer === "",
    `Category: ${t2.category}, answer: "${res2.answer}"`
  );

  // --------------------------------------------------------------------------
  // Test 3: Date: 2026-07-19T14:00:00Z (Day of Final, but before match completion)
  // Q: "Siapa juara Piala Dunia 2026?"
  // Expected: FUTURE_UNRESOLVED -> NO ANSWER
  // --------------------------------------------------------------------------
  simulateDate("2026-07-19T14:00:00Z");
  const t3 = classifyTemporal("Siapa juara Piala Dunia 2026?");
  const res3 = await processCerdasCermatQuery({
    question: "Siapa juara Piala Dunia 2026?",
    getGenAI: mockGetGenAI,
  });
  assert(
    "Test 3: 2026-07-19T14:00:00Z 'Siapa juara Piala Dunia 2026?' (before final whistle) -> FUTURE_UNRESOLVED & NO ANSWER",
    t3.category === "TEMPORAL_FUTURE_UNRESOLVED" && t3.isFutureUnresolved === true && res3.answer === "",
    `Category: ${t3.category}, answer: "${res3.answer}"`
  );

  // --------------------------------------------------------------------------
  // Test 4: Date: 2026-07-20 (Day after Final completed)
  // Q: "Siapa juara Piala Dunia 2026?"
  // Expected: HISTORICAL -> Spain
  // --------------------------------------------------------------------------
  simulateDate("2026-07-20T10:00:00Z");
  const t4 = classifyTemporal("Siapa juara Piala Dunia 2026?");
  const res4 = await processCerdasCermatQuery({
    question: "Siapa juara Piala Dunia 2026?",
    getGenAI: mockGetGenAI,
  });
  assert(
    "Test 4: 2026-07-20 'Siapa juara Piala Dunia 2026?' -> HISTORICAL & Spain",
    t4.category === "TEMPORAL_HISTORICAL" &&
      t4.isFutureUnresolved === false &&
      (res4.answer.toLowerCase().includes("spain") || res4.answer.toLowerCase().includes("spanyol")),
    `Category: ${t4.category}, answer: "${res4.answer}"`
  );

  // --------------------------------------------------------------------------
  // Test 5: Date: 2026-09-20 (System runtime date today)
  // Q: "Siapa juara Piala Dunia 2026?"
  // Expected: HISTORICAL -> Spain
  // --------------------------------------------------------------------------
  simulateDate("2026-09-20T03:00:00Z");
  const t5 = classifyTemporal("Siapa juara Piala Dunia 2026?");
  const res5 = await processCerdasCermatQuery({
    question: "Siapa juara Piala Dunia 2026?",
    getGenAI: mockGetGenAI,
  });
  assert(
    "Test 5: 2026-09-20 'Siapa juara Piala Dunia 2026?' -> HISTORICAL & Spain",
    t5.category === "TEMPORAL_HISTORICAL" &&
      t5.isFutureUnresolved === false &&
      (res5.answer.toLowerCase().includes("spain") || res5.answer.toLowerCase().includes("spanyol")),
    `Category: ${t5.category}, answer: "${res5.answer}"`
  );

  // --------------------------------------------------------------------------
  // Test 6: Date: 2026-06-01 (Before event started)
  // Q: "Di mana Piala Dunia 2026 diselenggarakan?"
  // Expected: FUTURE_ESTABLISHED -> USA, Canada, Mexico
  // --------------------------------------------------------------------------
  simulateDate("2026-06-01T12:00:00Z");
  const t6 = classifyTemporal("Di mana Piala Dunia 2026 diselenggarakan?");
  const res6 = await processCerdasCermatQuery({
    question: "Di mana Piala Dunia 2026 diselenggarakan?",
    getGenAI: mockGetGenAI,
  });
  assert(
    "Test 6: 2026-06-01 'Di mana Piala Dunia 2026 diselenggarakan?' -> FUTURE_ESTABLISHED & Host Countries",
    t6.category === "TEMPORAL_FUTURE_ESTABLISHED" &&
      t6.isFutureEstablished === true &&
      res6.answer.includes("Amerika Serikat"),
    `Category: ${t6.category}, answer: "${res6.answer}"`
  );

  // --------------------------------------------------------------------------
  // Test 7: Date: 2026-09-20 (After event completed)
  // Q: "Di mana Piala Dunia 2026 diselenggarakan?"
  // Expected: HISTORICAL -> USA, Canada, Mexico (Answer remains intact!)
  // --------------------------------------------------------------------------
  simulateDate("2026-09-20T03:00:00Z");
  const t7 = classifyTemporal("Di mana Piala Dunia 2026 diselenggarakan?");
  const res7 = await processCerdasCermatQuery({
    question: "Di mana Piala Dunia 2026 diselenggarakan?",
    getGenAI: mockGetGenAI,
  });
  assert(
    "Test 7: 2026-09-20 'Di mana Piala Dunia 2026 diselenggarakan?' -> HISTORICAL & Host Countries",
    t7.category === "TEMPORAL_HISTORICAL" &&
      t7.isFutureUnresolved === false &&
      res7.answer.includes("Amerika Serikat"),
    `Category: ${t7.category}, answer: "${res7.answer}"`
  );

  // --------------------------------------------------------------------------
  // Test 8: Date: 2026-09-20
  // Q: "Siapa juara Piala Dunia 2030?"
  // Expected: FUTURE_UNRESOLVED -> NO ANSWER
  // --------------------------------------------------------------------------
  simulateDate("2026-09-20T03:00:00Z");
  const t8 = classifyTemporal("Siapa juara Piala Dunia 2030?");
  const res8 = await processCerdasCermatQuery({
    question: "Siapa juara Piala Dunia 2030?",
    getGenAI: mockGetGenAI,
  });
  assert(
    "Test 8: 2026-09-20 'Siapa juara Piala Dunia 2030?' -> FUTURE_UNRESOLVED & NO ANSWER",
    t8.category === "TEMPORAL_FUTURE_UNRESOLVED" && t8.isFutureUnresolved === true && res8.answer === "",
    `Category: ${t8.category}, answer: "${res8.answer}"`
  );

  // --------------------------------------------------------------------------
  // Test 9: Date: 2026-09-20
  // Q: "Siapa juara Olimpiade 2028?"
  // Expected: FUTURE_UNRESOLVED -> NO ANSWER
  // --------------------------------------------------------------------------
  simulateDate("2026-09-20T03:00:00Z");
  const t9 = classifyTemporal("Siapa juara Olimpiade 2028?");
  const res9 = await processCerdasCermatQuery({
    question: "Siapa juara Olimpiade 2028?",
    getGenAI: mockGetGenAI,
  });
  assert(
    "Test 9: 2026-09-20 'Siapa juara Olimpiade 2028?' -> FUTURE_UNRESOLVED & NO ANSWER",
    t9.category === "TEMPORAL_FUTURE_UNRESOLVED" && t9.isFutureUnresolved === true && res9.answer === "",
    `Category: ${t9.category}, answer: "${res9.answer}"`
  );

  // --------------------------------------------------------------------------
  // Test 10: Date: 2026-09-20
  // Q: "Di mana Olimpiade 2028 diselenggarakan?"
  // Expected: FUTURE_ESTABLISHED -> Los Angeles
  // --------------------------------------------------------------------------
  simulateDate("2026-09-20T03:00:00Z");
  const t10 = classifyTemporal("Di mana Olimpiade 2028 diselenggarakan?");
  const res10 = await processCerdasCermatQuery({
    question: "Di mana Olimpiade 2028 diselenggarakan?",
    getGenAI: mockGetGenAI,
  });
  assert(
    "Test 10: 2026-09-20 'Di mana Olimpiade 2028 diselenggarakan?' -> FUTURE_ESTABLISHED & Los Angeles",
    t10.category === "TEMPORAL_FUTURE_ESTABLISHED" &&
      t10.isFutureEstablished === true &&
      res10.answer.toLowerCase().includes("los angeles"),
    `Category: ${t10.category}, answer: "${res10.answer}"`
  );

  // --------------------------------------------------------------------------
  // Bonus Test 11: Dynamic Series "Siapa juara Piala Dunia terbaru?"
  // On 2026-05-01: Argentina (2022 was latest completed)
  // On 2026-09-20: Spain (2026 was latest completed)
  // --------------------------------------------------------------------------
  simulateDate("2026-05-01T12:00:00Z");
  const resBonusBefore = resolveTemporalFact("Siapa juara Piala Dunia terbaru?", getReferenceDate());
  assert(
    "Test 11a: 2026-05-01 'Siapa juara Piala Dunia terbaru?' -> Argentina",
    resBonusBefore?.answer.toLowerCase() === "argentina",
    `Answer was: "${resBonusBefore?.answer}"`
  );

  simulateDate("2026-09-20T03:00:00Z");
  const resBonusAfter = resolveTemporalFact("Siapa juara Piala Dunia terbaru?", getReferenceDate());
  assert(
    "Test 11b: 2026-09-20 'Siapa juara Piala Dunia terbaru?' -> Spain",
    resBonusAfter?.answer.toLowerCase() === "spain",
    `Answer was: "${resBonusAfter?.answer}"`
  );

  // --------------------------------------------------------------------------
  // Bonus Test 12: Multiple Choice Handling for resolved event
  // --------------------------------------------------------------------------
  const mcQuestion = "Siapa juara Piala Dunia 2026?\nA. Brazil\nB. Spain\nC. Argentina\nD. France";
  const resMC = await processCerdasCermatQuery({
    question: mcQuestion,
    getGenAI: mockGetGenAI,
  });
  assert(
    "Test 12: Multiple Choice 'Siapa juara Piala Dunia 2026? A/B/C/D' matches 'B. Spain'",
    resMC.answer === "B. Spain",
    `Answer was: "${resMC.answer}"`
  );

  // Reset simulated date at the end of tests
  resetSimulatedDate();

  console.log("\n==================================================");
  console.log(`SUMMARY: ${passed} / ${total} TESTS PASSED`);
  console.log("==================================================");

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTemporalV2Tests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
