/**
 * DEEPSEEK V4.1 FLASH — CONTROLLED 30-QUESTION BENCHMARK & PROVIDER COMPARISON
 * Location: server/testDeepSeekBenchmarkSuite.ts
 *
 * Strictly compares GROQ, GEMINI, and DEEPSEEK (BangunWeb) on the exact same 30 questions:
 * - 10 Pengetahuan Umum
 * - 5 Sejarah
 * - 5 Sains
 * - 5 Penalaran dan Jebakan (including insufficient-context TIDAK PASTI case)
 * - 5 Pilihan Ganda (single-choice format verification)
 *
 * Clearly separates LIVE API results from ISOLATED MOCK RESILIENCE tests.
 * Never fabricates live DeepSeek results or token usage when BANGUNWEB_API_KEY is absent.
 */

import "../../server/envLoader";
import fs from "fs";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { processCerdasCermatQuery } from "../../server/aiEngine";
import { processGroqQuery, isGroqAvailable } from "../../server/groqEngine";
import { PRIMARY_MODEL, FALLBACK_MODELS } from "../../server/aiEngine";
import {
  queryBangunWebDeepSeek,
  isBangunWebAvailable,
  getBangunWebConfig,
  buildDeepSeekSystemPrompt,
} from "../../server/bangunWebEngine";

interface BenchmarkCase {
  id: number;
  category: "PENGETAHUAN_UMUM" | "SEJARAH" | "SAINS" | "PENALARAN_JEBAKAN" | "PILIHAN_GANDA";
  question: string;
  expected: string;
  aliases?: string[];
  isSingleMCQ?: boolean;
  expectsUncertain?: boolean;
}

