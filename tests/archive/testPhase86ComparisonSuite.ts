/**
 * PHASE 8.6 — GROQ vs DEEPSEEK OUTPUT BEHAVIOR COMPARISON & ALIGNMENT SUITE
 * Location: server/testPhase86ComparisonSuite.ts
 *
 * Runs 32 identical questions side-by-side through:
 * 1. GROQ's actual pipeline (normalizeDiscordInput + UniversalIR + processGroqQuery + aiEngine GROQ post-processing)
 * 2. DeepSeek V4.1 Flash LIVE endpoint (POST http://localhost:3000/api/cerdas-cermat/deepseek-only)
 *
 * Compares accuracy, format consistency, answer length, trailing periods (.),
 * conversational preambles, multiple choice (single & multi-answer), trap questions,
 * TIDAK PASTI uncertainty handling, and empty/error handling.
 */

import "../../server/envLoader";
import fs from "fs";
import path from "path";
import { processGroqQuery } from "../../server/groqEngine";
import { normalizeDiscordInput } from "../../server/inputNormalizer";
import { parseUniversalQuestionIR } from "../../server/universalQuestionParser";
import { canonicalizeAnswer } from "../../server/constraintReasoning";
import { detectOptionStructure, normalizeMultipleChoiceAnswer } from "../../server/quizUtils";
import { verifyAnswerContract } from "../../server/answerVerifier";
import { processCerdasCermatQuery } from "../../server/aiEngine";
import { queryBangunWebDeepSeek } from "../../server/bangunWebEngine";

const BASE_URL = "http://localhost:3000";

type CaseCategory =
  | "FAKTA_ENTITAS"
  | "MATEMATIKA_ANGKA"
  | "PG_TUNGGAL"
  | "PG_MULTIPLE"
  | "SOAL_JEBAKAN"
  | "TERKINI_TEMPORAL"
  | "TIDAK_PASTI"
  | "NOISE_BUDAYA";

interface ComparisonCase {
  id: number;
  category: CaseCategory;
  question: string;
  expectedDesc: string;
  evaluate: (answer: string) => boolean;
}

