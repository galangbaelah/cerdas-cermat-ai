/**
 * Tests for v1.3.4 round-15 fixes (v1.3.3 cycle root causes):
 * 1. Marsupial superlative: temporal qualifiers ("yang masih hidup",
 *    "hingga kini") hit the local solver; all-time/extinct scope escalates.
 * 2. Capital -> country -> currency/language: "bermata uang" /
 *    "berbahasa resmi" patterns never stop at the country name; the
 *    validator rejects/transforms bare countries for those targets.
 * 3. Temporal office: vice president vs president never swapped.
 * 4. Answerability: crewed landing year on other planets/moons is
 *    TIDAK PASTI; satellite facts and Earth's Moon stay answerable.
 * 5. Follow-up binding: "negara yang sama" anchors to the last country;
 *    city -> region -> peak -> height chains stay local across countries
 *    and the anchor moves when the country changes.
 * 6. Monotreme specificity: distinguishing traits pick one entity.
 * Pure local tests, no paid API calls. Held-out phrasing, trap lookalikes
 * with different answers, negatives and false-positive probes.
 * Run: npm run test:round15-fix
 */
import {
  resolveFollowUpQuery,
  seedSessionContextFromClientTurns,
  clearSessionContext,
} from "../server/conversationContext";
import { solveLocalGeneralKnowledge } from "../server/localGeneralKnowledge";
import { validateAndTransformAnswer } from "../server/entityValidator";
import { tryLocalCerdasCermatFast, processCerdasCermatQuery } from "../server/aiEngine";
import { isStrictLocalResult, shouldSelectiveVerify, verifyProviderFor, resolveVerifyOutcome } from "../server/selectiveVerify";
import { validateQueryInput } from "../server/requestGuards";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const local = (q: string) => solveLocalGeneralKnowledge(q)?.answer ?? null;
const has = (q: string, frag: string) => (local(q) || "").includes(frag);
const fast = async (q: string) => (await tryLocalCerdasCermatFast(q))?.answer ?? null;
const fastHas = async (q: string, frag: string) => ((await fast(q)) || "").includes(frag);

async function chain(
  id: string,
  first: [string, string],
  steps: Array<[string, string]>
) {
  clearSessionContext(id);
  let turns = [{ question: first[0], answer: first[1] }];
  for (let i = 0; i < steps.length; i++) {
    seedSessionContextFromClientTurns(id, turns.slice(-4));
    const resolved = resolveFollowUpQuery(steps[i][0], id).resolvedQuestion;
    const r = await tryLocalCerdasCermatFast(resolved);
    check(`rantai ${id} langkah ${i + 1} (${resolved})`, (r?.answer || "").includes(steps[i][1]), true);
    check(`rantai ${id} langkah ${i + 1} engine LOCAL`, r?.engine ?? null, "LOCAL");
    turns.push({ question: steps[i][0], answer: r?.answer ?? "TIDAK PASTI" });
  }
}

