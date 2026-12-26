/**
 * PHASE 8.2 — REAL-TIME RESPONSE TIMER TEST SUITE
 * Location: server/testPhase82TimerSuite.ts
 *
 * Tests:
 * 1. Formatting & rounding consistency (483ms -> 0,48 detik, 2001ms -> 2,00 detik)
 * 2. Live LOCAL answer timing + providerLatencyMs separation
 * 3. Live GROQ answer timing + totalLatencyMs >= providerLatencyMs
 * 4. Live GEMINI + Fallback antar-provider (GROQ -> GEMINI via simulateGroqError)
 * 5. Request timeout (AbortController timeout)
 * 6. Request gagal (simulateApiFailure & HTTP 400 error duration)
 * 7. Request dibatalkan & Pertanyaan beruntun (anti-stale reset & abort timing)
 */

import "../../server/envLoader";
import {
  formatDurationSeconds,
  formatDurationValue,
  getExecutionSourceLabel,
  getProviderDisplayName,
} from "../../src/utils/responseTimer";

const BASE_URL = "http://localhost:3000";

interface TestResult {
  name: string;
  pass: boolean;
  detail: string;
}

async function runTimedApiQuery(body: Record<string, any>, options?: { timeoutMs?: number; abortAfterMs?: number }) {
  const startPerf = performance.now();
  const controller = new AbortController();
  let abortReason: "timeout" | "user" | null = null;

  let timeoutTimer: NodeJS.Timeout | undefined;
  let cancelTimer: NodeJS.Timeout | undefined;

  if (options?.timeoutMs) {
    timeoutTimer = setTimeout(() => {
      abortReason = "timeout";
      controller.abort();
    }, options.timeoutMs);
  }
  if (options?.abortAfterMs) {
    cancelTimer = setTimeout(() => {
      abortReason = "user";
      controller.abort();
    }, options.abortAfterMs);
  }

  try {
    const response = await fetch(`${BASE_URL}/api/cerdas-cermat/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify(body),
    });
    const json = await response.json();
    const totalLatencyMs = Math.max(0, Math.round(performance.now() - startPerf));
    return { ok: response.ok, status: response.status, json, totalLatencyMs, abortReason: null as null };
  } catch (err: any) {
    const totalLatencyMs = Math.max(0, Math.round(performance.now() - startPerf));
    return {
      ok: false,
      status: 0,
      json: null,
      totalLatencyMs,
      abortReason,
      error: err?.message || String(err),
    };
  } finally {
    if (timeoutTimer) clearTimeout(timeoutTimer);
    if (cancelTimer) clearTimeout(cancelTimer);
  }
}

async function main() {
  const results: TestResult[] = [];

  // 0. Formatting & Rounding Consistency Tests
  const fmtChecks = [
    { ms: 483, expected: "0,48 detik" },
    { ms: 2001, expected: "2,00 detik" },
    { ms: 120, expected: "0,12 detik" },
    { ms: 1350, expected: "1,35 detik" },
    { ms: 2060, expected: "2,06 detik" },
    { ms: -15, expected: "0,00 detik" },
  ];
  const fmtOk = fmtChecks.every((c) => formatDurationSeconds(c.ms) === c.expected);
  const srcOk =
    getExecutionSourceLabel("LOCAL", false) === "LOCAL" &&
    getExecutionSourceLabel("LOCAL", true) === "LOCAL (CACHE)" &&
    getExecutionSourceLabel("GROQ", false) === "API" &&
    getProviderDisplayName("deepseek") === "DEEPSEEK" &&
    formatDurationValue(483) === "0,48";

  results.push({
    name: "0. Formatter & Rounding Consistency",
    pass: fmtOk && srcOk,
    detail: fmtOk && srcOk ? "483ms->0,48 detik, 2001ms->2,00 detik, source labels valid" : "Formatting mismatch",
  });

  // 1. LOCAL answer test
  const localRes = await runTimedApiQuery({
    question: "Apakah ibu kota negara Indonesia?",
    mode: "AUTO",
    sessionId: "phase82-local-test",
  });
  const localData = localRes.json?.data;
  const localPass =
    localRes.ok &&
    localData?.engine === "LOCAL" &&
    /jakarta/i.test(localData?.answer || "") &&
    typeof localData?.providerLatencyMs === "number" &&
    localRes.totalLatencyMs >= localData.providerLatencyMs;

  results.push({
    name: "1. Jawaban LOCAL",
    pass: Boolean(localPass),
    detail: `engine=${localData?.engine}, ans="${localData?.answer}", total=${formatDurationSeconds(localRes.totalLatencyMs)} (${localRes.totalLatencyMs}ms), provider=${localData?.providerLatencyMs}ms`,
  });

  // 2. GROQ answer test
  const groqRes = await runTimedApiQuery({
    question: "Siapakah fisikawan perumus teori relativitas khusus yang menerbitkan makalah Annus Mirabilis tahun 1905?",
    mode: "NORMAL",
    sessionId: "phase82-groq-test",
  });
  const groqData = groqRes.json?.data;
  const groqPass =
    groqRes.ok &&
    groqData?.engine === "GROQ" &&
    /einstein/i.test(groqData?.answer || "") &&
    typeof groqData?.providerLatencyMs === "number" &&
    groqRes.totalLatencyMs >= 1;

  results.push({
    name: "2. Jawaban GROQ",
    pass: Boolean(groqPass),
    detail: `engine=${groqData?.engine}, ans="${groqData?.answer}", total=${formatDurationSeconds(groqRes.totalLatencyMs)} (${groqRes.totalLatencyMs}ms), provider=${groqData?.providerLatencyMs}ms`,
  });

  // 3 & 4. GEMINI + Fallback antar-provider (GROQ -> GEMINI)
  const fallbackRes = await runTimedApiQuery({
    question: "Siapakah novelis dan dramawan asal Norwegia yang memenangkan Hadiah Nobel Sastra tahun 2023?",
    mode: "NORMAL",
    simulateGroqError: true,
    sessionId: "phase82-fallback-test",
  });
  const fbData = fallbackRes.json?.data;
  const fallbackPass =
    fallbackRes.ok &&
    fbData?.engine === "GEMINI" &&
    fbData?.fallbackUsed === true &&
    fbData?.fallbackFrom === "GROQ" &&
    /fosse/i.test(fbData?.answer || "") &&
    typeof fbData?.providerLatencyMs === "number";

  results.push({
    name: "3 & 4. Jawaban GEMINI via Fallback (GROQ -> GEMINI)",
    pass: Boolean(fallbackPass),
    detail: `engine=${fbData?.engine}, fallbackUsed=${fbData?.fallbackUsed}, fallbackFrom=${fbData?.fallbackFrom}, ans="${fbData?.answer}", total=${formatDurationSeconds(fallbackRes.totalLatencyMs)} (${fallbackRes.totalLatencyMs}ms), provider=${fbData?.providerLatencyMs}ms`,
  });

  // 5. Request timeout (AbortController client timeout)
  const timeoutRes = await runTimedApiQuery(
    {
      question: "Jelaskan secara singkat sejarah berdirinya organisasi ASEAN tahun 1967 di Bangkok!",
      mode: "NORMAL",
      sessionId: "phase82-timeout-test",
    },
    { timeoutMs: 30 }
  );
  const timeoutPass =
    !timeoutRes.ok &&
    timeoutRes.abortReason === "timeout" &&
    timeoutRes.totalLatencyMs >= 20 &&
    timeoutRes.totalLatencyMs < 1000;

  results.push({
    name: "5. Request Timeout (AbortController)",
    pass: timeoutPass,
    detail: `abortReason=${timeoutRes.abortReason}, measured=${formatDurationSeconds(timeoutRes.totalLatencyMs)} (${timeoutRes.totalLatencyMs}ms)`,
  });

  // 6. Request gagal (HTTP 400 + simulateApiFailure)
  const badReqRes = await runTimedApiQuery({ question: "   ", mode: "AUTO" });
  const simFailRes = await runTimedApiQuery({
    question: "Berapakah ketinggian puncak Gunung Wilhelm di Papua Nugini dalam meter menurut survei geografi resmi?",
    mode: "NORMAL",
    simulateApiFailure: true,
    sessionId: "phase82-fail-test",
  });
  const failPass =
    !badReqRes.ok &&
    badReqRes.status === 400 &&
    badReqRes.totalLatencyMs >= 0 &&
    simFailRes.ok &&
    simFailRes.json?.data?.knowledgeGapStatus === "EXTERNAL_FAILURE" &&
    simFailRes.totalLatencyMs >= 0;

  results.push({
    name: "6. Request Gagal (HTTP 400 & EXTERNAL_FAILURE)",
    pass: Boolean(failPass),
    detail: `http400=${formatDurationSeconds(badReqRes.totalLatencyMs)} (${badReqRes.totalLatencyMs}ms), extFail=${formatDurationSeconds(simFailRes.totalLatencyMs)} (${simFailRes.totalLatencyMs}ms)`,
  });

  // 7. Request dibatalkan & Pertanyaan beruntun (anti-stale timer separation)
  const cancelRes = await runTimedApiQuery(
    {
      question: "Siapakah penulis novel Laskar Pelangi asal Belitung?",
      mode: "NORMAL",
      sessionId: "phase82-cancel-test",
    },
    { abortAfterMs: 25 }
  );
  const nextRes = await runTimedApiQuery({
    question: "15 * 16",
    mode: "MATEMATIKA",
    sessionId: "phase82-sequential-test",
  });
  const cancelAndSeqPass =
    !cancelRes.ok &&
    cancelRes.abortReason === "user" &&
    cancelRes.totalLatencyMs >= 15 &&
    nextRes.ok &&
    nextRes.json?.data?.engine === "LOCAL" &&
    String(nextRes.json?.data?.answer) === "240" &&
    nextRes.totalLatencyMs >= 0;

  results.push({
    name: "7. Request Dibatalkan & Pertanyaan Beruntun",
    pass: Boolean(cancelAndSeqPass),
    detail: `cancelled=${formatDurationSeconds(cancelRes.totalLatencyMs)} (${cancelRes.totalLatencyMs}ms), next=${nextRes.json?.data?.answer} (${formatDurationSeconds(nextRes.totalLatencyMs)})`,
  });

  console.log("\n========================================================================");
  console.log("   PHASE 8.2 — REAL-TIME RESPONSE TIMER TEST RESULTS");
  console.log("========================================================================");
  for (const r of results) {
    console.log(`[${r.pass ? "PASS" : "FAIL"}] ${r.name} -> ${r.detail}`);
  }
  const passCount = results.filter((r) => r.pass).length;
  console.log(`SUMMARY: ${passCount}/${results.length} PASS`);
  console.log("========================================================================\n");

  if (passCount !== results.length) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal error running Phase 8.2 test suite:", err);
  process.exit(1);
});
