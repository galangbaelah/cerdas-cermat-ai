/**
 * Tests for v1.3.3 round-14 fixes (v1.3.2 cycle root causes):
 * 1. Animal superlative false positive: class qualifier (berkantung/
 *    marsupial, primata, karnivora, herbivora, ...) must filter the
 *    candidate class or escalate — never default to Paus Biru.
 * 2. Highest peak per continent answered locally for every continent
 *    and phrasing; validator scope check must not treat a continent /
 *    province / island scope as a country scope.
 * 3. Language target: capital -> country -> language multi-hop, and the
 *    validator rejects/transforms bare country names for language class.
 * 4. City -> region solver generalised (African regions included);
 *    country answers never pass for a region target.
 * Plus safe general coverage: SI derived units, longest bone, ear organ,
 * herbivore class, instrument negation MCQ, literature/kingdom banks,
 * currency of a capital's country. FPB / square sequence already local
 * (regression checks only).
 * Pure local tests, no paid API calls. Held-out phrasing, trap lookalikes
 * with different answers, negatives and false-positive probes that must
 * escalate (null).
 * Run: npm run test:round14-fix
 */
import {
  resolveFollowUpQuery,
  seedSessionContextFromClientTurns,
  clearSessionContext,
} from "../server/conversationContext";
import {
  solveLocalGeneralKnowledge,
  solveCityRegion,
  solveNegationMembership,
} from "../server/localGeneralKnowledge";
import { validateAndTransformAnswer } from "../server/entityValidator";
import { tryLocalCerdasCermatFast } from "../server/aiEngine";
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

