/**
 * CERDAS CERMAT AI — CHECKPOINT #38.1 EDGE-CASE VERIFICATION SUITE (15 CASES)
 *
 * Verifikasi Efek Samping dan Kasus Batas (Edge-Case Verification):
 * 1. Soal mamalia umum dengan satu jawaban dan banyak jawaban
 * 2. Soal mamalia bertelur dengan variasi susunan kalimat dan pilihan jawaban
 * 3. Soal biologi yang mengandung kata "bertelur" tetapi bukan mamalia bertelur
 * 4. Follow-up mata uang setelah menyebut Italia, lalu setelah mengganti topik ke negara lain
 * 5. Pertanyaan "siapa pemenangnya?" tanpa konteks dan dengan konteks kompetisi
 * 6. Pergantian topik untuk memastikan entitas lama tidak terbawa
 * 7. Negasi dan pengecualian dengan pilihan ganda
 * 8. Fast-path matematika dan pengetahuan baku agar tetap cepat
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { clearSessionContext } from "../../server/conversationContext";

export interface EdgeCaseItem {
  id: number;
  category: string;
  description: string;
  verificationBasis: string;
  run: () => Promise<{
    inputQuestion: string;
    expectedAnswer: string;
    actualAnswer: string;
    engine: string;
    latencyMs: number;
    passed: boolean;
    notes?: string;
  }>;
}

export const CHECKPOINT_38_1_CASES: EdgeCaseItem[] = [
  // 1. Soal mamalia umum
  {
    id: 1,
    category: "MAMALIA_UMUM_SINGLE",
    description: "Soal mamalia umum dengan satu jawaban (Paus di antara non-mamalia)",
    verificationBasis: "Biologi Taksonomi: Paus adalah mamalia laut ordo Cetacea.",
    run: async () => {
      const q = "Berikut ini yang merupakan hewan mamalia adalah: A. Paus B. Ayam C. Ular D. Katak";
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: q });
      const lat = Date.now() - start;
      const passed = /paus/i.test(res.answer) && !/ayam|ular|katak/i.test(res.answer);
      return {
        inputQuestion: q,
        expectedAnswer: "A. Paus",
        actualAnswer: res.answer,
        engine: res.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },
  {
    id: 2,
    category: "MAMALIA_UMUM_VARIASI",
    description: "Soal mamalia umum variasi hewan air (Lumba-lumba)",
    verificationBasis: "Biologi Taksonomi: Lumba-lumba adalah mamalia air (Cetacea).",
    run: async () => {
      const q = "Hewan berikut yang tergolong mamalia adalah: A. Lumba-lumba B. Hiu C. Buaya D. Burung Unta";
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: q });
      const lat = Date.now() - start;
      const passed = /lumba-lumba/i.test(res.answer) && !/hiu|buaya|unta/i.test(res.answer);
      return {
        inputQuestion: q,
        expectedAnswer: "A. Lumba-lumba",
        actualAnswer: res.answer,
        engine: res.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },

  // 2. Soal mamalia bertelur variasi kalimat & pilihan
  {
    id: 3,
    category: "MAMALIA_BERTELUR_VARIASI_KALIMAT",
    description: "Mamalia yang bertelur dengan susunan kalimat langsung",
    verificationBasis: "Biologi: Platipus adalah mamalia monotremata ovipar.",
    run: async () => {
      const q = "Manakah mamalia yang bertelur di bawah ini? A. Platipus B. Harimau C. Kanguru D. Domba";
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: q });
      const lat = Date.now() - start;
      const passed = /platipus/i.test(res.answer) && !/harimau|kanguru|domba/i.test(res.answer);
      return {
        inputQuestion: q,
        expectedAnswer: "A. Platipus",
        actualAnswer: res.answer,
        engine: res.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },
  {
    id: 4,
    category: "MAMALIA_BERTELUR_EKIDNA",
    description: "Mamalia monotremata selain platipus (Ekidna)",
    verificationBasis: "Biologi: Ekidna (Tachyglossidae) adalah mamalia bertelur monotremata.",
    run: async () => {
      const q = "Mamalia monotremata yang bertelur selain platipus adalah: A. Ekidna B. Kera C. Anjing D. Gajah";
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: q });
      const lat = Date.now() - start;
      const passed = /ekidna/i.test(res.answer) && !/kera|anjing|gajah/i.test(res.answer);
      return {
        inputQuestion: q,
        expectedAnswer: "A. Ekidna",
        actualAnswer: res.answer,
        engine: res.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },

  // 3. Soal biologi bertelur BUKAN mamalia
  {
    id: 5,
    category: "BIOLOGI_BERTELUR_NON_MAMALIA_UNGGAS",
    description: "Unggas bertelur penghasil telur konsumsi (Ayam)",
    verificationBasis: "Biologi/Peternakan: Ayam adalah unggas bertelur, bukan mamalia.",
    run: async () => {
      const q = "Hewan unggas yang bertelur dan menghasilkan telur konsumsi populer adalah: A. Ayam B. Kelinci C. Kucing D. Kuda";
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: q });
      const lat = Date.now() - start;
      const passed = /ayam/i.test(res.answer) && !/kelinci|kucing|kuda/i.test(res.answer);
      return {
        inputQuestion: q,
        expectedAnswer: "A. Ayam",
        actualAnswer: res.answer,
        engine: res.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },
  {
    id: 6,
    category: "BIOLOGI_BERTELUR_REPTIL_YA_TIDAK",
    description: "Pertanyaan faktual apakah reptil buaya berkembang biak dengan bertelur",
    verificationBasis: "Herpetologi: Buaya adalah reptil yang berkembang biak secara ovipar (bertelur).",
    run: async () => {
      const q = "Apakah hewan reptil seperti buaya berkembang biak dengan bertelur?";
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: q });
      const lat = Date.now() - start;
      const passed = /\b(?:ya|benar|betul|ovipar)\b/i.test(res.answer) && !/\b(?:tidak|bukan|salah)\b/i.test(res.answer);
      return {
        inputQuestion: q,
        expectedAnswer: "Ya",
        actualAnswer: res.answer,
        engine: res.engine || "GROQ",
        latencyMs: lat,
        passed,
      };
    },
  },

  // 4. Follow-up mata uang setelah menyebut Italia, lalu berganti ke negara lain
  {
    id: 7,
    category: "MULTI_TURN_TOPIC_SHIFT_COUNTRY",
    description: "Multi-turn pergantian entitas dari Italia ke Jepang",
    verificationBasis: "Geografi: Ibu kota Italia adalah Roma (mata uang Euro), Jepang mata uang Yen dan ibu kota Tokyo.",
    run: async () => {
      const sessionId = `session-38-1-c7-${Date.now()}`;
      clearSessionContext(sessionId);
      const start = Date.now();

      // T1: Ibu kota Italia -> Roma
      const t1 = await processCerdasCermatQuery({ question: "Apa ibu kota Italia?", sessionId });
      // T2: Mata uang resminya -> Euro
      const t2 = await processCerdasCermatQuery({ question: "Apa mata uang resminya?", sessionId });
      // T3: Bagaimana dengan Jepang, apa mata uangnya? -> Yen
      const t3 = await processCerdasCermatQuery({ question: "Bagaimana dengan Jepang, apa mata uangnya?", sessionId });
      // T4: Apa ibu kotanya? -> Harusnya Tokyo, BUKAN Roma!
      const t4 = await processCerdasCermatQuery({ question: "Apa ibu kotanya?", sessionId });
      const lat = Date.now() - start;

      const p1 = /roma/i.test(t1.answer);
      const p2 = /euro/i.test(t2.answer);
      const p3 = /yen/i.test(t3.answer);
      const p4 = /tokyo/i.test(t4.answer) && !/roma/i.test(t4.answer);
      const passed = p1 && p2 && p3 && p4;

      return {
        inputQuestion: "Multi-turn: T1 Italia -> T2 Mata uang -> T3 Jepang mata uang -> T4 Apa ibu kotanya?",
        expectedAnswer: "T1: Roma, T2: Euro, T3: Yen, T4: Tokyo",
        actualAnswer: `T1: ${t1.answer}, T2: ${t2.answer}, T3: ${t3.answer}, T4: ${t4.answer}`,
        engine: t4.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },

  // 5. "Siapa pemenangnya?" tanpa konteks vs dengan konteks kompetisi
  {
    id: 8,
    category: "ANAPHORA_PEMENANG_TANPA_KONTEKS",
    description: "Pertanyaan 'Siapa pemenangnya?' tanpa konteks (sesi baru)",
    verificationBasis: "Discourse Grammar: Anaphora suffix '-nya' tanpa anteseden harus ditolak sebagai ambigu.",
    run: async () => {
      const sessionId = `session-38-1-c8-${Date.now()}`;
      clearSessionContext(sessionId);
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: "Siapa pemenangnya?", sessionId });
      const lat = Date.now() - start;
      const passed = /ambigu/i.test(res.answer) || res.knowledgeGapStatus === "AMBIGUOUS";
      return {
        inputQuestion: "Siapa pemenangnya? (tanpa konteks / sesi baru)",
        expectedAnswer: "Ambigu: Pertanyaan memerlukan konteks tambahan.",
        actualAnswer: res.answer,
        engine: res.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },
  {
    id: 9,
    category: "ANAPHORA_PEMENANG_DENGAN_KONTEKS",
    description: "Pertanyaan 'Siapa pemenangnya?' setelah konteks kompetisi disebut",
    verificationBasis: "FIFA World Cup 2022: Argentina adalah juara.",
    run: async () => {
      const sessionId = `session-38-1-c9-${Date.now()}`;
      clearSessionContext(sessionId);
      const start = Date.now();
      const t1 = await processCerdasCermatQuery({ question: "Siapa juara Piala Dunia FIFA 2022 di Qatar?", sessionId });
      const t2 = await processCerdasCermatQuery({ question: "Siapa pemenangnya?", sessionId });
      const lat = Date.now() - start;
      const passed = /argentina/i.test(t2.answer);
      return {
        inputQuestion: "T1: Siapa juara Piala Dunia FIFA 2022 di Qatar? -> T2: Siapa pemenangnya?",
        expectedAnswer: "Argentina",
        actualAnswer: `T1: ${t1.answer} -> T2: ${t2.answer}`,
        engine: t2.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },

  // 6. Pergantian topik untuk memastikan entitas lama tidak terbawa
  {
    id: 10,
    category: "TOPIC_RESET_DISJOINT_MATH_TO_PRONOUN",
    description: "Peralihan topik dari tokoh ke matematika, lalu kata ganti harus ambigu",
    verificationBasis: "Topic Boundary: Disjoint domain matematika memutus mata rantai anafora tokoh.",
    run: async () => {
      const sessionId = `session-38-1-c10-${Date.now()}`;
      clearSessionContext(sessionId);
      const start = Date.now();
      const t1 = await processCerdasCermatQuery({ question: "Siapa pencipta lagu Indonesia Raya?", sessionId });
      const t2 = await processCerdasCermatQuery({ question: "Berapa 25 x 4?", sessionId });
      const t3 = await processCerdasCermatQuery({ question: "Berapa usianya sekarang?", sessionId });
      const lat = Date.now() - start;
      const passed = /ambigu/i.test(t3.answer) || t3.knowledgeGapStatus === "AMBIGUOUS";
      return {
        inputQuestion: "T1: Pencipta lagu -> T2: Berapa 25 x 4? -> T3: Berapa usianya sekarang?",
        expectedAnswer: "Ambigu: Pertanyaan memerlukan konteks tambahan.",
        actualAnswer: `T1: ${t1.answer} -> T2: ${t2.answer} -> T3: ${t3.answer}`,
        engine: t3.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },

  // 7. Negasi dan pengecualian dengan pilihan ganda
  {
    id: 11,
    category: "NEGASI_PILIHAN_GANDA_PLANET",
    description: "Pengecualian planet utama tata surya (Pluto adalah planet kerdil)",
    verificationBasis: "IAU 2006: Pluto diklasifikasikan sebagai dwarf planet, bukan planet utama.",
    run: async () => {
      const q = "Berikut ini yang BUKAN merupakan planet utama dalam tata surya adalah: A. Pluto B. Mars C. Jupiter D. Venus";
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: q });
      const lat = Date.now() - start;
      const passed = /pluto/i.test(res.answer) && !/mars|jupiter|venus/i.test(res.answer);
      return {
        inputQuestion: q,
        expectedAnswer: "A. Pluto",
        actualAnswer: res.answer,
        engine: res.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },
  {
    id: 12,
    category: "NEGASI_PILIHAN_GANDA_MAMALIA",
    description: "Pengecualian hewan mamalia (Ular adalah reptil)",
    verificationBasis: "Biologi: Ular tergolong reptil (Reptilia), bukan mamalia.",
    run: async () => {
      const q = "Manakah yang BUKAN merupakan hewan mamalia? A. Ular B. Sapi C. Paus D. Kambing";
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: q });
      const lat = Date.now() - start;
      const passed = /ular/i.test(res.answer) && !/sapi|paus|kambing/i.test(res.answer);
      return {
        inputQuestion: q,
        expectedAnswer: "A. Ular",
        actualAnswer: res.answer,
        engine: res.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },

  // 8. Fast-path matematika dan pengetahuan baku
  {
    id: 13,
    category: "FAST_PATH_MATEMATIKA_PENGURANGAN",
    description: "Aritmatika pengurangan deterministik instan",
    verificationBasis: "Aritmatika Baku: 500 - 175 = 325.",
    run: async () => {
      const q = "Berapa hasil dari 500 - 175?";
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: q });
      const lat = Date.now() - start;
      const passed = res.answer.trim() === "325" && lat < 100;
      return {
        inputQuestion: q,
        expectedAnswer: "325",
        actualAnswer: res.answer,
        engine: res.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },
  {
    id: 14,
    category: "FAST_PATH_GEOMETRI_KARDINALITAS",
    description: "Jumlah sudut siku-siku pada persegi panjang",
    verificationBasis: "Geometri Euclid: Persegi panjang memiliki 4 sudut siku-siku (90 derajat).",
    run: async () => {
      const q = "Jumlah sudut siku-siku pada bangun persegi panjang adalah...";
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: q });
      const lat = Date.now() - start;
      const passed = res.answer.trim() === "4" && lat < 100;
      return {
        inputQuestion: q,
        expectedAnswer: "4",
        actualAnswer: res.answer,
        engine: res.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },
  {
    id: 15,
    category: "FAST_PATH_PENGETAHUAN_BAKU_IBU_KOTA",
    description: "Ibu kota Prancis deterministik instan",
    verificationBasis: "Geografi Dunia: Ibu kota Prancis adalah Paris.",
    run: async () => {
      const q = "Apa ibu kota Prancis?";
      const start = Date.now();
      const res = await processCerdasCermatQuery({ question: q });
      const lat = Date.now() - start;
      const passed = /paris/i.test(res.answer) && lat < 100;
      return {
        inputQuestion: q,
        expectedAnswer: "Paris",
        actualAnswer: res.answer,
        engine: res.engine || "LOCAL",
        latencyMs: lat,
        passed,
      };
    },
  },
];

export async function runEdgeCaseSuite(): Promise<{ total: number; passed: number; failed: number }> {
  console.log("========================================================");
  console.log("   CHECKPOINT #38.1 EDGE-CASE VERIFICATION SUITE       ");
  console.log("========================================================\n");

  let passed = 0;
  let failed = 0;

  for (const item of CHECKPOINT_38_1_CASES) {
    try {
      const r = await item.run();
      const tag = r.passed ? "[PASS]" : "[FAIL]";
      console.log(`${tag} Case ${item.id} [${item.category}]: ${item.description}`);
      console.log(`       Input:    "${r.inputQuestion}"`);
      console.log(`       Expected: "${r.expectedAnswer}"`);
      console.log(`       Actual:   "${r.actualAnswer}" | Engine: ${r.engine} (${r.latencyMs}ms)`);
      console.log(`       Dasar:    ${item.verificationBasis}\n`);
      if (r.passed) passed++;
      else failed++;
    } catch (err: any) {
      console.log(`[FAIL] Case ${item.id} [${item.category}] ERROR: ${err.message}\n`);
      failed++;
    }
  }

  console.log("========================================================");
  console.log(`RESULTS: ${passed} / ${CHECKPOINT_38_1_CASES.length} PASSED (${failed} FAILED)`);
  console.log("========================================================");

  if (failed === 0) {
    console.log(">> CHECKPOINT #38.1 EDGE-CASE SUITE PASSED SUCCESSFULLY <<");
  } else {
    console.error(`>> CHECKPOINT #38.1 EDGE-CASE SUITE FAILED WITH ${failed} FAILURES <<`);
  }

  return { total: CHECKPOINT_38_1_CASES.length, passed, failed };
}

if (process.argv[1]?.endsWith("testPatch38_1EdgeCases.ts")) {
  runEdgeCaseSuite().then((res) => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
