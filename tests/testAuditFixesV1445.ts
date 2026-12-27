import { getPersistentDataDir } from "../server/dataDir";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";
import { solveEnglishQuick, solveSimplePresentMcq } from "../src/utils/englishQuickSolver";
import { tryLocalCerdasCermatFast } from "../server/aiEngine";
import { requiredAnswerSlots } from "../server/hedgedExternal";
import { classifyExecutionPipe } from "../server/fourPipeRouter";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { knowledgeGraphStore } from "../server/knowledgeGraphStore";
import { APP_CHANGELOG, APP_VERSION_NUMBER } from "../src/constants/appVersion";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed++;
  console.log(`PASS: ${name}`);
}

async function main() {
  await test("Boolean True/False statement is not hijacked by FactBank entity return (#40)", async () => {
    const q = "Ibu kota Jepang adalah Tokyo. Benar atau Salah?";
    const clientHit = tryInstantClientSolve(q, "AUTO");
    assert.notEqual(clientHit?.answer, "Tokyo");
    const serverHit = await tryLocalCerdasCermatFast(q, "AUTO");
    assert.notEqual(serverHit?.answer, "Tokyo");
    const pipe = classifyExecutionPipe({
      question: q,
      target: parseQuestionTarget(q),
      hasOptions: false,
      isMathOrCalculation: false,
      isFreshFact: false,
      isRiddle: false,
      hasImage: false,
      hasKnowledgeGraphHit: false,
    });
    assert.equal(pipe, "PIPE_4_COMPLEX_REASONING");
  });

  await test("Discount word problem is not rejected as live PRICE (#6)", async () => {
    const q = "Sebuah baju harga awalnya Rp200.000 mendapat diskon 25%. Berapa harga yang harus dibayar?";
    const target = parseQuestionTarget(q);
    assert.notEqual(target.relation, "PRICE");
    const serverHit = await tryLocalCerdasCermatFast(q, "AUTO");
    assert.ok(serverHit && /150\.000|150000/.test(serverHit.answer), `got: ${serverHit?.answer}`);
  });

  await test("English Quick Solver supports (V2)/(V3), plurals, antonyms, and simple-present MCQ (#11-#15)", () => {
    assert.equal(solveEnglishQuick('What is the past tense (V2) of "go"?')?.answer, "went");
    assert.equal(solveEnglishQuick('What is the past participle (V3) of "write"?')?.answer, "written");
    assert.equal(tryInstantClientSolve('What is the plural form of "child"?', "AUTO")?.answer, "children");
    assert.equal(tryInstantClientSolve('What is the antonym of "ancient"?', "AUTO")?.answer, "modern");
    assert.equal(
      solveSimplePresentMcq("She ____ to school every morning.", { A: "go", B: "goes", C: "going", D: "gone" })?.answer,
      "B. goes"
    );
    assert.equal(
      tryInstantClientSolve("She ____ to school every morning. A. go B. goes C. going D. gone", "AUTO")?.answer,
      "B. goes"
    );
  });

  await test("requiredAnswerSlots avoids false 2-slot rejection on singular 'antara X dan Y' (#44-#45)", () => {
    assert.equal(requiredAnswerSlots("Siapa pemenang final Piala Dunia 2022 antara Argentina dan Prancis?"), 1);
    assert.equal(requiredAnswerSlots("Kapan perang antara Pangeran Diponegoro dan Belanda dimulai?"), 1);
    assert.equal(requiredAnswerSlots("Bahasa resmi Jepang dan Korea Selatan apa?"), 2);
    assert.equal(requiredAnswerSlots("Sebutkan dua hewan yang bukan mamalia"), 2);
  });

  await test("Combined FPB/KPK and multiplicative age ratio word problems solve locally (#5, #8)", async () => {
    const fpbKpk = await tryLocalCerdasCermatFast("FPB dan KPK dari 12 dan 18 adalah?", "AUTO");
    assert.ok(fpbKpk && fpbKpk.answer.includes("6") && fpbKpk.answer.includes("36"), `got: ${fpbKpk?.answer}`);
    const age = await tryLocalCerdasCermatFast(
      "Umur Budi 2 kali umur Andi. Jika jumlah umur mereka 36 tahun, berapa umur Budi?",
      "AUTO"
    );
    assert.ok(age && /24/.test(age.answer), `got: ${age?.answer}`);
  });

  await test("KnowledgeGraphStore prioritizes owner-approved facts over built-in facts", async () => {
    const approvedPath = path.join(getPersistentDataDir(), "approved_facts.json");
    const existed = fs.existsSync(approvedPath);
    const backup = existed ? fs.readFileSync(approvedPath, "utf8") : "";
    try {
      await knowledgeGraphStore.appendApprovedFact({
        entityId: "japan",
        entityName: "Jepang",
        entityType: "COUNTRY",
        relation: "CAPITAL",
        answer: "Kyoto (uji override)",
        answerType: "CITY",
        aliases: ["Jepang", "Japan"],
        source: "https://example.test/override",
        verifiedAt: "2026-12-26",
        confidence: 0.99,
        temporalScope: "static",
      });
      const hit = knowledgeGraphStore.lookup(parseQuestionTarget("Apa ibu kota Jepang?"));
      assert.equal(hit?.answer, "Kyoto (uji override)");
    } finally {
      if (existed) fs.writeFileSync(approvedPath, backup, "utf8");
      else if (fs.existsSync(approvedPath)) fs.unlinkSync(approvedPath);
      knowledgeGraphStore.reload();
    }
  });

  await test("Changelog has unique version keys and synced cache versions", () => {
    const pkgVersion = (
      JSON.parse(fs.readFileSync(path.resolve("package.json"), "utf8")) as { version: string }
    ).version;
    assert.equal(APP_VERSION_NUMBER, pkgVersion);
    assert.equal(ENGINE_CACHE_VERSION, CLIENT_ENGINE_CACHE_VERSION);
    const versions = APP_CHANGELOG.map((c) => c.version);
    assert.equal(new Set(versions).size, versions.length, "Duplicate version key in APP_CHANGELOG");
  });

  console.log(`\nALL ${passed} v1.4.45 REGRESSION TESTS PASSED`);
}

await main().catch((err) => {
  console.error("FAIL:", err);
  process.exit(1);
});
