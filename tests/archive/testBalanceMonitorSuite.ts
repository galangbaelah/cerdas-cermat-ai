/**
 * TOKEN BALANCE MONITOR VERIFICATION SUITE
 * Location: server/testBalanceMonitorSuite.ts
 *
 * Verifies:
 * 1. Official BangunWeb /v1/account balance data via GET /api/bangunweb/balance
 * 2. Privacy & zero secret leakage (never exposes API key, email, or key_name)
 * 3. Refresh balance behavior (no-store, fresh fetchedAt, unaffected by DeepSeek Only usage)
 * 4. Invalid API key (live HTTP 401), HTTP 403, HTTP 429, Timeout
 * 5. Unavailable balance endpoint (404 / 501 / invalid JSON / missing fields) -> "Tidak tersedia melalui API" with zero fake numbers
 * 6. Non-interference with DeepSeek Only and production LOCAL -> GROQ -> GEMINI
 */

import "../../server/envLoader";
import fs from "fs";
import path from "path";
import { queryBangunWebAccountBalance } from "../../server/bangunWebEngine";

const BASE_URL = "http://localhost:3000";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

async function main() {
  console.log("=================================================================");
  console.log("BANGUNWEB TOKEN BALANCE MONITOR VERIFICATION SUITE");
  console.log("=================================================================");

  const apiKey = (process.env.BANGUNWEB_API_KEY || "").trim();
  assert(apiKey.length > 0, "BANGUNWEB_API_KEY must be configured on backend");

  // 1. Live GET /api/bangunweb/balance check #1
  const res1 = await fetch(`${BASE_URL}/api/bangunweb/balance`, { cache: "no-store" });
  const raw1 = await res1.text();
  assert(!raw1.includes(apiKey), "API key leaked in /api/bangunweb/balance response!");
  assert(!raw1.includes('"email"'), "Private email field MUST NOT be exposed to frontend!");
  assert(!raw1.includes('"key_name"'), "Private key_name field MUST NOT be exposed to frontend!");

  const json1 = JSON.parse(raw1);
  assert(res1.status === 200 && json1.success === true, `Expected HTTP 200, got ${res1.status}`);
  assert(json1.data.available === true, "Official /v1/account endpoint should be available");
  assert(json1.data.connectionStatus === "CONNECTED", "connectionStatus should be CONNECTED");
  assert(typeof json1.data.tokensRemaining === "number", "tokensRemaining must be a real number");
  assert(typeof json1.data.keyTokensUsed === "number", "keyTokensUsed must be a real number");
  assert(json1.data.endpoint === "/v1/account", "Must document official endpoint /v1/account");
  assert(typeof json1.data.fetchedAt === "string" && json1.data.fetchedAt.length > 0, "fetchedAt required");
  console.log(
    `[LIVE BALANCE #1] status=${json1.data.statusLabel}, tokensRemaining=${json1.data.tokensRemaining}, keyLimit=${json1.data.keyLimit}, keyTokensUsed=${json1.data.keyTokensUsed}, 7d=${json1.data.last7DaysBilledTokens} (${json1.data.last7DaysRequests} req)`
  );

  // 2. Refresh Balance check #2 (ensure fresh timestamp & no-store cache header)
  await new Promise((r) => setTimeout(r, 1100));
  const res2 = await fetch(`${BASE_URL}/api/bangunweb/balance`, { cache: "no-store" });
  const json2 = await res2.json();
  assert(res2.status === 200 && json2.success === true, "Refresh balance failed");
  assert(
    res2.headers.get("cache-control")?.includes("no-store") ?? false,
    "Response must enforce Cache-Control: no-store"
  );
  assert(json2.data.fetchedAt !== json1.data.fetchedAt, "Refresh balance must update fetchedAt timestamp");
  console.log(`[REFRESH BALANCE] OK -> prev=${json1.data.fetchedAt}, next=${json2.data.fetchedAt}`);

  // 3. Invalid API Key (LIVE HTTP 401 against BangunWeb /v1/account)
  const fakeBadKey = "bwr_live_invalid_test_secret_987654";
  const auth401 = await queryBangunWebAccountBalance({
    overrideApiKey: fakeBadKey,
    timeoutMs: 6000,
  });
  assert(auth401.success === false && auth401.available === false, "401 must fail cleanly");
  assert(auth401.httpStatus === 401, `Expected HTTP 401, got ${auth401.httpStatus}`);
  assert(auth401.connectionStatus === "AUTH_ERROR", "connectionStatus must be AUTH_ERROR");
  assert(auth401.tokensRemaining === null && auth401.keyTokensUsed === null && auth401.keyLimit === null, "Zero fake numbers on 401");
  assert(!String(auth401.error || "").includes(fakeBadKey), "Secret must never appear in 401 error message");
  console.log(`[INVALID KEY 401] PASS -> statusLabel="${auth401.statusLabel}", tokensRemaining=${auth401.tokensRemaining}`);

  // 4. HTTP 403, HTTP 429, and Timeout handling (no fake numbers)
  const mock403 = await queryBangunWebAccountBalance({
    fetchImpl: (async () =>
      new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 })) as typeof fetch,
  });
  assert(mock403.connectionStatus === "FORBIDDEN" && mock403.httpStatus === 403 && mock403.tokensRemaining === null, "403 check failed");

  const mock429 = await queryBangunWebAccountBalance({
    fetchImpl: (async () =>
      new Response(JSON.stringify({ error: "Too Many Requests" }), { status: 429 })) as typeof fetch,
  });
  assert(mock429.connectionStatus === "RATE_LIMIT" && mock429.httpStatus === 429 && mock429.tokensRemaining === null, "429 check failed");

  const mockTimeout = await queryBangunWebAccountBalance({
    timeoutMs: 500,
    fetchImpl: ((_url: any, init: any) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const e = new Error("Aborted");
          e.name = "AbortError";
          reject(e);
        });
      })) as typeof fetch,
  });
  assert(mockTimeout.connectionStatus === "TIMEOUT" && mockTimeout.isTimeout === true && mockTimeout.tokensRemaining === null, "Timeout check failed");
  console.log("[ERROR & TIMEOUT 403/429/Timeout] PASS -> all numeric fields strictly null");

  // 5. Endpoint Unavailable (404 / 501 / HTML / missing fields) -> "Tidak tersedia melalui API" & zero fake numbers
  const mock404 = await queryBangunWebAccountBalance({
    fetchImpl: (async () => new Response("Not Found", { status: 404 })) as typeof fetch,
  });
  assert(
    mock404.available === false &&
      mock404.connectionStatus === "UNAVAILABLE" &&
      mock404.statusLabel === "Tidak tersedia melalui API" &&
      mock404.tokensRemaining === null &&
      mock404.keyLimit === null &&
      mock404.keyTokensUsed === null,
    "404 unavailable fallback must report 'Tidak tersedia melalui API' with zero fake numbers"
  );

  const mockBadPayload = await queryBangunWebAccountBalance({
    fetchImpl: (async () =>
      new Response(JSON.stringify({ total_tokens: 99999 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch,
  });
  assert(
    mockBadPayload.available === false &&
      mockBadPayload.statusLabel === "Tidak tersedia melalui API" &&
      mockBadPayload.tokensRemaining === null,
    "Must NEVER infer account balance from total_tokens"
  );
  console.log("[UNAVAILABLE 404 & NO-FAKE-BALANCE] PASS -> 'Tidak tersedia melalui API', never reads total_tokens");

  // 6. Verify non-interference with DeepSeek Only AND production LOCAL -> GROQ -> GEMINI
  const dsRes = await fetch(`${BASE_URL}/api/cerdas-cermat/deepseek-only`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ question: "Berapa hasil dari 12 x 12?" }),
  });
  const dsJson = await dsRes.json();
  assert(dsRes.ok && dsJson.success && dsJson.data.engine === "DEEPSEEK", "DeepSeek Only endpoint affected!");

  const prodRes = await fetch(`${BASE_URL}/api/cerdas-cermat/answer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "Apakah ibu kota negara Indonesia?" }),
  });
  const prodJson = await prodRes.json();
  assert(prodRes.ok && prodJson.success && prodJson.data.engine === "LOCAL", "Production cascade affected!");
  console.log(
    `[NON-INTERFERENCE] PASS -> DeepSeek Only (${dsJson.data.engine}: "${dsJson.data.answer}") & Production (${prodJson.data.engine}: "${prodJson.data.answer}") intact`
  );

  // 7. Re-check live balance right after DeepSeek Only call to observe live consistency
  const res3 = await fetch(`${BASE_URL}/api/bangunweb/balance`, { cache: "no-store" });
  const json3 = await res3.json();
  assert(res3.ok && json3.success && json3.data.available, "Post-query balance refresh failed");
  console.log(
    `[LIVE BALANCE POST-QUERY] tokensRemaining=${json3.data.tokensRemaining} (delta=${json1.data.tokensRemaining - json3.data.tokensRemaining} tokens), keyTokensUsed=${json3.data.keyTokensUsed}`
  );

  const report = {
    executedAt: new Date().toISOString(),
    officialEndpoint: "https://router.bangunweb.com/v1/account",
    backendEndpoint: "/api/bangunweb/balance",
    liveBeforeQuery: json1.data,
    liveRefreshed: json2.data,
    liveAfterQuery: json3.data,
    observedTokenDeduction: json1.data.tokensRemaining - json3.data.tokensRemaining,
    errorAndIsolationChecks: {
      apiKeyAndPiiRedacted: true,
      liveHttp401Status: auth401.httpStatus,
      mockHttp403Status: mock403.httpStatus,
      mockHttp429Status: mock429.httpStatus,
      timeoutHandled: mockTimeout.connectionStatus === "TIMEOUT",
      unavailableFallbackLabel: mock404.statusLabel,
      noInferenceFromTotalTokens: mockBadPayload.available === false,
      deepSeekOnlyEngine: dsJson.data.engine,
      productionEngine: prodJson.data.engine,
    },
  };

  const outPath = path.join(process.cwd(), "server", "checkpoint_balance_monitor_results.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf-8");
  console.log(`Saved balance verification results to ${outPath}`);
  console.log("ALL TOKEN BALANCE MONITOR VERIFICATIONS PASSED!");
}

main().catch((err) => {
  console.error("BALANCE MONITOR SUITE FAILED:", err);
  process.exit(1);
});
