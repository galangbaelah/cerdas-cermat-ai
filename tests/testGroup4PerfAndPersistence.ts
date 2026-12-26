import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { executeWikiSearch } from "../server/wikiSearch";
import { runParallelSearchFirstGrounding } from "../server/fourPipeRouter";
import { ensureLazyClientBanksLoaded, tryInstantClientSolve } from "../src/utils/instantClientSolver";
import {
  exportPersistenceSnapshot,
  importPersistenceSnapshot,
} from "../server/persistenceSnapshot";
import { knowledgeGraphStore } from "../server/knowledgeGraphStore";
import { resetFactCurationForTest, exportFactCandidates } from "../server/factCurationQueue";
import { addErrorRecord, clearErrorRecords, reloadErrorQueue } from "../server/errorFeedback";
import {
  ENGINE_CACHE_KEY_PREFIX,
  clearLearnedCacheInMemory,
  reloadLearnedCacheFromDisk,
  setLearnedCache,
} from "../server/learnedCache";

test("executeWikiSearch honors AbortSignal and skips caching aborted fetches", async () => {
  const origFetch = globalThis.fetch;
  let fetchAborted = false;
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    return await new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener(
        "abort",
        () => {
          fetchAborted = true;
          reject(new DOMException("Aborted", "AbortError"));
        },
        { once: true }
      );
    });
  }) as typeof fetch;

  try {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 25);
    const res = await executeWikiSearch("Sejarah Perjanjian Linggajati Indonesia", {
      timeoutMs: 1500,
      signal: controller.signal,
    });
    assert.equal(res.success, false);
    assert.equal(res.error, "Aborted");
    assert.equal(fetchAborted, true, "expected underlying fetch signal to abort");
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("runParallelSearchFirstGrounding aborts wikiPromise when Serper AnswerBox wins early", async () => {
  const origFetch = globalThis.fetch;
  const origSerperKey = process.env.SERPER_API_KEY;
  process.env.SERPER_API_KEY = "test-serper-key";
  let wikiAborted = false;

  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const urlStr = String(url);
    if (urlStr.includes("google.serper.dev")) {
      return new Response(
        JSON.stringify({
          answerBox: { title: "Ibu Kota Test", answer: "Testopolis" },
          organic: [{ title: "Test", link: "https://example.org/test", snippet: "Testopolis adalah jawabannya." }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (urlStr.includes("wikipedia.org")) {
      return await new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => {
            wikiAborted = true;
            reject(new DOMException("Aborted", "AbortError"));
          },
          { once: true }
        );
      });
    }
    return new Response("{}", { status: 404 });
  }) as typeof fetch;

  try {
    const res = await runParallelSearchFirstGrounding("Siapa penemu Perjanjian XyzTest?", {
      isFreshFact: false,
      budgetMs: 1200,
    });
    assert.equal(res.searchEngineUsed, "WEB_SEARCH");
    assert.equal(res.directAnswer, "Testopolis");
    assert.equal(wikiAborted, true, "expected wikiPromise to be aborted on Serper AnswerBox early return");
  } finally {
    globalThis.fetch = origFetch;
    if (origSerperKey === undefined) delete process.env.SERPER_API_KEY;
    else process.env.SERPER_API_KEY = origSerperKey;
  }
});

test("lazy client banks load asynchronously and resolve riddle & knowledge bank hits", async () => {
  await ensureLazyClientBanksLoaded();
  const riddle = tryInstantClientSolve("Apa yang punya gigi tapi tidak bisa menggigit?", "AUTO");
  assert.ok(riddle && /sisir/i.test(riddle.answer), `expected Sisir, got ${riddle?.answer}`);
  const fact = tryInstantClientSolve("Apa ibu kota Jepang?", "AUTO");
  assert.ok(fact && /tokyo/i.test(fact.answer), `expected Tokyo, got ${fact?.answer}`);
});

test("persistence snapshot exports & imports approvedFacts, errorQueue, and current-version learnedCache", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cc-persist-test-"));
  const origDataDir = process.env.CERDAS_DATA_DIR;
  process.env.CERDAS_DATA_DIR = tmpDir;

  try {
    knowledgeGraphStore.reload();
    resetFactCurationForTest();
    reloadErrorQueue();
    reloadLearnedCacheFromDisk();

    await knowledgeGraphStore.appendApprovedFact({
      entityId: "approved_test_persist",
      entityName: "Negara Uji Backup",
      entityType: "COUNTRY",
      relation: "CAPITAL",
      answer: "Kota Backup",
      answerType: "CITY",
      aliases: ["Negara Uji Backup"],
      source: "https://example.org/backup",
      verifiedAt: "2026-12-26",
      confidence: 0.99,
      temporalScope: "historical",
    });

    addErrorRecord({
      question: "Soal uji backup?",
      aiAnswer: "Salah",
      expectedAnswer: "Benar",
      userMarkedWrong: true,
    });

    const freshKey = `${ENGINE_CACHE_KEY_PREFIX}BACKUP_TEST_KEY`;
    setLearnedCache(freshKey, {
      answer: "Jawaban Backup",
      category: "UMUM",
      confidence: 95,
      explanation: "",
      mode: "AUTO",
      detectedType: "FAKTUAL",
      question: "Soal cache backup",
      latencyMs: 100,
      timestamp: new Date().toISOString(),
      modelUsed: "deepseek-v4-flash",
      engine: "DEEPSEEK",
      fallbackUsed: false,
      reliabilityVerified: true,
    });

    const snap = exportPersistenceSnapshot();
    assert.equal(snap.counts.approvedFacts, 1);
    assert.equal(snap.counts.errorQueue, 1);
    assert.equal(snap.counts.learnedCache, 1);
    assert.equal(exportFactCandidates().length, 0);

    // Wipe runtime files and state, then restore via import (injecting one stale cache key)
    fs.rmSync(path.join(tmpDir, "approved_facts.json"), { force: true });
    clearErrorRecords();
    clearLearnedCacheInMemory();
    knowledgeGraphStore.reload();
    assert.equal(knowledgeGraphStore.getApprovedFacts().length, 0);

    const summary = await importPersistenceSnapshot(
      {
        data: {
          ...snap.data,
          learnedCache: {
            ...snap.data.learnedCache,
            "ENG:19990101.0:STALE": {
              data: snap.data.learnedCache[freshKey].data,
              timestamp: Date.now(),
            },
          },
        },
      },
      "replace"
    );

    assert.equal(summary.approvedFacts.imported, 1);
    assert.equal(summary.errorQueue.imported, 1);
    assert.equal(summary.learnedCache.imported, 1);
    assert.equal(summary.learnedCache.skipped, 1, "stale-version learned cache key must be rejected");
    assert.equal(knowledgeGraphStore.getApprovedFacts().length, 1);
  } finally {
    if (origDataDir === undefined) delete process.env.CERDAS_DATA_DIR;
    else process.env.CERDAS_DATA_DIR = origDataDir;
    knowledgeGraphStore.reload();
    resetFactCurationForTest();
    reloadErrorQueue();
    reloadLearnedCacheFromDisk();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
