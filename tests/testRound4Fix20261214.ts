/**
 * Tests for the v1.2.3 round-4 fixes (hard-benchmark v1.2.2: 48/50).
 * Pure local unit tests: no paid AI API calls. Cases are varied
 * (different countries/cities/names) so the fixes generalise.
 * Run: npm run test:round4-fix
 */
import { parseUniversalQuestionIR } from "../server/universalQuestionParser";
import { processDeepReasoningGraph } from "../server/deepReasoningGraph";
import { validateAndTransformAnswer, detectRequestedEntityType } from "../server/entityValidator";
import { evaluateAnswerability } from "../server/answerabilityEngine";
import { solveSmartLocalSolvers } from "../src/utils/smartLocalSolvers";
import {
  isTrapWarningRelevant,
  stripIrrelevantTrapWarning,
  stripIrrelevantMisconception,
} from "../src/utils/trapWarningGuard";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
// Live path: parser IR + graph together (the v1.2.2 failure only showed here).
const live = (q: string) => processDeepReasoningGraph(q, parseUniversalQuestionIR(q))?.answer ?? null;
const answerType = (q: string) => parseUniversalQuestionIR(q).answerType;
const smart = (q: string) => solveSmartLocalSolvers(q)?.answer ?? null;

// --- 1. Head target beats "beribu kota X" identifier (live path) ---
check("live bahasa negara beribu kota Brasilia", live("Bahasa resmi apa yang digunakan di negara beribu kota Brasilia?"), "Bahasa Portugis");
check("live bahasa negara beribu kota Ankara", live("Bahasa resmi apa yang digunakan di negara beribu kota Ankara?"), "Bahasa Turki");
check("live bahasa negara beribu kota Ottawa", live("Bahasa resmi apa yang digunakan di negara beribu kota Ottawa?"), "Bahasa Inggris dan Prancis");
check("live mata uang negara beribu kota Seoul", live("Apa mata uang negara yang beribu kota Seoul?"), "Won");
check("live benua negara beribu kota Kairo", live("Di benua apa negara yang beribu kota Kairo berada?"), "Afrika");
check("live presiden negara beribu kota Paris", live("Siapa presiden negara yang beribu kota Paris?"), "Emmanuel Macron");
check("live presiden negara beribu kota Tokyo diam", live("Siapa presiden negara yang beribu kota Tokyo saat ini?"), null);
check("parser bahasa bukan CITY", answerType("Bahasa resmi apa yang digunakan di negara beribu kota Brasilia?"), "LANGUAGE");
check("parser benua bukan CITY", answerType("Di benua apa negara yang beribu kota Ottawa berada?"), "CONTINENT");
check("parser presiden bukan CITY", answerType("Siapa presiden negara yang beribu kota Paris?"), "PERSON");
check("parser negara beribu kota = COUNTRY", answerType("Negara apa yang beribu kota Tokyo?"), "COUNTRY");
check("live negara beribu kota Tokyo", live("Negara apa yang beribu kota Tokyo?"), "Jepang");
check("regresi ibu kota Jepang", live("Apa ibu kota Jepang?"), "Tokyo");
check("regresi ibu kota landmark", live("Ibu kota negara tempat Menara Eiffel berada apa?"), "Paris");
check("regresi mata uang Taj Mahal", live("Apa mata uang resmi negara tempat Taj Mahal berada?"), "Rupee");

// --- 2. Island relation + validator ---
check("pulau Tokyo", live("Di pulau apa Tokyo berada?"), "Honshu");
check("pulau Jakarta", live("Di pulau apa Jakarta berada?"), "Jawa");
check("pulau London", live("Di pulau apa London berada?"), "Britania Raya");
check("pulau Denpasar", live("Di pulau apa Denpasar berada?"), "Bali");
check("pulau Makassar", live("Di pulau apa Makassar berada?"), "Sulawesi");
check("pulau Manila", live("Di pulau apa Manila berada?"), "Luzon");
check("pulau Sapporo", live("Di pulau apa Sapporo berada?"), "Hokkaido");
check("pulau tak dikenal diam (routing AI)", live("Di pulau apa Paris berada?"), null);
check("validator target pulau", detectRequestedEntityType("Di pulau apa Tokyo berada?"), "ISLAND");
check("validator tolak negara untuk pulau", validateAndTransformAnswer("Di pulau apa Tokyo berada?", "Jepang").isValid, false);
check("validator tolak benua untuk pulau", validateAndTransformAnswer("Di pulau apa Jakarta berada?", "Asia").isValid, false);
check("validator terima pulau", validateAndTransformAnswer("Di pulau apa Tokyo berada?", "Honshu").isValid, true);
check("validator terima Pulau Jawa", validateAndTransformAnswer("Di pulau apa Jakarta berada?", "Pulau Jawa").isValid, true);

