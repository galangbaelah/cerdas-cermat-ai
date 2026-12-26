/**
 * CERDAS CERMAT AI — PHASE 4 PRECISION & REGRESSION SUITE
 * Location: server/testPhase4PrecisionSuite.ts
 *
 * Runs 35 highly targeted adversarial precision cases designed to trigger false matches:
 * 1. Leadership by year (2024 vs 1945 vs other eras) for RI, US, and world leaders.
 * 2. Landmark vs Container (Country vs Continent vs Mountain Range vs Landmark Name).
 * 3. New Capitals vs Old Capitals with anchor premise avoidance.
 * 4. Mission vs Vehicle/Lander/Rover disambiguation.
 * 5. Acronym vs Full Name alignment.
 * 6. Historical and scientific control cases.
 */

import { processCerdasCermatQuery, clearCache } from "../../server/aiEngine";
import * as fs from "fs";
import * as path from "path";

interface PrecisionCase {
  id: number;
  category: string;
  question: string;
  expectedAnswer: string;
  expectedEntityType: string;
  options?: Record<string, string>;
  allowPartial?: boolean;
}

const PRECISION_TEST_CASES: PrecisionCase[] = [
  // A. Leadership & Temporal Precision (2024 vs Historical)
  {
    id: 1,
    category: "LEADERSHIP_TEMPORAL",
    question: "Siapakah presiden terpilih Indonesia pada Pilpres 2024 yang dilantik pada 20 Oktober 2024?",
    expectedAnswer: "Prabowo Subianto",
    expectedEntityType: "PERSON",
  },
  {
    id: 2,
    category: "LEADERSHIP_TEMPORAL",
    question: "Siapakah wakil presiden Indonesia yang mendampingi Presiden Prabowo Subianto pada periode 2024-2029?",
    expectedAnswer: "Gibran Rakabuming Raka",
    expectedEntityType: "PERSON",
  },
  {
    id: 3,
    category: "LEADERSHIP_TEMPORAL",
    question: "Nama kabinet pemerintahan Indonesia periode 2024-2029 di bawah kepemimpinan Presiden Prabowo adalah Kabinet?",
    expectedAnswer: "Kabinet Merah Putih",
    expectedEntityType: "ORGANIZATION",
  },
  {
    id: 4,
    category: "LEADERSHIP_TEMPORAL",
    question: "Siapakah presiden pertama Republik Indonesia yang memproklamasikan kemerdekaan pada 17 Agustus 1945?",
    expectedAnswer: "Ir. Soekarno",
    expectedEntityType: "PERSON",
  },
  {
    id: 5,
    category: "LEADERSHIP_TEMPORAL",
    question: "Siapakah wakil presiden pertama Republik Indonesia yang mendampingi Presiden Soekarno?",
    expectedAnswer: "Drs. Mohammad Hatta",
    expectedEntityType: "PERSON",
  },
  {
    id: 6,
    category: "LEADERSHIP_TEMPORAL",
    question: "Siapakah presiden ke-7 Republik Indonesia yang menjabat selama dua periode dari tahun 2014 hingga 2024?",
    expectedAnswer: "Joko Widodo",
    expectedEntityType: "PERSON",
  },
  {
    id: 7,
    category: "LEADERSHIP_TEMPORAL",
    question: "Siapakah presiden Amerika Serikat yang terpilih pada Pemilihan Presiden Amerika Serikat November 2024?",
    expectedAnswer: "Donald Trump",
    expectedEntityType: "PERSON",
  },
  {
    id: 8,
    category: "LEADERSHIP_TEMPORAL",
    question: "Siapakah presiden pertama Amerika Serikat yang menjabat dari tahun 1789 hingga 1797?",
    expectedAnswer: "George Washington",
    expectedEntityType: "PERSON",
  },
  {
    id: 9,
    category: "LEADERSHIP_TEMPORAL",
    question: "Siapakah presiden ke-16 Amerika Serikat yang mengeluarkan Proklamasi Emansipasi penghapusan perbudakan?",
    expectedAnswer: "Abraham Lincoln",
    expectedEntityType: "PERSON",
  },
  {
    id: 10,
    category: "LEADERSHIP_TEMPORAL",
    question: "Siapakah presiden pertama Afrika Selatan dari kalangan kulit hitam yang terpilih secara demokratis pada tahun 1994?",
    expectedAnswer: "Nelson Mandela",
    expectedEntityType: "PERSON",
  },
  {
    id: 11,
    category: "LEADERSHIP_TEMPORAL",
    question: "Siapakah Perdana Menteri pertama Malaysia yang dikenal sebagai Bapa Kemerdekaan?",
    expectedAnswer: "Tunku Abdul Rahman",
    expectedEntityType: "PERSON",
  },
  {
    id: 12,
    category: "LEADERSHIP_TEMPORAL",
    question: "Siapakah Perdana Menteri pertama Singapura yang memimpin transformasi negaranya sejak kemerdekaan?",
    expectedAnswer: "Lee Kuan Yew",
    expectedEntityType: "PERSON",
  },

  // B. Landmark vs Country vs Continent vs Feature
  {
    id: 13,
    category: "LANDMARK_CONTAINER",
    question: "Air terjun tertinggi di dunia tanpa putus (Angel Falls) terletak di negara Amerika Selatan mana?",
    expectedAnswer: "Venezuela",
    expectedEntityType: "COUNTRY",
  },
  {
    id: 14,
    category: "LANDMARK_CONTAINER",
    question: "Air terjun tertinggi di dunia (Angel Falls) terletak di benua apa?",
    expectedAnswer: "Amerika Selatan",
    expectedEntityType: "GEOGRAPHIC",
  },
  {
    id: 15,
    category: "LANDMARK_CONTAINER",
    question: "Apa nama air terjun tertinggi di dunia tanpa putus yang terletak di Venezuela?",
    expectedAnswer: "Air Terjun Angel (Salto Angel)",
    expectedEntityType: "GEOGRAPHIC",
  },
  {
    id: 16,
    category: "LANDMARK_CONTAINER",
    question: "Danau air tawar tertua dan terdalam di dunia (Danau Baikal) terletak di negara mana?",
    expectedAnswer: "Rusia",
    expectedEntityType: "COUNTRY",
  },
  {
    id: 17,
    category: "LANDMARK_CONTAINER",
    question: "Danau Baikal terletak di kawasan wilayah mana di Rusia?",
    expectedAnswer: "Siberia",
    expectedEntityType: "GEOGRAPHIC",
  },
  {
    id: 18,
    category: "LANDMARK_CONTAINER",
    question: "Gunung tertinggi di Benua Afrika (Kilimanjaro) terletak di negara mana?",
    expectedAnswer: "Tanzania",
    expectedEntityType: "COUNTRY",
  },
  {
    id: 19,
    category: "LANDMARK_CONTAINER",
    question: "Gunung tertinggi di dunia (Everest) membentang di pegunungan apa?",
    expectedAnswer: "Himalaya",
    expectedEntityType: "GEOGRAPHIC",
  },
  {
    id: 20,
    category: "LANDMARK_CONTAINER",
    question: "Candi Borobudur terletak di provinsi apa di Indonesia?",
    expectedAnswer: "Jawa Tengah",
    expectedEntityType: "GEOGRAPHIC",
  },
  {
    id: 21,
    category: "LANDMARK_CONTAINER",
    question: "Candi Borobudur terletak di kabupaten apa?",
    expectedAnswer: "Magelang",
    expectedEntityType: "GEOGRAPHIC",
  },
  {
    id: 22,
    category: "LANDMARK_CONTAINER",
    question: "Monumen Menara Eiffel terletak di negara mana?",
    expectedAnswer: "Prancis",
    expectedEntityType: "COUNTRY",
  },
  {
    id: 23,
    category: "LANDMARK_CONTAINER",
    question: "Bangunan bersejarah Taj Mahal terletak di negara mana?",
    expectedAnswer: "India",
    expectedEntityType: "COUNTRY",
  },
  {
    id: 24,
    category: "LANDMARK_CONTAINER",
    question: "Bangunan amfiteater kuno Colosseum terletak di negara apa?",
    expectedAnswer: "Italia",
    expectedEntityType: "COUNTRY",
  },

  // C. New Capitals vs Old Capitals & Premise Avoidance
  {
    id: 25,
    category: "CAPITALS_PREMISE",
    question: "Ibukota administratif baru negara Mesir yang dibangun di sebelah timur Kairo dikenal dengan sebutan?",
    expectedAnswer: "New Administrative Capital",
    expectedEntityType: "CAPITAL",
  },
  {
    id: 26,
    category: "CAPITALS_PREMISE",
    question: "Apa ibu kota resmi negara Mesir?",
    expectedAnswer: "Kairo",
    expectedEntityType: "CAPITAL",
  },
  {
    id: 27,
    category: "CAPITALS_PREMISE",
    question: "Ibu kota baru Republik Indonesia yang dibangun di Kalimantan Timur adalah?",
    expectedAnswer: "IKN Nusantara",
    expectedEntityType: "CAPITAL",
  },
  {
    id: 28,
    category: "CAPITALS_PREMISE",
    question: "Apa ibu kota negara Jepang?",
    expectedAnswer: "Tokyo",
    expectedEntityType: "CAPITAL",
  },
  {
    id: 29,
    category: "CAPITALS_PREMISE",
    question: "Apa ibu kota negara Australia?",
    expectedAnswer: "Canberra",
    expectedEntityType: "CAPITAL",
  },

  // D. Mission vs Spacecraft/Vehicle Disambiguation
  {
    id: 30,
    category: "MISSION_DISAMBIGUATION",
    question: "Pesawat luar angkasa pertama milik India yang sukses mendarat di kutub selatan Bulan pada Agustus 2023 adalah?",
    expectedAnswer: "Chandrayaan-3",
    expectedEntityType: "MISSION",
  },

  // E. Acronym / Abbreviation Precision
  {
    id: 31,
    category: "ACRONYM_PRECISION",
    question: "Metode pembelajaran mesin di mana model dilatih melalui umpan balik manusia disingkat menjadi?",
    expectedAnswer: "RLHF",
    expectedEntityType: "ABBREVIATION",
  },
  {
    id: 32,
    category: "ACRONYM_PRECISION",
    question: "Teknologi penyuntingan genom presisi tinggi peraih Nobel Kimia 2020 disingkat sebagai?",
    expectedAnswer: "CRISPR",
    expectedEntityType: "ABBREVIATION",
  },
  {
    id: 33,
    category: "ACRONYM_PRECISION",
    question: "Reaktor fusi nuklir eksperimental internasional terbesar di Cadarache Prancis dikenal dengan singkatan?",
    expectedAnswer: "ITER",
    expectedEntityType: "ABBREVIATION",
  },

  // F. Antagonist Contrasts & Science Traps
  {
    id: 34,
    category: "SCIENCE_CONTRAST",
    question: "Banyak yang mengira planet terdekat dari Matahari (Merkurius) adalah planet terpanas di Tata Surya. Faktanya, planet terpanas dengan suhu permukaan mencapai lebih dari 460 dejarat Celcius akibat efek rumah kaca ekstrem dari atmosfer karbon dioksida tebal adalah planet?",
    expectedAnswer: "Venus",
    expectedEntityType: "GEOGRAPHIC",
  },
  {
    id: 35,
    category: "SCIENCE_CONTRAST",
    question: "Berapakah hasil faktorial dari 7 (7!)?",
    expectedAnswer: "5040",
    expectedEntityType: "NUMBER",
  },
];

