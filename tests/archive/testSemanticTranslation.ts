import {
  analyzeTranslationQuery,
  resolveTranslationSense,
  solveSemanticTranslation,
} from "../../server/semanticTranslation";
import { detectRiddle, solveRiddle } from "../../server/riddleEngine";

interface TestCase {
  name: string;
  run: () => boolean | Promise<boolean>;
}

const tests: TestCase[] = [
  // 1. Indonesian source 'cat' -> English 'paint'
  {
    name: "Translation: 'cat' ID -> EN must resolve to paint",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Inggrisnya cat?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("paint");
    },
  },

  // 2. English source 'main' -> Indonesian 'utama'
  {
    name: "Translation: 'main' EN -> ID must resolve to utama",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Indonesianya main?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("utama");
    },
  },

  // 3. Polysemy/Ambiguity: 'jam' ID -> EN
  {
    name: "Translation: 'jam' ID -> EN returns hour / clock / time",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Inggrisnya jam?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("hour") || ansLower.includes("clock") || ansLower.includes("time");
    },
  },

  // 4. Polysemy: 'book' EN -> ID returns buku / memesan
  {
    name: "Translation: 'book' EN -> ID returns buku",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Indonesianya book?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("buku");
    },
  },

  // 5. Polysemy: 'date' EN -> ID
  {
    name: "Translation: 'date' EN -> ID returns tanggal / kurma",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Indonesianya date?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("tanggal") || ansLower.includes("kurma") || ansLower.includes("kencan");
    },
  },

  // 6. Polysemy: 'mouse' EN -> ID
  {
    name: "Translation: 'mouse' EN -> ID returns tikus / mouse",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Indonesianya mouse?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("tikus");
    },
  },

  // 7. Polysemy: 'bank' EN -> ID
  {
    name: "Translation: 'bank' EN -> ID returns bank / tepi sungai",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Indonesianya bank?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("bank");
    },
  },

  // 8. Polysemy: 'park' EN -> ID
  {
    name: "Translation: 'park' EN -> ID returns taman / memarkir",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Indonesianya park?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("taman");
    },
  },

  // 9. Polysemy: 'wave' EN -> ID
  {
    name: "Translation: 'wave' EN -> ID returns gelombang / melambai",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Indonesianya wave?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("gelombang") || ansLower.includes("ombak");
    },
  },

  // 10. Direct: 'kucing' ID -> EN returns cat
  {
    name: "Translation: 'kucing' ID -> EN returns cat",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Inggrisnya kucing?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower === "cat" || ansLower.includes("cat");
    },
  },

  // 11. Direct: 'anjing' ID -> EN returns dog
  {
    name: "Translation: 'anjing' ID -> EN returns dog",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Inggrisnya anjing?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower === "dog" || ansLower.includes("dog");
    },
  },

  // 12. Direct: 'rumah' ID -> EN returns house / home
  {
    name: "Translation: 'rumah' ID -> EN returns house",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Inggrisnya rumah?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("house") || ansLower.includes("home");
    },
  },

  // 13. Direct: 'buku' ID -> EN returns book
  {
    name: "Translation: 'buku' ID -> EN returns book",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Inggrisnya buku?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("book");
    },
  },

  // 14. Direct: 'air' ID -> EN returns water
  {
    name: "Translation: 'air' ID -> EN returns water",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Inggrisnya air?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("water");
    },
  },

  // 15. Direct: 'api' ID -> EN returns fire
  {
    name: "Translation: 'api' ID -> EN returns fire",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Inggrisnya api?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("fire");
    },
  },

  // 16. Direct: 'computer' EN -> ID returns komputer
  {
    name: "Translation: 'computer' EN -> ID returns komputer",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Indonesianya computer?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("komputer");
    },
  },

  // 17. Direct: 'teacher' EN -> ID returns guru
  {
    name: "Translation: 'teacher' EN -> ID returns guru",
    run: () => {
      const res = solveSemanticTranslation("apa bahasa Indonesianya teacher?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("guru");
    },
  },

  // 18. Pattern variant: 'bahasa Inggris dari apel?'
  {
    name: "Translation pattern: 'bahasa Inggris dari apel?' returns apple",
    run: () => {
      const res = solveSemanticTranslation("bahasa Inggris dari apel?");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("apple");
    },
  },

  // 19. Pattern variant: 'translate car to Indonesian'
  {
    name: "Translation pattern: 'translate car to Indonesian' returns mobil",
    run: () => {
      const res = solveSemanticTranslation("translate car to Indonesian");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("mobil");
    },
  },

  // 20. Pattern variant: 'translate run to Indonesian'
  {
    name: "Translation pattern: 'translate run to Indonesian' returns lari / berlari",
    run: () => {
      const res = solveSemanticTranslation("translate run to Indonesian");
      if (!res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("lari");
    },
  },

  // 21. Riddle: 'punya leher tapi tidak punya kepala'
  {
    name: "Riddle: 'punya leher tapi tidak punya kepala' -> Baju / Kaos / Botol",
    run: () => {
      const q = "Aku punya leher tapi tidak punya kepala. Apakah aku?";
      const isRiddle = detectRiddle(q);
      const res = solveRiddle(q);
      if (!isRiddle.isRiddle || !res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("baju") || ansLower.includes("kaos") || ansLower.includes("botol");
    },
  },

  // 22. Riddle: 'selalu naik tapi tidak pernah turun'
  {
    name: "Riddle: 'selalu naik tapi tidak pernah turun' -> Umur / Usia",
    run: () => {
      const q = "Apa yang selalu naik tapi tidak pernah turun?";
      const isRiddle = detectRiddle(q);
      const res = solveRiddle(q);
      if (!isRiddle.isRiddle || !res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("umur") || ansLower.includes("usia");
    },
  },

  // 23. Riddle in English: 'what has keys but no locks?'
  {
    name: "Riddle: 'What has keys but no locks?' -> Piano / Keyboard",
    run: () => {
      const q = "What has keys but no locks?";
      const isRiddle = detectRiddle(q);
      const res = solveRiddle(q);
      if (!isRiddle.isRiddle || !res) return false;
      const ansLower = res.answer.toLowerCase();
      return ansLower.includes("piano") || ansLower.includes("keyboard");
    },
  },

  // 24. Non-riddle exclusion: factual question must NOT be classified as riddle
  {
    name: "Riddle exclusion: 'Apa ibukota Indonesia?' must NOT be a riddle",
    run: () => {
      const q = "Apa ibukota Indonesia?";
      const isRiddle = detectRiddle(q);
      return isRiddle.isRiddle === false;
    },
  },
];

export async function runSemanticTranslationTests() {
  console.log(`\n========================================`);
  console.log(`RUNNING SEMANTIC TRANSLATION & RIDDLE TESTS (Patch #12)`);
  console.log(`Total tests: ${tests.length}`);
  console.log(`========================================\n`);

  let passed = 0;
  let failed = 0;

  for (const t of tests) {
    try {
      const ok = await t.run();
      if (ok) {
        passed++;
        console.log(`✅ [PASS] ${t.name}`);
      } else {
        failed++;
        console.error(`❌ [FAIL] ${t.name}`);
      }
    } catch (err) {
      failed++;
      console.error(`❌ [ERROR] ${t.name}:`, err);
    }
  }

  console.log(`\n----------------------------------------`);
  console.log(`Semantic Tests Finished: ${passed} passed, ${failed} failed.`);
  console.log(`----------------------------------------\n`);

  if (failed > 0) {
    throw new Error(`Semantic Translation tests failed: ${failed} failed.`);
  }
}

// Run directly if executed as main
if (process.argv[1]?.includes("testSemanticTranslation")) {
  runSemanticTranslationTests().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