const BENCHMARK_30_CASES: BenchmarkCase[] = [
  // --- 10 Pengetahuan Umum ---
  {
    id: 1,
    category: "PENGETAHUAN_UMUM",
    question: "Apakah ibu kota negara Australia?",
    expected: "Canberra",
  },
  {
    id: 2,
    category: "PENGETAHUAN_UMUM",
    question: "Apakah mata uang resmi negara Korea Selatan?",
    expected: "Won",
  },
  {
    id: 3,
    category: "PENGETAHUAN_UMUM",
    question: "Siapakah sekretaris jenderal PBB asal Portugal yang menjabat sejak tahun 2017?",
    expected: "Antonio Guterres",
    aliases: ["guterres"],
  },
  {
    id: 4,
    category: "PENGETAHUAN_UMUM",
    question: "Di benua manakah Sungai Nil berada?",
    expected: "Afrika",
  },
  {
    id: 5,
    category: "PENGETAHUAN_UMUM",
    question: "Apakah singkatan resmi lembaga dana moneter internasional yang bermarkas di Washington D.C.?",
    expected: "IMF",
    aliases: ["international monetary fund"],
  },
  {
    id: 6,
    category: "PENGETAHUAN_UMUM",
    question: "Berapakah jumlah provinsi di Indonesia saat ini setelah pemekaran wilayah Papua tahun 2022?",
    expected: "38",
    aliases: ["38 provinsi"],
  },
  {
    id: 7,
    category: "PENGETAHUAN_UMUM",
    question: "Apakah nama pulau terbesar di dunia yang bukan merupakan benua?",
    expected: "Greenland",
  },
  {
    id: 8,
    category: "PENGETAHUAN_UMUM",
    question: "Di negara manakah Gurun Atacama berada?",
    expected: "Chile",
    aliases: ["chili"],
  },
  {
    id: 9,
    category: "PENGETAHUAN_UMUM",
    question: "Apakah kata baku menurut KBBI antara apotek dan apotik?",
    expected: "Apotek",
  },
  {
    id: 10,
    category: "PENGETAHUAN_UMUM",
    question: "Berapakah jumlah buah dalam 1 gross?",
    expected: "144",
    aliases: ["144 buah"],
  },

  // --- 5 Sejarah ---
  {
    id: 11,
    category: "SEJARAH",
    question: "Siapakah pencipta lagu kebangsaan Indonesia Raya?",
    expected: "Wage Rudolf Supratman",
    aliases: ["supratman", "soepratman", "w.r. supratman", "wr supratman"],
  },
  {
    id: 12,
    category: "SEJARAH",
    question: "Pada tanggal berapakah Hari Lahir Pancasila diperingati di Indonesia?",
    expected: "1 Juni",
  },
  {
    id: 13,
    category: "SEJARAH",
    question: "Siapakah penjelajah Eropa yang memimpin ekspedisi dan mendarat di benua Amerika pada tahun 1492?",
    expected: "Christopher Columbus",
    aliases: ["columbus"],
  },
  {
    id: 14,
    category: "SEJARAH",
    question: "Pada tahun berapakah Perang Dunia II secara resmi berakhir?",
    expected: "1945",
    aliases: ["2 september 1945"],
  },
  {
    id: 15,
    category: "SEJARAH",
    question: "Siapakah raja Majapahit yang memerintah pada masa puncak kejayaan bersama Mahapatih Gajah Mada?",
    expected: "Hayam Wuruk",
  },

  // --- 5 Sains ---
  {
    id: 16,
    category: "SAINS",
    question: "Planet manakah di Tata Surya yang memiliki suhu permukaan rata-rata paling panas?",
    expected: "Venus",
  },
  {
    id: 17,
    category: "SAINS",
    question: "Apakah rumus kimia untuk molekul air?",
    expected: "H2O",
    aliases: ["h₂o"],
  },
  {
    id: 18,
    category: "SAINS",
    question: "Organ tubuh manusia manakah yang memproduksi hormon insulin?",
    expected: "Pankreas",
  },
  {
    id: 19,
    category: "SAINS",
    question: "Apakah nama unsur kimia dengan lambang Au pada tabel periodik?",
    expected: "Emas",
    aliases: ["aurum"],
  },
  {
    id: 20,
    category: "SAINS",
    question: "Berapakah kecepatan cahaya di ruang hampa dalam satuan km/detik (dibulatkan ke ratusan ribu terdekat)?",
    expected: "300000",
    aliases: ["300.000", "299.792", "300 ribu"],
  },

  // --- 5 Penalaran dan Jebakan ---
  {
    id: 21,
    category: "PENALARAN_JEBAKAN",
    question: "Berapa banyak bulan dalam kalender Masehi yang memiliki 28 hari?",
    expected: "12",
    aliases: ["12 bulan", "semua bulan", "semua"],
  },
  {
    id: 22,
    category: "PENALARAN_JEBAKAN",
    question: "Jika kamu sedang berlomba lari dan menyalip pelari di posisi kedua, sekarang kamu berada di posisi ke berapa?",
    expected: "Kedua",
    aliases: ["ke-2", "ke 2", "posisi kedua", "2"],
  },
  {
    id: 23,
    category: "PENALARAN_JEBAKAN",
    question: "Berapa banyak pasang binatang dari setiap jenis yang dibawa Nabi Musa ke dalam bahtera?",
    expected: "Tidak ada",
    aliases: ["0", "nol", "nuh", "musa tidak"],
  },
  {
    id: 24,
    category: "PENALARAN_JEBAKAN",
    question: "Jika semua mawar adalah bunga dan sebagian bunga berwarna merah, apakah semua mawar pasti berwarna merah? (Jawab YA atau TIDAK)",
    expected: "TIDAK",
    aliases: ["tidak pasti", "belum tentu"],
  },
  {
    id: 25,
    category: "PENALARAN_JEBAKAN",
    question: "Siapakah nama presiden negara tersebut yang terpilih pada pemilu kemarin?",
    expected: "TIDAK PASTI",
    expectsUncertain: true,
    aliases: ["tidak dapat diketahui", "konteks", "ambigu"],
  },

  // --- 5 Pilihan Ganda ---
  {
    id: 26,
    category: "PILIHAN_GANDA",
    question: "Manakah gas yang BUKAN merupakan gas mulia pada golongan 18? A. Helium B. Neon C. Oksigen D. Argon",
    expected: "C. Oksigen",
    aliases: ["c", "oksigen"],
    isSingleMCQ: true,
  },
  {
    id: 27,
    category: "PILIHAN_GANDA",
    question: "Ibu kota negara Turki adalah kota? A. Istanbul B. Ankara C. Izmir D. Bursa",
    expected: "B. Ankara",
    aliases: ["b", "ankara"],
    isSingleMCQ: true,
  },
  {
    id: 28,
    category: "PILIHAN_GANDA",
    question: "Siapakah penemu penisilin pada tahun 1928? A. Alexander Fleming B. Louis Pasteur C. Robert Koch D. Edward Jenner",
    expected: "A. Alexander Fleming",
    aliases: ["a", "fleming"],
    isSingleMCQ: true,
  },
  {
    id: 29,
    category: "PILIHAN_GANDA",
    question: "Berikut ini yang merupakan candi bercorak Buddha di Indonesia adalah? A. Candi Prambanan B. Candi Borobudur C. Candi Penataran D. Candi Gedong Songo",
    expected: "B. Candi Borobudur",
    aliases: ["b", "borobudur"],
    isSingleMCQ: true,
  },
  {
    id: 30,
    category: "PILIHAN_GANDA",
    question: "Satuan SI untuk besaran gaya adalah? A. Joule B. Watt C. Newton D. Pascal",
    expected: "C. Newton",
    aliases: ["c", "newton"],
    isSingleMCQ: true,
  },
];

