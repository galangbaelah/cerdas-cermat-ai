/** v1.4.58: koreksi tersimpan membedakan tanda hitung dan siapa/berapa. */
import assert from "node:assert/strict";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const CASES: { saved: string; match: string[]; reject: string[] }[] = [
  {
    saved: "Berapa hasil 12 + 4?",
    match: ["berapa hasil 12+4", "Berapakah hasil 12 + 4 = ?", "Hasil 12 + 4 adalah?"],
    reject: ["Berapa hasil 12 - 4?", "Berapa hasil 12 x 4?", "Berapa hasil 12 : 4?", "Berapa hasil 12 4?"],
  },
  { saved: "Berapa hasil 12 × 4?", match: ["Berapa hasil 12 x 4?", "Berapa hasil 12x4", "Berapa hasil 12*4?"], reject: ["Berapa hasil 12 ÷ 4?"] },
  { saved: "Berapa hasil 12 ÷ 4?", match: ["Berapa hasil 12 : 4?", "Berapa hasil 12/4?"], reject: ["Berapa hasil 12 - 4?"] },
  { saved: "Berapa hasil 12 - 4?", match: ["Berapa hasil 12–4?", "Berapa hasil 12 − 4?"], reject: ["Berapa hasil 12 + 4?", "Berapa hasil -12 - 4?"] },
  { saved: "Berapa hasil (2 + 3) x 4?", match: ["berapa hasil (2+3)x4"], reject: ["Berapa hasil 2 + 3 x 4?"] },
  { saved: "Berapa nilai √16?", match: ["berapa nilai √ 16"], reject: ["Berapa nilai 16?", "Berapa nilai 16%?"] },
  { saved: "Berapa nilai 5! dalam angka?", match: [], reject: ["Berapa nilai 5 dalam angka?"] },
  { saved: "Sederhanakan x + y", match: ["sederhanakan x+y"], reject: ["Sederhanakan x - y"] },
  // Tanda yang sama sebagai tanda baca biasa tetap diabaikan.
  { saved: "Bunyi sila ke-4 Pancasila?", match: ["Bunyi sila ke 4 Pancasila", "Bunyi sila ke-4: Pancasila!"], reject: ["Bunyi sila ke-3 Pancasila?"] },
  { saved: "Apa makanan kupu-kupu (dewasa)?", match: ["apa makanan kupu kupu dewasa"], reject: [] },
  { saved: "Kapan Piala Dunia U-20 digelar?", match: ["Kapan Piala Dunia U 20 digelar"], reject: [] },
  { saved: "Siapa presiden Indonesia?", match: ["Siapakah presiden Indonesia", "Presiden Indonesia adalah?"], reject: ["Berapa presiden Indonesia?", "Berapakah presiden Indonesia?"] },
];

async function main(): Promise<void> {
  const custom = await import("../src/utils/customKnowledgeStore");
  const { tryInstantClientSolve } = await import("../src/utils/instantClientSolver");
  const recall = (question: string) => custom.lookupCustomKnowledge(question)?.answer ?? null;
  const banks: [string, (question: string) => void][] = [
    ["koreksi", (question) => { custom.saveLearnedCorrection(question, "Jawaban"); }],
    ["kisi-kisi", (question) => { custom.addCustomKisiKisiItems([{ question, answer: "Jawaban" }]); }],
  ];
  for (const [name, save] of banks) {
    for (const { saved, match, reject } of CASES) {
      store.clear();
      save(saved);
      for (const q of [saved, ...match]) assert.equal(recall(q), "Jawaban", `${name} "${saved}" harus cocok: ${q}`);
      for (const q of reject) assert.equal(recall(q), null, `${name} "${saved}" harus ditolak: ${q}`);
    }
  }

  // Menyimpan soal kedua tidak menghapus yang pertama; menyimpan ulang tetap menimpa.
  store.clear();
  custom.saveLearnedCorrection("Berapa hasil 12 + 4?", "16");
  custom.saveLearnedCorrection("Berapa hasil 12 - 4?", "9");
  custom.saveLearnedCorrection("berapa hasil 12-4", "8");
  assert.equal(custom.getLearnedCorrections().length, 2);
  assert.equal(recall("Berapa hasil 12 + 4?"), "16");
  assert.equal(recall("Berapa hasil 12 - 4?"), "8");

  // Koreksi lama tersimpan dengan kunci tanpa tanda hitung.
  const [storageKey] = [...store.keys()];
  const old = custom.getLearnedCorrections().filter((e) => e.answer === "16").map((e) => ({ ...e, normalizedKey: "berapa hasil 12 4" }));
  store.set(storageKey, JSON.stringify(old));
  assert.equal(recall("Berapa hasil 12 + 4?"), "16");
  assert.equal(recall("Berapa hasil 12 - 4?"), null);
  assert.equal(tryInstantClientSolve("Berapa hasil 12 - 4?", "AUTO" as any)?.answer, "8", "solver biasa mengambil alih");

  console.log("ALL v1.4.58 REGRESSION TESTS PASSED");
}

// Ditunggu agar runner cepat tidak keluar sebelum suite selesai.
await main();
