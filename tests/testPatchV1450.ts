/** v1.4.50: opsi meta, solver Bahasa Inggris bersama, dan format salin angka. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { solveEnglishQuiz } from "../shared/english/englishQuickSolver";
import { CATEGORY_BANKS } from "../shared/knowledge/categoryMembership";
import { isMetaOption } from "../shared/metaOption";
import { formatAnswerForDiscord } from "../src/utils/clipboardOutput";
import { ensureLazyClientBanksLoaded, tryInstantClientSolve } from "../src/utils/instantClientSolver";

let passed = 0;
async function ok(name: string, run: () => void | Promise<void>): Promise<void> {
  await run();
  passed++;
  console.log(`[PASS] ${name}`);
}

async function both(question: string): Promise<{ client: string | null; server: string }> {
  clearCache();
  const server = await processCerdasCermatQuery({ question, mode: "AUTO", localOnly: true });
  return { client: tryInstantClientSolve(question, "AUTO")?.answer ?? null, server: server.answer };
}

async function main(): Promise<void> {
  await ensureLazyClientBanksLoaded();

  await ok("opsi meta dikenali, entitas biasa tidak", () => {
    for (const t of ["Semua benar", "Semua salah", "Semua jawaban benar", "Tidak ada", "Tidak ada yang benar", "Tidak ada jawaban yang tepat",
      "Keduanya", "Keduanya benar", "A dan B", "b dan c", "A, B, dan C", "Jawaban A dan B benar", "All of the above", "None of the above"]) {
      assert.ok(isMetaOption(t), t);
    }
    for (const t of ["Pluto", "Bulan", "India", "Adam dan Hawa", "Semut", "Semarang", "Tidak", "Benar", "Trinidad dan Tobago", "All Blacks", "Tidak adaptif"]) {
      assert.ok(!isMetaOption(t), t);
    }
  });

  for (const q of [
    "Manakah yang bukan planet? A. Mars B. Bumi C. Semua benar D. Venus",
    "Manakah yang bukan planet? A. Mars B. Bumi C. A dan B D. Venus",
    "Manakah yang bukan negara ASEAN? A. Malaysia B. Thailand C. Tidak ada D. Vietnam",
    "Manakah yang bukan mamalia? A. Paus B. Kelelawar C. Tidak ada yang benar D. Kucing",
    "Siapa yang bukan penemu bola lampu? A. Thomas Edison B. Semua benar",
    "Manakah yang bukan planet? A. Mars B. Pluto C. Semua benar D. Venus",
  ]) {
    await ok(`opsi meta membuat browser dan server abstain: ${q}`, async () => {
      const { client, server } = await both(q);
      assert.equal(client, null);
      assert.match(server, /^TIDAK PASTI/i);
    });
  }

  await ok("negasi tanpa opsi meta tetap dijawab; typo bank ikan hilang", async () => {
    const { client, server } = await both("Manakah yang bukan planet? A. Mars B. Bumi C. Pluto D. Venus");
    assert.equal(client, "C. Pluto");
    assert.equal(server, "C. Pluto");
    assert.ok(!CATEGORY_BANKS.ikan.includes("bawel"));
    assert.ok(CATEGORY_BANKS.ikan.includes("bawal"));
  });

  for (const [q, expected] of [
    ["What is the past tense of go?", "went"],
    ["Apa bentuk jamak dari child?", "children"],
    ["What is the superlative of bad?", "worst"],
    ["Apa antonim dari big?", "small"],
    ["What is the past tense of buy? A. buyed B. bought C. buying", "B. bought"],
    ["They ... football every week. A. play B. plays C. playing D. played", "A. play"],
  ]) {
    await ok(`Bahasa Inggris browser === server: ${q}`, async () => {
      assert.deepEqual(await both(q), { client: expected, server: expected });
    });
  }

  await ok("Bahasa Inggris: negasi, opsi tanpa kecocokan, dan kalimat rumit tidak dijawab solver", async () => {
    assert.equal(solveEnglishQuiz("What is the past tense of go?", { A: "goed", B: "gone" }), null);
    for (const q of [
      "Which is not the past tense of go? A. went B. gone C. goes",
      "Manakah yang bukan past tense of go? A. went B. gone C. goes",
      "She ... to school yesterday. A. go B. goes C. going D. went",
    ]) {
      clearCache();
      const server = await processCerdasCermatQuery({ question: q, mode: "AUTO", localOnly: true });
      assert.notEqual(server.modelUsed, "local-english-solver", q);
    }
  });

  await ok("format salin: NORMAL tidak berubah, A-E mengambil huruf, Angka membuang satuan", () => {
    for (const t of ["C. Jepang", "80 km", "Rp 1.210.000"]) assert.equal(formatAnswerForDiscord(t, "NORMAL"), t);
    assert.equal(formatAnswerForDiscord("C. Jepang", "LETTER_ONLY"), "C");
    for (const [input, expected] of [
      ["80 km", "80"], ["Rp 1.210.000", "1.210.000"], ["25%", "25"], ["616 cm²", "616"], ["B. 90 km/jam", "90"], ["42", "42"],
      ["17 Agustus 1945", "17 Agustus 1945"], ["1 : 1.200.000", "1 : 1.200.000"], ["C. Jepang", "C. Jepang"], ["5/8", "5/8"],
      ["1 jam 30 menit", "1 jam 30 menit"], ["7 Samurai", "7 Samurai"], ["Pukul 10.00", "Pukul 10.00"],
    ]) {
      assert.equal(formatAnswerForDiscord(input, "CLEAN_NUMBER"), expected, input);
    }
    assert.equal(formatAnswerForDiscord("80 km", "CLEAN_NUMBER", "CHALLENGE KETIK CEPAT"), "80 km");
  });

  await ok("endpoint pipe-metrics tetap ber-PIN dan no-store", () => {
    const src = readFileSync(new URL("../server.ts", import.meta.url), "utf8");
    assert.match(src, /app\.get\("\/api\/cerdas-cermat\/pipe-metrics", requirePinAuth,[\s\S]{0,80}"Cache-Control", "no-store/);
  });

  console.log(`\nALL ${passed} v1.4.50 REGRESSION TESTS PASSED`);
}

// Ditunggu agar runner cepat tidak keluar sebelum suite selesai.
await main();
