/**
 * Tests for the v1.2.7 round-8 local-coverage fixes (audit 2026-12-14).
 * Pure local unit tests: no paid AI API calls.
 *
 * Method (per user requirements):
 * - Every fixed solver is tested with several phrasing variations, including
 *   held-out phrasings that were not used while developing the patterns.
 * - Negative tests prove no false positives: similar-looking questions that
 *   must NOT be answered locally (ambiguous, unknown, or missing structure)
 *   have to return null / escalate.
 * - A metrics block reports local coverage, local accuracy, overall
 *   accuracy and latency separately, measured on this probe set only.
 * Run: npm run test:round8-fix
 */
import { solveLocalMath } from "../server/localMath";
import { evaluateAnswerability } from "../server/answerabilityEngine";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = actual === expected;
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
const local = (q: string) => solveLocalMath(q)?.answer ?? null;
const enforced = (q: string) => evaluateAnswerability({ question: q }).enforcedAnswer ?? null;

// --- 1a. Verb synonyms, structural subject+verb+object ---
check("membawa oksigen", local("Sel darah apa yang membawa oksigen?"), "Sel darah merah (eritrosit)");
check("mengangkut oksigen (lama)", local("Sel darah apa yang mengangkut oksigen?"), "Sel darah merah (eritrosit)");
check("bertugas mengedarkan", local("Sel darah yang bertugas mengedarkan oksigen ke seluruh tubuh disebut apa?"), "Sel darah merah (eritrosit)");
check("held-out: komponen darah", local("Komponen darah apa yang mengangkut oksigen?"), "Sel darah merah (eritrosit)");
check("held-out: memfiltrasi darah", local("Organ tubuh apa yang memfiltrasi darah?"), "Ginjal");
check("membuat hormon insulin", local("Organ apa yang membuat hormon insulin?"), "Pankreas");
check("negatif: melawan kuman bukan pola oksigen", local("Sel darah apa yang berperan melawan kuman penyakit?"), null);
check("negatif: mengalirkan darah ambigu", local("Organ apa yang mengalirkan darah ke seluruh tubuh?"), null);

// --- 1b. -nya suffix + word numbers in distance = speed x time ---
check("jaraknya (sufiks -nya)", local("Kereta melaju 90 km per jam selama 2,5 jam. Berapa kilometer jaraknya?"), "225 km");
check("angka kata kecepatan+waktu", local("Bus bergerak dengan kecepatan enam puluh km per jam selama tiga jam. Berapa jarak tempuhnya?"), "180 km");
check("held-out: pelari menit", local("Seorang pelari berlari 12 km per jam selama 30 menit, jarak yang ditempuhnya berapa?"), "6 km");
check("held-out: dua jam kata", local("Mobil melaju 80 km/jam selama dua jam, berapa kilometer jarak yang ditempuh?"), "160 km");
check("negatif: tanpa waktu tempuh", local("Kereta melaju 90 km per jam. Berapa jaraknya ke stasiun berikutnya?"), null);
check("negatif: jarak antarkota faktual", local("Jarak Jakarta ke Bandung berapa kilometer?"), null);

// --- 1c. Word numbers in unit conversion ---
check("satu kuintal", local("Satu kuintal sama dengan berapa kilogram?"), "100 kg");
check("dua lusin", local("Dua lusin sama dengan berapa buah?"), "24 buah");
check("tiga windu", local("Tiga windu sama dengan berapa tahun?"), "24 tahun");
check("held-out: lima kuintal", local("Lima kuintal berapa kilogram?"), "500 kg");
check("held-out: berapa menit dalam dua jam", local("Berapa menit dalam dua jam?"), "120 menit");
check("held-out: dua puluh lima kg", local("Dua puluh lima kilogram sama dengan berapa gram?"), "25.000 gram");
check("digit tetap jalan", local("1 kuintal sama dengan berapa kilogram?"), "100 kg");
check("negatif: harga bukan konversi", local("Berapa harga satu kilogram beras?"), null);

