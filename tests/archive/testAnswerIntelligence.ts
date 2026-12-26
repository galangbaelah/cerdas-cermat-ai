/**
 * SURGICAL PATCH #17 — UNIVERSAL ANSWER INTELLIGENCE & CONFLICT RESOLVER TEST SUITE
 * Location: server/testAnswerIntelligence.ts
 *
 * Tests all 8 core areas:
 * 1. Strategy selection (DIRECT_LOCAL, PREMISE_MISMATCH, AMBIGUOUS, OPTION, MULTIPLE_OPTION, MATH, TEMPORAL, TRANSLATION, RIDDLE, KNOWLEDGE)
 * 2. Deterministic priority (Deterministic solvers must never be overridden by AI)
 * 3. Conflict resolution (Factual, Translation, Premise, Negation, Temporal, Mathematical, Riddle, Option)
 * 4. Discord conversational phrasing (Natural, informal queries with slang and particles)
 */

import {
  selectStrategy,
  resolveAnswerConflict,
  analyzeAnswerIntelligence,
  AnswerCandidate,
} from "../../server/answerIntelligence";
import { processCerdasCermatQuery } from "../../server/aiEngine";

let passCount = 0;
let failCount = 0;

function assert(condition: boolean, testId: string, description: string, detail?: string) {
  if (condition) {
    passCount++;
    console.log(`[PASS] ${testId}: ${description}`);
  } else {
    failCount++;
    console.error(`[FAIL] ${testId}: ${description}${detail ? ` -> ${detail}` : ""}`);
  }
}

