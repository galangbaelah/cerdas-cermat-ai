/**
 * Tests for v1.3.1 round-12 targeted parser/math/lexicon fixes.
 * Pure local, no paid API calls. Run: npm run test:round12-fix
 */
import { CLEAN_PASS_THROUGH_SET, fuzzyMatchSingleToken } from "../server/fuzzyQuizLexicon";
import { isWhApakahQuery } from "../server/quizUtils";
import { solveLocalMath, solveBooleanEquality } from "../server/localMath";
import { verifyAnswer } from "../server/semanticVerifier";
import { detectAnswerType } from "../server/universalQuestionParser";
import { buildGroqSystemInstruction } from "../server/groqEngine";
import { buildOptimizedDeepSeekSystemPrompt, buildDeepSeekSystemPrompt } from "../server/bangunWebEngine";

let passed = 0; let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++; else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const math = (q: string) => solveLocalMath(q)?.answer ?? null;

// --- 1. Fuzzy lexicon: baku nouns never false-corrected ---
for (const w of ["sebutan","julukan","panggilan","pengertian","definisi","kepanjangan","singkatan","akronim","kegunaan","satuan","besaran","rumusan","pilihan","jawaban","urutan","susunan","ukuran","perbedaan","persamaan","peranan","batasan","aturan","perhitungan","ketinggian","kedalaman","ketebalan","kepadatan"]) {
  check(`clean pass-through ${w}`, CLEAN_PASS_THROUGH_SET.has(w) && fuzzyMatchSingleToken(w) === null, true);
}
check("sebutan tidak jadi sebutkan", fuzzyMatchSingleToken("sebutan"), null);
// Legit typo correction still works (held-out Discord-style typo)
check("typo sah tetap dikoreksi", (fuzzyMatchSingleToken("sebutkann") ?? fuzzyMatchSingleToken("sebutkanx")) !== null, true);

// --- 2. WH-apakah class nouns ---
check("daerah apakah = WH", isWhApakahQuery("Berasal dari daerah apakah tari kecak?"), true);
check("wilayah apakah = WH", isWhApakahQuery("Termasuk wilayah apakah Kepulauan Seribu?"), true);
check("terbuat dari bahan apakah = WH", isWhApakahQuery("Terbuat dari bahan apakah kain songket?"), true);
check("zaman apakah = WH", isWhApakahQuery("Hidup pada zaman apakah dinosaurus?"), true);
check("olahraga apakah = WH", isWhApakahQuery("Termasuk olahraga apakah pencak silat?"), true);
check("paus mamalia = boolean", isWhApakahQuery("Apakah paus adalah mamalia?"), false);
check("2+2=5 = boolean", isWhApakahQuery("Apakah 2 + 2 sama dengan 5?"), false);
check("apakah benar = boolean", isWhApakahQuery("Apakah benar bumi itu datar?"), false);

// --- 3. Compound roots ---
check("akar 144 + 8", math("Berapakah hasil dari akar 144 ditambah 8?"), "20");
check("akar25+akar16", math("akar 25 + akar 16"), "9");
check("cbrt27+5", math("akar pangkat 3 dari 27 ditambah 5"), "8");
check("akar kuadrat tunggal", math("Berapakah akar kuadrat dari 81?"), "9");
check("akar pangkat dua gabungan", math("akar pangkat dua dari 49 dikurangi 3"), "4");
check("akar dari X gabungan", math("akar dari 100 ditambah akar dari 36"), "16");
check("akar tumbuhan bukan matematika", math("Bagian tumbuhan apa yang menyerap air dari tanah?") !== "sqrt", true);

// --- 4. Boolean equality ---
check("2+2=5 Tidak", math("Apakah 2 + 2 sama dengan 5?"), "Tidak");
check("2+2=4 Ya", math("Apakah 2 + 2 sama dengan 4?"), "Ya");
check("benarkah 3x3=9", math("Benarkah 3 x 3 sama dengan 9?"), "Ya");
check("apakah hasil 10-4 adalah 7", math("Apakah hasil 10 - 4 adalah 7?"), "Tidak");
check("apakah 5 = 5", math("Apakah 5 = 5?"), "Ya");
check("terbuka tetap angka", math("2 + 2 sama dengan berapa?"), "4");
check("bukan persamaan aritmetika", solveBooleanEquality("Apakah paus adalah mamalia?"), null);
// Semantic verifier Step 10b consistency: correct Tidak must not conflict
const v = verifyAnswer({ question: "Apakah 2 + 2 sama dengan 5?", answer: "Tidak" });
check("verifier Tidak setara", v.equivalent, true);
const v2 = verifyAnswer({ question: "Apakah 2 + 2 sama dengan 5?", answer: "Ya" });
check("verifier Ya konflik", v2.equivalent, false);

// --- 5. Number identity ---
check("prima genap satu-satunya NUMBER", detectAnswerType("Apakah bilangan prima genap satu-satunya?"), "NUMBER");
check("bilangan ganjil terkecil NUMBER", detectAnswerType("Apakah bilangan ganjil terkecil?"), "NUMBER");
check("angka apa NUMBER", detectAnswerType("Angka apakah yang merupakan bilangan prima genap?"), "NUMBER");
check("boolean sejati tetap BOOLEAN", detectAnswerType("Apakah paus adalah mamalia?"), "BOOLEAN");
check("prompt Groq anti Ya/Tidak identitas", buildGroqSystemInstruction("AUTO").includes("BUKAN \"Ya\"/\"Tidak\""), true);
check("prompt DeepSeek optimized anti Ya/Tidak", buildOptimizedDeepSeekSystemPrompt("AUTO").includes("BUKAN \"Ya\"/\"Tidak\""), true);
check("prompt DeepSeek full anti Ya/Tidak", buildDeepSeekSystemPrompt("AUTO").includes("BUKAN \"Ya\"/\"Tidak\""), true);

console.log(`\nRound12: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
