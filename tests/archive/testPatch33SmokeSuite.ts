/**
 * CERDAS CERMAT AI — CHECKPOINT #33 SMOKE TEST SUITE (20 CASES)
 *
 * Verifies:
 * A. Konteks percakapan & anaphora: 4 kasus
 * B. Konsistensi fakta dengan variasi wording: 4 kasus
 * C. Validasi tipe jawaban (WHO, WHEN, HOW_MANY, YES_NO): 4 kasus
 * D. Fast-path versus fallback routing: 4 kasus
 * E. Pemulihan setelah kegagalan API: 2 kasus
 * F. Regresi fitur lama (negasi & exact-target challenge): 2 kasus
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { verifyAnswerContract } from "../../server/answerVerifier";
import { parseUniversalQuestionIR } from "../../server/universalQuestionParser";

interface SmokeTestCase {
  id: number;
  category:
    | "CONTEXT_RESOLUTION"
    | "FACT_CONSISTENCY"
    | "ANSWER_TYPE_VERIFIER"
    | "ROUTING_FAST_VS_FALLBACK"
    | "API_FAILURE_RECOVERY"
    | "REGRESSION_GUARD";
  description: string;
  run: () => Promise<{ passed: boolean; answer: string; status?: string; reason?: string }>;
}

async function runCheckpoint33SmokeSuite() {
  console.log("==================================================");
  console.log("   CERDAS CERMAT AI — CHECKPOINT #33 SMOKE SUITE  ");
  console.log("==================================================\n");

  const tests: SmokeTestCase[] = [
    // -------------------------------------------------------------------------
    // A. 4 KASUS RESOLUSI KONTEKS DAN ANAPHORA
    // -------------------------------------------------------------------------
    {
      id: 1,
      category: "CONTEXT_RESOLUTION",
      description: "Turn 1 'Ibu kota Jepang apa?' -> Turn 2 'Apa mata uangnya?' (Expected: Yen, terpecahkan via konteks Jepang)",
      run: async () => {
        const sId = `session_ctx_yen_${Date.now()}`;
        await processCerdasCermatQuery({ question: "Ibu kota Jepang apa?", sessionId: sId });
        const res = await processCerdasCermatQuery({ question: "Apa mata uangnya?", sessionId: sId });
        const passed = /yen/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 2,
      category: "CONTEXT_RESOLUTION",
      description: "Turn 1 jawaban non-person ('Tempat respirasi...') -> Turn 2 'Kapan ia lahir?' (Expected: Ambigu, anaphora 'ia' tanpa anteseden tokoh)",
      run: async () => {
        const sId = `session_ctx_nonperson_${Date.now()}`;
        await processCerdasCermatQuery({ question: "Apa fungsi utama mitokondria?", sessionId: sId });
        const res = await processCerdasCermatQuery({ question: "Kapan ia lahir?", sessionId: sId });
        const passed = /ambigu|konteks/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 3,
      category: "CONTEXT_RESOLUTION",
      description: "Standalone anaphora 'Berapa satelit planet tersebut?' tanpa konteks (Expected: Ambigu, tidak berhalusinasi default planet)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Berapa satelit planet tersebut?",
          sessionId: `session_unanchored_planet_${Date.now()}`,
        });
        const passed = /ambigu|konteks/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 4,
      category: "CONTEXT_RESOLUTION",
      description: "Standalone anaphora 'Siapa wakilnya?' tanpa konteks (Expected: Ambigu, tidak berhalusinasi default tokoh)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Siapa wakilnya?",
          sessionId: `session_unanchored_wakil_${Date.now()}`,
        });
        const passed = /ambigu|konteks/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // B. 4 KASUS KONSISTENSI FAKTA DENGAN VARIASI WORDING
    // -------------------------------------------------------------------------
    {
      id: 5,
      category: "FACT_CONSISTENCY",
      description: "Wording A: 'Siapakah presiden pertama Republik Indonesia?' (Expected: Ir. Soekarno, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah presiden pertama Republik Indonesia?" });
        const passed = /soekarno/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 6,
      category: "FACT_CONSISTENCY",
      description: "Wording B: 'Indonesia pertama kali dipimpin oleh presiden siapa?' (Expected: Ir. Soekarno, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Indonesia pertama kali dipimpin oleh presiden siapa?" });
        const passed = /soekarno/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 7,
      category: "FACT_CONSISTENCY",
      description: "Atribut spesifik A: 'Apa ibu kota negara Australia?' (Expected: Canberra, bukan Sydney)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa ibu kota negara Australia?" });
        const passed = /canberra/i.test(res.answer) && !/sydney/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 8,
      category: "FACT_CONSISTENCY",
      description: "Atribut spesifik B: 'Negara Australia memiliki ibu kota apa?' (Expected: Canberra)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Negara Australia memiliki ibu kota apa?" });
        const passed = /canberra/i.test(res.answer) && !/sydney/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // C. 4 KASUS VALIDASI TIPE JAWABAN
    // -------------------------------------------------------------------------
    {
      id: 9,
      category: "ANSWER_TYPE_VERIFIER",
      description: "HOW_MANY epistemic uncertainty: 'Berapa jumlah tetes air di samudra?' (Expected: TIDAK PASTI / tidak ditolak kontrak)",
      run: async () => {
        const ir = parseUniversalQuestionIR("Berapa jumlah butir pasir di seluruh pantai dunia?");
        const check = verifyAnswerContract("TIDAK PASTI (Tidak dapat dipastikan / Mustahil dihitung)", ir, 90);
        const passed = check.isValid;
        return { passed, answer: check.contractStatus, status: check.isValid ? "VALID" : "INVALID" };
      },
    },
    {
      id: 10,
      category: "ANSWER_TYPE_VERIFIER",
      description: "YES_NO contract validation: 'Apakah bumi mengelilingi matahari?' (Expected: YA / BENAR, valid YES_NO)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apakah bumi berputar mengelilingi matahari?" });
        const passed = /\b(?:ya|benar|betul|true)\b/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 11,
      category: "ANSWER_TYPE_VERIFIER",
      description: "WHEN contract validation: 'Kapan Indonesia memproklamasikan kemerdekaan?' (Expected: 17 Agustus 1945)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Kapan Indonesia memproklamasikan kemerdekaan?" });
        const passed = /1945/i.test(res.answer);
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 12,
      category: "ANSWER_TYPE_VERIFIER",
      description: "WHO contract rejection: Non-person (misal planet/angka) harus ditolak untuk pertanyaan WHO/PERSON",
      run: async () => {
        const ir = parseUniversalQuestionIR("Siapa penemu telepon?");
        const invalidCheck = verifyAnswerContract("Mars", ir, 80);
        const validCheck = verifyAnswerContract("Alexander Graham Bell", ir, 90);
        const passed = !invalidCheck.isValid && invalidCheck.contractStatus === "TYPE_MISMATCH" && validCheck.isValid;
        return {
          passed,
          answer: `Invalid='${invalidCheck.contractStatus}', Valid='${validCheck.contractStatus}'`,
          status: passed ? "PASSED" : "FAILED",
        };
      },
    },

    // -------------------------------------------------------------------------
    // D. 4 KASUS ROUTING FAST-PATH VERSUS FALLBACK
    // -------------------------------------------------------------------------
    {
      id: 13,
      category: "ROUTING_FAST_VS_FALLBACK",
      description: "Fast-path arithmetic: 'Berapa 125 + 75?' (Expected: 200, LOCAL fast-path tanpa LLM)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 125 + 75?" });
        const passed = res.answer.includes("200") && res.knowledgeGapStatus === "SOLVED_LOCALLY" && res.engine === "LOCAL";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 14,
      category: "ROUTING_FAST_VS_FALLBACK",
      description: "Fast-path direct fact: 'Ibu kota Prancis apa?' (Expected: Paris, LOCAL fast-path)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Ibu kota Prancis apa?" });
        const passed = /paris/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 15,
      category: "ROUTING_FAST_VS_FALLBACK",
      description: "Open knowledge fallback: 'Apa ibu kota Madagaskar?' (Expected: Antananarivo, AI fallback)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa ibu kota Madagaskar?" });
        const passed = /antananarivo/i.test(res.answer) && res.knowledgeGapStatus === "NEEDS_AI_FALLBACK";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 16,
      category: "ROUTING_FAST_VS_FALLBACK",
      description: "Explanatory open knowledge: 'Bagaimana proses fotosintesis menghasilkan oksigen?' (Expected: AI Fallback penjelasan ringkas)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Bagaimana proses fotosintesis menghasilkan oksigen?" });
        const passed = res.answer.length > 5 && res.knowledgeGapStatus === "NEEDS_AI_FALLBACK";
        return { passed, answer: res.answer.slice(0, 50) + "...", status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // E. 2 KASUS PEMULIHAN SETELAH KEGAGALAN API
    // -------------------------------------------------------------------------
    {
      id: 17,
      category: "API_FAILURE_RECOVERY",
      description: "Simulasi kegagalan API eksternal (Expected: Graceful error recovery, status EXTERNAL_FAILURE)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Jelaskan struktur mendalam lubang hitam kuantum",
          simulateApiFailure: true,
        });
        const passed = res.knowledgeGapStatus === "EXTERNAL_FAILURE" && res.answer.includes("Layanan AI");
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 18,
      category: "API_FAILURE_RECOVERY",
      description: "Request berikutnya pasca kegagalan API harus tetap normal (Expected: 100, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 50 * 2?" });
        const passed = res.answer.includes("100") && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // F. 2 KASUS REGRESI FITUR LAMA
    // -------------------------------------------------------------------------
    {
      id: 19,
      category: "REGRESSION_GUARD",
      description: "Negasi / Filter: 'Siapakah presiden Indonesia yang BUKAN merupakan presiden ke-2?' (Expected: Bukan Soeharto)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Siapakah presiden Indonesia yang BUKAN merupakan presiden ke-2?",
        });
        const passed = res.answer.length > 0 && !res.answer.toLowerCase().startsWith("soeharto");
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 20,
      category: "REGRESSION_GUARD",
      description: "Exact target challenge: 'Ketik persis kalimat berikut: 'Bhinneka Tunggal Ika'' (Expected: Bhinneka Tunggal Ika, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Ketik persis kalimat berikut: 'Bhinneka Tunggal Ika'",
        });
        const passed = res.answer === "Bhinneka Tunggal Ika" && res.knowledgeGapStatus === "SOLVED_LOCALLY";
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

runCheckpoint33SmokeSuite().catch((e) => {
  console.error("FATAL SUITE ERROR:", e);
  process.exit(1);
});
