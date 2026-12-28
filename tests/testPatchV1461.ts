/** v1.4.61: soal yang jawabannya bisa berganti harus dicari, walaupun tidak menyebut waktu. */
import assert from "node:assert/strict";
import { isIntentCompatible } from "../server/knowledgeEngine";
import { clearSearchCache, executeTavilySearch, isFreshnessQuery } from "../server/tavilySearch";
import { resolveTemporalFact } from "../server/temporalEngine";
import { asksChangingFact, toCurrentSearchQuery } from "../shared/changingFact";
import { forgetInstantAnswer, saveToInstantCache, tryInstantClientSolve } from "../src/utils/instantClientSolver";

const CHANGING = [
  "Siapa CEO Apple?", "Siapa presiden Amerika Serikat?", "Siapakah pelatih timnas Indonesia?", "siapa gubernur jakarta",
  "Siapa Gubernur Daerah Khusus Ibu Kota Jakarta?", "Siapa Sekjen PBB?", "Siapa yang menjabat sebagai Kapolri?",
  "Siapa menteri pemberdayaan perempuan dan perlindungan anak?", "Siapa raja Inggris?", "Siapa juara dunia MotoGP?",
  "Siapa pemegang rekor dunia lari 100 meter?", "Siapa orang terkaya di dunia?", "Berapa jumlah negara anggota ASEAN?",
  "Berapa jumlah penduduk Indonesia?",
];
const FIXED = [
  "Siapa presiden pertama Amerika Serikat?", "Siapa presiden kedelapan Indonesia?", "Siapa presiden ke-3 Indonesia?",
  "Siapa presiden Amerika Serikat pada masa Perang Dunia II?", "Siapa presiden Amerika yang ditembak saat menonton teater?",
  "Siapa ketua BPUPKI?", "Siapa pemimpin pemberontakan DI/TII di Jawa Barat?", "Siapa raja Majapahit yang terkenal?",
  "Siapa gubernur jenderal Hindia Belanda yang membangun Jalan Raya Pos?", "Siapa pelatih Prancis saat juara 1998?",
  "Siapa ketua delegasi Indonesia dalam Perundingan Linggarjati?", "Siapa presiden Uni Soviet?", "Siapa pendiri Apple?",
  "Siapa penemu telepon?", "Siapa istri presiden Soekarno?", "Siapa presiden negara tersebut?", "Berapa jumlah sila Pancasila?",
  "Siapa CEO Apple? A. Tim Cook B. John Ternus",
];
for (const q of CHANGING) assert.ok(asksChangingFact(q) && isFreshnessQuery(q), `harus dicari: ${q}`);
for (const q of FIXED) assert.ok(!asksChangingFact(q), `jawabannya tetap: ${q}`);

// Kata kunci pencarian diberi tahun berjalan; soal lain dikirim apa adanya.
const now = new Date("2026-12-31T20:00:00Z"); // sudah 1 Januari 2027 di Jakarta
assert.equal(toCurrentSearchQuery("Siapa CEO Apple?", now), "Siapa CEO Apple saat ini 2027");
assert.equal(toCurrentSearchQuery("Siapa Paus saat ini?", now), "Siapa Paus saat ini 2027");
for (const q of ["Siapa penemu telepon?", "Siapa juara Liga Champions 2026?", "Berapa harga emas hari ini?"]) assert.equal(toCurrentSearchQuery(q, now), q);

const originalFetch = globalThis.fetch;
const originalKey = process.env.TAVILY_API_KEY;
const sent: string[] = [];
try {
  process.env.TAVILY_API_KEY = "test-key";
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)).query);
    return new Response(JSON.stringify({ results: [{ title: "Apple", url: "https://contoh.id", content: "John Ternus" }] }), { status: 200 });
  }) as typeof fetch;
  clearSearchCache();
  const found = await executeTavilySearch("Siapa CEO Apple?");
  assert.match(sent[0], /^Siapa CEO Apple saat ini 20\d\d$/);
  assert.match(found.formattedContext, /Hari ini:/);
} finally {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.TAVILY_API_KEY;
  else process.env.TAVILY_API_KEY = originalKey;
  clearSearchCache();
}

// Browser tidak boleh mengingat jawaban yang bisa berganti.
const remember = (question: string, answer: string) =>
  saveToInstantCache(question, "AUTO", { question, answer, engine: "GROQ", modelUsed: "uji", confidence: 95, category: "FAKTUAL" } as never);
remember("Siapa CEO Perusahaan Contoh?", "Orang Lama");
remember("Siapa pendiri Perusahaan Contoh?", "Orang Tetap");
assert.equal(tryInstantClientSolve("Siapa CEO Perusahaan Contoh?", "AUTO" as never), null);
assert.equal(tryInstantClientSolve("Siapa pendiri Perusahaan Contoh?", "AUTO" as never)?.answer, "Orang Tetap");
forgetInstantAnswer("Siapa pendiri Perusahaan Contoh?");

// "Paus Leo XIV" orang, "Paus Biru" hewan.
assert.ok(isIntentCompatible("Siapa Paus saat ini?", "Paus Leo XIV", "FAKTUAL"));
assert.ok(!isIntentCompatible("Siapa Paus saat ini?", "Paus Biru", "FAKTUAL"));
assert.ok(!isIntentCompatible("Siapa penemu telepon?", "Paus Leo XIV", "FAKTUAL"));

// Pejabat yang sudah berganti, dan pendahulunya pada masanya.
const holder = (question: string, date: string) => resolveTemporalFact(question, new Date(`${date}T05:00:00Z`))?.answer;
assert.equal(holder("Siapa perdana menteri Inggris saat ini?", "2026-12-29"), "Andy Burnham");
assert.equal(holder("Siapa perdana menteri Inggris saat ini?", "2026-07-01"), "Keir Starmer");
assert.equal(holder("Siapa ketua Komisi Yudisial saat ini?", "2026-12-29"), "Abdul Chair Ramadhan");
assert.equal(holder("Siapa ketua Komisi Yudisial saat ini?", "2025-06-01"), "Amzulian Rifai");

console.log("ALL v1.4.61 REGRESSION TESTS PASSED");
