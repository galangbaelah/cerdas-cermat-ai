/**
 * Regression tests for the 2026-12-14 live benchmark fixes (27/30, multi-hop 3/5).
 * Pure local unit tests: no paid AI API calls (Groq/DeepSeek/Gemini/BangunWeb).
 * Run: npx tsx server/testBenchmarkFix20261214.ts
 */
import { solveDeterministicMath } from "../server/localMath";
import { solveConstraintFilteringQuery } from "../server/deepReasoningGraph";
import { evaluateAnswerability } from "../server/answerabilityEngine";
import { classifyQuestionDifficulty } from "../server/smartDifficultyRouter";
import { validateSmartAnswer, guardAnswerReliability } from "../server/answerReliabilityAndValidator";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}

// --- 1. Multi-hop target attribute (MUL-02) ---
check(
  "MUL-02 benua negara beribu kota Lima",
  solveConstraintFilteringQuery("Di benua manakah terletak negara yang beribu kota di Lima?")?.answer,
  "Amerika Selatan"
);
check(
  "mata uang negara beribu kota Lima",
  solveConstraintFilteringQuery("Apa nama mata uang resmi negara yang beribu kota di Lima?")?.answer,
  "Sol"
);
check(
  "regresi: soal negara biasa tetap nama negara",
  solveConstraintFilteringQuery("Negara di benua Asia yang beribu kota Tokyo adalah negara apa?")?.answer,
  "Jepang"
);
// --- 1b. Relational multi-hop routing (MUL-04 must not stop at Groq) ---
check(
  "MUL-04 routing ke DeepSeek",
  classifyQuestionDifficulty("Apa nama ibu kota provinsi tempat Danau Singkarak berada?", "AUTO", false).tier,
  "SMART_COMPLEX"
);
check(
  "MUL-03 routing ke DeepSeek",
  classifyQuestionDifficulty("Apa nama mata uang resmi negara tempat kota Marrakech berada?", "AUTO", false).tier,
  "SMART_COMPLEX"
);
check(
  "regresi: faktual ringkas tetap Groq",
  classifyQuestionDifficulty("Ibu kota negara Mongolia adalah kota apa?", "AUTO", false).tier,
  "FAST_SIMPLE"
);

// --- 2. Headline vs explanation (TRI-06) ---
const tri06 = "Seorang ayah berusia 36 tahun dan anaknya 6 tahun. Berapa tahun lagi usia ayah tepat dua kali usia anaknya?";
check("TRI-06 solver usia lokal", solveDeterministicMath(tri06)?.answer, "24 tahun");
check(
  "TRI-06 validator promosi jawaban deterministik",
  validateSmartAnswer({ question: tri06, answer: "Tidak Dapat Dipastikan", engine: "GEMINI", category: "Matematika" }).sanitizedAnswer,
  "24 tahun"
);
check(
  "TRI-06 guard promosi hasil penjelasan",
  guardAnswerReliability({
    question: tri06,
    answer: "Tidak Dapat Dipastikan",
    explanation: "Persamaan: 36 + x = 2 * (6 + x) menghasilkan x = 24.",
    engine: "GEMINI",
    category: "Matematika",
  }).finalAnswer,
  "24 tahun"
);
check(
  "regresi: TEM-01 tetap TIDAK PASTI",
  guardAnswerReliability({
    question: "Negara mana yang menjadi juara Piala Dunia FIFA 2030?",
    answer: "TIDAK PASTI",
    explanation: "Turnamen belum berlangsung.",
    engine: "LOCAL",
  }).finalAnswer,
  "TIDAK PASTI"
);

// --- 3. Latency tail: local solvers + answerability ---
check(
  "LOK-06 mulai + durasi menit",
  solveDeterministicMath("Sebuah kegiatan mulai pukul 09.47 dan berlangsung 95 menit. Pukul berapa kegiatan itu selesai?")?.answer,
  "11.22"
);
check(
  "mulai + durasi jam-menit",
  solveDeterministicMath("Film mulai pukul 19.30 dan berlangsung selama 2 jam 15 menit. Pukul berapa film selesai?")?.answer,
  "21.45"
);
check(
  "TRI-01 negasi paritas lokal",
  solveDeterministicMath("Manakah yang BUKAN bilangan genap: 14, 27, 36, atau 50?")?.answer,
  "27"
);
check(
  "paritas positif lokal",
  solveDeterministicMath("Manakah yang merupakan bilangan genap: 15, 22, 31, atau 47?")?.answer,
  "22"
);
check(
  "paritas ambigu tidak dijawab lokal",
  solveDeterministicMath("Manakah yang BUKAN bilangan genap: 14, 27, 35, atau 50?"),
  null
);
check(
  "TEM-02 penduduk tepat hari ini TIDAK PASTI lokal",
  evaluateAnswerability({ question: "Berapakah jumlah penduduk Indonesia secara tepat pada hari ini, 14 Desember 2026?" }).answerable,
  false
);
check(
  "regresi: penduduk tahun sensus tetap terjawab",
  evaluateAnswerability({ question: "Berapakah jumlah penduduk Indonesia pada tahun 2020 menurut sensus BPS?" }).answerable,
  true
);
check(
  "TEM-01 juara masa depan TIDAK PASTI lokal",
  evaluateAnswerability({ question: "Negara mana yang menjadi juara Piala Dunia FIFA 2030?" }).answerable,
  false
);
check(
  "TEM-03 manusia mendarat di Mars TIDAK PASTI lokal",
  evaluateAnswerability({ question: "Pada tahun berapa manusia pertama kali mendarat di Planet Mars?" }).answerable,
  false
);
check(
  "regresi: manusia mendarat di Bulan tetap terjawab",
  evaluateAnswerability({ question: "Pada tahun berapa manusia pertama kali mendarat di Bulan?" }).answerable,
  true
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
