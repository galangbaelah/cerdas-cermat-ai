import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { canUncontractedLegacySolverPassGate } from "../shared/questionTargetGate";
import { lookupFactBankChainForGate } from "../shared/factBank/factBank";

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
    const r1 = await processCerdasCermatQuery({
      question: "Apa ibu kota Majapahit?",
      mode: "LOKAL KETAT",
      getGenAI: (() => {
        throw new Error("no external call");
      }) as never,
    });
    assert.match(r1.answer, /Trowulan/);

    const r2 = await processCerdasCermatQuery({
      question: "Apa ibu kota Majapahit?",
      mode: "LOKAL KETAT",
      getGenAI: (() => {
        throw new Error("no external call");
      }) as never,
    });
    assert.match(r2.answer, /Trowulan/);

    const r3 = await processCerdasCermatQuery({
      question: "Berapa 37 + 58?",
      mode: "LOKAL KETAT",
      getGenAI: (() => {
        throw new Error("no external call");
      }) as never,
    });
    assert.equal(r3.answer, "95");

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

test("browser 0ms instantClientSolver menjawab langsung dari 1.498 FactBank bersumber (esai + MCQ)", () => {
  const hitEssay = tryInstantClientSolve("Apa ibu kota Kerajaan Majapahit?", "AUTO");
  assert.ok(hitEssay, "FactBank harus aktif di browser 0ms solver");
  assert.equal(hitEssay.answer, "Trowulan");
  assert.equal(hitEssay.modelUsed, "local-fact-bank-engine");

  const hitMcq = tryInstantClientSolve(
    "Apa ibu kota Kerajaan Majapahit? A. Palembang B. Trowulan C. Demak D. Kutai",
    "AUTO"
  );
  assert.ok(hitMcq, "FactBank MCQ harus memformat huruf opsi");
  assert.equal(hitMcq.answer, "B. Trowulan");

  // Jika opsi MCQ tidak memuat fakta benar, browser wajib abstain (bukan jawab tanpa huruf)
  const hitMissingMcq = tryInstantClientSolve(
    "Apa ibu kota Kerajaan Majapahit? A. Palembang B. Demak C. Kutai D. Gowa",
    "AUTO"
  );
  assert.equal(hitMissingMcq, null);
});

test("fast-fail pre-check memangkas solver legacy pada relasi berisiko tanpa bukti FactBank", () => {
  const qUnverified = "Apa ibu kota negara Zarnia?";
  const tUnverified = parseQuestionTarget(qUnverified);
  assert.equal(
    canUncontractedLegacySolverPassGate(qUnverified, tUnverified, lookupFactBankChainForGate(qUnverified, tUnverified)),
    false
  );

  const qVerified = "Apa ibu kota Jepang?";
  const tVerified = parseQuestionTarget(qVerified);
  assert.equal(
    canUncontractedLegacySolverPassGate(qVerified, tVerified, lookupFactBankChainForGate(qVerified, tVerified)),
    true
  );
});

test("konfigurasi CI, PWA precache, abort signal /verify, dan kartu kesiapan provider aktif", () => {
  const ci = readFileSync(".github/workflows/ci.yml", "utf8");
  assert.equal(ci.includes("bun run test:local-all"), true);

  const viteCfg = readFileSync("vite.config.ts", "utf8");
  assert.equal(viteCfg.includes("assets/aistudio/**"), true);
  assert.equal(viteCfg.includes("theme_color: '#0D1015'"), true);
  assert.equal(viteCfg.includes("return 'fact-bank'"), true);

  const serverSrc = readFileSync("server.ts", "utf8");
  assert.equal(serverSrc.includes('app.get("/api/cerdas-cermat/providers", requirePinAuth'), true);
  assert.equal(serverSrc.includes("const verifySignal = clientDisconnectSignal(req, res)"), true);

  const sidebarSrc = readFileSync("src/components/ChatSidebar.tsx", "utf8");
  assert.equal(sidebarSrc.includes('id="provider-readiness-card"'), true);
});