async function main() {
  // --- Version / cache sync ---
  check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
  check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
  check("cache client == server", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);

  // --- 1. Animal superlative class filter ---
  check("berkantung terbesar bukan Paus Biru", has("Hewan berkantung terbesar di dunia apa?", "Kanguru Merah"), true);
  check("berkantong terbesar (held-out ejaan)", has("Sebutkan hewan berkantong paling besar di dunia!", "Kanguru Merah"), true);
  check("marsupial terbesar", has("Marsupial terbesar di dunia apa?", "Kanguru Merah"), true);
  check("mamalia berkantung terbesar", has("Mamalia berkantung apa yang terbesar?", "Kanguru Merah"), true);
  check("routing berkantung lokal kanguru",
    ((await tryLocalCerdasCermatFast("Hewan berkantung terbesar di dunia apa?"))?.answer || "").includes("Kanguru"), true);
  check("jebakan mamalia terbesar tetap Paus Biru", has("Mamalia terbesar di dunia apa?", "Paus Biru"), true);
  check("jebakan hewan terbesar tetap Paus Biru", has("Hewan terbesar di dunia apa?", "Paus Biru"), true);
  check("mamalia darat terbesar gajah", has("Mamalia darat terbesar apa?", "Gajah Afrika"), true);
  check("hewan darat terbesar gajah", has("Hewan darat apa yang paling besar?", "Gajah Afrika"), true);
  check("burung terbesar unta", has("Burung terbesar di dunia apa?", "Burung Unta"), true);
  check("ikan terbesar hiu paus", has("Ikan apa yang terbesar di lautan?", "Hiu Paus"), true);
  check("reptil terbesar buaya muara", has("Reptil terbesar di dunia apa?", "Buaya Muara"), true);
  check("kadal terbesar komodo", has("Kadal terbesar di dunia apa?", "Komodo"), true);
  check("primata terbesar gorila", has("Primata terbesar di dunia apa?", "Gorila"), true);
  check("karnivora darat terbesar beruang kutub", has("Karnivora darat terbesar apa?", "Beruang Kutub"), true);
  check("herbivora darat terbesar gajah", has("Herbivora darat terbesar apa?", "Gajah Afrika"), true);
  check("amfibi terbesar salamander raksasa", has("Amfibi terbesar di dunia apa?", "Salamander"), true);
  check("invertebrata terbesar cumi", has("Invertebrata terbesar di dunia apa?", "Cumi"), true);
  // Negatives / false-positive probes: unknown or ambiguous class escalates.
  check("probe berkantung terkecil eskalasi", local("Hewan berkantung terkecil apa?"), null);
  check("probe hewan nokturnal terbesar eskalasi", local("Hewan nokturnal terbesar di dunia apa?"), null);
  check("probe serangga terbesar eskalasi (ambigu)", local("Serangga terbesar di dunia apa?"), null);
  check("probe ular terbesar eskalasi (panjang vs massa)", local("Ular terbesar di dunia apa?"), null);
  check("probe karnivora tanpa darat eskalasi", local("Karnivora terbesar di dunia apa?"), null);
  check("probe hewan terbesar kedua bukan Paus Biru", local("Hewan terbesar kedua di dunia apa?") === null || !(local("Hewan terbesar kedua di dunia apa?") || "").includes("Paus Biru"), true);
  check("probe burung terbang terbesar bukan unta", (local("Burung terbang terbesar di dunia apa?") || "").includes("Unta"), false);
  check("probe ikan air tawar terbesar bukan hiu paus", (local("Ikan air tawar terbesar apa?") || "").includes("Hiu Paus"), false);

  // --- 2. Highest peak per continent, all continents + phrasings ---
  check("puncak Amerika Utara", has("Puncak tertinggi di Amerika Utara apa?", "Denali"), true);
  check("gunung benua Amerika Utara", has("Gunung tertinggi di benua Amerika Utara apa?", "Denali"), true);
  check("paling tinggi Amerika Utara (held-out)", has("Gunung apa yang paling tinggi di Amerika Utara?", "Denali"), true);
  check("routing Amerika Utara lokal Denali",
    ((await tryLocalCerdasCermatFast("Puncak tertinggi di Amerika Utara apa?"))?.answer || "").includes("Denali"), true);
  check("puncak Amerika Selatan Aconcagua", has("Puncak paling tinggi di benua Amerika Selatan namanya apa?", "Aconcagua"), true);
  check("puncak Afrika Kilimanjaro", has("Sebutkan puncak tertinggi di Afrika!", "Kilimanjaro"), true);
  check("puncak Eropa Elbrus", has("Gunung apa yang paling tinggi di benua Eropa?", "Elbrus"), true);
  check("puncak Asia Everest", has("Gunung tertinggi di Asia apa?", "Everest"), true);
  check("puncak benua Asia Everest (held-out)", has("Sebutkan puncak paling tinggi di benua Asia!", "Everest"), true);
  check("puncak Australia Kosciuszko", has("Puncak tertinggi di benua Australia apa?", "Kosciuszko"), true);
  check("puncak Oseania Puncak Jaya", has("Gunung tertinggi di Oseania apa?", "Puncak Jaya"), true);
  check("puncak Antarktika Vinson", has("Sebutkan puncak paling tinggi di Antarktika!", "Vinson"), true);
  check("gunung Antarktika Vinson", has("Gunung tertinggi di benua Antarktika apa?", "Vinson"), true);
  // Traps: narrower scopes keep their own answers (round-13 regression).
  check("jebakan NTT tetap Mutis", local("Sebutkan gunung tertinggi di Nusa Tenggara Timur!"), "Gunung Mutis");
  check("jebakan pulau Kalimantan tetap Kinabalu",
    ((await tryLocalCerdasCermatFast("Gunung tertinggi di Pulau Kalimantan apa?"))?.answer || "").includes("Kinabalu"), true);
  check("jebakan negara Tanzania Kilimanjaro",
    ((await tryLocalCerdasCermatFast("Gunung tertinggi di Tanzania apa?"))?.answer || "").includes("Kilimanjaro"), true);
  check("jebakan negara Kanada Logan bukan Denali",
    ((await tryLocalCerdasCermatFast("Gunung tertinggi di Kanada apa?"))?.answer || "").includes("Logan"), true);
  check("gunung dunia tetap Everest", has("Gunung tertinggi di dunia apa?", "Everest"), true);
  check("probe puncak kedua Amerika Utara bukan Denali", (local("Gunung tertinggi kedua di Amerika Utara apa?") || "").includes("Denali"), false);
  check("probe gunung berapi Amerika Utara bukan Denali", (local("Gunung berapi tertinggi di Amerika Utara apa?") || "").includes("Denali"), false);
  // Validator scope: continent/province scope is not a country scope.
  check("validator terima Denali untuk Amerika Utara",
    validateAndTransformAnswer("Puncak tertinggi di Amerika Utara apa?", "Gunung Denali").isValid, true);
  check("validator terima Everest untuk Asia",
    validateAndTransformAnswer("Gunung tertinggi di Asia apa?", "Gunung Everest").isValid, true);
  check("validator terima Kilimanjaro untuk Afrika",
    validateAndTransformAnswer("Gunung tertinggi di Afrika apa?", "Gunung Kilimanjaro").isValid, true);
  check("validator terima Mutis untuk NTT",
    validateAndTransformAnswer("Gunung tertinggi di Nusa Tenggara Timur apa?", "Gunung Mutis").isValid, true);
  check("validator tolak Everest untuk Australia (negara)",
    validateAndTransformAnswer("Gunung tertinggi di Australia apa?", "Gunung Everest").isValid, false);
  check("validator tolak Denali untuk Kanada (negara)",
    validateAndTransformAnswer("Gunung tertinggi di Kanada apa?", "Gunung Denali").isValid, false);
  check("validator tolak Kilimanjaro untuk Eropa (benua salah)",
    validateAndTransformAnswer("Gunung tertinggi di Eropa apa?", "Gunung Kilimanjaro").isValid, false);
  check("validator tolak tidak-pasti untuk puncak benua bank",
    validateAndTransformAnswer("Puncak tertinggi di Amerika Utara apa?", "Tidak Dapat Dipastikan").isValid, false);

  // --- 3. Language target multi-hop + validator ---
  check("bahasa Warsawa", local("Bahasa resmi negara beribu kota Warsawa apa?"), "Bahasa Polandia");
  check("bahasa Warsawa bentuk apa di", local("Bahasa resmi apa di negara beribu kota Warsawa?"), "Bahasa Polandia");
  check("bahasa Stockholm (held-out)", local("Bahasa apa yang digunakan di negara beribu kota Stockholm?"), "Bahasa Swedia");
  check("bahasa Oslo (held-out)", local("Bahasa resmi negara beribu kota Oslo apa?"), "Bahasa Norwegia");
  check("bahasa Kairo (held-out)", local("Bahasa resmi apa di negara beribu kota Kairo?"), "Bahasa Arab");
  check("bahasa Tokyo (held-out)", local("Bahasa nasional negara beribu kota Tokyo apa?"), "Bahasa Jepang");
  check("bahasa Ottawa multi", local("Bahasa resmi negara beribu kota Ottawa apa?"), "Bahasa Inggris dan Prancis");
  check("bahasa langsung Polandia", local("Bahasa resmi Polandia apa?"), "Bahasa Polandia");
  check("bahasa langsung Swedia", local("Apa bahasa resmi Swedia?"), "Bahasa Swedia");
  check("routing bahasa Warsawa lokal",
    (await tryLocalCerdasCermatFast("Bahasa resmi negara beribu kota Warsawa apa?"))?.answer ?? null, "Bahasa Polandia");
  check("jebakan negara Warsawa tetap Polandia",
    ((await tryLocalCerdasCermatFast("Negara beribu kota Warsawa namanya apa?"))?.answer || "").toLowerCase().includes("polandia"), true);
  check("jebakan ibu kota Polandia tetap Warsawa", local("Ibu kota Polandia apa?"), "Warsawa");
  check("probe bahasa ibu kota tak dikenal eskalasi", local("Bahasa resmi negara beribu kota Xyzabc apa?"), null);
  check("probe bahasa daerah eskalasi", local("Bahasa daerah apa yang digunakan di negara beribu kota Warsawa?"), null);
  check("validator bahasa: Polandia ditransformasi/ditolak bukan lolos mentah",
    (() => { const v = validateAndTransformAnswer("Bahasa resmi negara beribu kota Warsawa apa?", "Polandia");
      return !v.isValid || v.transformedAnswer === "Bahasa Polandia"; })(), true);
  check("validator bahasa: Tanzania bukan bahasa",
    (() => { const v = validateAndTransformAnswer("Bahasa resmi negara beribu kota Dodoma apa?", "Tanzania");
      return !v.isValid || (v.transformedAnswer || "").includes("Swahili"); })(), true);
  check("validator bahasa: Bahasa Polandia diterima",
    validateAndTransformAnswer("Bahasa resmi negara beribu kota Warsawa apa?", "Bahasa Polandia").isValid, true);
  check("validator negara: Polandia untuk target negara diterima",
    validateAndTransformAnswer("Negara beribu kota Warsawa namanya apa?", "Polandia").isValid, true);

  // --- 4. City -> region generalised ---
  check("wilayah Dodoma", local("Dodoma berada di wilayah apa?"), "Wilayah Dodoma");
  check("region Dodoma bentuk terletak", local("Kota Dodoma terletak di region mana?"), "Wilayah Dodoma");
  check("wilayah menaungi Dodoma (held-out)", local("Wilayah apa yang menaungi Dodoma?"), "Wilayah Dodoma");
  check("wilayah Arusha (held-out Afrika)", local("Arusha berada di wilayah apa?"), "Wilayah Arusha");
  check("wilayah Dar es Salaam", local("Dar es Salaam terletak di wilayah apa?"), "Wilayah Dar es Salaam");
  check("wilayah Nairobi tetap", local("Nairobi berada di wilayah apa?"), "County Nairobi");
  check("wilayah Lagos negara bagian", local("Lagos berada di negara bagian apa?"), "Negara Bagian Lagos");
  check("wilayah Warsawa Mazovia (non-Afrika)", local("Warsawa berada di wilayah apa?"), "Mazovia");
  check("wilayah Stockholm (non-Afrika)", local("Stockholm terletak di wilayah apa?"), "County Stockholm");
  check("wilayah Ankara provinsi", local("Ankara berada di provinsi apa?"), "Provinsi Ankara");
  check("wilayah Islamabad", local("Islamabad berada di wilayah apa?"), "Wilayah Ibu Kota Islamabad");
  check("departemen Sucre tetap", local("Departemen apa yang menaungi Sucre?"), "Chuquisaca");
  check("probe kota tak dikenal wilayah eskalasi", solveCityRegion("Xyzabc berada di wilayah apa?"), null);
  check("probe target negara bukan wilayah", solveCityRegion("Dodoma adalah ibu kota negara apa?"), null);
  check("validator wilayah: Tanzania ditolak",
    validateAndTransformAnswer("Dodoma berada di wilayah apa?", "Tanzania").isValid, false);
  check("validator wilayah: Wilayah Dodoma diterima",
    validateAndTransformAnswer("Dodoma berada di wilayah apa?", "Wilayah Dodoma").isValid, true);
  check("validator wilayah: Polandia ditolak untuk Warsawa",
    validateAndTransformAnswer("Warsawa berada di wilayah apa?", "Polandia").isValid, false);
  check("validator mata uang: Swedia ditolak",
    validateAndTransformAnswer("Mata uang negara beribu kota Stockholm apa?", "Swedia").isValid, false);
  check("validator mata uang: Krona diterima",
    validateAndTransformAnswer("Mata uang negara beribu kota Stockholm apa?", "Krona Swedia (SEK)").isValid, true);

  // Full Dodoma chain through context + routing.
  const id = "r14-chain";
  clearSessionContext(id);
  let turns: Array<{ question: string; answer: string }> = [
    { question: "Apa ibu kota Tanzania?", answer: "Dodoma" },
  ];
  const chainQs = [
    "Kota tersebut berada di wilayah apa?",
    "Gunung apa yang paling tinggi di negara tersebut?",
    "Puncak tersebut tingginya berapa meter?",
  ];
  const expectedChain = ["Wilayah Dodoma", "Gunung Kilimanjaro", "5895 m"];
  for (let i = 0; i < chainQs.length; i++) {
    seedSessionContextFromClientTurns(id, turns.slice(-4));
    const resolved = resolveFollowUpQuery(chainQs[i], id).resolvedQuestion;
    const r = await tryLocalCerdasCermatFast(resolved);
    check(`rantai Dodoma langkah ${i + 1} (${resolved})`, r?.answer ?? null, expectedChain[i]);
    check(`rantai Dodoma langkah ${i + 1} engine LOCAL`, r?.engine ?? null, "LOCAL");
    turns.push({ question: chainQs[i], answer: r?.answer ?? "TIDAK PASTI" });
  }

  // --- Safe general coverage ---
  check("mata uang Stockholm Krona", has("Mata uang negara beribu kota Stockholm apa?", "Krona"), true);
  check("mata uang Warsawa Zloty (held-out)", has("Apa mata uang negara beribu kota Warsawa?", "Zloty"), true);
  check("SI tekanan Pascal", has("Satuan SI untuk tekanan apa?", "Pascal"), true);
  check("SI tekanan bentuk satuan adalah", has("Satuan SI tekanan adalah apa?", "Pascal"), true);
  check("SI gaya Newton (held-out)", has("Satuan internasional untuk gaya apa?", "Newton"), true);
  check("SI energi Joule (held-out)", has("Besaran energi dalam SI satuannya apa?", "Joule"), true);
  check("probe SI alat ukur tekanan eskalasi", (local("Alat ukur satuan SI tekanan apa?") || "").includes("Pascal"), false);
  check("tulang terpanjang femur", has("Tulang terpanjang di tubuh manusia apa?", "Paha"), true);
  check("tulang terpanjang bentuk tulang apa", has("Tulang terpanjang manusia adalah tulang apa?", "Femur"), true);
  check("probe tulang terpendek bukan paha", (local("Tulang terpendek di tubuh manusia apa?") || "").includes("Paha"), false);
  check("organ pendengaran telinga", local("Organ pendengaran manusia apa?"), "Telinga");
  check("organ untuk mendengar", local("Organ yang berfungsi untuk mendengar apa?"), "Telinga");
  check("gendang telinga getaran", has("Bagian telinga yang berfungsi menangkap getaran suara apa?", "Gendang"), true);
  check("herbivora pemakan tumbuhan", local("Hewan pemakan tumbuhan disebut apa?"), "Herbivora");
  check("herbivora memakan tumbuhan", local("Hewan herbivora memakan apa?"), "Tumbuhan");
  check("karnivora pemakan daging (held-out)", local("Hewan pemakan daging disebut apa?"), "Karnivora");
  check("omnivora pemakan segala (held-out)", local("Hewan pemakan segala disebut apa?"), "Omnivora");
  check("negasi alat musik tiup", solveNegationMembership("Manakah yang bukan alat musik tiup: seruling, trompet, klarinet, atau gitar?")?.answer ?? null, "Gitar");
  check("negasi alat musik petik (held-out)", solveNegationMembership("Manakah yang bukan alat musik petik: gitar, kecapi, harpa, atau drum?")?.answer ?? null, "Drum");
  check("negasi alat musik gesek (held-out)", solveNegationMembership("Manakah yang bukan alat musik gesek: biola, viola, cello, atau seruling?")?.answer ?? null, "Seruling");
  check("probe negasi alat tak dikenal eskalasi", solveNegationMembership("Manakah yang bukan alat musik tiup: seruling, trompet, xyzabc, atau gitar?"), null);
  check("probe negasi dua outlier eskalasi", solveNegationMembership("Manakah yang bukan alat musik tiup: seruling, trompet, gitar, atau drum?"), null);
  check("negasi negara Asia tetap", solveNegationMembership("Manakah yang bukan negara di Asia: Jepang, Thailand, Vietnam, atau Brasil?")?.answer ?? null, "Brasil");
  check("novel Salah Asuhan penulis", local("Novel Salah Asuhan ditulis oleh siapa?"), "Abdul Muis");
  check("novel Siti Nurbaya penulis (held-out)", local("Siapa penulis novel Siti Nurbaya?"), "Marah Rusli");
  check("probe novel tak dikenal eskalasi", local("Novel Xyzabc ditulis oleh siapa?"), null);
  check("Tarumanegara raja terkenal", local("Siapa raja terkenal Kerajaan Tarumanegara?"), "Purnawarman");
  check("Tarumanegara pendiri (jebakan beda jawaban)", local("Pendiri Kerajaan Tarumanegara siapa?"), "Jayasingawarman");
  check("Majapahit pendiri (held-out)", local("Siapa pendiri Kerajaan Majapahit?"), "Raden Wijaya");
  check("probe kerajaan tak dikenal eskalasi", local("Siapa pendiri Kerajaan Xyzabc?"), null);
  check("probe hewan terbesar Indonesia eskalasi routing", (await tryLocalCerdasCermatFast("Hewan terbesar di Indonesia apa?"))?.answer ?? null, null);
  check("probe pemakan tumbuhan terbesar bukan Paus Biru", ((await tryLocalCerdasCermatFast("Hewan pemakan tumbuhan terbesar apa?"))?.answer || "").includes("Paus Biru"), false);
  check("probe Asia Tenggara bukan Everest", ((await tryLocalCerdasCermatFast("Gunung tertinggi di Asia Tenggara apa?"))?.answer || "").includes("Everest"), false);
  check("probe satuan tekanan darah bukan Pascal", (local("Satuan tekanan darah apa?") || "").includes("Pascal"), false);
  // Already-local patterns: regression only.
  check("regresi FPB lokal", (await tryLocalCerdasCermatFast("FPB dari 24 dan 36 berapa?"))?.answer ?? null, "12");
  check("regresi urutan kuadrat lokal", (await tryLocalCerdasCermatFast("Urutan bilangan kuadrat: 1, 4, 9, 16, 25, ... suku berikutnya apa?"))?.answer ?? null, "36");

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}
await main();
