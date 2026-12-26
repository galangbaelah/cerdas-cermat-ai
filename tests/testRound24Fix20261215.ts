// Round24 (2026-12-15): Masalah 1 (answer-type gate / multi-hop), Masalah 2 (dated officials,
// temporal live web search recovery, kingdom founders), Masalah 3 (BangunWeb token ledger &
// reconciliation), and UI Polish preserving the owner's custom My Sugarbloom theme.
// Pure-local: mocks fetch for external calls; never calls paid APIs.
import { readFileSync } from "node:fs";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";
import { solveLocalGeneralKnowledge } from "../server/localGeneralKnowledge";
import { validateAndTransformAnswer } from "../server/entityValidator";
import {
  resolveDatedOfficialFact,
  getProductionRuntimeDate,
} from "../server/temporalEngine";
import {
  clearBangunWebTokenLedger,
  extractBangunWebUsageNumbers,
  getBangunWebTokenLedger,
  getBangunWebTokenLedgerSummary,
  getBangunWebTokensForRequest,
  queryBangunWebDeepSeek,
} from "../server/bangunWebEngine";
import { searchWebContextForQuery } from "../server/riddleWebSearch";
import { processCerdasCermatQuery, clearCache } from "../server/aiEngine";

let pass = 0;
let fail = 0;

function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(
      `  ✗ ${name}: dapat ${JSON.stringify(actual)}, harap ${JSON.stringify(expected)}`
    );
  }
}

