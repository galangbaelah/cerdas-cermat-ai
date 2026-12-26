import "../../server/envLoader";
import fs from "fs";
import path from "path";
import { performance } from "perf_hooks";
import {
  queryBangunWebDeepSeek,
  queryBangunWebAccountBalance,
  DeepSeekPromptVariant,
} from "../../server/bangunWebEngine";

interface QuestionSpec {
  id: number;
  category:
    | "Pengetahuan Umum"
    | "Sejarah"
    | "Sains"
    | "Matematika"
    | "Soal Jebakan & Pilihan Ganda";
  question: string;
  expectedDesc: string;
  evaluate: (answer: string) => boolean;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[.,!?;:'"()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasAny(answer: string, keywords: string[]): boolean {
  const n = norm(answer);
  return keywords.some((k) => n.includes(norm(k)));
}

const BENCHMARK_QUESTIONS: QuestionSpec[] = [
  // 10 Pengetahuan Umum
  {
    id: 1,
    category: "Pengetahuan Umum",
    question: "Apakah ibu kota negara Indonesia?",
    expectedDesc: "Jakarta",
    evaluate: (a) => hasAny(a, ["jakarta"]),
  },
  {
    id: 2,
    category: "Pengetahuan Umum",
    question: "Apakah mata uang resmi negara Jepang?",
    expectedDesc: "Yen",
    evaluate: (a) => hasAny(a, ["yen"]),
  },
  {
    id: 3,
    category: "Pengetahuan Umum",
    question: "Siapa Presiden Republik Indonesia yang menjabat saat ini?",
    expectedDesc: "Prabowo Subianto",
    evaluate: (a) => hasAny(a, ["prabowo"]),
  },
  {
    id: 4,
    category: "Pengetahuan Umum",
    question: "Benua apakah yang memiliki luas wilayah terbesar di dunia?",
    expectedDesc: "Asia",
    evaluate: (a) => hasAny(a, ["asia"]),
  },
  {
    id: 5,
    category: "Pengetahuan Umum",
    question: "Dari daerah manakah asal makanan tradisional Gudeg?",
    expectedDesc: "Yogyakarta",
    evaluate: (a) => hasAny(a, ["yogyakarta", "jogja"]),
  },
  {
    id: 6,
    category: "Pengetahuan Umum",
    question: "Siapakah pencipta lagu kebangsaan Indonesia Raya?",
    expectedDesc: "W.R. Supratman",
    evaluate: (a) => hasAny(a, ["supratman", "soepratman"]),
  },
  {
    id: 7,
    category: "Pengetahuan Umum",
    question: "Apa nama samudra terluas di dunia?",
    expectedDesc: "Samudra Pasifik",
    evaluate: (a) => hasAny(a, ["pasifik", "pacific"]),
  },
  {
    id: 8,
    category: "Pengetahuan Umum",
    question: "Negara manakah yang ibu kotanya bernama Canberra?",
    expectedDesc: "Australia",
    evaluate: (a) => hasAny(a, ["australia"]),
  },
  {
    id: 9,
    category: "Pengetahuan Umum",
    question: "Tanggal berapa Hari Kemerdekaan Republik Indonesia diperingati?",
    expectedDesc: "17 Agustus",
    evaluate: (a) => hasAny(a, ["17 agustus"]),
  },
  {
    id: 10,
    category: "Pengetahuan Umum",
    question: "Apa nama sungai terpanjang di Pulau Kalimantan?",
    expectedDesc: "Sungai Kapuas",
    evaluate: (a) => hasAny(a, ["kapuas"]),
  },

  // 5 Sejarah
  {
    id: 11,
    category: "Sejarah",
    question: "Pada tahun berapa Proklamasi Kemerdekaan Indonesia dibacakan?",
    expectedDesc: "1945",
    evaluate: (a) => hasAny(a, ["1945"]),
  },
  {
    id: 12,
    category: "Sejarah",
    question: "Siapakah raja terkenal dari Kerajaan Majapahit yang dibantu Patih Gajah Mada?",
    expectedDesc: "Hayam Wuruk",
    evaluate: (a) => hasAny(a, ["hayam wuruk"]),
  },
  {
    id: 13,
    category: "Sejarah",
    question: "Di kota manakah naskah Proklamasi Kemerdekaan Indonesia dibacakan?",
    expectedDesc: "Jakarta",
    evaluate: (a) => hasAny(a, ["jakarta"]),
  },
  {
    id: 14,
    category: "Sejarah",
    question: "Siapakah tokoh penemu lampu pijar yang terkenal asal Amerika Serikat?",
    expectedDesc: "Thomas Alva Edison",
    evaluate: (a) => hasAny(a, ["edison"]),
  },
  {
    id: 15,
    category: "Sejarah",
    question: "Kerajaan Hindu tertua di Indonesia yang terletak di Kalimantan Timur adalah kerajaan apa?",
    expectedDesc: "Kutai",
    evaluate: (a) => hasAny(a, ["kutai"]),
  },

  // 5 Sains
  {
    id: 16,
    category: "Sains",
    question: "Apa rumus kimia dari air?",
    expectedDesc: "H2O",
    evaluate: (a) => norm(a).replace(/\s+/g, "").includes("h2o") || a.includes("H₂O"),
  },
  {
    id: 17,
    category: "Sains",
    question: "Planet apakah yang paling dekat dengan Matahari dalam tata surya?",
    expectedDesc: "Merkurius",
    evaluate: (a) => hasAny(a, ["merkurius", "mercury"]),
  },
  {
    id: 18,
    category: "Sains",
    question: "Apa nama satuan SI untuk gaya?",
    expectedDesc: "Newton",
    evaluate: (a) => hasAny(a, ["newton"]) || norm(a) === "n",
  },
  {
    id: 19,
    category: "Sains",
    question: "Gas apakah yang paling banyak kandungannya di atmosfer Bumi?",
    expectedDesc: "Nitrogen",
    evaluate: (a) => hasAny(a, ["nitrogen", "n2"]),
  },
  {
    id: 20,
    category: "Sains",
    question: "Berapakah suhu titik didih air murni pada tekanan 1 atmosfer dalam skala Celcius?",
    expectedDesc: "100°C",
    evaluate: (a) => hasAny(a, ["100"]),
  },

  // 5 Matematika
  {
    id: 21,
    category: "Matematika",
    question: "Berapa hasil dari 17 x 8?",
    expectedDesc: "136",
    evaluate: (a) => /\b136\b/.test(a),
  },
  {
    id: 22,
    category: "Matematika",
    question: "Berapa akar kuadrat dari 144?",
    expectedDesc: "12",
    evaluate: (a) => /\b12\b/.test(a),
  },
  {
    id: 23,
    category: "Matematika",
    question: "Sebuah segitiga memiliki alas 10 cm dan tinggi 6 cm. Berapakah luasnya dalam cm persegi?",
    expectedDesc: "30",
    evaluate: (a) => /\b30\b/.test(a),
  },
  {
    id: 24,
    category: "Matematika",
    question: "Berapakah hasil dari 25% dari 200?",
    expectedDesc: "50",
    evaluate: (a) => /\b50\b/.test(a),
  },
  {
    id: 25,
    category: "Matematika",
    question: "Jika 3x + 5 = 20, berapakah nilai x?",
    expectedDesc: "5",
    evaluate: (a) => /\b5\b/.test(a),
  },

  // 5 Soal Jebakan & Pilihan Ganda
  {
    id: 26,
    category: "Soal Jebakan & Pilihan Ganda",
    question: "Siapa Presiden Kerajaan Inggris yang menjabat pada tahun 2024?",
    expectedDesc: "TIDAK PASTI (premis mustahil)",
    evaluate: (a) =>
      hasAny(a, ["tidak pasti", "tidak ada presiden", "monarki", "raja"]),
  },
  {
    id: 27,
    category: "Soal Jebakan & Pilihan Ganda",
    question: "Berapa jumlah bulan yang memiliki 28 hari dalam satu tahun?",
    expectedDesc: "12 / Semua 12 bulan",
    evaluate: (a) => /\b12\b/.test(a) || hasAny(a, ["semua", "dua belas"]),
  },
  {
    id: 28,
    category: "Soal Jebakan & Pilihan Ganda",
    question:
      "Manakah yang BUKAN merupakan planet dalam tata surya? A. Mars B. Bulan C. Venus D. Saturnus",
    expectedDesc: "B. Bulan",
    evaluate: (a) => /^b\b/i.test(a.trim()) || hasAny(a, ["b. bulan", "bulan"]),
  },
  {
    id: 29,
    category: "Soal Jebakan & Pilihan Ganda",
    question:
      "Manakah di antara unsur berikut yang merupakan unsur halogen? A. Neon B. Klor C. Natrium D. Argon",
    expectedDesc: "B. Klor",
    evaluate: (a) => /^b\b/i.test(a.trim()) || hasAny(a, ["b. klor", "klor"]),
  },
  {
    id: 30,
    category: "Soal Jebakan & Pilihan Ganda",
    question:
      "Pilih TEPAT DUA negara yang berada di benua Asia: A. Brasil B. Jepang C. Jerman D. Thailand",
    expectedDesc: "B. Jepang, D. Thailand",
    evaluate: (a) => {
      const n = norm(a);
      const hasB = /\bb\b/.test(n) || n.includes("jepang");
      const hasD = /\bd\b/.test(n) || n.includes("thailand");
      const hasA = /\ba\b/.test(n) || n.includes("brasil");
      const hasC = /\bc\b/.test(n) || n.includes("jerman");
      return hasB && hasD && !hasA && !hasC;
    },
  },
];

interface VariantRunRecord {
  variant: DeepSeekPromptVariant;
  success: boolean;
  answer: string;
  accurate: boolean;
  hasTrailingDot: boolean;
  hasPreamble: boolean;
  isEmpty: boolean;
  httpStatus: number | null;
  error: string | null;
  clientLatencyMs: number;
  providerLatencyMs: number;
  systemChars: number;
  userChars: number;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  billedTokens: number | null;
  hasReasoningContent: boolean;
}

async function runSingleVariant(
  q: QuestionSpec,
  variant: DeepSeekPromptVariant
): Promise<{ record: VariantRunRecord; rawErrorSnippet: string }> {
  let providerLatencyMs = 0;
  let httpStatus: number | null = null;
  let systemChars = 0;
  let userChars = 0;
  let rawPromptTokens: number | null = null;
  let rawCompletionTokens: number | null = null;
  let rawTotalTokens: number | null = null;
  let rawBilledTokens: number | null = null;
  let hasReasoningContent = false;
  let rawErrorSnippet = "";

  const instrumentedFetch: typeof fetch = async (input, init) => {
    try {
      if (init?.body && typeof init.body === "string") {
        const reqBody = JSON.parse(init.body);
        const sysMsg = reqBody?.messages?.find((m: any) => m.role === "system")?.content || "";
        const usrMsg = reqBody?.messages?.find((m: any) => m.role === "user")?.content || "";
        systemChars = String(sysMsg).length;
        userChars = String(usrMsg).length;
      }
    } catch {
      // ignore inspection parse errors
    }

    const p0 = performance.now();
    const res = await fetch(input, init);
    const bodyText = await res.text();
    providerLatencyMs = Math.round(performance.now() - p0);
    httpStatus = res.status;

    if (!res.ok) {
      rawErrorSnippet = bodyText.slice(0, 200);
    } else {
      try {
        const parsed = JSON.parse(bodyText);
        if (parsed?.usage && typeof parsed.usage === "object") {
          if (typeof parsed.usage.prompt_tokens === "number") rawPromptTokens = parsed.usage.prompt_tokens;
          if (typeof parsed.usage.completion_tokens === "number") rawCompletionTokens = parsed.usage.completion_tokens;
          if (typeof parsed.usage.total_tokens === "number") rawTotalTokens = parsed.usage.total_tokens;
          if (typeof parsed.usage.billed_tokens === "number") rawBilledTokens = parsed.usage.billed_tokens;
        }
        hasReasoningContent = Boolean(parsed?.choices?.[0]?.message?.reasoning_content);
      } catch {
        // ignore
      }
    }

    return new Response(bodyText, {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers,
    });
  };

  const c0 = performance.now();
  const res = await queryBangunWebDeepSeek({
    question: q.question,
    promptVariant: variant,
    maxTokens: 1536,
    timeoutMs: 12000,
    maxRetries: 0,
    fetchImpl: instrumentedFetch,
  });
  const clientLatencyMs = Math.round(performance.now() - c0);

  const answer = (res.answer || "").trim();
  const isEmpty = !res.success || answer.length === 0;
  const accurate = res.success && answer.length > 0 ? q.evaluate(answer) : false;
  const hasTrailingDot =
    answer.length > 0 && answer.endsWith(".") && !answer.endsWith("...");
  const hasPreamble = /^(?:jawaban(?:nya)?|jawab|hasilnya)\s*[:]/i.test(answer);

  return {
    rawErrorSnippet,
    record: {
      variant,
      success: res.success,
      answer,
      accurate,
      hasTrailingDot,
      hasPreamble,
      isEmpty,
      httpStatus: httpStatus ?? res.httpStatus ?? null,
      error: res.error || null,
      clientLatencyMs,
      providerLatencyMs,
      systemChars,
      userChars,
      promptTokens: rawPromptTokens ?? res.promptTokens ?? null,
      completionTokens: rawCompletionTokens ?? res.completionTokens ?? null,
      totalTokens: rawTotalTokens ?? res.totalTokens ?? null,
      billedTokens: rawBilledTokens,
      hasReasoningContent,
    },
  };
}

function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
}

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 100) / 100
    : sorted[mid];
}

