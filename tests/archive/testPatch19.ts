/**
 * CERDAS CERMAT AI — SURGICAL PATCH #19 REGRESSION & REASONING TEST SUITE
 * Location: server/testPatch19.ts
 *
 * Verifies all modules introduced/enhanced in PATCH #19:
 * A. FOREIGN POLITY SCOPE GUARD
 * B. RELATIONAL TARGET CLASSIFICATION (Container resolution)
 * C. BOOLEAN MODUS PONENS & CONDITIONAL REASONING
 * D. RELATIVE TEMPORAL ARITHMETIC (Modulo 7 Day Offsets)
 * E. MULTI-STEP WORD PROBLEMS (Age Equations & Shopping Change)
 * F. TRICK WORDING (Mass / Weight Equilibrium Defense)
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { solveRelationalTarget } from "../../server/relationalTargetClassifier";
import { solveRelativeDayOffset } from "../../server/temporalEngine";
import { analyzeReasoning } from "../../server/reasoningEngine";
import { solveLocalMath, solveAgeProblem, solveShoppingChange, solveAnimalLegs } from "../../server/localMath";
import { detectTrapQuestion } from "../../server/trapDetector";

let passCount = 0;
let failCount = 0;

function assert(condition: boolean, testId: string, description: string, details?: string) {
  if (condition) {
    passCount++;
    console.log(`[PASS] ${testId}: ${description}`);
  } else {
    failCount++;
    console.error(`[FAIL] ${testId}: ${description}${details ? ` -> ${details}` : ""}`);
  }
}

async function runPatch19Tests() {
  console.log("================================================================================");
  console.log("RUNNING SURGICAL PATCH #19 REGRESSION & REASONING TEST SUITE");
  console.log("================================================================================\n");

  // ============================================================================
  // SECTION A: FOREIGN POLITY SCOPE GUARD
  // ============================================================================
  console.log("--- SECTION A: Foreign Polity Scope Guard ---");

  const qUS = await processCerdasCermatQuery({ question: "siapa presiden pertama amerika serikat" });
  assert(
    /washington/i.test(qUS.answer) && !/soekarno/i.test(qUS.answer),
    "POLITY-01",
    "US first president must be George Washington, NOT Soekarno",
    `actual=${qUS.answer}`
  );

  const qID = await processCerdasCermatQuery({ question: "siapa presiden pertama indonesia" });
  assert(
    /soekarno/i.test(qID.answer),
    "POLITY-02",
    "Indonesian first president must be Ir. Soekarno",
    `actual=${qID.answer}`
  );

  const qVisit = await processCerdasCermatQuery({ question: "Presiden Indonesia yang berkunjung ke Amerika Serikat pertama kali" });
  assert(
    /soekarno/i.test(qVisit.answer),
    "POLITY-03",
    "Presiden Indonesia yang berkunjung ke Amerika must preserve Indonesian entity",
    `actual=${qVisit.answer}`
  );

  // ============================================================================
  // SECTION B: RELATIONAL TARGET CLASSIFICATION
  // ============================================================================
  console.log("\n--- SECTION B: Relational Target Classification ---");

  const rel1 = solveRelationalTarget("gunung tertinggi di dunia terletak di pegunungan apa");
  assert(
    rel1 !== null && /himalaya/i.test(rel1.answer || "") && !/everest/i.test(rel1.answer || ""),
    "REL-01",
    "Highest mountain container target is Himalaya",
    `actual=${rel1?.answer}`
  );

  const qRel1 = await processCerdasCermatQuery({ question: "gunung tertinggi di dunia terletak di pegunungan apa" });
  assert(
    /himalaya/i.test(qRel1.answer) && !/everest/i.test(qRel1.answer),
    "REL-02",
    "aiEngine answers Himalaya for mountain range container",
    `actual=${qRel1.answer}`
  );

  const rel2 = solveRelationalTarget("candi borobudur terletak di provinsi apa");
  assert(
    rel2 !== null && /jawa tengah/i.test(rel2.answer || ""),
    "REL-03",
    "Borobudur province container is Jawa Tengah",
    `actual=${rel2?.answer}`
  );

  const rel3 = solveRelationalTarget("sungai nil berada di benua apa");
  assert(
    rel3 !== null && /afrika/i.test(rel3.answer || ""),
    "REL-04",
    "Nile continent container is Afrika",
    `actual=${rel3?.answer}`
  );

  // ============================================================================
  // SECTION C: BOOLEAN MODUS PONENS
  // ============================================================================
  console.log("\n--- SECTION C: Boolean Modus Ponens & Conditional Logic ---");

  const rModusPonens = analyzeReasoning({ question: "Jika hari ini Senin, maka besok Selasa. Hari ini Senin. Apakah besok Selasa?" });
  assert(
    rModusPonens.intent === "LOGIC" && rModusPonens.resolvedAnswer === "YA",
    "MP-01",
    "Modus Ponens affirms consequent unconditionally (YA)",
    `actual=${rModusPonens.resolvedAnswer}`
  );

  const qMP = await processCerdasCermatQuery({ question: "Jika hari ini Senin, maka besok Selasa. Hari ini Senin. Apakah besok Selasa?" });
  assert(
    qMP.answer === "YA",
    "MP-02",
    "aiEngine routes Modus Ponens to local reasoning engine with answer YA",
    `actual=${qMP.answer}`
  );

  const rModusTollens = analyzeReasoning({ question: "Jika lampu menyala, maka ruangan terang. Ruangan tidak terang. Apakah lampu menyala?" });
  assert(
    rModusTollens.intent === "LOGIC" && rModusTollens.resolvedAnswer === "TIDAK",
    "MP-03",
    "Modus Tollens denies antecedent unconditionally (TIDAK)",
    `actual=${rModusTollens.resolvedAnswer}`
  );

  // ============================================================================
  // SECTION D: RELATIVE TEMPORAL ARITHMETIC
  // ============================================================================
  console.log("\n--- SECTION D: Relative Temporal Arithmetic (Modulo 7) ---");

  const relDay1 = solveRelativeDayOffset("Jika hari kemarin adalah hari Rabu, hari apakah lusa?");
  assert(
    relDay1 !== null && relDay1.answer === "Sabtu",
    "TEMP-01",
    "Yesterday Wed (-1) => Today Thu (0) => Day after tomorrow (+2) is Sabtu",
    `actual=${relDay1?.answer}`
  );

  const qTemp1 = await processCerdasCermatQuery({ question: "Jika hari kemarin adalah hari Rabu, hari apakah lusa?" });
  assert(
    /sabtu/i.test(qTemp1.answer),
    "TEMP-02",
    "aiEngine resolves relative day offset to Sabtu",
    `actual=${qTemp1.answer}`
  );

  const relDay2 = solveRelativeDayOffset("3 hari setelah hari Selasa adalah hari apa?");
  assert(
    relDay2 !== null && relDay2.answer === "Jumat",
    "TEMP-03",
    "3 days after Tuesday is Friday (Jumat)",
    `actual=${relDay2?.answer}`
  );

  // ============================================================================
  // SECTION E: MULTI-STEP WORD PROBLEMS
  // ============================================================================
  console.log("\n--- SECTION E: Multi-step Word Problems (Age & Shopping) ---");

  const age1 = solveAgeProblem("Umur ayah sekarang 40 tahun. Umur anaknya 10 tahun. Berapa tahun lagi umur ayah menjadi dua kali umur anak?");
  assert(
    age1 !== null && /\b20\b/.test(age1.answer),
    "MATH-01",
    "Age ratio equation 40 + x = 2*(10 + x) yields x = 20",
    `actual=${age1?.answer}`
  );

  const qAge1 = await processCerdasCermatQuery({ question: "Umur ayah sekarang 40 tahun. Umur anaknya 10 tahun. Berapa tahun lagi umur ayah menjadi dua kali umur anak?" });
  assert(
    /\b20\b/.test(qAge1.answer),
    "MATH-02",
    "aiEngine resolves age equation deterministically",
    `actual=${qAge1.answer}`
  );

  const shop1 = solveShoppingChange("Ibu membeli 2 kg beras seharga 15.000 per kg dan 1 liter minyak seharga 20.000. Ibu membayar dengan uang 100.000. Berapa kembaliannya?");
  assert(
    shop1 !== null && /50\.?000/.test(shop1.answer),
    "MATH-03",
    "Shopping change 100.000 - 30.000 - 20.000 = 50.000",
    `actual=${shop1?.answer}`
  );

  const qShop1 = await processCerdasCermatQuery({ question: "Ibu membeli 2 kg beras seharga 15.000 per kg dan 1 liter minyak seharga 20.000. Ibu membayar dengan uang 100.000. Berapa kembaliannya?" });
  assert(
    /50\.?000/.test(qShop1.answer),
    "MATH-04",
    "aiEngine resolves shopping change deterministically",
    `actual=${qShop1.answer}`
  );

  const legs1 = solveAnimalLegs("Di sebuah padang rumput ada 10 ekor ayam dan 5 ekor sapi. Berapakah jumlah seluruh kaki hewan-hewan tersebut?");
  assert(
    legs1 !== null && /\b40\b/.test(legs1.answer),
    "MATH-05",
    "Animal legs calculation (10*2 + 5*4) = 40 kaki",
    `actual=${legs1?.answer}`
  );

  const qLegs1 = await processCerdasCermatQuery({ question: "Di sebuah padang rumput ada 10 ekor ayam dan 5 ekor sapi. Berapakah jumlah seluruh kaki hewan-hewan tersebut?" });
  assert(
    /\b40\b/.test(qLegs1.answer),
    "MATH-06",
    "aiEngine resolves animal legs calculation deterministically",
    `actual=${qLegs1.answer}`
  );

  // ============================================================================
  // SECTION F: TRICK WORDING (MASS / WEIGHT EQUILIBRIUM)
  // ============================================================================
  console.log("\n--- SECTION F: Trick Wording (Mass Equilibrium) ---");

  const trapWeight = detectTrapQuestion("Mana yang lebih berat: 1 kg kapas atau 1 kg besi?");
  assert(
    trapWeight.isTrap && /sama berat/i.test(trapWeight.suggestedAnswer || ""),
    "TRICK-01",
    "1 kg kapas vs 1 kg besi detected as mass equilibrium trap",
    `actual=${trapWeight.suggestedAnswer}`
  );

  const qTrick = await processCerdasCermatQuery({ question: "Mana yang lebih berat: 1 kg kapas atau 1 kg besi?" });
  assert(
    /sama berat/i.test(qTrick.answer),
    "TRICK-02",
    "aiEngine answers Sama berat for equal mass trick question",
    `actual=${qTrick.answer}`
  );

  console.log("\n================================================================================");
  console.log(`PATCH #19 TEST SUITE FINISHED: ${passCount} Passed, ${failCount} Failed.`);
  console.log("================================================================================\n");

  if (failCount > 0) {
    process.exit(1);
  }
}

runPatch19Tests().catch((err) => {
  console.error("Test suite crashed:", err);
  process.exit(1);
});