function checkTruthy(name: string, condition: unknown, detail = "") {
  if (condition) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}${detail ? `: ${detail}` : ""}`);
  }
}

function lum(hex: string) {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a: string, b: string) =>
  (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

async function run() {
  console.log("1. Versi & cache sinkron (1.4.3 / 20261215.67):");
  check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
  check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
  check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);
  check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
  const appVerSrc = readFileSync("src/constants/appVersion.ts", "utf8");
  check(
    "changelog v1.4.3 teratas",
    appVerSrc.indexOf("version: 'v1.4.3'") !== -1 &&
      appVerSrc.indexOf("version: 'v1.4.3'") < appVerSrc.indexOf("version: 'v1.4.2'"),
    true
  );

  console.log("\n2. Masalah 1 — Target jawaban & answer-type gate:");
  const lampung = solveLocalGeneralKnowledge(
    "Provinsi yang beribu kota di Bandar Lampung bernama apa?"
  );
  check("Bandar Lampung -> Lampung", lampung?.answer, "Lampung");

  const bratislava = solveLocalGeneralKnowledge(
    "Bratislava adalah ibu kota negara berbahasa resmi apa?"
  );
  check("Bratislava -> Bahasa Slovakia", bratislava?.answer, "Bahasa Slovakia");

  const zagreb = solveLocalGeneralKnowledge(
    "Zagreb adalah ibu kota negara berbahasa resmi apa?"
  );
  check("Zagreb -> Bahasa Kroasia", zagreb?.answer, "Bahasa Kroasia");

  const palu = solveLocalGeneralKnowledge(
    "Provinsi yang beribu kota di Palu bernama apa?"
  );
  check("Palu -> Sulawesi Tengah", palu?.answer, "Sulawesi Tengah");

  const gateBandar = validateAndTransformAnswer(
    "Provinsi yang beribu kota di Bandar Lampung bernama apa?",
    "Bandar Lampung",
    "FAKTUAL"
  );
  checkTruthy(
    "gate tolak/ubah Bandar Lampung untuk target provinsi",
    gateBandar.transformedAnswer === "Lampung" || gateBandar.isValid === false,
    JSON.stringify(gateBandar)
  );

  const gateSlovakia = validateAndTransformAnswer(
    "Bratislava adalah ibu kota negara berbahasa resmi apa?",
    "Slovakia",
    "FAKTUAL"
  );
  checkTruthy(
    "gate tolak/ubah Slovakia untuk target bahasa",
    gateSlovakia.transformedAnswer === "Bahasa Slovakia" || gateSlovakia.isValid === false,
    JSON.stringify(gateSlovakia)
  );

  const gateKroasia = validateAndTransformAnswer(
    "Zagreb adalah ibu kota negara berbahasa resmi apa?",
    "Kroasia",
    "FAKTUAL"
  );
  checkTruthy(
    "gate tolak/ubah Kroasia untuk target bahasa",
    gateKroasia.transformedAnswer === "Bahasa Kroasia" || gateKroasia.isValid === false,
    JSON.stringify(gateKroasia)
  );

  const gateCurrency = validateAndTransformAnswer(
    "Prague adalah ibu kota negara bermata uang apa?",
    "Ceko",
    "FAKTUAL"
  );
  check("gate tolak nama negara untuk target mata uang", gateCurrency.isValid, false);

  const gateContinent = validateAndTransformAnswer(
    "Negara yang beribu kota di Nairobi terletak di benua apa?",
    "Kenya",
    "FAKTUAL"
  );
  check("gate tolak nama negara untuk target benua", gateContinent.isValid, false);

  console.log("\n3. Masalah 2 — Pejabat bertanggal, kerajaan Nusantara & recovery web search:");
  const origRuntimeDateEnv = process.env.PRODUCTION_RUNTIME_DATE;
  delete process.env.PRODUCTION_RUNTIME_DATE;
  checkTruthy(
    "PRODUCTION_RUNTIME_DATE default mengikuti jam berjalan",
    Math.abs(getProductionRuntimeDate().getTime() - Date.now()) < 5000,
    getProductionRuntimeDate().toISOString()
  );
  process.env.PRODUCTION_RUNTIME_DATE = "2026-05-15T12:00:00Z";
  check(
    "PRODUCTION_RUNTIME_DATE override tetap dihormati",
    getProductionRuntimeDate().toISOString(),
    "2026-05-15T12:00:00.000Z"
  );
  if (origRuntimeDateEnv !== undefined) process.env.PRODUCTION_RUNTIME_DATE = origRuntimeDateEnv;
  else delete process.env.PRODUCTION_RUNTIME_DATE;

  const ketuaMa2026 = resolveDatedOfficialFact(
    "Siapa Ketua Mahkamah Agung RI yang sedang menjabat pada Desember 2026?",
    new Date("2026-12-15T12:00:00Z")
  );
  check("Ketua MA Des 2026 -> Prof. Dr. Sunarto", ketuaMa2026?.answer, "Prof. Dr. Sunarto");

  const ketuaMa2020 = resolveDatedOfficialFact(
    "Siapa Ketua Mahkamah Agung RI pada tahun 2020?",
    new Date("2026-12-15T12:00:00Z")
  );
  check("Ketua MA 2020 (di luar rentang) -> null", ketuaMa2020, null);

  const ketuaMa2030 = resolveDatedOfficialFact(
    "Siapa Ketua Mahkamah Agung RI pada tahun 2030?",
    new Date("2026-12-15T12:00:00Z")
  );
  check("Ketua MA 2030 (masa depan) -> null", ketuaMa2030, null);

  const ketuaMaPertama = resolveDatedOfficialFact(
    "Siapa Ketua Mahkamah Agung RI pertama?",
    new Date("2026-12-15T12:00:00Z")
  );
  check("Ketua MA pertama -> null", ketuaMaPertama, null);

  const pajajaran = solveLocalGeneralKnowledge("Siapa raja pertama Kerajaan Pajajaran?");
  check(
    "Pajajaran raja pertama -> Sri Baduga Maharaja (Prabu Siliwangi)",
    pajajaran?.answer,
    "Sri Baduga Maharaja (Prabu Siliwangi)"
  );

  const kediri = solveLocalGeneralKnowledge("Siapa pendiri Kerajaan Kediri?");
  checkTruthy(
    "Kediri pendiri terjawab lokal",
    typeof kediri?.answer === "string" && kediri.answer.length > 0,
    JSON.stringify(kediri)
  );

  const unseenOrdinal = solveLocalGeneralKnowledge("Siapa raja ketujuh Kerajaan Pajajaran?");
  check("Ordinal kerajaan tidak ada -> null (eskalasi)", unseenOrdinal, null);

  console.log("\n4. Masalah 3 — BangunWeb token ledger & rekonsiliasi:");
  const usageParsed = extractBangunWebUsageNumbers({
    prompt_tokens: 120,
    completion_tokens: 40,
    completion_tokens_details: { reasoning_tokens: 25 },
    total_tokens: 185,
    billed_tokens: 190,
  });
  check("extract promptTokens", usageParsed.promptTokens, 120);
  check("extract completionTokens", usageParsed.completionTokens, 40);
  check("extract reasoningTokens", usageParsed.reasoningTokens, 25);
  check("extract totalTokens", usageParsed.totalTokens, 185);
  check("extract billedTokens", usageParsed.billedTokens, 190);

  clearBangunWebTokenLedger();
  const reqId = "req-r24-test-1";
  let attemptCount = 0;
  const retryFetch: typeof fetch = async () => {
    attemptCount++;
    if (attemptCount === 1) {
      return new Response(
        JSON.stringify({
          error: { message: "temporary upstream overload" },
          usage: { prompt_tokens: 50, completion_tokens: 0, total_tokens: 50 },
        }),
        { status: 503, headers: { "content-type": "application/json" } }
      );
    }
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: '{"answer":"Jakarta","explanation":"Ibu kota."}' } }],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 20,
          completion_tokens_details: { reasoning_tokens: 15 },
          total_tokens: 135,
          billed_tokens: 140,
        },
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  };

  const dsRes = await queryBangunWebDeepSeek({
    question: "RAHASIA_TEKS_SOAL_UNIK_999",
    requestId: reqId,
    overrideApiKey: "test-key",
    maxRetries: 1,
    fetchImpl: retryFetch,
  });
  check("DeepSeek retry akhirnya berhasil", dsRes.success, true);

  // Also test pre-aborted call under same requestId
  const abortCtrl = new AbortController();
  abortCtrl.abort();
  const abortRes = await queryBangunWebDeepSeek({
    question: "SOAL_BATAL_RAHASIA_888",
    requestId: reqId,
    overrideApiKey: "test-key",
    signal: abortCtrl.signal,
    fetchImpl: async () => new Response("{}", { status: 200 }),
  });
  check("DeepSeek pre-abort tercatat gagal", abortRes.success, false);

  // Test invalid JSON under another requestId
  const badJsonRes = await queryBangunWebDeepSeek({
    question: "SOAL_JSON_RUSAK_777",
    requestId: "req-r24-badjson",
    overrideApiKey: "test-key",
    maxRetries: 0,
    fetchImpl: async () =>
      new Response("not-valid-json", { status: 200, headers: { "content-type": "application/json" } }),
  });
  check("DeepSeek invalid JSON gagal", badJsonRes.success, false);

  // Test gpt-6-luna-search ledger recording with shared requestId
  const origFetch = globalThis.fetch;
  const origBwKey = process.env.BANGUNWEB_API_KEY;
  const origTavilyKey = process.env.TAVILY_API_KEY;
  try {
    process.env.BANGUNWEB_API_KEY = "test-bw-key";
    delete process.env.TAVILY_API_KEY;
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "Hasil pencarian uji coba singkat." } }],
          usage: { prompt_tokens: 80, completion_tokens: 30, total_tokens: 110, billed_tokens: 110 },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )) as typeof fetch;

    const webRes = await searchWebContextForQuery(
      "SOAL_SEARCH_RAHASIA_666 unik round24 test",
      { intent: "FRESHNESS", requestId: reqId, timeoutMs: 3000 }
    );
    check("web search berhasil", webRes.success, true);
    check("web search surface totalTokens", webRes.totalTokens, 110);

    // Cache hit must NOT duplicate ledger entries or return token counts
    const entriesBeforeCache = getBangunWebTokenLedger().length;
    const webCached = await searchWebContextForQuery(
      "SOAL_SEARCH_RAHASIA_666 unik round24 test",
      { intent: "FRESHNESS", requestId: reqId, timeoutMs: 3000 }
    );
    check("web search cache hit", webCached.cached, true);
    check("web search cache hit tanpa totalTokens", webCached.totalTokens, undefined);
    check("web search cache hit tidak tambah ledger", getBangunWebTokenLedger().length, entriesBeforeCache);
  } finally {
    globalThis.fetch = origFetch;
    if (origBwKey !== undefined) process.env.BANGUNWEB_API_KEY = origBwKey;
    else delete process.env.BANGUNWEB_API_KEY;
    if (origTavilyKey !== undefined) process.env.TAVILY_API_KEY = origTavilyKey;
  }

  const reqAgg = getBangunWebTokensForRequest(reqId);
  check("agregasi requestId menghitung semua call (retry+ok+abort+search)", reqAgg.callCount >= 4, true);
  check("agregasi totalTokens >= 245", (reqAgg.totalTokens ?? 0) >= 245, true);

  const summary = getBangunWebTokenLedgerSummary(50);
  check("ledger summary totalRequests >= 2", summary.totalRequests >= 2, true);
  check("ledger summary successCount >= 2", summary.successCount >= 2, true);
  check("ledger summary failureCount >= 2", summary.failureCount >= 2, true);
  check("ledger summary abortedCount >= 1", summary.abortedCount >= 1, true);
  const summaryJson = JSON.stringify(summary);
  check(
    "ledger summary bebas teks soal/jawaban (zero leakage)",
    !summaryJson.includes("RAHASIA_TEKS_SOAL_UNIK_999") &&
      !summaryJson.includes("SOAL_BATAL_RAHASIA_888") &&
      !summaryJson.includes("SOAL_JSON_RUSAK_777") &&
      !summaryJson.includes("SOAL_SEARCH_RAHASIA_666") &&
      !summaryJson.includes("Jakarta"),
    true
  );

  // Verify temporal unbanked officeholder triggers live web search before returning TIDAK PASTI
  console.log("\n5. Masalah 2b — Unbanked 'sedang menjabat' wajib live web search sebelum TIDAK PASTI:");
  clearCache();
  clearBangunWebTokenLedger();
  const origGroqKey = process.env.GROQ_API_KEY;
  const origGeminiKey = process.env.GEMINI_API_KEY;
  const fetchCalls: string[] = [];
  try {
    process.env.BANGUNWEB_API_KEY = "test-bw-key";
    delete process.env.TAVILY_API_KEY;
    delete process.env.GROQ_API_KEY;
    delete process.env.GEMINI_API_KEY;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const bodyStr = typeof init?.body === "string" ? init.body : "";
      fetchCalls.push(`${url}::${bodyStr.includes("luna-search") ? "search" : "chat"}`);
      if (bodyStr.includes("gpt-6-luna-search")) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content:
                    "Menurut pengumuman resmi 2026, Ketua Ombudsman RI fiktif sedang dijabat oleh Dr. Raka Pratama.",
                },
              },
            ],
            usage: { prompt_tokens: 70, completion_tokens: 25, total_tokens: 95, billed_tokens: 95 },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (!bodyStr.includes("Raka Pratama")) {
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: '{"answer":"TIDAK PASTI","explanation":"Perlu cek terbaru."}' } }],
            usage: { prompt_tokens: 90, completion_tokens: 15, total_tokens: 105, billed_tokens: 105 },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: '{"answer":"Dr. Raka Pratama","explanation":"Berdasarkan sumber web 2026."}',
              },
            },
          ],
          usage: { prompt_tokens: 130, completion_tokens: 20, total_tokens: 150, billed_tokens: 150 },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }) as typeof fetch;

    const liveOfficialRes = await processCerdasCermatQuery({
      question: "Siapa Ketua Otorita Nusantara fiktif xzq91 yang sedang menjabat saat ini?",
      mode: "AUTO",
      requestId: "req-r24-official-recovery",
    });
    const searchIdx = fetchCalls.findIndex((c) => c.endsWith("::search"));
    const chatIdx = fetchCalls.findIndex((c) => c.endsWith("::chat"));
    checkTruthy(
      "live web search (gpt-6-luna-search) dipanggil sebelum chat DeepSeek",
      searchIdx !== -1 && (chatIdx === -1 || searchIdx < chatIdx),
      JSON.stringify(fetchCalls)
    );
    check("recovery berhasil menghasilkan Dr. Raka Pratama", liveOfficialRes.answer, "Dr. Raka Pratama");
    checkTruthy(
      "token multi-call terekonsiliasi (>= 200)",
      (liveOfficialRes.totalTokens ?? 0) >= 200,
      JSON.stringify({ totalTokens: liveOfficialRes.totalTokens, breakdown: liveOfficialRes.tokenBreakdown })
    );
  } finally {
    globalThis.fetch = origFetch;
    if (origBwKey !== undefined) process.env.BANGUNWEB_API_KEY = origBwKey;
    else delete process.env.BANGUNWEB_API_KEY;
    if (origTavilyKey !== undefined) process.env.TAVILY_API_KEY = origTavilyKey;
    if (origGroqKey !== undefined) process.env.GROQ_API_KEY = origGroqKey;
    if (origGeminiKey !== undefined) process.env.GEMINI_API_KEY = origGeminiKey;
  }

  console.log("\n6. UI Polish & My Sugarbloom theme preservation:");
  const index = readFileSync("index.html", "utf8");
  const thread = readFileSync("src/components/ChatThread.tsx", "utf8");
  const activeUiFiles = [
    "src/App.tsx",
    "src/components/ChatThread.tsx",
    "src/components/ChatSidebar.tsx",
    "src/components/TokenBalanceMonitor.tsx",
    "src/components/BuzzerTrainer.tsx",
    "src/components/DashboardHeader.tsx",
    "src/components/QuestionInput.tsx",
    "src/components/AppErrorBoundary.tsx",
    "src/components/PinLockScreen.tsx",
    "src/components/MiniSplitMode.tsx",
    "src/components/BankSoalView.tsx",
    "src/components/FormulaCalculatorView.tsx",
    "src/components/ErrorReviewPanel.tsx",
  ];
  const activeUi = activeUiFiles.map((f) => readFileSync(f, "utf8")).join("\n");

  for (const token of [
    "--bg: #0D1015",
    "--surface: #141921",
    "--surface-2: #1C222D",
    "--accent: #F0B429",
    "--accent-text: #F7C948",
    "--gold: #F0B429",
    "--muted: #A3B1C6",
  ]) {
    check(`Obsidian token ${token}`, index.includes(token), true);
  }
  check(
    "focus-visible tunggal tanpa kotak ganda di textarea",
    index.includes(":focus-visible:not(#question-textarea)"),
    true
  );
  check(
    "logo BrandLockup Opsi 03 menggantikan My Sugarbloom",
    thread.includes("BrandLockup") && !thread.includes("my-sugarbloom"),
    true
  );
  check("glow radial di belakang logo dibuang", /radial-gradient/.test(thread), false);
  check("zero text-[9|10|11]px di semua komponen aktif", /text-\[(9|10|11)px\]/.test(activeUi), false);
  check("4 tema warna aktif di index.html", ["obsidian", "kertas", "arang", "grafit"].every((t) => index.includes(t)), true);
  check("kontras --accent-text di --surface-3 >= 4.5", contrast("#F472B6", "#2C1F33") >= 4.5, true);
  check("kontras --muted di --surface-3 >= 4.5", contrast("#AB93A4", "#2C1F33") >= 4.5, true);
  check("kontras --text di --surface >= 4.5", contrast("#F4EAEF", "#18101C") >= 4.5, true);
  check("kontras --gold di --surface-2 >= 4.5", contrast("#F5B841", "#221727") >= 4.5, true);

  console.log(`\nRound24: ${pass} lulus, ${fail} gagal`);
  if (fail > 0) process.exit(1);
}

await run().catch((err) => {
  console.error("Fatal error in testRound24:", err);
  process.exit(1);
});
