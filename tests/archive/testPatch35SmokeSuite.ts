/**
 * CERDAS CERMAT AI — CHECKPOINT #35 SMOKE TEST SUITE (20 CASES)
 *
 * Verifies Real-World Failure Capture & Diagnosis:
 * 1. Diagnosis kegagalan klasifikasi tipe jawaban (TYPE_MISMATCH & WRONG_ENTITY): Kasus 1-2
 * 2. Deteksi FALSE_AMBIGUITY (pertanyaan jelas vs diagnosa salah ambigu): Kasus 3-4
 * 3. Deteksi FALSE_UNCERTAINTY (fakta pasti vs diagnosa salah tidak pasti): Kasus 5-6
 * 4. Deteksi ROUTING_ERROR, LATENCY_ERROR, & PROVIDER_FAILURE: Kasus 7-12
 * 5. Sanitasi data sensitif (API key/token tidak bocor ke log diagnostik): Kasus 13-16
 * 6. Diagnosis CONTEXT_ERROR & WRONG_INTENT: Kasus 17-18
 * 7. Regresi fitur lama (Checkpoint #33 & #34 baseline guard): Kasus 19-20
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import {
  diagnoseRealWorldFailure,
  sanitizeDiagnosticText,
  addErrorRecord,
  removeErrorRecord,
  RealWorldFailureCategory,
} from "../../server/errorFeedback";

interface SmokeTestCase {
  id: number;
  category:
    | "TYPE_AND_ENTITY_DIAGNOSIS"
    | "FALSE_AMBIGUITY_DETECTION"
    | "FALSE_UNCERTAINTY_DETECTION"
    | "ROUTING_AND_LATENCY_DIAGNOSIS"
    | "PROVIDER_FAILURE_DIAGNOSIS"
    | "SENSITIVE_DATA_SANITIZATION"
    | "INTENT_AND_CONTEXT_DIAGNOSIS"
    | "REGRESSION_GUARD";
  description: string;
  run: () => Promise<{ passed: boolean; answer: string; status?: string; reason?: string }>;
}

async function runCheckpoint35SmokeSuite() {
  console.log("==================================================");
  console.log("   CERDAS CERMAT AI — CHECKPOINT #35 SMOKE SUITE  ");
  console.log("==================================================\n");

  const tests: SmokeTestCase[] = [
    // -------------------------------------------------------------------------
    // 1. TYPE_MISMATCH & WRONG_ENTITY DIAGNOSIS
    // -------------------------------------------------------------------------
    {
      id: 1,
      category: "TYPE_AND_ENTITY_DIAGNOSIS",
      description: "Diagnosa TYPE_MISMATCH: Jawaban melanggar kontrak tipe target",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Pada tahun berapa Indonesia memproklamasikan kemerdekaan?",
          aiAnswer: "Ir. Soekarno dan Mohammad Hatta",
          expectedAnswer: "1945",
          contractStatus: "TYPE_MISMATCH",
          reportedReason: "Jawaban adalah nama tokoh, bukan tahun",
        });
        const passed = diag.category === "TYPE_MISMATCH" && diag.severity === "HIGH";
        return { passed, answer: diag.category, status: diag.rootCause };
      },
    },
    {
      id: 2,
      category: "TYPE_AND_ENTITY_DIAGNOSIS",
      description: "Diagnosa WRONG_ENTITY: Entitas tokoh salah dipilih",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Siapakah presiden pertama Republik Indonesia?",
          aiAnswer: "George Washington",
          expectedAnswer: "Ir. Soekarno",
          reportedReason: "Tokoh yang disebutkan salah untuk presiden Indonesia",
        });
        const passed = diag.category === "WRONG_ENTITY" && diag.severity === "HIGH";
        return { passed, answer: diag.category, status: diag.rootCause };
      },
    },

    // -------------------------------------------------------------------------
    // 2. FALSE_AMBIGUITY DETECTOR
    // -------------------------------------------------------------------------
    {
      id: 3,
      category: "FALSE_AMBIGUITY_DETECTION",
      description: "Deteksi FALSE_AMBIGUITY: Pertanyaan jelas salah dianggap ambigu",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Siapa presiden pertama Republik Indonesia?",
          aiAnswer: "Pertanyaan ambigu, butuh konteks lebih spesifik.",
          knowledgeGapStatus: "AMBIGUOUS",
        });
        const passed = diag.category === "FALSE_AMBIGUITY";
        return { passed, answer: diag.category, status: diag.rootCause };
      },
    },
    {
      id: 4,
      category: "FALSE_AMBIGUITY_DETECTION",
      description: "Live Engine check: 'Apa ibu kota Jerman?' dijawab langsung tanpa minta klarifikasi",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa ibu kota Jerman?" });
        const passed = /berlin/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 3. FALSE_UNCERTAINTY DETECTOR
    // -------------------------------------------------------------------------
    {
      id: 5,
      category: "FALSE_UNCERTAINTY_DETECTION",
      description: "Deteksi FALSE_UNCERTAINTY: Fakta pasti salah dijawab TIDAK PASTI",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Apa rumus kimia air?",
          aiAnswer: "TIDAK PASTI karena bukti tidak mencukupi",
          knowledgeGapStatus: "INSUFFICIENT_EVIDENCE",
        });
        const passed = diag.category === "FALSE_UNCERTAINTY";
        return { passed, answer: diag.category, status: diag.rootCause };
      },
    },
    {
      id: 6,
      category: "FALSE_UNCERTAINTY_DETECTION",
      description: "Live Engine check: 'Berapa 100 + 200?' dijawab 300 tanpa ketidakpastian",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 100 + 200?" });
        const passed = res.answer.includes("300") && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 4. ROUTING & LATENCY DIAGNOSIS
    // -------------------------------------------------------------------------
    {
      id: 7,
      category: "ROUTING_AND_LATENCY_DIAGNOSIS",
      description: "Diagnosa ROUTING_ERROR: Aritmatika sederhana salah rute ke model cloud",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Berapa 5 * 5?",
          aiAnswer: "25",
          engine: "GROQ",
          reportedReason: "Pertanyaan deterministik salah masuk routing cloud",
        });
        const passed = diag.category === "ROUTING_ERROR";
        return { passed, answer: diag.category, status: diag.rootCause };
      },
    },
    {
      id: 8,
      category: "ROUTING_AND_LATENCY_DIAGNOSIS",
      description: "Live Engine check: 'Berapa 25 * 4?' langsung routed ke LOCAL engine",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 25 * 4?" });
        const passed = res.engine === "LOCAL" && res.answer.includes("100");
        return { passed, answer: res.answer, status: res.engine };
      },
    },
    {
      id: 9,
      category: "ROUTING_AND_LATENCY_DIAGNOSIS",
      description: "Diagnosa LATENCY_ERROR: Eksekusi local engine melebihi target SLA (1200ms)",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Berapa 10 + 20?",
          aiAnswer: "30",
          engine: "LOCAL",
          latencyMs: 1200,
        });
        const passed = diag.category === "LATENCY_ERROR";
        return { passed, answer: diag.category, status: diag.rootCause };
      },
    },
    {
      id: 10,
      category: "ROUTING_AND_LATENCY_DIAGNOSIS",
      description: "Diagnosa LATENCY_ERROR: Eksekusi external timeout (9200ms)",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Analisis komparatif filsafat etika",
          aiAnswer: "...",
          engine: "GEMINI",
          latencyMs: 9200,
        });
        const passed = diag.category === "LATENCY_ERROR";
        return { passed, answer: diag.category, status: diag.rootCause };
      },
    },

    // -------------------------------------------------------------------------
    // 5. PROVIDER_FAILURE DIAGNOSIS
    // -------------------------------------------------------------------------
    {
      id: 11,
      category: "PROVIDER_FAILURE_DIAGNOSIS",
      description: "Diagnosa PROVIDER_FAILURE: Kegagalan API eksternal",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Jelaskan struktur kuantum",
          aiAnswer: "Layanan AI sedang mengalami gangguan jaringan 503.",
          knowledgeGapStatus: "EXTERNAL_FAILURE",
        });
        const passed = diag.category === "PROVIDER_FAILURE" && diag.severity === "HIGH";
        return { passed, answer: diag.category, status: diag.rootCause };
      },
    },
    {
      id: 12,
      category: "PROVIDER_FAILURE_DIAGNOSIS",
      description: "Live Engine check: Simulasi error API mengembalikan graceful fallback",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Pertanyaan uji fallback kegagalan API",
          simulateApiFailure: true,
        });
        const passed = res.knowledgeGapStatus === "EXTERNAL_FAILURE" && res.answer.includes("Layanan AI");
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 6. SENSITIVE DATA SANITIZATION
    // -------------------------------------------------------------------------
    {
      id: 13,
      category: "SENSITIVE_DATA_SANITIZATION",
      description: "Sanitasi API Key Gemini: Pola AIzaSy... disanitasi",
      run: async () => {
        const raw = "Query error with key: AIzaSyD9876543210abcdefghijklmnop12345 in header";
        const sanitized = sanitizeDiagnosticText(raw);
        const passed = !sanitized.includes("AIzaSy") && sanitized.includes("[REDACTED_GEMINI_KEY]");
        return { passed, answer: sanitized };
      },
    },
    {
      id: 14,
      category: "SENSITIVE_DATA_SANITIZATION",
      description: "Sanitasi API Key Groq: Pola gsk_... disanitasi",
      run: async () => {
        const raw = "Request failed on endpoint using gsk_abcdef1234567890qwertyuiop";
        const sanitized = sanitizeDiagnosticText(raw);
        const passed = !sanitized.includes("gsk_") && sanitized.includes("[REDACTED_GROQ_KEY]");
        return { passed, answer: sanitized };
      },
    },
    {
      id: 15,
      category: "SENSITIVE_DATA_SANITIZATION",
      description: "Sanitasi Bearer Token: Authorization token disanitasi",
      run: async () => {
        const raw = "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.secretpayload";
        const sanitized = sanitizeDiagnosticText(raw);
        const passed = !sanitized.includes("eyJhbGci") && sanitized.includes("[REDACTED_TOKEN]");
        return { passed, answer: sanitized };
      },
    },
    {
      id: 16,
      category: "SENSITIVE_DATA_SANITIZATION",
      description: "Sanitasi penyimpanan antrean error: addErrorRecord membersihkan kredensial",
      run: async () => {
        const record = addErrorRecord({
          question: "Apa ibukota token: api_key=superSecretToken12345?",
          aiAnswer: "Jawaban dengan key: AIzaSyDummyKeyTest123456789012345678",
          userExpected: "Jakarta",
          userMarkedWrong: true,
        });
        const clean = !record.question.includes("superSecretToken12345") && !record.aiAnswer.includes("AIzaSy");
        // Clean up test record
        removeErrorRecord(record.id);
        return { passed: clean, answer: record.question, status: record.failureCategory };
      },
    },

    // -------------------------------------------------------------------------
    // 7. CONTEXT_ERROR & WRONG_INTENT DIAGNOSIS
    // -------------------------------------------------------------------------
    {
      id: 17,
      category: "INTENT_AND_CONTEXT_DIAGNOSIS",
      description: "Diagnosa CONTEXT_ERROR: Kesalahan atribusi anteseden multi-turn",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Siapakah dia dan apa prestasinya?",
          aiAnswer: "Soeharto adalah presiden kedua",
          context: ["B.J. Habibie lahir di Parepare."],
          reportedReason: "Rujukan kata 'dia' salah mengaitkan ke Soeharto bukan Habibie",
        });
        const passed = diag.category === "CONTEXT_ERROR" && diag.severity === "HIGH";
        return { passed, answer: diag.category, status: diag.rootCause };
      },
    },
    {
      id: 18,
      category: "INTENT_AND_CONTEXT_DIAGNOSIS",
      description: "Diagnosa WRONG_INTENT: Teka-teki figuratif disalahpahami sebagai fakta harfiah",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Aku punya leher tapi tidak punya kepala, apakah aku?",
          aiAnswer: "Anomali anatomis genetik hewan",
          reportedReason: "Maksud pertanyaan tebak-tebakan dijawab fakta biologis",
        });
        const passed = diag.category === "WRONG_INTENT";
        return { passed, answer: diag.category, status: diag.rootCause };
      },
    },

    // -------------------------------------------------------------------------
    // 8. REGRESSION GUARDS (Checkpoint #33 & #34 baseline)
    // -------------------------------------------------------------------------
    {
      id: 19,
      category: "REGRESSION_GUARD",
      description: "Regresi Checkpoint #33: Konsistensi fakta 'Siapa presiden pertama Republik Indonesia?'",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Siapa presiden pertama Republik Indonesia?",
        });
        const passed = /soekarno/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 20,
      category: "REGRESSION_GUARD",
      description: "Regresi Checkpoint #34: Kalibrasi bukti tidak cukup 'Pemenang Nobel Fisika 2050'",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Siapakah pemenang Hadiah Nobel Fisika tahun 2050?",
        });
        const passed = /tidak\s+pasti/i.test(res.answer) && res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
  ];

  let passedCount = 0;
  for (const t of tests) {
    try {
      const outcome = await t.run();
      if (outcome.passed) {
        console.log(`[PASS] Case ${t.id} [${t.category}]: ${t.description}`);
        console.log(`       Answer: "${outcome.answer}" | Status: ${outcome.status || "N/A"}`);
        passedCount++;
      } else {
        console.error(`[FAIL] Case ${t.id} [${t.category}]: ${t.description}`);
        console.error(`       Got: "${outcome.answer}" | Status: ${outcome.status || "N/A"}`);
      }
    } catch (err: any) {
      console.error(`[ERROR] Case ${t.id} [${t.category}]: ${t.description}`);
      console.error(`        Error: ${err?.message}`);
    }
  }

  console.log("\n==================================================");
  console.log(`RESULT: ${passedCount} / ${tests.length} PASSED`);
  console.log("==================================================");

  if (passedCount !== tests.length) {
    process.exit(1);
  }
}

runCheckpoint35SmokeSuite().catch((e) => {
  console.error("FATAL SUITE ERROR:", e);
  process.exit(1);
});
