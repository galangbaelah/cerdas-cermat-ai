/**
 * Tests for the v1.2.4 round-5 fixes (fresh benchmark v1.2.3: 47/50).
 * Pure local unit tests: no paid AI API calls. Cases are varied
 * (different countries/entities) so the fixes generalise.
 * Run: npm run test:round5-fix
 */
import { parseUniversalQuestionIR } from "../server/universalQuestionParser";
import { processDeepReasoningGraph } from "../server/deepReasoningGraph";
import { validateAndTransformAnswer } from "../server/entityValidator";
import { solveLocalGeneralKnowledge } from "../server/localGeneralKnowledge";
import { getSemanticCache, setSemanticCache, buildSemanticCacheKey } from "../server/semanticCache";
import { isContextDependentQuestion, saveToInstantCache, tryInstantClientSolve } from "../src/utils/instantClientSolver";
import { detectTrapQuestion as detectClientTrap } from "../src/utils/trapDetector";
import { isTrapWarningRelevant } from "../src/utils/trapWarningGuard";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const live = (q: string) => processDeepReasoningGraph(q, parseUniversalQuestionIR(q))?.answer ?? null;

// --- 1. Context-dependent cache safety ---
check("ctx gunung itu", isContextDependentQuestion("Berapa ketinggian gunung itu?"), true);
check("ctx kota tersebut", isContextDependentQuestion("Di pulau apa kota tersebut berada?"), true);
check("ctx standalone gunung", isContextDependentQuestion("Berapa ketinggian Gunung Fuji?"), false);
check("ctx standalone ibu kota", isContextDependentQuestion("Apa ibu kota Jepang?"), false);
// Client instant cache: saving a follow-up answer must not serve it later.
saveToInstantCache("Berapa ketinggian gunung itu?", "AUTO" as any, {
  answer: "3776 m", explanation: "", category: "FAKTUAL", detectedType: "FAKTUAL",
  confidence: 95, engine: "GROQ", modelUsed: "test",
} as any);
const clientHit = tryInstantClientSolve("Berapa ketinggian gunung itu?", "AUTO" as any);
check("client cache tidak melayani follow-up", clientHit?.answer === "3776 m", false);
// Server semantic cache: anaphor question without CTX key is never served/written.
const anaphorKey = buildSemanticCacheKey({ mode: "AUTO", question: "Berapa ketinggian gunung itu?" });
setSemanticCache(anaphorKey, { answer: "3776 m", engine: "GROQ", confidence: 95 } as any, 60000, "Berapa ketinggian gunung itu?");
check("server cache tidak menulis anaphora", getSemanticCache(anaphorKey, "Berapa ketinggian gunung itu?"), null);
const ctxKey = buildSemanticCacheKey({ mode: "AUTO", question: "Berapa ketinggian Gunung Fuji?", contextSignature: "fuji" });
setSemanticCache(ctxKey, { answer: "3776 m", engine: "LOCAL", confidence: 100 } as any, 60000, "Berapa ketinggian Gunung Fuji?");
check("server cache entitas eksplisit tetap jalan", getSemanticCache(ctxKey, "Berapa ketinggian Gunung Fuji?")?.answer, "3776 m");

// --- 2. Highest peak per country + validator ---
check("live gunung tertinggi Australia", live("Gunung apa yang paling tinggi di Australia?"), "Gunung Kosciuszko");
check("live gunung tertinggi Kanada", live("Apa nama gunung tertinggi di Kanada?"), "Gunung Logan");
check("live gunung tertinggi Brasil", live("Gunung apa yang tertinggi di Brasil?"), "Pico da Neblina");
check("live gunung tertinggi Malaysia", live("Apa gunung tertinggi di Malaysia?"), "Gunung Kinabalu");
check("live gunung tertinggi Nepal", live("Apa gunung tertinggi di Nepal?"), "Gunung Everest");
check("validator Everest untuk Australia ditolak",
  validateAndTransformAnswer("Gunung apa yang paling tinggi di Australia?", "Gunung Everest (8.848 mdpl)").isValid, false);
check("validator Kilimanjaro untuk Kenya ditolak",
  validateAndTransformAnswer("Apa gunung tertinggi di Kenya?", "Gunung Kilimanjaro").isValid, false);
check("validator Everest untuk Nepal diterima",
  validateAndTransformAnswer("Apa gunung tertinggi di Nepal?", "Gunung Everest").isValid, true);
check("validator Everest dunia diterima",
  validateAndTransformAnswer("Apa gunung tertinggi di dunia?", "Gunung Everest").isValid, true);

// --- 3. Headline follows question word ---
check("headline jalan proklamasi",
  solveLocalGeneralKnowledge("Di jalan apa teks Proklamasi Kemerdekaan Indonesia dibacakan pada 17 Agustus 1945?")?.answer,
  "Jalan Pegangsaan Timur No. 56, Jakarta");
check("headline pukul proklamasi",
  solveLocalGeneralKnowledge("Pukul berapa teks Proklamasi dibacakan?")?.answer, "Pukul 10.00 WIB");
check("headline tanggal proklamasi tetap",
  solveLocalGeneralKnowledge("Kapan Proklamasi Kemerdekaan Indonesia dibacakan?")?.answer, "17 Agustus 1945");
check("headline siapa pembaca proklamasi",
  solveLocalGeneralKnowledge("Siapa yang membacakan teks Proklamasi Kemerdekaan Indonesia?")?.answer, "Ir. Soekarno");

// --- 4. Misconception banner relevance (client detector + render guard) ---
check("client trap NTT bukan USA", detectClientTrap("Apa ibu kota Provinsi Nusa Tenggara Timur?").isTrap, false);
check("client trap bahasa Brasilia identifier", detectClientTrap("Bahasa resmi apa yang digunakan di negara beribu kota Brasilia?").isTrap, false);
check("client trap ibu kota AS tetap", detectClientTrap("Apa ibu kota Amerika Serikat?").isTrap, true);
check("client trap ibu kota Australia tetap", detectClientTrap("Apa ibu kota Australia?").isTrap, true);
check("guard banner AS di soal NTT",
  isTrapWarningRelevant("Apa ibu kota Provinsi Nusa Tenggara Timur?",
    "Miskonsepsi Geografi: Bukan New York City. Ibu kota Amerika Serikat adalah Washington D.C."), false);
check("guard banner Brasil di soal bahasa",
  isTrapWarningRelevant("Bahasa resmi apa yang digunakan di negara beribu kota Brasilia?",
    "Miskonsepsi Geografi: Bukan Rio de Janeiro atau Sao Paulo. Ibu kota Brasil adalah Brasilia."), false);
check("guard banner Australia di soal ibu kota Australia",
  isTrapWarningRelevant("Apa ibu kota Australia?",
    "Miskonsepsi Geografi: Banyak peserta salah menebak Sydney atau Melbourne. Ibu kota resmi Australia adalah Canberra."), true);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
