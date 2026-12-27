/**
 * v1.4.49: korpus baku sebagai pagar regresi, serta eliminasi negasi kategori
 * yang memakai satu bank di browser dan server.
 */
import assert from "node:assert/strict";
import { solveLetteredCategoryNegation } from "../shared/knowledge/categoryMembership";
import { solveLocalMath } from "../server/localMath";
import { findRegressions, isAcceptedAnswer, loadCanonicalCorpus, runCanonicalCorpus } from "./runCanonicalBenchmark";

let passed = 0;
async function ok(name: string, run: () => void | Promise<void>): Promise<void> {
  await run();
  passed++;
  console.log(`[PASS] ${name}`);
}

async function main(): Promise<void> {
  const corpus = loadCanonicalCorpus();

  await ok("korpus baku: 100-150 soal, ID unik dan berformat tetap, punya tepat satu harapan", () => {
    assert.ok(corpus.length >= 100 && corpus.length <= 150, String(corpus.length));
    assert.equal(new Set(corpus.map((c) => c.id)).size, corpus.length);
    assert.equal(new Set(corpus.map((c) => c.question)).size, corpus.length);
    for (const c of corpus) {
      assert.match(c.id, /^(?:MTK|CERITA|EN|IPA|IPS|SEJ|NEG|BS|JEBAKAN|TEMP)-\d{3}$/);
      assert.notEqual(Boolean(c.accept?.length), c.expect === "escalate", c.id);
      if (c.id.startsWith("TEMP-")) assert.equal(c.expect, "escalate", c.id);
    }
  });

  await ok("penilai korpus: format setara diterima, angka lain ditolak", () => {
    assert.ok(isAcceptedAnswer("Rp1.210.000", ["Rp 1.210.000"]));
    assert.ok(isAcceptedAnswer("2.500 meter", ["2500 m"]));
    assert.ok(isAcceptedAnswer("8.75 km", ["8,75 km"]));
    assert.ok(isAcceptedAnswer("Ir. Soekarno", ["Soekarno"]));
    assert.ok(!isAcceptedAnswer("210", ["10"]));
    assert.ok(!isAcceptedAnswer("60 km", ["90 km"]));
  });

  await ok("korpus baku: tidak ada jawaban salah dan tidak ada jalur yang mundur", async () => {
    assert.deepEqual(findRegressions(await runCanonicalCorpus(corpus)), []);
  });

  const negation = (stem: string, ...values: string[]) =>
    solveLetteredCategoryNegation(stem, Object.fromEntries(values.map((v, i) => ["ABCDE"[i], v])))?.answer ?? null;

  await ok("negasi kategori: satu opsi di luar kategori dijawab", () => {
    assert.equal(negation("Manakah yang bukan planet?", "Mars", "Bumi", "Pluto", "Venus"), "C. Pluto");
    assert.equal(negation("Manakah yang bukan negara anggota ASEAN?", "Laos", "Jepang", "Filipina"), "B. Jepang");
    assert.equal(negation("Berikut yang tidak termasuk mamalia adalah ...", "Paus", "Hiu", "Kucing"), "B. Hiu");
  });

  await ok("negasi kategori: ragu, ganda, atau kategori lebih sempit membuat abstain", () => {
    assert.equal(negation("Manakah yang bukan planet?", "Mars", "Bumi", "Venus"), null);
    assert.equal(negation("Manakah yang bukan planet?", "Bulan", "Pluto", "Venus"), null);
    assert.equal(negation("Manakah yang bukan planet dalam?", "Mars", "Bumi", "Jupiter"), null);
    assert.equal(negation("Manakah yang bukan mamalia?", "Paus", "Zarnius", "Kucing"), null);
    assert.equal(negation("Manakah yang bukan termasuk selain planet?", "Mars", "Bumi", "Pluto"), null);
    assert.equal(negation("Manakah yang termasuk planet?", "Mars", "Bulan", "Pluto"), null);
  });

  await ok("notasi rasio di soal cerita tidak dihitung sebagai pembagian", () => {
    assert.equal(solveLocalMath("Perbandingan umur Ani dan Budi 3:4. Lima tahun lagi jumlahnya 45. Berapa umur Ani?"), null);
  });

  console.log(`\nALL ${passed} v1.4.49 REGRESSION TESTS PASSED`);
}

// Ditunggu agar runner cepat tidak keluar sebelum suite selesai.
await main();
