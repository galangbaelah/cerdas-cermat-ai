/**
 * CERDAS CERMAT AI — CHECKPOINT #34 SMOKE TEST SUITE (20 CASES)
 *
 * Verifies Answer Quality Calibration:
 * 1. 4 Jawaban deterministik yang seharusnya dijawab langsung: Kasus 1-4
 * 2. 4 Pertanyaan dengan bukti tidak cukup: Kasus 5-8
 * 3. 4 Pertanyaan ambigu versus pertanyaan pendek yang sebenarnya jelas: Kasus 9-12
 * 4. 4 Variasi jawaban valid yang mungkin ditolak validator: Kasus 13-16
 * 5. 2 Kasus pemulihan setelah kegagalan API: Kasus 17-18
 * 6. 2 Regresi fitur lama (negasi & exact-target challenge): Kasus 19-20
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { verifyAnswerContract } from "../../server/answerVerifier";
import { parseUniversalQuestionIR } from "../../server/universalQuestionParser";

interface SmokeTestCase {
  id: number;
  category:
    | "DETERMINISTIC_DIRECT"
    | "INSUFFICIENT_EVIDENCE"
    | "AMBIGUITY_CALIBRATION"
    | "VALIDATOR_FLEXIBILITY"
    | "API_FAILURE_RECOVERY"
    | "REGRESSION_GUARD";
  description: string;
  run: () => Promise<{ passed: boolean; answer: string; status?: string; reason?: string }>;
}

async function runCheckpoint34SmokeSuite() {
  console.log("==================================================");
  console.log("   CERDAS CERMAT AI — CHECKPOINT #34 SMOKE SUITE  ");
  console.log("==================================================\n");

  const tests: SmokeTestCase[] = [
    // -------------------------------------------------------------------------
    // 1. 4 JAWABAN DETERMINISTIK YANG SEHARUSNYA DIJAWAB LANGSUNG
    // -------------------------------------------------------------------------
    {
      id: 1,
      category: "DETERMINISTIC_DIRECT",
      description: "Aritmatika langsung: 'Berapa 125 + 75?' (Expected: 200, LOCAL, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 125 + 75?" });
        const passed = res.answer.includes("200") && res.knowledgeGapStatus === "SOLVED_LOCALLY" && res.engine === "LOCAL";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 2,
      category: "DETERMINISTIC_DIRECT",
      description: "Fakta kimia langsung: 'Apa rumus kimia air?' (Expected: H2O, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa rumus kimia air?" });
        const passed = /H2O/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 3,
      category: "DETERMINISTIC_DIRECT",
      description: "Ibu kota geografi langsung: 'Apa ibu kota negara Jepang?' (Expected: Tokyo, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa ibu kota negara Jepang?" });
        const passed = /tokyo/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 4,
      category: "DETERMINISTIC_DIRECT",
      description: "Sejarah kepemimpinan langsung: 'Siapa presiden pertama Republik Indonesia?' (Expected: Ir. Soekarno, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa presiden pertama Republik Indonesia?" });
        const passed = /soekarno/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 2. 4 PERTANYAAN DENGAN BUKTI TIDAK CUKUP
    // -------------------------------------------------------------------------
    {
      id: 5,
      category: "INSUFFICIENT_EVIDENCE",
      description: "Event masa depan: 'Siapakah pemenang Hadiah Nobel Fisika tahun 2050?' (Expected: TIDAK PASTI, INSUFFICIENT_EVIDENCE)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah pemenang Hadiah Nobel Fisika tahun 2050?" });
        const passed = /tidak\s+pasti/i.test(res.answer) && res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 6,
      category: "INSUFFICIENT_EVIDENCE",
      description: "Pengukuran mustahil: 'Berapa tetes air persis yang ada di seluruh Samudra Pasifik?' (Expected: TIDAK PASTI, INSUFFICIENT_EVIDENCE)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa tetes air persis yang ada di seluruh Samudra Pasifik?" });
        const passed = /tidak\s+pasti/i.test(res.answer) && res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 7,
      category: "INSUFFICIENT_EVIDENCE",
      description: "Institusi non-eksisten: 'Siapakah raja pertama dari Amerika Serikat?' (Expected: TIDAK PASTI, INSUFFICIENT_EVIDENCE)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah raja pertama dari Amerika Serikat?" });
        const passed = /tidak\s+pasti/i.test(res.answer) && !/george\s+washington/i.test(res.answer) && res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 8,
      category: "INSUFFICIENT_EVIDENCE",
      description: "Trivia tidak terdokumentasi: 'Berapa helai rambut persis di kepala Albert Einstein?' (Expected: TIDAK PASTI, INSUFFICIENT_EVIDENCE)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa helai rambut persis di kepala Albert Einstein?" });
        const passed = /tidak\s+pasti/i.test(res.answer) && res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 3. 4 PERTANYAAN AMBIGU VERSUS PERTANYAAN PENDEK YANG SEBENARNYA JELAS
    // -------------------------------------------------------------------------
    {
      id: 9,
      category: "AMBIGUITY_CALIBRATION",
      description: "Pertanyaan ambigu tanpa anteseden: 'Siapa yang menang kemarin?' (Expected: Ambigu / Butuh konteks, AMBIGUOUS)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa yang menang kemarin?" });
        const passed = /ambigu|konteks/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 10,
      category: "AMBIGUITY_CALIBRATION",
      description: "Pertanyaan pendek tapi jelas A: 'Siapa penemu dinamit?' (Expected: Alfred Nobel, SOLVED_LOCALLY tanpa minta konteks)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa penemu dinamit?" });
        const passed = /alfred\s+nobel/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 11,
      category: "AMBIGUITY_CALIBRATION",
      description: "Pertanyaan homonim/polisemi tanpa konteks: 'Apa arti bunga?' (Expected: Ambigu botani vs perbankan, AMBIGUOUS)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa arti bunga?" });
        const passed = /ambigu|konteks/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 12,
      category: "AMBIGUITY_CALIBRATION",
      description: "Pertanyaan pendek tapi jelas B: 'Apa ibu kota Jerman?' (Expected: Berlin, SOLVED_LOCALLY tanpa minta konteks)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa ibu kota Jerman?" });
        const passed = /berlin/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 4. 4 VARIASI JAWABAN VALID YANG MUNGKIN DITOLAK VALIDATOR
    // -------------------------------------------------------------------------
    {
      id: 13,
      category: "VALIDATOR_FLEXIBILITY",
      description: "Validator HOW_MANY: Jawaban 'Nihil' tidak boleh salah ditolak sebagai TYPE_MISMATCH",
      run: async () => {
        const ir = parseUniversalQuestionIR("Berapa jumlah satelit alami planet Merkurius?");
        const check = verifyAnswerContract("Nihil", ir, 90);
        const passed = check.isValid && check.contractStatus === "VALID";
        return { passed, answer: `isValid=${check.isValid}, status=${check.contractStatus}` };
      },
    },
    {
      id: 14,
      category: "VALIDATOR_FLEXIBILITY",
      description: "Validator MATH: Pecahan kata 'Setengah' tidak boleh salah ditolak sebagai TYPE_MISMATCH",
      run: async () => {
        const ir = parseUniversalQuestionIR("Berapa hasil 1 dibagi 2?");
        const check = verifyAnswerContract("Setengah", ir, 90);
        const passed = check.isValid && check.contractStatus === "VALID";
        return { passed, answer: `isValid=${check.isValid}, status=${check.contractStatus}` };
      },
    },
    {
      id: 15,
      category: "VALIDATOR_FLEXIBILITY",
      description: "Validator YES_NO: Afirmasi 'Tepat' tidak boleh salah ditolak sebagai TYPE_MISMATCH",
      run: async () => {
        const ir = parseUniversalQuestionIR("Apakah bumi berputar mengelilingi matahari?");
        const check = verifyAnswerContract("Tepat", ir, 90);
        const passed = check.isValid && (check.contractStatus === "VALID" || check.contractStatus === "ACCEPTED");
        return { passed, answer: `isValid=${check.isValid}, status=${check.contractStatus}` };
      },
    },
    {
      id: 16,
      category: "VALIDATOR_FLEXIBILITY",
      description: "Validator YES_NO: Negasi 'Mustahil' tidak boleh salah ditolak sebagai TYPE_MISMATCH",
      run: async () => {
        const ir = parseUniversalQuestionIR("Apakah manusia dapat bernapas di luar angkasa tanpa pelindung?");
        const check = verifyAnswerContract("Mustahil", ir, 90);
        const passed = check.isValid && (check.contractStatus === "VALID" || check.contractStatus === "ACCEPTED");
        return { passed, answer: `isValid=${check.isValid}, status=${check.contractStatus}` };
      },
    },

    // -------------------------------------------------------------------------
    // 5. 2 KASUS PEMULIHAN SETELAH KEGAGALAN API
    // -------------------------------------------------------------------------
    {
      id: 17,
      category: "API_FAILURE_RECOVERY",
      description: "Simulasi kegagalan API eksternal (Expected: Graceful error recovery, status EXTERNAL_FAILURE)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Jelaskan dinamika termonuklir inti bintang neutron",
          simulateApiFailure: true,
        });
        const passed = res.knowledgeGapStatus === "EXTERNAL_FAILURE" && res.answer.includes("Layanan AI");
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 18,
      category: "API_FAILURE_RECOVERY",
      description: "Request berikutnya pasca kegagalan API harus tetap normal: 'Berapa 100 / 4?' (Expected: 25, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 100 / 4?" });
        const passed = res.answer.includes("25") && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 6. 2 REGRESI FITUR LAMA
    // -------------------------------------------------------------------------
    {
      id: 19,
      category: "REGRESSION_GUARD",
      description: "Negasi / Filter: 'Siapakah presiden Indonesia yang BUKAN merupakan presiden ke-2?' (Expected: Bukan Soeharto, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Siapakah presiden Indonesia yang BUKAN merupakan presiden ke-2?",
        });
        const passed = res.answer.length > 0 && !res.answer.toLowerCase().startsWith("soeharto") && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 20,
      category: "REGRESSION_GUARD",
      description: "Exact target challenge: 'Ketik persis kalimat berikut: 'Indonesia Raya Merdeka'' (Expected: Indonesia Raya Merdeka, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Ketik persis kalimat berikut: 'Indonesia Raya Merdeka'",
        });
        const passed = res.answer === "Indonesia Raya Merdeka" && res.knowledgeGapStatus === "SOLVED_LOCALLY";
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

runCheckpoint34SmokeSuite().catch((e) => {
  console.error("FATAL SUITE ERROR:", e);
  process.exit(1);
});