function checkAnswerMatch(expected: string, actual: string): boolean {
  if (!expected || !actual) return false;
  const expNorm = expected.toLowerCase().replace(/[^a-z0-9]/g, "");
  const actNorm = actual.toLowerCase().replace(/[^a-z0-9]/g, "");

  if (actNorm === expNorm) return true;
  if (actNorm.includes(expNorm)) return true;
  if (expNorm.includes(actNorm) && actNorm.length >= 4) return true;

  // Option formatted check (e.g. "A. Donald Trump" vs "Donald Trump")
  if (/^[a-h]\.\s*(.+)$/i.test(actual)) {
    const optVal = actual.replace(/^[a-h]\.\s*/i, "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
    if (optVal === expNorm || optVal.includes(expNorm) || expNorm.includes(optVal)) return true;
  }

  return false;
}

async function runPrecisionSuite() {
  console.log("========================================================================");
  console.log("   PHASE 4: LOCAL SOLVER PRECISION & ENTITY VALIDATION SUITE");
  console.log("   Running 35 Targeted Precision Tests...");
  console.log("========================================================================");

  let passed = 0;
  let failed = 0;
  const results: any[] = [];
  const localLatencies: number[] = [];

  for (const tc of PRECISION_TEST_CASES) {
    clearCache();
    const startTime = Date.now();
    const res = await processCerdasCermatQuery({ question: tc.question });
    const latency = res.latencyMs || (Date.now() - startTime);

    if (res.engine === "LOCAL") {
      localLatencies.push(latency);
    }

    const isMatch = checkAnswerMatch(tc.expectedAnswer, res.answer);
    const status = isMatch ? "PASS" : "FAIL";

    if (isMatch) passed++;
    else failed++;

    results.push({
      id: tc.id,
      category: tc.category,
      question: tc.question,
      expectedAnswer: tc.expectedAnswer,
      actualAnswer: res.answer,
      engine: res.engine,
      latencyMs: latency,
      status,
      failReason: isMatch ? undefined : `Expected "${tc.expectedAnswer}", got "${res.answer}"`,
    });

    const statusPad = status === "PASS" ? " [PASS] " : " [FAIL] ";
    const ansShort = res.answer.length > 28 ? res.answer.slice(0, 25) + "..." : res.answer;
    console.log(
      `#${String(tc.id).padStart(2, " ")} | ${statusPad} | Eng: ${String(res.engine).padEnd(5, " ")} | Lat: ${String(latency).padStart(4, " ")}ms | Expected: "${tc.expectedAnswer}" | Got: "${ansShort}"`
    );
  }

  // Calculate LOCAL statistics
  localLatencies.sort((a, b) => a - b);
  const localP50 = localLatencies.length > 0 ? localLatencies[Math.floor(localLatencies.length * 0.5)] : 0;
  const localP95 = localLatencies.length > 0 ? localLatencies[Math.floor(localLatencies.length * 0.95)] : 0;
  const localMean = localLatencies.length > 0 ? Math.round(localLatencies.reduce((a, b) => a + b, 0) / localLatencies.length) : 0;
  const localMin = localLatencies.length > 0 ? localLatencies[0] : 0;
  const localMax = localLatencies.length > 0 ? localLatencies[localLatencies.length - 1] : 0;

  console.log("\n========================================================================");
  console.log(`   SUITE RESULT: ${passed}/${PRECISION_TEST_CASES.length} PASS (${Math.round((passed / PRECISION_TEST_CASES.length) * 100)}%)`);
  console.log(`   LOCAL Latency Stats: Min=${localMin}ms, P50=${localP50}ms, Mean=${localMean}ms, P95=${localP95}ms, Max=${localMax}ms`);
  console.log("========================================================================");

  const outputPath = path.join(process.cwd(), "server", "checkpoint_phase4_precision_results.json");
  fs.writeFileSync(
    outputPath,
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        totalCases: PRECISION_TEST_CASES.length,
        passed,
        failed,
        accuracyRate: Math.round((passed / PRECISION_TEST_CASES.length) * 100),
        localLatencyStats: {
          min: localMin,
          p50: localP50,
          mean: localMean,
          p95: localP95,
          max: localMax,
        },
        results,
      },
      null,
      2
    )
  );

  console.log(`Saved detailed report to ${outputPath}`);
}

runPrecisionSuite().catch(console.error);