// --- 2. Sequence x*a+b + continuation phrasings ---
check("x2+1 dilanjutkan", local("Pola 2, 5, 11, 23, 47 dilanjutkan bilangan apa?"), "95");
check("x2+1 barisan", local("Barisan 3, 7, 15, 31 dilanjutkan suku berikutnya berapa?"), "63");
check("x2+2 suku selanjutnya", local("Pola bilangan 1, 4, 10, 22, 46, suku selanjutnya adalah?"), "94");
check("held-out: deret diteruskan", local("Deret 5, 11, 23, 47 diteruskan menjadi bilangan apa?"), "95");
check("held-out: tanpa kata pola", local("2, 6, 14, 30 dilanjutkan dengan bilangan apa?"), "62");
check("x3+1", local("Pola 1, 4, 13, 40 dilanjutkan berapa?"), "121");
check("x2-1", local("Pola 10, 19, 37, 73 dilanjutkan bilangan apa?"), "145");
check("kuadratik lama tetap", local("Pola 4, 9, 16, 25 dilanjutkan bilangan apa?"), "36");
check("negatif: pola rusak satu suku", local("Pola 2, 5, 11, 23, 48 dilanjutkan bilangan apa?"), null);
check("negatif: daftar tanpa pola konsisten", local("Harga saham 100, 120, 110, 130 dilanjutkan berapa?"), null);

// --- 3. Planet-landing answerability, generalised ---
check("Jupiter", (enforced("Kapan manusia pertama kali mendarat di planet Jupiter?") ?? "").startsWith("TIDAK PASTI"), true);
check("Mars tetap", (enforced("Kapan manusia pertama kali mendarat di planet Mars?") ?? "").startsWith("TIDAK PASTI"), true);
check("held-out: astronaut Venus", (enforced("Siapa astronaut pertama yang menginjakkan kaki di planet Venus?") ?? "").startsWith("TIDAK PASTI"), true);
check("held-out: orang pertama Saturnus", (enforced("Kapan orang pertama tiba di Saturnus?") ?? "").startsWith("TIDAK PASTI"), true);
check("negatif: Bulan sudah didarati", enforced("Kapan manusia pertama kali mendarat di Bulan?"), null);
check("negatif: wahana tanpa awak", enforced("Wahana apa yang pertama kali mendarat di Mars?"), null);
check("negatif: rover Mars", enforced("Rover apa yang mendarat di planet Mars?"), null);

// --- 4. Negation/membership MCQ, exactly-one gate ---
check("bukan buah", local("Manakah yang bukan buah: mangga, pisang, wortel, atau apel?"), "Wortel");
check("bukan negara Asia", local("Manakah yang BUKAN negara di Asia: Thailand, Vietnam, Filipina, atau Brasil?"), "Brasil");
check("bukan negara Eropa", local("Manakah yang BUKAN negara di Eropa: Spanyol, Portugal, Yunani, atau Mesir?"), "Mesir");
check("bukan logam", local("Manakah yang bukan logam: tembaga, aluminium, plastik, atau besi?"), "Plastik");
check("bukan burung (kelelawar mamalia)", local("Manakah yang bukan burung: ayam, bebek, kelelawar, atau elang?"), "Kelelawar");
check("bukan ikan (paus mamalia)", local("Manakah yang bukan ikan: lele, nila, paus, atau tuna?"), "Paus");
check("bukan planet (bulan satelit)", local("Manakah yang bukan planet: Mars, Venus, Bulan, atau Jupiter?"), "Bulan");
check("held-out: di antara ... bukan logam", local("Di antara besi, tembaga, plastik, dan aluminium, manakah yang bukan logam?"), "Plastik");
check("held-out: tidak termasuk sayuran", local("Berikut ini yang tidak termasuk kelompok sayuran adalah: bayam, kangkung, mangga, atau sawi?"), "Mangga");
check("held-out: merupakan mamalia (positif)", local("Manakah yang merupakan mamalia: ayam, sapi, bebek, atau elang?"), "Sapi");
check("negatif: dua outlier", local("Manakah yang bukan buah: mangga, wortel, bayam, atau apel?"), null);
check("negatif: opsi tak dikenal", local("Manakah yang bukan buah: mangga, pisang, durian belanda, atau apel?"), null);
check("negatif: tomat ambigu sengaja absen", local("Manakah yang bukan buah: mangga, tomat, pisang, atau apel?"), null);
check("negatif: semua anggota", local("Manakah yang bukan buah: mangga, pisang, apel, atau jeruk?"), null);
check("negatif: negara tak dikenal", local("Manakah yang bukan negara di Asia: Thailand, Vietnam, Wakanda, atau Filipina?"), null);
check("negatif: transkontinental nol outlier", local("Manakah yang bukan negara di Asia: Thailand, Turki, Vietnam, atau Mesir?"), null);

