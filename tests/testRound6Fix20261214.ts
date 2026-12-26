/**
 * Tests for the v1.2.5 round-6 fixes (fresh2 benchmark 44/50 root causes).
 * Pure local unit tests: no paid AI API calls. Cases are varied
 * (different numbers/entities) so the fixes generalise.
 * Run: npm run test:round6-fix
 */
import { solveSmartLocalSolvers } from "../src/utils/smartLocalSolvers";
import { solveMath } from "../src/utils/mathSolver";
import { solveLocalMath } from "../server/localMath";
import { processDeepReasoningGraph } from "../server/deepReasoningGraph";
import { parseUniversalQuestionIR } from "../server/universalQuestionParser";
import { solveInstantKnowledgeBank } from "../src/utils/instantKnowledgeBank";
import {
  resolveFollowUpQuery,
  clearSessionContext,
  seedSessionContextFromClientTurns,
} from "../server/conversationContext";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const smart = (q: string) => solveSmartLocalSolvers(q)?.answer ?? null;
const live = (q: string) => processDeepReasoningGraph(q, parseUniversalQuestionIR(q))?.answer ?? null;
const bank = (q: string) => solveInstantKnowledgeBank(q)?.answer ?? null;

// --- 1. Circle geometry + numeric options + expression guard ---
check("keliling lingkaran r=7 pi 22/7", smart("Lingkaran berjari-jari 7 cm. Berapa sentimeter kelilingnya? (π=22/7)"), "44 cm");
check("luas lingkaran r=10 pi 3,14", smart("Lingkaran berjari-jari 10 cm. Berapa luasnya? (π=3,14)"), "314 cm²");
check("keliling lingkaran diameter 14", smart("Sebuah lingkaran berdiameter 14 cm. Berapa kelilingnya? (π=22/7)"), "44 cm");
check("luas lingkaran diameter 20", smart("Lingkaran berdiameter 20 m, berapa luasnya? (π=3,14)"), "314 m²");
check("bukan kelipatan 3", smart("Manakah yang bukan kelipatan 3: 12, 18, 25, atau 30?"), "25");
check("bukan kelipatan 5 variasi", smart("Manakah yang bukan kelipatan 5: 10, 15, 22, atau 35?"), "22");
check("bukan prima variasi", smart("Manakah yang bukan bilangan prima: 7, 11, 15, atau 19?"), "15");
check("yang genap", smart("Manakah yang merupakan bilangan genap: 3, 7, 12, atau 15?"), "12");
check("bukan ganjil", smart("Manakah yang bukan bilangan ganjil: 5, 9, 14, atau 21?"), "14");
check("opsi ambigu -> null", smart("Manakah yang bukan kelipatan 3: 10, 14, 25, atau 30?"), null);
check("guard solveMath tidak jawab 22/7", solveMath("Lingkaran berjari-jari 7 cm. Berapa sentimeter kelilingnya? (π=22/7)")?.answer, undefined);
check("guard solveLocalMath tidak jawab 1/4", solveLocalMath("Manakah yang bukan kelipatan 3: 12, 18, 25, atau 30?")?.answer === "1/4", false);
check("ekspresi polos regresi", solveMath("22/7 + 1")?.answer !== undefined, true);

// --- 2. Island peaks + regional kingdoms ---
check("gunung tertinggi Kalimantan", live("Gunung apa yang tertinggi di Pulau Kalimantan?"), "Gunung Kinabalu");
check("gunung tertinggi Sulawesi", live("Apa gunung tertinggi di Pulau Sulawesi?"), "Gunung Latimojong (Puncak Rantemario)");
check("gunung tertinggi Bali", live("Gunung apa yang paling tinggi di Bali?"), "Gunung Agung");
check("gunung tertinggi Lombok", live("Apa nama gunung tertinggi di Lombok?"), "Gunung Rinjani");
check("gunung tertinggi Papua", live("Gunung apa yang tertinggi di Papua?"), "Puncak Jaya (Carstensz Pyramid)");
check("gunung tertinggi Jawa regresi", live("Gunung apa yang merupakan gunung tertinggi di Pulau Jawa?"), "Gunung Semeru");
check("kerajaan Islam pertama Jawa", bank("Kerajaan Islam pertama di Pulau Jawa adalah Kerajaan apa?"), "Kerajaan Demak");
check("kerajaan Islam pertama Sumatera", bank("Kerajaan Islam pertama di Sumatera adalah Kerajaan apa?"), "Kerajaan Samudera Pasai");
check("kerajaan Islam pertama Indonesia regresi", bank("Kerajaan Islam pertama di Indonesia adalah Kerajaan apa?"), "Kerajaan Samudera Pasai");
check("kerajaan Islam pertama Kalimantan", bank("Apa kerajaan Islam pertama di Kalimantan?"), "Kerajaan Banjar");

// --- 3. Synonym anaphora resolves to last entity of matching type ---
clearSessionContext("round6-test");
seedSessionContextFromClientTurns("round6-test", [
  { question: "Ibu kota negara mana yang namanya sama dengan nama negaranya, yaitu Kuwait City?", answer: "Kuwait" },
  { question: "Apa ibu kota Kanada?", answer: "Ottawa" },
  { question: "Puncak tertinggi di negara tersebut namanya apa?", answer: "Gunung Logan" },
]);
check("puncak itu -> Gunung Logan (bukan Kuwait City)",
  resolveFollowUpQuery("Puncak itu tingginya berapa meter?", "round6-test").resolvedQuestion,
  "Gunung Logan tingginya berapa meter? (Objek: Gunung Logan)");
seedSessionContextFromClientTurns("round6-test", [
  { question: "Sungai apa yang terpanjang di Indonesia?", answer: "Sungai Kapuas" },
]);
check("sungai itu -> Sungai Kapuas",
  resolveFollowUpQuery("Sungai itu mengalir di pulau apa?", "round6-test").resolvedQuestion,
  "Sungai Kapuas mengalir di pulau apa? (Objek: Sungai Kapuas)");
seedSessionContextFromClientTurns("round6-test", [
  { question: "Danau apa yang terbesar di Indonesia?", answer: "Danau Toba" },
]);
check("danau itu -> Danau Toba",
  resolveFollowUpQuery("Danau itu terletak di provinsi apa?", "round6-test").resolvedQuestion,
  "Danau Toba terletak di provinsi apa? (Objek: Danau Toba)");
clearSessionContext("round6-empty");
check("puncak itu tanpa anteseden -> unresolved",
  resolveFollowUpQuery("Puncak itu tingginya berapa meter?", "round6-empty").hasUnresolvedAnaphor, true);

// --- 4. Country target from same-name city via LOCATED_IN ---
check("negara Kuwait City", live("Ibu kota negara mana yang namanya sama dengan nama negaranya, yaitu Kuwait City?"), "Kuwait");
check("negara Panama City", live("Ibu kota negara mana yang namanya mirip dengan nama negaranya, yaitu Panama City?"), "Panama");
check("negara Mexico City", live("Ibu kota negara mana yang namanya mirip dengan nama negaranya, yaitu Mexico City?"), "Meksiko");
check("negara Tunis", live("Tunis adalah ibu kota negara mana?"), "Tunisia");

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
