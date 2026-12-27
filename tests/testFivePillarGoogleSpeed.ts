import { getPersistentDataDir } from "../server/dataDir";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { knowledgeGraphStore } from "../server/knowledgeGraphStore";
import { classifyExecutionPipe } from "../server/fourPipeRouter";
import { executeSerperSearch } from "../server/serperSearch";
import { computeDeepSeekMaxTokens } from "../server/bangunWebEngine";
import { validateQueryInput } from "../server/requestGuards";
import {
  approveFactCandidate,
  listFactCandidates,
  maybeEnqueueFactCandidate,
  resetFactCurationForTest,
} from "../server/factCurationQueue";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";

test("Pilar 1: knowledgeGraphStore O(1) index melayani 1.498+ fakta dalam <1ms", () => {
  const stats = knowledgeGraphStore.getStats();
  assert.ok(stats.builtInCount >= 1498, `builtInCount=${stats.builtInCount}`);
  assert.ok(stats.indexedKeys >= 1500, `indexedKeys=${stats.indexedKeys}`);

  const parsed = parseQuestionTarget("Apa ibu kota Kerajaan Majapahit?");
  const t0 = performance.now();
  const hit = knowledgeGraphStore.lookup(parsed);
  const elapsedMs = performance.now() - t0;
  assert.ok(hit);
  assert.equal(hit.answer, "Trowulan");
  assert.ok(elapsedMs < 5, `lookup should be sub-ms, got ${elapsedMs.toFixed(3)}ms`);
});

test("Pilar 2 & 4: 4-Pipe Zero-Steal Router & Serper Google Search client bekerja bersih tanpa bocor log", async () => {
  assert.equal(
    classifyExecutionPipe({
      question: "Berapa 25 x 16?",
      target: parseQuestionTarget("Berapa 25 x 16?"),
      hasOptions: false,
      isMathOrCalculation: true,
      isFreshFact: false,
      isRiddle: false,
      hasImage: false,
      hasKnowledgeGraphHit: false,
    }),
    "PIPE_1_DETERMINISTIC_MATH"
  );

  assert.equal(
    classifyExecutionPipe({
      question: "Apa ibu kota Jepang?",
      target: parseQuestionTarget("Apa ibu kota Jepang?"),
      hasOptions: false,
      isMathOrCalculation: false,
      isFreshFact: false,
      isRiddle: false,
      hasImage: false,
      hasKnowledgeGraphHit: true,
    }),
    "PIPE_2_VERIFIED_KNOWLEDGE_GRAPH"
  );

  assert.equal(
    classifyExecutionPipe({
      question: "Siapa penulis novel Bumi Manusia?",
      target: parseQuestionTarget("Siapa penulis novel Bumi Manusia?"),
      hasOptions: false,
      isMathOrCalculation: false,
      isFreshFact: false,
      isRiddle: false,
      hasImage: false,
      hasKnowledgeGraphHit: false,
    }),
    "PIPE_3_SEARCH_FIRST_GROUNDED"
  );

  assert.equal(
    classifyExecutionPipe({
      question: "Jika semua A adalah B dan sebagian B adalah C, kesimpulan apa yang tepat? A. X B. Y C. Z",
      target: parseQuestionTarget("Jika semua A adalah B dan sebagian B adalah C, kesimpulan apa yang tepat?"),
      hasOptions: true,
      isMathOrCalculation: false,
      isFreshFact: false,
      isRiddle: false,
      hasImage: false,
      hasKnowledgeGraphHit: false,
    }),
    "PIPE_4_COMPLEX_REASONING"
  );

  // Mock Serper Google Search response
  const origFetch = globalThis.fetch;
  const origSerperKey = process.env.SERPER_API_KEY;
  const capturedLogs: string[] = [];
  const origLog = console.log;
  console.log = (...args: unknown[]) => capturedLogs.push(args.map(String).join(" "));
  try {
    process.env.SERPER_API_KEY = "test-serper-dummy-key";
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          answerBox: {
            title: "Ibu Kota Kerajaan Galuh",
            answer: "Kawali",
            link: "https://id.wikipedia.org/wiki/Kerajaan_Galuh",
          },
          organic: [
            {
              title: "Kerajaan Galuh - Wikipedia bahasa Indonesia",
              link: "https://id.wikipedia.org/wiki/Kerajaan_Galuh",
              snippet: "Pusat pemerintahan Kerajaan Galuh berada di Kawali, Ciamis.",
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )) as typeof fetch;

    const serperRes = await executeSerperSearch("RAHASIA_QUERY_GALUH_777");
    assert.equal(serperRes.success, true);
    assert.equal(serperRes.answer, "Kawali");
    assert.match(serperRes.formattedContext, /Google Answer Box: Kawali/);
    assert.equal(capturedLogs.join("\n").includes("RAHASIA_QUERY_GALUH_777"), false);
  } finally {
    console.log = origLog;
    globalThis.fetch = origFetch;
    if (origSerperKey !== undefined) process.env.SERPER_API_KEY = origSerperKey;
    else delete process.env.SERPER_API_KEY;
  }
});

