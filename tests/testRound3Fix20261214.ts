/**
 * Tests for the v1.2.2 round-3 fixes (hard-benchmark rerun 43/50 root causes).
 * Pure local unit tests: no paid AI API calls.
 * Run: npm run test:round3-fix
 */
import { solveInstantKnowledgeBank } from "../src/utils/instantKnowledgeBank";
import { solveSmartLocalSolvers } from "../src/utils/smartLocalSolvers";
import { detectTrapQuestion } from "../server/trapDetector";
import { processDeepReasoningGraph } from "../server/deepReasoningGraph";
import { validateAndTransformAnswer, detectRequestedEntityType } from "../server/entityValidator";
import {
  resolveFollowUpQuery,
  updateSessionContext,
  clearSessionContext,
  seedSessionContextFromClientTurns,
} from "../server/conversationContext";
import { validateQueryInput } from "../server/requestGuards";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const bank = (q: string) => solveInstantKnowledgeBank(q)?.answer ?? null;
const smart = (q: string) => solveSmartLocalSolvers(q)?.answer ?? null;
const graph = (q: string) => processDeepReasoningGraph(q)?.answer ?? null;

// --- 1. Client culture bank is target-aware (suku vs provinsi) ---
check("bank tari ditanya suku", bank("Tari Jaipong berasal dari suku apa?"), "Suku Sunda");
check("bank tari ditanya suku + daerah pengenal", bank("Tari Kecak berasal dari suku apa di Bali?"), "Suku Bali");
check("bank rumah adat ditanya suku", bank("Rumah adat Tongkonan berasal dari suku apa?"), "Suku Toraja");
check("bank tari daerah regresi", bank("Tari Saman berasal dari mana?"), "Aceh");
check("bank tari provinsi regresi", bank("Tari Piring berasal dari provinsi mana?"), "Sumatera Barat");
check("bank suku tak dikenal -> null (serahkan server)", bank("Tari Zapin berasal dari suku apa?") !== "Riau", true);

// --- 2. Misconception banner / trap only when capital is the target ---
check("trap bahasa negara beribu kota bukan jebakan ibu kota", detectTrapQuestion("Bahasa resmi apa yang digunakan di negara beribu kota Brasilia?").isTrap, false);
check("trap mata uang negara beribu kota bukan jebakan", detectTrapQuestion("Apa mata uang negara yang beribu kota Ankara?").isTrap, false);
check("trap benua negara beribu kota bukan jebakan", detectTrapQuestion("Di benua apa negara yang beribu kota Ottawa berada?").isTrap, false);
check("trap regresi ibu kota Brasil tetap jebakan", detectTrapQuestion("Apa ibu kota Brasil?").isTrap, true);
check("trap regresi ibu kota Australia tetap jebakan", detectTrapQuestion("Apa ibu kota Australia?").isTrap, true);
check("trap soal NTT polos bukan jebakan", detectTrapQuestion("Apa ibu kota Provinsi Nusa Tenggara Timur?").isTrap, false);

// --- 3. Transitive comparison solver (varied names/attributes) ---
check("transitif paling pendek", smart("Dalam sebuah kelas, Ani lebih tinggi dari Budi, dan Budi lebih tinggi dari Cici. Siapa yang paling pendek di antara ketiganya?"), "Cici");
check("transitif paling tinggi", smart("Dedi lebih tinggi dari Eka, dan Eka lebih tinggi dari Fajar. Siapa yang paling tinggi?"), "Dedi");
check("transitif paling lambat", smart("Gita lebih cepat dari Hadi, dan Hadi lebih cepat dari Intan. Siapa yang paling lambat?"), "Intan");
check("transitif paling tidak tua", smart("Joko lebih tua dari Kiki, dan Kiki lebih tua dari Lala. Siapa yang paling tidak tua?"), "Lala");
check("transitif antonim campuran", smart("Mira lebih muda dari Nia, dan Nia lebih muda dari Oki. Siapa yang paling tua?"), "Oki");
check("transitif rantai 4", smart("Putri lebih berat dari Qori, Qori lebih berat dari Rina, dan Rina lebih berat dari Sari. Siapa yang paling ringan?"), "Sari");
check("transitif tak lengkap -> null", smart("Tono lebih tinggi dari Umar. Siapa yang paling pendek di antara Tono, Umar, dan Vina?"), null);
check("transitif kontradiksi -> null", smart("Wati lebih tinggi dari Xena, dan Xena lebih tinggi dari Wati. Siapa yang paling tinggi?"), null);

