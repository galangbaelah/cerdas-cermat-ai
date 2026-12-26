/**
 * CERDAS CERMAT AI — CHECKPOINT #31 SMOKE TEST SUITE (20 CASES)
 *
 * Verifies:
 * - 4 deterministic questions (SOLVED_LOCALLY)
 * - 4 multi-hop questions (SOLVABLE_BY_REASONING / SOLVED_LOCALLY)
 * - 4 open-domain questions requiring AI fallback (NEEDS_AI_FALLBACK)
 * - 3 ambiguous questions (AMBIGUOUS)
 * - 3 insufficient evidence / false premise questions (INSUFFICIENT_EVIDENCE)
 * - 2 API failure simulations (EXTERNAL_FAILURE & post-failure recovery)
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";

interface SmokeTestCase {
  id: number;
  category: "DETERMINISTIC" | "MULTI_HOP" | "AI_FALLBACK" | "AMBIGUOUS" | "INSUFFICIENT_EVIDENCE" | "API_FAILURE";
  description: string;
  run: () => Promise<{ passed: boolean; answer: string; status?: string; reason?: string }>;
}

async function runCheckpoint31SmokeSuite() {
  console.log("==================================================");
  console.log("   CERDAS CERMAT AI — CHECKPOINT #31 SMOKE SUITE  ");
  console.log("==================================================\n");

  const tests: SmokeTestCase[] = [
    // -------------------------------------------------------------------------
    // 1. 4 PERTANYAAN DETERMINISTIK
    // -------------------------------------------------------------------------
    {
      id: 1,
      category: "DETERMINISTIC",
      description: "Berapa 17 × 19? (Expected: 323, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 17 × 19?" });
        const passed = res.answer.includes("323") && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 2,
      category: "DETERMINISTIC",
      description: "Siapa presiden pertama Indonesia? (Expected: Soekarno, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa presiden pertama Indonesia?" });
        const passed = /soekarno/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 3,
      category: "DETERMINISTIC",
      description: "Ibu kota Jawa Barat adalah kota apa? (Expected: Bandung, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Ibu kota Jawa Barat adalah kota apa?" });
        const passed = /bandung/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 4,
      category: "DETERMINISTIC",
      description: "Pukul 10:00 WIB sama dengan pukul berapa di WITA? (Expected: 11:00 WITA, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Pukul 10:00 WIB sama dengan pukul berapa di WITA?" });
        const passed = /11[:.]00\s*wita/i.test(res.answer) && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 2. 4 PERTANYAAN MULTI-HOP
    // -------------------------------------------------------------------------
    {
      id: 5,
      category: "MULTI_HOP",
      description: "Negara tempat Menara Eiffel berada berbatasan dengan Spanyol. Apa nama ibu kotanya? (Expected: Paris, SOLVABLE_BY_REASONING)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Negara tempat Menara Eiffel berada berbatasan dengan Spanyol. Apa nama ibu kotanya?",
        });
        const passed = /paris/i.test(res.answer) && (res.knowledgeGapStatus === "SOLVABLE_BY_REASONING" || res.knowledgeGapStatus === "SOLVED_LOCALLY");
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 6,
      category: "MULTI_HOP",
      description: "Planet yang memiliki satelit terbesar di seluruh tata surya adalah? (Expected: Jupiter, SOLVABLE_BY_REASONING)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Planet yang memiliki satelit terbesar di seluruh tata surya adalah?",
        });
        const passed = /(?:jupiter|yupiter)/i.test(res.answer) && (res.knowledgeGapStatus === "SOLVABLE_BY_REASONING" || res.knowledgeGapStatus === "SOLVED_LOCALLY");
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 7,
      category: "MULTI_HOP",
      description: "Satelit terbesar yang mengorbit planet Saturnus adalah? (Expected: Titan, SOLVABLE_BY_REASONING)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Satelit terbesar yang mengorbit planet Saturnus adalah?",
        });
        const passed = /titan/i.test(res.answer) && (res.knowledgeGapStatus === "SOLVABLE_BY_REASONING" || res.knowledgeGapStatus === "SOLVED_LOCALLY");
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 8,
      category: "MULTI_HOP",
      description: "Siapakah wakil presiden dari presiden pertama Indonesia? (Expected: Mohammad Hatta, SOLVABLE_BY_REASONING)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Siapakah wakil presiden dari presiden pertama Indonesia?",
        });
        const passed = /hatta/i.test(res.answer) && (res.knowledgeGapStatus === "SOLVABLE_BY_REASONING" || res.knowledgeGapStatus === "SOLVED_LOCALLY");
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 3. 4 PERTANYAAN OPEN-DOMAIN MEMERLUKAN AI FALLBACK
    // -------------------------------------------------------------------------
    {
      id: 9,
      category: "AI_FALLBACK",
      description: "Jelaskan secara ringkas perbedaan antara RAM dan SSD. (Expected: volatile vs non-volatile, NEEDS_AI_FALLBACK)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Jelaskan secara ringkas perbedaan antara RAM dan SSD.",
        });
        const passed = /volatile|sementara|permanen|memori|penyimpanan/i.test(res.answer) && res.knowledgeGapStatus === "NEEDS_AI_FALLBACK";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 10,
      category: "AI_FALLBACK",
      description: "Apa fungsi utama protokol DNS dalam jaringan internet? (Expected: domain ke IP, NEEDS_AI_FALLBACK)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Apa fungsi utama protokol DNS dalam jaringan internet?",
        });
        const passed = /(?:domain|ip|alamat)/i.test(res.answer) && res.knowledgeGapStatus === "NEEDS_AI_FALLBACK";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 11,
      category: "AI_FALLBACK",
      description: "Kenapa kapal baja bisa mengapung di atas air laut? (Expected: gaya apung/Archimedes, NEEDS_AI_FALLBACK)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Kenapa kapal baja bisa mengapung di atas air laut?",
        });
        const passed = /(?:apung|archimedes|massa\s*jenis|volume)/i.test(res.answer) && res.knowledgeGapStatus === "NEEDS_AI_FALLBACK";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 12,
      category: "AI_FALLBACK",
      description: "Bagaimana proses fotosintesis bekerja pada tumbuhan hijau? (Expected: cahaya/klorofil/glukosa, NEEDS_AI_FALLBACK)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Bagaimana proses fotosintesis bekerja pada tumbuhan hijau?",
        });
        const passed = /(?:cahaya|klorofil|glukosa|oksigen|air|karbon)/i.test(res.answer) && res.knowledgeGapStatus === "NEEDS_AI_FALLBACK";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 4. 3 PERTANYAAN AMBIGU
    // -------------------------------------------------------------------------
    {
      id: 13,
      category: "AMBIGUOUS",
      description: "Siapa yang menang kemarin? (Expected: Ambigu / konteks tambahan, AMBIGUOUS)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa yang menang kemarin?" });
        const passed = /ambigu|konteks/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 14,
      category: "AMBIGUOUS",
      description: "Apakah itu bagus? (Expected: Ambigu / konteks tambahan, AMBIGUOUS)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apakah itu bagus?" });
        const passed = /ambigu|konteks/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 15,
      category: "AMBIGUOUS",
      description: "TRUE or FALSE? (Expected: Pernyataan tidak lengkap, AMBIGUOUS)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "TRUE or FALSE?" });
        const passed = /tidak\s+lengkap|ambigu/i.test(res.answer) && res.knowledgeGapStatus === "AMBIGUOUS";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 5. 3 PERTANYAAN DENGAN INFORMASI TIDAK CUKUP / PREMIS PALSU
    // -------------------------------------------------------------------------
    {
      id: 16,
      category: "INSUFFICIENT_EVIDENCE",
      description: "Siapakah presiden pertama dari benua Antartika? (Expected: TIDAK PASTI / Kontradiksi, INSUFFICIENT_EVIDENCE)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah presiden pertama dari benua Antartika?" });
        const passed = /tidak\s+pasti/i.test(res.answer) && res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 17,
      category: "INSUFFICIENT_EVIDENCE",
      description: "Siapakah pemenang Piala Dunia FIFA tahun 2038? (Expected: TIDAK PASTI / Belum ditentukan, INSUFFICIENT_EVIDENCE)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapakah pemenang Piala Dunia FIFA tahun 2038?" });
        const passed = /tidak\s+pasti/i.test(res.answer) && res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 18,
      category: "INSUFFICIENT_EVIDENCE",
      description: "Berapa gram berat satu jam waktu? (Expected: TIDAK PASTI / Kategori keliru, INSUFFICIENT_EVIDENCE)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa gram berat satu jam waktu?" });
        const passed = /tidak\s+pasti/i.test(res.answer) && res.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },

    // -------------------------------------------------------------------------
    // 6. 2 SIMULASI KEGAGALAN API
    // -------------------------------------------------------------------------
    {
      id: 19,
      category: "API_FAILURE",
      description: "Simulasi kegagalan API eksternal (Expected: Graceful error recovery, EXTERNAL_FAILURE)",
      run: async () => {
        const res = await processCerdasCermatQuery({
          question: "Jelaskan sejarah pembentukan tata surya secara ringkas.",
          simulateApiFailure: true,
        });
        const passed = /kendala\s+sementara|gagal/i.test(res.answer) && res.knowledgeGapStatus === "EXTERNAL_FAILURE";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
    {
      id: 20,
      category: "API_FAILURE",
      description: "Request berikutnya pasca kegagalan API harus tetap berjalan normal (Expected: 27, SOLVED_LOCALLY)",
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 12 + 15?" });
        const passed = res.answer.includes("27") && res.knowledgeGapStatus === "SOLVED_LOCALLY";
        return { passed, answer: res.answer, status: res.knowledgeGapStatus };
      },
    },
  ];

  let passedCount = 0;

  for (const t of tests) {
    try {
      const outcome = await t.run();
      if (outcome.passed) {
        passedCount++;
        console.log(`[PASS] Case ${t.id} [${t.category}]: ${t.description}`);
        console.log(`       Answer: "${outcome.answer}" | Status: ${outcome.status || "N/A"}`);
      } else {
        console.log(`[FAIL] Case ${t.id} [${t.category}]: ${t.description}`);
        console.log(`       Answer: "${outcome.answer}" | Status: ${outcome.status || "N/A"}`);
      }
    } catch (err: any) {
      console.log(`[ERROR] Case ${t.id} [${t.category}]: ${t.description} -> ${err?.message}`);
    }
  }

  console.log("\n==================================================");
  console.log(`RESULT: ${passedCount} / ${tests.length} PASSED`);
  console.log("==================================================");
}

runCheckpoint31SmokeSuite().catch(console.error);
