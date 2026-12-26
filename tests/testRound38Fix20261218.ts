// Round38: akar fresh29 — gate target peran: kata "mahapatih" sebagai
// pendamping tidak boleh menimpa target "raja". Pola umum, bukan hafalan soal.
import { readFileSync } from "fs";
import { processDeepReasoningGraph } from "../server/deepReasoningGraph";
import { parseUniversalQuestionIR } from "../server/universalQuestionParser";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";

let pass = 0, fail = 0;
const check = (n: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? "PASS" : "FAIL"} ${n}: ${JSON.stringify(got)}${ok ? "" : ` != ${JSON.stringify(want)}`}`);
  ok ? pass++ : fail++;
};
const ans = (q: string) => processDeepReasoningGraph(q, parseUniversalQuestionIR(q))?.answer ?? null;

check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);

// Target raja, mahapatih hanya pendamping -> raja, bukan mahapatihnya
check("raja bersama mahapatih", ans("Raja Majapahit yang memerintah pada masa kejayaannya bersama Mahapatih Gajah Mada adalah siapa?"), "Hayam Wuruk");
check("raja didampingi mahapatih", ans("Siapa raja Kerajaan Majapahit yang didampingi oleh Mahapatih Gajah Mada?"), "Hayam Wuruk");
check("raja masa kejayaan variasi", ans("Majapahit mencapai puncak kejayaan di bawah raja siapa, yang dibantu Mahapatih Gajah Mada?"), "Hayam Wuruk");

// Jebakan mirip berjawaban beda: target mahapatih tetap Gajah Mada
check("mahapatih pendamping raja", ans("Mahapatih yang mendampingi Raja Hayam Wuruk adalah siapa?"), "Gajah Mada");
check("sumpah palapa tetap", ans("Siapa mahapatih Majapahit yang mengucapkan Sumpah Palapa?"), "Gajah Mada");
check("patih majapahit tetap", ans("Siapa patih Majapahit yang terkenal dengan Sumpah Palapa?"), "Gajah Mada");

// Di luar pola: raja pertama/pendiri tidak boleh jadi Hayam Wuruk
check("raja pertama bukan hayam", ans("Siapa raja pertama Kerajaan Majapahit?") === "Hayam Wuruk", false);
check("pendiri bukan hayam", ans("Siapa pendiri Kerajaan Majapahit yang dibantu mahapatihnya?") === "Hayam Wuruk", false);

console.log(`\nRound38: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