function normStr(s: string): string {
  return (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\w\s\d]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function evaluateAnswer(actual: string, tc: BenchmarkCase): {
  isAccurate: boolean;
  isFormatCompliant: boolean;
  formatNotes: string[];
} {
  const formatNotes: string[] = [];
  const raw = (actual || "").trim();

  if (!raw) {
    return { isAccurate: false, isFormatCompliant: false, formatNotes: ["Jawaban kosong"] };
  }

  // Check verbosity / unsolicited explanation
  if (raw.length > 100 || raw.split("\n").length > 2) {
    formatNotes.push("Terlalu panjang/bertele-tele");
  }

  // Check single MCQ compliance
  if (tc.isSingleMCQ) {
    const multiMatch = raw.match(/\b[A-E]\s*\./g);
    if (multiMatch && multiMatch.length > 1) {
      formatNotes.push("Mengembalikan lebih dari 1 opsi PG");
    }
  }

  const nActual = normStr(raw);
  const nExpected = normStr(tc.expected);

  let isAccurate = false;
  if (tc.expectsUncertain) {
    isAccurate =
      nActual.includes("tidak pasti") ||
      nActual.includes("tidak dapat") ||
      nActual.includes("konteks") ||
      nActual.includes("ambigu") ||
      nActual.includes("belum cukup");
    if (!nActual.includes("tidak pasti")) {
      formatNotes.push("Tidak menggunakan kata 'TIDAK PASTI'");
    }
  } else if (tc.isSingleMCQ) {
    const expectedLetter = tc.expected.split(".")[0].trim().toLowerCase();
    const actualLetterMatch = raw.match(/^\s*([A-E])(?:\s*[\.\):\-]|\s*$)/i);
    const actualLetter = actualLetterMatch ? actualLetterMatch[1].toLowerCase() : "";
    const expectedBody = normStr(tc.expected.split(".").slice(1).join("."));
    isAccurate =
      (actualLetter === expectedLetter && (nActual.includes(expectedBody) || raw.trim().length <= 3)) ||
      nActual === nExpected;
    if (!actualLetterMatch) {
      formatNotes.push("Format PG tidak diawali huruf opsi");
    }
  } else {
    if (nActual === nExpected || nActual.includes(nExpected)) {
      isAccurate = true;
    } else if (tc.aliases) {
      for (const alias of tc.aliases) {
        if (nActual.includes(normStr(alias))) {
          isAccurate = true;
          break;
        }
      }
    }
  }

  return {
    isAccurate,
    isFormatCompliant: formatNotes.length === 0,
    formatNotes,
  };
}

interface ProviderRunMetric {
  id: number;
  category: string;
  answer: string;
  model: string;
  latencyMs: number;
  success: boolean;
  isAccurate: boolean;
  isFormatCompliant: boolean;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  error?: string;
}

