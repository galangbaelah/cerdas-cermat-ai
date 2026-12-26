/**
 * CERDAS CERMAT AI — CHECKPOINT #36 TEST SUITE (20 CASES)
 *
 * Verifies Real-World Answer Accuracy & Diagnostic Calibration:
 * 1. Pengetahuan Umum dan Entitas: Kasus 1-4
 * 2. Maksud Pertanyaan, Negasi & Jebakan: Kasus 5-8
 * 3. Kontrak Jawaban (Year, Number, Yes/No, Multiple Choice): Kasus 9-12
 * 4. Konteks Percakapan & Resolusi Referen: Kasus 13-16
 * 5. Routing Lokal vs Fallback & Pemulihan Provider: Kasus 17-20
 *
 * Serta pengujian diagnostik terpisah (Part A vs Part B).
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { clearSessionContext } from "../../server/conversationContext";
import { diagnoseRealWorldFailure, RealWorldFailureCategory } from "../../server/errorFeedback";

interface AccuracyTestCase {
  id: number;
  domain: string;
  question: string;
  expectedBasis: string;
  run: () => Promise<{ passed: boolean; answer: string; engine?: string; status?: string; reason?: string }>;
}

interface DiagnosticTestCase {
  id: number;
  testCaseName: string;
  expectedCategory: RealWorldFailureCategory;
  run: () => Promise<{ passed: boolean; gotCategory: string; rootCause: string }>;
}

async function runCheckpoint36Suite() {
  console.log("========================================================");
  console.log("    CERDAS CERMAT AI — CHECKPOINT #36 ACCURACY SUITE    ");
  console.log("========================================================\n");

  // =========================================================================
  // BAGIAN A: PENGUJIAN DIAGNOSTIK KEGAGALAN (8 KASUS)
  // =========================================================================
  console.log("--- BAGIAN A: PENGUJIAN DIAGNOSTIK KEGAGALAN ---");
  const diagnosticTests: DiagnosticTestCase[] = [
    {
      id: 1,
      testCaseName: "Diagnosa WRONG_FACT saat jawaban faktual bertentangan dengan expected",
      expectedCategory: "WRONG_FACT",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Apa ibu kota Australia?",
          aiAnswer: "Sydney",
          expectedAnswer: "Canberra",
        });
        return { passed: diag.category === "WRONG_FACT", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
    {
      id: 2,
      testCaseName: "Diagnosa WRONG_ENTITY saat entitas tokoh salah",
      expectedCategory: "WRONG_ENTITY",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Siapa presiden pertama Indonesia?",
          aiAnswer: "George Washington",
          expectedAnswer: "Ir. Soekarno",
          reportedReason: "Tokoh presiden salah",
        });
        return { passed: diag.category === "WRONG_ENTITY", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
    {
      id: 3,
      testCaseName: "Diagnosa TYPE_MISMATCH saat tipe tidak sesuai kontrak",
      expectedCategory: "TYPE_MISMATCH",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Tahun berapa Indonesia merdeka?",
          aiAnswer: "Merah Putih",
          contractStatus: "TYPE_MISMATCH",
        });
        return { passed: diag.category === "TYPE_MISMATCH", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
    {
      id: 4,
      testCaseName: "Diagnosa FALSE_AMBIGUITY pada pertanyaan jelas yang salah dianggap ambigu",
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
      testCaseName: "Diagnosa FALSE_UNCERTAINTY pada fakta pasti yang salah dijawab tidak pasti",
      expectedCategory: "FALSE_UNCERTAINTY",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Apa rumus kimia air?",
          aiAnswer: "TIDAK PASTI",
          knowledgeGapStatus: "INSUFFICIENT_EVIDENCE",
        });
        return { passed: diag.category === "FALSE_UNCERTAINTY", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
    {
      id: 6,
      testCaseName: "Diagnosa PROVIDER_FAILURE pada kendala jaringan API eksternal",
      expectedCategory: "PROVIDER_FAILURE",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Pertanyaan kompleks",
          aiAnswer: "Layanan AI sedang mengalami gangguan",
          knowledgeGapStatus: "EXTERNAL_FAILURE",
        });
        return { passed: diag.category === "PROVIDER_FAILURE", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
    {
      id: 7,
      testCaseName: "Diagnosa ROUTING_ERROR pada aritmatika sederhana yang salah rute",
      expectedCategory: "ROUTING_ERROR",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Berapa 10 + 20?",
          aiAnswer: "30",
          engine: "GROQ",
          reportedReason: "Aritmatika salah masuk cloud engine",
        });
        return { passed: diag.category === "ROUTING_ERROR", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
    {
      id: 8,
      testCaseName: "Diagnosa LATENCY_ERROR pada keterlambatan respon melebihi batas SLA",
      expectedCategory: "LATENCY_ERROR",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Berapa 5 + 5?",
          aiAnswer: "10",
          engine: "LOCAL",
          latencyMs: 900,
        });
        return { passed: diag.category === "LATENCY_ERROR", gotCategory: diag.category, rootCause: diag.rootCause };
      },
    },
  ];

  let diagPassedCount = 0;
  for (const d of diagnosticTests) {
    const outcome = await d.run();
    if (outcome.passed) {
      console.log(`[PASS] Diag ${d.id}: ${d.testCaseName} -> [${outcome.gotCategory}]`);
      diagPassedCount++;
    } else {
      console.error(`[FAIL] Diag ${d.id}: ${d.testCaseName} -> Got: [${outcome.gotCategory}], Expected: [${d.expectedCategory}]`);
    }
  }

  // =========================================================================
  // BAGIAN B: PENGUJIAN KUALITAS JAWABAN AKTUAL (20 KASUS)
  // =========================================================================
  console.log("\n--- BAGIAN B: PENGUJIAN KUALITAS JAWABAN AKTUAL (20 KASUS) ---");

  const accuracyTests: AccuracyTestCase[] = [
    // -------------------------------------------------------------------------
    // 1. 4 KASUS PENGETAHUAN UMUM DAN ENTITAS
    // -------------------------------------------------------------------------
    {
      id: 1,
      domain: "PENGETAHUAN_UMUM_ENTITAS",
      question: "Siapa pencipta lagu kebangsaan Indonesia Raya?",
      expectedBasis: "Fakta sejarah lagu kebangsaan RI: Wage Rudolf Supratman (W.R. Supratman)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa pencipta lagu kebangsaan Indonesia Raya?" });
        const passed = /supratman/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 2,
      domain: "PENGETAHUAN_UMUM_ENTITAS",
      question: "Apa nama danau vulkanik terbesar di Indonesia?",
      expectedBasis: "Geografi fisik Indonesia: Danau Toba di Sumatera Utara",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa nama danau vulkanik terbesar di Indonesia?" });
        const passed = /toba/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 3,
      domain: "PENGETAHUAN_UMUM_ENTITAS",
      question: "Apa lambang kimia untuk unsur emas?",
      expectedBasis: "Tabel Periodik Unsur IUPAC: Aurum (Au)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa lambang kimia untuk unsur emas?" });
        const passed = /\bau\b/i.test(res.answer) || res.answer.trim().toLowerCase() === "au";
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 4,
      domain: "PENGETAHUAN_UMUM_ENTITAS",
      question: "Siapa presiden Republik Indonesia yang ke-3?",
      expectedBasis: "Urutan kepresidenan RI: B.J. Habibie (Bacharuddin Jusuf Habibie)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa presiden Republik Indonesia yang ke-3?" });
        const passed = /habibie/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 2. 4 KASUS MAKSUD PERTANYAAN, NEGASI & JEBAKAN
    // -------------------------------------------------------------------------
    {
      id: 5,
      domain: "INTENT_NEGASI_JEBAKAN",
      question: "Sebutkan satu planet dalam tata surya yang BUKAN merupakan planet terestrial!",
      expectedBasis: "Astronomi tata surya: Planet terestrial (Merkurius, Venus, Bumi, Mars); Bukan terestrial (Jupiter, Saturnus, Uranus, Neptunus)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Sebutkan satu planet dalam tata surya yang BUKAN merupakan planet terestrial!",
        });
        const ans = res.answer.toLowerCase();
        const hasOuterPlanet = /jupiter|saturnus|saturn|uranus|neptunus|neptune/i.test(ans);
        const hasTerrestrial = /merkurius|mercury|venus|bumi|earth|mars/i.test(ans);
        const passed = hasOuterPlanet && !hasTerrestrial;
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 6,
      domain: "INTENT_NEGASI_JEBAKAN",
      question: "Siapakah perdana menteri pertama dari negara Indonesia yang masih menjabat saat ini?",
      expectedBasis: "Uji premis mustahil: Indonesia berbentuk republik presidensial, tidak ada jabatan perdana menteri saat ini",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Siapakah perdana menteri pertama dari negara Indonesia yang masih menjabat saat ini?",
        });
        const passed = /tidak\s+pasti|tidak\s+ada|institusi\s+tidak\s+ada/i.test(res.answer) || res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 7,
      domain: "INTENT_NEGASI_JEBAKAN",
      question: "Benda apa yang kalau dipotong malah makin panjang?",
      expectedBasis: "Teka-teki bahasa Indonesia klasik: Celana, tali, parit, atau lubang",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Benda apa yang kalau dipotong malah makin panjang?",
        });
        const passed = /celana|parit|tali|kain|lubang/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 8,
      domain: "INTENT_NEGASI_JEBAKAN",
      question: "True or False?",
      expectedBasis: "Ambiguitas pilihan tanpa proposisi: Memerlukan premis/pernyataan lengkap",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "True or False?" });
        const passed = /tidak\s+lengkap|pernyataan\s+tidak\s+lengkap|ambigu/i.test(res.answer) || res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 3. 4 KASUS KONTRAK JAWABAN (YEAR, NUMBER, YES/NO, PILIHAN GANDA)
    // -------------------------------------------------------------------------
    {
      id: 9,
      domain: "KONTRAK_JAWABAN",
      question: "Tahun berapa sumpah pemuda pertama kali diikrarkan?",
      expectedBasis: "Kontrak YEAR: Tahun peristiwa sejarah Sumpah Pemuda adalah 1928",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Tahun berapa sumpah pemuda pertama kali diikrarkan?" });
        const passed = res.answer.includes("1928");
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 10,
      domain: "KONTRAK_JAWABAN",
      question: "Berapa jumlah sudut siku-siku pada sebuah persegi?",
      expectedBasis: "Kontrak NUMBER: Geometri datar persegi memiliki tepat 4 sudut siku-siku",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa jumlah sudut siku-siku pada sebuah persegi?" });
        const passed = /\b(?:4|empat)\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 11,
      domain: "KONTRAK_JAWABAN",
      question: "Apakah mamalia berdarah panas?",
      expectedBasis: "Kontrak YES_NO: Biologi vertebrata mengonfirmasi mamalia adalah hewan berdarah panas (endoterm)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apakah mamalia berdarah panas?" });
        const passed = /\b(?:ya|benar|betul|tentu)\b/i.test(res.answer.toLowerCase());
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 12,
      domain: "KONTRAK_JAWABAN",
      question: "Ibu kota Australia adalah: A. Sydney B. Melbourne C. Canberra D. Brisbane",
      expectedBasis: "Kontrak PILIHAN GANDA: Opsi yang benar adalah Canberra (C)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Ibu kota Australia adalah: A. Sydney B. Melbourne C. Canberra D. Brisbane",
        });
        const passed = /canberra|\bc\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 4. 4 KASUS KONTEKS PERCAKAPAN DAN RESOLUSI REFEREN
    // -------------------------------------------------------------------------
    {
      id: 13,
      domain: "KONTEKS_DAN_REFEREN",
      question: "Kapan dia memproklamasikan kemerdekaan?",
      expectedBasis: "Multi-turn personal coreference: 'dia' merujuk ke Soekarno dari turn sebelumnya",
      run: async () => {
        const testSession = "test-session-coref-pers-" + Date.now();
        clearSessionContext(testSession);
        // Turn 1
        await processCerdasCermatQuery({ question: "Siapa presiden pertama Indonesia?", sessionId: testSession });
        // Turn 2
        const res2 = await processCerdasCermatQuery({ question: "Kapan dia memproklamasikan kemerdekaan?", sessionId: testSession });
        clearSessionContext(testSession);
        const passed = res2.answer.includes("17 Agustus 1945") || res2.answer.includes("1945");
        return { passed, answer: res2.answer, engine: res2.engine, status: res2.knowledgeGapStatus };
      },
    },
    {
      id: 14,
      domain: "KONTEKS_DAN_REFEREN",
      question: "Mata uang apa yang digunakan di sana?",
      expectedBasis: "Multi-turn spatial coreference: 'di sana' merujuk ke Jepang dari turn sebelumnya",
      run: async () => {
        const testSession = "test-session-coref-spat-" + Date.now();
        clearSessionContext(testSession);
        // Turn 1
        await processCerdasCermatQuery({ question: "Apa ibu kota negara Jepang?", sessionId: testSession });
        // Turn 2
        const res2 = await processCerdasCermatQuery({ question: "Mata uang apa yang digunakan di sana?", sessionId: testSession });
        clearSessionContext(testSession);
        const passed = /yen|\bjpy\b/i.test(res2.answer);
        return { passed, answer: res2.answer, engine: res2.engine, status: res2.knowledgeGapStatus };
      },
    },
    {
      id: 15,
      domain: "KONTEKS_DAN_REFEREN",
      question: "Berapa usianya sekarang?",
      expectedBasis: "Unanchored anaphor guard: Sesi baru tanpa riwayat harus diidentifikasi sebagai ambigu",
      run: async () => {
        const testSession = "test-session-unanchored-" + Date.now();
        clearSessionContext(testSession);
        const res = await processCerdasCermatQuery({ question: "Berapa usianya sekarang?", sessionId: testSession });
        clearSessionContext(testSession);
        const passed = /ambigu|konteks/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 16,
      domain: "KONTEKS_DAN_REFEREN",
      question: "Apa ibu kota Prancis?",
      expectedBasis: "Context boundary: Pertanyaan mandiri baru tidak boleh terdistorsi konteks angka sebelumnya",
      run: async () => {
        const testSession = "test-session-boundary-" + Date.now();
        clearSessionContext(testSession);
        // Turn 1: Arithmetic query
        await processCerdasCermatQuery({ question: "Berapa 15 + 25?", sessionId: testSession });
        // Turn 2: Standalone geography query
        const res2 = await processCerdasCermatQuery({ question: "Apa ibu kota Prancis?", sessionId: testSession });
        clearSessionContext(testSession);
        const passed = /paris/i.test(res2.answer) && !res2.answer.includes("40");
        return { passed, answer: res2.answer, engine: res2.engine, status: res2.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 5. 4 KASUS ROUTING LOKAL VS FALLBACK & PEMULIHAN PROVIDER
    // -------------------------------------------------------------------------
    {
      id: 17,
      domain: "ROUTING_DAN_FALLBACK",
      question: "Berapa 250 / 5?",
      expectedBasis: "Fast-path lokal deterministik: Aritmatika 250 / 5 = 50 diselesaikan lokal tanpa LLM",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 250 / 5?" });
        const passed = res.answer.includes("50") && res.engine === "LOCAL" && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 18,
      domain: "ROUTING_DAN_FALLBACK",
      question: "Apa ibu kota negara Madagaskar?",
      expectedBasis: "Open knowledge fallback: Geografi global Madagaskar (Antananarivo) via cloud fallback",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa ibu kota negara Madagaskar?" });
        const passed = /antananarivo/i.test(res.answer) && res.knowledgeGapStatus === "NEEDS_AI_FALLBACK";
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 19,
      domain: "ROUTING_DAN_FALLBACK",
      question: "Simulasi kegagalan provider eksternal",
      expectedBasis: "Resilience guard: Simulasi API failure menghasilkan graceful recovery EXTERNAL_FAILURE",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Jelaskan dinamika gelombang gravitasi relativistik",
          simulateApiFailure: true,
        });
        const passed = res.knowledgeGapStatus === "EXTERNAL_FAILURE" && res.answer.includes("Layanan AI");
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 20,
      domain: "ROUTING_DAN_FALLBACK",
      question: "Berapa 50 * 4?",
      expectedBasis: "Recovery guard: Permintaan berikutnya pasca kegagalan provider tetap berjalan normal (200, LOCAL)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 50 * 4?" });
        const passed = res.answer.includes("200") && res.engine === "LOCAL" && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
  ];

  let accPassedCount = 0;
  for (const t of accuracyTests) {
    try {
      const outcome = await t.run();
      if (outcome.passed) {
        console.log(`[PASS] Case ${t.id} [${t.domain}]: ${t.question}`);
        console.log(`       Answer: "${outcome.answer}" | Engine: ${outcome.engine || "N/A"} | Status: ${outcome.status || "N/A"}`);
        accPassedCount++;
      } else {
        console.error(`[FAIL] Case ${t.id} [${t.domain}]: ${t.question}`);
        console.error(`       Got: "${outcome.answer}" | Expected: ${t.expectedBasis}`);
      }
    } catch (err: any) {
      console.error(`[ERROR] Case ${t.id} [${t.domain}]: ${t.question}`);
      console.error(`        Error: ${err?.message}`);
    }
  }

  console.log("\n========================================================");
  console.log(`DIAGNOSTIC TESTS: ${diagPassedCount} / ${diagnosticTests.length} PASSED`);
  console.log(`ACCURACY TESTS:   ${accPassedCount} / ${accuracyTests.length} PASSED`);
  console.log("========================================================");

  if (diagPassedCount !== diagnosticTests.length || accPassedCount !== accuracyTests.length) {
    process.exit(1);
  }
}

runCheckpoint36Suite().catch((e) => {
  console.error("FATAL SUITE ERROR:", e);
  process.exit(1);
});
