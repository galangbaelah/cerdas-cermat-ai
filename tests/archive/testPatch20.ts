/**
 * CERDAS CERMAT AI — SURGICAL PATCH #20 REGRESSION & ADVERSARIAL TEST SUITE
 * Location: server/testPatch20.ts
 *
 * Verifies all 10 areas of universal generalization hardening:
 * 1. Foreign country scope
 * 2. Entity vs container
 * 3. Boolean conditional logic (without comma & with apabila)
 * 4. Natural relative-day phrasing (without "jika", informal particles)
 * 5. Age equations (varied questions: kapan, usia kakak/adik)
 * 6. Shopping calculations (@ syntax, kaleng, item)
 * 7. Animal-leg calculations (expanded fauna: laba-laba, kambing, bebek)
 * 8. Mass-equality and inequality traps (1kg vs 1kg, 2kg vs 1kg)
 * 9. False constitutional offices vs historical PM protection
 * 10. Informal riddle phrasing (yg, tp, ga keliatan)
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { solveRelationalTarget } from "../../server/relationalTargetClassifier";
import { solveRelativeDayOffset } from "../../server/temporalEngine";
import { analyzeReasoning } from "../../server/reasoningEngine";
import { solveLocalMath, solveAgeProblem, solveShoppingChange, solveAnimalLegs } from "../../server/localMath";
import { detectTrapQuestion } from "../../server/trapDetector";
import { detectRiddle, solveRiddle } from "../../server/riddleEngine";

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

async function runPatch20Tests() {
  console.log("================================================================================");
  console.log("RUNNING SURGICAL PATCH #20 REGRESSION & ADVERSARIAL SUITE");
  console.log("================================================================================\n");

  // 1. Foreign country scope
  console.log("--- 1. Foreign Country Scope ---");
  const qPH = await processCerdasCermatQuery({ question: "siapa presiden pertama filipina" });
  assert(/aguinaldo/i.test(qPH.answer), "SCOPE-01", "Presiden pertama Filipina resolves to Emilio Aguinaldo", `actual=${qPH.answer}`);

  const qUS = await processCerdasCermatQuery({ question: "presiden ke-1 usa itu siapa" });
  assert(/washington/i.test(qUS.answer), "SCOPE-02", "Presiden ke-1 USA resolves to George Washington", `actual=${qUS.answer}`);

  const qIDVisit = await processCerdasCermatQuery({ question: "Presiden Indonesia yang berkunjung ke Amerika Serikat pertama kali" });
  assert(/soekarno/i.test(qIDVisit.answer), "SCOPE-03", "Presiden Indonesia visiting foreign country remains Soekarno", `actual=${qIDVisit.answer}`);

  // 2. Entity vs Container
  console.log("\n--- 2. Entity vs Container Target ---");
  const rel1 = solveRelationalTarget("danau toba berada di pulau apa");
  assert(rel1 !== null && /sumatera/i.test(rel1.answer || "") && !/toba/i.test(rel1.answer || ""), "CONT-01", "Danau Toba container is Pulau Sumatera", `actual=${rel1?.answer}`);

  const rel2 = solveRelationalTarget("gunung elbrus terletak di pegunungan apa");
  assert(rel2 !== null && /kaukasus/i.test(rel2.answer || ""), "CONT-02", "Gunung Elbrus container is Pegunungan Kaukasus", `actual=${rel2?.answer}`);

  const qEntity = await processCerdasCermatQuery({ question: "apa gunung tertinggi di dunia" });
  assert(/everest/i.test(qEntity.answer), "CONT-03", "Entity question resolves to Everest", `actual=${qEntity.answer}`);

  const qContainer = await processCerdasCermatQuery({ question: "gunung tertinggi di dunia terletak di pegunungan apa" });
  assert(/himalaya/i.test(qContainer.answer), "CONT-04", "Container question resolves to Himalaya", `actual=${qContainer.answer}`);

  // 3. Boolean Conditional Logic
  console.log("\n--- 3. Boolean Conditional Logic (Syntax Loosening) ---");
  const rNoComma = analyzeReasoning({ question: "Jika hari ini Senin maka besok Selasa. Hari ini Senin. Apakah besok Selasa?" });
  assert(rNoComma.intent === "LOGIC" && rNoComma.resolvedAnswer === "YA", "LOGIC-01", "Modus Ponens without comma resolves to YA", `actual=${rNoComma.resolvedAnswer}`);

  const rApabila = analyzeReasoning({ question: "Apabila lampu menyala maka ruangan terang. Ternyata lampu menyala. Apakah ruangan terang?" });
  assert(rApabila.intent === "LOGIC" && rApabila.resolvedAnswer === "YA", "LOGIC-02", "Modus Ponens with 'Apabila' resolves to YA", `actual=${rApabila.resolvedAnswer}`);

  const rTollens = analyzeReasoning({ question: "Jika lampu menyala maka ruangan terang. Ruangan tidak terang. Apakah lampu menyala?" });
  assert(rTollens.intent === "LOGIC" && rTollens.resolvedAnswer === "TIDAK", "LOGIC-03", "Modus Tollens resolves to TIDAK", `actual=${rTollens.resolvedAnswer}`);

  // 4. Natural Relative-Day Phrasing
  console.log("\n--- 4. Natural Relative-Day Phrasing ---");
  const day1 = solveRelativeDayOffset("kalau kemarin itu Rabu, hari apa lusa?");
  assert(day1 !== null && day1.answer === "Sabtu", "DAY-01", "'kalau kemarin itu Rabu, hari apa lusa?' -> Sabtu", `actual=${day1?.answer}`);

  const day2 = solveRelativeDayOffset("misal kemarin tuh hari Rabu, besok hari apa?");
  assert(day2 !== null && day2.answer === "Jumat", "DAY-02", "'misal kemarin tuh hari Rabu, besok hari apa?' -> Jumat", `actual=${day2?.answer}`);

  const day3 = solveRelativeDayOffset("kemarin hari rabu, hari apakah lusa?");
  assert(day3 !== null && day3.answer === "Sabtu", "DAY-03", "'kemarin hari rabu, hari apakah lusa?' -> Sabtu", `actual=${day3?.answer}`);

  // 5. Age Equations
  console.log("\n--- 5. Generalized Age Equations ---");
  const age1 = solveAgeProblem("Usia kakak 24 tahun, usia adik 6 tahun. Berapa tahun lagi usia kakak menjadi 2 kali usia adik?");
  assert(age1 !== null && /\b12\b/.test(age1.answer), "AGE-01", "24/6/2 ratio yields 12 tahun", `actual=${age1?.answer}`);

  const age2 = solveAgeProblem("Umur paman 30 tahun, keponakan 6 tahun. Kapan umur paman menjadi 3 kali umur keponakan?");
  assert(age2 !== null && /\b6\b/.test(age2.answer), "AGE-02", "30/6/3 ratio with 'Kapan' yields 6 tahun", `actual=${age2?.answer}`);

  // 6. Shopping Calculations
  console.log("\n--- 6. Shopping Calculations (@ syntax & kaleng) ---");
  const shop1 = solveShoppingChange("Budi membeli 5 buah pulpen @ 3.000 dan 1 buku seharga 10.000. Membayar dengan 50.000. Berapa uang kembaliannya?");
  assert(shop1 !== null && /25\.?000/.test(shop1.answer), "SHOP-01", "Shopping with @ syntax yields 25.000", `actual=${shop1?.answer}`);

  const shop2 = solveShoppingChange("Ibu beli 3 kg gula seharga 12.000 per kg dan 2 kaleng susu seharga 15.000. Ibu bayar uang 100.000. Berapa kembaliannya?");
  assert(shop2 !== null && /34\.?000/.test(shop2.answer), "SHOP-02", "Shopping with kaleng yields 34.000", `actual=${shop2?.answer}`);

  // 7. Animal-Leg Calculations
  console.log("\n--- 7. Biological Leg Calculations ---");
  const leg1 = solveAnimalLegs("Ada 5 ekor kambing dan 8 ekor bebek. Berapa jumlah seluruh kakinya?");
  assert(leg1 !== null && /\b36\b/.test(leg1.answer), "LEG-01", "5 kambing + 8 bebek = 36 kaki", `actual=${leg1?.answer}`);

  const leg2 = solveAnimalLegs("Ada 4 ekor sapi, 3 ekor ayam, dan 2 ekor laba-laba. Berapa total kakinya?");
  assert(leg2 !== null && /\b38\b/.test(leg2.answer), "LEG-02", "4 sapi + 3 ayam + 2 laba-laba = 38 kaki", `actual=${leg2?.answer}`);

  // 8. Mass-Equality and Inequality Traps
  console.log("\n--- 8. Mass Traps (Equilibrium & Inequality) ---");
  const trapEqual = detectTrapQuestion("Mana yang lebih berat: 1 kg kapas atau 1 kg besi?");
  assert(trapEqual.isTrap && /sama berat/i.test(trapEqual.suggestedAnswer || ""), "MASS-01", "1 kg kapas vs 1 kg besi detected as sama berat", `actual=${trapEqual.suggestedAnswer}`);

  const trapUnequal = detectTrapQuestion("Mana yang lebih berat: 2 kg kapas atau 1 kg besi?");
  assert(trapUnequal.isTrap && /2 kg kapas/i.test(trapUnequal.suggestedAnswer || ""), "MASS-02", "2 kg kapas vs 1 kg besi yields 2 kg kapas", `actual=${trapUnequal.suggestedAnswer}`);

  // 9. False Constitutional Offices vs Historical PM
  console.log("\n--- 9. Constitutional Offices ---");
  const trapPMCurrent = detectTrapQuestion("Siapa perdana menteri Indonesia yang menjabat sekarang?");
  assert(trapPMCurrent.isTrap && /tidak ada/i.test(trapPMCurrent.suggestedAnswer || ""), "CONST-01", "Current Indonesian PM detected as tidak ada", `actual=${trapPMCurrent.suggestedAnswer}`);

  const trapPMHist = detectTrapQuestion("Siapa perdana menteri pertama Indonesia?");
  assert(!trapPMHist.isTrap, "CONST-02", "Historical Indonesian PM is NOT trapped as 'tidak ada'", `isTrap=${trapPMHist.isTrap}`);

  // 10. Informal Riddle Phrasing
  console.log("\n--- 10. Informal Riddle Phrasing ---");
  const rInformal1 = solveRiddle("yg di depan mata tp ga keliatan");
  assert(rInformal1 !== null && /bulu mata/i.test(rInformal1.answer), "RIDDLE-01", "'yg di depan mata tp ga keliatan' detected as Bulu mata", `actual=${rInformal1?.answer}`);

  const rInformal2 = solveRiddle("apaan yg di depan mata tp ga keliatan");
  assert(rInformal2 !== null && /bulu mata/i.test(rInformal2.answer), "RIDDLE-02", "'apaan yg di depan mata tp ga keliatan' detected as Bulu mata", `actual=${rInformal2?.answer}`);

  console.log("\n================================================================================");
  console.log(`PATCH #20 TEST SUITE FINISHED: ${passCount} Passed, ${failCount} Failed.`);
  console.log("================================================================================\n");

  if (failCount > 0) {
    process.exit(1);
  }
}

runPatch20Tests().catch((err) => {
  console.error("Patch 20 tests crashed:", err);
  process.exit(1);
});
