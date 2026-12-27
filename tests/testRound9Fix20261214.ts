/**
 * Tests for v1.2.8 round-9 fixes (v1.2.7 cycle root causes).
 * Pure local tests, no paid API calls. Every fix: phrasing variations,
 * varied names/numbers/objects/contexts, trap lookalikes with different
 * answers, and out-of-pattern negatives that must escalate (null).
 * Run: npm run test:round9-fix
 */
import { solveLocalMath } from "../server/localMath";
import { solveLocalGeneralKnowledge, solveCityRegion } from "../server/localGeneralKnowledge";
import { tryLocalCerdasCermatFast } from "../server/aiEngine";
import { processDeepReasoningGraph } from "../server/deepReasoningGraph";
import { parseUniversalQuestionIR } from "../server/universalQuestionParser";
import {
  resolveFollowUpQuery, clearSessionContext, seedSessionContextFromClientTurns, inferEntityType,
} from "../server/conversationContext";

let passed = 0; let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++; else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const local = (q: string) => solveLocalMath(q)?.answer ?? solveLocalGeneralKnowledge(q)?.answer ?? null;
const deep = (q: string) => processDeepReasoningGraph(q, parseUniversalQuestionIR(q))?.answer ?? null;

async function main() {
  // --- 1. Stale peak object: newest answered peak wins (Ojos vs Logan) ---
  clearSessionContext("r9-peak");
  seedSessionContextFromClientTurns("r9-peak", [
    { question: "Apa ibu kota Kanada?", answer: "Ottawa" },
    { question: "Puncak tertinggi di negara tersebut namanya apa?", answer: "Gunung Logan" },
    { question: "Apa ibu kota Chili?", answer: "Santiago" },
    { question: "Gunung tertinggi di negara itu disebut apa?", answer: "Ojos del Salado" },
  ]);
  check("puncak itu -> Ojos (bukan Logan basi)",
    resolveFollowUpQuery("Puncak itu tingginya berapa meter?", "r9-peak").resolvedQuestion,
    "Ojos del Salado tingginya berapa meter? (Objek: Ojos del Salado)");
  check("infer Ojos = MOUNTAIN (bukan PERSON)", inferEntityType("Ojos del Salado"), "MOUNTAIN");
  check("infer Buenos Aires = CITY (bukan PERSON)", inferEntityType("Buenos Aires"), "CITY");
  // Varied context: newer peak of another chain wins too
  clearSessionContext("r9-peak2");
  seedSessionContextFromClientTurns("r9-peak2", [
    { question: "Gunung tertinggi di Australia disebut apa?", answer: "Gunung Kosciuszko" },
    { question: "Apa ibu kota Argentina?", answer: "Buenos Aires" },
    { question: "Sebutkan puncak tertinggi negara tersebut!", answer: "Gunung Aconcagua" },
  ]);
  check("gunung itu -> Aconcagua (bukan Kosciuszko)",
    resolveFollowUpQuery("Gunung itu tingginya berapa meter?", "r9-peak2").resolvedQuestion,
    "Gunung Aconcagua tingginya berapa meter? (Objek: Gunung Aconcagua)");
  clearSessionContext("r9-empty");
  check("puncak itu tanpa anteseden -> unresolved",
    resolveFollowUpQuery("Puncak itu tingginya berapa meter?", "r9-empty").hasUnresolvedAnaphor, true);

  // --- 2. Multi-level follow-up chain kota -> provinsi -> negara -> puncak ---
  clearSessionContext("r9-chain");
  seedSessionContextFromClientTurns("r9-chain", [
    { question: "Apa ibu kota Argentina?", answer: "Buenos Aires" },
  ]);
  const provQ = resolveFollowUpQuery("Kota itu berada di provinsi apa?", "r9-chain").resolvedQuestion;
  check("rantai: kota itu -> Buenos Aires", provQ, "Buenos Aires berada di provinsi apa?");
  check("rantai: provinsi Buenos Aires lokal", local(provQ), "Kota Otonom Buenos Aires (CABA)");
  seedSessionContextFromClientTurns("r9-chain", [
    { question: "Kota itu berada di provinsi apa?", answer: "Kota Otonom Buenos Aires (CABA)" },
  ]);
  check("rantai: negara itu tetap Argentina",
    resolveFollowUpQuery("Gunung tertinggi di negara itu disebut apa?", "r9-chain").resolvedQuestion,
    "Gunung tertinggi di Argentina disebut apa?");
  // City-region bank variations + negatives
  check("Ottawa provinsi", local("Ottawa terletak di provinsi apa?"), "Ontario");
  check("Sydney wilayah", local("Sydney berada di wilayah apa?"), "New South Wales");
  check("Bandung provinsi (bank provinsi)", local("Bandung berada di provinsi apa?"), "Jawa Barat");
  check("Tokyo prefektur", local("Tokyo terletak di prefektur apa?"), "Prefektur Tokyo");
  check("negatif kota tak dikenal", solveCityRegion("Kota Xyzabc berada di provinsi apa?"), null);
  check("negatif target negara bukan wilayah", solveCityRegion("Buenos Aires adalah ibu kota negara apa?"), null);
  check("negatif target benua", solveCityRegion("Buenos Aires berada di benua apa?"), null);

  // --- 3. Sea/ocean scope validator ---
  check("laut terluas Indonesia -> eskalasi (bukan Pasifik)", deep("Laut apa yang terluas di Indonesia?"), null);
  check("laut terluas Asia -> eskalasi", deep("Laut apa yang terluas di Asia?"), null);
  check("samudra terluas dunia tetap Pasifik", deep("Samudra apa yang terluas di dunia?"), "Samudra Pasifik");
  check("laut terluas dunia tetap Pasifik", deep("Laut apa yang terluas di dunia?"), "Samudra Pasifik");
  check("samudra terkecil dunia tetap Arktik", deep("Samudra apa yang terkecil di dunia?"), "Samudra Arktik");

  // --- 4. Negation MCQ routing reaches local solver (full pipeline, localOnly) ---
  const neg1 = await tryLocalCerdasCermatFast("Manakah yang BUKAN negara di Eropa: Spanyol, Portugal, Yunani, atau Mesir?");
  check("routing negasi Mesir lokal", neg1?.answer ?? null, "Mesir");
  check("routing negasi Mesir engine LOCAL", neg1?.engine ?? null, "LOCAL");
  const neg2 = await tryLocalCerdasCermatFast("Manakah yang bukan logam: tembaga, aluminium, plastik, atau besi?");
  check("routing negasi plastik lokal", neg2?.answer ?? null, "Plastik");
  const neg3 = await tryLocalCerdasCermatFast("Manakah yang bukan negara di Afrika: Nigeria, Kenya, Ghana, atau Peru?");
  check("routing negasi Peru lokal", neg3?.answer ?? null, "Peru");
  const negAmb = await tryLocalCerdasCermatFast("Manakah yang bukan buah: mangga, wortel, bayam, atau apel?");
  check("routing negasi ambigu -> eskalasi (null lokal)", negAmb, null);
  const negUnknown = await tryLocalCerdasCermatFast("Manakah yang bukan negara di Asia: Thailand, Vietnam, Wakanda, atau Filipina?");
  check("routing negasi tak dikenal -> bukan opsi tebakan", (negUnknown?.answer ?? "").startsWith("TIDAK PASTI"), true);

  // --- 5a. Universal syllogism, predicate variations + traps ---
  check("silogisme punya", local("Semua burung punya sayap. Merpati adalah burung. Kesimpulan apa yang ditarik?"), "Merpati punya sayap");
  check("silogisme menyusui", local("Semua mamalia menyusui anaknya. Paus adalah mamalia. Kesimpulan apa yang ditarik?"), "Paus menyusui anaknya");
  check("silogisme hidup di air", local("Semua ikan hidup di air. Lele adalah ikan. Kesimpulan apa yang ditarik?"), "Lele hidup di air");
  check("silogisme adalah X", local("Semua mawar adalah bunga. Mawar merah adalah mawar. Kesimpulan apa yang ditarik?"), "Mawar merah adalah bunga");
  check("silogisme urutan terbalik", local("Kucing adalah mamalia. Semua mamalia bernapas dengan paru-paru. Kesimpulan apa yang ditarik?"), "Kucing bernapas dengan paru-paru");
  check("jebakan sebagian -> null", local("Sebagian burung bisa terbang. Penguin adalah burung. Kesimpulan apa yang ditarik?"), null);
  check("jebakan grup beda -> null", local("Semua burung punya sayap. Kelelawar adalah mamalia. Kesimpulan apa yang ditarik?"), null);
  check("jebakan tidak semua -> null", local("Tidak semua burung bisa terbang. Ayam adalah burung. Kesimpulan apa yang ditarik?"), null);

  // --- 5b. Price percent change ---
  check("harga naik persen kata", local("Harga Rp250.000 naik 12 persen. Berapa harga barunya?"), "Rp280.000");
  check("harga turun persen kata", local("Harga sebuah tas Rp400.000 turun 15 persen. Berapa harga sekarang?"), "Rp340.000");
  check("harga naik % simbol", local("Harga Rp100.000 naik 25%. Berapa harga barunya?"), "Rp125.000");
  check("diskon persen", local("Tas seharga Rp200.000 didiskon 10 persen. Berapa yang dibayar?"), "Rp180.000");
  check("harga ribu", local("Harga 500 ribu naik 10 persen, berapa harga barunya?"), "Rp550.000");
  check("jebakan dua persen beruntun -> null", local("Harga Rp100.000 naik 10 persen lalu turun 10 persen. Berapa harga barunya?"), null);
  check("jebakan bunga -> bukan solver ini", local("Tabungan Rp1.000.000 bunga 5 persen per tahun selama 2 tahun, berapa total tabungan?") === "Rp1.050.000", false);
  check("jebakan persen terbalik harga awal", local("Sebuah barang naik harga 20% menjadi Rp360.000. Berapa harga awalnya?"), "Rp300.000");
  check("jebakan persen terbalik harga semula", local("Setelah didiskon 25% harga sebuah tas menjadi Rp150.000. Berapa harga semula?"), "Rp200.000");
  check("negatif tanpa arah -> null", local("Harga Rp100.000 dengan pajak 11 persen. Berapa harga barunya?"), null);

  // --- 5c. Median / nilai tengah ---
  check("nilai tengah ganjil", local("Nilai tengah dari data 4, 8, 15, 16, 23 adalah berapa?"), "15");
  check("median genap", local("Median dari 3, 7, 9, 12 adalah berapa?"), "8");
  check("data di depan", local("Data 9, 3, 7, 5 nilai tengahnya berapa?"), "6");
  check("median desimal titik koma", local("Median dari 1,5; 2,5; 3,5 adalah berapa?"), "2,5");
  check("jebakan desimal koma ambigu -> null", local("Median dari 1,5, 2,5, 3,5 adalah berapa?"), null);
  check("jebakan rata-rata bukan median", local("Rata-rata dari 4, 8, 15, 16, 23 adalah berapa?"), "13.2");
  check("negatif median tanpa data -> null", local("Apa yang dimaksud dengan median?"), null);

  // --- 5d. Plane figures ---
  check("persegi panjang kali keliling", local("Persegi panjang 12 cm kali 5 cm. Berapa sentimeter kelilingnya?"), "34 cm");
  check("persegi panjang x luas", local("Persegi panjang 8 m x 3 m. Berapa luasnya?"), "24 m²");
  check("persegi sisi luas", local("Persegi dengan sisi 9 cm. Berapa luasnya?"), "81 cm²");
  check("persegi sisi keliling", local("Sebuah persegi sisinya 7 cm, berapa kelilingnya?"), "28 cm");
  check("segitiga alas tinggi", local("Segitiga alas 10 cm tinggi 6 cm. Berapa luasnya?"), "30 cm²");
  check("segitiga urutan terbalik", local("Segitiga dengan tinggi 8 cm dan alas 5 cm, berapa luasnya?"), "20 cm²");
  check("jajar genjang", local("Jajar genjang alas 9 cm tinggi 4 cm. Berapa luasnya?"), "36 cm²");
  check("trapesium", local("Trapesium dengan sisi sejajar 6 cm dan 10 cm serta tinggi 4 cm. Berapa luasnya?"), "32 cm²");
  check("belah ketupat diagonal", local("Belah ketupat dengan diagonal 8 cm dan 6 cm. Berapa luasnya?"), "24 cm²");
  check("jebakan luas+keliling sekaligus -> null", local("Persegi panjang 12 cm kali 5 cm. Berapa luas dan kelilingnya?"), null);
  check("jebakan tanpa dimensi -> null", local("Persegi panjang. Berapa luasnya?"), null);
  check("jebakan satuan beda -> null", local("Persegi panjang 12 cm kali 5 m. Berapa luasnya?"), null);
  check("jebakan biaya ubin -> null", local("Persegi panjang 4 m kali 3 m dipasangi ubin, berapa biaya luasnya?"), null);

  // --- Metrics probe: coverage vs accuracy vs false positives, latency ---
  const probe: Array<{ q: string; expected: string | null }> = [
    { q: "Semua reptil bertelur. Komodo adalah reptil. Kesimpulan apa yang ditarik?", expected: "Komodo bertelur" },
    { q: "Harga Rp80.000 naik 25 persen. Berapa harga barunya?", expected: "Rp100.000" },
    { q: "Nilai tengah dari data 2, 6, 10, 14, 18 adalah berapa?", expected: "10" },
    { q: "Persegi panjang 9 cm kali 4 cm. Berapa kelilingnya?", expected: "26 cm" },
    { q: "Ottawa terletak di provinsi apa?", expected: "Ontario" },
    { q: "Sebagian mamalia hidup di air. Paus adalah mamalia. Kesimpulan apa yang ditarik?", expected: null },
    { q: "Harga Rp100.000 naik 10 persen lalu naik lagi 10 persen. Berapa harga barunya?", expected: null },
    { q: "Laut apa yang terluas di Indonesia?", expected: null },
    { q: "Kota Xyzabc berada di provinsi apa?", expected: null },
    { q: "Persegi panjang 12 cm kali 5 cm. Berapa luas dan kelilingnya?", expected: null },
  ];
  let answered = 0, correct = 0, falsePositives = 0;
  const lat: number[] = [];
  for (const item of probe) {
    const t0 = performance.now();
    const ans = local(item.q) ?? deep(item.q);
    lat.push(performance.now() - t0);
    if (ans !== null) answered++;
    if (item.expected !== null && ans === item.expected) correct++;
    if (item.expected === null && ans !== null) falsePositives++;
  }
  lat.sort((a, b) => a - b);
  const avg = lat.reduce((a, b) => a + b, 0) / lat.length;
  const median = lat[Math.floor(lat.length / 2)];
  const p95 = lat[Math.min(lat.length - 1, Math.floor(lat.length * 0.95))];
  console.log(`\nProbe: coverage=${answered}/${probe.length} local-accuracy=${answered ? correct + "/" + answered : "-"} false-positives=${falsePositives} latency avg=${avg.toFixed(2)}ms median=${median.toFixed(2)}ms p95=${p95.toFixed(2)}ms`);
  check("probe false positives nol", falsePositives, 0);

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}
await main();
