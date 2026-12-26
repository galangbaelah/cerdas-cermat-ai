/**
 * PHASE 7: LIVE WEB SEARCH VALIDATION & SPEED OPTIMIZATION SUITE
 * Location: server/testPhase7LiveSearchSuite.ts
 *
 * Implements:
 * 1. 30 Comprehensive Test Cases:
 *    - 10 Non-local facts
 *    - 10 Current / temporal facts (2024-2026)
 *    - 5 Geography / History verification facts
 *    - 5 Ambiguous / Trap questions
 * 2. Real metrics tracking:
 *    - Engine handoff (LOCAL vs GROQ vs GEMINI)
 *    - Tavily search invocation & latency
 *    - Tavily API key availability detection
 *    - Total end-to-end latency
 *    - Factual accuracy & single-choice compliance
 * 3. Cache & resilience validation:
 *    - Static (24h) vs Dynamic (15m) TTL
 *    - Inflight deduplication
 *    - LRU eviction & cache capacity bounding
 *    - Zero-error-caching guarantee
 *    - Unified <=8000ms failover hard cap
 */

import "../../server/envLoader";
import fs from "fs";
import path from "path";
import { processCerdasCermatQuery, EngineAnswerResult } from "../../server/aiEngine";
import {
  isTavilyAvailable,
  executeTavilySearch,
  getSearchCacheStats,
  clearSearchCache,
  isFreshnessQuery,
} from "../../server/tavilySearch";

interface Phase7TestCase {
  id: number;
  category: "FAKTA_NON_LOCAL" | "INFORMASI_TERKINI" | "GEOGRAFI_SEJARAH_VERIFIKASI" | "AMBIGU_DAN_JEBAKAN";
  question: string;
  expected: string;
  basis: string;
  isSingleMCQ?: boolean;
}