async function main() {
  // --- Version / cache sync ---
  check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
  check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
  check("cache client == server", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);

  // --- 1. Marsupial temporal qualifiers ---
  check("berkantung masih hidup", has("Hewan berkantung terbesar yang masih hidup adalah apa?", "Kanguru Merah"), true);
  check("marsupial hingga kini (held-out)", has("Marsupial paling besar yang hidup hingga kini apa?", "Kanguru Merah"), true);
  check("berkantong masih ada (held-out)", has("Hewan berkantong terbesar yang masih ada apa?", "Kanguru Merah"), true);
  check("berkantung saat ini tetap", has("Hewan berkantung terbesar saat ini apa?", "Kanguru Merah"), true);
  check("primata masih hidup gorila", has("Primata terbesar yang masih hidup apa?", "Gorila"), true);
  check("mamalia masih hidup paus biru", has("Mamalia terbesar yang masih hidup apa?", "Paus Biru"), true);
  check("routing berkantung masih hidup lokal", await fastHas("Hewan berkantung terbesar yang masih hidup adalah apa?", "Kanguru"), true);
  // Negatives: all-time/extinct narrow class, regional, ordinal, unknown.
  check("probe berkantung pernah hidup eskalasi", local("Hewan berkantung terbesar yang pernah hidup apa?"), null);
  check("probe marsupial punah eskalasi", local("Marsupial terbesar yang sudah punah apa?"), null);
  check("probe berkantung di Australia eskalasi", local("Hewan berkantung terbesar di Australia apa?"), null);
  check("probe berkantung kedua eskalasi", local("Hewan berkantung terbesar kedua apa?"), null);
  check("probe berkantung nokturnal eskalasi", local("Hewan berkantung nokturnal terbesar apa?"), null);
  check("jebakan hewan terbesar pernah hidup paus", has("Hewan terbesar yang pernah hidup apa?", "Paus Biru"), true);

  // --- 2. Capital -> currency/language ber- patterns ---
  check("Oslo bermata uang krone", has("Oslo adalah ibu kota negara bermata uang apa?", "Krone"), true);
  check("Kopenhagen bermata uang (held-out)", has("Kopenhagen adalah ibu kota negara bermata uang apa?", "Krone"), true);
  check("Praha berbahasa resmi ceko (held-out)", has("Praha adalah ibu kota negara berbahasa resmi apa?", "Bahasa Ceko"), true);
  check("Budapest berbahasa resmi hungaria", has("Budapest adalah ibu kota negara berbahasa resmi apa?", "Hungaria"), true);
  check("mata uang beribu kota Reykjavik", has("Mata uang resmi apa di negara beribu kota Reykjavik?", "Krona"), true);
  check("bahasa beribu kota Helsinki", has("Bahasa resmi apa di negara beribu kota Helsinki?", "Finlandia"), true);
  check("mata uangnya Stockholm (held-out)", has("Negara beribu kota Stockholm mata uangnya apa?", "Krona"), true);
  check("bahasa resminya Warsawa (held-out)", has("Negara beribu kota Warsawa bahasa resminya apa?", "Bahasa Polandia"), true);
  check("routing Oslo bermata uang lokal krone", await fastHas("Oslo adalah ibu kota negara bermata uang apa?", "Krone"), true);
  check("routing Budapest berbahasa lokal", await fastHas("Budapest adalah ibu kota negara berbahasa resmi apa?", "Hungaria"), true);
  check("jebakan Oslo negara apa tetap Norwegia", await fastHas("Oslo adalah ibu kota negara apa?", "Norwegia"), true);
  check("jebakan Budapest negara apa tetap Hungaria", await fastHas("Budapest adalah ibu kota negara apa?", "Hungaria"), true);
  check("probe ibu kota tak dikenal bermata uang eskalasi", local("Xyzabc adalah ibu kota negara bermata uang apa?"), null);
  // Validator contracts for external-engine answers.
  check("validator bahasa: Hungaria -> Bahasa Hungaria",
    validateAndTransformAnswer("Budapest adalah ibu kota negara berbahasa resmi apa?", "Hungaria").transformedAnswer, "Bahasa Hungaria");
  check("validator mata uang: Norwegia ditolak",
    validateAndTransformAnswer("Oslo adalah ibu kota negara bermata uang apa?", "Norwegia").isValid, false);
  check("validator mata uang: Krone diterima",
    validateAndTransformAnswer("Oslo adalah ibu kota negara bermata uang apa?", "Krone Norwegia").isValid, true);
  check("validator bahasa: Ceko -> Bahasa Ceko",
    validateAndTransformAnswer("Praha adalah ibu kota negara berbahasa resmi apa?", "Ceko").transformedAnswer, "Bahasa Ceko");
  check("validator negara target negara tetap valid",
    validateAndTransformAnswer("Oslo adalah ibu kota negara apa?", "Norwegia").isValid, true);

  // --- 3. President vs vice president ---
  check("wapres kini abstain fondasi v1.4.43 (varian kini/dipegang konsisten eskalasi)", await fast("Jabatan wakil presiden Indonesia kini dipegang oleh siapa?"), null);
  check("wakil presiden saat ini abstain fondasi v1.4.36 (legacy tanpa expiry)", await fast("Siapa wakil presiden Indonesia saat ini?"), null);
  check("wapres singkatan abstain fondasi v1.4.43 (parser membaca wapres)", await fast("Siapa wapres Indonesia sekarang?"), null);
  check("presiden saat ini abstain fondasi v1.4.36 (legacy tanpa expiry)", await fast("Siapa presiden Indonesia saat ini?"), null);
  check("presiden kini bukan Gibran", (await fast("Presiden Indonesia kini siapa?") || "").includes("Gibran"), false);
  check("wapres pertama abstain fondasi v1.4.43 (FIRST_OFFICE_HOLDER berisiko, eskalasi)", await fast("Siapa wakil presiden pertama Indonesia?"), null);
  check("lokal wapres Gibran", has("Wakil presiden Indonesia saat ini siapa?", "Gibran"), true);

  // --- 4. Crewed landing answerability ---
  check("Europa TIDAK PASTI", await fastHas("Tahun berapa manusia pertama kali menginjak permukaan Europa, bulan Jupiter?", "TIDAK PASTI"), true);
  check("Titan TIDAK PASTI (held-out)", await fastHas("Tahun berapa astronaut pertama mendarat di Titan?", "TIDAK PASTI"), true);
  check("Mars permukaan TIDAK PASTI", await fastHas("Tahun berapa manusia pertama kali menginjak permukaan Mars?", "TIDAK PASTI"), true);
  check("Venus TIDAK PASTI (held-out)", await fastHas("Siapa manusia pertama yang mendarat di Venus?", "TIDAK PASTI"), true);
  check("jebakan satelit terbesar Jupiter Ganymede", await fastHas("Satelit alami terbesar milik Jupiter disebut apa?", "Ganymede"), true);
  check("jebakan wahana Mars bukan TIDAK PASTI", (await fast("Wahana apa yang pertama mendarat di Mars?") || "").includes("TIDAK PASTI"), false);
  check("jebakan Bulan Bumi bukan TIDAK PASTI", (await fast("Tahun berapa manusia pertama kali mendarat di Bulan?") || "").includes("TIDAK PASTI"), false);

  // --- 5. Follow-up chains, several countries ---
  await chain("kenya", ["Ibu kota negara Kenya adalah kota apa?", "Nairobi"], [
    ["County apa yang menaungi kota itu secara administratif?", "County Nairobi"],
    ["Di negara yang sama, gunung apa yang puncaknya paling tinggi?", "Gunung Kenya"],
    ["Berapa meter tinggi gunung itu dari permukaan laut?", "5199"],
  ]);
  await chain("peru", ["Ibu kota negara Peru adalah kota apa?", "Lima"], [
    ["Provinsi apa yang menaungi kota itu secara administratif?", "Provinsi Lima"],
    ["Masih di negara tersebut, sebutkan nama puncak tertingginya.", "Huascaran"],
    ["Berapa meter ketinggian puncak itu di atas permukaan laut?", "6768"],
  ]);
  await chain("etiopia", ["Apa ibu kota Etiopia?", "Addis Ababa"], [
    ["Di negara yang sama, gunung apa yang paling tinggi?", "Ras Dashen"],
    ["Ketinggian puncak tersebut mencapai berapa meter?", "4550"],
  ]);
  // Anchor moves when the country changes mid-chain (stale-context trap).
  await chain("ganti-negara", ["Ibu kota negara Kenya adalah kota apa?", "Nairobi"], [
    ["Di negara yang sama, gunung apa yang puncaknya paling tinggi?", "Gunung Kenya"],
    ["Ibu kota negara Tanzania adalah kota apa?", "Dodoma"],
    ["Di negara yang sama, gunung apa yang puncaknya paling tinggi?", "Kilimanjaro"],
    ["Ketinggian puncak tersebut mencapai berapa meter?", "5895"],
  ]);

  // --- 6. Monotreme specificity ---
  check("berparuh bebek Platipus tunggal", local("Mamalia bertelur yang berparuh seperti bebek dan berasal dari Australia disebut apa?"), "Platipus");
  check("berduri landak Echidna (held-out)", local("Hewan monotremata yang berduri seperti landak disebut apa?"), "Echidna");
  check("moncong panjang Echidna (held-out)", local("Mamalia bertelur bermoncong panjang pemakan semut disebut apa?"), "Echidna");
  check("tanpa ciri daftar kelompok", local("Mamalia bertelur disebut apa?"), "Platipus dan Echidna");
  check("kelompok monotremata daftar", has("Kelompok mamalia bertelur monotremata terdiri dari apa saja?", "Platipus dan Echidna"), true);
  check("probe ciri bertentangan eskalasi", local("Mamalia bertelur berparuh bebek dan berduri landak disebut apa?"), null);
  check("routing platipus lokal", await fast("Mamalia bertelur yang berparuh seperti bebek disebut apa?"), "Platipus");

  // --- 7. LOKAL KETAT mode ---
  const strict = async (q: string) => processCerdasCermatQuery({ question: q, mode: "LOKAL KETAT" });
  check("ketat matematika terjawab", (await strict("45 persen dari 360 berapa?")).answer, "162");
  check("ketat graph ibu kota terjawab", (await strict("Ibu kota negara Kenya adalah kota apa?")).answer, "Nairobi");
  check("ketat berkantung terjawab", ((await strict("Hewan berkantung terbesar yang masih hidup adalah apa?")).answer).includes("Kanguru"), true);
  const strictUnknown = await strict("Syair Perahu ditulis oleh penyair sufi dari Aceh bernama siapa?");
  check("ketat di luar pola TIDAK PASTI", strictUnknown.answer, "TIDAK PASTI");
  check("ketat di luar pola engine LOCAL (nol eksternal)", strictUnknown.engine, "LOCAL");
  check("ketat verifyEligible false", strictUnknown.verifyEligible, false);
  check("ketat mode label", strictUnknown.mode, "LOKAL KETAT");
  check("gate tolak cache AI", isStrictLocalResult({ engine: "LOCAL", modelUsed: "deepseek-v4-flash", confidence: 100, cached: true, answer: "X" }), false);
  check("gate terima cache solver deterministik", isStrictLocalResult({ engine: "LOCAL", modelUsed: "local-deterministic-engine", confidence: 100, cached: true, answer: "162" }), true);
  check("gate tolak relasional", isStrictLocalResult({ engine: "LOCAL", modelUsed: "local-relational-engine", confidence: 100, cached: false, answer: "Ganymede" }), false);
  check("gate tolak riddle", isStrictLocalResult({ engine: "LOCAL", modelUsed: "local-riddle-engine", confidence: 100, cached: false, answer: "X" }), false);
  check("gate tolak confidence rendah", isStrictLocalResult({ engine: "LOCAL", modelUsed: "local-unified-knowledge", confidence: 80, cached: false, answer: "X" }), false);
  check("gate terima graph confidence 1", isStrictLocalResult({ engine: "LOCAL", modelUsed: "local-deep-reasoning-engine", confidence: 1, cached: false, answer: "Nairobi" }), true);
  check("gate terima TIDAK PASTI guard", isStrictLocalResult({ engine: "LOCAL", modelUsed: "local-context-guard", confidence: 95, cached: false, answer: "TIDAK PASTI — konteks" }), true);
  check("mode LOKAL KETAT diterima guard", validateQueryInput({ question: "tes", mode: "LOKAL KETAT" }, null).ok, true);
  check("AUTO lokal tidak berubah", await fastHas("Oslo adalah ibu kota negara bermata uang apa?", "Krone"), true);

  // --- 8. Selective verify policy ---
  check("verify lokal tidak memicu", shouldSelectiveVerify({ autoVerify: true, engine: "LOCAL", mode: "AUTO" }), false);
  check("verify Groq memicu", shouldSelectiveVerify({ autoVerify: true, engine: "GROQ", mode: "AUTO" }), true);
  check("verify DeepSeek memicu", shouldSelectiveVerify({ autoVerify: true, engine: "DEEPSEEK", mode: "AUTO" }), true);
  check("verify OFF tidak memicu", shouldSelectiveVerify({ autoVerify: false, engine: "GROQ", mode: "AUTO" }), false);
  check("verify cache tidak memicu", shouldSelectiveVerify({ autoVerify: true, engine: "GROQ", cached: true, mode: "AUTO" }), false);
  check("verify mode ketat tidak memicu", shouldSelectiveVerify({ autoVerify: true, engine: "GROQ", mode: "LOKAL KETAT" }), false);
  check("verifier Groq adalah DeepSeek", verifyProviderFor("GROQ"), "DEEPSEEK");
  check("verifier DeepSeek adalah Groq", verifyProviderFor("DEEPSEEK"), "GROQ");
  check("verifier lokal null", verifyProviderFor("LOCAL"), null);
  const vAgree = resolveVerifyOutcome("Ibu kota Kenya apa?", "Nairobi", "Nairobi");
  check("verify sepakat", vAgree.decision, "AGREED");
  const vTarget = resolveVerifyOutcome("Budapest adalah ibu kota negara berbahasa resmi apa?", "Hungaria", "Bahasa Hungaria");
  check("verify target bahasa sepakat via validator", vTarget.answer, "Bahasa Hungaria");
  const vCurrency = resolveVerifyOutcome("Oslo adalah ibu kota negara bermata uang apa?", "Norwegia", "Krone Norwegia");
  check("verify mata uang validator pilih verifier", vCurrency.decision, "SECONDARY");
  const vCurrency2 = resolveVerifyOutcome("Oslo adalah ibu kota negara bermata uang apa?", "Krone Norwegia", "Norwegia");
  check("verify mata uang validator pilih utama", vCurrency2.decision, "PRIMARY");
  const vSplit = resolveVerifyOutcome("Ibu kota Kenya apa?", "Nairobi", "Mombasa");
  check("verify beda tak terputuskan TIDAK PASTI", vSplit.answer, "TIDAK PASTI");
  const vFail = resolveVerifyOutcome("Ibu kota Kenya apa?", "Nairobi", null);
  check("verify gagal fallback utama", vFail.decision, "PRIMARY_FALLBACK");
  check("verify gagal jawaban utama utuh", vFail.answer, "Nairobi");

  console.log(`\nRound15: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}
await main();