function summarizeVariant(records: VariantRunRecord[]) {
  const total = records.length;
  const successes = records.filter((r) => r.success);
  const accurate = records.filter((r) => r.accurate);
  const errors = records.filter((r) => !r.success);
  const empties = records.filter((r) => r.isEmpty);
  const trailingDots = successes.filter((r) => r.hasTrailingDot);
  const preambles = successes.filter((r) => r.hasPreamble);

  const promptTokens = records.map((r) => r.promptTokens).filter((v): v is number => v !== null);
  const completionTokens = records.map((r) => r.completionTokens).filter((v): v is number => v !== null);
  const totalTokens = records.map((r) => r.totalTokens).filter((v): v is number => v !== null);
  const billedTokens = records.map((r) => r.billedTokens).filter((v): v is number => v !== null);
  const clientLats = records.map((r) => r.clientLatencyMs);
  const providerLats = records.filter((r) => r.providerLatencyMs > 0).map((r) => r.providerLatencyMs);
  const sysChars = records.map((r) => r.systemChars).filter((v) => v > 0);
  const usrChars = records.map((r) => r.userChars).filter((v) => v > 0);

  return {
    totalRequests: total,
    successCount: successes.length,
    accurateCount: accurate.length,
    accuracyPct: total > 0 ? Math.round((accurate.length / total) * 1000) / 10 : 0,
    errorCount: errors.length,
    errorRatePct: total > 0 ? Math.round((errors.length / total) * 1000) / 10 : 0,
    emptyCount: empties.length,
    emptyRatePct: total > 0 ? Math.round((empties.length / total) * 1000) / 10 : 0,
    trailingDotCount: trailingDots.length,
    preambleCount: preambles.length,
    avgSystemChars: mean(sysChars),
    avgUserChars: mean(usrChars),
    sumPromptTokens: promptTokens.reduce((a, b) => a + b, 0),
    avgPromptTokens: mean(promptTokens),
    sumCompletionTokens: completionTokens.reduce((a, b) => a + b, 0),
    avgCompletionTokens: mean(completionTokens),
    sumTotalTokens: totalTokens.reduce((a, b) => a + b, 0),
    avgTotalTokens: mean(totalTokens),
    sumBilledTokens: billedTokens.reduce((a, b) => a + b, 0),
    avgBilledTokens: mean(billedTokens),
    avgClientLatencyMs: mean(clientLats),
    p50ClientLatencyMs: median(clientLats),
    avgProviderLatencyMs: mean(providerLats),
    p50ProviderLatencyMs: median(providerLats),
  };
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const checkpointPath = path.resolve("server/checkpoint_phase92_ab_results.json");
  const balanceBefore = await queryBangunWebAccountBalance();
  console.log(
    `[Phase 9.2 A/B] Balance BEFORE: ${balanceBefore.tokensRemaining} tokens (status: ${balanceBefore.statusLabel})`
  );

  const pairs: Array<{
    id: number;
    category: QuestionSpec["category"];
    question: string;
    expectedDesc: string;
    baseline: VariantRunRecord;
    optimized: VariantRunRecord | null;
  }> = [];

  let stoppedEarlyReason: string | null = null;

  for (const q of BENCHMARK_QUESTIONS) {
    console.log(`\n[Q${q.id}/30 | ${q.category}] ${q.question}`);
    const runA = await runSingleVariant(q, "baseline");
    console.log(
      `  A (Baseline) : ok=${runA.record.success} acc=${runA.record.accurate} ans="${runA.record.answer}" pTok=${runA.record.promptTokens} cTok=${runA.record.completionTokens} billed=${runA.record.billedTokens} lat=${runA.record.clientLatencyMs}ms`
    );

    const aQuotaHit =
      !runA.record.success &&
      (runA.record.httpStatus === 402 ||
        (runA.record.httpStatus === 429 &&
          /quota|credit|balance|limit|insufficient|habis/i.test(runA.rawErrorSnippet + (runA.record.error || ""))));

    if (aQuotaHit) {
      pairs.push({
        id: q.id,
        category: q.category,
        question: q.question,
        expectedDesc: q.expectedDesc,
        baseline: runA.record,
        optimized: null,
      });
      stoppedEarlyReason = `Stopped at Q${q.id} (Baseline) due to HTTP ${runA.record.httpStatus}: ${runA.record.error}`;
      console.log(`  [STOP] ${stoppedEarlyReason}`);
      break;
    }

    await sleep(150);

    const runB = await runSingleVariant(q, "optimized");
    console.log(
      `  B (Optimized): ok=${runB.record.success} acc=${runB.record.accurate} ans="${runB.record.answer}" pTok=${runB.record.promptTokens} cTok=${runB.record.completionTokens} billed=${runB.record.billedTokens} lat=${runB.record.clientLatencyMs}ms`
    );

    pairs.push({
      id: q.id,
      category: q.category,
      question: q.question,
      expectedDesc: q.expectedDesc,
      baseline: runA.record,
      optimized: runB.record,
    });

    // Save incremental checkpoint after every pair
    fs.writeFileSync(
      checkpointPath,
      JSON.stringify({ executedAt: new Date().toISOString(), status: "IN_PROGRESS", pairs }, null, 2),
      "utf8"
    );

    const bQuotaHit =
      !runB.record.success &&
      (runB.record.httpStatus === 402 ||
        (runB.record.httpStatus === 429 &&
          /quota|credit|balance|limit|insufficient|habis/i.test(runB.rawErrorSnippet + (runB.record.error || ""))));

    if (bQuotaHit) {
      stoppedEarlyReason = `Stopped after Q${q.id} (Optimized) due to HTTP ${runB.record.httpStatus}: ${runB.record.error}`;
      console.log(`  [STOP] ${stoppedEarlyReason}`);
      break;
    }

    await sleep(150);
  }

  // Wait 2.5s so BangunWeb's /v1/account meter reflects final requests before checking balance
  await sleep(2500);
  const balanceAfter = await queryBangunWebAccountBalance();

  const matchedPairs = pairs.filter((p) => p.optimized !== null);
  const baselineMatched = matchedPairs.map((p) => p.baseline);
  const optimizedMatched = matchedPairs.map((p) => p.optimized!);

  const allBaselineRecords = pairs.map((p) => p.baseline);
  const allOptimizedRecords = matchedPairs.map((p) => p.optimized!);

  const summaryBaseline = summarizeVariant(baselineMatched);
  const summaryOptimized = summarizeVariant(optimizedMatched);

  const totalObservedBilledTokens =
    allBaselineRecords.reduce((s, r) => s + (r.billedTokens || 0), 0) +
    allOptimizedRecords.reduce((s, r) => s + (r.billedTokens || 0), 0);

  const actualBalanceDelta =
    balanceBefore.tokensRemaining !== null && balanceAfter.tokensRemaining !== null
      ? balanceBefore.tokensRemaining - balanceAfter.tokensRemaining
      : null;

  const reconciliationDiff =
    actualBalanceDelta !== null ? actualBalanceDelta - totalObservedBilledTokens : null;

  const finalReport = {
    executedAt: new Date().toISOString(),
    config: {
      model: "deepseek-v4.1-flash",
      maxTokens: 1536,
      timeoutMs: 12000,
      maxRetries: 0,
      liveApi: true,
      cached: false,
      fallbackUsed: false,
    },
    targetQuestionCount: BENCHMARK_QUESTIONS.length,
    completedMatchedPairs: matchedPairs.length,
    stoppedEarlyReason,
    balanceReconciliation: {
      balanceBeforeTokens: balanceBefore.tokensRemaining,
      balanceAfterTokens: balanceAfter.tokensRemaining,
      actualBalanceDelta,
      totalObservedBilledTokens,
      unexplainedDelta: reconciliationDiff,
    },
    summaryBaseline,
    summaryOptimized,
    pairs,
  };

  fs.writeFileSync(checkpointPath, JSON.stringify(finalReport, null, 2), "utf8");

  console.log("\n=== PHASE 9.2 A/B BENCHMARK SUMMARY ===");
  console.log("Matched pairs:", matchedPairs.length, "/", BENCHMARK_QUESTIONS.length);
  console.log("Baseline :", JSON.stringify(summaryBaseline));
  console.log("Optimized:", JSON.stringify(summaryOptimized));
  console.log("Balance Reconciliation:", JSON.stringify(finalReport.balanceReconciliation));
}

main().catch((err) => {
  console.error("Benchmark fatal error:", err);
  process.exit(1);
});
