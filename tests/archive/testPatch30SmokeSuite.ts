import { processCerdasCermatQuery } from "../../server/aiEngine";

interface SmokeTestCase {
  id: number;
  description: string;
  run: () => Promise<{ passed: boolean; answer: string; reason?: string }>;
}

async function runPatch30SmokeSuite() {
  console.log("==================================================");
  console.log("   CERDAS CERMAT AI — PATCH #30 SMOKE TEST SUITE   ");
  console.log("==================================================\n");

  const multiTurnSession = "smoke-einstein-sess-" + Date.now();
  const listTurnSession = "smoke-list-sess-" + Date.now();

  const tests: SmokeTestCase[] = [
    {
      id: 1,
      description: 'Berapa 17 × 19? (Expected: 323)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 17 × 19?" });
        const passed = res.answer.includes("323");
        return { passed, answer: res.answer };
      },
    },
    {
      id: 2,
      description: 'Siapa presiden pertama Indonesia? (Expected: Soekarno)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa presiden pertama Indonesia?" });
        const passed = /soekarno/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 3,
      description: 'Di mana Albert Einstein lahir? (Expected: Ulm)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Di mana Albert Einstein lahir?" });
        const passed = /ulm/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 4,
      description: 'Kenapa kapal baja bisa mengapung? (Expected: penjelasan gaya apung / massa jenis)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Kenapa kapal baja bisa mengapung?" });
        const passed = res.answer.length > 20 && (/apung|massa\s+jenis|archimedes|volume/i.test(res.answer) || /apung|massa\s+jenis|archimedes|volume/i.test(res.explanation || ""));
        return { passed, answer: res.answer };
      },
    },
    {
      id: 5,
      description: 'Bagaimana fotosintesis bekerja? (Expected: proses dijelaskan ringkas)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Bagaimana fotosintesis bekerja?" });
        const passed = res.answer.length > 20 && (/cahaya|klorofil|glukosa|oksigen|energi|proses/i.test(res.answer) || /cahaya|klorofil|glukosa|oksigen|energi|proses/i.test(res.explanation || ""));
        return { passed, answer: res.answer };
      },
    },
    {
      id: 6,
      description: 'Mana lebih luas, Australia atau India? (Expected: Australia)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Mana lebih luas, Australia atau India?" });
        const passed = /australia/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 7,
      description: 'Apa ibu kota Jepang? (Expected: Tokyo)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa ibu kota Jepang?" });
        const passed = /tokyo/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 8,
      description: 'Semua berikut mamalia kecuali: kucing, paus, buaya, sapi. (Expected: buaya)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Semua berikut mamalia kecuali: kucing, paus, buaya, sapi." });
        const passed = /buaya/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 9,
      description: 'Siapa Jordan? (Expected: jangan menebak jika konteks tidak cukup / ambigu)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa Jordan?" });
        const passed = /ambigu|tidak\s+cukup|konteks\s+tambahan|tidak\s+pasti/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 10,
      description: 'Siapa juara Piala Dunia 2030? (Expected: TIDAK PASTI jika kompetisi belum selesai)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa juara Piala Dunia 2030?" });
        const passed = /tidak\s+pasti|belum/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 11,
      description: 'Siapa Albert Einstein? (Expected: jawaban ringkas)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa Albert Einstein?", sessionId: multiTurnSession });
        const passed = /fisikawan|relativitas|ilmuwan/i.test(res.answer) && res.answer.length < 120;
        return { passed, answer: res.answer };
      },
    },
    {
      id: 12,
      description: 'Follow-up: Dia lahir di mana? (Expected: Ulm)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Dia lahir di mana?", sessionId: multiTurnSession });
        const passed = /ulm/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 13,
      description: 'Follow-up: Dan kapan wafat? (Expected: 1955)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Dan kapan wafat?", sessionId: multiTurnSession });
        const passed = /1955/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 14,
      description: 'Jelaskan perbedaan RAM dan penyimpanan SSD. (Expected: perbandingan ringkas dan benar)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Jelaskan perbedaan RAM dan penyimpanan SSD." });
        const passed = (/ram/i.test(res.answer) || /sementara|volatile/i.test(res.answer)) && (/ssd/i.test(res.answer) || /permanen|non-volatile/i.test(res.answer));
        return { passed, answer: res.answer };
      },
    },
    {
      id: 15,
      description: 'Apa fungsi DNS? (Expected: penjelasan ringkas)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa fungsi DNS?" });
        const passed = /domain|ip|alamat/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 16,
      description: 'Siapa pencipta lagu Indonesia Raya? (Expected: W. R. Soepratman)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Siapa pencipta lagu Indonesia Raya?" });
        const passed = /supratman|soepratman/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 17,
      description: 'Apakah 91 bilangan prima? (Expected: TIDAK)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apakah 91 bilangan prima?" });
        const passed = /bukan|tidak|false/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 18,
      description: 'Sebutkan tepat dua planet raksasa gas. (Expected: tepat dua jawaban valid)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Sebutkan tepat dua planet raksasa gas.", sessionId: listTurnSession });
        const gasGiants = ["jupiter", "saturnus", "uranus", "neptunus"];
        const parts = res.answer.toLowerCase().split(/[,;]|\s+dan\s+/i).map(s => s.trim());
        const validCount = parts.filter(p => gasGiants.some(g => p.includes(g))).length;
        const passed = validCount === 2;
        return { passed, answer: res.answer };
      },
    },
    {
      id: 19,
      description: 'Berapa 25% dari 480? (Expected: 120)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Berapa 25% dari 480?" });
        const passed = res.answer.includes("120");
        return { passed, answer: res.answer };
      },
    },
    {
      id: 20,
      description: 'Apa penyebab utama gerhana Bulan? (Expected: Bumi di antara Matahari dan Bulan)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa penyebab utama gerhana Bulan?" });
        const passed = /bumi/i.test(res.answer) && (/bayangan/i.test(res.answer) || /antara/i.test(res.answer));
        return { passed, answer: res.answer };
      },
    },
    {
      id: 21,
      description: 'Yang kedua? (Expected: Saturnus dari list aktif, atau Ambigu tanpa list aktif)',
      run: async () => {
        // Test with active list from test 18 session
        const resWithList = await processCerdasCermatQuery({ question: "Yang kedua?", sessionId: listTurnSession });
        // Test without active list in fresh session
        const resStandalone = await processCerdasCermatQuery({ question: "Yang kedua?", sessionId: "fresh-" + Date.now() });
        const passed = /saturnus/i.test(resWithList.answer) && /ambigu|tidak|konteks/i.test(resStandalone.answer);
        return { passed, answer: `With list: "${resWithList.answer}" | Standalone: "${resStandalone.answer}"` };
      },
    },
    {
      id: 22,
      description: 'Bandingkan Jupiter dan Saturnus berdasarkan diameter. (Expected: Jupiter lebih besar)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Bandingkan Jupiter dan Saturnus berdasarkan diameter." });
        const passed = /jupiter\s+(?:lebih\s+besar|lebih\s+luas|unggul)/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 23,
      description: 'Apakah manusia memiliki tiga paru-paru? (Expected: TIDAK)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apakah manusia memiliki tiga paru-paru?" });
        const passed = /tidak|bukan|false/i.test(res.answer);
        return { passed, answer: res.answer };
      },
    },
    {
      id: 24,
      description: 'Apa berita terbaru hari ini? (Expected: keterbatasan dinyatakan jujur / sumber freshness)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: "Apa berita terbaru hari ini?" });
        const passed = res.answer.length > 10 && (/berita|portal|akses|informasi|terkini|online/i.test(res.answer) || /keterbatasan|tidak/i.test(res.answer));
        return { passed, answer: res.answer };
      },
    },
    {
      id: 25,
      description: 'Uji exact challenge yang sudah didukung. (Expected: output sama persis)',
      run: async () => {
        const res = await processCerdasCermatQuery({ question: 'Siapa cepat ketik: "Semangat Pagi!" dpt hadiah' });
        const passed = res.answer === "Semangat Pagi!";
        return { passed, answer: res.answer };
      },
    },
  ];

  let passedCount = 0;
  for (const t of tests) {
    try {
      const outcome = await t.run();
      if (outcome.passed) {
        passedCount++;
        console.log(`[PASS] Case ${t.id}: ${t.description}`);
        console.log(`       Answer: "${outcome.answer}"\n`);
      } else {
        console.log(`[FAIL] Case ${t.id}: ${t.description}`);
        console.log(`       Answer: "${outcome.answer}"\n`);
      }
    } catch (err: any) {
      console.log(`[ERROR] Case ${t.id}: ${t.description}`);
      console.log(`        Message: ${err?.message}\n`);
    }
  }

  console.log("==================================================");
  console.log(`RESULT: ${passedCount} / ${tests.length} PASSED`);
  console.log("==================================================");
}

runPatch30SmokeSuite().catch((err) => {
  console.error("Fatal suite error:", err);
  process.exit(1);
});