async function runTestSuite() {
  console.log("==================================================");
  console.log("SURGICAL PATCH #17 — ANSWER INTELLIGENCE TEST SUITE");
  console.log("==================================================");

  // ==========================================================================
  // SECTION 1: STRATEGY SELECTION (10 tests)
  // ==========================================================================
  console.log("\n--- SECTION 1: STRATEGY SELECTION ---");

  const s1 = selectStrategy('org prtm yg typng "aku sayang kamu" dpt 10k');
  assert(s1 === "DIRECT_LOCAL", "S01", "Chat fast typing challenge selected DIRECT_LOCAL", `got ${s1}`);

  const s2 = selectStrategy("Apa arti 'main' dalam kalimat 'children play outside'?");
  assert(s2 === "PREMISE_MISMATCH", "S02", "Premise mismatch query selected PREMISE_MISMATCH", `got ${s2}`);

  const s3 = selectStrategy("Main itu apa ya?");
  assert(s3 === "AMBIGUOUS", "S03", "Ambiguous polysemy query selected AMBIGUOUS", `got ${s3}`);

  const s4 = selectStrategy("Ibukota Australia adalah:\nA. Sydney\nB. Canberra\nC. Melbourne");
  assert(s4 === "OPTION", "S04", "Single-choice option question selected OPTION", `got ${s4}`);

  const s5 = selectStrategy("Pilihlah tepat dua mamalia:\nA. Kucing\nB. Paus\nC. Buaya\nD. Elang");
  assert(s5 === "MULTIPLE_OPTION", "S05", "Multiple-choice option question selected MULTIPLE_OPTION", `got ${s5}`);

  const s6 = selectStrategy("2/3 + 4/6 berapa?");
  assert(s6 === "MATH", "S06", "Fraction math query selected MATH", `got ${s6}`);

  const s7 = selectStrategy("Siapa juara Piala Dunia 2026?");
  assert(s7 === "TEMPORAL", "S07", "Future sports query selected TEMPORAL", `got ${s7}`);

  const s8 = selectStrategy("Apa bahasa Inggrisnya cat?");
  assert(s8 === "TRANSLATION", "S08", "Translation query selected TRANSLATION", `got ${s8}`);

  const s9 = selectStrategy("Semakin banyak diambil semakin besar?");
  assert(s9 === "RIDDLE", "S09", "Classic riddle selected RIDDLE", `got ${s9}`);

  const s10 = selectStrategy("Berapa jumlah provinsi di Indonesia saat ini?");
  assert(s10 === "KNOWLEDGE", "S10", "Factual question selected KNOWLEDGE", `got ${s10}`);

  // ==========================================================================
  // SECTION 2: DETERMINISTIC PRIORITY (6 tests)
  // ==========================================================================
  console.log("\n--- SECTION 2: DETERMINISTIC PRIORITY ---");

  // Local option solver must override AI hallucination
  const optRes = analyzeAnswerIntelligence({
    question: "Ibu kota Australia adalah:\nA. Sydney\nB. Canberra\nC. Melbourne\nD. Perth",
    candidates: [
      { answer: "B. Canberra", source: "LOCAL", confidence: 100 },
      { answer: "A. Sydney", source: "GEMINI", confidence: 95 },
    ],
  });
  assert(
    optRes.selectedAnswer.includes("Canberra") && optRes.confidence === "HIGH",
    "P01",
    "Local option solver overrides incorrect AI option candidate",
    `got ${optRes.selectedAnswer}`
  );

  // Exact math solver must override imprecise AI candidate
  const mathRes = analyzeAnswerIntelligence({
    question: "2/3 + 4/6 berapa?",
    candidates: [
      { answer: "4/3", source: "LOCAL", confidence: 100 },
      { answer: "1", source: "GROQ", confidence: 90 },
    ],
  });
  assert(
    mathRes.selectedAnswer === "4/3" && mathRes.confidence === "HIGH",
    "P02",
    "Exact rational math fraction solver overrides approximate AI calculation",
    `got ${mathRes.selectedAnswer}`
  );

  // Local riddle solver overrides AI guess
  const riddleRes = analyzeAnswerIntelligence({
    question: "Semakin banyak diambil semakin besar",
    candidates: [
      { answer: "Lubang (Hole)", source: "LOCAL", confidence: 100 },
      { answer: "Parit", source: "GROQ", confidence: 85 },
    ],
  });
  assert(
    riddleRes.selectedAnswer.toLowerCase().includes("lubang"),
    "P03",
    "Deterministic riddle solver overrides AI answer",
    `got ${riddleRes.selectedAnswer}`
  );

  // Deterministic knowledge overrides hallucinated historical candidate
  const factRes = analyzeAnswerIntelligence({
    question: "Siapa presiden pertama Indonesia?",
    candidates: [
      { answer: "Ir. Soekarno", source: "LOCAL", confidence: 100 },
      { answer: "Soeharto", source: "GEMINI", confidence: 90 },
    ],
  });
  assert(
    factRes.selectedAnswer.includes("Soekarno") && factRes.confidence === "HIGH",
    "P04",
    "Deterministic historical fact overrides hallucinated AI candidate",
    `got ${factRes.selectedAnswer}`
  );

  // Directional translation overrides opposite sense
  const transRes = analyzeAnswerIntelligence({
    question: "Apa bahasa Inggrisnya cat?",
    candidates: [
      { answer: "paint", source: "LOCAL", confidence: 100 },
      { answer: "cat", source: "GROQ", confidence: 95 },
    ],
  });
  assert(
    transRes.selectedAnswer.toLowerCase() === "paint",
    "P05",
    "ID->EN directional translation preserves paint over cat",
    `got ${transRes.selectedAnswer}`
  );

  // Premise mismatch rejects AI answer
  const premRes = analyzeAnswerIntelligence({
    question: "Apa arti 'main' dalam kalimat 'children play outside'?",
    candidates: [
      { answer: "bermain", source: "GEMINI", confidence: 95 },
    ],
  });
  assert(
    premRes.selectedAnswer === "" && premRes.conflict === true,
    "P06",
    "Premise mismatch suppresses hallucinated AI answer",
    `got ${premRes.selectedAnswer}`
  );

  // ==========================================================================
  // SECTION 3: CONFLICT RESOLVER BY CONFLICT CLASS (16 tests)
  // ==========================================================================
  console.log("\n--- SECTION 3: CONFLICT RESOLUTION ---");

  // 1. FACTUAL_CONFLICT
  const cFactual = resolveAnswerConflict("Siapa presiden pertama Indonesia?", [
    { answer: "Ir. Soekarno", source: "KNOWLEDGE", confidence: 100 },
    { answer: "Soeharto", source: "GEMINI", confidence: 90 },
  ]);
  assert(
    cFactual.conflict === true && cFactual.conflictType === "FACTUAL_CONFLICT" && cFactual.selectedAnswer.includes("Soekarno"),
    "C01",
    "FACTUAL_CONFLICT correctly classified and resolved to Soekarno",
    `type: ${cFactual.conflictType}, selected: ${cFactual.selectedAnswer}`
  );

  const cProv = resolveAnswerConflict("Berapa jumlah provinsi di Indonesia saat ini?", [
    { answer: "38 Provinsi", source: "LOCAL", confidence: 100 },
    { answer: "34 Provinsi", source: "GEMINI", confidence: 90 },
  ]);
  assert(
    cProv.conflict === true && cProv.selectedAnswer.includes("38"),
    "C02",
    "Factual province count resolved to 38 Provinsi",
    `selected: ${cProv.selectedAnswer}`
  );

  // 2. TRANSLATION_CONFLICT
  const cTrans = resolveAnswerConflict("Apa bahasa Inggrisnya cat?", [
    { answer: "paint", source: "LOCAL", confidence: 100 },
    { answer: "cat / kucing", source: "GROQ", confidence: 90 },
  ]);
  assert(
    cTrans.conflict === true && cTrans.conflictType === "TRANSLATION_CONFLICT" && cTrans.selectedAnswer.toLowerCase() === "paint",
    "C03",
    "TRANSLATION_CONFLICT correctly classified and resolved to paint",
    `type: ${cTrans.conflictType}, selected: ${cTrans.selectedAnswer}`
  );

  const cTransId = resolveAnswerConflict("Apa bahasa Indonesianya cat?", [
    { answer: "kucing", source: "LOCAL", confidence: 100 },
    { answer: "cat tembok", source: "GROQ", confidence: 90 },
  ]);
  assert(
    cTransId.conflict === true && cTransId.selectedAnswer === "kucing",
    "C04",
    "EN->ID translation correctly resolved to kucing",
    `selected: ${cTransId.selectedAnswer}`
  );

  // 3. PREMISE_CONFLICT
  const cPremise = resolveAnswerConflict("Apa arti 'main' dalam kalimat 'children play outside'?", [
    { answer: "bermain", source: "GEMINI", confidence: 95 },
  ]);
  assert(
    cPremise.conflict === true && cPremise.conflictType === "PREMISE_CONFLICT" && cPremise.confidence === "LOW",
    "C05",
    "PREMISE_CONFLICT correctly classified with LOW confidence",
    `type: ${cPremise.conflictType}, confidence: ${cPremise.confidence}`
  );

  // 4. NEGATION_CONFLICT
  const cNeg = resolveAnswerConflict("Manakah yang BUKAN mamalia?", [
    { answer: "Buaya", source: "LOCAL", confidence: 100 },
    { answer: "Kucing", source: "GEMINI", confidence: 90 },
  ]);
  assert(
    cNeg.conflict === true && cNeg.conflictType === "NEGATION_CONFLICT" && cNeg.selectedAnswer === "Buaya",
    "C06",
    "NEGATION_CONFLICT correctly classified and non-mammal entity selected",
    `type: ${cNeg.conflictType}, selected: ${cNeg.selectedAnswer}`
  );

  const cKecuali = resolveAnswerConflict("Semua berikut adalah mamalia KECUALI:", [
    { answer: "Paus", source: "GROQ", confidence: 90 },
    { answer: "Buaya", source: "LOCAL", confidence: 100 },
  ]);
  assert(
    cKecuali.conflict === true && cKecuali.selectedAnswer === "Buaya",
    "C07",
    "KECUALI constraint selects non-mammal entity",
    `selected: ${cKecuali.selectedAnswer}`
  );

  // 5. TEMPORAL_CONFLICT
  const cTempFuture = resolveAnswerConflict("Siapa juara Piala Dunia 2026?", [
    { answer: "Brazil", source: "GEMINI", confidence: 95 },
  ]);
  assert(
    cTempFuture.selectedAnswer === "" && cTempFuture.confidence === "HIGH",
    "C08",
    "TEMPORAL_CONFLICT suppresses future unresolved event to empty string",
    `selected: "${cTempFuture.selectedAnswer}"`
  );

  const cTempPast = resolveAnswerConflict("Siapa juara Piala Dunia 2022?", [
    { answer: "Argentina", source: "LOCAL", confidence: 100 },
    { answer: "Prancis", source: "GEMINI", confidence: 90 },
  ]);
  assert(
    cTempPast.selectedAnswer === "Argentina" && cTempPast.confidence === "HIGH",
    "C09",
    "Temporal historical event selects Argentina",
    `selected: ${cTempPast.selectedAnswer}`
  );

  // 6. MATHEMATICAL_CONFLICT
  const cMath = resolveAnswerConflict("2/3 + 4/6 berapa?", [
    { answer: "4/3", source: "LOCAL", confidence: 100 },
    { answer: "6/9", source: "GROQ", confidence: 90 },
  ]);
  assert(
    cMath.conflict === true && cMath.conflictType === "MATHEMATICAL_CONFLICT" && cMath.selectedAnswer === "4/3",
    "C10",
    "MATHEMATICAL_CONFLICT resolved to exact reduced fraction 4/3",
    `type: ${cMath.conflictType}, selected: ${cMath.selectedAnswer}`
  );

  const cDecimal = resolveAnswerConflict("2,5 + 3,5 berapa?", [
    { answer: "6", source: "LOCAL", confidence: 100 },
    { answer: "5.5", source: "GEMINI", confidence: 80 },
  ]);
  assert(
    cDecimal.conflict === true && cDecimal.selectedAnswer === "6",
    "C11",
    "Indonesian comma decimal arithmetic resolved to 6",
    `selected: ${cDecimal.selectedAnswer}`
  );

  // 7. RIDDLE_CONFLICT
  const cRiddle1 = resolveAnswerConflict("Semakin banyak diambil semakin besar", [
    { answer: "Lubang (Hole)", source: "LOCAL", confidence: 100 },
    { answer: "Parit", source: "GEMINI", confidence: 90 },
  ]);
  assert(
    cRiddle1.conflict === true && cRiddle1.conflictType === "RIDDLE_CONFLICT" && cRiddle1.selectedAnswer.includes("Lubang"),
    "C12",
    "RIDDLE_CONFLICT resolved to Lubang",
    `type: ${cRiddle1.conflictType}, selected: ${cRiddle1.selectedAnswer}`
  );

  const cRiddle2 = resolveAnswerConflict("Apa yang punya tangan tetapi tidak bisa memegang?", [
    { answer: "Jam (Clock)", source: "LOCAL", confidence: 100 },
    { answer: "Robot", source: "GROQ", confidence: 90 },
  ]);
  assert(
    cRiddle2.conflict === true && cRiddle2.selectedAnswer.includes("Jam"),
    "C13",
    "Hands clock riddle resolved to Jam (Clock)",
    `selected: ${cRiddle2.selectedAnswer}`
  );

  // 8. SEMANTIC / FORMAT EQUIVALENCE
  const cEquiv1 = resolveAnswerConflict("Siapa presiden pertama Indonesia?", [
    { answer: "Ir. Soekarno", source: "LOCAL", confidence: 100 },
    { answer: "Soekarno", source: "GEMINI", confidence: 95 },
  ]);
  assert(
    cEquiv1.conflict === false && cEquiv1.verificationStatus === "SEMANTIC_EQUIVALENT",
    "C14",
    "Ir. Soekarno <=> Soekarno recognized as SEMANTIC_EQUIVALENT without conflict",
    `status: ${cEquiv1.verificationStatus}`
  );

  const cEquiv2 = resolveAnswerConflict("Ibu kota Australia adalah:\nA. Sydney\nB. Canberra", [
    { answer: "B. Canberra", source: "LOCAL", confidence: 100 },
    { answer: "Canberra", source: "GROQ", confidence: 95 },
  ]);
  assert(
    cEquiv2.conflict === false,
    "C15",
    "Option label B. Canberra <=> Canberra recognized as equivalent without conflict",
    `conflict: ${cEquiv2.conflict}`
  );

  const cEquiv3 = resolveAnswerConflict("Berapa 13 dibagi 2?", [
    { answer: "6.5", source: "LOCAL", confidence: 100 },
    { answer: "13/2", source: "GEMINI", confidence: 95 },
  ]);
  assert(
    cEquiv3.conflict === false,
    "C16",
    "Numeric decimal 6.5 <=> fraction 13/2 recognized as equivalent",
    `conflict: ${cEquiv3.conflict}`
  );

  // ==========================================================================
  // SECTION 4: DISCORD CONVERSATIONAL PHRASING (8 tests)
  // ==========================================================================
  console.log("\n--- SECTION 4: DISCORD CONVERSATIONAL PHRASING ---");

  const dummyGetGenAI = () => ({} as any);
  const ask = (q: string) => processCerdasCermatQuery({ question: q, mode: "NORMAL", getGenAI: dummyGetGenAI });

  // "ibukota jepang apa"
  const qD1 = await ask("ibukota jepang apa");
  assert(
    qD1.answer.toLowerCase() === "tokyo",
    "D01",
    "'ibukota jepang apa' -> 'Tokyo'",
    `got "${qD1.answer}"`
  );

  // "planet paling gede apaan"
  const qD2 = await ask("planet paling gede apaan");
  assert(
    qD2.answer.toLowerCase() === "jupiter",
    "D02",
    "'planet paling gede apaan' -> 'Jupiter'",
    `got "${qD2.answer}"`
  );

  // "ibukota thailan apa ya"
  const qD3 = await ask("ibukota thailan apa ya");
  assert(
    qD3.answer.toLowerCase() === "bangkok",
    "D03",
    "'ibukota thailan apa ya' -> 'Bangkok'",
    `got "${qD3.answer}"`
  );

  // "yg punya tangan tapi ga bisa megang apa"
  const qD4 = await ask("yg punya tangan tapi ga bisa megang apa");
  assert(
    qD4.answer.toLowerCase().includes("jam"),
    "D04",
    "'yg punya tangan tapi ga bisa megang apa' -> 'Jam (Clock)'",
    `got "${qD4.answer}"`
  );

  // "2/3 + 4/6 berapa"
  const qD5 = await ask("2/3 + 4/6 berapa");
  assert(
    qD5.answer === "4/3",
    "D05",
    "'2/3 + 4/6 berapa' -> '4/3'",
    `got "${qD5.answer}"`
  );

  // "cat bahasa inggrisnya apa sih"
  const qD6 = await ask("cat bahasa inggrisnya apa sih");
  assert(
    qD6.answer.toLowerCase() === "paint",
    "D06",
    "'cat bahasa inggrisnya apa sih' -> 'paint'",
    `got "${qD6.answer}"`
  );

  // "main itu apa ya"
  const qD7 = await ask("main itu apa ya");
  assert(
    qD7.answer.startsWith("Ambigu:"),
    "D07",
    "'main itu apa ya' -> 'Ambigu:'",
    `got "${qD7.answer}"`
  );

  // "siapa presiden pertama indonesia dong"
  const qD8 = await ask("siapa presiden pertama indonesia dong");
  assert(
    qD8.answer.includes("Soekarno"),
    "D08",
    "'siapa presiden pertama indonesia dong' -> 'Soekarno'",
    `got "${qD8.answer}"`
  );

  console.log("\n==================================================");
  console.log(`TOTAL TESTS: ${passCount + failCount} | PASSED: ${passCount} | FAILED: ${failCount}`);
  console.log("==================================================");

  if (failCount > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