// --- 4. Multi-hop target validation (president / language via capital) ---
check("trap presiden negara beribu kota Tokyo", detectTrapQuestion("Siapa presiden negara yang beribu kota Tokyo saat ini?").suggestedAnswer?.startsWith("Tidak ada"), true);
check("trap presiden negara beribu kota London", detectTrapQuestion("Siapa presiden negara yang beribu kota London?").suggestedAnswer?.startsWith("Tidak ada"), true);
check("trap presiden negara beribu kota Kuala Lumpur", detectTrapQuestion("Siapa presiden negara yang beribu kota Kuala Lumpur?").suggestedAnswer?.startsWith("Tidak ada"), true);
check("graph presiden Tokyo bukan nama kota", graph("Siapa presiden negara yang beribu kota Tokyo saat ini?"), null);
check("graph bahasa negara beribu kota Brasilia", graph("Bahasa resmi apa yang digunakan di negara beribu kota Brasilia?"), "Bahasa Portugis");
check("graph bahasa negara Menara Eiffel regresi", graph("Bahasa resmi apa yang digunakan di negara tempat Menara Eiffel berada?"), "Bahasa Prancis");
check("graph mata uang Taj Mahal regresi", graph("Apa mata uang resmi negara tempat Taj Mahal berada?"), "Rupee");
check("validator target presiden = PERSON", detectRequestedEntityType("Siapa presiden negara yang beribu kota Tokyo saat ini?"), "PERSON");
check("validator tolak kota untuk target presiden", validateAndTransformAnswer("Siapa presiden negara yang beribu kota Tokyo saat ini?", "Tokyo").isValid, false);
check("validator terima tidak-ada untuk target presiden", validateAndTransformAnswer("Siapa presiden negara yang beribu kota Tokyo saat ini?", "Tidak ada (Jepang adalah monarki)").isValid, true);
check("validator ibu kota regresi", detectRequestedEntityType("Apa ibu kota Jepang?"), "CAPITAL");

// --- 5. Client turn sync: instant answers seed server context ---
// Simulate the live failure: stale server context (Brasilia / Amerika
// Serikat), then the client reports its instant Tokyo turn.
clearSessionContext("sync-test");
updateSessionContext("sync-test", {
  previousAnswer: "Amerika Serikat",
  previousQuestion: "Negara mana yang lebih besar, Kanada atau Amerika Serikat?",
});
seedSessionContextFromClientTurns("sync-test", [
  { question: "Apa ibu kota Jepang?", answer: "Tokyo" },
]);
check("sync kota itu -> Tokyo (bukan basi)", resolveFollowUpQuery("Di pulau apa kota itu berada?", "sync-test").resolvedQuestion, "Di pulau apa Tokyo berada?");
seedSessionContextFromClientTurns("sync-test", [
  { question: "Apa ibu kota Jepang?", answer: "Tokyo" },
  { question: "Di pulau apa kota itu berada?", answer: "Pulau Honshu" },
]);
check("sync negara tersebut -> Jepang", resolveFollowUpQuery("Apa nama gunung tertinggi di negara tersebut?", "sync-test").resolvedQuestion, "Apa nama gunung tertinggi di Jepang?");
seedSessionContextFromClientTurns("sync-test", [
  { question: "Di pulau apa kota itu berada?", answer: "Pulau Honshu" },
  { question: "Apa nama gunung tertinggi di negara tersebut?", answer: "Gunung Fuji" },
]);
check("sync gunung itu -> Gunung Fuji", resolveFollowUpQuery("Berapa ketinggian gunung itu?", "sync-test").resolvedQuestion, "Berapa ketinggian Gunung Fuji? (Objek: Gunung Fuji)");
// Varied chain: Paris instant, then follow-ups.
clearSessionContext("sync-test-2");
seedSessionContextFromClientTurns("sync-test-2", [
  { question: "Apa ibu kota Prancis?", answer: "Paris" },
]);
check("sync kota itu -> Paris", resolveFollowUpQuery("Di negara apa kota itu berada?", "sync-test-2").resolvedQuestion, "Di negara apa Paris berada?");
clearSessionContext("sync-test");
clearSessionContext("sync-test-2");

// --- 6. Request guard bounds clientTurns ---
const guarded = validateQueryInput(
  {
    question: "Di pulau apa kota itu berada?",
    mode: "AUTO",
    sessionId: "tab-12345678",
    clientTurns: [
      { question: "a".repeat(900), answer: "b".repeat(900) },
      { question: "Apa ibu kota Jepang?", answer: "Tokyo" },
      { question: 42, answer: "rusak" },
      null,
      { question: "q3", answer: "a3" },
      { question: "q4", answer: "a4" },
      { question: "q5", answer: "a5" },
    ],
  },
  null
);
check("guard clientTurns ok", guarded.ok, true);
if (guarded.ok) {
  check("guard clientTurns maks 4", guarded.value.clientTurns.length, 4);
  check("guard clientTurns terakhir utuh", guarded.value.clientTurns[3].answer, "a5");
}
const guardedEmpty = validateQueryInput({ question: "Halo?", mode: "AUTO" }, null);
check("guard tanpa clientTurns", guardedEmpty.ok && guardedEmpty.value.clientTurns.length === 0, true);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
