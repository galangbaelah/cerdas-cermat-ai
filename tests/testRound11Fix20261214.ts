/**
 * Tests for v1.3.0 round-11 fixes (v1.2.9 cycle root causes).
 * Pure local tests, no paid API calls. Variations, held-out phrasing,
 * trap lookalikes, and out-of-pattern negatives that must escalate.
 * Run: npm run test:round11-fix
 */
import { resolveFollowUpQuery, seedSessionContextFromClientTurns, clearSessionContext, detectUnanchoredAnaphor } from "../server/conversationContext";
import { solveLocalGeneralKnowledge } from "../server/localGeneralKnowledge";
import { isContextDependentQuestion } from "../src/utils/instantClientSolver";
import { tryLocalCerdasCermatFast } from "../server/aiEngine";

let passed = 0; let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++; else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const local = (q: string) => solveLocalGeneralKnowledge(q)?.answer ?? null;

async function main() {
  // --- 1. Capital chain beats comparison contamination, multi-level ---
  const chain = (id: string, turns: Array<{ question: string; answer: string }>, q: string) => {
    clearSessionContext(id);
    seedSessionContextFromClientTurns(id, turns);
    return resolveFollowUpQuery(q, id).resolvedQuestion;
  };
  check("rantai Ekuador vs perbandingan Meksiko/Indonesia",
    chain("r11a", [
      { question: "Negara mana yang lebih besar, Meksiko atau Indonesia?", answer: "Meksiko" },
      { question: "Apa ibu kota Ekuador?", answer: "Quito" },
      { question: "Provinsi apa yang menaungi kota itu?", answer: "Quito" },
    ], "Sebutkan puncak tertinggi negara itu!"),
    "Sebutkan puncak tertinggi Ekuador!");
  check("rantai Bolivia vs perbandingan Kanada/Tiongkok (held-out)",
    chain("r11b", [
      { question: "Negara mana yang lebih luas, Kanada atau Tiongkok?", answer: "Kanada" },
      { question: "Apa ibu kota Bolivia?", answer: "Sucre" },
      { question: "Kota itu terletak di wilayah apa?", answer: "Chuquisaca" },
    ], "Gunung tertinggi di negara tersebut apa?"),
    "Gunung tertinggi di Bolivia apa?");
  check("perbandingan SETELAH rantai tidak mencuri (held-out)",
    chain("r11c", [
      { question: "Apa ibu kota Nepal?", answer: "Kathmandu" },
      { question: "Negara mana yang lebih besar, Brasil atau Australia?", answer: "Brasil" },
    ], "Puncak tertinggi negara itu disebut apa?"),
    "Puncak tertinggi Nepal disebut apa?");
  check("rantai kota->negara Peru vs perbandingan India/Argentina",
    chain("r11d", [
      { question: "Negara mana yang lebih besar, India atau Argentina?", answer: "Argentina" },
      { question: "Apa ibu kota Peru?", answer: "Lima" },
    ], "Sebutkan gunung tertinggi negara tersebut!"),
    "Sebutkan gunung tertinggi Peru!");
  // Recency refresh: client turns re-seeded after server recorded comparison
  clearSessionContext("r11e");
  seedSessionContextFromClientTurns("r11e", [
    { question: "Apa ibu kota Ekuador?", answer: "Quito" },
    { question: "Negara mana yang lebih besar, Meksiko atau Indonesia?", answer: "Meksiko" },
  ]);
  seedSessionContextFromClientTurns("r11e", [
    { question: "Negara mana yang lebih besar, Meksiko atau Indonesia?", answer: "Meksiko" },
    { question: "Apa ibu kota Ekuador?", answer: "Quito" },
    { question: "Provinsi apa yang menaungi kota itu?", answer: "Quito" },
  ]);
  check("seed ulang memulihkan urutan rantai",
    resolveFollowUpQuery("Sebutkan puncak tertinggi negara itu!", "r11e").resolvedQuestion,
    "Sebutkan puncak tertinggi Ekuador!");

  // --- 2. Context-dependent cache guard ---
  check("ctx puncak itu", isContextDependentQuestion("Berapa ketinggian puncak itu dalam meter?"), true);
  check("ctx ketinggian gunung tersebut", isContextDependentQuestion("Berapa ketinggian gunung tersebut?"), true);
  check("ctx negara itu", isContextDependentQuestion("Sebutkan puncak tertinggi negara itu!"), true);
  check("ctx benua itu (held-out)", isContextDependentQuestion("Danau terbesar di benua itu apa?"), true);
  check("ctx standalone Huascaran", isContextDependentQuestion("Berapa ketinggian Gunung Huascaran?"), false);
  check("ctx standalone ibu kota", isContextDependentQuestion("Apa ibu kota Ekuador?"), false);
  check("anaphor puncak itu terdeteksi", detectUnanchoredAnaphor("Berapa ketinggian puncak itu?"), true);
  check("anaphor negara itu terdeteksi", detectUnanchoredAnaphor("Sebutkan puncak tertinggi negara itu!"), true);

  // --- 3. Sungai terpanjang per pulau/negara ---
  check("sungai Sumatra", local("Sungai apa yang terpanjang di Pulau Sumatra?"), "Sungai Musi");
  check("sungai Sulawesi", local("Sungai terpanjang di Sulawesi apa?"), "Sungai Saddang");
  check("sungai Papua (held-out)", local("Sebutkan sungai paling panjang di Pulau Papua!"), "Sungai Mamberamo");
  check("sungai Malaysia", local("Sungai apa yang terpanjang di Malaysia?"), "Sungai Rajang");
  check("sungai Jepang (held-out)", local("Sungai terpanjang di negara Jepang adalah apa?"), "Sungai Shinano");
  check("sungai India", local("Sungai apa yang terpanjang di India?"), "Sungai Gangga");
  check("jebakan sungai terpanjang kedua Sumatra -> null/beda",
    local("Sungai apa yang terpanjang kedua di Pulau Sumatra?") === "Sungai Musi", false);
  check("negatif sungai provinsi tak dikenal -> bukan Musi",
    local("Sungai apa yang terpanjang di Sumatera Utara?") === "Sungai Musi", false);

  // --- 3b. Danau terbesar per benua ---
  check("danau Afrika", local("Danau apa yang terbesar di benua Afrika?"), "Danau Victoria");
  check("danau Amerika Utara", local("Danau terbesar di Amerika Utara adalah apa?"), "Danau Superior");
  check("danau Eropa (held-out)", local("Sebutkan danau terluas di Benua Eropa!"), "Danau Ladoga");
  check("danau Australia", local("Danau apa yang terbesar di Australia?"), "Danau Eyre");
  check("danau Asia", local("Danau terbesar di Asia adalah apa?"), "Laut Kaspia");
  check("jebakan danau terdalam Afrika -> bukan Victoria",
    local("Danau apa yang terdalam di benua Afrika?") === "Danau Victoria", false);

  // --- 4. Gunung tertinggi provinsi/kepulauan + danau->provinsi ---
  check("gunung Maluku", local("Gunung apa yang tertinggi di Maluku?"), "Gunung Binaiya");
  check("gunung Maluku Utara (jebakan mirip)", local("Gunung apa yang tertinggi di Maluku Utara?"), "Gunung Gamkonora");
  check("gunung Jawa Barat", local("Sebutkan gunung tertinggi di Jawa Barat!"), "Gunung Ciremai");
  check("gunung NTT (held-out)", local("Puncak tertinggi di Nusa Tenggara Timur namanya apa?"), "Gunung Mutis");
  check("gunung Sulawesi Selatan", (local("Gunung apa yang paling tinggi di Sulawesi Selatan?") || "").includes("Latimojong"), true);
  check("jebakan gunung berapi tertinggi Maluku -> bukan Binaiya",
    local("Gunung berapi apa yang tertinggi di Maluku?") === "Gunung Binaiya", false);
  check("danau Singkarak provinsi", local("Danau Singkarak terletak di provinsi apa?"), "Sumatera Barat");
  check("danau Towuti provinsi (held-out)", local("Danau Towuti berada di provinsi mana?"), "Sulawesi Selatan");
  check("danau Batur provinsi", local("Danau Batur terletak di provinsi apa?"), "Bali");
  check("negatif danau tak dikenal provinsi -> null", local("Danau Xyzabc terletak di provinsi apa?"), null);
  check("jebakan danau terbesar provinsi -> bukan bank provinsi",
    local("Danau apa yang terbesar di provinsi Sumatera Utara?") === "Sumatera Utara", false);

  // --- Routing penuh lokal untuk bank baru ---
  const routed = await tryLocalCerdasCermatFast("Sungai apa yang terpanjang di Pulau Sumatra?");
  check("routing sungai Sumatra lokal", routed?.answer ?? null, "Sungai Musi");
  check("routing sungai Sumatra engine LOCAL", routed?.engine ?? null, "LOCAL");

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}
await main();
