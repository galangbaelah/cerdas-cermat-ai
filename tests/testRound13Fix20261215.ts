/**
 * Tests for v1.3.2 round-13 fixes (v1.3.1 cycle root causes):
 * 1. Follow-up capital chain: answer type inferred from the question's
 *    target class, so "kota tersebut" anchors to any capital (not only
 *    banked city names), department/region solver, and the newest
 *    country-establishing turn wins over older country mentions.
 * 2. Highest peak per province: scope guards no longer let the world /
 *    island peak hijack province scopes (NTT, Kalimantan Barat, ...).
 * 3. Largest lake per continent: comparison candidates are filtered by
 *    target class and the validator rejects continent/scope answers.
 * Pure local tests, no paid API calls. Variations, held-out phrasing,
 * trap lookalikes, and out-of-pattern negatives that must escalate.
 * Run: npm run test:round13-fix
 */
import {
  resolveFollowUpQuery,
  seedSessionContextFromClientTurns,
  clearSessionContext,
  inferAnswerTypeFromQuestion,
  detectUnanchoredAnaphor,
} from "../server/conversationContext";
import { solveLocalGeneralKnowledge, solveCityRegion } from "../server/localGeneralKnowledge";
import { validateAndTransformAnswer } from "../server/entityValidator";
import { tryLocalCerdasCermatFast } from "../server/aiEngine";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const local = (q: string) => solveLocalGeneralKnowledge(q)?.answer ?? null;

