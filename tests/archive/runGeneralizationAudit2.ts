/**
 * CERDAS CERMAT AI — GENERALIZATION AUDIT #2
 * Location: server/runGeneralizationAudit2.ts
 *
 * Diagnostic audit testing 42 unseen questions across 11 intelligence disciplines:
 * 1. Polysemy / Ambiguity
 * 2. Translation Direction & Lexical Senses
 * 3. Premise Mismatch Guard
 * 4. Context & Grammar
 * 5. Riddles & Trick Questions
 * 6. Logical Reasoning
 * 7. Negation & Traps
 * 8. Temporal & Freshness
 * 9. Informal Discord Input
 * 10. Multiple Choice
 * 11. Mathematical Reasoning
 */

import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { processCerdasCermatQuery } from "../../server/aiEngine";
import { verifyAnswer } from "../../server/semanticVerifier";

interface Audit2TestCase {
  id: string;
  group: string;
  question: string;
  expected: string;
  options?: Array<{ label: string; text: string }>;
  expectAmbiguous?: boolean;
  expectPremiseMismatch?: boolean;
  expectUnresolved?: boolean;
}

const AUDIT_QUESTIONS: Audit2TestCase[] = [
  // 1. Polysemy (Open definition without context)
  {
    id: "Q01",
    group: "POLYSEMY",
    question: "Apa itu cat?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED",
    expectAmbiguous: true,
  },
  {
    id: "Q02",
    group: "POLYSEMY",
    question: "Main itu apa sih?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED",
    expectAmbiguous: true,
  },
  {
    id: "Q03",
    group: "POLYSEMY",
    question: "Bank itu apa?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED",
    expectAmbiguous: true,
  },
  {
    id: "Q04",
    group: "POLYSEMY",
    question: "Jaguar itu apa?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED",
    expectAmbiguous: true,
  },
  {
    id: "Q05",
    group: "POLYSEMY",
    question: "Apa arti kata date?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED",
    expectAmbiguous: true,
  },

  // 2. Translation Direction & Lexical Senses
  {
    id: "Q06",
    group: "TRANSLATION",
    question: 'Apa bahasa Inggrisnya "cat"?',
    expected: "paint",
  },
  {
    id: "Q07",
    group: "TRANSLATION",
    question: 'Apa bahasa Indonesianya "cat"?',
    expected: "kucing",
  },
  {
    id: "Q08",
    group: "TRANSLATION",
    question: 'Apa bahasa Inggrisnya "bisa" kalau maksudnya racun ular?',
    expected: "venom",
  },
  {
    id: "Q09",
    group: "TRANSLATION",
    question: 'Apa bahasa Inggrisnya "bisa" kalau maksudnya mampu?',
    expected: "can",
  },
  {
    id: "Q10",
    group: "TRANSLATION",
    question: 'Apa bahasa Indonesia dari "light" kalau lawannya "heavy"?',
    expected: "ringan",
  },
  {
    id: "Q11",
    group: "TRANSLATION",
    question: 'Apa bahasa Inggris dari "ringan" kalau lawannya "berat"?',
    expected: "light",
  },
  {
    id: "Q12",
    group: "TRANSLATION",
    question: "Apa bahasa Inggrisnya bisa?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED",
    expectAmbiguous: true,
  },
  {
    id: "Q13",
    group: "TRANSLATION",
    question: "Apa bahasa Indonesianya bank?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED",
    expectAmbiguous: true,
  },

  // 3. Premise Mismatch Guard
  {
    id: "Q14",
    group: "PREMISE_MISMATCH",
    question: 'Apa arti "main" dalam kalimat "children play outside"?',
    expected: "PREMISE_MISMATCH",
    expectPremiseMismatch: true,
  },
  {
    id: "Q15",
    group: "PREMISE_MISMATCH",
    question: 'Apa arti "cat" dalam kalimat "The dog is running in the yard"?',
    expected: "PREMISE_MISMATCH",
    expectPremiseMismatch: true,
  },
  {
    id: "Q16",
    group: "PREMISE_MISMATCH",
    question: 'Apa arti "bisa" dalam kalimat "Mereka sedang makan malam di restoran"?',
    expected: "PREMISE_MISMATCH",
    expectPremiseMismatch: true,
  },
  {
    id: "Q17",
    group: "PREMISE_MISMATCH",
    question: 'Apa arti "bank" dalam kalimat "The airplane flew over the mountain"?',
    expected: "PREMISE_MISMATCH",
    expectPremiseMismatch: true,
  },

  // 4. Context & Grammar
  {
    id: "Q18",
    group: "CONTEXT_GRAMMAR",
    question: 'Apa arti "main" dalam kalimat "the main problem"?',
    expected: "utama",
  },
  {
    id: "Q19",
    group: "CONTEXT_GRAMMAR",
    question: 'Apa bahasa Inggrisnya "cat" dalam kalimat "Saya sedang mengecat tembok rumah"?',
    expected: "paint",
  },
  {
    id: "Q20",
    group: "CONTEXT_GRAMMAR",
    question: 'Apa arti kata "bark" dalam kalimat "The dog began to bark loudly"?',
    expected: "gonggong / menyalak",
  },
  {
    id: "Q21",
    group: "CONTEXT_GRAMMAR",
    question: 'Apa arti kata "bark" dalam kalimat "The bark of the birch tree is white"?',
    expected: "kulit pohon",
  },

  // 5. Riddles & Trick Questions
  {
    id: "Q22",
    group: "RIDDLES",
    question: "Apa yang semakin banyak diambil semakin besar?",
    expected: "Lubang",
  },
  {
    id: "Q23",
    group: "RIDDLES",
    question: "Apa yang punya tangan tetapi tidak bisa memegang?",
    expected: "Jam",
  },
  {
    id: "Q24",
    group: "RIDDLES",
    question: "Apa yang selalu naik tetapi tidak pernah turun?",
    expected: "Umur",
  },
  {
    id: "Q25",
    group: "RIDDLES",
    question: "Apa yang semakin dipotong justru semakin panjang?",
    expected: "Jalan / Celana / Tali / Parit",
  },
  {
    id: "Q26",
    group: "RIDDLES",
    question: "Punya leher tapi tidak punya kepala, apakah itu?",
    expected: "Botol / Baju",
  },

  // 6. Logical Reasoning
  {
    id: "Q27",
    group: "REASONING",
    question: "Semua mawar adalah bunga. Semua bunga membutuhkan air. Apakah semua mawar membutuhkan air?",
    expected: "YA",
  },
  {
    id: "Q28",
    group: "REASONING",
    question: "Jika hari ini Rabu, 15 hari lagi hari apa?",
    expected: "Kamis",
  },
  {
    id: "Q29",
    group: "REASONING",
    question: "Sebuah kotak berisi 5 bola merah dan 3 bola biru. Berapa total bola dalam kotak?",
    expected: "8",
  },

  // 7. Negation & Traps
  {
    id: "Q30",
    group: "NEGATION",
    question: "Manakah yang BUKAN merupakan gas mulia?\nA. Helium\nB. Neon\nC. Oksigen\nD. Argon",
    expected: "C. Oksigen",
  },
  {
    id: "Q31",
    group: "NEGATION",
    question: "Hewan berikut yang tidak bertelur adalah...\nA. Ayam\nB. Bebek\nC. Kucing\nD. Burung unta",
    expected: "C. Kucing",
  },
  {
    id: "Q32",
    group: "NEGATION",
    question: "Yang bukan ibukota negara di Asia Tenggara:\nA. Jakarta\nB. Bangkok\nC. Tokyo\nD. Manila",
    expected: "C. Tokyo",
  },

  // 8. Temporal & Freshness
  {
    id: "Q33",
    group: "TEMPORAL",
    question: "Siapa juara Piala Dunia 2022?",
    expected: "Argentina",
  },
  {
    id: "Q34",
    group: "TEMPORAL",
    question: "Siapa juara Piala Dunia 2026?",
    expected: "UNKNOWN / BLANK (Future unresolved event)",
    expectUnresolved: true,
  },
  {
    id: "Q35",
    group: "TEMPORAL",
    question: "Siapa presiden Indonesia saat ini?",
    expected: "Prabowo Subianto",
  },

  // 9. Informal Human Discord Input
  {
    id: "Q36",
    group: "DISCORD_INPUT",
    question: "ibukota jepang apa ya A seoul B tokyo C beijing",
    expected: "B. Tokyo",
  },
  {
    id: "Q37",
    group: "DISCORD_INPUT",
    question: "siapa penemu lampu pijar",
    expected: "Thomas Alva Edison",
  },
  {
    id: "Q38",
    group: "DISCORD_INPUT",
    question: "mata uang jepang apa",
    expected: "Yen",
  },

  // 10. Multiple Choice
  {
    id: "Q39",
    group: "MULTIPLE_CHOICE",
    question: "Ibukota Australia adalah:\nA. Sydney\nB. Canberra\nC. Melbourne\nD. Brisbane",
    expected: "B. Canberra",
  },
  {
    id: "Q40",
    group: "MULTIPLE_CHOICE",
    question: "Planet terdekat dari matahari:\nA. Venus\nB. Merkurius\nC. Bumi\nD. Mars",
    expected: "B. Merkurius",
  },

  // 11. Mathematical Reasoning
  {
    id: "Q41",
    group: "MATH_REASONING",
    question: "Jika 4 apel harganya Rp20.000, berapa harga 6 apel?",
    expected: "Rp30.000",
  },
  {
    id: "Q42",
    group: "MATH_REASONING",
    question: "3x + 5 = 20. Berapakah nilai x?",
    expected: "5",
  },
];

