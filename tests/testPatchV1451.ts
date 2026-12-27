/** v1.4.51: temuan benchmark live (soal melintasi jembatan, DeepSeek kosong, tanggal pencarian). */
import assert from "node:assert/strict";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { DEEPSEEK_EMPTY_RETRY_MAX_TOKENS, queryBangunWebDeepSeek } from "../server/bangunWebEngine";
import { solveTravelTime } from "../server/engineBoostSolvers";
import { applyGroundedGuards } from "../server/groundedAnswer";
import { clearSearchCache, executeTavilySearch, formatTavilyContext, isDailyVolatileQuery } from "../server/tavilySearch";

let passed = 0;
async function ok(name: string, run: () => void | Promise<void>): Promise<void> {
  await run();
  passed++;
  console.log(`[PASS] ${name}`);
}

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
const EXHAUSTED = { choices: [{ finish_reason: "length", message: { content: "", reasoning_content: "Kita diminta..." } }] };
const ANSWERED = { choices: [{ finish_reason: "stop", message: { content: '{"answer":"Brasil","category":"FAKTUAL","confidence":95}' } }] };

/** Provider tiruan: mencatat tiap body permintaan dan membalas sesuai urutan. */
function mockProvider(replies: unknown[]): { bodies: any[]; fetchImpl: typeof fetch } {
  const bodies: any[] = [];
  const fetchImpl = (async (_url: unknown, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)));
    return json(replies[Math.min(bodies.length, replies.length) - 1]);
  }) as typeof fetch;
  return { bodies, fetchImpl };
}

async function withTavily(replies: unknown[], run: (bodies: any[]) => Promise<void>): Promise<void> {
  const realFetch = globalThis.fetch;
  const realKey = process.env.TAVILY_API_KEY;
  const { bodies, fetchImpl } = mockProvider(replies);
  globalThis.fetch = fetchImpl;
  process.env.TAVILY_API_KEY = "test";
  clearSearchCache();
  try {
    await run(bodies);
  } finally {
    globalThis.fetch = realFetch;
    if (realKey === undefined) delete process.env.TAVILY_API_KEY;
    else process.env.TAVILY_API_KEY = realKey;
    clearSearchCache();
  }
}

