/** v1.4.62: angka di dalam soal bukan otomatis hitungan, dan jawaban yang tertulis di pilihan tidak ditolak. */
import assert from "node:assert/strict";
import { verifyAnswerContract } from "../server/answerVerifier";
import { solveDeterministicMath } from "../server/localMath";
import { parseUniversalQuestionIR } from "../server/universalQuestionParser";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";
import { solveMath } from "../src/utils/mathSolver";

// Angka hanya keterangan: server dan browser tidak boleh menjawab dengan angka itu.
const MENTIONS = [
  "Siapa tokoh yang mengusulkan 2/3 anggota MPR harus hadir?",
  "Kota mana yang curah hujannya kurang dari 1/25 curah hujan tahunan?",
  "Which cities have a savanna climate with less than 1/25 of the total annual precipitation?",
  "Peta berskala 1:200.000 termasuk jenis peta apa?",
  "Skor pertandingan: 2-1. Siapa pemenangnya?",
  "Komet apa yang tampak dari bumi setiap 75-76 tahun sekali?",
  "Tangki terisi 2/5 bagian. Setelah ditambah 240 liter, tangki terisi 4/5 bagian. Berapa kapasitasnya?",
  "Siapa pencetak gol terbanyak Liga Champions musim 2049/2050?",
];
for (const q of MENTIONS) {
  assert.equal(solveDeterministicMath(q)?.extractedExpression, undefined, `server: ${q}`);
  assert.equal(solveMath(q)?.extractedExpression, undefined, `browser: ${q}`);
}

// Hitungan yang baru terbaca sebagian lebih baik diserahkan ke AI daripada dijawab salah.
for (const q of ["Berapakah hasil dari 100 dibagi 4 dikalikan 5?", "Berapakah nilai dari 3 faktorial (3!) ditambah 4 faktorial (4!)?"]) {
  const got = solveDeterministicMath(q)?.answer;
  assert.ok(got === undefined || got === "125" || got === "30", `${q} -> ${got}`);
}

// Hitungan sungguhan tetap dijawab lokal.
const CALCULATIONS: Array<[string, string]> = [
  ["Sederhanakan 4/8", "1/2"], ["Bentuk paling sederhana dari 12/18 adalah", "2/3"], ["1/2 + 1/4", "3/4"],
  ["Berapa hasil dari 1/2 + 1/4?", "3/4"], ["Hitunglah: 25 x 4", "100"], ["25 x 4 = ?", "100"],
  ["SOAL NO 5 GAES: Berapakah 12 dikali 12? gaskeun jawab", "144"], ["Berapa akar kuadrat dari 81?", "9"],
  ["Berapa 15% dari 200?", "30"], ["Berapa nilai 5!?", "120"], ["2 + 2 sama dengan berapa?", "4"], ["Brp hsil dr 15 x 6?", "90"],
];
for (const [q, expected] of CALCULATIONS) assert.equal(solveDeterministicMath(q)?.answer, expected, q);
assert.equal(tryInstantClientSolve("Berapa 2/3 dari 90?", "AUTO")?.answer, "60"); // dijawab browser

// Pilihan ganda: hasil harus salah satu pilihan, dan "4" bukan "40".
assert.equal(solveDeterministicMath("Berapa hasil 2 + 2?\nA. 40\nB. 4\nC. 6")?.answer, "B. 4");
assert.equal(solveDeterministicMath("Berapa hasil 2 + 2?\nA. 40\nB. 5\nC. 6"), null);
assert.equal(solveDeterministicMath("Berapa hasil 100 x 10?\nA. 100\nB. 1.000\nC. 10.000")?.answer, "B. 1.000");

// Kontrak jawaban: kata "kuadrat" di pilihan lain tidak membuat jawabannya wajib angka.
const kepler = "Berikut ini yang bukan Hukum Kepler adalah ...\nA. Kuadrat periode planet sebanding dengan pangkat tiga jaraknya\nB. Garis planet ke matahari menyapu luas yang sama\nC. Lintasan planet berbentuk elips\nD. Gravitasi memengaruhi gerakan benda angkasa";
const contract = (a: string, q: string) => verifyAnswerContract(a, parseUniversalQuestionIR(q), 95).isValid;
for (const a of ["D. Gravitasi memengaruhi gerakan benda angkasa", "Gravitasi memengaruhi gerakan benda angkasa", "D"]) assert.ok(contract(a, kepler), a);
assert.ok(contract("C. Tidak dapat ditentukan", "Berapa jumlah siswa di kelas itu?\nA. 20\nB. 30\nC. Tidak dapat ditentukan"));
// Di luar pilihan dan pada soal isian, tuntutan angka tetap berlaku.
assert.ok(!contract("Jakarta", "Berapa jumlah siswa di kelas itu?\nA. 20\nB. 30\nC. 40"));
assert.ok(!contract("Jakarta", "Berapa jumlah provinsi di Indonesia?"));

console.log("ALL v1.4.62 REGRESSION TESTS PASSED");
