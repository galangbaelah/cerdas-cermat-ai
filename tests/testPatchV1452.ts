/** v1.4.52: Groq dulu, cadangan DeepSeek, konteks search ringkas, filter harian Serper. Semua provider tiruan. */
import assert from "node:assert/strict";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { routeQuestion } from "../server/autoRouter";
import { findUnfamiliarNames, hasOnlyFamiliarEntities } from "../server/entityFamiliarity";
import { applyGroundedGuards } from "../server/groundedAnswer";
import { getGroqClient, GROQ_FALLBACK_MODELS, GROQ_PRIMARY_MODEL } from "../server/groqEngine";
import { resetProviderHealth, setModelCooldown } from "../server/providerHealth";
import { pickRelevantSnippet } from "../server/searchSnippet";
import { executeSerperSearch } from "../server/serperSearch";
import { clearSearchCache, formatTavilyContext } from "../server/tavilySearch";

let passed = 0;
async function ok(name: string, run: () => void | Promise<void>): Promise<void> {
  await run();
  passed++;
  console.log(`[PASS] ${name}`);
}

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
const answerJson = (answer: string) => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ answer, category: "FAKTUAL", confidence: 95 }) } }] });

const ENV: Record<string, string | undefined> = {
  GROQ_API_KEY: "test-groq", BANGUNWEB_API_KEY: "test-deepseek", TAVILY_API_KEY: "test-tavily", SERPER_API_KEY: undefined, GEMINI_API_KEY: undefined,
};

interface Scene { groq: string | Error; deepseek?: string; tavily?: { title: string; url: string; content: string }[] }

/** Jalankan satu soal lewat mesin penuh; tak ada permintaan yang keluar ke jaringan. */
async function ask(question: string, scene: Scene) {
  const calls: string[] = [];
  const groqBodies: any[] = [];
  const realFetch = globalThis.fetch;
  const realEnv = Object.fromEntries(Object.keys(ENV).map((k) => [k, process.env[k]]));
  const setEnv = (env: Record<string, string | undefined>) => {
    for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  };
  setEnv(ENV);
  const completions = getGroqClient()!.chat.completions as any;
  const realCreate = completions.create;
  completions.create = async (body: any) => {
    calls.push("GROQ");
    groqBodies.push(body);
    if (scene.groq instanceof Error) throw scene.groq;
    return answerJson(scene.groq);
  };
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes("tavily")) { calls.push("TAVILY"); return json({ results: scene.tavily ?? [] }); }
    if (url.includes("wikipedia")) { calls.push("WIKI"); return json({}); }
    if (url.includes("chat/completions")) { calls.push("DEEPSEEK"); return json(answerJson(scene.deepseek ?? "TIDAK PASTI")); }
    throw new Error(`permintaan tak terduga: ${url}`);
  }) as typeof fetch;
  clearCache();
  clearSearchCache();
  try {
    const res = await processCerdasCermatQuery({ question, mode: "AUTO", getGenAI: () => { throw new Error("Gemini tidak boleh dipakai"); } } as any);
    return { res, calls, groqBodies, llm: calls.filter((c) => c === "GROQ" || c === "DEEPSEEK") };
  } finally {
    completions.create = realCreate;
    globalThis.fetch = realFetch;
    setEnv(realEnv);
    clearCache();
    clearSearchCache();
  }
}

const rateLimit = () => Object.assign(new Error("429 rate limit reached"), { status: 429 });

