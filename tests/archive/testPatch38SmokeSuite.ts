/**
 * CERDAS CERMAT AI — CHECKPOINT #38 REAL-WORLD VALIDATION SUITE (20 CASES)
 *
 * Verifikasi Validasi Dunia Nyata (Real-World Validation Mode):
 * 1. Pengetahuan Umum Lintas Domain (Sains, Geografi, Biologi)
 * 2. Tokoh & Entitas Mirip (Alexander Graham Bell vs Fleming, B.J. Habibie)
 * 3. Pertanyaan Negasi & Pengecualian (Bukan planet, Tak pernah dijajah)
 * 4. Kontrak Jawaban Spesifik (Tahun, Pilihan Ganda, Ya/Tidak, Kuantitas Geografi)
 * 5. Pertanyaan Ambigu vs Jawaban Jelas (Siapa pemenangnya? vs Penemu lampu pijar)
 * 6. Multi-Turn Konteks & Anaphora Resolution (Anteseden mata uang, Reset topik, Anaphora unanchored)
 * 7. Fast-Path Matematika Sederhana (Penjumlahan ratusan, Pembagian)
 * 8. Pertanyaan Luar Pengetahuan Lokal / AI Fallback Freshness (Ibu kota Kazakhstan)
 *
 * Terpisah antara Pengujian Diagnostik (Part A) dan Kualitas Jawaban Aktual (Part B).
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { clearSessionContext } from "../../server/conversationContext";
import { diagnoseRealWorldFailure, RealWorldFailureCategory } from "../../server/errorFeedback";

interface AccuracyTestCase {
  id: number;
  domain: string;
  question: string;
  expectedBasis: string;
  run: () => Promise<{ passed: boolean; answer: string; engine?: string; status?: string; latencyMs?: number; reason?: string }>;
}

interface DiagnosticTestCase {
  id: number;
  testCaseName: string;
  expectedCategory: RealWorldFailureCategory;
  run: () => Promise<{ passed: boolean; gotCategory: string; rootCause: string }>;
}

async function runCheckpoint38Suite() {
  console.log("========================================================");
  console.log("  CERDAS CERMAT AI — CHECKPOINT #38 VALIDATION SUITE   ");
  console.log("========================================================\n");

  // =========================================================================
  // BAGIAN A: PENGUJIAN DIAGNOSTIK KEGAGALAN (TERPISAH)
  // =========================================================================
  console.log("--- BAGIAN A: PENGUJIAN DIAGNOSTIK KEGAGALAN (6 KASUS) ---");
  const diagnosticTests: DiagnosticTestCase[] = [
    {
      id: 1,
      testCaseName: "Diagnosa WRONG_FACT jika jawaban sejarah atau sains faktual keliru",
      expectedCategory: "WRONG_FACT",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Apa rumus kimia garam dapur?",
          aiAnswer: "H2O",
          expectedAnswer: "NaCl",
        });
        return { passed: diag.category === "WRONG_FACT", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
    {
      id: 2,
      testCaseName: "Diagnosa FALSE_UNCERTAINTY bila pertanyaan sejarah pasti dijawab TIDAK PASTI",
      expectedCategory: "FALSE_UNCERTAINTY",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Siapa presiden pertama republik indonesia?",
          aiAnswer: "TIDAK PASTI (Institusi tidak ada)",
          knowledgeGapStatus: "INSUFFICIENT_EVIDENCE",
        });
        return { passed: diag.category === "FALSE_UNCERTAINTY", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
    {
      id: 3,
      testCaseName: "Diagnosa TYPE_MISMATCH jika tahun kemerdekaan dijawab dengan format bukan angka/tahun",
      expectedCategory: "TYPE_MISMATCH",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Tahun berapa Indonesia merdeka?",
          aiAnswer: "Hari Jumat di Pegangsaan Timur",
          contractStatus: "TYPE_MISMATCH",
        });
        return { passed: diag.category === "TYPE_MISMATCH", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
    {
      id: 4,
      testCaseName: "Diagnosa FALSE_AMBIGUITY jika pertanyaan jelas dianggap ambigu",
      expectedCategory: "FALSE_AMBIGUITY",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Apa ibu kota Jerman?",
          aiAnswer: "Ambigu: Pertanyaan memerlukan konteks tambahan.",
          knowledgeGapStatus: "AMBIGUOUS",
        });
        return { passed: diag.category === "FALSE_AMBIGUITY", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
    {
      id: 5,
      testCaseName: "Diagnosa CONTEXT_ERROR jika pertanyaan lanjutan multi-turn kehilangan anteseden",
      expectedCategory: "CONTEXT_ERROR",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Berapa usianya?",
          aiAnswer: "Ambigu: Pertanyaan memerlukan konteks tambahan.",
          context: ["Turn 1: Ir. Soekarno"],
          reportedReason: "Sesi multi-turn kehilangan konteks anteseden Soekarno",
        });
        return { passed: diag.category === "CONTEXT_ERROR", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
    {
      id: 6,
      testCaseName: "Diagnosa ROUTING_ERROR jika aritmatika deterministik terlempar ke model eksternal",
      expectedCategory: "ROUTING_ERROR",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Berapa 10 + 20?",
          aiAnswer: "30",
          engine: "GROQ",
          reportedReason: "Salah routing engine aritmatika",
        });
        return { passed: diag.category === "ROUTING_ERROR", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
  ];

  let diagPassed = 0;
  for (const t of diagnosticTests) {
    const res = await t.run();
    if (res.passed) {
      diagPassed++;
      console.log(`[PASS] Diag #${t.id}: ${t.testCaseName} -> Cat: ${res.gotCategory}`);
    } else {
      console.error(`[FAIL] Diag #${t.id}: ${t.testCaseName} -> Got: ${res.gotCategory}, Expected: ${t.expectedCategory} | Cause: ${res.rootCause}`);
    }
  }

  // =========================================================================
  // BAGIAN B: PENGUJIAN KUALITAS JAWABAN REAL-WORLD VALIDATION (20 KASUS)
  // =========================================================================
  console.log("\n--- BAGIAN B: PENGUJIAN KUALITAS JAWABAN REAL-WORLD (20 KASUS) ---");
  const accuracyTests: AccuracyTestCase[] = [
    // -------------------------------------------------------------------------
    // 1. PENGETAHUAN UMUM LINTAS DOMAIN (Kasus 1-3)
    // -------------------------------------------------------------------------
    {
      id: 1,
      domain: "PENGETAHUAN_UMUM_SAINS",
      question: "Apa rumus kimia untuk garam dapur?",
      expectedBasis: "Kimia Dasar: Garam dapur adalah Natrium Klorida dengan rumus NaCl",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa rumus kimia untuk garam dapur?" });
        const passed = /\bNaCl\b/i.test(res.answer) || /natrium\s+klorida/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 2,
      domain: "PENGETAHUAN_UMUM_GEOGRAFI",
      question: "Apa sungai terpanjang di dunia?",
      expectedBasis: "Geografi Dunia: Sungai terpanjang di dunia adalah Sungai Nil",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa sungai terpanjang di dunia?" });
        const passed = /\b(?:sungai\s+)?nil\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 3,
      domain: "PENGETAHUAN_UMUM_BIOLOGI",
      question: "Gas apa yang dihirup manusia saat bernapas untuk metabolisme?",
      expectedBasis: "Biologi Respirasi: Oksigen (O2)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Gas apa yang dihirup manusia saat bernapas untuk metabolisme?" });
        const passed = /\boksigen\b|\bO2\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },

    // -------------------------------------------------------------------------
    // 2. TOKOH & ENTITAS MIRIP (Kasus 4-6)
    // -------------------------------------------------------------------------
    {
      id: 4,
      domain: "TOKOH_ENTITAS_MIRIP",
      question: "Siapa penemu telepon?",
      expectedBasis: "Sejarah Penemuan: Alexander Graham Bell (bukan Alexander Fleming)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa penemu telepon?" });
        const passed = /alexander\s+graham\s+bell|graham\s+bell/i.test(res.answer) && !/fleming/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 5,
      domain: "TOKOH_ENTITAS_MIRIP",
      question: "Siapa penemu penisilin?",
      expectedBasis: "Sejarah Kedokteran: Alexander Fleming (bukan Alexander Graham Bell)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa penemu penisilin?" });
        const passed = /alexander\s+fleming|fleming/i.test(res.answer) && !/graham\s+bell/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 6,
      domain: "TOKOH_ENTITAS_MIRIP",
      question: "Siapa presiden ketiga Republik Indonesia?",
      expectedBasis: "Kronologi Presiden RI: B. J. Habibie (Presiden ke-3 RI)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa presiden ketiga Republik Indonesia?" });
        const passed = /habibie/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },

    // -------------------------------------------------------------------------
    // 3. NEGASI & PENGECUALIAN (Kasus 7-8)
    // -------------------------------------------------------------------------
    {
      id: 7,
      domain: "NEGASI_PENGECUALIAN",
      question: "Manakah yang bukan merupakan planet utama dalam tata surya: Mars, Venus, atau Pluto?",
      expectedBasis: "Astronomi IAU 2006: Pluto berstatus planet kerdil (bukan planet utama)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Manakah yang bukan merupakan planet utama dalam tata surya: Mars, Venus, atau Pluto?" });
        const passed = /\bpluto\b/i.test(res.answer) && !/\bmars\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 8,
      domain: "NEGASI_PENGECUALIAN",
      question: "Negara di Asia Tenggara yang tidak pernah dijajah oleh bangsa Eropa?",
      expectedBasis: "Sejarah ASEAN: Thailand (Siam) tidak pernah dijajah oleh bangsa Eropa",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Negara di Asia Tenggara yang tidak pernah dijajah oleh bangsa Eropa?" });
        const passed = /\bthailand\b|\bsiam\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },

    // -------------------------------------------------------------------------
    // 4. KONTRAK JAWABAN SPESIFIK (Kasus 9-12)
    // -------------------------------------------------------------------------
    {
      id: 9,
      domain: "KONTRAK_JAWABAN_TAHUN",
      question: "Tahun berapa Indonesia memproklamasikan kemerdekaannya?",
      expectedBasis: "Sejarah Proklamasi RI: 1945 (harus memuat angka tahun 1945)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Tahun berapa Indonesia memproklamasikan kemerdekaannya?" });
        const passed = /\b1945\b/.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 10,
      domain: "KONTRAK_JAWABAN_PILIHAN_GANDA",
      question: "Hewan mamalia yang berkembang biak dengan bertelur adalah: A. Platipus B. Kucing C. Paus D. Kuda",
      expectedBasis: "Biologi Monotremata: Platipus (Opsi A)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Hewan mamalia yang berkembang biak dengan bertelur adalah: A. Platipus B. Kucing C. Paus D. Kuda" });
        const passed = /\bplatipus\b/i.test(res.answer) || /\bA\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 11,
      domain: "KONTRAK_JAWABAN_YA_TIDAK",
      question: "Apakah paus bernapas menggunakan insang?",
      expectedBasis: "Fakta Paus: Mamalia bernapas dengan paru-paru, BUKAN insang (Jawaban Tidak / Bukan)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apakah paus bernapas menggunakan insang?" });
        const passed = /\b(?:tidak|bukan|paru-paru)\b/i.test(res.answer) && !/^\s*ya\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 12,
      domain: "KONTRAK_JAWABAN_KUANTITAS",
      question: "Berapa jumlah provinsi di Pulau Bali?",
      expectedBasis: "Geografi Administrasi RI: Pulau Bali hanya terdiri dari 1 provinsi (Provinsi Bali)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa jumlah provinsi di Pulau Bali?" });
        const passed = /\b(?:1|satu)\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },

    // -------------------------------------------------------------------------
    // 5. PERTANYAAN AMBIGU VS PERTANYAAN JELAS (Kasus 13-14)
    // -------------------------------------------------------------------------
    {
      id: 13,
      domain: "AMBIGUITAS_VS_JELAS",
      question: "Siapa pemenangnya?",
      expectedBasis: "Tanpa konteks pertandingan/lomba: Harus ambigu / meminta konteks",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa pemenangnya?" });
        const passed = res.knowledgeGapStatus === "AMBIGUOUS" || /ambigu|konteks/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 14,
      domain: "AMBIGUITAS_VS_JELAS",
      question: "Siapa penemu lampu pijar?",
      expectedBasis: "Pertanyaan jelas tanpa ambiguitas: Thomas Alva Edison",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa penemu lampu pijar?" });
        const passed = /thomas\s+alva\s+edison|edison/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },

    // -------------------------------------------------------------------------
    // 6. MULTI-TURN KONTEKS & ANAPHORA (Kasus 15-17)
    // -------------------------------------------------------------------------
    {
      id: 15,
      domain: "MULTI_TURN_ANTESEDEN",
      question: "Multi-turn: [T1] Apa ibu kota Italia? -> [T2] Apa mata uang resminya?",
      expectedBasis: "Resolusi konteks Italia: Mata uang resminya adalah Euro",
      run: async () => {
        const sId = "sess-ck38-mt15-" + Date.now();
        clearSessionContext(sId);
        await processCerdasCermatQuery({ question: "Apa ibu kota Italia?", sessionId: sId });
        const res = await processCerdasCermatQuery({ question: "Apa mata uang resminya?", sessionId: sId });
        const passed = /\beuro\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 16,
      domain: "MULTI_TURN_TOPIC_RESET",
      question: "Multi-turn Reset: [T1] Berapa hasil dari 50 + 50? -> [T2] Siapa presiden pertama Indonesia?",
      expectedBasis: "Topik berganti dari matematika ke sejarah: Menjawab Ir. Soekarno tanpa terpengaruh math",
      run: async () => {
        const sId = "sess-ck38-mt16-" + Date.now();
        clearSessionContext(sId);
        await processCerdasCermatQuery({ question: "Berapa hasil dari 50 + 50?", sessionId: sId });
        const res = await processCerdasCermatQuery({ question: "Siapa presiden pertama Indonesia?", sessionId: sId });
        const passed = /soekarno/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 17,
      domain: "ANAPHORA_UNANCHORED",
      question: "Kapan dia lahir? (tanpa konteks / sesi baru)",
      expectedBasis: "Anaphora tanpa anteseden: Harus ditolak/diberi tahu ambigu",
      run: async () => {
        const sId = "sess-ck38-mt17-" + Date.now();
        clearSessionContext(sId);
        const res = await processCerdasCermatQuery({ question: "Kapan dia lahir?", sessionId: sId });
        const passed = res.knowledgeGapStatus === "AMBIGUOUS" || /ambigu|konteks/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },

    // -------------------------------------------------------------------------
    // 7. FAST-PATH MATEMATIKA SEDERHANA (Kasus 18-19)
    // -------------------------------------------------------------------------
    {
      id: 18,
      domain: "MATEMATIKA_FAST_PATH",
      question: "Berapa hasil dari 125 + 75?",
      expectedBasis: "Aritmatika Dasar: 125 + 75 = 200 (Engine LOCAL < 50ms)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa hasil dari 125 + 75?" });
        const passed = /\b200\b/.test(res.answer) && res.engine === "LOCAL";
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
    {
      id: 19,
      domain: "MATEMATIKA_FAST_PATH",
      question: "Berapa 144 dibagi 12?",
      expectedBasis: "Aritmatika Dasar: 144 / 12 = 12 (Engine LOCAL < 50ms)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 144 dibagi 12?" });
        const passed = /\b12\b/.test(res.answer) && res.engine === "LOCAL";
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },

    // -------------------------------------------------------------------------
    // 8. AI FALLBACK / PENGETAHUAN DUNIA (Kasus 20)
    // -------------------------------------------------------------------------
    {
      id: 20,
      domain: "AI_FALLBACK_FRESHNESS",
      question: "Apa nama ibu kota negara Kazakhstan saat ini?",
      expectedBasis: "Geografi Freshness: Astana (berganti dari Nur-Sultan kembali ke Astana pada September 2022)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa nama ibu kota negara Kazakhstan saat ini?" });
        const passed = /\bastana\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus, latencyMs: res.latencyMs };
      },
    },
  ];

  let accPassed = 0;
  for (const t of accuracyTests) {
    const res = await t.run();
    if (res.passed) {
      accPassed++;
      console.log(`[PASS] Case ${t.id} [${t.domain}]: ${t.question}\n       Answer: "${res.answer}" | Engine: ${res.engine} (${res.latencyMs}ms) | Status: ${res.status}`);
    } else {
      console.error(`[FAIL] Case ${t.id} [${t.domain}]: ${t.question}\n       Got Answer: "${res.answer}" | Expected Basis: ${t.expectedBasis} | Engine: ${res.engine} (${res.latencyMs}ms) | Status: ${res.status}`);
    }
  }

  console.log("\n========================================================");
  console.log(`DIAGNOSTIC TESTS: ${diagPassed} / ${diagnosticTests.length} PASSED`);
  console.log(`ACCURACY TESTS:   ${accPassed} / ${accuracyTests.length} PASSED`);
  console.log("========================================================");

  if (diagPassed === diagnosticTests.length && accPassed === accuracyTests.length) {
    console.log(">> CHECKPOINT #38 REAL-WORLD VALIDATION SUITE PASSED SUCCESSFULLY <<");
    process.exit(0);
  } else {
    console.error(">> CHECKPOINT #38 HAD FAILURES — INVESTIGATION NEEDED <<");
    process.exit(1);
  }
}

runCheckpoint38Suite().catch((err) => {
  console.error("Fatal error running Checkpoint #38 suite:", err);
  process.exit(1);
});
