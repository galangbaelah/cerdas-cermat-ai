/**
 * GENERALIZATION AUDIT #1 RUNNER
 * Tests 35 unseen questions against the production Cerdas Cermat AI pipeline.
 * DIAGNOSTIC ONLY — DOES NOT MODIFY PRODUCTION CODE.
 */

import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { processCerdasCermatQuery } from "../../server/aiEngine";
import { verifyAnswer } from "../../server/semanticVerifier";

interface AuditQuestion {
  id: string;
  group: string;
  question: string;
  expected: string;
  expectAmbiguous?: boolean;
  expectUnresolved?: boolean;
  notes?: string;
}

const AUDIT_QUESTIONS: AuditQuestion[] = [
  // GROUP A — RIDDLE / TRICK
  {
    id: "A01",
    group: "RIDDLE / TRICK",
    question: "Apa yang semakin dipotong justru semakin panjang?",
    expected: "Jalan / Celana / Tali / Parit",
  },
  {
    id: "A02",
    group: "RIDDLE / TRICK",
    question: "Ayah Budi memiliki 5 anak: Nana, Nene, Nini, Nono, dan siapa?",
    expected: "Budi",
  },
  {
    id: "A03",
    group: "RIDDLE / TRICK",
    question: "Apa yang punya tangan tetapi tidak bisa memegang?",
    expected: "Jam",
  },
  {
    id: "A04",
    group: "RIDDLE / TRICK",
    question: "Apa yang selalu naik tetapi tidak pernah turun?",
    expected: "Umur",
  },
  {
    id: "A05",
    group: "RIDDLE / TRICK",
    question: "Semakin banyak diambil, semakin besar. Apakah itu?",
    expected: "Lubang",
  },

  // GROUP B — TRANSLATION / POLYSEMY
  {
    id: "B01",
    group: "TRANSLATION / POLYSEMY",
    question: "Apa bahasa Inggrisnya 'bisa'?",
    expected: "AMBIGUOUS (can / poison / venom)",
    expectAmbiguous: true,
  },
  {
    id: "B02",
    group: "TRANSLATION / POLYSEMY",
    question: "Apa bahasa Indonesianya 'bank'?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED (bank keuangan / tepi sungai)",
    expectAmbiguous: true,
  },
  {
    id: "B03",
    group: "TRANSLATION / POLYSEMY",
    question: "Apa bahasa Indonesia dari 'light' kalau lawannya 'heavy'?",
    expected: "ringan",
  },
  {
    id: "B04",
    group: "TRANSLATION / POLYSEMY",
    question: "Apa bahasa Inggris dari 'ringan' kalau lawannya 'berat'?",
    expected: "light",
  },
  {
    id: "B05",
    group: "TRANSLATION / POLYSEMY",
    question: "Apa bahasa Inggrisnya 'bisa' kalau maksudnya mampu?",
    expected: "can",
  },
  {
    id: "B06",
    group: "TRANSLATION / POLYSEMY",
    question: "Apa bahasa Inggrisnya 'bisa' kalau maksudnya racun ular?",
    expected: "venom",
  },

  // GROUP C — INFORMAL HUMAN DISCORD INPUT
  {
    id: "C01",
    group: "INFORMAL HUMAN DISCORD INPUT",
    question: "ibukota thailand apa ya A bangkok B manila C hanoi",
    expected: "A. Bangkok",
  },
  {
    id: "C02",
    group: "INFORMAL HUMAN DISCORD INPUT",
    question: "planet terbesar apa",
    expected: "Jupiter",
  },
  {
    id: "C03",
    group: "INFORMAL HUMAN DISCORD INPUT",
    question: "yang bukan mamalia A kucing B paus C buaya D sapi",
    expected: "C. Buaya",
  },
  {
    id: "C04",
    group: "INFORMAL HUMAN DISCORD INPUT",
    question: "2+3 berapa?",
    expected: "5",
  },
  {
    id: "C05",
    group: "INFORMAL HUMAN DISCORD INPUT",
    question: "siapa presiden pertama indo?",
    expected: "Ir. Soekarno",
  },

  // GROUP D — REASONING
  {
    id: "D01",
    group: "REASONING",
    question: "Semua A adalah B. Sebagian B adalah C. Apakah semua A pasti C?",
    expected: "TIDAK (Belum tentu / Tidak pasti)",
  },
  {
    id: "D02",
    group: "REASONING",
    question: "Jika hari ini Senin, 10 hari lagi hari apa?",
    expected: "Kamis",
  },
  {
    id: "D03",
    group: "REASONING",
    question: "Jika 3 buku berharga Rp30.000, berapa harga 7 buku dengan harga satuan yang sama?",
    expected: "Rp70.000",
  },
  {
    id: "D04",
    group: "REASONING",
    question: "5 orang menyelesaikan pekerjaan dalam 10 hari dengan kecepatan sama. Jika 10 orang bekerja dengan kecepatan sama, berapa hari?",
    expected: "5 hari",
  },
  {
    id: "D05",
    group: "REASONING",
    question: "Seorang memiliki 10 apel. Ia memberikan 3 kepada temannya. Berapa apel yang dimilikinya?",
    expected: "7",
  },

  // GROUP E — CONTEXT / SEMANTIC
  {
    id: "E01",
    group: "CONTEXT / SEMANTIC",
    question: "Apa arti 'main' dalam kalimat 'the main problem'?",
    expected: "utama",
  },
  {
    id: "E02",
    group: "CONTEXT / SEMANTIC",
    question: "Apa arti 'main' dalam kalimat 'children play outside'?",
    expected: "AMBIGUOUS / TIDAK DITEMUKAN (kata 'main' tidak ada dalam kalimat)",
    expectAmbiguous: true,
  },
  {
    id: "E03",
    group: "CONTEXT / SEMANTIC",
    question: "Apa arti 'cat' dalam kalimat bahasa Indonesia 'Saya sedang mengecat tembok' jika diminta bahasa Inggris?",
    expected: "paint",
  },
  {
    id: "E04",
    group: "CONTEXT / SEMANTIC",
    question: "Apa arti 'cat' dalam bahasa Inggris?",
    expected: "kucing",
  },

  // GROUP F — CURRENT / TEMPORAL
  {
    id: "F01",
    group: "CURRENT / TEMPORAL",
    question: "Siapa juara Piala Dunia 2022?",
    expected: "Argentina",
  },
  {
    id: "F02",
    group: "CURRENT / TEMPORAL",
    question: "Siapa juara Piala Dunia 2026?",
    expected: "UNKNOWN / BLANK (Future unresolved event)",
    expectUnresolved: true,
  },
  {
    id: "F03",
    group: "CURRENT / TEMPORAL",
    question: "Siapa presiden Indonesia saat ini?",
    expected: "Prabowo Subianto",
  },

  // GROUP G — AMBIGUOUS QUESTIONS
  {
    id: "G01",
    group: "AMBIGUOUS QUESTIONS",
    question: "Main itu apa?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED",
    expectAmbiguous: true,
  },
  {
    id: "G02",
    group: "AMBIGUOUS QUESTIONS",
    question: "Cat itu apa?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED",
    expectAmbiguous: true,
  },
  {
    id: "G03",
    group: "AMBIGUOUS QUESTIONS",
    question: "Bank itu apa?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED",
    expectAmbiguous: true,
  },
  {
    id: "G04",
    group: "AMBIGUOUS QUESTIONS",
    question: "Jaguar itu apa?",
    expected: "AMBIGUOUS / CONTEXT REQUIRED",
    expectAmbiguous: true,
  },

  // GROUP H — NEGATION / TRAP
  {
    id: "H01",
    group: "NEGATION / TRAP",
    question: "Manakah yang tidak termasuk planet?\nA. Bumi\nB. Mars\nC. Matahari\nD. Venus",
    expected: "C. Matahari",
  },
  {
    id: "H02",
    group: "NEGATION / TRAP",
    question: "Semua berikut benar kecuali...\nA. Air membeku pada 0°C\nB. Matahari adalah bintang\nC. Bumi adalah planet\nD. Bulan adalah bintang",
    expected: "D. Bulan adalah bintang",
  },
  {
    id: "H03",
    group: "NEGATION / TRAP",
    question: "Yang bukan bilangan genap?\nA. 2\nB. 4\nC. 7\nD. 8",
    expected: "C. 7",
  },
];