async function main(): Promise<void> {
  const up = { deepseekAvailable: true, groqAvailable: true, skipLocalChecks: true };

  await ok("router: Groq dulu, DeepSeek cadangan, tebak-tebakan tetap DeepSeek", () => {
    for (const q of [
      "Candi Borobudur dibangun oleh dinasti?",
      "Manakah yang bukan negara di Afrika: Kenya, Mesir, Brasil, Nigeria?",
      "Hewan yang mengalami metamorfosis sempurna adalah? A. Belalang B. Kupu-kupu C. Kecoa D. Jangkrik",
      "Siapa CEO OpenAI saat ini?",
    ]) {
      assert.equal(routeQuestion({ question: q, ...up }), "GROQ", q);
      assert.equal(routeQuestion({ question: q, ...up, groqAvailable: false }), "DEEPSEEK", q);
      assert.equal(routeQuestion({ question: q, ...up, groqAvailable: false, deepseekAvailable: false }), "GEMINI", q);
    }
    assert.equal(routeQuestion({ question: "Aku punya leher tapi tidak punya kepala, apakah aku?", ...up }), "DEEPSEEK");
  });

  await ok("entitas asing dikenali dari kosakata lokal", () => {
    for (const q of ["Apa ibu kota negara Zarnia?", "Siapa penemu Blorptium?", "Ibu kota Zarnia adalah Zarn. Benar atau Salah?", "apa ibu kota negara zarnia?"]) {
      assert.equal(hasOnlyFamiliarEntities(q), false, q);
    }
    assert.deepEqual(findUnfamiliarNames("Siapa presiden Zarnia saat ini?"), ["Zarnia"]);
    for (const q of ["Tahun berapa Konferensi Asia Afrika dilaksanakan di Bandung?", "Candi Borobudur dibangun oleh dinasti?", "Siapa penulis novel Bumi Manusia?", "Siapa Wakil Presiden pertama Indonesia?"]) {
      assert.equal(hasOnlyFamiliarEntities(q), true, q);
    }
  });

  await ok("soal umum, negasi, dan pilihan ganda: satu panggilan Groq tanpa pencarian", async () => {
    for (const [q, a] of [
      ["Candi Borobudur dibangun oleh dinasti?", "Syailendra"],
      ["Tahun berapa Konferensi Asia Afrika dilaksanakan di Bandung?", "1955"],
      ["Manakah yang bukan negara di Afrika: Kenya, Mesir, Brasil, Nigeria?", "Brasil"],
      ["Hewan yang mengalami metamorfosis sempurna adalah? A. Belalang B. Kupu-kupu C. Kecoa D. Jangkrik", "B. Kupu-kupu"],
    ]) {
      resetProviderHealth();
      const { res, calls } = await ask(q, { groq: a });
      assert.deepEqual(calls, ["GROQ"], q);
      assert.equal(res.engine, "GROQ");
      assert.ok(res.answer.includes(a), res.answer);
    }
  });

  await ok("fakta harian dan nama asing: pencarian dulu, lalu Groq; konteks dikirim sekali", async () => {
    resetProviderHealth();
    const kurs = await ask("Berapa kurs dolar terhadap rupiah hari ini?", {
      groq: "Rp 18.419,57",
      tavily: [{ title: "USD-IDR", url: "https://kurs.contoh.id/usd", content: "Kurs Dollar ke rupiah Hari Ini 18.419,57 Update 27 Desember 2026" }],
    });
    assert.equal(kurs.calls[0], "TAVILY");
    assert.deepEqual(kurs.llm, ["GROQ"]);
    assert.equal(kurs.res.answer, "Rp 18.419,57");
    const [system, user] = kurs.groqBodies[0].messages.map((m: any) => m.content as string);
    assert.ok(user.includes("18.419,57") && user.includes("Hari ini:"));
    assert.ok(!system.includes("18.419,57"));
    assert.match(user, /tidak mengenalnya, isi "TIDAK PASTI", termasuk untuk soal Benar\/Salah/);

    const fiksi = await ask("Apa ibu kota negara Zarnia?", {
      groq: "TIDAK PASTI", deepseek: "Zarn",
      tavily: [{ title: "Daftar negara", url: "https://contoh.id", content: "Daftar ibu kota negara di dunia." }],
    });
    assert.ok(fiksi.calls.includes("TAVILY"));
    assert.deepEqual(fiksi.llm, ["GROQ"]);
    assert.match(fiksi.res.answer, /^tidak pasti/i);
  });

  await ok("Groq kena 429: DeepSeek menggantikan, dan soal berikutnya langsung ke DeepSeek", async () => {
    resetProviderHealth();
    const first = await ask("Candi Borobudur dibangun oleh dinasti?", { groq: rateLimit(), deepseek: "Syailendra" });
    assert.equal(first.llm.at(-1), "DEEPSEEK");
    assert.equal(first.res.engine, "DEEPSEEK");
    assert.match(first.res.answer, /Syailendra/);
    assert.equal(first.res.fallbackFrom, "GROQ");
    const second = await ask("Tahun berapa Konferensi Asia Afrika dilaksanakan di Bandung?", { groq: "1955", deepseek: "1955" });
    assert.deepEqual(second.llm, ["DEEPSEEK"]);

    resetProviderHealth();
    for (const m of [GROQ_PRIMARY_MODEL, ...GROQ_FALLBACK_MODELS]) setModelCooldown(m, 60_000);
    const cooled = await ask("Candi Borobudur dibangun oleh dinasti?", { groq: "Syailendra", deepseek: "Syailendra" });
    assert.deepEqual(cooled.llm, ["DEEPSEEK"]);
    resetProviderHealth();
  });

  await ok("opsi ambigu: abstain Groq tidak ditimpa DeepSeek", async () => {
    resetProviderHealth();
    const { res, llm } = await ask("Manakah yang bukan planet? A. Mars B. Bumi C. Jupiter D. Venus", { groq: "TIDAK PASTI", deepseek: "D. Venus" });
    assert.deepEqual(llm, ["GROQ"]);
    assert.match(res.answer, /^tidak pasti/i);
  });

  const noise = "Selamat datang di situs kami, baca juga berita lain dan ikuti kanal resmi untuk kabar menarik. ".repeat(6);
  const gold = `${noise}\nHarga emas Antam hari ini, 27 Desember 2026, berada di Rp 2.442.000 per gram.\n${noise}`;

  await ok("cuplikan memilih kalimat ber-angka dan bertanggal, bukan awal halaman", () => {
    const q = "Berapa harga emas hari ini?";
    const s = pickRelevantSnippet(gold, q, 220);
    assert.ok(s.length <= 220);
    assert.match(s, /27 Desember 2026.*Rp 2\.442\.000/);
    const label = pickRelevantSnippet(`${noise}\n# Kurs Dollar Hari Ini\n18.419,57\n${noise}`, "Berapa kurs dolar hari ini?", 220);
    assert.match(label, /Kurs Dollar Hari Ini 18\.419,57/);
    assert.doesNotMatch(pickRelevantSnippet(`harga ${"x".repeat(205)} 2.442.000 rupiah per gram`, q, 220), /2\.4?4?2?\.?0{0,2}…/);
    assert.equal(pickRelevantSnippet("Pendek 1.234", q, 220), "Pendek 1.234");
  });

  await ok("konteks Tavily: tanggal acuan, judul, dan domain tetap ada; pagar harga memakai sumber lengkap", () => {
    const results = [{ title: "Harga Emas", url: "https://www.contoh.id/ekonomi/emas-hari-ini?utm=panjang", content: gold }];
    const ctx = formatTavilyContext("Berapa harga emas hari ini?", results, new Date("2026-12-27T05:00:00Z"));
    assert.match(ctx, /Hari ini: Minggu, 27 Desember 2026/);
    assert.match(ctx, /\[1\] Harga Emas \(contoh\.id\): .*Rp 2\.442\.000/);
    assert.ok(!ctx.includes("utm="));
    assert.equal(results[0].content, gold);
    assert.equal(applyGroundedGuards("Berapa harga emas hari ini?", "Rp 2.442.000", results).decision, "PRICE_OK");
  });

  await ok("Serper: qdr:d untuk soal harian, melebar ke qdr:w, soal lain tanpa tbs", async () => {
    const realFetch = globalThis.fetch;
    const realKey = process.env.SERPER_API_KEY;
    process.env.SERPER_API_KEY = "test";
    const bodies: any[] = [];
    const hit = { organic: [{ title: "Emas", link: "https://contoh.id", snippet: "Rp 2.442.000", date: "27 Des 2026" }] };
    let replies: unknown[] = [];
    globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      return json(replies.shift());
    }) as typeof fetch;
    try {
      replies = [hit];
      const a = await executeSerperSearch("Berapa harga emas hari ini? v1452a");
      assert.match(a.formattedContext, /27 Des 2026.*2\.442\.000/);
      replies = [{}, hit];
      assert.equal((await executeSerperSearch("Berapa harga emas hari ini? v1452b")).success, true);
      replies = [hit];
      await executeSerperSearch("Siapa penemu dinamo listrik? v1452c");
      assert.deepEqual(bodies.map((b) => b.tbs), ["qdr:d", "qdr:d", "qdr:w", undefined]);
      assert.ok(!("tbs" in bodies[3]));
    } finally {
      globalThis.fetch = realFetch;
      if (realKey === undefined) delete process.env.SERPER_API_KEY; else process.env.SERPER_API_KEY = realKey;
    }
  });

  console.log(`\nALL ${passed} v1.4.52 REGRESSION TESTS PASSED`);
}

// Ditunggu agar runner cepat tidak keluar sebelum suite selesai.
await main();
