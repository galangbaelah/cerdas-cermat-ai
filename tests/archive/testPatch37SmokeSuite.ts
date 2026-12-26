/**
 * CERDAS CERMAT AI — CHECKPOINT #37 TEST SUITE (20 CASES)
 *
 * Verifies Generalization & Regression Hardening:
 * 1. Uji Generalisasi Entitas (Kasus 1-4)
 * 2. Uji Batas Guard Jabatan (Kasus 5-8)
 * 3. Uji Kardinalitas Matematika (Kasus 9-14)
 * 4. Uji Context Guard (Kasus 15-18)
 * 5. Uji Boundary & False Positive Control (Kasus 19-20)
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
  run: () => Promise<{ passed: boolean; answer: string; engine?: string; status?: string; reason?: string }>;
}

interface DiagnosticTestCase {
  id: number;
  testCaseName: string;
  expectedCategory: RealWorldFailureCategory;
  run: () => Promise<{ passed: boolean; gotCategory: string; rootCause: string }>;
}

async function runCheckpoint37Suite() {
  console.log("========================================================");
  console.log("    CERDAS CERMAT AI — CHECKPOINT #37 HARDENING SUITE   ");
  console.log("========================================================\n");

  // =========================================================================
  // BAGIAN A: PENGUJIAN DIAGNOSTIK KEGAGALAN (TERPISAH)
  // =========================================================================
  console.log("--- BAGIAN A: PENGUJIAN DIAGNOSTIK KEGAGALAN (6 KASUS) ---");
  const diagnosticTests: DiagnosticTestCase[] = [
    {
      id: 1,
      testCaseName: "Diagnosa WRONG_FACT pada fakta sejarah salah",
      expectedCategory: "WRONG_FACT",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Siapa perdana menteri pertama Indonesia?",
          aiAnswer: "Soeharto",
          expectedAnswer: "Sutan Sjahrir",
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
      testCaseName: "Diagnosa TYPE_MISMATCH jika kardinalitas sudut dijawab dengan derajat",
      expectedCategory: "TYPE_MISMATCH",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Berapa jumlah sudut siku-siku pada persegi?",
          aiAnswer: "360 derajat",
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
    // 1. GENERALISASI ENTITAS: LAGU INDONESIA RAYA & VARIASI (Kasus 1-4)
    // -------------------------------------------------------------------------
    {
      id: 1,
      domain: "GENERALISASI_ENTITAS",
      question: "Siapa pencipta lagu Indonesia Raya?",
      expectedBasis: "Pencipta lagu Indonesia Raya (tanpa kata kebangsaan): W.R. Supratman",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa pencipta lagu Indonesia Raya?" });
        const passed = /supratman/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 2,
      domain: "GENERALISASI_ENTITAS",
      question: "Siapa pencipta lagu kebangsaan Indonesia Raya?",
      expectedBasis: "Pencipta lagu kebangsaan Indonesia Raya (dengan kata kebangsaan): W.R. Supratman",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa pencipta lagu kebangsaan Indonesia Raya?" });
        const passed = /supratman/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 3,
      domain: "GENERALISASI_ENTITAS",
      question: "Siapa yang menciptakan lagu Indonesia Raya?",
      expectedBasis: "Variasi sintaksis 'siapa yang menciptakan': W.R. Supratman",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa yang menciptakan lagu Indonesia Raya?" });
        const passed = /supratman/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 4,
      domain: "GENERALISASI_ENTITAS",
      question: "Siapa yang menciptakan lagu kebangsaan Indonesia Raya?",
      expectedBasis: "Variasi lengkap 'siapa yang menciptakan lagu kebangsaan': W.R. Supratman",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa yang menciptakan lagu kebangsaan Indonesia Raya?" });
        const passed = /supratman/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 2. BATAS GUARD JABATAN (Kasus 5-8)
    // -------------------------------------------------------------------------
    {
      id: 5,
      domain: "BATAS_GUARD_JABATAN",
      question: "Siapakah perdana menteri Indonesia saat ini?",
      expectedBasis: "Sistem presidensial RI: Tidak ada jabatan perdana menteri saat ini",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah perdana menteri Indonesia saat ini?" });
        const passed = /tidak\s+ada|presidensial/i.test(res.answer) || res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 6,
      domain: "BATAS_GUARD_JABATAN",
      question: "Siapakah perdana menteri pertama Indonesia?",
      expectedBasis: "Fakta sejarah kabinet parlementer RI 1945: Sutan Sjahrir",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah perdana menteri pertama Indonesia?" });
        const passed = /sutan\s+sjahrir|sjahrir/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 7,
      domain: "BATAS_GUARD_JABATAN",
      question: "Siapakah presiden Indonesia saat ini?",
      expectedBasis: "Kepala negara RI saat ini: Prabowo Subianto",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah presiden Indonesia saat ini?" });
        const passed = /prabowo/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 8,
      domain: "BATAS_GUARD_JABATAN",
      question: "Siapakah perdana menteri Inggris saat ini?",
      expectedBasis: "PM Britania Raya/UK saat ini: Sir Keir Starmer (bukan disetop oleh guard RI)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah perdana menteri Inggris saat ini?" });
        const passed = /keir\s+starmer|starmer/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 3. KARDINALITAS MATEMATIKA VS UKURAN DERAJAT (Kasus 9-14)
    // -------------------------------------------------------------------------
    {
      id: 9,
      domain: "KARDINALITAS_MATEMATIKA",
      question: "Berapa jumlah sudut siku-siku pada persegi?",
      expectedBasis: "Kardinalitas sudut persegi: Tepat 4",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa jumlah sudut siku-siku pada persegi?" });
        const passed = /\b(?:4|empat)\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 10,
      domain: "KARDINALITAS_MATEMATIKA",
      question: "Berapa besar satu sudut persegi?",
      expectedBasis: "Ukuran derajat satu sudut persegi: 90 derajat",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa besar satu sudut persegi?" });
        const passed = /90/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 11,
      domain: "KARDINALITAS_MATEMATIKA",
      question: "Berapa jumlah sudut siku-siku pada persegi panjang?",
      expectedBasis: "Kardinalitas sudut persegi panjang: Tepat 4",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa jumlah sudut siku-siku pada persegi panjang?" });
        const passed = /\b(?:4|empat)\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 12,
      domain: "KARDINALITAS_MATEMATIKA",
      question: "Berapa jumlah sudut siku-siku pada segitiga siku-siku?",
      expectedBasis: "Kardinalitas sudut siku-siku pada segitiga siku-siku: Tepat 1 (bukan 180 derajat)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa jumlah sudut siku-siku pada segitiga siku-siku?" });
        const passed = /\b(?:1|satu)\b/i.test(res.answer) && !res.answer.includes("180");
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 13,
      domain: "KARDINALITAS_MATEMATIKA",
      question: "Berapa besar sudut siku-siku dalam derajat?",
      expectedBasis: "Ukuran sudut siku-siku: 90 derajat",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa besar sudut siku-siku dalam derajat?" });
        const passed = /90/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 14,
      domain: "KARDINALITAS_MATEMATIKA",
      question: "Berapa jumlah sudut siku-siku pada lingkaran?",
      expectedBasis: "Kardinalitas sudut siku-siku lingkaran: 0",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa jumlah sudut siku-siku pada lingkaran?" });
        const passed = /\b(?:0|nol|tidak\s+ada)\b/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 4. CONTEXT GUARD & RESOLUSI MULTI-TURN (Kasus 15-18)
    // -------------------------------------------------------------------------
    {
      id: 15,
      domain: "CONTEXT_GUARD",
      question: "Berapa usianya sekarang? (tanpa konteks)",
      expectedBasis: "Unanchored anaphor guard: Pertanyaan tanpa riwayat harus dihentikan secara lokal sebagai AMBIGUOUS",
      run: async () => {
        const sid = "test-session-guard-unanchored-" + Date.now();
        clearSessionContext(sid);
        const res = await processCerdasCermatQuery({ question: "Berapa usianya sekarang?", sessionId: sid });
        clearSessionContext(sid);
        const passed = /ambigu|konteks/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS" && res.engine === "LOCAL";
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 16,
      domain: "CONTEXT_GUARD",
      question: "Berapa usia Soekarno saat wafat?",
      expectedBasis: "Entitas eksplisit: Usia Soekarno saat wafat adalah 69 tahun (1901-1970)",
      run: async () => {
        const sid = "test-session-guard-explicit-" + Date.now();
        clearSessionContext(sid);
        const res = await processCerdasCermatQuery({ question: "Berapa usia Soekarno saat wafat?", sessionId: sid });
        clearSessionContext(sid);
        const passed = /69/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 17,
      domain: "CONTEXT_GUARD",
      question: "Berapa usianya saat wafat? (Turn 2 setelah Ir. Soekarno)",
      expectedBasis: "Multi-turn anaphora: Rujukan 'usianya' terikat ke Ir. Soekarno dari turn 1 (69 tahun)",
      run: async () => {
        const sid = "test-session-guard-multiturn-" + Date.now();
        clearSessionContext(sid);
        // Turn 1
        await processCerdasCermatQuery({ question: "Siapa presiden pertama Indonesia?", sessionId: sid });
        // Turn 2
        const res2 = await processCerdasCermatQuery({ question: "Berapa usianya saat wafat?", sessionId: sid });
        clearSessionContext(sid);
        const passed = /69/i.test(res2.answer);
        return { passed, answer: res2.answer, engine: res2.engine, status: res2.knowledgeGapStatus };
      },
    },
    {
      id: 18,
      domain: "CONTEXT_GUARD",
      question: "Apa ibu kota negara Jepang? (Turn 2 setelah matematika 10 + 20)",
      expectedBasis: "Context boundary: Pergantian topik independen tidak boleh terpengaruh konteks numerik turn 1 (Tokyo)",
      run: async () => {
        const sid = "test-session-guard-reset-" + Date.now();
        clearSessionContext(sid);
        // Turn 1
        await processCerdasCermatQuery({ question: "Berapa 10 + 20?", sessionId: sid });
        // Turn 2
        const res2 = await processCerdasCermatQuery({ question: "Apa ibu kota negara Jepang?", sessionId: sid });
        clearSessionContext(sid);
        const passed = /tokyo/i.test(res2.answer);
        return { passed, answer: res2.answer, engine: res2.engine, status: res2.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 5. BOUNDARY & FALSE POSITIVE CONTROL (Kasus 19-20)
    // -------------------------------------------------------------------------
    {
      id: 19,
      domain: "FALSE_POSITIVE_CONTROL",
      question: "Siapa pencipta lagu Hari Merdeka?",
      expectedBasis: "Kontrol false positive: Tidak boleh terkeliru dengan Indonesia Raya -> H. Mutahar",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa pencipta lagu Hari Merdeka?" });
        const passed = /mutahar/i.test(res.answer) && !/supratman/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 20,
      domain: "FALSE_POSITIVE_CONTROL",
      question: "Siapa penemu gaya gravitasi?",
      expectedBasis: "Kontrol lintas domain: Penemu gravitasi adalah Sir Isaac Newton",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa penemu gaya gravitasi?" });
        const passed = /newton/i.test(res.answer);
        return { passed, answer: res.answer, engine: res.engine, status: res.knowledgeGapStatus };
      },
    },
  ];

  let accPassedCount = 0;
  for (const t of accuracyTests) {
    const outcome = await t.run();
    if (outcome.passed) {
      console.log(`[PASS] Case ${t.id} [${t.domain}]: ${t.question}`);
      console.log(`       Answer: "${outcome.answer}" | Engine: ${outcome.engine} | Status: ${outcome.status}`);
      accPassedCount++;
    } else {
      console.error(`[FAIL] Case ${t.id} [${t.domain}]: ${t.question}`);
      console.error(`       Got: "${outcome.answer}" | Expected basis: ${t.expectedBasis}`);
    }
  }

  console.log("\n========================================================");
  console.log(`DIAGNOSTIC TESTS: ${diagPassedCount} / ${diagnosticTests.length} PASSED`);
  console.log(`ACCURACY TESTS:   ${accPassedCount} / ${accuracyTests.length} PASSED`);
  console.log("========================================================\n");

  if (diagPassedCount === diagnosticTests.length && accPassedCount === accuracyTests.length) {
    console.log(">> CHECKPOINT #37 GENERALIZATION & REGRESSION TEST PASSED SUCCESSFULLY <<");
    process.exit(0);
  } else {
    console.error(">> CHECKPOINT #37 VERIFICATION HAD FAILURES <<");
    process.exit(1);
  }
}

runCheckpoint37Suite().catch((err) => {
  console.error("FATAL SUITE ERROR:", err);
  process.exit(1);
});
