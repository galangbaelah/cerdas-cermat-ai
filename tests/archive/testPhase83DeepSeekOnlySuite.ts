/**
 * PHASE 8.3 — DEEPSEEK ONLY LIVE TEST MODE VERIFICATION SUITE
 * Location: server/testPhase83DeepSeekOnlySuite.ts
 *
 * Tests the live isolated POST /api/cerdas-cermat/deepseek-only endpoint,
 * timer formatting/isolation, 8 question categories, safe handling of empty/401/429/timeout
 * errors, zero fallback to LOCAL/GROQ/GEMINI, and preservation of production cascade.
 */

import "../../server/envLoader";
import fs from "fs";
import path from "path";
import { queryBangunWebDeepSeek } from "../../server/bangunWebEngine";
import {
  formatDurationSeconds,
  getExecutionSourceLabel,
  getProviderDisplayName,
} from "../../src/utils/responseTimer";

const BASE_URL = "http://localhost:3000";

interface CategoryTestCase {
  id: number;
  category: string;
  question: string;
  expectedMatch: RegExp;
}

const EIGHT_CATEGORY_CASES: CategoryTestCase[] = [
  {
    id: 1,
    category: "Pengetahuan umum",
    question: "Apakah ibu kota negara Indonesia?",
    expectedMatch: /jakarta/i,
  },
  {
    id: 2,
    category: "Sejarah",
    question: "Pada tahun berapakah Sumpah Pemuda diikrarkan?",
    expectedMatch: /1928/i,
  },
  {
    id: 3,
    category: "Matematika",
    question: "Berapakah hasil dari 24 x 15 - 60?",
    expectedMatch: /\b300\b/,
  },
  {
    id: 4,
    category: "Sains",
    question: "Apakah nama planet terbesar di Tata Surya?",
    expectedMatch: /jupiter|yupiter/i,
  },
  {
    id: 5,
    category: "Soal jebakan",
    question: "Berapa banyak bulan dalam kalender Masehi yang memiliki 28 hari?",
    expectedMatch: /\b12\b|semua/i,
  },
  {
    id: 6,
    category: "Pilihan ganda",
    question: "Manakah unsur kimia yang berwujud cair pada suhu ruang? A. Besi B. Raksa C. Emas D. Aluminium",
    expectedMatch: /^B\.\s*Raksa$/i,
  },
  {
    id: 7,
    category: "Pertanyaan ambigu",
    question: "Siapakah nama pelatih tim tersebut musim ini?",
    expectedMatch: /^TIDAK PASTI$/i,
  },
  {
    id: 8,
    category: "Pertanyaan informasi terkini",
    question: "Siapakah Presiden Republik Indonesia yang menjabat setelah pelantikan Oktober 2024?",
    expectedMatch: /prabowo/i,
  },
];

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