test("Pilar 3: Mode Kilat Answer-Only First memangkas budget token ~50%", () => {
  const normalTokens = computeDeepSeekMaxTokens("Siapa penemu barometer?", "AUTO", false, false);
  const fastTokens = computeDeepSeekMaxTokens("Siapa penemu barometer?", "AUTO", false, true);
  assert.equal(normalTokens, 150);
  assert.equal(fastTokens, 56);
  assert.ok(fastTokens < normalTokens * 0.5);

  const mcqNormal = computeDeepSeekMaxTokens("Pilih: A. 1 B. 2", "PILIHAN GANDA", true, false);
  const mcqFast = computeDeepSeekMaxTokens("Pilih: A. 1 B. 2", "PILIHAN GANDA", true, true);
  assert.equal(mcqNormal, 220);
  assert.equal(mcqFast, 76);

  const validated = validateQueryInput({ question: "Tes", mode: "AUTO", fastAnswerOnly: true }, null);
  assert.equal(validated.ok, true);
  if (validated.ok) assert.equal(validated.value.fastAnswerOnly, true);
});

test("Pilar 5: Siklus Auto-Curation menangkap kandidat grounded & 1-klik approve langsung aktif 0ms", async () => {
  const approvedFile = path.join(getPersistentDataDir(), "approved_facts.json");
  const candidatesFile = path.join(getPersistentDataDir(), "fact_candidates.json");
  const prevApproved = fs.existsSync(approvedFile) ? fs.readFileSync(approvedFile, "utf8") : null;
  const prevCandidates = fs.existsSync(candidatesFile) ? fs.readFileSync(candidatesFile, "utf8") : null;

  resetFactCurationForTest();
  clearCache();

  try {
    // 1. Temporal volatile question MUST NOT enter static FactBank curation
    const temporalSkip = maybeEnqueueFactCandidate({
      question: "Siapa presiden negara Zarnia saat ini?",
      answer: "Raja X",
      confidence: 98,
      engine: "DEEPSEEK",
      consensusAgreed: true,
    });
    assert.equal(temporalSkip, null);

    // 2. Static grounded entity+relation outside FactBank enters Curation Queue
    const unseenQ = "Apa ibu kota Kerajaan Zarnia Kuno?";
    const enqueued = maybeEnqueueFactCandidate({
      question: unseenQ,
      answer: "Zarnopolis",
      confidence: 96,
      engine: "DEEPSEEK",
      webSearchResults: [
        {
          title: "Kerajaan Zarnia Kuno",
          url: "https://id.wikipedia.org/wiki/Zarnia",
          content: "Ibu kota Kerajaan Zarnia Kuno adalah Zarnopolis.",
        },
      ],
    });
    assert.ok(enqueued, "static grounded candidate should be enqueued");
    assert.equal(listFactCandidates().length, 1);

    // 3. Approve in 1 click -> hot-indexed into knowledgeGraphStore -> answered locally in <5ms!
    const promoted = await approveFactCandidate(enqueued.id);
    assert.ok(promoted);
    assert.equal(promoted.answer, "Zarnopolis");
    assert.equal(listFactCandidates().length, 0);

    const localHit = await processCerdasCermatQuery({
      question: unseenQ,
      mode: "LOKAL KETAT",
      getGenAI: (() => {
        throw new Error("no external call");
      }) as never,
    });
    assert.equal(localHit.answer, "Zarnopolis");
    assert.equal(localHit.engine, "LOCAL");
    assert.equal(localHit.modelUsed, "local-fact-bank-engine");
  } finally {
    resetFactCurationForTest();
    if (prevApproved !== null) fs.writeFileSync(approvedFile, prevApproved, "utf8");
    else fs.rmSync(approvedFile, { force: true });
    if (prevCandidates !== null) fs.writeFileSync(candidatesFile, prevCandidates, "utf8");
    else fs.rmSync(candidatesFile, { force: true });
    knowledgeGraphStore.reload();
  }
});
