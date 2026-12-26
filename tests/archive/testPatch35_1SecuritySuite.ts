/**
 * CERDAS CERMAT AI — CHECKPOINT #35.1 SECURITY HARDENING SUITE (15 CASES)
 *
 * Targeted verification for Diagnostic Security & Zero-Leakage:
 * 1. Sanitasi Google / Gemini API key: Kasus 1
 * 2. Sanitasi Groq API key: Kasus 2
 * 3. Sanitasi OpenAI & Anthropic API key: Kasus 3
 * 4. Sanitasi Google OAuth ya29 token: Kasus 4
 * 5. Sanitasi JWT Bearer token: Kasus 5
 * 6. Sanitasi kredensial dalam parameter URL: Kasus 6
 * 7. Sanitasi kredensial dalam stack trace / pesan error: Kasus 7
 * 8. Sanitasi variasi kapitalisasi field sensitif: Kasus 8
 * 9. Preservasi informasi umum & email tanpa over-redaction: Kasus 9
 * 10. Sanitasi rekursif objek bersarang / metadata: Kasus 10
 * 11. Sanitasi array konteks dalam reproductionRecipe: Kasus 11
 * 12. Sanitasi antrean penyimpanan error_queue.json: Kasus 12
 * 13. Ketahanan respons error terhadap kebocoran data mentah: Kasus 13
 * 14. Validasi batasan input endpoint diagnosis: Kasus 14
 * 15. Integritas klasifikasi diagnosis fungsional: Kasus 15
 */

import {
  sanitizeDiagnosticText,
  sanitizeDiagnosticValue,
  diagnoseRealWorldFailure,
  addErrorRecord,
  removeErrorRecord,
  getErrorRecords,
} from "../../server/errorFeedback";

interface TestCase {
  id: number;
  category: string;
  description: string;
  run: () => Promise<{ passed: boolean; detail: string }>;
}