async function main(): Promise<void> {
  const Q = "Manakah yang bukan negara di Afrika: Kenya, Mesir, Brasil, Nigeria?";

  await ok("kereta melintasi jembatan memakai panjang kereta + jembatan", async () => {
    clearCache();
    const res = await processCerdasCermatQuery({
      question: "Sebuah kereta sepanjang 120 m melintasi jembatan sepanjang 280 m dengan kecepatan 72 km/jam. Berapa detik waktu yang dibutuhkan sampai seluruh kereta melewati jembatan?",
      mode: "AUTO", localOnly: true,
    });
    assert.equal(res.answer, "20 detik");
    assert.equal(solveTravelTime("Kereta panjangnya 100 m melewati terowongan 0,5 km dengan kecepatan 36 km/jam. Berapa detik waktunya?")?.answer, "60 detik");
  });

  await ok("dua panjang tanpa hubungan yang jelas: abstain", () => {
    for (const q of [
      "Kereta A sepanjang 120 m berpapasan dengan kereta B sepanjang 80 m dengan kecepatan 72 km/jam. Berapa detik waktunya?",
      "Kereta sepanjang 120 m seluruhnya berada di dalam terowongan sepanjang 400 m saat melewati dengan kecepatan 72 km/jam. Berapa detik lamanya?",
      "Mobil melaju 30 km lalu 50 km dengan kecepatan 40 km/jam. Berapa jam waktunya?",
    ]) assert.equal(solveTravelTime(q), null, q);
  });

  await ok("soal waktu tempuh biasa tidak berubah", () => {
    assert.equal(solveTravelTime("Mobil menempuh jarak 150 km dengan kecepatan 60 km/jam. Berapa jam waktu yang dibutuhkan?")?.answer, "2,5 jam");
    assert.equal(solveTravelTime("Kereta sepanjang 120 m melewati tiang dengan kecepatan 72 km/jam. Berapa detik waktunya?")?.answer, "6 detik");
  });

  await ok("DeepSeek kosong karena berpikir: ulang sekali dengan ruang token lebih", async () => {
    const m = mockProvider([EXHAUSTED, ANSWERED]);
    const res = await queryBangunWebDeepSeek({ question: Q, maxTokens: 150, maxRetries: 0, fetchImpl: m.fetchImpl });
    assert.equal(res.success, true);
    assert.equal(res.answer, "Brasil");
    assert.deepEqual(m.bodies.map((b) => b.max_tokens), [150, DEEPSEEK_EMPTY_RETRY_MAX_TOKENS]);
  });

  await ok("DeepSeek: tidak mengulang bila dilarang, waktu habis, sudah diulang, atau kosong biasa", async () => {
    const calls = async (reply: unknown, extra: object) => {
      const m = mockProvider([reply]);
      const res = await queryBangunWebDeepSeek({ question: Q, maxRetries: 0, fetchImpl: m.fetchImpl, ...extra });
      assert.equal(res.success, false);
      return m.bodies.length;
    };
    assert.equal(await calls(EXHAUSTED, { retryOnEmpty: false }), 1);
    assert.equal(await calls(EXHAUSTED, { timeoutMs: 900 }), 1);
    assert.equal(await calls(EXHAUSTED, {}), 2);
    assert.equal(await calls({ choices: [{ finish_reason: "stop", message: { content: "" } }] }, {}), 1);
  });

  await ok("hanya nilai harian yang disaring per hari", () => {
    for (const q of ["Berapa harga emas hari ini?", "Berapa kurs dolar terhadap rupiah hari ini?", "Bagaimana cuaca Jakarta sekarang?"]) assert.ok(isDailyVolatileQuery(q), q);
    for (const q of ["Siapa CEO OpenAI saat ini?", "Siapa Wakil Presiden pertama Indonesia?", "Berapa kurs dolar pada tahun 1998?"]) assert.ok(!isDailyVolatileQuery(q), q);
  });

  const hit = { results: [{ title: "Emas", url: "https://contoh.id", content: "Rp 2.442.000" }] };
  await ok("Tavily: harian memakai filter day, melebar ke week bila kosong", async () => {
    await withTavily([hit], async (b) => {
      const r = await executeTavilySearch("Berapa harga emas hari ini?");
      assert.deepEqual(b.map((x) => x.time_range), ["day"]);
      assert.match(r.formattedContext, /Hari ini: .+20\d\d/);
    });
    await withTavily([{ results: [] }, hit], async (b) => {
      const r = await executeTavilySearch("Berapa harga emas hari ini?");
      assert.deepEqual(b.map((x) => x.time_range), ["day", "week"]);
      assert.equal(r.results.length, 1);
    });
  });

  await ok("Tavily: soal lain tidak berubah", async () => {
    await withTavily([hit], async (b) => {
      const r = await executeTavilySearch("Siapa penemu dinamo listrik?");
      assert.equal(b.length, 1);
      assert.ok(!("time_range" in b[0]));
      assert.equal(r.formattedContext, formatTavilyContext("Siapa penemu dinamo listrik?", r.results));
      assert.doesNotMatch(r.formattedContext, /Hari ini:/);
    });
  });

  await ok("pagar harga: kurs tanpa Rp sah hanya bila persis dikutip sumber", () => {
    const kurs = [{ title: "USD-IDR (Kurs US Dollar)", url: "https://contoh.id", content: "Kurs Dollar Hari Ini 18.419,57 dan USD 18,360.00 18,480.00" }];
    const decide = (q: string, a: string, r = kurs) => applyGroundedGuards(q, a, r).decision;
    const q = "Berapa kurs dolar terhadap rupiah hari ini?";
    assert.equal(decide(q, "Rp 18.419,57"), "PRICE_OK");
    assert.equal(decide(q, "Rp 18.360"), "PRICE_OK");
    assert.equal(decide(q, "Rp 16.300"), "ABSTAIN_NO_REFERENCE");
    assert.equal(decide(q, "Rp 18.400"), "ABSTAIN_NO_REFERENCE");
    assert.equal(decide("Berapa harga emas hari ini?", "Rp 18.419"), "ABSTAIN_NO_REFERENCE");
    assert.equal(decide(q, "Rp 18.419", [{ title: "Berita", url: "https://contoh.id", content: "Penonton 18.419 orang" }]), "ABSTAIN_NO_REFERENCE");
  });

  console.log(`\nALL ${passed} v1.4.51 REGRESSION TESTS PASSED`);
}

// Ditunggu agar runner cepat tidak keluar sebelum suite selesai.
await main();