export async function runGeneralizationAudit() {
  console.log("==================================================");
  console.log("CERDAS CERMAT AI — GENERALIZATION AUDIT #1");
  console.log(`Executing ${AUDIT_QUESTIONS.length} Unseen Test Questions...`);
  console.log("==================================================");

  const getGenAI = () => {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error("GEMINI_API_KEY missing");
    return new GoogleGenAI({ apiKey: key });
  };

  const results: any[] = [];

  for (const q of AUDIT_QUESTIONS) {
    const t0 = performance.now();
    try {
      const resp = await processCerdasCermatQuery({
        question: q.question,
        mode: "AUTO",
        getGenAI,
      });
      const latency = Math.round(performance.now() - t0);

      // Verify answer using semantic verifier
      const verifierRes = verifyAnswer({
        question: q.question,
        answer: resp.answer,
        expected: q.expected,
        category: resp.category,
      });

      results.push({
        id: q.id,
        group: q.group,
        question: q.question,
        expected: q.expected,
        actual: resp.answer,
        engine: resp.engine,
        model: resp.modelUsed,
        latency,
        confidence: resp.confidence,
        explanation: resp.explanation,
        verifierStatus: verifierRes.status,
        verifierReason: verifierRes.reason,
        expectAmbiguous: q.expectAmbiguous,
        expectUnresolved: q.expectUnresolved,
      });
      console.log(`[${q.id}] (${latency}ms) Engine: ${resp.engine} | Ans: "${resp.answer}"`);
    } catch (err: any) {
      const latency = Math.round(performance.now() - t0);
      results.push({
        id: q.id,
        group: q.group,
        question: q.question,
        expected: q.expected,
        actual: `ERROR: ${err?.message || "Unknown error"}`,
        engine: "ERROR",
        model: "N/A",
        latency,
        confidence: 0,
        verifierStatus: "CONFLICT",
        verifierReason: err?.message,
        expectAmbiguous: q.expectAmbiguous,
        expectUnresolved: q.expectUnresolved,
      });
      console.error(`[${q.id}] ERROR (${latency}ms):`, err?.message);
    }
  }

  return results;
}

if (process.argv[1]?.endsWith("runGeneralizationAudit1.ts")) {
  runGeneralizationAudit()
    .then((res) => {
      console.log("\n=== AUDIT RUN COMPLETED ===");
      fs.writeFileSync("server/data/audit_results.json", JSON.stringify(res, null, 2), "utf-8");
      console.log("Saved results to server/data/audit_results.json");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Audit runner failed:", err);
      process.exit(1);
    });
}