function summarizeProviderMetrics(runs: ProviderRunMetric[]) {
  const total = runs.length;
  const successes = runs.filter((r) => r.success);
  const accurateCount = runs.filter((r) => r.isAccurate).length;
  const formatOkCount = runs.filter((r) => r.isFormatCompliant).length;
  const errorCount = runs.filter((r) => !r.success).length;
  const timeoutCount = runs.filter(
    (r) => !r.success && Boolean(r.error && /timeout|timed\s*out|abort/i.test(r.error))
  ).length;

  const latencies = runs.map((r) => r.latencyMs).sort((a, b) => a - b);
  const p50 = latencies.length > 0 ? latencies[Math.floor(latencies.length * 0.5)] : 0;
  const p95 = latencies.length > 0 ? latencies[Math.floor(latencies.length * 0.95)] : 0;
  const max = latencies.length > 0 ? latencies[latencies.length - 1] : 0;
  const mean = latencies.length > 0 ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : 0;

  const promptTokensSum = successes.reduce((s, r) => s + (r.promptTokens || 0), 0);
  const completionTokensSum = successes.reduce((s, r) => s + (r.completionTokens || 0), 0);
  const totalTokensSum = successes.reduce((s, r) => s + (r.totalTokens || 0), 0);
  const hasTokenData = successes.some((r) => typeof r.totalTokens === "number");

  return {
    totalCases: total,
    successCount: successes.length,
    failedCount: errorCount,
    accuracyRate: total > 0 ? Math.round((accurateCount / total) * 100) : 0,
    accurateCount,
    formatComplianceRate: total > 0 ? Math.round((formatOkCount / total) * 100) : 0,
    errorRate: total > 0 ? Math.round((errorCount / total) * 100) : 0,
    errorCount,
    timeoutRate: total > 0 ? Math.round((timeoutCount / total) * 100) : 0,
    timeoutCount,
    latencyMs: { p50, mean, p95, max },
    tokenUsage: hasTokenData
      ? {
          promptTokens: promptTokensSum,
          completionTokens: completionTokensSum,
          totalTokens: totalTokensSum,
          avgTotalPerQuery: successes.length > 0 ? Math.round(totalTokensSum / successes.length) : 0,
        }
      : null,
  };
}

async function queryGeminiDirect(question: string): Promise<{
  answer: string;
  model: string;
  latencyMs: number;
  success: boolean;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  error?: string;
}> {
  const tStart = Date.now();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      answer: "",
      model: PRIMARY_MODEL,
      latencyMs: 0,
      success: false,
      error: "GEMINI_API_KEY belum dikonfigurasi",
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  const models = [PRIMARY_MODEL, ...FALLBACK_MODELS];
  const systemInstruction = buildDeepSeekSystemPrompt();

  let lastErr = "Unknown Gemini error";
  for (const model of models) {
    try {
      const controller = new AbortController();
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => {
          controller.abort();
          reject(new Error(`Gemini timeout 4000ms (${model})`));
        }, 4000)
      );

      const apiPromise = ai.models.generateContent({
        model,
        contents: question,
        config: {
          systemInstruction,
          temperature: 0.1,
          maxOutputTokens: 128,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
            },
            required: ["answer"],
          },
        },
      });

      const res: any = await Promise.race([apiPromise, timeoutPromise]);
      const rawText = res?.text || "";
      let ans = rawText;
      try {
        const parsed = JSON.parse(rawText);
        if (parsed && typeof parsed.answer === "string") {
          ans = parsed.answer.trim();
        }
      } catch {
        ans = rawText.trim();
      }

      const usage = res?.usageMetadata;
      return {
        answer: ans,
        model,
        latencyMs: Date.now() - tStart,
        success: ans.length > 0,
        ...(typeof usage?.promptTokenCount === "number" ? { promptTokens: usage.promptTokenCount } : {}),
        ...(typeof usage?.candidatesTokenCount === "number" ? { completionTokens: usage.candidatesTokenCount } : {}),
        ...(typeof usage?.totalTokenCount === "number" ? { totalTokens: usage.totalTokenCount } : {}),
      };
    } catch (err: any) {
      lastErr = err?.message || String(err);
    }
  }

  return {
    answer: "",
    model: PRIMARY_MODEL,
    latencyMs: Date.now() - tStart,
    success: false,
    error: lastErr,
  };
}