async function main() {
  console.log("=================================================================");
  console.log("PHASE 8.3 — DEEPSEEK ONLY LIVE TEST MODE VERIFICATION SUITE");
  console.log("=================================================================");

  const apiKey = process.env.BANGUNWEB_API_KEY || "";
  assert(apiKey.trim().length > 0, "BANGUNWEB_API_KEY harus tersedia di backend");

  // 1. Verify /api/health
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert(healthRes.ok, "/api/health must return 200");
  const healthJson = await healthRes.json();
  const healthText = JSON.stringify(healthJson);
  assert(!healthText.includes(apiKey), "API key must NEVER appear in /api/health");
  assert(healthJson.hasDeepSeekKey === true, "health.hasDeepSeekKey must be true");
  assert(healthJson.deepSeekModel === "deepseek-v4.1-flash", "health.deepSeekModel must be deepseek-v4.1-flash");
  console.log(`[HEALTH] OK -> deepSeekModel=${healthJson.deepSeekModel}, hasDeepSeekKey=${healthJson.hasDeepSeekKey}`);

  // 2. Verify all 8 categories LIVE via /api/cerdas-cermat/deepseek-only
  const liveCategoryResults: Array<{
    id: number;
    category: string;
    question: string;
    answer: string;
    engine: string;
    modelUsed: string;
    providerDisplay: string;
    clientLatencyMs: number;
    providerLatencyMs: number;
    formattedTimer: string;
    fallbackUsed: boolean;
    cached: boolean;
    liveApi: boolean;
    accurate: boolean;
  }> = [];

  for (const tc of EIGHT_CATEGORY_CASES) {
    const t0 = performance.now();
    const res = await fetch(`${BASE_URL}/api/cerdas-cermat/deepseek-only`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ question: tc.question, mode: "AUTO" }),
    });
    const clientLatencyMs = Math.max(0, Math.round(performance.now() - t0));
    const rawBody = await res.text();
    assert(!rawBody.includes(apiKey), `API key leaked in response for #${tc.id}`);

    const json = JSON.parse(rawBody);
    assert(res.status === 200 && json.success === true, `#${tc.id} failed: HTTP ${res.status} - ${json.error}`);
    assert(json.data.engine === "DEEPSEEK", `#${tc.id} expected engine=DEEPSEEK, got ${json.data.engine}`);
    assert(json.data.providerDisplay === "DEEPSEEK V4.1 FLASH", `#${tc.id} providerDisplay mismatch`);
    assert(json.data.fallbackUsed === false, `#${tc.id} fallbackUsed must be false`);
    assert(json.data.cached === false, `#${tc.id} cached must be false`);
    assert(json.data.liveApi === true, `#${tc.id} liveApi must be true`);
    assert(typeof json.data.answer === "string" && json.data.answer.trim().length > 0, `#${tc.id} empty answer`);

    const formattedTimer = formatDurationSeconds(clientLatencyMs);
    const accurate = tc.expectedMatch.test(json.data.answer.trim());

    liveCategoryResults.push({
      id: tc.id,
      category: tc.category,
      question: tc.question,
      answer: json.data.answer,
      engine: json.data.engine,
      modelUsed: json.data.modelUsed,
      providerDisplay: json.data.providerDisplay,
      clientLatencyMs,
      providerLatencyMs: json.data.providerLatencyMs,
      formattedTimer,
      fallbackUsed: json.data.fallbackUsed,
      cached: json.data.cached,
      liveApi: json.data.liveApi,
      accurate,
    });

    console.log(
      `[LIVE #${tc.id} | ${tc.category}] "${json.data.answer}" | ⚡ DEEPSEEK · ${formattedTimer} · LIVE API (provider=${json.data.providerLatencyMs}ms, accurate=${accurate})`
    );
  }

  // 3. Verify timer formatting & labels (Point 2)
  assert(formatDurationSeconds(2060) === "2,06 detik", "formatDurationSeconds(2060) must be '2,06 detik'");
  assert(getExecutionSourceLabel("DEEPSEEK", false, true) === "LIVE API", "source label for DEEPSEEK must be LIVE API");
  assert(getProviderDisplayName("DEEPSEEK") === "DEEPSEEK", "provider display name must be DEEPSEEK");
  console.log("[VERIFY 2] Timer precision & Indonesian formatting (X,XX detik · LIVE API) PASS");

  // 4. Verify sequential requests do NOT mix timers or hit cache (Point 3)
  const seqQ = "Apa rumus kimia molekul air?";
  const s1Start = performance.now();
  const s1Res = await fetch(`${BASE_URL}/api/cerdas-cermat/deepseek-only`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ question: seqQ }),
  });
  const s1Ms = Math.max(0, Math.round(performance.now() - s1Start));
  const s1Json = await s1Res.json();

  const s2Start = performance.now();
  const s2Res = await fetch(`${BASE_URL}/api/cerdas-cermat/deepseek-only`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ question: seqQ }),
  });
  const s2Ms = Math.max(0, Math.round(performance.now() - s2Start));
  const s2Json = await s2Res.json();

  assert(s1Res.ok && s2Res.ok, "Sequential repeat live requests must succeed");
  assert(s1Json.data.cached === false && s2Json.data.cached === false, "Repeat identical question MUST NOT hit cache");
  assert(s1Json.data.engine === "DEEPSEEK" && s2Json.data.engine === "DEEPSEEK", "Both sequential requests must use DEEPSEEK");
  assert(s1Ms > 200 && s2Ms > 200, "Both repeat requests must perform real live API roundtrips (>200ms)");
  console.log(
    `[VERIFY 3] Sequential no-cache independent timers PASS -> Req1=${formatDurationSeconds(s1Ms)} (${s1Ms}ms), Req2=${formatDurationSeconds(s2Ms)} (${s2Ms}ms)`
  );

  // 5. Verify empty response handling (Point 4)
  const emptyMock1 = await queryBangunWebDeepSeek({
    question: "Tes respons kosong",
    maxRetries: 0,
    fetchImpl: (async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: "" } }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch,
  });
  assert(emptyMock1.success === false && emptyMock1.answer === "", "Empty string content must fail safely");

  const reasoningOnlyMock = await queryBangunWebDeepSeek({
    question: "Tes reasoning only",
    maxRetries: 0,
    fetchImpl: (async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "   ", reasoning_content: "internal thinking leak check" } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch,
  });
  assert(
    reasoningOnlyMock.success === false &&
      reasoningOnlyMock.answer === "" &&
      !String(reasoningOnlyMock.error || "").includes("internal thinking"),
    "Whitespace content with reasoning_content must never leak reasoning_content"
  );
  console.log("[VERIFY 4] Empty response & anti-reasoning-leak handling PASS");

  // 6. Verify HTTP 401 and HTTP 429 handling with zero fallback (Point 5)
  const fakeInvalidSecret = "sk-invalid-secret-test-99999";
  const live401 = await queryBangunWebDeepSeek({
    question: "Ibu kota Jepang?",
    overrideApiKey: fakeInvalidSecret,
    maxRetries: 0,
    timeoutMs: 6000,
  });
  assert(live401.success === false, "HTTP 401 must fail");
  assert(live401.httpStatus === 401, `Expected httpStatus 401, got ${live401.httpStatus}`);
  assert(!String(live401.error || "").includes(fakeInvalidSecret), "Invalid API key must be redacted from error");

  const mock429 = await queryBangunWebDeepSeek({
    question: "Tes 429 rate limit",
    maxRetries: 0,
    fetchImpl: (async () =>
      new Response(JSON.stringify({ error: { message: "Rate limit exceeded" } }), {
        status: 429,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch,
  });
  assert(mock429.success === false && mock429.httpStatus === 429, "HTTP 429 must fail cleanly with httpStatus=429");
  console.log(
    `[VERIFY 5] HTTP 401 (live httpStatus=${live401.httpStatus}) & HTTP 429 (httpStatus=${mock429.httpStatus}) safe handling PASS`
  );

  // 7. Verify Timeout handling + ZERO fallback to LOCAL / GROQ / GEMINI (Point 6 & Point 7)
  const tOutStart = performance.now();
  const timeoutRes = await fetch(`${BASE_URL}/api/cerdas-cermat/deepseek-only`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      question: "Jelaskan secara singkat penyebab terjadinya gerhana bulan total.",
      timeoutMs: 500, // minimum clamped backend timeout triggers live abort before DeepSeek finishes (~1500-2500ms)
    }),
  });
  const timeoutMeasuredMs = Math.max(0, Math.round(performance.now() - tOutStart));
  const timeoutJson = await timeoutRes.json();
  assert(timeoutRes.status === 504, `Expected HTTP 504 on live timeout, got ${timeoutRes.status}`);
  assert(timeoutJson.success === false && timeoutJson.isTimeout === true, "Timeout JSON must set isTimeout=true");
  assert(timeoutJson.errorType === "TIMEOUT", `Expected errorType=TIMEOUT, got ${timeoutJson.errorType}`);
  assert(timeoutJson.data?.engine === "DEEPSEEK", "Timeout must still attribute engine=DEEPSEEK");
  assert(timeoutJson.data?.fallbackUsed === false, "Timeout MUST NOT fallback to LOCAL/GROQ/GEMINI");
  console.log(
    `[VERIFY 6] Live timeout handling PASS -> HTTP ${timeoutRes.status}, errorType=${timeoutJson.errorType}, elapsed=${formatDurationSeconds(timeoutMeasuredMs)}, fallbackUsed=${timeoutJson.data?.fallbackUsed}`
  );

  // Verify unsupported image input is rejected cleanly (no fallback to Gemini Vision)
  const imgRes = await fetch(`${BASE_URL}/api/cerdas-cermat/deepseek-only`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question: "Baca teks pada gambar",
      image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    }),
  });
  const imgJson = await imgRes.json();
  assert(imgRes.status === 400 && imgJson.errorType === "UNSUPPORTED_INPUT", "Image in DeepSeek Only mode must reject with 400 without Gemini fallback");

  // Verify production /api/cerdas-cermat/answer remains untouched (LOCAL -> GROQ -> GEMINI)
  const prodRes = await fetch(`${BASE_URL}/api/cerdas-cermat/answer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "Apakah ibu kota negara Indonesia?", mode: "AUTO" }),
  });
  const prodJson = await prodRes.json();
  assert(prodRes.ok && prodJson.success === true, "Production endpoint must remain operational");
  assert(
    prodJson.data.engine === "LOCAL",
    `Production endpoint must still prioritize LOCAL first for Indonesia capital; got ${prodJson.data.engine}`
  );
  console.log(
    `[VERIFY 7] Zero fallback & production isolation PASS -> Production /answer used engine=${prodJson.data.engine} ("${prodJson.data.answer}"), while DeepSeek Only bypassed LOCAL and used engine=DEEPSEEK`
  );

  const report = {
    executedAt: new Date().toISOString(),
    endpoint: "/api/cerdas-cermat/deepseek-only",
    healthCheck: healthJson,
    liveCategories: liveCategoryResults,
    sequentialNoCacheTest: {
      question: seqQ,
      firstLatencyMs: s1Ms,
      firstProviderMs: s1Json.data.providerLatencyMs,
      firstCached: s1Json.data.cached,
      secondLatencyMs: s2Ms,
      secondProviderMs: s2Json.data.providerLatencyMs,
      secondCached: s2Json.data.cached,
    },
    errorAndTimeoutVerification: {
      emptyResponseSafe: !emptyMock1.success && emptyMock1.answer === "",
      reasoningLeakBlocked: !reasoningOnlyMock.success && reasoningOnlyMock.answer === "",
      liveHttp401Status: live401.httpStatus,
      liveHttp401RedactedSecret: !String(live401.error || "").includes(fakeInvalidSecret),
      mockHttp429Status: mock429.httpStatus,
      liveTimeoutHttpStatus: timeoutRes.status,
      liveTimeoutMeasuredMs: timeoutMeasuredMs,
      liveTimeoutFallbackUsed: timeoutJson.data?.fallbackUsed,
      imageRejectedWithoutGeminiFallback: imgRes.status === 400,
      productionCascadeIntactEngine: prodJson.data.engine,
    },
  };

  const outPath = path.join(process.cwd(), "server", "checkpoint_phase83_results.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf-8");
  console.log(`Saved Phase 8.3 verification results to ${outPath}`);
  console.log("ALL PHASE 8.3 VERIFICATIONS PASSED!");
}

main().catch((err) => {
  console.error("PHASE 8.3 SUITE FAILED:", err);
  process.exit(1);
});