async function main() {
  // --- 1a. Answer type from question target class (general mechanism) ---
  check("tipe ibu kota -> CITY (kota tak dikenal bank)",
    inferAnswerTypeFromQuestion("Apa ibu kota Burkina Faso?", "Ouagadougou"), "CITY");
  check("tipe ibu kota -> CITY (held-out)",
    inferAnswerTypeFromQuestion("Sebutkan ibu kota Madagaskar!", "Antananarivo"), "CITY");
  check("tipe gunung tertinggi -> MOUNTAIN",
    inferAnswerTypeFromQuestion("Gunung apa yang paling tinggi di Bolivia?", "Gunung Sajama"), "MOUNTAIN");
  check("tipe departemen -> REGION",
    inferAnswerTypeFromQuestion("Departemen apa yang menaungi Sucre?", "Chuquisaca"), "REGION");
  check("tipe danau terbesar -> LAKE",
    inferAnswerTypeFromQuestion("Danau apa yang terbesar di Afrika?", "Danau Victoria"), "LAKE");
  check("negatif TIDAK PASTI bukan entitas",
    inferAnswerTypeFromQuestion("Apa ibu kota Bolivia?", "TIDAK PASTI"), "UNKNOWN");
  check("negatif jawaban angka bukan entitas",
    inferAnswerTypeFromQuestion("Apa ibu kota Bolivia?", "400 kg"), "UNKNOWN");
  check("negatif kata umum huruf kecil bukan entitas",
    inferAnswerTypeFromQuestion("Apa ibu kota Bolivia?", "sucre"), "UNKNOWN");

  // --- 1b. Full capital chain, varied countries (not only Bolivia) ---
  const chain = (id: string, turns: Array<{ question: string; answer: string }>, q: string) => {
    clearSessionContext(id);
    seedSessionContextFromClientTurns(id, turns);
    return resolveFollowUpQuery(q, id).resolvedQuestion;
  };
  check("rantai Bolivia: kota tersebut -> Sucre",
    chain("r13a", [
      { question: "Ibu kota negara mana yang namanya sama dengan nama negaranya, yaitu Guatemala City?", answer: "Guatemala" },
      { question: "Negara mana yang lebih besar, Kanada atau Australia?", answer: "Kanada" },
      { question: "Apa ibu kota Bolivia?", answer: "Sucre" },
    ], "Departemen apa yang menaungi kota tersebut?"),
    "Departemen apa yang menaungi Sucre?");
  check("rantai Bolivia: negara tersebut -> Bolivia (bukan Guatemala/Kanada lama)",
    chain("r13b", [
      { question: "Ibu kota negara mana yang namanya sama dengan nama negaranya, yaitu Guatemala City?", answer: "Guatemala" },
      { question: "Negara mana yang lebih besar, Kanada atau Australia?", answer: "Kanada" },
      { question: "Apa ibu kota Bolivia?", answer: "Sucre" },
      { question: "Departemen apa yang menaungi kota tersebut?", answer: "Chuquisaca" },
    ], "Gunung apa yang paling tinggi di negara tersebut?"),
    "Gunung apa yang paling tinggi di Bolivia?");
  check("rantai Uruguay (held-out): kota itu -> Montevideo",
    chain("r13c", [
      { question: "Apa ibu kota Uruguay?", answer: "Montevideo" },
    ], "Kota itu berada di departemen apa?"),
    "Montevideo berada di departemen apa?");
  check("rantai Honduras (held-out): negara itu -> Honduras",
    chain("r13d", [
      { question: "Negara mana yang lebih luas, Brasil atau Argentina?", answer: "Brasil" },
      { question: "Apa ibu kota Honduras?", answer: "Tegucigalpa" },
      { question: "Departemen apa yang menaungi kota tersebut?", answer: "Francisco Morazan" },
    ], "Sebutkan gunung tertinggi negara itu!"),
    "Sebutkan gunung tertinggi Honduras!");
  check("rantai Tanzania: wilayah tersebut -> Dodoma",
    chain("r13e", [
      { question: "Apa ibu kota Tanzania?", answer: "Dodoma" },
      { question: "Kota tersebut terletak di wilayah apa?", answer: "Wilayah Dodoma" },
    ], "Wilayah tersebut ibu kotanya kota apa?"),
    "Wilayah Dodoma ibu kotanya kota apa?");
  check("rantai puncak bare name: puncak tersebut -> Gunung Sajama",
    chain("r13f", [
      { question: "Gunung apa yang paling tinggi di Bolivia?", answer: "Sajama" },
    ], "Puncak tersebut tingginya berapa meter?"),
    "Gunung Sajama tingginya berapa meter? (Objek: Gunung Sajama)");
  check("anaphor departemen tersebut terdeteksi",
    detectUnanchoredAnaphor("Departemen tersebut ibu kotanya apa?"), true);
  check("negatif tanpa konteks: kota tersebut unresolved",
    (() => { clearSessionContext("r13-none"); return resolveFollowUpQuery("Departemen apa yang menaungi kota tersebut?", "r13-none").hasUnresolvedAnaphor ?? false; })(),
    true);

  // --- 1c. City -> department/region solver (general bank) ---
  check("departemen Sucre", local("Departemen apa yang menaungi Sucre?"), "Chuquisaca");
  check("departemen Sucre bentuk berada", local("Sucre berada di departemen apa?"), "Chuquisaca");
  check("departemen Montevideo (held-out)", local("Montevideo terletak di departemen mana?"), "Montevideo");
  check("departemen Tegucigalpa (held-out)", local("Departemen apa yang menaungi Tegucigalpa?"), "Francisco Morazan");
  check("provinsi Quito tetap", local("Quito berada di provinsi apa?"), "Provinsi Pichincha");
  check("negatif kota tak dikenal departemen",
    solveCityRegion("Departemen apa yang menaungi Xyzabc?"), null);
  check("negatif target negara bukan departemen",
    solveCityRegion("Sucre adalah ibu kota negara apa?"), null);
  check("negatif kota tersebut belum teresolusi",
    solveCityRegion("Departemen apa yang menaungi kota tersebut?"), null);

  // --- 2. Highest peak per province (scope guards) ---
  check("gunung NTT bentuk sebutkan", local("Sebutkan gunung tertinggi di Nusa Tenggara Timur!"), "Gunung Mutis");
  check("gunung NTT bentuk puncak", local("Puncak tertinggi di Nusa Tenggara Timur namanya apa?"), "Gunung Mutis");
  check("gunung Aceh (held-out)", local("Sebutkan gunung tertinggi di Aceh!"), "Gunung Leuser");
  check("gunung Lampung (held-out)", local("Gunung tertinggi di Lampung apa?"), "Gunung Pesagi");
  check("gunung Kalimantan Barat bukan Kinabalu", local("Sebutkan gunung tertinggi di Kalimantan Barat!"), "Gunung Niut");
  check("gunung Sulawesi Utara bukan Latimojong", local("Gunung apa yang tertinggi di Sulawesi Utara?"), "Gunung Klabat");
  check("gunung Papua Barat bukan Puncak Jaya", local("Sebutkan gunung tertinggi di Papua Barat!"), "Gunung Arfak");
  check("gunung Sumatera Utara bukan Kerinci", local("Gunung tertinggi di Sumatera Utara apa?"), "Gunung Sinabung");
  check("gunung Sulawesi Tengah (held-out)", local("Gunung tertinggi di Sulawesi Tengah apa?"), "Gunung Sojol");
  check("jebakan pulau Kalimantan tetap Kinabalu (routing)",
    (await tryLocalCerdasCermatFast("Gunung tertinggi di Pulau Kalimantan apa?"))?.answer ?? null,
    "Gunung Kinabalu");
  check("jebakan pulau Sulawesi tetap Latimojong",
    (local("Gunung tertinggi di Pulau Sulawesi apa?") || "").includes("Latimojong"), true);
  check("gunung dunia tetap Everest",
    (local("Gunung tertinggi di dunia apa?") || "").includes("Everest"), true);
  check("jebakan gunung berapi NTT bukan Mutis",
    local("Gunung berapi apa yang tertinggi di Nusa Tenggara Timur?") === "Gunung Mutis", false);
  check("negatif gunung tertinggi kedua NTT bukan Mutis",
    local("Gunung apa yang tertinggi kedua di Nusa Tenggara Timur?") === "Gunung Mutis", false);

  // --- 3. Largest lake per continent (target class) ---
  check("danau Amerika Utara bentuk perairan (routing)",
    (await tryLocalCerdasCermatFast("Perairan danau terbesar di Amerika Utara namanya apa?"))?.answer ?? null,
    "Danau Superior");
  check("danau Amerika Utara bentuk adalah (routing)",
    (await tryLocalCerdasCermatFast("Danau terbesar di Amerika Utara adalah apa?"))?.answer ?? null,
    "Danau Superior");
  check("danau Afrika (routing)",
    (await tryLocalCerdasCermatFast("Danau apa yang terbesar di benua Afrika?"))?.answer ?? null,
    "Danau Victoria");
  check("danau Eropa (held-out routing)",
    (await tryLocalCerdasCermatFast("Sebutkan danau terluas di Benua Eropa!"))?.answer ?? null,
    "Danau Ladoga");
  check("validator tolak benua untuk danau",
    validateAndTransformAnswer("Perairan danau terbesar di Amerika Utara namanya apa?", "Amerika Utara").isValid, false);
  check("validator tolak lingkup untuk gunung",
    validateAndTransformAnswer("Gunung tertinggi di Nusa Tenggara Timur apa?", "Nusa Tenggara Timur").isValid, false);
  check("validator terima danau untuk danau",
    validateAndTransformAnswer("Danau terbesar di Amerika Utara apa?", "Danau Superior").isValid, true);
  check("validator terima benua untuk benua",
    validateAndTransformAnswer("Benua terbesar di dunia apa?", "Benua Asia").isValid, true);
  check("benua terbesar tetap Asia (routing)",
    ((await tryLocalCerdasCermatFast("Benua terbesar di dunia apa?"))?.answer || "").includes("Asia"), true);
  check("perbandingan negara tetap Kanada (routing)",
    (await tryLocalCerdasCermatFast("Negara mana yang lebih besar, Kanada atau Australia?"))?.answer ?? null,
    "Kanada");
  check("jebakan danau terdalam Afrika bukan Victoria",
    local("Danau apa yang terdalam di benua Afrika?") === "Danau Victoria", false);

  // --- Full Bolivia chain through routing (regression shape, varied order) ---
  const id = "r13-chain-live";
  clearSessionContext(id);
  let turns: Array<{ question: string; answer: string }> = [
    { question: "Ibu kota negara mana yang namanya sama dengan nama negaranya, yaitu Guatemala City?", answer: "Guatemala" },
    { question: "Negara mana yang lebih besar, Kanada atau Australia?", answer: "Kanada" },
    { question: "Apa ibu kota Bolivia?", answer: "Sucre" },
  ];
  const expectedChain = ["Chuquisaca", "Gunung Sajama", "6542 m"];
  const chainQs = [
    "Departemen apa yang menaungi kota tersebut?",
    "Gunung apa yang paling tinggi di negara tersebut?",
    "Puncak tersebut tingginya berapa meter?",
  ];
  for (let i = 0; i < chainQs.length; i++) {
    seedSessionContextFromClientTurns(id, turns.slice(-4));
    const resolved = resolveFollowUpQuery(chainQs[i], id).resolvedQuestion;
    const r = await tryLocalCerdasCermatFast(resolved);
    check(`rantai penuh langkah ${i + 1}`, r?.answer ?? null, expectedChain[i]);
    check(`rantai penuh langkah ${i + 1} engine LOCAL`, r?.engine ?? null, "LOCAL");
    turns.push({ question: chainQs[i], answer: r?.answer ?? "TIDAK PASTI" });
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}
await main();