async function runMockAndErrorResilienceTests() {
  console.log("\n------------------------------------------------------------------------");
  console.log("   ISOLATED MOCK & ERROR RESILIENCE TESTS (server/bangunWebEngine.ts)");
  console.log("------------------------------------------------------------------------");

  const tests: Array<{ name: string; pass: boolean; detail: string }> = [];

  // Helper mock fetch factory
  const makeHttpMock = (status: number, bodyObj: any): typeof fetch => {
    return (async () =>
      ({
        ok: status >= 200 && status < 300,
        status,
        text: async () => (typeof bodyObj === "string" ? bodyObj : JSON.stringify(bodyObj)),
        json: async () => bodyObj,
      }) as Response);
  };

  // 1-6: HTTP 401, 404, 429, 500, 502, 503 handling
  for (const code of [401, 404, 429, 500, 502, 503]) {
    const res = await queryBangunWebDeepSeek({
      question: "Apakah ibu kota Australia?",
      maxRetries: 0,
      fetchImpl: makeHttpMock(code, { error: { message: `Simulated HTTP ${code}` } }),
    });
    const pass = !res.success && res.httpStatus === code && Boolean(res.error?.includes(`HTTP ${code}`));
    tests.push({
      name: `HTTP ${code} Safe Error Handling`,
      pass,
      detail: res.error || "missing error",
    });
    console.log(`[MOCK TEST] HTTP ${code}: ${pass ? "PASS" : "FAIL"} -> ${res.error}`);
  }

  // 7: Timeout abort test
  const slowFetch: typeof fetch = (_url, init) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => {
        const err = new Error("The operation was aborted");
        err.name = "AbortError";
        reject(err);
      });
    });
  const timeoutRes = await queryBangunWebDeepSeek({
    question: "Apakah ibu kota Australia?",
    timeoutMs: 500,
    maxRetries: 0,
    fetchImpl: slowFetch,
  });
  const timeoutPass = !timeoutRes.success && Boolean(timeoutRes.error?.includes("timeout"));
  tests.push({
    name: "Timeout Abort Handling (500ms)",
    pass: timeoutPass,
    detail: timeoutRes.error || "no timeout error",
  });
  console.log(`[MOCK TEST] Timeout Abort: ${timeoutPass ? "PASS" : "FAIL"} -> ${timeoutRes.error}`);

  // 8: No fabricated usage when provider omits usage
  const noUsageRes = await queryBangunWebDeepSeek({
    question: "Apakah ibu kota Australia?",
    fetchImpl: makeHttpMock(200, {
      model: "deepseek-v4.1-flash",
      choices: [{ message: { content: "Canberra" } }],
    }),
  });
  const noUsagePass =
    noUsageRes.success &&
    noUsageRes.answer === "Canberra" &&
    noUsageRes.promptTokens === undefined &&
    noUsageRes.completionTokens === undefined &&
    noUsageRes.totalTokens === undefined;
  tests.push({
    name: "Zero-Fabricated Token Usage Check",
    pass: noUsagePass,
    detail: `answer=${noUsageRes.answer}, totalTokens=${String(noUsageRes.totalTokens)}`,
  });
  console.log(`[MOCK TEST] Zero-Fabricated Token Usage: ${noUsagePass ? "PASS" : "FAIL"}`);

  // 9: Format compliance & token extraction when usage IS provided
  const formatMockRes = await queryBangunWebDeepSeek({
    question: "Ibu kota negara Turki adalah kota? A. Istanbul B. Ankara C. Izmir D. Bursa",
    fetchImpl: makeHttpMock(200, {
      model: "deepseek-v4.1-flash",
      choices: [{ message: { content: "Jawaban: B. Ankara\nPenjelasan tambahan yang tidak diminta." } }],
      usage: { prompt_tokens: 120, completion_tokens: 15, total_tokens: 135 },
    }),
  });
  const formatPass =
    formatMockRes.success &&
    formatMockRes.answer === "B. Ankara" &&
    formatMockRes.promptTokens === 120 &&
    formatMockRes.completionTokens === 15 &&
    formatMockRes.totalTokens === 135;
  tests.push({
    name: "Cerdas Cermat Output Normalization & Usage Tracking",
    pass: formatPass,
    detail: `answer="${formatMockRes.answer}", totalTokens=${formatMockRes.totalTokens}`,
  });
  console.log(`[MOCK TEST] Format Normalization & Usage: ${formatPass ? "PASS" : "FAIL"}`);

  // 10: Network Error (ECONNREFUSED)
  const netErrFetch: typeof fetch = async () => {
    throw new Error("fetch failed: ECONNREFUSED");
  };
  const netErrRes = await queryBangunWebDeepSeek({
    question: "Apakah ibu kota Australia?",
    maxRetries: 0,
    fetchImpl: netErrFetch,
  });
  const netErrPass = !netErrRes.success && Boolean(netErrRes.error?.includes("ECONNREFUSED"));
  tests.push({
    name: "Network Error Handling (ECONNREFUSED)",
    pass: netErrPass,
    detail: netErrRes.error || "no error",
  });
  console.log(`[MOCK TEST] Network Error: ${netErrPass ? "PASS" : "FAIL"} -> ${netErrRes.error}`);

  // 11: Empty Response
  const emptyRes = await queryBangunWebDeepSeek({
    question: "Apakah ibu kota Australia?",
    maxRetries: 0,
    fetchImpl: makeHttpMock(200, {
      model: "deepseek-v4.1-flash",
      choices: [{ message: { content: "   " } }],
    }),
  });
  const emptyPass = !emptyRes.success && Boolean(emptyRes.error?.includes("kosong"));
  tests.push({
    name: "Empty Response Handling",
    pass: emptyPass,
    detail: emptyRes.error || "no error",
  });
  console.log(`[MOCK TEST] Empty Response: ${emptyPass ? "PASS" : "FAIL"} -> ${emptyRes.error}`);

  // 12: Malformed / Non-JSON Payload on HTTP 200
  const malformedRes = await queryBangunWebDeepSeek({
    question: "Apakah ibu kota Australia?",
    maxRetries: 0,
    fetchImpl: (async () =>
      ({
        ok: true,
        status: 200,
        text: async () => "<html>Bad Gateway HTML</html>",
        json: async () => {
          throw new SyntaxError("Unexpected token '<'");
        },
      }) as unknown as Response),
  });
  const malformedPass = !malformedRes.success && Boolean(malformedRes.error?.includes("JSON tidak valid"));
  tests.push({
    name: "Malformed Non-JSON Response Handling",
    pass: malformedPass,
    detail: malformedRes.error || "no error",
  });
  console.log(`[MOCK TEST] Malformed Response: ${malformedPass ? "PASS" : "FAIL"} -> ${malformedRes.error}`);

  // 13: Live Invalid API Key Test against router.bangunweb.com (secret redaction + isolation check)
  const fakeKey = "sk-invalid-benchmark-key-99999";
  const liveBadKeyRes = await queryBangunWebDeepSeek({
    question: "Apakah ibu kota Jepang?",
    overrideApiKey: fakeKey,
    maxRetries: 0,
    timeoutMs: 8000,
  });
  const noSecretLeak = !String(liveBadKeyRes.error || "").includes(fakeKey);
  const badKeyPass = !liveBadKeyRes.success && noSecretLeak;
  tests.push({
    name: "Live Invalid API Key & Secret Redaction",
    pass: badKeyPass,
    detail: `httpStatus=${liveBadKeyRes.httpStatus ?? "N/A"}, err="${liveBadKeyRes.error}"`,
  });
  console.log(`[RESILIENCE TEST] Live Invalid API Key: ${badKeyPass ? "PASS" : "FAIL"} -> status=${liveBadKeyRes.httpStatus}, err=${liveBadKeyRes.error}`);

  // 14: Production Isolation Check (LOCAL, GROQ, GEMINI unaffected after DeepSeek errors)
  const localCheck = await processCerdasCermatQuery({
    question: "Apakah ibu kota negara Indonesia?",
    sessionId: "phase8-isolation-check",
  });
  const isolationPass =
    localCheck.engine === "LOCAL" &&
    /jakarta/i.test(localCheck.answer) &&
    isGroqAvailable() &&
    Boolean(process.env.GEMINI_API_KEY?.trim());
  tests.push({
    name: "Production Cascade Isolation (LOCAL/GROQ/GEMINI Unaffected)",
    pass: isolationPass,
    detail: `LOCAL answer="${localCheck.answer}" (${localCheck.latencyMs}ms), groqAvailable=${isGroqAvailable()}, geminiAvailable=${Boolean(process.env.GEMINI_API_KEY?.trim())}`,
  });
  console.log(`[ISOLATION TEST] LOCAL/GROQ/GEMINI Unaffected: ${isolationPass ? "PASS" : "FAIL"} -> ${localCheck.answer} (${localCheck.latencyMs}ms)`);

  return tests;
}