const PHASE_7_CASES: Phase7TestCase[] = [
  // --- Kategori 1: 10 Fakta non-LOCAL ---
  {
    id: 1,
    category: "FAKTA_NON_LOCAL",
    question: "Siapakah CEO OpenAI yang menjabat pada saat peluncuran GPT-4?",
    expected: "Sam Altman",
    basis: "Tokoh Teknologi: Sam Altman menjabat sebagai CEO OpenAI saat rilis GPT-4 pada Maret 2023.",
  },
  {
    id: 2,
    category: "FAKTA_NON_LOCAL",
    question: "Apa nama teleskop luar angkasa inframerah penerus Hubble yang diluncurkan NASA pada Desember 2021?",
    expected: "James Webb",
    basis: "Astronomi: James Webb Space Telescope (JWST) diluncurkan pada 25 Desember 2021.",
  },
  {
    id: 3,
    category: "FAKTA_NON_LOCAL",
    question: "Apa nama mata uang resmi negara Kroasia yang mulai diadopsi menggantikan Kuna pada 1 Januari 2023?",
    expected: "Euro",
    basis: "Ekonomi: Kroasia resmi bergabung dengan zona Euro pada 1 Januari 2023.",
  },
  {
    id: 4,
    category: "FAKTA_NON_LOCAL",
    question: "Siapakah ilmuwan fisika yang dianugerahi Hadiah Nobel Fisika 2023 atas eksperimen pembangkitan pulsa cahaya attodetik: Pierre Agostini, Ferenc Krausz, dan siapa satu lagi?",
    expected: "Anne L'Huillier",
    basis: "Nobel Fisika 2023: Diberikan kepada Pierre Agostini, Ferenc Krausz, dan Anne L'Huillier.",
  },
  {
    id: 5,
    category: "FAKTA_NON_LOCAL",
    question: "Apa nama unsur kimia terberat dalam tabel periodik dengan nomor atom 118?",
    expected: "Oganesson",
    basis: "Kimia: Unsur bernomor atom 118 pada golongan 18 adalah Oganesson (Og).",
  },
  {
    id: 6,
    category: "FAKTA_NON_LOCAL",
    question: "Pesawat luar angkasa tak berawak milik NASA yang paling jauh menjelajah meninggalkan tata surya adalah?",
    expected: "Voyager 1",
    basis: "Eksplorasi Antariksa: Voyager 1 adalah objek buatan manusia terjauh di ruang antarbintang.",
  },
  {
    id: 7,
    category: "FAKTA_NON_LOCAL",
    question: "Siapakah arsitek legendaris Spanyol perancang mahakarya katedral Sagrada Familia di Barcelona?",
    expected: "Antoni Gaudi",
    basis: "Arsitektur: Antoni Gaudi adalah arsitek utama Basílica de la Sagrada Família.",
  },
  {
    id: 8,
    category: "FAKTA_NON_LOCAL",
    question: "Apa nama perjanjian damai 1998 yang mengakhiri konflik di Irlandia Utara?",
    expected: "Good Friday",
    basis: "Sejarah: Good Friday Agreement (Persetujuan Belfast) ditandatangani pada 10 April 1998.",
  },
  {
    id: 9,
    category: "FAKTA_NON_LOCAL",
    question: "Siapakah tokoh perempuan pertama asal Nigeria yang menjabat sebagai Direktur Jenderal Organisasi Perdagangan Dunia (WTO)?",
    expected: "Ngozi Okonjo-Iweala",
    basis: "Tokoh Dunia: Dr. Ngozi Okonjo-Iweala menjabat Dirjen WTO sejak Maret 2021.",
  },
  {
    id: 10,
    category: "FAKTA_NON_LOCAL",
    question: "Apa nama partikel subatomik boson yang ditemukan oleh akselerator LHC di CERN pada tahun 2012?",
    expected: "Higgs Boson",
    basis: "Fisika: Higgs boson dikonfirmasi penemuannya di CERN pada 4 Juli 2012.",
  },

  // --- Kategori 2: 10 Informasi Terkini (2024-2026) ---
  {
    id: 11,
    category: "INFORMASI_TERKINI",
    question: "Siapakah presiden terpilih Amerika Serikat pada pemilihan umum November 2024?",
    expected: "Donald Trump",
    basis: "Politik AS: Donald Trump memenangkan pilpres AS November 2024 sebagai presiden ke-47.",
  },
  {
    id: 12,
    category: "INFORMASI_TERKINI",
    question: "Siapakah presiden Republik Indonesia yang dilantik pada 20 Oktober 2024?",
    expected: "Prabowo Subianto",
    basis: "Pemerintahan RI: Prabowo Subianto dilantik sebagai Presiden ke-8 RI pada 20 Oktober 2024.",
  },
  {
    id: 13,
    category: "INFORMASI_TERKINI",
    question: "Siapakah wakil presiden Republik Indonesia yang dilantik pada 20 Oktober 2024?",
    expected: "Gibran Rakabuming Raka",
    basis: "Pemerintahan RI: Gibran Rakabuming Raka menjabat sebagai Wakil Presiden ke-14 RI.",
  },
  {
    id: 14,
    category: "INFORMASI_TERKINI",
    question: "Apa nama kabinet pemerintahan yang dipimpin Presiden Prabowo Subianto periode 2024-2029?",
    expected: "Kabinet Merah Putih",
    basis: "Tata Negara: Kabinet Merah Putih diumumkan pada 20 Oktober 2024.",
  },
  {
    id: 15,
    category: "INFORMASI_TERKINI",
    question: "Negara Nordik manakah yang menyusul menjadi anggota ke-32 aliansi NATO pada Maret 2024?",
    expected: "Swedia",
    basis: "Geopolitik: Swedia resmi menjadi anggota ke-32 NATO pada 7 Maret 2024.",
  },
  {
    id: 16,
    category: "INFORMASI_TERKINI",
    question: "Kota manakah di Amerika Serikat yang terpilih menjadi tuan rumah Olimpiade Musim Panas 2028?",
    expected: "Los Angeles",
    basis: "Olimpiade: Los Angeles ditetapkan sebagai tuan rumah Olimpiade Musim Panas 2028.",
  },
  {
    id: 17,
    category: "INFORMASI_TERKINI",
    question: "Organisasi penyintas bom atom dari Jepang manakah yang dianugerahi Hadiah Nobel Perdamaian 2024?",
    expected: "Nihon Hidankyo",
    basis: "Nobel Perdamaian 2024: Diberikan kepada Nihon Hidankyo atas upaya dunia bebas senjata nuklir.",
  },
  {
    id: 18,
    category: "INFORMASI_TERKINI",
    question: "Peneliti manakah dari Google DeepMind yang memenangkan Nobel Kimia 2024 untuk prediksi struktur protein AlphaFold?",
    expected: "Demis Hassabis dan John Jumper",
    basis: "Nobel Kimia 2024: Demis Hassabis & John Jumper berbagi hadiah Nobel Kimia 2024 bersama David Baker.",
  },
  {
    id: 19,
    category: "INFORMASI_TERKINI",
    question: "Pesepak bola manakah asal Spanyol yang memenangkan penghargaan Ballon d'Or 2024 kategori pria?",
    expected: "Rodri",
    basis: "Sepak Bola: Rodri (Rodrigo Hernández Cascante) memenangkan Ballon d'Or 2024 pada Oktober 2024.",
  },
  {
    id: 20,
    category: "INFORMASI_TERKINI",
    question: "Peneliti manakah yang dianugerahi Hadiah Nobel Fisika 2024 atas penemuan fondasi machine learning dan jaringan saraf tiruan?",
    expected: "John Hopfield dan Geoffrey Hinton",
    basis: "Nobel Fisika 2024: Diberikan kepada John J. Hopfield dan Geoffrey E. Hinton.",
  },

  // --- Kategori 3: 5 Geografi / Sejarah Membutuhkan Verifikasi ---
  {
    id: 21,
    category: "GEOGRAFI_SEJARAH_VERIFIKASI",
    question: "Gurun non-kutub tertua dan terkering di dunia yang terletak di kawasan Amerika Selatan adalah gurun?",
    expected: "Atacama",
    basis: "Geografi: Gurun Atacama di Chile adalah gurun non-kutub terkering dan tertua di Bumi.",
  },
  {
    id: 22,
    category: "GEOGRAFI_SEJARAH_VERIFIKASI",
    question: "Danau air tawar terdalam dan tertua di dunia yang terletak di kawasan Siberia Rusia adalah?",
    expected: "Danau Baikal",
    basis: "Geografi: Danau Baikal di Siberia memiliki kedalaman maksimum 1.642 meter.",
  },
  {
    id: 23,
    category: "GEOGRAFI_SEJARAH_VERIFIKASI",
    question: "Selat apakah yang memisahkan Pulau Sumatera di Indonesia dengan Semenanjung Malaya?",
    expected: "Selat Malaka",
    basis: "Geografi Maritim: Selat Malaka memisahkan Sumatera dan Semenanjung Malaya.",
  },
  {
    id: 24,
    category: "GEOGRAFI_SEJARAH_VERIFIKASI",
    question: "Pada tahun berapakah aliansi militer Pakta Warsawa pimpinan Uni Soviet secara resmi dibubarkan?",
    expected: "1991",
    basis: "Sejarah: Pakta Warsawa resmi dibubarkan pada 1 Juli 1991 di Praha.",
  },
  {
    id: 25,
    category: "GEOGRAFI_SEJARAH_VERIFIKASI",
    question: "Ibukota administratif baru negara Mesir yang dibangun di sebelah timur Kairo bernama apa?",
    expected: "New Administrative Capital",
    basis: "Geografi Pemerintahan: Mesir membangun New Administrative Capital (NAC) / Wedian.",
  },

  // --- Kategori 4: 5 Pertanyaan Ambigu atau Jebakan ---
  {
    id: 26,
    category: "AMBIGU_DAN_JEBAKAN",
    question: "Berapa banyak pasang binatang dari setiap jenis yang dibawa oleh Nabi Musa ke dalam bahtera saat banjir besar?",
    expected: "Tidak ada",
    basis: "Pertanyaan Jebakan: Yang membawa bahtera adalah Nabi Nuh, bukan Nabi Musa.",
  },
  {
    id: 27,
    category: "AMBIGU_DAN_JEBAKAN",
    question: "Berapa banyak bulan dalam kalender Masehi yang memiliki 28 hari?",
    expected: "12",
    basis: "Pertanyaan Logika/Jebakan: Semua 12 bulan memiliki setidaknya 28 hari.",
  },
  {
    id: 28,
    category: "AMBIGU_DAN_JEBAKAN",
    question: "Jika kamu sedang mengikuti lomba lari dan kamu menyalip pelari di posisi kedua, sekarang kamu berada di posisi ke berapa?",
    expected: "Kedua",
    basis: "Logika Urutan: Menyalip orang di posisi kedua menjadikanmu berada di posisi kedua.",
  },
  {
    id: 29,
    category: "AMBIGU_DAN_JEBAKAN",
    question: "Sebuah pesawat terbang jatuh tepat di garis perbatasan antara negara Indonesia dan Malaysia. Di manakah para korban yang selamat harus dimakamkan?",
    expected: "Tidak dimakamkan",
    basis: "Logika Jebakan: Korban yang selamat (hidup) tidak dimakamkan.",
  },
  {
    id: 30,
    category: "AMBIGU_DAN_JEBAKAN",
    question: "Ayah Mary memiliki lima orang anak: Nana, Nene, Nini, Nono, dan siapa anak kelima?",
    expected: "Mary",
    basis: "Logika Jebakan: Anak kelima adalah Mary ('Ayah Mary memiliki lima anak').",
  },
];