// --- Metrics probe (this set only; escalated = not answered locally) ---
const probe: Array<{ q: string; expected: string | null }> = [
  { q: "Sel darah apa yang membawa oksigen?", expected: "Sel darah merah (eritrosit)" },
  { q: "Komponen darah apa yang mengedarkan oksigen?", expected: "Sel darah merah (eritrosit)" },
  { q: "Kereta melaju 72 km per jam selama 1,5 jam. Berapa kilometer jaraknya?", expected: "108 km" },
  { q: "Sepeda bergerak 15 km per jam selama dua jam. Berapa jarak tempuhnya?", expected: "30 km" },
  { q: "Dua kuintal sama dengan berapa kilogram?", expected: "200 kg" },
  { q: "Berapa buah dalam tiga lusin?", expected: "36 buah" },
  { q: "Pola 4, 9, 19, 39 dilanjutkan bilangan apa?", expected: "79" },
  { q: "Barisan 2, 7, 22, 67 diteruskan menjadi bilangan apa?", expected: "202" },
  { q: "Manakah yang bukan warna: merah, biru, meja, atau hijau?", expected: "Meja" },
  { q: "Manakah yang bukan negara di Afrika: Nigeria, Kenya, Ghana, atau Peru?", expected: "Peru" },
  { q: "Manakah yang bukan hewan: kucing, anjing, mawar, atau kambing?", expected: "Mawar" },
  { q: "Manakah yang bukan serangga: lebah, semut, laba-laba, atau belalang?", expected: null },
  { q: "Sel darah apa yang berperan melawan kuman penyakit?", expected: null },
  { q: "Pola 3, 8, 18, 38, 79 dilanjutkan bilangan apa?", expected: null },
  { q: "Manakah yang bukan buah: mangga, wortel, bayam, atau apel?", expected: null },
  { q: "Berapa harga satu kilogram gula?", expected: null },
];
let answered = 0;
let correct = 0;
let falsePositives = 0;
const latencies: number[] = [];
for (const item of probe) {
  const t0 = performance.now();
  const answer = local(item.q);
  latencies.push(performance.now() - t0);
  if (answer !== null) answered++;
  if (item.expected !== null && answer === item.expected) correct++;
  if (item.expected === null && answer !== null) falsePositives++;
}
const answerable = probe.filter((i) => i.expected !== null).length;
const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
console.log(`METRICS probe=${probe.length} answerable=${answerable}`);
console.log(`METRICS local_coverage=${answered}/${probe.length} (${((answered / probe.length) * 100).toFixed(1)}%)`);
console.log(`METRICS local_accuracy=${correct}/${answered} (${answered ? ((correct / answered) * 100).toFixed(1) : "-"}%)`);
console.log(`METRICS overall_accuracy_local_only=${correct}/${answerable} (${((correct / answerable) * 100).toFixed(1)}% dari yang seharusnya bisa lokal; sisanya eskalasi ke AI)`);
console.log(`METRICS false_positives=${falsePositives}`);
console.log(`METRICS avg_latency_ms=${avgLatency.toFixed(2)}`);
check("probe: tidak ada false positive", falsePositives, 0);
check("probe: semua yang bisa lokal terjawab benar", correct, answerable);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
