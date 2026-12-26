/**
 * CERDAS CERMAT AI — SURGICAL PATCH #18 REGRESSION & REASONING TEST SUITE
 * Location: server/testPatch18.ts
 *
 * Verifies the 8 failures discovered by Generalization Audit #4:
 * 1. RS03: Syllogism / Option Regex Collision (structural logic vs options)
 * 2. RD10: Generic Transformation Riddle Analyzer (rotations, glyphs, 9->6 diff 3, 6->9, 8 invariant)
 * 3. TP04: Premise Tokenization with Contractions (today's, don't, can't, children's)
 * 4. TP06/TP07: Canonical Answer Compression (kencan, ringan, Tokyo, paint, prefix preservation)
 * 5. CP04: Conservative Morphological Lemma Relations (run->running, cat->mengecat, no false substrings)
 * 6. CP09: Contextual Sense Disambiguation (book flight vs book read, date fruit vs date time)
 * 7. NG10: Negative Polarity Candidate Shield (Soekarno/Hatta rejected for non-signers, Sukarni accepted)
 * 8. Constraint Reasoning module exports and priority verification
 */

import {
  extractSemanticConstraints,
  validateCandidateAgainstConstraints,
  resolveCanonicalAnswer,
  canonicalizeAnswer,
  solveTransformationRiddle,
  resolveContextualSense,
} from "../server/constraintReasoning";
import { parseOptionsFromQuestion, detectOptionStructure } from "../server/quizUtils";
import { analyzeAmbiguity } from "../server/ambiguityEngine";
import { processCerdasCermatQuery } from "../server/aiEngine";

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

