import assert from "node:assert/strict";
import test from "node:test";
import { solveLocalMath } from "../server/localMath";
import { solveBrowserWordMath } from "../src/utils/browserWordMath";
import {
  extractMultipleChoice,
  solveSharedAgeRatioAndLinear,
  solveSharedBasicStatistics,
  solveSharedCoreMath,
  solveSharedDiscount,
  solveSharedFpbKpk,
  solveSharedSequentialNumberPuzzle,
} from "../shared/math";

test("discount parity: forward, reverse, savings-only, and stacked across shared/server/browser", () => {
  const forward = "Sebuah baju harga awalnya Rp200.000 mendapat diskon 25%. Berapa harga yang harus dibayar?";
  assert.equal(solveSharedDiscount(forward)?.answer, "Rp 150.000");
  assert.equal(solveBrowserWordMath(forward)?.answer, "Rp 150.000");
  assert.match(solveLocalMath(forward)?.answer ?? "", /150\.000/);

  const reverse = "Harga setelah diskon 25% adalah Rp 150.000. Berapa harga awalnya?";
  assert.equal(solveSharedDiscount(reverse)?.answer, "Rp 200.000");
  assert.equal(solveBrowserWordMath(reverse)?.answer, "Rp 200.000");
  assert.equal(solveLocalMath(reverse)?.answer, "Rp 200.000");

  const savings = "Sepatu seharga Rp 200.000 diskon 25%. Berapa besar potongan?";
  assert.equal(solveSharedDiscount(savings)?.answer, "Rp 50.000");
  assert.equal(solveBrowserWordMath(savings)?.answer, "Rp 50.000");
  assert.match(solveLocalMath(savings)?.answer ?? "", /^Rp\s?50\.000$/);

  const stacked = "Tas seharga Rp 200.000 diskon 50% lalu diskon 20%. Berapa harga akhirnya?";
  assert.equal(solveSharedDiscount(stacked)?.answer, "Rp 80.000");
  assert.equal(solveBrowserWordMath(stacked)?.answer, "Rp 80.000");
  assert.match(solveLocalMath(stacked)?.answer ?? "", /^Rp\s?80\.000$/);
});

test("FPB/KPK single and combined parity across shared/server/browser", () => {
  assert.equal(solveSharedFpbKpk("FPB dari 24 dan 36")?.answer, "12");
  assert.equal(solveBrowserWordMath("FPB dari 24 dan 36")?.answer, "12");
  assert.equal(solveLocalMath("FPB dari 24 dan 36")?.answer, "12");

  const both = "FPB dan KPK dari 12 dan 18 adalah?";
  assert.equal(solveSharedFpbKpk(both)?.answer, "FPB: 6, KPK: 36");
  assert.equal(solveBrowserWordMath(both)?.answer, "FPB: 6, KPK: 36");
  assert.equal(solveLocalMath(both)?.answer, "FPB: 6, KPK: 36");
});

test("age ratio sum/diff, sequential puzzle, statistics, and MCQ extraction parity", () => {
  const ageSum = "Umur Budi 2 kali umur Andi. Jika jumlah umur mereka 36 tahun, berapa umur Budi?";
  assert.equal(solveSharedAgeRatioAndLinear(ageSum)?.answer, "24 tahun");
  assert.equal(solveBrowserWordMath(ageSum)?.answer, "24 tahun");
  assert.equal(solveLocalMath(ageSum)?.answer, "24 tahun");

  const ageDiff = "Umur Ayah 3 kali umur Rani. Jika selisih umur mereka 24 tahun, berapa umur Rani?";
  assert.equal(solveSharedAgeRatioAndLinear(ageDiff)?.answer, "12 tahun");
  assert.equal(solveBrowserWordMath(ageDiff)?.answer, "12 tahun");
  assert.equal(solveLocalMath(ageDiff)?.answer, "12 tahun");

  const seq = "Suatu bilangan dikali 3 lalu ditambah 5 hasilnya 26. Berapa bilangan tersebut?";
  assert.equal(solveSharedSequentialNumberPuzzle(seq)?.answer, "7");
  assert.equal(solveBrowserWordMath(seq)?.answer, "7");
  assert.equal(solveLocalMath(seq)?.answer, "7");

  const meanQ = "Berapakah rata-rata dari bilangan 8, 12, 16, dan 20?";
  assert.equal(solveSharedBasicStatistics(meanQ)?.answer, "14");
  assert.equal(solveBrowserWordMath(meanQ)?.answer, "14");
  assert.equal(solveLocalMath(meanQ)?.answer, "14");

  const medQ = "Berapakah median dari data 5, 9, 7, dan 11?";
  assert.equal(solveSharedBasicStatistics(medQ)?.answer, "8");
  assert.equal(solveBrowserWordMath(medQ)?.answer, "8");
  assert.equal(solveLocalMath(medQ)?.answer, "8");

  const mcq = extractMultipleChoice("Benua terbesar?A. AfrikaB. AsiaC. EropaD. Amerika");
  assert.deepEqual(mcq.options, { A: "Afrika", B: "Asia", C: "Eropa", D: "Amerika" });
});

