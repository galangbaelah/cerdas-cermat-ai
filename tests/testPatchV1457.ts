/** v1.4.57: tiga bug racun cache. Mesin dan endpoint asli, provider tiruan, folder data sementara. */
import assert from "node:assert/strict";
import fs from "node:fs";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import express from "express";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "cc-v1457-"));
Object.assign(process.env, { CERDAS_DATA_DIR: dataDir, GROQ_API_KEY: "test-groq", TAVILY_API_KEY: "test-tavily" });
for (const key of ["SERPER_API_KEY", "GEMINI_API_KEY", "BANGUNWEB_API_KEY"]) process.env[key] = "";
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const realNow = Date.now;
const realFetch = globalThis.fetch;
const at = <T>(offsetMs: number, run: () => T): T => {
  Date.now = () => realNow() + offsetMs;
  try { return run(); } finally { Date.now = realNow; }
};

async function main(): Promise<void> {
  const { processCerdasCermatQuery } = await import("../server/aiEngine");
  const { getGroqClient } = await import("../server/groqEngine");
  const learned = await import("../server/learnedCache");
  const semantic = await import("../server/semanticCache");
  const { exportPersistenceSnapshot, importPersistenceSnapshot } = await import("../server/persistenceSnapshot");
  const { registerErrorAndCurationRoutes } = await import("../server/routes/errorAndCurationRoutes");
  const client = await import("../src/utils/instantClientSolver");
  const { INSTANT_CACHE_STORAGE_KEY } = await import("../src/utils/instantCacheVersion");
  const { isAnswerBackedBySource } = await import("../shared/answerEvidence");
  const custom = await import("../src/utils/customKnowledgeStore");
  const { clearRaceLog } = await import("../src/utils/raceLog");

  const key = (question: string, mode = "AUTO") => semantic.buildSemanticCacheKey({ mode, question });
  const source = (content: string) => [{ title: "Arsip", url: "https://contoh.id/arsip", content }];
  const result = (question: string, answer: string, extra: object = {}) =>
    ({ question, answer, engine: "GROQ", confidence: 95, category: "FAKTUAL", explanation: "", reliabilityVerified: true, ...extra }) as any;

  // --- b) Urutan subjek-objek ---
  const differs: [string, string][] = [
    ["Apakah Belanda pernah menjajah Indonesia?", "Apakah Indonesia pernah menjajah Belanda?"],
    ["Selat yang menghubungkan Laut Jawa ke Samudra Hindia?", "Selat yang menghubungkan Samudra Hindia ke Laut Jawa?"],
    ["Siapa yang hijrah dari Mekkah ke Madinah?", "Siapa yang hijrah ke Mekkah dari Madinah?"],
    ["Mengapa Majapahit runtuh?", "Bagaimana Majapahit runtuh?"],
  ];
  for (const [a, b] of differs) {
    assert.notEqual(key(a), key(b), `server: ${a}`);
    assert.notEqual(client.normalizeInstantCacheKey(a, "AUTO"), client.normalizeInstantCacheKey(b, "AUTO"), `browser: ${a}`);
  }
  for (const variant of ["siapa  penemu TELEPON", "Siapakah penemu telepon ?", "Penemu telepon adalah?"]) {
    assert.equal(key(variant), key("Siapa penemu telepon?"), `ejaan wajar tetap kena cache: ${variant}`);
  }

  // --- c) Umur mengikuti bukti, bukan confidence ---
  assert.equal(isAnswerBackedBySource(result("q", "Tovan Aldermis", { webSearchResults: source("Kerajaan itu didirikan Tovan Aldermis.") })), true);
  assert.equal(isAnswerBackedBySource(result("q", "C. Tovan", { webSearchResults: source("Pendirinya Tovan, lalu Mirel.") })), true);
  assert.equal(isAnswerBackedBySource(result("q", "Tovan", { webSearchResults: source("Resep nasi goreng.") })), false, "sumber tak menyebut jawaban");
  assert.equal(isAnswerBackedBySource(result("q", "Tidak", { webSearchResults: source("Tidak ada data.") })), false, "ya/tidak bukan bukti");
  assert.equal(isAnswerBackedBySource(result("q", "Tovan")), false);

  const qBare = "Siapa pendiri Kerajaan Zorpland?";
  const qBacked = "Siapa pendiri Kerajaan Quexland?";
  const backed = result(qBacked, "Mirel", { webSearchResults: source("Kerajaan Quexland didirikan Mirel.") });
  semantic.cacheWithSemanticTtl(key(qBare), result(qBare, "Tovan", { confidence: 99 }), qBare);
  semantic.cacheWithSemanticTtl(key(qBacked), backed, qBacked);
  assert.equal(learned.getLearnedCache(key(qBare)), null, "tanpa sumber tidak masuk disk");
  assert.equal(at(20 * MINUTE, () => semantic.getSemanticCache(key(qBare), qBare)?.answer), "Tovan");
  assert.equal(at(31 * MINUTE, () => semantic.getSemanticCache(key(qBare), qBare)), null);
  assert.equal(at(13 * DAY, () => learned.getLearnedCache(key(qBacked))?.answer), "Mirel");

  // Backup lama yang memuat jawaban tanpa sumber: format tetap terbaca, umurnya ikut pendek.
  const old = { data: result(qBare, "Tovan"), timestamp: realNow() - 2 * 60 * MINUTE };
  const snapshot = exportPersistenceSnapshot();
  const restored = await importPersistenceSnapshot({ data: { learnedCache: { ...snapshot.data.learnedCache, [key(qBare)]: old } } }, "replace");
  assert.deepEqual(restored.learnedCache, { imported: 1, skipped: 1, total: 1 });

  const saveClient = (question: string, r: any, mode = "AUTO") => client.saveToInstantCache(question, mode as any, r);
  const solve = (question: string, mode = "AUTO") => client.tryInstantClientSolve(question, mode as any)?.answer;
  saveClient(qBare, result(qBare, "Tovan"));
  saveClient(qBacked, backed);
  assert.equal(solve(qBare), "Tovan");
  assert.equal(at(31 * MINUTE, () => solve(qBare)), undefined);
  assert.equal(at(6 * DAY, () => solve(qBacked)), "Mirel");

  // --- a) Laporan "Salah?" di server: simpan lewat mesin, lapor lewat endpoint, tanya lagi ---
  let modelAnswer = "Tovan Aldermis";
  let modelCalls = 0;
  (getGroqClient()!.chat.completions as any).create = async () => {
    modelCalls++;
    return { choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ answer: modelAnswer, category: "FAKTUAL", confidence: 95 }) } }] };
  };
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.startsWith("http://127.0.0.1")) return realFetch(input, init);
    const body = url.includes("tavily") ? { results: source("Kerajaan Blorpia didirikan oleh Tovan Aldermis.") } : {};
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const ask = (question: string) => processCerdasCermatQuery({ question, mode: "AUTO", getGenAI: () => { throw new Error("Gemini tidak boleh dipakai"); } } as any);

  const app = express();
  app.use(express.json());
  registerErrorAndCurationRoutes(app);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const report = async (question: string, aiAnswer: string) => {
    const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/cerdas-cermat/errors/report`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, aiAnswer }),
    });
    assert.equal(res.status, 200);
  };
  try {
    const question = "Siapa pendiri Kerajaan Blorpia?";
    const first = await ask(question);
    assert.equal(first.answer, "Tovan Aldermis");
    assert.ok(learned.getLearnedCache(key(question)), "jawaban bersumber masuk disk");
    assert.equal((await ask(question)).cached, true);
    assert.equal(modelCalls, 1, "pertanyaan ulang dijawab cache");

    await report(first.question, first.answer);
    assert.equal(learned.getLearnedCache(key(question)), null);
    assert.equal(learned.getLearnedCache(key(qBacked))?.answer, "Mirel", "soal lain tidak tersentuh");
    modelAnswer = "Mirel Quexa";
    const again = await ask(question);
    assert.equal(again.answer, "Mirel Quexa");
    assert.equal(modelCalls, 2, "setelah dilaporkan, model ditanya lagi");

    // Mode lain untuk soal yang sama ikut terhapus; soal bergambar hanya bila jawabannya sama.
    const image = (data: string) => semantic.buildSemanticCacheKey({ mode: "AUTO", question: "Siapa ini?", image: { mimeType: "image/png", data } });
    semantic.setSemanticCache(key(qBare, "PILIHAN GANDA"), result(qBare, "Tovan"), DAY, qBare);
    semantic.setSemanticCache(image("AAAA"), result("Siapa ini?", "Kartini"), DAY, "Siapa ini?");
    semantic.setSemanticCache(image("BBBB"), result("Siapa ini?", "Diponegoro"), DAY, "Siapa ini?");
    await report(qBare, "Tovan");
    await report("Siapa ini?", "Kartini");
    assert.equal(semantic.getSemanticCache(key(qBare, "PILIHAN GANDA"), qBare), null);
    assert.equal(semantic.getSemanticCache(image("AAAA"), "Siapa ini?"), null);
    assert.equal(semantic.getSemanticCache(image("BBBB"), "Siapa ini?")?.answer, "Diponegoro");

    // Penghapusan sampai ke disk, bukan hanya memori.
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const onDisk = fs.readFileSync(path.join(dataDir, "learned_answers.json"), "utf8");
    assert.ok(onDisk.includes("Quexland") && !onDisk.includes("Blorpia"));
  } finally {
    server.close();
    globalThis.fetch = realFetch;
  }

  // --- a) Laporan "Salah?" di browser ---
  saveClient(qBare, result(qBare, "Tovan"));
  saveClient("siapa pendiri kerajaan zorpland", result(qBare, "Tovan"), "PILIHAN GANDA");
  assert.equal(client.forgetInstantAnswer(qBare), 2, "terhapus di semua mode");
  assert.equal(solve(qBare), undefined);
  assert.equal(solve(qBacked), "Mirel", "soal lain tidak tersentuh");
  assert.ok(!store.get(INSTANT_CACHE_STORAGE_KEY)!.includes("Tovan"), "localStorage ikut bersih");
  assert.equal(client.forgetInstantAnswer("Soal yang tidak pernah ada?"), 0);

  // --- Koreksi tersimpan: susunan kalimat ikut menentukan kecocokan ---
  const recall = (question: string) => custom.lookupCustomKnowledge(question)?.answer ?? null;
  const corrections: { saved: string; match: string[]; reject: string[] }[] = [
    {
      saved: "Apakah Belanda pernah menjajah Indonesia?",
      match: ["Apakah Belanda pernah menjajah Indonesia?", "apakah  BELANDA pernah menjajah indonesia", "Belanda pernah menjajah Indonesia?", "Apakah Belanda pernah menjajah Indonesa?"],
      reject: ["Apakah Belanda pernah menjajah Malaysia?", "Apakah Indonesia pernah menjajah Belanda?", "Apakah Indonesa pernah menjajah Belanda?", "Apakah Belanda tidak pernah menjajah Indonesia?"],
    },
    {
      saved: "Siapa yang hijrah dari Mekkah ke Madinah?",
      match: ["siapakah yang hijrah dari Mekkah ke Madinah"],
      reject: ["Siapa yang hijrah ke Mekkah dari Madinah?", "Siapa yang hijrah dari Madinah ke Mekkah?"],
    },
    {
      saved: "Mengapa kerajaan Majapahit runtuh?",
      match: ["Kenapa kerajaan Majapahit runtuh?", "Kerajaan Majapahit runtuh mengapa?"],
      reject: ["Bagaimana kerajaan Majapahit runtuh?", "Kapan kerajaan Majapahit runtuh?", "Di mana kerajaan Majapahit runtuh?"],
    },
    {
      saved: "Siapa yang dikalahkan oleh Demak?",
      match: ["Siapakah yang dikalahkan oleh Demak"],
      reject: ["Siapa yang dikalahkan Demak?"],
    },
    {
      saved: "Apa fungsi vitamin A bagi tubuh?",
      match: ["apa fungsi VITAMIN a bagi tubuh", "Apa fungsi vitamn A bagi tubuh?"],
      reject: ["Apa fungsi vitamin C bagi tubuh?", "Apa fungsi vitamin bagi tubuh?"],
    },
    {
      saved: "Apa ibu kota negara Austria?",
      match: ["Ibu kota negara AUSTRIA adalah?"],
      reject: ["Apa ibu kota negara Australia?"],
    },
    {
      saved: "Apa ibu kota negara Iran?",
      match: ["apa ibu kota negara iran"],
      reject: ["Apa ibu kota negara Irak?"],
    },
    {
      saved: "Unsur dengan simbol kimia Fe adalah?",
      match: ["unsur dengan simbol kimia fe"],
      reject: ["Unsur dengan simbol kimia Co adalah?"],
    },
    {
      saved: "Siapa pemimpin Perang Dunia II dari Jerman?",
      match: ["siapa pemimpin perang dunia ii dari jerman"],
      reject: ["Siapa pemimpin Perang Dunia I dari Jerman?"],
    },
    {
      saved: "Apa kegunaan unsur kalium dalam tubuh manusia?",
      match: ["Apa kegunaan unsur kalum dalam tubuh manusia?", "Apa kegunaan unsur kailum dalam tubuh manusia?"],
      reject: ["Apa kegunaan unsur kalsium dalam tubuh manusia?"],
    },
    {
      saved: "Apa rumus kimia senyawa etanol murni?",
      match: [],
      reject: ["Apa rumus kimia senyawa metanol murni?", "Apa rumus kimia senyawa etanal murni?"],
    },
    { saved: "Siapa penemu lampu pijar?", match: ["siapa penmu lampu pijarr", "Penemu lampu pijar adalah?"], reject: [] },
  ];
  const stores: [string, (question: string) => void][] = [
    ["koreksi", (question) => { custom.clearCustomKisiKisi(); custom.clearLearnedCorrections(); custom.saveLearnedCorrection(question, "Jawaban"); }],
    ["kisi-kisi", (question) => { custom.clearCustomKisiKisi(); custom.clearLearnedCorrections(); custom.addCustomKisiKisiItems([{ question, answer: "Jawaban" }]); }],
  ];
  for (const [name, save] of stores) {
    for (const { saved, match, reject } of corrections) {
      save(saved);
      for (const question of match) assert.equal(recall(question), "Jawaban", `${name} harus cocok: ${question}`);
      for (const question of reject) assert.equal(recall(question), null, `${name} harus ditolak: ${question}`);
    }
  }
  custom.clearCustomKisiKisi();

  (globalThis as any).localStorage.removeItem = () => { throw new Error("diblokir"); };
  assert.doesNotThrow(clearRaceLog);
  console.log("ALL v1.4.57 REGRESSION TESTS PASSED");
}

// Ditunggu agar runner cepat tidak keluar sebelum suite selesai.
await main()
  .then(() => 0, (err) => { console.error(err); return 1; })
  .then((code) => { fs.rmSync(dataDir, { recursive: true, force: true }); process.exit(code); });
