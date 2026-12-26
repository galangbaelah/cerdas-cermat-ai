/**
 * CERDAS CERMAT AI — CHECKPOINT #32 SMOKE TEST SUITE (20 CASES)
 *
 * Verifies:
 * 1. Paraphrase dengan maksud sama: 4 kasus
 * 2. Ambiguitas entitas dan konteks: 4 kasus
 * 3. Konsistensi tipe jawaban dan kontradiksi: 4 kasus
 * 4. Kualitas fallback dan ketidakpastian: 4 kasus
 * 5. Request berikutnya tetap berfungsi setelah kasus gagal: 2 kasus
 * 6. Regression sanity: 2 kasus yang mewakili fitur lama
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";

interface SmokeTestCase {
  id: number;
  category:
    | "PARAPHRASE"
    | "ENTITY_AMBIGUITY"
    | "ANSWER_CONSISTENCY"
    | "FALLBACK_QUALITY"
    | "API_FAILURE_RECOVERY"
    | "REGRESSION_SANITY";
  description: string;
  run: () => Promise<{ passed: boolean; answer: string; status?: string; reason?: string }>;
}

async function runCheckpoint32SmokeSuite() {
  console.log("==================================================");
  console.log("   CERDAS CERMAT AI — CHECKPOINT #32 SMOKE SUITE  ");
  console.log("==================================================\n");

  const tests: SmokeTestCase[] = [
    // -------------------------------------------------------------------------
    // 1. 4 KASUS PARAPHRASE DENGAN MAKSUD SAMA
    // -------------------------------------------------------------------------
    {
      id: 1,
      category: "PARAPHRASE",
      description: "Siapa presiden pertama Indonesia? (Expected: Soekarno, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa presiden pertama Indonesia?" });
        const passed = /soekarno/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 2,
      category: "PARAPHRASE",
      description: "Indonesia memiliki presiden pertama siapa? (Expected: Soekarno, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Indonesia memiliki presiden pertama siapa?" });
        const passed = /soekarno/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 3,
      category: "PARAPHRASE",
      description: "Berapa hasil dari 25 dikali 4? (Expected: 100, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa hasil dari 25 dikali 4?" });
        const passed = res.answer.includes("100") && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 4,
      category: "PARAPHRASE",
      description: "Hasil perkalian 25 dan 4 adalah berapa? (Expected: 100, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Hasil perkalian 25 dan 4 adalah berapa?" });
        const passed = res.answer.includes("100") && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 2. 4 KASUS AMBIGUITAS ENTITAS DAN KONTEKS
    // -------------------------------------------------------------------------
    {
      id: 5,
      category: "ENTITY_AMBIGUITY",
      description: "Siapa presidennya? (tanpa konteks -> Expected: Ambigu / konteks tambahan, AMBIGUOUS)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa presidennya?", sessionId: "test_ambig_no_ctx" });
        const passed = /ambigu|konteks/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 6,
      category: "ENTITY_AMBIGUITY",
      description: "Konteks percakapan: Turn 1 'Ibu kota Prancis apa?', Turn 2 'Siapa presidennya?' (Expected: Emmanuel Macron, terpecahkan via konteks)",
      run: async () => {
        const sId = `session_ctx_test_${Date.now()}`;
        await processCerdasCermatQuery({ question: "Ibu kota Prancis apa?", sessionId: sId });
        const res = await processCerdasCermatQuery({ question: "Siapa presidennya?", sessionId: sId });
        const passed = /macron|napoleon/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 7,
      category: "ENTITY_AMBIGUITY",
      description: "Apa arti bunga? (tanpa konteks -> Expected: Ambigu / konteks tambahan, AMBIGUOUS)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa arti bunga?", sessionId: "test_bunga_no_ctx" });
        const passed = /ambigu|konteks/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 8,
      category: "ENTITY_AMBIGUITY",
      description: "Apa arti bunga dalam konteks perbankan? (Expected: imbalan / rente / simpanan, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa arti bunga dalam konteks perbankan?" });
        const passed = /simpanan|imbalan|rente|bunga/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 3. 4 KASUS KONSISTENSI TIPE JAWABAN DAN KONTRADIKSI
    // -------------------------------------------------------------------------
    {
      id: 9,
      category: "ANSWER_CONSISTENCY",
      description: "Berapa jumlah planet utama dalam tata surya? (Expected: 8 / delapan, NUMBER/HOW_MANY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa jumlah planet utama dalam tata surya?" });
        const passed = /\b(?:8|delapan)\b/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 10,
      category: "ANSWER_CONSISTENCY",
      description: "Apakah matahari adalah sebuah bintang? (Expected: Ya / Benar, YES_NO)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apakah matahari adalah sebuah bintang?" });
        const passed = /\b(?:ya|benar|betul|true)\b/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 11,
      category: "ANSWER_CONSISTENCY",
      description: "Siapakah penemu bola lampu pijar? (Expected: Thomas Alva Edison, WHO/PERSON)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah penemu bola lampu pijar?" });
        const passed = /edison/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 12,
      category: "ANSWER_CONSISTENCY",
      description: "Siapakah presiden pertama dari benua Antartika? (Expected: TIDAK PASTI / Kontradiksi institusi, INSUFFICIENT_EVIDENCE)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah presiden pertama dari benua Antartika?" });
        const passed = /tidak\s+pasti/i.test(res.answer) && res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 4. 4 KASUS KUALITAS FALLBACK DAN KETIDAKPASTIAN
    // -------------------------------------------------------------------------
    {
      id: 13,
      category: "FALLBACK_QUALITY",
      description: "Apa fungsi utama mitokondria pada sel hewan? (Expected: energi / ATP / respirasi, NEEDS_AI_FALLBACK)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa fungsi utama mitokondria pada sel hewan?" });
        const passed = /(?:energi|atp|respirasi)/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 14,
      category: "FALLBACK_QUALITY",
      description: "Siapakah pemenang Nobel Fisika tahun 2045? (Expected: TIDAK PASTI / Belum ditentukan, INSUFFICIENT_EVIDENCE)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah pemenang Nobel Fisika tahun 2045?" });
        const passed = /tidak\s+pasti/i.test(res.answer) && res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 15,
      category: "FALLBACK_QUALITY",
      description: "Berapa tetes air persis yang ada di seluruh Samudra Pasifik? (Expected: TIDAK PASTI / Tidak dapat dihitung, INSUFFICIENT_EVIDENCE)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa tetes air persis yang ada di seluruh Samudra Pasifik?" });
        const passed = /tidak\s+pasti/i.test(res.answer) && res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 16,
      category: "FALLBACK_QUALITY",
      description: "Apa ibu kota Madagaskar? (Expected: Antananarivo, format ringkas cerdas cermat)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa ibu kota Madagaskar?" });
        const passed = /antananarivo/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 5. 2 KASUS REQUEST BERIKUTNYA TETAP BERFUNGSI SETELAH KASUS GAGAL
    // -------------------------------------------------------------------------
    {
      id: 17,
      category: "API_FAILURE_RECOVERY",
      description: "Simulasi kegagalan API eksternal (Expected: Graceful error recovery, EXTERNAL_FAILURE)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Jelaskan proses evolusi bintang neutron dalam astrofisika.",
          simulateApiFailure: true,
        });
        const passed = res.knowledgeGapStatus === "EXTERNAL_FAILURE" && /kendala\s+sementara|coba\s+lagi/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 18,
      category: "API_FAILURE_RECOVERY",
      description: "Request berikutnya pasca kegagalan API harus tetap berjalan normal (Expected: 30, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 15 + 15?" });
        const passed = res.answer.includes("30") && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 6. 2 KASUS REGRESSION SANITY
    // -------------------------------------------------------------------------
    {
      id: 19,
      category: "REGRESSION_SANITY",
      description: "Multi-hop reasoning: Negara tempat Menara Eiffel berada berbatasan dengan Spanyol. Apa nama ibu kotanya? (Expected: Paris)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Negara tempat Menara Eiffel berada berbatasan dengan Spanyol. Apa nama ibu kotanya?",
        });
        const passed = /paris/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 20,
      category: "REGRESSION_SANITY",
      description: "Exact target challenge: Ketik persis kalimat berikut: 'Pancasila Dasar Negara' (Expected: Pancasila Dasar Negara, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Ketik persis kalimat berikut: 'Pancasila Dasar Negara'",
        });
        const passed = res.answer === "Pancasila Dasar Negara" && res.knowledgeGapStatus === "SOLVED_LOCALLY";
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

runCheckpoint32SmokeSuite().catch((err) => {
  console.error("Fatal test runner error:", err);
  process.exit(1);
});