// --- 3. Client banner strip (instant/cache/history paths) ---
const usBanner = "Miskonsepsi Geografi: Bukan New York City. Ibu kota Amerika Serikat adalah Washington D.C.";
check("banner AS tak relevan di soal NTT", isTrapWarningRelevant("Apa ibu kota Provinsi Nusa Tenggara Timur?", usBanner), false);
check("banner AS relevan di soal ibu kota AS", isTrapWarningRelevant("Apa ibu kota Amerika Serikat?", usBanner), true);
check("banner AS tak relevan target bahasa", isTrapWarningRelevant("Bahasa resmi apa di negara beribu kota Washington?", usBanner), false);
const stripped = stripIrrelevantTrapWarning("Apa ibu kota Provinsi Nusa Tenggara Timur?", {
  answer: "Kupang",
  trapWarning: usBanner,
  isTrapQuestion: true,
  explanation: "Ibu kota Provinsi Nusa Tenggara Timur.",
});
check("strip banner dari hasil client", stripped.trapWarning, undefined);
check("strip banner jawaban utuh", stripped.answer, "Kupang");
check(
  "strip miskonsepsi dari explanation cache",
  stripIrrelevantMisconception("Apa ibu kota Provinsi Nusa Tenggara Timur?", `${usBanner} Ibu kota Provinsi Nusa Tenggara Timur adalah Kupang.`),
  "Ibu kota Provinsi Nusa Tenggara Timur adalah Kupang."
);
check(
  "explanation relevan tidak disentuh",
  stripIrrelevantMisconception("Apa ibu kota Amerika Serikat?", usBanner),
  usBanner
);

// --- 4a. Local syllogism solver (varied premises) ---
check("silogisme predikat frasa", smart("Semua burung bisa terbang. Penguin adalah burung. Kesimpulan apa yang ditarik dari dua premis tersebut?"), "Penguin bisa terbang");
check("silogisme adalah B", smart("Semua mamalia adalah hewan berdarah panas. Paus adalah mamalia. Apa kesimpulannya?"), "Paus adalah hewan berdarah panas");
check("silogisme setiap", smart("Setiap siswa kelas ini adalah anggota pramuka. Dina adalah siswa kelas ini. Kesimpulan apa yang dapat ditarik?"), "Dina adalah anggota pramuka");
check("silogisme rantai", smart("Semua kucing adalah mamalia. Semua mamalia adalah vertebrata. Kesimpulan apa yang ditarik?"), "Semua kucing adalah vertebrata");
check("silogisme negatif", smart("Tidak ada ikan yang bernapas dengan paru-paru. Salmon adalah ikan. Apa kesimpulannya?"), "Salmon tidak bernapas dengan paru-paru");
check("silogisme sebagian diam", smart("Sebagian burung bisa terbang. Penguin adalah burung. Kesimpulan apa yang ditarik?"), null);
check("bukan silogisme diam", smart("Semua burung bisa terbang. Penguin adalah burung. Berapa jumlah burung?"), null);

// --- 4b. Local answerability: future winner + exact population today ---
const ans = (q: string) => evaluateAnswerability({ question: q });
check("pemenang masa depan lokal", ans("Siapa yang akan memenangkan Piala Dunia sepak bola berikutnya?").answerable, false);
check("juara mendatang lokal", ans("Siapa juara Liga Champions musim mendatang?").answerable, false);
check("pemenang masa lalu tetap bisa dijawab", ans("Siapa pemenang Piala Dunia 2022?").answerable, true);
check("penduduk tepat hari ini lokal", ans("Berapa tepatnya jumlah penduduk Indonesia hari ini?").answerable, false);
check("penduduk tepat variasi urutan", ans("Jumlah penduduk Jepang secara persis pada detik ini berapa?").answerable, false);
check("penduduk sensus tetap bisa dijawab", ans("Berapa jumlah penduduk Indonesia menurut sensus 2020?").answerable, true);
check("penduduk perkiraan tetap bisa dijawab", ans("Kira-kira berapa jumlah penduduk Indonesia saat ini?").answerable, true);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
