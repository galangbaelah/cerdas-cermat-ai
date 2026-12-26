// Round29: akar kegagalan fresh21 v1.4.36.
// 1) Kuadrat dibaca solver linear dari ekor "- 7x + 12 = 0" -> -1.7143.
// 2) Parameter "jika g = 10 m/s²" dibaca persamaan linear -> jawaban "10",
//    padahal targetnya energi potensial.
// 3) "vitamin apa" mengandung substring "vitamin a" -> cabang vitamin A
//    menjawab penyakit rabun senja untuk soal skorbut (target tertukar).
// 4) Headline "Tidak Dapat Dipastikan" bertentangan dengan penjelasan yang
//    menyebut satu tahun konkret untuk soal "tahun berapa".
import { solveBrowserWordMath } from "../src/utils/browserWordMath";
import { solveLocalGeneralKnowledge } from "../server/localGeneralKnowledge";
import { guardAnswerReliability } from "../server/answerReliabilityAndValidator";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
let pass = 0, fail = 0;
const check = (n: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) pass++;
  else { fail++; console.log("FAIL", n, "got", got, "want", want); }
};
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);

const wm = (q: string) => solveBrowserWordMath(q)?.answer ?? null;
// Kuadrat: reproduksi + variasi held-out (angka, target, redaksi)
check("kuadrat akar terbesar", wm("Akar terbesar dari persamaan x² − 7x + 12 = 0 adalah berapa?"), "4");
check("kuadrat akar terkecil", wm("Akar terkecil dari persamaan x² - 5x + 6 = 0 adalah berapa?"), "2");
check("kuadrat koefisien a", wm("Akar terbesar dari 2x² - 8x + 6 = 0 adalah berapa?"), "3");
check("kuadrat x^2", wm("Berapakah akar-akar persamaan x^2 - 9 = 0?"), "-3 dan 3");
check("kuadrat jumlah akar", wm("Jumlah akar-akar persamaan x² - 7x + 12 = 0 adalah berapa?"), "7");
check("kuadrat hasil kali akar", wm("Hasil kali akar-akar persamaan x² - 7x + 12 = 0 adalah berapa?"), "12");
check("kuadrat akar kembar", wm("Akar terbesar dari x² - 6x + 9 = 0 adalah berapa?"), "3");
// Penolakan: diskriminan negatif dan kuadrat tanpa target akar tidak ditebak
check("kuadrat tanpa akar real ditolak", wm("Akar terbesar dari x² + 4 = 0 adalah berapa?"), null);
check("linear biasa tetap", wm("Jika 3x + 5 = 20, berapakah nilai x?"), "5");

// Energi: reproduksi + variasi held-out
check("energi potensial", wm("Benda bermassa 5 kg berada 4 m di atas tanah. Jika g = 10 m/s², berapakah energi potensial gravitasinya?"), "200 joule");
check("energi potensial variasi", wm("Benda bermassa 2 kg berada pada ketinggian 15 m. Jika g = 10 m/s², berapakah energi potensialnya?"), "300 joule");
check("energi kinetik", wm("Benda bermassa 4 kg bergerak dengan kecepatan 5 m/s. Berapakah energi kinetiknya?"), "50 joule");
check("energi kinetik variasi", wm("Sebuah benda bermassa 10 kg mempunyai kecepatan 2 m/s, energi kinetiknya berapa?"), "20 joule");
// Penolakan: parameter g saja tanpa target energi tidak dijawab "10"
check("parameter g bukan jawaban", wm("Benda bermassa 5 kg berada 4 m di atas tanah. Jika g = 10 m/s², berapakah gaya beratnya?"), null);

// Vitamin: target vitamin vs penyakit, variasi held-out
const know = (q: string) => solveLocalGeneralKnowledge(q)?.answer ?? null;
check("vitamin skorbut", know("Kekurangan vitamin apa yang menyebabkan penyakit skorbut?"), "Vitamin C");
check("vitamin rabun senja", know("Kekurangan vitamin apa yang menyebabkan rabun senja?"), "Vitamin A");
check("vitamin beri-beri", know("Defisiensi vitamin apa yang menyebabkan beri-beri?"), "Vitamin B1");
check("penyakit vitamin C", know("Kekurangan vitamin C menyebabkan penyakit apa?"), "Skorbut (Scurvy)");
check("penyakit vitamin A", know("Kekurangan vitamin A menyebabkan gangguan apa?"), "Rabun Senja (Hemeralopi)");
check("penyakit vitamin D", know("Kekurangan vitamin D pada anak menyebabkan apa?"), "Rakhitis");

// Headline tidak pasti vs penjelasan satu tahun
const guard = (q: string, a: string, e: string) =>
  guardAnswerReliability({ question: q, answer: a, explanation: e, engine: "GEMINI" as never }).finalAnswer;
check("tahun penjelasan dipromosikan",
  guard("Kerajaan Majapahit didirikan oleh Raden Wijaya pada tahun berapa?", "Tidak Dapat Dipastikan",
    "Kerajaan Majapahit didirikan oleh Raden Wijaya pada tahun 1293."), "1293");
check("tahun variasi dipromosikan",
  guard("Kota itu didirikan pada tahun berapa?", "Tidak Dapat Dipastikan",
    "Kota itu didirikan pada tahun 1619 oleh penguasa setempat."), "1619");
// Penolakan: dua tahun / hedging / bukan soal tahun -> headline tetap
check("dua tahun tidak dipromosikan",
  guard("Peristiwa itu terjadi pada tahun berapa?", "Tidak Dapat Dipastikan",
    "Peristiwa itu mungkin terjadi pada tahun 1619 atau 1620."), "Tidak Dapat Dipastikan");
check("bukan soal tahun tidak dipromosikan",
  guard("Siapa pendiri kota itu?", "Tidak Dapat Dipastikan",
    "Kota itu didirikan pada tahun 1619."), "Tidak Dapat Dipastikan");

console.log(`round29: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
