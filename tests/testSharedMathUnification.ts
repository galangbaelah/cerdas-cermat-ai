import assert from "node:assert/strict";
import test from "node:test";
import { solveLocalMath } from "../server/localMath";
import { solveBrowserWordMath } from "../src/utils/browserWordMath";
import {
  extractMultipleChoice,
  solveSharedAgeRatioAndLinear,
  solveSharedBasicStatistics,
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