/** Satu soal, dua jalur produksi: hasil browser dan server harus sama persis. */
const PARITY_CASES: Array<[group: string, question: string, expected: string]> = [
  ["untung/rugi", "Beli Rp 100.000 dijual Rp 125.000, berapa persen untungnya?", "25%"],
  ["untung/rugi", "Harga beli Rp 80.000 dan dijual Rp 60.000. Berapa persen kerugiannya?", "25%"],
  ["untung/rugi", "Harga jual Rp 120.000 dan untung 20%. Berapa harga belinya?", "Rp 100.000"],
  ["untung/rugi", "Harga jual Rp 85.000 rugi 15%. Berapa harga belinya?", "Rp 100.000"],
  ["persen", "30 adalah berapa persen dari 120?", "25%"],
  ["bunga", "Modal Rp 1.000.000 bunga majemuk 10% per tahun selama 2 tahun menjadi berapa?", "Rp 1.210.000"],
  ["bunga", "Modal Rp 1.000.000 bunga tunggal 10% per tahun selama 1 tahun 6 bulan. Berapa bunganya?", "Rp 150.000"],
  ["perbandingan", "Perbandingan umur Ani dan Budi 2:3. Jumlahnya 50. Berapa umur Budi?", "30"],
  ["perbandingan", "Perbandingan uang Ani dan Budi 3:5. Selisihnya Rp 80.000. Berapa uang Budi?", "Rp 200.000"],
  ["perbandingan", "Perbandingan siswa putra dan putri 4:5. Jumlah siswa putra 20. Berapa jumlah siswa putri?", "25"],
  ["perbandingan", "Sederhanakan perbandingan 18:24", "3:4"],
  ["perbandingan", "Sederhanakan perbandingan 1/2 : 3/4", "2:3"],
  ["skala", "Jarak sebenarnya 48 km, jarak pada peta 4 cm. Berapa skala peta?", "1 : 1.200.000"],
  ["skala", "Skala 1:250.000, jarak pada peta 3,5 cm. Berapa jarak sebenarnya dalam km?", "8,75 km"],
  ["skala", "Skala peta 1:500.000. Jarak sebenarnya 30 km. Berapa jarak pada peta?", "6 cm"],
  ["kecepatan", "Mobil melaju 60 km/jam selama 1 jam 30 menit, berapa jarak yang ditempuh?", "90 km"],
  ["kecepatan", "Kereta melaju 90 km per jam selama 2,5 jam. Berapa kilometer jaraknya?", "225 km"],
  ["kecepatan", "Kendaraan melaju 45 km/h selama 2 jam 20 menit, berapa jarak tempuhnya?", "105 km"],
  ["kecepatan", "Kereta menempuh 210 km dengan kecepatan 60 km/jam. Berapa waktu yang diperlukan?", "3,5 jam"],
  ["deret", "Suku pertama barisan aritmetika 5 dan beda 3. Berapa suku ke-10?", "32"],
  ["deret", "Suku ke-4 barisan geometri dengan suku pertama 2 dan rasio 1/2?", "0,25"],
  ["deret", "Suku pertama barisan geometri 2 dan rasio 3. Berapa jumlah 4 suku pertama?", "80"],
  ["deret", "Jumlah deret geometri tak hingga 8+4+2+...?", "16"],
  ["deret", "Jumlah deret geometri tak hingga 2+4+8+...?", "Tidak ada (deret divergen)"],
  ["geometri", "Sebuah segitiga siku-siku memiliki sisi tegak 6 cm dan 8 cm. Berapa panjang sisi miringnya?", "10 cm"],
  ["geometri", "Persegi panjang dengan panjang 12,5 cm dan lebar 4 cm. Berapa luasnya?", "50 cm²"],
  ["geometri", "Keliling lingkaran jari-jari 10 cm dengan pi 3,14?", "62,8 cm"],
  ["geometri", "Volume tabung diameter 14 cm dan tinggi 20 cm berapa liter?", "3,08 liter"],
  ["geometri", "Volume kerucut jari-jari 7 cm tinggi 12 cm?", "616 cm³"],
  ["geometri", "Volume bola diameter 21 cm?", "4851 cm³"],
];

/** Browser menulis desimal dengan titik; di sini nilainya yang dibandingkan dengan harapan. */
const decimalDot = (s: string) => s.replace(/(\d),(\d)/g, "$1.$2").replace(/^Rp\s*/, "Rp ");

for (const [group, question, expected] of PARITY_CASES) {
  test(`paritas server === browser [${group}]: ${question}`, () => {
    const browser = solveBrowserWordMath(question)?.answer;
    assert.equal(decimalDot(browser ?? "(null)"), decimalDot(expected));
    assert.equal(solveLocalMath(question)?.answer, browser);
  });
}

test("inti bersama abstain bila soal tidak lengkap, bertingkat, atau ambigu", () => {
  for (const question of [
    "Perbandingan uang Ani, Budi, dan Cici 2:3:4. Jumlahnya Rp 90.000. Berapa uang Budi?",
    "Perbandingan umur Ani dan Budi 3:4. Lima tahun lagi jumlahnya 45. Berapa umur Ani?",
    "Perbandingan panjang dan lebar persegi panjang 3:2. Kelilingnya 50 cm. Berapa panjangnya?",
    "Beli Rp 100.000, dijual Rp 125.000, berapa persen untung dari harga jual?",
    "Pedagang membeli 10 buku Rp 50.000 dan dijual Rp 6.000 per buku. Berapa persen untungnya?",
    "Harga jual 5 buku Rp 60.000 dan untung 20%. Berapa harga beli sebuah buku?",
    "Suku ke-5 dari barisan 1, 4, 9, 16 adalah?",
    "Kerucut dengan garis pelukis 13 cm dan jari-jari 5 cm. Berapa volumenya?",
    "Mobil melaju 60 km/jam selama 1 jam lalu melaju 80 km/jam selama 2 jam. Berapa jaraknya?",
  ]) {
    assert.equal(solveSharedCoreMath(question), null, question);
  }
});