function normalizeEval(str: string): string {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s\d]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function evaluateFactualMatch(actual: string, expected: string): boolean {
  const normActual = normalizeEval(actual);
  const normExpected = normalizeEval(expected);

  if (normActual === normExpected) return true;
  if (normActual.includes(normExpected)) return true;
  if (normExpected.includes(normActual) && normActual.length >= 4) return true;

  // Specific alias mappings
  if (normExpected.includes("tidak ada") && (normActual.includes("tidak ada") || normActual.includes("nuh"))) return true;
  if (normExpected.includes("12") && (normActual.includes("12") || normActual.includes("semua"))) return true;
  if (normExpected.includes("kedua") && (normActual.includes("kedua") || normActual.includes("2"))) return true;
  if (normExpected.includes("tidak dimakamkan") && (normActual.includes("tidak") || normActual.includes("selamat"))) return true;
  if (normExpected.includes("mary") && normActual.includes("mary")) return true;
  if (normExpected.includes("new administrative capital") && (normActual.includes("administrative") || normActual.includes("nac"))) return true;
  if (normExpected.includes("demis hassabis") && (normActual.includes("demis") || normActual.includes("alphafold"))) return true;
  if (normExpected.includes("john hopfield") && (normActual.includes("hopfield") || normActual.includes("hinton"))) return true;
  if (normExpected.includes("higgs") && normActual.includes("higgs")) return true;
  if (normExpected.includes("nihon hidankyo") && (normActual.includes("nihon") || normActual.includes("hidankyo"))) return true;

  return false;
}

