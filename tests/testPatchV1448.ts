import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { knowledgeGraphStore } from "../server/knowledgeGraphStore";
import { validateQueryInput } from "../server/requestGuards";
import { FACT_BANK_FACTS, lookupFactBank, validateFactRecords } from "../shared/factBank/factBank";
import { solveSharedFractionOfChain } from "../shared/math/fractionOfCore";
import { evaluateLocalAnswerGate } from "../shared/questionTargetGate";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { ensureLazyClientBanksLoaded, tryInstantClientSolve } from "../src/utils/instantClientSolver";
import { createRetryableLoader } from "../src/utils/lazyClientBanks";

let passed = 0;
async function ok(name: string, run: () => void | Promise<void>): Promise<void> {
  await run();
  passed++;
  console.log(`[PASS] ${name}`);
}

const LAMP = "Siapa penemu bola lampu?";
const letterless = (s: string) => s.replace(/^[A-H]\.\s*/, "");

async function server(question: string): Promise<{ answer: string; modelUsed?: string }> {
  clearCache();
  return processCerdasCermatQuery({ question, mode: "AUTO", localOnly: true });
}

async function main() {
  await ensureLazyClientBanksLoaded();

  // PG positif: varian nama sah dikenali di browser dan server.
  for (const [q, expected] of [
    [`${LAMP} A. Thomas Edison B. Albert Einstein`, "A. Thomas Edison"],
    [`${LAMP} A. Albert Einstein B. Edison`, "B. Edison"],
    [`${LAMP} A. Thomas Alva Edison B. Albert Einstein`, "A. Thomas Alva Edison"],
    ["Mata uang Jepang adalah? A. Won B. Yen C. Yuan", "B. Yen"],
    ["Siapa pelukis Mona Lisa? A. Vincent van Gogh B. Leonardo da Vinci", "B. Leonardo da Vinci"],
  ]) {
    await ok(`PG positif: ${q}`, async () => {
      assert.ok(lookupFactBank(parseQuestionTarget(q)));
      assert.ok(knowledgeGraphStore.lookup(parseQuestionTarget(q)));
      assert.equal(tryInstantClientSolve(q, "AUTO")?.answer, expected);
      assert.equal(letterless((await server(q)).answer), letterless(expected));
    });
  }

  await ok("PG negasi tetap mengeliminasi opsi yang cocok", async () => {
    const q = "Siapa yang bukan penemu bola lampu? A. Thomas Edison B. Albert Einstein";
    assert.equal(tryInstantClientSolve(q, "AUTO")?.answer, "B. Albert Einstein");
    assert.equal((await server(q)).answer, "B. Albert Einstein");
  });

  for (const q of [
    `${LAMP} A. Edison B. Thomas Edison`,
    `${LAMP} A. Albert Einstein B. Isaac Newton`,
  ]) {
    await ok(`PG ambigu/tanpa opsi cocok tetap abstain: ${q}`, async () => {
      assert.equal(lookupFactBank(parseQuestionTarget(q)), null);
      assert.equal(knowledgeGraphStore.lookup(parseQuestionTarget(q)), null);
      assert.equal(tryInstantClientSolve(q, "AUTO") ?? null, null);
      assert.equal((await server(q)).answer, "TIDAK PASTI");
    });
  }

  await ok("Target Gate menerima opsi terverifikasi dan menolak opsi salah", () => {
    const question = `${LAMP} A. Thomas Edison B. Albert Einstein`;
    const target = parseQuestionTarget(question);
    const expectedAnswer = knowledgeGraphStore.lookupExpectedForGate(question, target);
    const gate = (answer: string) =>
      evaluateLocalAnswerGate({ question, target, answer, modelUsed: "local-fact-bank-engine", expectedAnswer }).allowed;
    assert.equal(gate("A. Thomas Edison"), true);
    assert.equal(gate("B. Albert Einstein"), false);
  });

  for (const q of [
    "Apa ibu kota Zarnia?",
    "Siapa Wakil Presiden pertama Indonesia?",
    "Negara dengan penduduk terbanyak saat ini?",
  ]) {
    await ok(`tetap eskalasi: ${q}`, async () => {
      assert.equal(tryInstantClientSolve(q, "AUTO") ?? null, null);
      assert.equal((await server(q)).answer, "TIDAK PASTI");
    });
  }

  for (const [q, expected] of [
    ["Siapa pelukis Mona Lisa?", "Leonardo da Vinci"],
    ["Mona Lisa dilukis oleh siapa?", "Leonardo da Vinci"],
    ["Siapa yang melukis The Scream?", "Edvard Munch"],
    ["Gas apa yang paling banyak di atmosfer Bumi?", "Nitrogen"],
    ["Gas terbanyak di atmosfer adalah?", "Nitrogen"],
    ["Gas yang paling banyak terdapat di atmosfer planet Mars adalah?", "Karbon dioksida"],
  ]) {
    await ok(`fakta bersumber: ${q}`, async () => {
      assert.equal(tryInstantClientSolve(q, "AUTO")?.answer, expected);
      assert.equal((await server(q)).answer, expected);
    });
  }

  for (const q of [
    "Gas rumah kaca yang paling banyak di atmosfer adalah?",
    "Gas terbanyak kedua di atmosfer Bumi adalah?",
    "Gas terbanyak di atmosfer Matahari adalah?",
    "Siapa pelukis terkenal asal Belanda?",
  ]) {
    await ok(`target berbeda tidak dijawab FactBank: ${q}`, () => {
      assert.equal(lookupFactBank(parseQuestionTarget(q)), null);
    });
  }

  await ok("seluruh fakta lolos validasi sumber dan konflik alias", () => {
    assert.deepEqual(validateFactRecords(FACT_BANK_FACTS), []);
  });

  await ok("loader mencoba lagi setelah gagal dan berbagi satu proses muat", async () => {
    let calls = 0;
    const loader = createRetryableLoader(async () => {
      calls++;
      if (calls === 1) throw new Error("chunk gagal");
      return "siap";
    });
    const [a, b] = await Promise.allSettled([loader.load(), loader.load()]);
    assert.equal(a.status, "rejected");
    assert.equal(b.status, "rejected");
    assert.equal(calls, 1);
    assert.equal(loader.current(), null);
    assert.deepEqual(await Promise.all([loader.load(), loader.load()]), ["siap", "siap"]);
    assert.equal(await loader.load(), "siap");
    assert.equal(calls, 2);
  });

  await ok("pecahan berantai tetap benar setelah gcd memakai nilai mutlak", () => {
    assert.match(JSON.stringify(solveSharedFractionOfChain("2/3 dari 3/4 dari 80")), /40/);
  });

  await ok("validasi request aman untuk body non-objek", () => {
    for (const body of [undefined, null, "teks", 5]) {
      const result = validateQueryInput(body, null);
      assert.ok(result.ok && result.value.sessionId === "default" && result.value.clientTurns.length === 0);
    }
    const good = validateQueryInput({ question: "1+1", clientTurns: [null, { question: "a", answer: "b" }] }, null);
    assert.ok(good.ok && good.value.clientTurns.length === 1);
  });

  await ok("route bebas void impor; error analyze disanitasi dan approve tercatat", () => {
    for (const name of ["answerRoutes", "deepseekAndBalanceRoutes", "duelRoutes", "errorAndCurationRoutes"]) {
      const src = readFileSync(new URL(`../server/routes/${name}.ts`, import.meta.url), "utf8");
      assert.doesNotMatch(src, /^void \w+;/m, name);
    }
    const src = readFileSync(new URL("../server/routes/errorAndCurationRoutes.ts", import.meta.url), "utf8");
    assert.match(src, /sanitizeDiagnosticText\(getErrorMessage\(err, "Failed to analyze/);
    assert.match(src, /recordHandledCatch\("routes\.curation\.approve", err\)/);
  });

  console.log(`\nALL ${passed} v1.4.48 REGRESSION TESTS PASSED`);
  process.exit(0);
}

main().catch((err) => {
  console.error("FAIL:", err);
  process.exit(1);
});
