/**
 * Tests for the v1.2.6 round-7 fixes (v1.2.5 cycle root causes).
 * Pure local unit tests: no paid AI API calls. Cases are varied so the
 * fixes generalise instead of memorising benchmark items.
 * Run: npm run test:round7-fix
 */
import { processDeepReasoningGraph } from "../server/deepReasoningGraph";
import { parseUniversalQuestionIR } from "../server/universalQuestionParser";
import { validateAndTransformAnswer } from "../server/entityValidator";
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
const live = (q: string) => processDeepReasoningGraph(q, parseUniversalQuestionIR(q))?.answer ?? null;
const valid = (q: string, a: string) => validateAndTransformAnswer(q, a, "KOMPARASI").isValid;

// --- 1. Island scope beats country scope in peak validator ---
check("Kinabalu valid untuk Pulau Kalimantan", valid("Gunung apa yang tertinggi di Pulau Kalimantan?", "Gunung Kinabalu"), true);
check("Kinabalu valid untuk Borneo", valid("Apa gunung tertinggi di Borneo?", "Gunung Kinabalu"), true);
check("Puncak Jaya valid untuk Papua", valid("Gunung apa yang tertinggi di Pulau Papua?", "Puncak Jaya"), true);
check("Everest tetap invalid untuk Australia", valid("Gunung apa yang tertinggi di Australia?", "Gunung Everest"), false);
check("Kinabalu tetap invalid untuk Indonesia", valid("Gunung apa yang tertinggi di Indonesia?", "Gunung Kinabalu"), false);
check("solver Kalimantan -> Kinabalu", live("Gunung apa yang tertinggi di Pulau Kalimantan?"), "Gunung Kinabalu");
check("solver Seram -> Binaiya", live("Gunung apa yang tertinggi di Pulau Seram?"), "Gunung Binaiya");

// --- 2. Follow-up country anchor: capital chain beats comparison mentions ---
clearSessionContext("round7-test");
seedSessionContextFromClientTurns("round7-test", [
  { question: "Negara mana yang lebih besar, Brasil atau Australia?", answer: "Brasil" },
  { question: "Apa ibu kota Chili?", answer: "Santiago" },
  { question: "Kota itu terletak di wilayah apa?", answer: "Chile" },
]);
check("negara itu -> Chili (bukan Australia/Brasil)",
  resolveFollowUpQuery("Gunung tertinggi di negara itu disebut apa?", "round7-test").resolvedQuestion,
  "Gunung tertinggi di Chile disebut apa?");
seedSessionContextFromClientTurns("round7-test2", [
  { question: "Negara mana yang lebih luas, Kanada atau Rusia?", answer: "Rusia" },
  { question: "Apa ibu kota Peru?", answer: "Lima" },
]);
check("negara itu -> Peru (bukan Rusia/Kanada)",
  resolveFollowUpQuery("Gunung tertinggi di negara itu disebut apa?", "round7-test2").resolvedQuestion,
  "Gunung tertinggi di Peru disebut apa?");
check("solver Chili (ejaan Indonesia) -> Ojos del Salado", live("Gunung tertinggi di Chile disebut apa?"), "Ojos del Salado");
check("solver Chile -> Ojos del Salado", live("Gunung tertinggi di Chile disebut apa?"), "Ojos del Salado");

// --- 3. Known peak heights answered locally, never invented by AI ---
check("tinggi Logan", live("Gunung Logan tingginya berapa meter?"), "5959 m");
check("tinggi Kosciuszko", live("Berapa meter tinggi Gunung Kosciuszko?"), "2228 m");
check("tinggi Aconcagua", live("Gunung Aconcagua tingginya berapa meter?"), "6961 m");
check("tinggi Kinabalu", live("Berapa meter tinggi Gunung Kinabalu?"), "4095 m");
check("tinggi Fuji", live("Gunung Fuji tingginya berapa meter?"), "3776 m");
check("tinggi puncak tak dikenal -> null", live("Gunung XYZabc tingginya berapa meter?"), null);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