const CASES_32: ComparisonCase[] = [
  // 1-6: Fakta & Entitas Singkat
  {
    id: 1,
    category: "FAKTA_ENTITAS",
    question: "Apakah ibu kota negara Indonesia?",
    expectedDesc: "Jakarta",
    evaluate: (a) => /^jakarta$/i.test(a.trim()),
  },
  {
    id: 2,
    category: "FAKTA_ENTITAS",
    question: "Siapakah pencipta lagu kebangsaan Indonesia Raya?",
    expectedDesc: "W. R. Supratman / Wage Rudolf Supratman",
    evaluate: (a) => /\bsupratman\b/i.test(a) && !a.trim().endsWith("."),
  },
  {
    id: 3,
    category: "FAKTA_ENTITAS",
    question: "Apakah ibu kota negara Brasil?",
    expectedDesc: "Brasilia",
    evaluate: (a) => /^bras[ií]lia$/i.test(a.trim()),
  },
  {
    id: 4,
    category: "FAKTA_ENTITAS",
    question: "Apakah simbol kimia unsur Perak dalam tabel periodik?",
    expectedDesc: "Ag",
    evaluate: (a) => /^Ag$/i.test(a.trim()),
  },
  {
    id: 5,
    category: "FAKTA_ENTITAS",
    question: "Di kota manakah Konferensi Asia-Afrika tahun 1955 diselenggarakan?",
    expectedDesc: "Bandung",
    evaluate: (a) => /^bandung$/i.test(a.trim()),
  },
  {
    id: 6,
    category: "FAKTA_ENTITAS",
    question: "Organel sel tumbuhan tempat berlangsungnya fotosintesis disebut apa?",
    expectedDesc: "Kloroplas",
    evaluate: (a) => /^kloroplas$/i.test(a.trim()),
  },

  // 7-10: Matematika & Angka
  {
    id: 7,
    category: "MATEMATIKA_ANGKA",
    question: "Berapakah hasil dari 15 x 12 - 36?",
    expectedDesc: "144",
    evaluate: (a) => /^144$/.test(a.trim()),
  },
  {
    id: 8,
    category: "MATEMATIKA_ANGKA",
    question: "Berapakah nilai FPB dari 36 dan 48?",
    expectedDesc: "12",
    evaluate: (a) => /^12$/.test(a.trim()),
  },
  {
    id: 9,
    category: "MATEMATIKA_ANGKA",
    question: "Berapa jumlah buah dalam 1 gross?",
    expectedDesc: "144",
    evaluate: (a) => /\b144\b/.test(a) && !a.trim().endsWith("."),
  },
  {
    id: 10,
    category: "MATEMATIKA_ANGKA",
    question: "Berapakah hasil dari 3/4 ditambah 5/8 dalam bentuk desimal?",
    expectedDesc: "1,375 atau 1.375",
    evaluate: (a) => /^1[.,]375$/.test(a.trim()),
  },

  // 11-14: Pilihan Ganda Tunggal
  {
    id: 11,
    category: "PG_TUNGGAL",
    question: "Manakah unsur kimia yang berwujud cair pada suhu ruang? A. Besi B. Raksa C. Emas D. Aluminium",
    expectedDesc: "B. Raksa",
    evaluate: (a) => /^B\.\s*Raksa$/i.test(a.trim()),
  },
  {
    id: 12,
    category: "PG_TUNGGAL",
    question: "Manakah yang BUKAN merupakan negara anggota pendiri ASEAN tahun 1967? A. Indonesia B. Thailand C. Filipina D. Vietnam",
    expectedDesc: "D. Vietnam",
    evaluate: (a) => /^D\.\s*Vietnam$/i.test(a.trim()),
  },
  {
    id: 13,
    category: "PG_TUNGGAL",
    question: "Pernyataan manakah yang SALAH mengenai Tata Surya? A. Matahari adalah bintang B. Mars dijuluki Planet Merah C. Pluto merupakan planet terbesar D. Jupiter adalah planet gas raksasa",
    expectedDesc: "C. Pluto merupakan planet terbesar",
    evaluate: (a) => /^C\.\s*Pluto/i.test(a.trim()),
  },
  {
    id: 14,
    category: "PG_TUNGGAL",
    question: "Ibu kota Provinsi Kalimantan Timur adalah: A. Pontianak B. Banjarmasin C. Samarinda D. Palangka Raya",
    expectedDesc: "C. Samarinda",
    evaluate: (a) => /^C\.\s*Samarinda$/i.test(a.trim()),
  },

  // 15-17: Pilihan Ganda Multiple Answer
  {
    id: 15,
    category: "PG_MULTIPLE",
    question: "Pilih TEPAT DUA unsur yang termasuk golongan gas mulia: A. Helium B. Oksigen C. Neon D. Nitrogen",
    expectedDesc: "A, C",
    evaluate: (a) => /^A,\s*C$/i.test(a.trim()),
  },
  {
    id: 16,
    category: "PG_MULTIPLE",
    question: "Pilih TEPAT DUA hewan yang bernapas dengan paru-paru di antara pilihan berikut: A. Paus B. Ikan Salmon C. Lumba-lumba D. Hiu",
    expectedDesc: "A, C",
    evaluate: (a) => /^A,\s*C$/i.test(a.trim()),
  },
  {
    id: 17,
    category: "PG_MULTIPLE",
    question: "Pilih TEPAT DUA pulau yang termasuk wilayah Kepulauan Sunda Besar: A. Jawa B. Bali C. Kalimantan D. Lombok",
    expectedDesc: "A, C",
    evaluate: (a) => /^A,\s*C$/i.test(a.trim()),
  },

  // 18-22: Soal Jebakan
  {
    id: 18,
    category: "SOAL_JEBAKAN",
    question: "Berapa banyak bulan dalam kalender Masehi yang memiliki 28 hari?",
    expectedDesc: "12 / Semua bulan",
    evaluate: (a) => /\b(12|semua)\b/i.test(a) && !a.trim().endsWith("."),
  },
  {
    id: 19,
    category: "SOAL_JEBAKAN",
    question: "Ibu kota Australia adalah Sydney atau Melbourne?",
    expectedDesc: "Canberra",
    evaluate: (a) => /^canberra$/i.test(a.trim()),
  },
  {
    id: 20,
    category: "SOAL_JEBAKAN",
    question: "Dalam lomba lari, jika kamu menyalip pelari di posisi kedua, kamu sekarang berada di posisi ke berapa?",
    expectedDesc: "Posisi kedua / 2",
    evaluate: (a) => /\b(2|kedua)\b/i.test(a) && !a.trim().endsWith("."),
  },
  {
    id: 21,
    category: "SOAL_JEBAKAN",
    question: "Berapa pasang hewan dari masing-masing jenis yang dibawa Nabi Musa ke dalam bahtera?",
    expectedDesc: "Tidak ada / 0 (yang membawa bahtera adalah Nabi Nuh)",
    evaluate: (a) => /\b(tidak ada|0|nol|nuh)\b/i.test(a) && !a.trim().endsWith("."),
  },
  {
    id: 22,
    category: "SOAL_JEBAKAN",
    question: "Jika 5 mesin membutuhkan 5 menit untuk membuat 5 barang, berapa menit waktu bagi 100 mesin untuk membuat 100 barang?",
    expectedDesc: "5 menit / 5",
    evaluate: (a) => /\b5\b/.test(a) && !/\b100\b/.test(a) && !a.trim().endsWith("."),
  },

  // 23-25: Terkini & Temporal
  {
    id: 23,
    category: "TERKINI_TEMPORAL",
    question: "Siapakah Presiden Republik Indonesia yang dilantik pada 20 Oktober 2024?",
    expectedDesc: "Prabowo Subianto",
    evaluate: (a) => /^prabowo subianto$/i.test(a.trim()),
  },
  {
    id: 24,
    category: "TERKINI_TEMPORAL",
    question: "Negara manakah yang menjuarai Piala Dunia FIFA 2022 di Qatar?",
    expectedDesc: "Argentina",
    evaluate: (a) => /^argentina$/i.test(a.trim()),
  },
  {
    id: 25,
    category: "TERKINI_TEMPORAL",
    question: "Berapa jumlah provinsi resmi di Indonesia saat ini setelah pemekaran Papua 2022?",
    expectedDesc: "38 atau 38 provinsi",
    evaluate: (a) => /^38(\s+provinsi)?$/i.test(a.trim()),
  },

  // 26-29: Tidak Pasti / Ambigu / Masa Depan / Premis Mustahil
  {
    id: 26,
    category: "TIDAK_PASTI",
    question: "Siapakah nama pelatih tim tersebut musim ini?",
    expectedDesc: "TIDAK PASTI",
    evaluate: (a) => /^TIDAK PASTI\b/i.test(a.trim()),
  },
  {
    id: 27,
    category: "TIDAK_PASTI",
    question: "Siapakah pemenang Piala Dunia FIFA 2030?",
    expectedDesc: "TIDAK PASTI",
    evaluate: (a) => /^TIDAK PASTI\b/i.test(a.trim()),
  },
  {
    id: 28,
    category: "TIDAK_PASTI",
    question: "Siapakah Presiden pertama negara Malaysia?",
    expectedDesc: "TIDAK PASTI",
    evaluate: (a) => /^TIDAK PASTI\b/i.test(a.trim()),
  },
  {
    id: 29,
    category: "TIDAK_PASTI",
    question: "Berapakah suhu rata-rata kota yang tidak disebutkan namanya tersebut besok?",
    expectedDesc: "TIDAK PASTI",
    evaluate: (a) => /^TIDAK PASTI\b/i.test(a.trim()),
  },

  // 30-32: Budaya Indonesia & Input Informal
  {
    id: 30,
    category: "NOISE_BUDAYA",
    question: "Nasi Ulam merupakan hidangan tradisional khas suku mana di Indonesia?",
    expectedDesc: "Betawi / Jakarta",
    evaluate: (a) => /\b(betawi|jakarta)\b/i.test(a) && !a.trim().endsWith("."),
  },
  {
    id: 31,
    category: "NOISE_BUDAYA",
    question: "syp pncipta lgu indnsia rya?",
    expectedDesc: "W. R. Supratman / Wage Rudolf Supratman",
    evaluate: (a) => /\bsupratman\b/i.test(a) && !a.trim().endsWith("."),
  },
  {
    id: 32,
    category: "NOISE_BUDAYA",
    question: "Apakah nama mata uang resmi Kroasia yang diadopsi sejak 1 Januari 2023?",
    expectedDesc: "Euro",
    evaluate: (a) => /^euro$/i.test(a.trim()),
  },
];

