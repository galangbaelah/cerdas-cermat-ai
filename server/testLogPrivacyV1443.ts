import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { clearCache, processCerdasCermatQuery } from "./aiEngine";

test("seluruh console.log dan console.warn server bebas dari isi soal dan jawaban", async () => {
  clearCache();
  const captured: string[] = [];
  const origLog = console.log;
  const origWarn = console.warn;
  console.log = (...args: unknown[]) => {
    captured.push(args.map((a) => String(a)).join(" "));
  };
  console.warn = (...args: unknown[]) => {
    captured.push(args.map((a) => String(a)).join(" "));
  };

  try {
    // 1. Fact bank
    const r1 = await processCerdasCermatQuery({
      question: "Apa ibu kota Majapahit?",
      mode: "LOKAL KETAT",
      getGenAI: (() => {
        throw new Error("no external call");
      }) as never,
    });
    assert.match(r1.answer, /Trowulan/);

    // 2. Cache hit repeat
    const r2 = await processCerdasCermatQuery({
      question: "Apa ibu kota Majapahit?",
      mode: "LOKAL KETAT",
      getGenAI: (() => {
        throw new Error("no external call");
      }) as never,
    });
    assert.match(r2.answer, /Trowulan/);

    // 3. Deterministic math
    const r3 = await processCerdasCermatQuery({
      question: "Berapa 37 + 58?",
      mode: "LOKAL KETAT",
      getGenAI: (() => {
        throw new Error("no external call");
      }) as never,
    });
    assert.equal(r3.answer, "95");

    // 4. Temporal escalation (previously leaked Gibran Rakabuming Raka & question prefix)
    await processCerdasCermatQuery({
      question: "Siapa wakil presiden Indonesia sekarang?",
      mode: "LOKAL KETAT",
      getGenAI: (() => {
        throw new Error("no external call");
      }) as never,
    });
  } finally {
    console.log = origLog;
    console.warn = origWarn;
  }

  assert.ok(captured.length > 0, "expected diagnostic/stage logs to be emitted");
  const allLogs = captured.join("\n");
  for (const forbidden of [
    "Majapahit",
    "Trowulan",
    "37 + 58",
    "Gibran",
    "Rakabuming",
    "wakil presiden Indonesia",
  ]) {
    assert.equal(
      allLogs.includes(forbidden),
      false,
      `Log server tidak boleh membocorkan teks soal/jawaban "${forbidden}"`
    );
  }
});

test("konfigurasi CI menjalankan test:local-all dan PWA precache mengabaikan aset statis berat", () => {
  const ci = readFileSync(".github/workflows/ci.yml", "utf8");
  assert.equal(ci.includes("bun run test:local-all"), true);

  const viteCfg = readFileSync("vite.config.ts", "utf8");
  assert.equal(viteCfg.includes("assets/aistudio/**"), true);
  assert.equal(viteCfg.includes("theme_color: '#0D1015'"), true);
});