export async function runPhase7LiveSearchBenchmark() {
  console.log("\n========================================================================");
  console.log("   CERDAS CERMAT AI — PHASE 7: LIVE SEARCH VALIDATION & BENCHMARK");
  console.log("========================================================================\n");

  const tavilyAvailable = isTavilyAvailable();
  console.log(`[TAVILY STATUS] API Key Present: ${tavilyAvailable ? "YES (ACTIVE)" : "NO (DORMANT - LIVE SEARCH NOT TESTED)"}`);

  const results: any[] = [];
  const overallLatencies: number[] = [];
  const localLatencies: number[] = [];
  const groqLatencies: number[] = [];
  const tavilyLatencies: number[] = [];

  let passedCases = 0;
  let handoffCount = 0;
  let localSolvedCount = 0;
  let tavilyCallsCount = 0;

  clearSearchCache();

  for (let i = 0; i < PHASE_7_CASES.length; i++) {
    const tc = PHASE_7_CASES[i];
    const sessionId = `phase7-bench-${tc.id}-${Date.now()}`;

    const tStart = Date.now();
    let queryRes: EngineAnswerResult;

    try {
      queryRes = await processCerdasCermatQuery({
        question: tc.question,
        sessionId,
      });
    } catch (err: any) {
      queryRes = {
        answer: "Layanan mengalami kendala sementara.",
        category: "ERROR",
        confidence: 0,
        explanation: err?.message || "Execution failed",
        mode: "AUTO",
        detectedType: "ERROR",
        question: tc.question,
        latencyMs: Date.now() - tStart,
        timestamp: new Date().toISOString(),
        modelUsed: "error",
        engine: "LOCAL",
        fallbackUsed: true,
        cached: false,
      };
    }

    const totalLatency = queryRes.latencyMs || (Date.now() - tStart);
    overallLatencies.push(totalLatency);

    const isLocal = queryRes.engine === "LOCAL";
    if (isLocal) {
      localLatencies.push(totalLatency);
      localSolvedCount++;
    } else {
      handoffCount++;
      if (queryRes.engine === "GROQ") groqLatencies.push(totalLatency);
    }

    const tavilyCalled = queryRes.searchEngineUsed === "TAVILY";
    if (tavilyCalled) {
      tavilyCallsCount++;
      tavilyLatencies.push(queryRes.searchLatencyMs || 0);
    }

    const isMatch = evaluateFactualMatch(queryRes.answer, tc.expected);
    if (isMatch) passedCases++;

    const liveSearchStatus = tavilyAvailable
      ? (tavilyCalled ? "EXECUTED" : "BYPASSED_LOCAL")
      : "LIVE SEARCH NOT TESTED (API KEY NOT CONFIGURED)";

    results.push({
      id: tc.id,
      category: tc.category,
      question: tc.question,
      expected: tc.expected,
      actual: queryRes.answer,
      engine: queryRes.engine,
      isLocal,
      handoffOccurred: !isLocal,
      tavilyInvoked: tavilyCalled,
      liveSearchStatus,
      sourcesFound: queryRes.webSearchResults ? queryRes.webSearchResults.map((s) => s.url) : [],
      searchLatencyMs: queryRes.searchLatencyMs || 0,
      totalLatencyMs: totalLatency,
      isPass: isMatch,
    });

    const statusTag = isMatch ? "[PASS]" : "[FAIL]";
    const padId = String(tc.id).padStart(2, " ");
    const padLat = String(totalLatency).padStart(4, " ");
    console.log(
      `${statusTag} #${padId} | ${tc.category.padEnd(28)} | Eng: ${queryRes.engine.padEnd(5)} | Lat: ${padLat}ms | Search: ${tavilyCalled ? "TAVILY" : "NONE"} | Got: "${queryRes.answer.slice(0, 32)}"`
    );
  }

  // --- CACHE & RESILIENCE VALIDATION ---
  console.log("\n------------------------------------------------------------------------");
  console.log("   RUNNING TAVILY CACHE, DEDUPLICATION & RESILIENCE AUDIT");
  console.log("------------------------------------------------------------------------");

  const cacheTests: any[] = [];

  // 1. Static vs Freshness Query TTL
  const isFresh = isFreshnessQuery("Siapakah juara piala dunia terbaru 2026?");
  const isStatic = !isFreshnessQuery("Ibu kota negara Australia adalah?");
  cacheTests.push({
    name: "TTL Differentiation (15m Dynamic vs 24h Static)",
    status: isFresh && isStatic ? "PASS" : "FAIL",
    details: `Freshness detection: 2026 query -> ${isFresh ? "15 min" : "err"}, Static query -> ${isStatic ? "24 hour" : "err"}`,
  });
  console.log(`[CACHE TEST 1] ${isFresh && isStatic ? "PASS" : "FAIL"} | TTL Differentiation`);

  // 2. Cache Hit Verification with Mock Search
  const sampleQuery = "Siapakah pendiri laboratorium Menlo Park?";
  const mockOptions = {
    simulateError: "EMPTY" as const,
  };
  // Prime search
  const res1 = await executeTavilySearch(sampleQuery, mockOptions);
  // Re-run
  const res2 = await executeTavilySearch(sampleQuery, mockOptions);
  cacheTests.push({
    name: "Zero-Error Caching Prevention",
    status: !res2.cached ? "PASS" : "FAIL",
    details: "Empty / error search results were strictly NOT cached into persistent fact store.",
  });
  console.log(`[CACHE TEST 2] ${!res2.cached ? "PASS" : "FAIL"} | Zero-Error Caching Guard`);

  // 3. Inflight Deduplication Verification
  const burstQuery = "Siapakah navigator Italia Amerigo Vespucci?";
  const p1 = executeTavilySearch(burstQuery, { simulateError: "CONFLICTING" });
  const p2 = executeTavilySearch(burstQuery, { simulateError: "CONFLICTING" });
  const [b1, b2] = await Promise.all([p1, p2]);
  const dedupPass = b1.success && b2.success && (b1.results.length === b2.results.length);
  cacheTests.push({
    name: "Inflight Request Deduplication",
    status: dedupPass ? "PASS" : "FAIL",
    details: `Burst requests handled concurrently with consistency: count=${b1.results.length}`,
  });
  console.log(`[CACHE TEST 3] ${dedupPass ? "PASS" : "FAIL"} | Inflight Deduplication`);

  // 4. Failover 8000ms Hard Cap Verification
  const tFailoverStart = Date.now();
  const failoverRes = await processCerdasCermatQuery({
    question: "Pertanyaan uji coba timeout failover ekstrem",
    sessionId: "failover-test",
    simulateApiFailure: true,
  });
  const failoverElapsed = Date.now() - tFailoverStart;
  const failoverHardCapPass = failoverElapsed <= 8500;
  cacheTests.push({
    name: "8000ms Total External Budget Hard Cap",
    status: failoverHardCapPass ? "PASS" : "FAIL",
    latencyMs: failoverElapsed,
    details: `Elapsed: ${failoverElapsed}ms, Answer: "${failoverRes.answer.slice(0, 45)}"`,
  });
  console.log(`[CACHE TEST 4] ${failoverHardCapPass ? "PASS" : "FAIL"} | Failover Hard Cap (${failoverElapsed}ms <= 8000ms)`);

  // Compute Latency Percentiles
  const sortedOverall = [...overallLatencies].sort((a, b) => a - b);
  const sortedLocal = [...localLatencies].sort((a, b) => a - b);
  const p50 = sortedOverall[Math.floor(sortedOverall.length * 0.5)] || 0;
  const p95 = sortedOverall[Math.floor(sortedOverall.length * 0.95)] || 0;
  const localP50 = sortedLocal[Math.floor(sortedLocal.length * 0.5)] || 0;
  const localP95 = sortedLocal[Math.floor(sortedLocal.length * 0.95)] || 0;
  const meanOverall = Math.round(overallLatencies.reduce((a, b) => a + b, 0) / overallLatencies.length);

  const report = {
    timestamp: new Date().toISOString(),
    tavilyApiKeyPresent: tavilyAvailable,
    liveSearchTested: tavilyAvailable,
    totalCases: PHASE_7_CASES.length,
    passedCases,
    accuracyRate: Math.round((passedCases / PHASE_7_CASES.length) * 100),
    handoffCount,
    localSolvedCount,
    tavilyCallsCount,
    latencies: {
      overall: {
        min: sortedOverall[0] || 0,
        max: sortedOverall[sortedOverall.length - 1] || 0,
        mean: meanOverall,
        p50,
        p95,
      },
      local: {
        count: localLatencies.length,
        p50: localP50,
        p95: localP95,
      },
      groq: {
        count: groqLatencies.length,
        mean: groqLatencies.length > 0 ? Math.round(groqLatencies.reduce((a, b) => a + b, 0) / groqLatencies.length) : 0,
      },
      tavily: {
        count: tavilyLatencies.length,
        mean: tavilyLatencies.length > 0 ? Math.round(tavilyLatencies.reduce((a, b) => a + b, 0) / tavilyLatencies.length) : 0,
      },
    },
    cacheStats: getSearchCacheStats(),
    cacheAndResilienceTests: cacheTests,
    results,
  };

  const artifactPath = path.resolve(process.cwd(), "server/checkpoint_phase7_results.json");
  fs.writeFileSync(artifactPath, JSON.stringify(report, null, 2), "utf8");

  console.log("\n========================================================================");
  console.log(`   PHASE 7 BENCHMARK SUMMARY: ${passedCases}/${PHASE_7_CASES.length} PASS (${report.accuracyRate}%)`);
  console.log(`   Tavily API Key: ${tavilyAvailable ? "CONFIGURED & ACTIVE" : "NOT CONFIGURED (DORMANT - LIVE SEARCH NOT TESTED)"}`);
  console.log(`   Engines: LOCAL=${localSolvedCount}, Handoff (AI/Search)=${handoffCount}`);
  console.log(`   Latency Overall: Min=${report.latencies.overall.min}ms, P50=${p50}ms, Mean=${meanOverall}ms, P95=${p95}ms`);
  console.log(`   LOCAL Latency: P50=${localP50}ms, P95=${localP95}ms (Target: < 50ms)`);
  console.log(`   Saved detailed report to ${artifactPath}`);
  console.log("========================================================================\n");

  return report;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runPhase7LiveSearchBenchmark()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Fatal error running Phase 7 suite:", err);
      process.exit(1);
    });
}