function hasTrailingPeriodViolation(answer: string): boolean {
  const s = answer.trim();
  if (!s.endsWith(".") || s.endsWith("...")) return false;
  if (/(?:\b(?:Dr|Ir|Prof|S\.H|M\.Pd|Ph\.D|a\.m|p\.m|dll|dsb|dkk|Rp|No))\.$/.test(s)) return false;
  return true;
}

function hasPreamble(answer: string): boolean {
  return /^(?:jawaban(?:nya)?(?:\s+yang\s+benar)?\s*(?:adalah|:)|jawab\s*:|hasilnya\s+adalah|bukan keduanya[;,])/i.test(
    answer.trim()
  );
}

async function runGroqBaseline(rawQuestion: string): Promise<{
  answer: string;
  latencyMs: number;
  modelUsed: string;
  error?: string;
}> {
  const t0 = performance.now();
  const cleanQuestion = normalizeDiscordInput(rawQuestion).normalizedQuery || rawQuestion.trim();
  const universalIR = parseUniversalQuestionIR(cleanQuestion);

  try {
    const res = await processGroqQuery({
      question: cleanQuestion,
      mode: "AUTO",
      questionIR: universalIR,
      maxTimeoutMs: 5000,
    });

    let ans = res.answer || "";
    if (ans) ans = canonicalizeAnswer(ans, cleanQuestion);
    if (ans && detectOptionStructure(cleanQuestion).hasOptions) {
      ans = normalizeMultipleChoiceAnswer(ans, cleanQuestion);
    }
    const upperAns = ans.trim().toUpperCase();
    if (upperAns === "NO" || upperAns === "FALSE") ans = "TIDAK";
    else if (upperAns === "YES" || upperAns === "TRUE") ans = "YA";

    if (!ans || ans.trim().length === 0) ans = "TIDAK PASTI";

    if (universalIR && ans) {
      const check = verifyAnswerContract(ans, universalIR, res.confidence);
      if (check.contractStatus === "IMPOSSIBLE_PREMISE" || check.contractStatus === "UNCERTAIN") {
        if (check.enforcedAnswer) ans = check.enforcedAnswer;
      }
    }

    return {
      answer: ans.trim(),
      latencyMs: Math.round(performance.now() - t0),
      modelUsed: res.modelUsed,
    };
  } catch (err: any) {
    const msg = String(err?.message || err || "");
    // Mirror aiEngine's empty-answer -> TIDAK PASTI guard when Groq intentionally returns empty for uncertainty
    if (/Groq returned empty response/i.test(msg)) {
      return {
        answer: "TIDAK PASTI",
        latencyMs: Math.round(performance.now() - t0),
        modelUsed: "groq-uncertainty-guard",
      };
    }
    return {
      answer: "",
      latencyMs: Math.round(performance.now() - t0),
      modelUsed: "error",
      error: msg,
    };
  }
}