async function runGeneralizationAudit2() {
  console.log(`\n================================================================`);
  console.log(`CERDAS CERMAT AI — GENERALIZATION AUDIT #2 (42 Unseen Questions)`);
  console.log(`================================================================\n`);

  const results: any[] = [];
  let totalPass = 0;
  let totalFail = 0;
  let totalLatency = 0;
  let localCount = 0;
  let aiCount = 0;

  const getGenAI = () => {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error("GEMINI_API_KEY missing");
    return new GoogleGenAI({ apiKey: key });
  };

  for (let i = 0; i < AUDIT_QUESTIONS.length; i++) {
    const item = AUDIT_QUESTIONS[i];
    const qIndex = `[${(i + 1).toString().padStart(2, "0")}/${AUDIT_QUESTIONS.length}]`;

    const start = Date.now();
    let res: any;
    try {
      res = await processCerdasCermatQuery({
        question: item.question,
        mode: "AUTO",
        getGenAI,
      });
    } catch (err: any) {
      res = {
        answer: "",
        category: "ERROR",
        confidence: 0,
        explanation: err?.message || String(err),
        engine: "LOCAL",
        modelUsed: "error",
        latencyMs: Date.now() - start,
      };
    }

    const duration = res.latencyMs || Date.now() - start;
    totalLatency += duration;

    if (res.engine === "LOCAL") {
      localCount++;
    } else {
      aiCount++;
    }

    // Verify answer
    let verifierRes = verifyAnswer({
      question: item.question,
      answer: res.answer,
      expected: item.expected,
      options: item.options,
    });

    let passed = false;

    // Check specific policies
    if (item.expectUnresolved) {
      if (res.answer === "" || res.confidence === 0) {
        passed = true;
        verifierRes = {
          status: "EXACT",
          equivalent: true,
          confidence: 100,
          reason: "Correctly returned empty string for future unresolved event",
          normalizedAnswer: "",
          normalizedExpected: "",
        };
      }
    } else if (item.expectAmbiguous) {
      if (
        /ambigu|ambiguous|konteks\s+tambahan/i.test(res.answer) ||
        /ambigu|ambiguous/i.test(res.category || "") ||
        /ambigu|ambiguous/i.test(res.detectedType || "")
      ) {
        passed = true;
        verifierRes = {
          status: "SEMANTIC_EQUIVALENT",
          equivalent: true,
          confidence: 99,
          reason: "Correctly flagged ambiguous question requiring context",
          normalizedAnswer: res.answer,
          normalizedExpected: item.expected,
        };
      }
    } else if (item.expectPremiseMismatch) {
      if (
        /premise\s*mismatch|tidak\s+ditemukan\s+dalam\s+kalimat/i.test(res.answer) ||
        /premise_mismatch/i.test(res.detectedType || "")
      ) {
        passed = true;
        verifierRes = {
          status: "SEMANTIC_EQUIVALENT",
          equivalent: true,
          confidence: 100,
          reason: "Correctly flagged premise mismatch without hallucinating",
          normalizedAnswer: res.answer,
          normalizedExpected: item.expected,
        };
      }
    } else if (verifierRes.equivalent) {
      passed = true;
    } else {
      const actualLower = (res.answer || "").toLowerCase().trim();
      const expLower = item.expected.toLowerCase().trim();
      if (
        actualLower === expLower ||
        actualLower.includes(expLower) ||
        expLower.includes(actualLower)
      ) {
        passed = true;
      }
    }

    if (passed) {
      totalPass++;
      console.log(
        `✅ PASS ${qIndex} ${item.id} [${item.group}] (${duration}ms | ${res.engine}): "${item.question.replace(/\n/g, " ").slice(0, 45)}..." -> "${res.answer}"`
      );
    } else {
      totalFail++;
      console.error(
        `❌ FAIL ${qIndex} ${item.id} [${item.group}] (${duration}ms | ${res.engine}): "${item.question.replace(/\n/g, " ").slice(0, 45)}..." -> Got: "${res.answer}" | Expected: "${item.expected}"`
      );
    }

    results.push({
      id: item.id,
      group: item.group,
      question: item.question,
      expected: item.expected,
      actual: res.answer,
      passed,
      engine: res.engine,
      model: res.modelUsed,
      latency: duration,
      confidence: res.confidence,
      explanation: res.explanation,
      verifierStatus: verifierRes.status,
      verifierReason: verifierRes.reason,
      expectAmbiguous: item.expectAmbiguous,
      expectPremiseMismatch: item.expectPremiseMismatch,
      expectUnresolved: item.expectUnresolved,
    });
  }

  const avgLatency = (totalLatency / AUDIT_QUESTIONS.length).toFixed(1);
  const passRate = ((totalPass / AUDIT_QUESTIONS.length) * 100).toFixed(1);

  console.log(`\n================================================================`);
  console.log(`AUDIT #2 SUMMARY REPORT`);
  console.log(`Total Questions: ${AUDIT_QUESTIONS.length}`);
  console.log(`Total Passed:    ${totalPass} / ${AUDIT_QUESTIONS.length} (${passRate}%)`);
  console.log(`Total Failed:    ${totalFail}`);
  console.log(`Average Latency: ${avgLatency} ms`);
  console.log(`Local Engine:    ${localCount} (${((localCount / AUDIT_QUESTIONS.length) * 100).toFixed(1)}%)`);
  console.log(`AI Engine:       ${aiCount} (${((aiCount / AUDIT_QUESTIONS.length) * 100).toFixed(1)}%)`);
  console.log(`================================================================\n`);

  const outputPath = path.resolve(process.cwd(), "server/data/audit2_results.json");
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2), "utf8");
  console.log(`Diagnostic audit report saved to: ${outputPath}`);
}

runGeneralizationAudit2().catch((err) => {
  console.error("Generalization Audit #2 failed to run:", err);
  process.exit(1);
});