async function runTestSuite() {
  console.log("================================================================================");
  console.log("RUNNING SURGICAL PATCH #18 REGRESSION & REASONING TEST SUITE");
  console.log("================================================================================\n");

  // ============================================================================
  // FAILURE #1: RS03 — SYLLOGISM / OPTION REGEX COLLISION
  // ============================================================================
  console.log("--- 1. RS03: Syllogism / Option Regex Collision ---");

  const syl1 = "Tidak ada A yang merupakan B. Semua C adalah A. Apakah ada C yang merupakan B?";
  const opts1 = parseOptionsFromQuestion(syl1);
  const struct1 = detectOptionStructure(syl1);
  assert(opts1.size === 0 && !struct1.hasOptions, "RS03-A", "Formal logic syllogism must NOT be classified as options", `size=${opts1.size}, hasOptions=${struct1.hasOptions}`);

  const syl2 = "Semua A adalah B. Sebagian B adalah C. Apakah semua A pasti C?";
  const opts2 = parseOptionsFromQuestion(syl2);
  const struct2 = detectOptionStructure(syl2);
  assert(opts2.size === 0 && !struct2.hasOptions, "RS03-B", "Quantified syllogism must remain reasoning", `size=${opts2.size}`);

  const syl3 = "Semua A adalah B. Semua C adalah A.";
  const opts3 = parseOptionsFromQuestion(syl3);
  assert(opts3.size === 0, "RS03-C", "Simple syllogism premises must NOT trigger false option B match", `size=${opts3.size}`);

  const naturalSentence = "Vitamin B. Apakah vitamin B larut dalam air?";
  const optsNat = parseOptionsFromQuestion(naturalSentence);
  assert(optsNat.size === 0, "RS03-D", "Natural sentence boundary with Vitamin B must NOT trigger option block", `size=${optsNat.size}`);

  const bloodSentence = "Golongan darah A. Apakah golongan darah A dapat menerima donor dari B?";
  const optsBlood = parseOptionsFromQuestion(bloodSentence);
  assert(optsBlood.size === 0, "RS03-E", "Golongan darah A/B must NOT be parsed as options", `size=${optsBlood.size}`);

  // Genuine options must STILL be parsed accurately:
  const genuineMC = "A. Kucing B. Anjing C. Buaya";
  const optsMC = parseOptionsFromQuestion(genuineMC);
  assert(optsMC.size === 3 && optsMC.get("A") === "Kucing" && optsMC.get("C") === "Buaya", "RS03-F", "Inline options A. Kucing B. Anjing C. Buaya are parsed accurately", `size=${optsMC.size}`);

  const lowercaseMC = "a. kucing b. anjing c. buaya";
  const optsLower = parseOptionsFromQuestion(lowercaseMC);
  assert(optsLower.size === 3 && optsLower.has("A") && optsLower.has("B") && optsLower.has("C"), "RS03-G", "Lowercase inline options a. b. c. are parsed accurately", `size=${optsLower.size}`);

  const multilineMC = "Yang merupakan mamalia:\nA. Paus\nB. Buaya\nC. Elang";
  const optsMulti = parseOptionsFromQuestion(multilineMC);
  assert(optsMulti.size === 3 && optsMulti.get("A") === "Paus", "RS03-H", "Multiline options A-C parsed accurately", `size=${optsMulti.size}`);

  // Syllogism query execution check
  const resSyl1 = await processCerdasCermatQuery({ question: syl1 });
  assert(/tidak/i.test(resSyl1.answer), "RS03-I", "Syllogism query resolves to TIDAK", `got: ${resSyl1.answer}`);

  // ============================================================================
  // FAILURE #2: RD10 — VISUAL / TRANSFORMATION RIDDLE REASONING
  // ============================================================================
  console.log("\n--- 2. RD10: Generic Transformation Riddle Reasoning ---");

  const r1 = solveTransformationRiddle("Angka berapa yang jika dibalik berkurang tiga nilainya?");
  assert(r1.isTransformation && r1.answer === "9" && r1.originalValue === 9 && r1.resultValue === 6 && r1.targetDifference === 3, "RD10-A", "Solves 9 -> 6 rotation decrease 3", `ans=${r1.answer}`);

  const r2 = solveTransformationRiddle("Angka berapa yang jika diputar 180 derajat bertambah tiga nilainya?");
  assert(r2.isTransformation && r2.answer === "6" && r2.originalValue === 6 && r2.resultValue === 9 && r2.targetDifference === 3, "RD10-B", "Solves 6 -> 9 rotation increase 3", `ans=${r2.answer}`);

  const r3 = solveTransformationRiddle("Angka berapa yang jika diputar 180 derajat nilainya tetap sama?");
  assert(r3.isTransformation && r3.answer?.includes("8"), "RD10-C", "Solves rotational invariant number 8/0", `ans=${r3.answer}`);

  const rNon = solveTransformationRiddle("Berapa hasil dari lima ditambah tujuh?");
  assert(!rNon.isTransformation, "RD10-D", "Non-transformation arithmetic question returns isTransformation=false");

  // Query engine execution check
  const resRiddle = await processCerdasCermatQuery({ question: "Angka berapa yang jika dibalik berkurang tiga nilainya?" });
  assert(/9|sembilan/i.test(resRiddle.answer), "RD10-E", "AI Engine returns 9 for rotation decrease riddle", `got: ${resRiddle.answer}`);

  // ============================================================================
  // FAILURE #3: TP04 — PREMISE TOKENIZATION WITH CONTRACTIONS
  // ============================================================================
  console.log("\n--- 3. TP04: Premise Tokenization with Contractions ---");

  const ambDate = analyzeAmbiguity("Apa arti 'date' dalam kalimat 'what is today's date'?");
  assert(ambDate.status === "CLEAR" && ambDate.resolvedAnswer === "tanggal", "TP04-A", "'date' recognized inside 'today's date' with contraction", `status=${ambDate.status}, ans=${ambDate.resolvedAnswer}`);

  const ambDont = analyzeAmbiguity("Apa arti 'bank' dalam kalimat 'don't swim near the river bank'?");
  assert(ambDont.status === "CLEAR" && ambDont.resolvedAnswer === "tepi sungai", "TP04-B", "'bank' recognized in sentence with 'don't'", `status=${ambDont.status}, ans=${ambDont.resolvedAnswer}`);

  const ambCant = analyzeAmbiguity("Apa arti 'book' dalam kalimat 'we can't book the flight ticket today'?");
  assert(ambCant.status === "CLEAR" && ambCant.resolvedAnswer === "memesan", "TP04-C", "'book' recognized in sentence with 'can't'", `status=${ambCant.status}, ans=${ambCant.resolvedAnswer}`);

  const ambSoftware = analyzeAmbiguity("Apa arti 'run' dalam kalimat 'the software's running on linux'?");
  assert(ambSoftware.status === "CLEAR" && ambSoftware.resolvedAnswer === "berjalan", "TP04-D", "'run' recognized with possessive contraction software's and running", `status=${ambSoftware.status}, ans=${ambSoftware.resolvedAnswer}`);

  // Strict containment verification: Unrelated word must NOT match
  const ambMismatch = analyzeAmbiguity("Apa arti 'cat' dalam kalimat 'what is today's date'?");
  assert(ambMismatch.status === "PREMISE_MISMATCH", "TP04-E", "Unrelated word 'cat' in 'today's date' correctly triggers PREMISE_MISMATCH", `status=${ambMismatch.status}`);

  // ============================================================================
  // FAILURE #4 + #5: TP06 / TP07 — CANONICAL ANSWER COMPRESSION
  // ============================================================================
  console.log("\n--- 4. TP06/TP07: Canonical Answer Compression ---");

  const c1 = canonicalizeAnswer("janji temu romantis dengan pasangan");
  assert(c1 === "kencan", "TP06-A", "Compresses 'janji temu romantis dengan pasangan' to 'kencan'", `got: ${c1}`);

  const c2 = canonicalizeAnswer("tidak berat / enteng (lawan kata heavy)");
  assert(c2 === "ringan", "TP07-A", "Compresses 'tidak berat / enteng (lawan kata heavy)' to 'ringan'", `got: ${c2}`);

  const c3 = canonicalizeAnswer("the capital city of Japan");
  assert(c3 === "Tokyo", "TP06-B", "Compresses 'the capital city of Japan' to 'Tokyo'", `got: ${c3}`);

  const c4 = canonicalizeAnswer("to apply paint");
  assert(c4 === "paint", "TP06-C", "Compresses 'to apply paint' to 'paint'", `got: ${c4}`);

  // Preserves option letter prefixes
  const c5 = canonicalizeAnswer("C. Buaya");
  assert(c5 === "C. Buaya", "TP06-D", "Preserves option prefix 'C. Buaya'", `got: ${c5}`);

  const c6 = canonicalizeAnswer("B. Canberra");
  assert(c6 === "B. Canberra", "TP06-E", "Preserves option prefix 'B. Canberra'", `got: ${c6}`);

  // Does not blindly destroy valid multi-word answers
  const c7 = resolveCanonicalAnswer("Ir. Soekarno", "Siapa presiden pertama Indonesia?");
  assert(c7 === "Ir. Soekarno", "TP06-F", "resolveCanonicalAnswer preserves multi-word proper name", `got: ${c7}`);

  // ============================================================================
  // FAILURE #6: CP04 — MORPHOLOGICAL LEMMA RELATIONS
  // ============================================================================
  console.log("\n--- 5. CP04: Conservative Morphological Lemma Relations ---");

  const ambRun = analyzeAmbiguity("Apa arti 'run' dalam kalimat 'the software is running on linux'?");
  assert(ambRun.status === "CLEAR" && ambRun.resolvedAnswer === "berjalan", "CP04-A", "'run' matches inflection 'running'", `status=${ambRun.status}, ans=${ambRun.resolvedAnswer}`);

  const ambPlay = analyzeAmbiguity("Apa arti 'play' dalam kalimat 'the children were playing soccer'?");
  assert(ambPlay.status === "CLEAR", "CP04-B", "'play' matches inflection 'playing'", `status=${ambPlay.status}`);

  const ambCatId = analyzeAmbiguity("Apa bahasa Inggrisnya 'cat' dalam kalimat 'Ayah sedang mengecat pagar rumah'?");
  assert(ambCatId.status === "CLEAR" && ambCatId.resolvedAnswer === "paint", "CP04-C", "Indonesian 'cat' matches 'mengecat' with target 'paint'", `status=${ambCatId.status}, ans=${ambCatId.resolvedAnswer}`);

  const ambMainId = analyzeAmbiguity("Apa arti 'main' dalam kalimat 'Anak-anak sedang bermain di halaman'?");
  assert(ambMainId.status === "CLEAR", "CP04-D", "Indonesian 'main' matches 'bermain'", `status=${ambMainId.status}`);

  // False substring protection:
  // "art" must NOT match "partial"
  const ambArt = analyzeAmbiguity("Apa arti 'art' dalam kalimat 'this is a partial solution'?");
  assert(ambArt.status === "PREMISE_MISMATCH", "CP04-E", "'art' does NOT match 'partial' as a substring", `status=${ambArt.status}`);

  // "run" must NOT match "rung"
  const ambRung = analyzeAmbiguity("Apa arti 'run' dalam kalimat 'he climbed the bottom rung of the ladder'?");
  assert(ambRung.status === "PREMISE_MISMATCH", "CP04-F", "'run' does NOT match 'rung'", `status=${ambRung.status}`);

  // ============================================================================
  // FAILURE #7: CP09 — CONTEXTUAL SENSE DISAMBIGUATION
  // ============================================================================
  console.log("\n--- 6. CP09: Contextual Sense Disambiguation ---");

  const sBookFlight = resolveContextualSense("book", "I need to book a flight ticket");
  assert(sBookFlight.resolved && sBookFlight.answer === "memesan", "CP09-A", "'book a flight ticket' resolves to 'memesan'", `ans=${sBookFlight.answer}`);

  const sBookRead = resolveContextualSense("book", "I love reading a science book");
  assert(sBookRead.resolved && sBookRead.answer === "buku", "CP09-B", "'reading a book' resolves to 'buku'", `ans=${sBookRead.answer}`);

  const sBookHotel = resolveContextualSense("book", "I want to book a hotel room in Tokyo");
  assert(sBookHotel.resolved && sBookHotel.answer === "memesan", "CP09-C", "'book a hotel' resolves to 'memesan'", `ans=${sBookHotel.answer}`);

  const sBookHeavy = resolveContextualSense("book", "the book is heavy");
  assert(sBookHeavy.resolved && sBookHeavy.answer === "buku", "CP09-D", "'the book is heavy' resolves to 'buku'", `ans=${sBookHeavy.answer}`);

  const sDatePerson = resolveContextualSense("date", "they went on a romantic date together");
  assert(sDatePerson.resolved && sDatePerson.answer === "kencan", "CP09-E", "'romantic date' resolves to 'kencan'", `ans=${sDatePerson.answer}`);

  const sDateToday = resolveContextualSense("date", "what is today's date on the calendar");
  assert(sDateToday.resolved && sDateToday.answer === "tanggal", "CP09-F", "'today's date' resolves to 'tanggal'", `ans=${sDateToday.answer}`);

  const sDateEat = resolveContextualSense("date", "I enjoy eating sweet date fruit during Ramadhan");
  assert(sDateEat.resolved && sDateEat.answer === "kurma", "CP09-G", "'eating date fruit' resolves to 'kurma'", `ans=${sDateEat.answer}`);

  const sLightWeight = resolveContextualSense("light", "this luggage is very light, not heavy");
  assert(sLightWeight.resolved && sLightWeight.answer === "ringan", "CP09-H", "'light, not heavy' resolves to 'ringan'", `ans=${sLightWeight.answer}`);

  const sLightIllum = resolveContextualSense("light", "please turn on the light in the dark room");
  assert(sLightIllum.resolved && sLightIllum.answer === "cahaya", "CP09-I", "'turn on the light' resolves to 'cahaya'", `ans=${sLightIllum.answer}`);

  // ============================================================================
  // FAILURE #8: NG10 — NEGATIVE POLARITY CANDIDATE SHIELD
  // ============================================================================
  console.log("\n--- 7. NG10: Negative Polarity Candidate Shield ---");

  const qNegProklamasi = "Siapa tokoh yang tidak menandatangani naskah proklamasi?";
  const cNegProk = extractSemanticConstraints(qNegProklamasi);
  assert(cNegProk.some((c) => c.type === "NEGATION" && c.polarity === "NEGATIVE"), "NG10-A", "Extracts explicit NEGATION constraint for non-signers", `count=${cNegProk.length}`);

  // Candidates Mohammad Hatta and Ir. Soekarno MUST BE REJECTED
  const checkHatta = validateCandidateAgainstConstraints("Mohammad Hatta", cNegProk, qNegProklamasi);
  assert(!checkHatta.valid && checkHatta.risk === "HIGH", "NG10-B", "Rejects 'Mohammad Hatta' as proclamation non-signer", `valid=${checkHatta.valid}, reason=${checkHatta.rejectionReason}`);

  const checkSoekarno = validateCandidateAgainstConstraints("Ir. Soekarno", cNegProk, qNegProklamasi);
  assert(!checkSoekarno.valid && checkSoekarno.risk === "HIGH", "NG10-C", "Rejects 'Ir. Soekarno' as proclamation non-signer", `valid=${checkSoekarno.valid}`);

  // Candidates Sukarni and Sayuti Melik MUST BE ACCEPTED
  const checkSukarni = validateCandidateAgainstConstraints("Sukarni", cNegProk, qNegProklamasi);
  assert(checkSukarni.valid && checkSukarni.risk === "LOW", "NG10-D", "Accepts 'Sukarni' as non-signer", `valid=${checkSukarni.valid}`);

  const checkSayuti = validateCandidateAgainstConstraints("Sayuti Melik", cNegProk, qNegProklamasi);
  assert(checkSayuti.valid, "NG10-E", "Accepts 'Sayuti Melik' as non-signer", `valid=${checkSayuti.valid}`);

  // Mammal negation
  const qMammal = "Yang bukan mamalia: A. Kucing B. Paus C. Buaya D. Sapi";
  const cMammal = extractSemanticConstraints(qMammal);
  const checkKucing = validateCandidateAgainstConstraints("A. Kucing", cMammal, qMammal);
  assert(!checkKucing.valid, "NG10-F", "Rejects 'A. Kucing' for 'Yang bukan mamalia'", `valid=${checkKucing.valid}`);

  const checkBuaya = validateCandidateAgainstConstraints("C. Buaya", cMammal, qMammal);
  assert(checkBuaya.valid, "NG10-G", "Accepts 'C. Buaya' for 'Yang bukan mamalia'", `valid=${checkBuaya.valid}`);

  // Positive question must NOT reject Hatta
  const qPosProklamasi = "Siapa yang menandatangani naskah proklamasi?";
  const cPosProk = extractSemanticConstraints(qPosProklamasi);
  const checkPosHatta = validateCandidateAgainstConstraints("Mohammad Hatta", cPosProk, qPosProklamasi);
  assert(checkPosHatta.valid, "NG10-H", "Positive signing question does NOT reject Mohammad Hatta", `valid=${checkPosHatta.valid}`);

  // ============================================================================
  // SUMMARY
  // ============================================================================
  console.log("\n================================================================================");
  console.log(`PATCH #18 TEST SUITE RESULTS: ${passCount} PASSED, ${failCount} FAILED`);
  console.log("================================================================================");

  if (failCount > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error("Test suite crashed:", err);
  process.exit(1);
});
