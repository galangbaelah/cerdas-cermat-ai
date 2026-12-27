/**
 * Tests for v1.2.9 round-10 fixes (v1.2.8 cycle root causes).
 * Pure local tests, no paid API calls. Every fix: phrasing variations,
 * varied names/numbers/objects/contexts, trap lookalikes with different
 * answers, and out-of-pattern negatives that must escalate (null).
 * Run: npm run test:round10-fix
 */
import { solveLocalMath } from "../server/localMath";
import { solveLocalGeneralKnowledge, solveNegationMembership } from "../server/localGeneralKnowledge";
import { tryLocalCerdasCermatFast } from "../server/aiEngine";
import { processDeepReasoningGraph } from "../server/deepReasoningGraph";
import { parseUniversalQuestionIR } from "../server/universalQuestionParser";

let passed = 0; let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++; else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const local = (q: string) => solveLocalMath(q)?.answer ?? solveLocalGeneralKnowledge(q)?.answer ?? null;
const deep = (q: string) => processDeepReasoningGraph(q, parseUniversalQuestionIR(q))?.answer ?? null;
const neg = (q: string) => solveNegationMembership(q)?.answer ?? null;

async function main() {
  // --- 1. Country aliases + adjectival continent ("negara Afrika") ---
  check("negasi negara Afrika tanpa di", neg("Manakah yang bukan negara Afrika: Nigeria, Etiopia, Angola, atau Chili?"), "Chili");
  check("negasi alias Ethiopia", neg("Manakah yang bukan negara di Afrika: Nigeria, Ethiopia, Angola, atau Chili?"), "Chili");
  check("negasi alias Chile+Morocco", neg("Manakah yang bukan negara Afrika: Kenya, Morocco, Ghana, atau Chile?"), "Chile");
  check("negasi alias Brazil/Egypt", neg("Manakah yang bukan negara Amerika Selatan: Peru, Brazil, Argentina, atau Egypt?"), "Egypt");
  check("negasi negara Eropa adjektival", neg("Manakah yang bukan negara Eropa: Spanyol, Portugal, Yunani, atau Mesir?"), "Mesir");
  check("negasi alias Japan/Thailand", neg("Manakah yang bukan negara Asia: Japan, Thailand, Vietnam, atau Peru?"), "Peru");
  check("negasi alias South Korea", neg("Manakah yang bukan negara di Asia: South Korea, Jepang, Tiongkok, atau Angola?"), "Angola");
  check("jebakan dua outlier -> null", neg("Manakah yang bukan negara Afrika: Nigeria, Kenya, Chili, atau Peru?"), null);
  check("jebakan negara tak dikenal -> null", neg("Manakah yang bukan negara Afrika: Nigeria, Kenya, Wakanda, atau Chili?"), null);
  check("jebakan semua anggota -> null", neg("Manakah yang bukan negara Afrika: Nigeria, Kenya, Ghana, atau Angola?"), null);
  check("jebakan transkontinental Mesir di Afrika -> null", neg("Manakah yang bukan negara Afrika: Nigeria, Kenya, Mesir, atau Ghana?"), null);
  const negFull = await tryLocalCerdasCermatFast("Manakah yang bukan negara Afrika: Nigeria, Etiopia, Angola, atau Chili?");
  check("routing negasi adjektival lokal", negFull?.answer ?? null, "Chili");
  check("routing negasi adjektival engine LOCAL", negFull?.engine ?? null, "LOCAL");

  // --- 2. Multi-hop graph: capital/landmark -> language/currency/continent ---
  check("Lisboa bahasa", deep("Bahasa resmi apa di negara beribu kota Lisboa?"), "Bahasa Portugis");
  check("Lisbon bahasa", deep("Bahasa resmi apa di negara beribu kota Lisbon?"), "Bahasa Portugis");
  check("Lisboa mata uang", deep("Apa mata uang negara beribu kota Lisboa?"), "Euro");
  check("Lisboa benua", deep("Negara yang ibu kotanya Lisboa terletak di benua apa?"), "Eropa");
  check("Quito bahasa (held-out)", deep("Bahasa resmi apa di negara beribu kota Quito?"), "Bahasa Spanyol");
  check("Accra mata uang (held-out)", deep("Apa mata uang negara beribu kota Accra?"), "Cedi");
  check("Opera Sydney mata uang", deep("Mata uang resmi apa di negara tempat Opera Sydney berada?"), "Dolar Australia");
  check("Sydney Opera House mata uang", deep("Mata uang apa yang dipakai di negara tempat Sydney Opera House berada?"), "Dolar Australia");
  check("Menara Petronas mata uang (held-out)", deep("Mata uang apa yang dipakai di negara tempat Menara Petronas berada?"), "Ringgit");
  check("Golden Gate benua (held-out)", deep("Di benua apa negara tempat Jembatan Golden Gate berada?"), "Amerika Utara");
  check("Stonehenge mata uang (held-out)", deep("Mata uang apa yang dipakai di negara tempat Stonehenge berada?"), "Pound Sterling");
  check("negatif ibu kota tak dikenal", deep("Bahasa resmi apa di negara beribu kota Xyzabc?"), null);
  check("negatif landmark tak dikenal", deep("Mata uang apa yang dipakai di negara tempat Menara Xyzabc berada?"), null);

  // --- 3. Planet-landing answerability verb variations ---
  const venus = await tryLocalCerdasCermatFast("Tahun berapa astronaut pertama menginjak Venus?");
  check("menginjak Venus TIDAK PASTI lokal", (venus?.answer ?? "").startsWith("TIDAK PASTI"), true);
  const marsVisit = await tryLocalCerdasCermatFast("Kapan manusia pertama kali mengunjungi planet Mars?");
  check("mengunjungi Mars TIDAK PASTI lokal", (marsVisit?.answer ?? "").startsWith("TIDAK PASTI"), true);
  const jupiterPassive = await tryLocalCerdasCermatFast("Planet Jupiter pertama kali diinjak manusia pada tahun berapa?");
  check("pasif Jupiter TIDAK PASTI lokal", (jupiterPassive?.answer ?? "").startsWith("TIDAK PASTI"), true);
  const rover = await tryLocalCerdasCermatFast("Tahun berapa wahana pertama mendarat di Mars?");
  check("jebakan wahana bukan TIDAK PASTI planet", (rover?.answer ?? "").includes("Kontradiksi fakta"), false);
  const moon = await tryLocalCerdasCermatFast("Tahun berapa astronaut pertama menginjak Bulan?");
  check("jebakan Bulan bukan TIDAK PASTI planet", (moon?.answer ?? "").includes("Kontradiksi fakta"), false);

  // --- 4. Peak heights: gate phrasing + wider bank ---
  check("ketinggian dalam meter", deep("Berapa ketinggian Gunung Huascaran dalam meter?"), "6768 m");
  check("ketinggian gunung itu resolved", deep("Ketinggian Gunung Huascaran berapa meter? (Objek: Gunung Huascaran)"), "6768 m");
  check("Chimborazo tinggi", deep("Berapa ketinggian Gunung Chimborazo dalam meter?"), "6263 m");
  check("Sajama tinggi", deep("Gunung Sajama tingginya berapa meter?"), "6542 m");
  check("Olympus tinggi", deep("Berapa meter tinggi Gunung Olympus?"), "2917 m");
  check("Ekuador puncak tertinggi", deep("Gunung apa yang tertinggi di Ekuador?"), "Gunung Chimborazo");
  check("Bolivia puncak tertinggi", deep("Sebutkan puncak tertinggi negara Bolivia!"), "Gunung Sajama");
  check("Portugal puncak tertinggi", deep("Gunung tertinggi di Portugal disebut apa?"), "Serra da Estrela");
  check("negatif puncak tak dikenal", deep("Berapa ketinggian Gunung Xyzabc dalam meter?"), null);
  check("jebakan panjang sungai bukan tinggi puncak", deep("Berapa meter panjang Sungai Kapuas?") === "6768 m", false);

  // --- 5a. Organ / chlorophyll / culture bank + routing ---
  const heart = await tryLocalCerdasCermatFast("Organ tubuh apa yang memompa darah?");
  check("routing jantung lokal", heart?.answer ?? null, "Jantung");
  check("routing jantung engine LOCAL", heart?.engine ?? null, "LOCAL");
  check("organ pertukaran gas", local("Organ apa yang berfungsi untuk pertukaran gas?"), "Paru-paru");
  check("organ menetralkan racun", local("Organ tubuh apa yang menetralkan racun?"), "Hati");
  check("organ mencerna makanan", local("Organ apa yang mencerna makanan?"), "Lambung");
  check("klorofil redaksi membuat hijau", local("Zat apa yang membuat daun berwarna hijau?"), "Klorofil");
  check("klorofil pigmen hijau", local("Pigmen hijau pada daun disebut apa?"), "Klorofil");
  check("wayang kulit asal", local("Wayang kulit berasal dari daerah mana?"), "Jawa");
  check("wayang golek asal", local("Wayang golek berasal dari daerah mana?"), "Sunda (Jawa Barat)");
  check("angklung asal", local("Angklung berasal dari daerah mana?"), "Sunda (Jawa Barat)");
  check("jebakan wayang kulit bahan -> bukan Jawa", local("Wayang kulit terbuat dari bahan apa?") === "Jawa", false);
  check("jebakan organ negasi -> null", local("Organ apa yang bukan memompa darah?"), null);

  // --- 5b. Triangle spelled square unit ---
  check("segitiga sentimeter persegi", local("Segitiga alas 10 cm tinggi 6 cm. Berapa sentimeter persegi luasnya?"), "30 cm persegi");
  check("segitiga meter persegi", local("Segitiga dengan alas 8 m dan tinggi 5 m. Berapa meter persegi luasnya?"), "20 m persegi");
  check("jajar genjang sentimeter persegi", local("Jajar genjang alas 9 cm tinggi 4 cm. Berapa sentimeter persegi luasnya?"), "36 cm persegi");
  check("persegi tetap jalan", local("Persegi dengan sisi 9 cm. Berapa sentimeter persegi luasnya?"), "81 cm persegi");
  check("persegi panjang meter persegi", local("Persegi panjang 8 m kali 3 m. Berapa meter persegi luasnya?"), "24 m persegi");
  check("jebakan segitiga tanpa tinggi -> null", local("Segitiga alas 10 cm. Berapa sentimeter persegi luasnya?"), null);
  check("jebakan segitiga keliling tanpa sisi -> null", local("Segitiga alas 10 cm tinggi 6 cm. Berapa kelilingnya?"), null);

  // --- Metrics probe: coverage vs accuracy vs false positives, latency ---
  const probe: Array<{ q: string; expected: string | null }> = [
    { q: "Manakah yang bukan negara Afrika: Ghana, Angola, Kenya, atau Peru?", expected: "Peru" },
    { q: "Bahasa resmi apa di negara beribu kota Montevideo?", expected: "Bahasa Spanyol" },
    { q: "Mata uang apa yang dipakai di negara tempat Sagrada Familia berada?", expected: "Euro" },
    { q: "Berapa ketinggian Gunung Cotopaxi dalam meter?", expected: "5897 m" },
    { q: "Segitiga alas 12 cm tinggi 7 cm. Berapa sentimeter persegi luasnya?", expected: "42 cm persegi" },
    { q: "Manakah yang bukan negara Afrika: Nigeria, Kenya, Chili, atau Peru?", expected: null },
    { q: "Bahasa resmi apa di negara beribu kota Xyzabc?", expected: null },
    { q: "Berapa ketinggian Gunung Xyzabc dalam meter?", expected: null },
    { q: "Wayang kulit terbuat dari bahan apa?", expected: null },
    { q: "Segitiga alas 10 cm. Berapa sentimeter persegi luasnya?", expected: null },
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
