import assert from "node:assert/strict";
import test from "node:test";
import { processCerdasCermatQuery } from "../server/aiEngine";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";

// Kunci tetap, terpisah dari hasil solver. null berarti wajib menahan jawaban.
// Browser boleh meneruskan dua soal pengetahuan umum ke server.
const cases: Array<[question: string, expected: string | null, allowFallback?: boolean]> = [
  ["17 + 26 = ?","43"],
  ["93 - 118 = ?","-25"],
  ["14 × 17 = ?","238"],
  ["252 : 12 = ?","21"],
  ["Berapa 35% dari 260?","91"],
  ["42 adalah berapa persen dari 168?","25%"],
  ["FPB dari 84 dan 126 adalah?","42"],
  ["KPK dari 14 dan 21 adalah?","42"],
  ["Rata-rata dari 11, 15, 22, 24 adalah?","18"],
  ["Median dari 11, 15, 22, 24 adalah?","18.5"],
  ["3/5 dari 145 adalah?","87"],
  ["Berapa hasil dari 7 + 3 × 8?","31"],
  ["1,75 km = ... m","1750 m"],
  ["7200 detik = ... jam","2 jam"],
  ["144 km/jam = ... m/s","40 m/s"],
  ["Luas persegi dengan sisi 17 cm adalah?","289 cm²"],
  ["Tas seharga Rp 360.000 diskon 15%. Berapa harga akhirnya?","Rp 306.000"],
  ["Harga beli Rp 150.000 dan dijual Rp 195.000. Berapa persen keuntungannya?","30%"],
  ["Mobil menempuh jarak 234 km dalam waktu 3 jam. Berapa kecepatannya?","78 km/jam"],
  ["Umur Dini 4 kali umur Sari. Jika jumlah umur mereka 65 tahun, berapa umur Sari?","13 tahun"],
  ["17 + 26 = ? A. 43% B. 43 C. 430","B. 43"],
  ["34 - 51 = ? A. 17 B. -17 C. 0","B. -17"],
  ["8 × 9 = ? A. 72² B. 720 C. 72","C. 72"],
  ["15% dari 640 adalah? A. 96 B. 96% C. 960","A. 96"],
  ["3/4 dari 148 adalah? A. 11 B. 111 C. 110","B. 111"],
  ["FPB dari 56 dan 98? A. 7 B. 14 C. 28","B. 14"],
  ["KPK dari 16 dan 24? A. 8 B. 24 C. 48","C. 48"],
  ["2,75 km = ... m A. 275 B. 2.750 C. 27.500","B. 2.750"],
  ["126 km/jam = ... m/s A. 35 B. 45 C. 126","A. 35"],
  ["30 + 7 = ? A. 37% B. 37²",null],
  ["12 + 4 = ? A. 16 cm B. 16 m",null],
  ["19 + 22 = ? A. 41 B. 41",null],
  ["Apa ibu kota Portugal?","Lisbon"],
  ["Apa ibu kota Vietnam?","Hanoi"],
  ["Apa lambang kimia tembaga?","Cu"],
  ["Apa nama planet terbesar di tata surya kita?","Jupiter",true],
  ["Siapa penulis novel Laskar Pelangi?","Andrea Hirata"],
  ["Apa ibu kota Italia? A. Milan B. Roma C. Napoli","B. Roma"],
  ["Planet merah adalah? A. Venus B. Mars C. Saturnus","B. Mars",true],
  ["Apa simbol kimia emas? A. Ag B. Au C. Fe","B. Au"],
  ["5/8 dari 216 adalah? A. 135 B. 130 C. 125","A. 135"],
  ["7/9 dari 189 adalah? A. 141 B. 147 C. 149","B. 147"],
  ["4,125 km = ... m A. 4.125 B. 412 C. 4.150","A. 4.125"],
  ["3,25 kg = ... g A. 325 B. 3.250 C. 32.500","B. 3.250"],
  ["9000 detik = ... jam A. 2 B. 2,5 C. 3","B. 2,5"],
  ["18 adalah berapa persen dari 72? A. 25 B. 25% C. 4%","B. 25%"],
  ["1/2 + 1/4 = ? A. 0,25 B. 0,75 C. 1","B. 0,75"],
  ["Rata-rata dari 4, 10, 22 adalah? A. 10 B. 12 C. 14","B. 12"],
  ["20% dari 235 adalah? A. 47% B. 47²",null],
  ["Apa ibu kota Kanada? A. Ottawa B. Toronto C. Vancouver","A. Ottawa"],
  ["Apa ibu kota Spanyol? A. Sevilla B. Madrid C. Barcelona","B. Madrid"],
  ["Apa lambang kimia natrium? A. N B. Ni C. Na","C. Na"],
  // Set validasi tambahan setelah perbaikan.
  ["28 × 13 = ?","364"],
  ["144 - 199 = ?","-55"],
  ["18% dari 450 adalah?","81"],
  ["FPB dari 117 dan 156 adalah?","39"],
  ["KPK dari 18 dan 27 adalah?","54"],
  ["Luas persegi dengan sisi 19 cm adalah?","361 cm²"],
  ["5/6 dari 174 adalah? A. 145 B. 140 C. 148","A. 145"],
  ["6,75 km = ... m A. 67.500 B. 675 C. 6.750","C. 6.750"],
  ["3/8 + 1/4 = ? A. 0,625 B. 0,375 C. 0,75","A. 0,625"],
  ["18 - 29 = ? A. 11 B. -11 C. 0","B. -11"],
  ["32 + 9 = ? A. 41% B. 41½",null],
  ["Apa ibu kota Thailand? A. Phuket B. Bangkok C. Chiang Mai","B. Bangkok"],
  ["Apa simbol kimia besi? A. Fe B. F C. Fr","A. Fe"],
  ["Apa ibu kota Norwegia?","Oslo"],
  ["4500 detik = ... jam A. 1,25 B. 1,5 C. 1,75","A. 1,25"],
  ["5 × 7 = ? A. 35 B. 35",null],
];

test("P1: akurasi dan konsistensi AUTO lokal tanpa panggilan provider", async () => {
  for (const [question, expected, allowFallback] of cases) {
    const browser = tryInstantClientSolve(question, "AUTO")?.answer ?? null;
    const result = await processCerdasCermatQuery({ question, mode: "AUTO", localOnly: true });
    const server = result.answer === "TIDAK PASTI" ? null : result.answer;
    assert.equal(server, expected, "server: " + question);
    if (browser !== null || !allowFallback) assert.equal(browser, expected, "browser: " + question);
    assert.equal(browser ?? server, expected, "AUTO: " + question);
  }
});