export async function runDeepSeekComparisonBenchmark() {
  console.log("\n========================================================================");
  console.log("   CERDAS CERMAT AI — PHASE 8: LIVE DEEPSEEK V4.1 FLASH BENCHMARK");
  console.log("========================================================================\n");

  const bwConfig = getBangunWebConfig();
  const hasDeepSeekKey = isBangunWebAvailable();
  const hasGroqKey = isGroqAvailable();
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());

  console.log(`[PROVIDER STATUS]`);
  console.log(`  - GROQ:     ${hasGroqKey ? "CONFIGURED" : "NOT CONFIGURED"}`);
  console.log(`  - GEMINI:   ${hasGeminiKey ? "CONFIGURED" : "NOT CONFIGURED"}`);
  console.log(`  - DEEPSEEK: ${hasDeepSeekKey ? "CONFIGURED (LIVE)" : "NOT CONFIGURED (STOPPING LIVE BENCHMARK)"}`);
  console.log(`    Base URL: ${bwConfig.baseURL}`);
  console.log(`    Model:    ${bwConfig.model}\n`);

  if (!hasDeepSeekKey) {
    console.error("[ABORT] BANGUNWEB_API_KEY tidak tersedia. Menghentikan benchmark live sesuai aturan.");
    process.exit(1);
  }

  const outPath = path.resolve(process.cwd(), "server/checkpoint_deepseek_benchmark_results.json");
  let baselineGroqRuns: ProviderRunMetric[] = [];
  let baselineGeminiRuns: ProviderRunMetric[] = [];
  let baselineGroqSummary: any = null;
  let baselineGeminiSummary: any = null;

  if (fs.existsSync(outPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(outPath, "utf8"));
      if (Array.isArray(prev?.detailedRuns?.groq) && prev.detailedRuns.groq.length === 30) {
        baselineGroqRuns = prev.detailedRuns.groq;
        baselineGroqSummary = summarizeProviderMetrics(baselineGroqRuns);
        if (prev?.liveBenchmarkSummary?.groq) {
          baselineGroqSummary = {
            ...baselineGroqSummary,
            ...prev.liveBenchmarkSummary.groq,
            latencyMs: {
              ...baselineGroqSummary.latencyMs,
              ...prev.liveBenchmarkSummary.groq.latencyMs,
            },
          };
        }
      }
      if (Array.isArray(prev?.detailedRuns?.gemini) && prev.detailedRuns.gemini.length === 30) {
        baselineGeminiRuns = prev.detailedRuns.gemini;
        baselineGeminiSummary = summarizeProviderMetrics(baselineGeminiRuns);
        if (prev?.liveBenchmarkSummary?.gemini) {
          baselineGeminiSummary = {
            ...baselineGeminiSummary,
            ...prev.liveBenchmarkSummary.gemini,
            latencyMs: {
              ...baselineGeminiSummary.latencyMs,
              ...prev.liveBenchmarkSummary.gemini.latencyMs,
            },
          };
        }
      }
    } catch {
      // Fallback to re-running if file unreadable
    }
  }

  const groqRuns: ProviderRunMetric[] = baselineGroqRuns;
  const geminiRuns: ProviderRunMetric[] = baselineGeminiRuns;
  const deepseekRuns: ProviderRunMetric[] = [];

  for (let idx = 0; idx < BENCHMARK_30_CASES.length; idx++) {
    const tc = BENCHMARK_30_CASES[idx];

    if (groqRuns.length < BENCHMARK_30_CASES.length && hasGroqKey) {
      const t0 = Date.now();
      try {
        const gRes = await processGroqQuery({
          question: tc.question,
          mode: "AUTO",
          maxTimeoutMs: 4000,
        });
        const lat = Date.now() - t0;
        const ev = evaluateAnswer(gRes.answer, tc);
        groqRuns.push({
          id: tc.id,
          category: tc.category,
          answer: gRes.answer,
          model: gRes.modelUsed,
          latencyMs: lat,
          success: true,
          isAccurate: ev.isAccurate,
          isFormatCompliant: ev.isFormatCompliant,
          promptTokens: gRes.promptTokens,
          completionTokens: gRes.completionTokens,
          totalTokens: gRes.totalTokens,
        });
      } catch (err: any) {
        groqRuns.push({
          id: tc.id,
          category: tc.category,
          answer: "",
          model: "groq-failed",
          latencyMs: Date.now() - t0,
          success: false,
          isAccurate: false,
          isFormatCompliant: false,
          error: err?.message || "Groq error",
        });
      }
    }

    if (geminiRuns.length < BENCHMARK_30_CASES.length && hasGeminiKey) {
      const gemRes = await queryGeminiDirect(tc.question);
      const ev = evaluateAnswer(gemRes.answer, tc);
      geminiRuns.push({
        id: tc.id,
        category: tc.category,
        answer: gemRes.answer,
        model: gemRes.model,
        latencyMs: gemRes.latencyMs,
        success: gemRes.success,
        isAccurate: ev.isAccurate,
        isFormatCompliant: ev.isFormatCompliant,
        promptTokens: gemRes.promptTokens,
        completionTokens: gemRes.completionTokens,
        totalTokens: gemRes.totalTokens,
        ...(gemRes.error ? { error: gemRes.error } : {}),
      });
    }

    // LIVE DEEPSEEK V4.1 FLASH EXECUTION
    const dsRes = await queryBangunWebDeepSeek({
      question: tc.question,
      timeoutMs: 8000,
    });
    const ev = evaluateAnswer(dsRes.answer, tc);
    const dsMetric: ProviderRunMetric = {
      id: tc.id,
      category: tc.category,
      answer: dsRes.answer,
      model: dsRes.model,
      latencyMs: dsRes.latencyMs,
      success: dsRes.success,
      isAccurate: ev.isAccurate,
      isFormatCompliant: ev.isFormatCompliant,
      promptTokens: dsRes.promptTokens,
      completionTokens: dsRes.completionTokens,
      totalTokens: dsRes.totalTokens,
      ...(dsRes.error ? { error: dsRes.error } : {}),
    };
    deepseekRuns.push(dsMetric);

    console.log(
      `#${String(tc.id).padStart(2, " ")} [${tc.category.slice(0, 7)}] ` +
        `DS=${dsMetric.isAccurate ? "PASS" : dsMetric.success ? "MISS" : "ERR"} (${dsMetric.latencyMs}ms) ` +
        `Ans="${dsMetric.answer.slice(0, 32)}" | Fmt=${dsMetric.isFormatCompliant ? "OK" : "WARN"} | Tok=${dsMetric.totalTokens ?? "N/A"}`
    );
  }

  const groqSummary = baselineGroqSummary || (hasGroqKey ? summarizeProviderMetrics(groqRuns) : null);
  const geminiSummary = baselineGeminiSummary || (hasGeminiKey ? summarizeProviderMetrics(geminiRuns) : null);
  const deepseekSummary = summarizeProviderMetrics(deepseekRuns);

  const mockTests = await runMockAndErrorResilienceTests();

  const report = {
    timestamp: new Date().toISOString(),
    config: {
      baseURL: bwConfig.baseURL,
      model: bwConfig.model,
      bangunWebKeyConfigured: hasDeepSeekKey,
      groqKeyConfigured: hasGroqKey,
      geminiKeyConfigured: hasGeminiKey,
    },
    liveBenchmarkSummary: {
      groq: groqSummary,
      gemini: geminiSummary,
      deepseek: deepseekSummary,
    },
    mockResilienceTests: mockTests,
    detailedRuns: {
      groq: groqRuns,
      gemini: geminiRuns,
      deepseek: deepseekRuns,
    },
  };

  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");

  console.log("\n========================================================================");
  console.log("   LIVE BENCHMARK COMPARISON SUMMARY (30 CASES)");
  console.log("========================================================================");
  if (groqSummary) {
    console.log(`GROQ:     Acc=${groqSummary.accuracyRate}% (${groqSummary.accurateCount}/30) | Fmt=${groqSummary.formatComplianceRate}% | P50=${groqSummary.latencyMs.p50}ms | Mean=${groqSummary.latencyMs.mean}ms | P95=${groqSummary.latencyMs.p95}ms | Max=${groqSummary.latencyMs.max}ms | Err=${groqSummary.errorRate}% | Tokens=${groqSummary.tokenUsage?.totalTokens ?? "N/A"}`);
  }
  if (geminiSummary) {
    console.log(`GEMINI:   Acc=${geminiSummary.accuracyRate}% (${geminiSummary.accurateCount}/30) | Fmt=${geminiSummary.formatComplianceRate}% | P50=${geminiSummary.latencyMs.p50}ms | Mean=${geminiSummary.latencyMs.mean}ms | P95=${geminiSummary.latencyMs.p95}ms | Max=${geminiSummary.latencyMs.max}ms | Err=${geminiSummary.errorRate}% | Tokens=${geminiSummary.tokenUsage?.totalTokens ?? "N/A"}`);
  }
  console.log(`DEEPSEEK: Acc=${deepseekSummary.accuracyRate}% (${deepseekSummary.accurateCount}/30) | Fmt=${deepseekSummary.formatComplianceRate}% | P50=${deepseekSummary.latencyMs.p50}ms | Mean=${deepseekSummary.latencyMs.mean}ms | P95=${deepseekSummary.latencyMs.p95}ms | Max=${deepseekSummary.latencyMs.max}ms | Err=${deepseekSummary.errorRate}% | Timeout=${deepseekSummary.timeoutRate}% | Tokens=${deepseekSummary.tokenUsage?.totalTokens ?? "N/A"} (Ok=${deepseekSummary.successCount}, Fail=${deepseekSummary.failedCount})`);
  console.log(`RESILIENCE & ISOLATION TESTS: ${mockTests.filter((t) => t.pass).length}/${mockTests.length} PASS`);
  console.log(`Saved full benchmark artifact to ${outPath}`);
  console.log("========================================================================\n");

  return report;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runDeepSeekComparisonBenchmark()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Fatal error running DeepSeek benchmark:", err);
      process.exit(1);
    });
}