async function runCheckpoint35_1SecuritySuite() {
  console.log("========================================================");
  console.log("  CERDAS CERMAT AI — CHECKPOINT #35.1 SECURITY SUITE   ");
  console.log("========================================================\n");

  const tests: TestCase[] = [
    {
      id: 1,
      category: "CREDENTIAL_SANITIZATION",
      description: "Sanitasi Google / Gemini API Key di tengah teks",
      run: async () => {
        const raw = "Request failed using AIzaSyDummyKeyTestForSecurityAudit1234567890 in header";
        const clean = sanitizeDiagnosticText(raw);
        const passed = !clean.includes("AIzaSy") && clean.includes("[REDACTED_GEMINI_KEY]");
        return { passed, detail: clean };
      },
    },
    {
      id: 2,
      category: "CREDENTIAL_SANITIZATION",
      description: "Sanitasi Groq API Key di tengah teks",
      run: async () => {
        const raw = "Client initialized with gsk_abcdef1234567890qwertyuiopasdfgh";
        const clean = sanitizeDiagnosticText(raw);
        const passed = !clean.includes("gsk_") && clean.includes("[REDACTED_GROQ_KEY]");
        return { passed, detail: clean };
      },
    },
    {
      id: 3,
      category: "CREDENTIAL_SANITIZATION",
      description: "Sanitasi OpenAI / Anthropic format API Key",
      run: async () => {
        const raw = "Fallback provider key sk-proj-1234567890abcdefghijklmnopqr and sk-ant-9876543210abcdef";
        const clean = sanitizeDiagnosticText(raw);
        const passed = !clean.includes("sk-proj-") && !clean.includes("sk-ant-") && clean.includes("[REDACTED_API_KEY]");
        return { passed, detail: clean };
      },
    },
    {
      id: 4,
      category: "CREDENTIAL_SANITIZATION",
      description: "Sanitasi Google OAuth 2.0 Access Token (ya29...)",
      run: async () => {
        const raw = "OAuth token ya29.a0AfH6SMB_DummyTestOAuthAccessToken1234567890 returned 401";
        const clean = sanitizeDiagnosticText(raw);
        const passed = !clean.includes("ya29.") && clean.includes("[REDACTED_OAUTH_TOKEN]");
        return { passed, detail: clean };
      },
    },
    {
      id: 5,
      category: "CREDENTIAL_SANITIZATION",
      description: "Sanitasi JWT Bearer Token",
      run: async () => {
        const raw = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozG69wWZ";
        const clean = sanitizeDiagnosticText(raw);
        const passed = !clean.includes("eyJhbGci") && (clean.includes("[REDACTED_TOKEN]") || clean.includes("[REDACTED_JWT_TOKEN]"));
        return { passed, detail: clean };
      },
    },
    {
      id: 6,
      category: "URL_CREDENTIAL_SANITIZATION",
      description: "Sanitasi kredensial dalam parameter URL query string",
      run: async () => {
        const raw = "Endpoint: https://api.groq.com/openai/v1?api_key=gsk_secretKey1234567890&model=llama3";
        const clean = sanitizeDiagnosticText(raw);
        const passed = !clean.includes("gsk_secretKey1234567890") && clean.includes("api_key=[REDACTED]");
        return { passed, detail: clean };
      },
    },
    {
      id: 7,
      category: "STACK_TRACE_SANITIZATION",
      description: "Sanitasi kredensial di dalam stack trace / pesan error",
      run: async () => {
        const raw = "Error: Invalid token at GroqClient.request (/app/server.ts:150?token=mySecretToken12345)";
        const clean = sanitizeDiagnosticText(raw);
        const passed = !clean.includes("mySecretToken12345") && clean.includes("token=[REDACTED]");
        return { passed, detail: clean };
      },
    },
    {
      id: 8,
      category: "CASE_VARIATION_SANITIZATION",
      description: "Sanitasi variasi kapitalisasi nama field sensitif",
      run: async () => {
        const raw = 'Config: {"API_KEY": "superSecretVal123", "ApiKey": "val456789", "access_token": "secretTok999"}';
        const clean = sanitizeDiagnosticText(raw);
        const passed = !clean.includes("superSecretVal123") && !clean.includes("val456789") && !clean.includes("secretTok999");
        return { passed, detail: clean };
      },
    },
    {
      id: 9,
      category: "DIAGNOSTIC_UTILITY_PRESERVATION",
      description: "Preservasi informasi diagnostik umum & teks domain tanpa over-redaction",
      run: async () => {
        const raw = "Pertanyaan tentang surat resmi ke info@kemdikbud.go.id mengenai Ujian Nasional";
        const clean = sanitizeDiagnosticText(raw);
        const passed = clean.includes("info@kemdikbud.go.id") && clean.includes("Ujian Nasional");
        return { passed, detail: clean };
      },
    },
    {
      id: 10,
      category: "RECURSIVE_VALUE_SANITIZATION",
      description: "Sanitasi rekursif pada struktur metadata bersarang",
      run: async () => {
        const nestedObj = {
          debug: {
            authHeader: "Authorization: Bearer secretBearerToken12345",
            endpoint: "https://example.com?key=AIzaSySecretKey1234567890",
          },
          apiKey: "unmaskedKey12345",
          normalField: "Penyebab error terarah",
        };
        const clean = sanitizeDiagnosticValue(nestedObj) as any;
        const passed =
          clean.apiKey === "[REDACTED]" &&
          !clean.debug.authHeader.includes("secretBearerToken") &&
          !clean.debug.endpoint.includes("AIzaSy") &&
          clean.normalField === "Penyebab error terarah";
        return { passed, detail: JSON.stringify(clean) };
      },
    },
    {
      id: 11,
      category: "CONTEXT_LEAK_PREVENTION",
      description: "Pencegahan kebocoran konteks pada diagnosis reproductionRecipe",
      run: async () => {
        const diag = diagnoseRealWorldFailure({
          question: "Apa rincian pesan sebelumnya?",
          aiAnswer: "Jawaban normal",
          context: [
            "Turn 1: Pengguna bertanya tentang API",
            "Turn 2: Token aktif adalah gsk_token1234567890abcdefghij",
          ],
        });
        const ctxStr = JSON.stringify(diag.reproductionRecipe.context);
        const passed = !ctxStr.includes("gsk_") && ctxStr.includes("[REDACTED_GROQ_KEY]");
        return { passed, detail: ctxStr };
      },
    },
    {
      id: 12,
      category: "STORAGE_ZERO_LEAKAGE",
      description: "Penyimpanan antrean error tidak pernah menyimpan kredensial mentah",
      run: async () => {
        const rec = addErrorRecord({
          question: "Audit storage test? API_KEY=secretDbToken12345",
          aiAnswer: "Gagal pada url https://api.groq.com?key=gsk_9876543210qwertyuiop",
          userExpected: "Jawaban benar",
          metadata: {
            token: "superSecretToken9999",
            route: "LOCAL",
          },
          userMarkedWrong: true,
        });

        const storedRecords = getErrorRecords();
        const found = storedRecords.find((r) => r.id === rec.id);

        const isClean =
          found !== undefined &&
          !found.question.includes("secretDbToken12345") &&
          !found.aiAnswer.includes("gsk_") &&
          (found.metadata as any)?.token === "[REDACTED]";

        // Cleanup
        removeErrorRecord(rec.id);

        return { passed: isClean, detail: JSON.stringify(found) };
      },
    },
    {
      id: 13,
      category: "ERROR_RESPONSE_RESILIENCE",
      description: "Respons error disanitasi agar tidak membocorkan kredensial dalam pesan error",
      run: async () => {
        const errorWithCred = new Error("Failed connecting to https://api.example.com?key=AIzaSySecretPass1234567890");
        const safeMsg = sanitizeDiagnosticText(errorWithCred.message);
        const passed = !safeMsg.includes("AIzaSy") && (safeMsg.includes("[REDACTED]") || safeMsg.includes("[REDACTED_GEMINI_KEY]"));
        return { passed, detail: safeMsg };
      },
    },
    {
      id: 14,
      category: "BOUNDARY_INPUT_VALIDATION",
      description: "Penanganan input boundary (empty string, null, unexpected fields) tanpa crash",
      run: async () => {
        const diag1 = diagnoseRealWorldFailure({} as any);
        const diag2 = diagnoseRealWorldFailure({ question: "", aiAnswer: "" });
        const passed =
          diag1.category === "UNKNOWN" &&
          diag2.category === "UNKNOWN" &&
          diag1.sanitizedQuestion === "" &&
          diag2.sanitizedAnswer === "";
        return { passed, detail: `diag1=${diag1.category}, diag2=${diag2.category}` };
      },
    },
    {
      id: 15,
      category: "FUNCTIONAL_INTEGRITY",
      description: "Integritas fungsional: Deteksi kegagalan baku tetap akurat pasca hardening",
      run: async () => {
        const diagMismatch = diagnoseRealWorldFailure({
          question: "Tahun berapa Indonesia merdeka?",
          aiAnswer: "Soekarno",
          contractStatus: "TYPE_MISMATCH",
        });
        const diagProvider = diagnoseRealWorldFailure({
          question: "Jelaskan konsep astrofisika",
          aiAnswer: "Layanan AI sedang mengalami gangguan jaringan",
          knowledgeGapStatus: "EXTERNAL_FAILURE",
        });
        const passed = diagMismatch.category === "TYPE_MISMATCH" && diagProvider.category === "PROVIDER_FAILURE";
        return { passed, detail: `Mismatch=${diagMismatch.category}, Provider=${diagProvider.category}` };
      },
    },
  ];

  let passedCount = 0;
  for (const t of tests) {
    try {
      const outcome = await t.run();
      if (outcome.passed) {
        console.log(`[PASS] Case ${t.id} [${t.category}]: ${t.description}`);
        console.log(`       Detail: ${outcome.detail.slice(0, 100)}`);
        passedCount++;
      } else {
        console.error(`[FAIL] Case ${t.id} [${t.category}]: ${t.description}`);
        console.error(`       Detail: ${outcome.detail.slice(0, 100)}`);
      }
    } catch (err: any) {
      console.error(`[ERROR] Case ${t.id} [${t.category}]: ${t.description}`);
      console.error(`        Error: ${err?.message}`);
    }
  }

  console.log("\n========================================================");
  console.log(`RESULT: ${passedCount} / ${tests.length} PASSED`);
  console.log("========================================================");

  if (passedCount !== tests.length) {
    process.exit(1);
  }
}

runCheckpoint35_1SecuritySuite().catch((e) => {
  console.error("FATAL SUITE ERROR:", e);
  process.exit(1);
});