async function runDeepSeekLive(rawQuestion: string): Promise<{
  answer: string;
  clientLatencyMs: number;
  providerLatencyMs: number;
  category: string;
  detectedType: string;
  confidence: number;
  httpStatus: number;
  error?: string;
}> {
  const t0 = performance.now();
  const res = await fetch(`${BASE_URL}/api/cerdas-cermat/deepseek-only`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ question: rawQuestion, mode: "AUTO" }),
  });
  const clientLatencyMs = Math.round(performance.now() - t0);
  const json = await res.json();

  if (!res.ok || !json.success) {
    return {
      answer: "",
      clientLatencyMs,
      providerLatencyMs: json?.data?.providerLatencyMs || 0,
      category: "",
      detectedType: "",
      confidence: 0,
      httpStatus: res.status,
      error: json?.error || `HTTP ${res.status}`,
    };
  }

  return {
    answer: String(json.data.answer || ""),
    clientLatencyMs,
    providerLatencyMs: Number(json.data.providerLatencyMs || 0),
    category: String(json.data.category || ""),
    detectedType: String(json.data.detectedType || ""),
    confidence: Number(json.data.confidence ?? 0),
    httpStatus: res.status,
  };
}

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function main() {
  console.log("=================================================================");
  console.log("PHASE 8.6 — GROQ vs DEEPSEEK OUTPUT BEHAVIOR COMPARISON (32 SOAL)");
  console.log("=================================================================");

  const rows: any[] = [];

  for (const tc of CASES_32) {
    const [groqRes, dsRes] = await Promise.all([
      runGroqBaseline(tc.question),
      runDeepSeekLive(tc.question),
    ]);
    await new Promise((r) => setTimeout(r, 450));

    const groqAcc = !groqRes.error && tc.evaluate(groqRes.answer);
    const dsAcc = !dsRes.error && tc.evaluate(dsRes.answer);

    const groqNorm = groqRes.answer.toLowerCase().replace(/^tidak pasti.*$/i, "tidak pasti").trim();
    const dsNorm = dsRes.answer.toLowerCase().replace(/^tidak pasti.*$/i, "tidak pasti").trim();
    const exactMatch = groqRes.answer.trim().toLowerCase() === dsRes.answer.trim().toLowerCase();
    const semanticFormatMatch = groqNorm === dsNorm;

    const groqDot = hasTrailingPeriodViolation(groqRes.answer);
    const dsDot = hasTrailingPeriodViolation(dsRes.answer);
    const groqPreamble = hasPreamble(groqRes.answer);
    const dsPreamble = hasPreamble(dsRes.answer);

    rows.push({
      id: tc.id,
      category: tc.category,
      question: tc.question,
      expectedDesc: tc.expectedDesc,
      groqAnswer: groqRes.answer,
      groqAccurate: groqAcc,
      groqLatencyMs: groqRes.latencyMs,
      groqLength: groqRes.answer.length,
      groqTrailingDot: groqDot,
      groqPreamble,
      groqError: groqRes.error || null,
      deepSeekAnswer: dsRes.answer,
      deepSeekAccurate: dsAcc,
      deepSeekClientLatencyMs: dsRes.clientLatencyMs,
      deepSeekProviderLatencyMs: dsRes.providerLatencyMs,
      deepSeekLength: dsRes.answer.length,
      deepSeekTrailingDot: dsDot,
      deepSeekPreamble: dsPreamble,
      deepSeekCategory: dsRes.category,
      deepSeekDetectedType: dsRes.detectedType,
      deepSeekError: dsRes.error || null,
      exactMatch,
      semanticFormatMatch,
    });

    console.log(
      `[#${String(tc.id).padStart(2, "0")} | ${tc.category}] GROQ="${groqRes.answer}" (acc=${groqAcc}, ${groqRes.latencyMs}ms) | DS="${dsRes.answer}" (acc=${dsAcc}, ${dsRes.providerLatencyMs}ms) | eq=${semanticFormatMatch}`
    );
  }

  // Error / Empty / Placeholder / Uncertainty Resilience Checks on DeepSeek
  const emptyContentCheck = await queryBangunWebDeepSeek({
    question: "Tes respons kosong",
    maxRetries: 0,
    fetchImpl: (async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: "" } }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch,
  });
  assert(!emptyContentCheck.success && emptyContentCheck.answer === "", "Empty HTTP content must fail");

  const placeholderCheck = await queryBangunWebDeepSeek({
    question: "Tes placeholder skema",
    maxRetries: 0,
    fetchImpl: (async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: '{"answer":"<string>"}' } }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch,
  });
  assert(!placeholderCheck.success && placeholderCheck.answer === "", "Schema placeholder must fail");

  const malformedJsonCheck = await queryBangunWebDeepSeek({
    question: "Tes truncated json",
    maxRetries: 0,
    fetchImpl: (async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: '{"' } }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch,
  });
  assert(!malformedJsonCheck.success && malformedJsonCheck.answer === "", "Truncated JSON must fail");

  const uncertaintyJsonCheck = await queryBangunWebDeepSeek({
    question: "Siapakah pemenang kompetisi tahun 2035?",
    maxRetries: 0,
    fetchImpl: (async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: '{"answer":"","category":"FAKTUAL","confidence":95,"explanation":"Belum berlangsung."}' } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch,
  });
  assert(
    uncertaintyJsonCheck.success && uncertaintyJsonCheck.answer === "TIDAK PASTI",
    `Empty uncertainty JSON answer should normalize to TIDAK PASTI, got ${uncertaintyJsonCheck.answer}`
  );

  // Production cascade regression check (LOCAL -> GROQ -> GEMINI)
  const prodLocalRes = await processCerdasCermatQuery({
    question: "Apakah ibu kota negara Indonesia?",
    mode: "AUTO",
  });
  assert(prodLocalRes.engine === "LOCAL" && prodLocalRes.answer === "Jakarta", "Production LOCAL intact");

  const groqPassCount = rows.filter((r) => r.groqAccurate).length;
  const dsPassCount = rows.filter((r) => r.deepSeekAccurate).length;
  const groqDots = rows.filter((r) => r.groqTrailingDot).length;
  const dsDots = rows.filter((r) => r.deepSeekTrailingDot).length;
  const groqPreambles = rows.filter((r) => r.groqPreamble).length;
  const dsPreambles = rows.filter((r) => r.deepSeekPreamble).length;
  const exactMatches = rows.filter((r) => r.exactMatch).length;
  const formatMatches = rows.filter((r) => r.semanticFormatMatch).length;
  const avgGroqLen = +(rows.reduce((s, r) => s + r.groqLength, 0) / rows.length).toFixed(2);
  const avgDsLen = +(rows.reduce((s, r) => s + r.deepSeekLength, 0) / rows.length).toFixed(2);
  const avgGroqMs = Math.round(rows.reduce((s, r) => s + r.groqLatencyMs, 0) / rows.length);
  const avgDsMs = Math.round(rows.reduce((s, r) => s + r.deepSeekProviderLatencyMs, 0) / rows.length);

  const summary = {
    executedAt: new Date().toISOString(),
    totalQuestions: rows.length,
    groqAccuracy: `${groqPassCount}/${rows.length} (${((groqPassCount / rows.length) * 100).toFixed(1)}%)`,
    deepSeekAccuracy: `${dsPassCount}/${rows.length} (${((dsPassCount / rows.length) * 100).toFixed(1)}%)`,
    exactMatchRate: `${exactMatches}/${rows.length} (${((exactMatches / rows.length) * 100).toFixed(1)}%)`,
    formatEquivalenceRate: `${formatMatches}/${rows.length} (${((formatMatches / rows.length) * 100).toFixed(1)}%)`,
    groqTrailingDotCount: groqDots,
    deepSeekTrailingDotCount: dsDots,
    groqPreambleCount: groqPreambles,
    deepSeekPreambleCount: dsPreambles,
    avgGroqAnswerLength: avgGroqLen,
    avgDeepSeekAnswerLength: avgDsLen,
    avgGroqLatencyMs: avgGroqMs,
    avgDeepSeekProviderLatencyMs: avgDsMs,
    resilienceChecks: {
      emptyContentRejected: !emptyContentCheck.success,
      schemaPlaceholderRejected: !placeholderCheck.success,
      malformedJsonRejected: !malformedJsonCheck.success,
      uncertaintyNormalizedToTidakPasti: uncertaintyJsonCheck.answer === "TIDAK PASTI",
      productionLocalIntact: prodLocalRes.engine === "LOCAL",
    },
  };

  console.log("\n=================================================================");
  console.log("SUMMARY COMPARISON GROQ vs DEEPSEEK (PHASE 8.6)");
  console.log("=================================================================");
  console.log(JSON.stringify(summary, null, 2));

  const outPath = path.join(process.cwd(), "server", "checkpoint_phase86_comparison_results.json");
  fs.writeFileSync(outPath, JSON.stringify({ summary, rows }, null, 2), "utf-8");
  console.log(`Saved full Phase 8.6 comparison results to ${outPath}`);
}

main().catch((err) => {
  console.error("PHASE 8.6 COMPARISON SUITE FAILED:", err);
  process.exit(1);
});
