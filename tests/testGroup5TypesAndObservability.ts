import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  getHandledCatchSummary,
  getSafeErrorName,
  recordHandledCatch,
  resetHandledCatchSummary,
} from "../shared/catchTelemetry";
import {
  classifyPipeForTiming,
  getPipeLatencyMetrics,
  recordPipeExecution,
  resetPipeLatencyMetrics,
} from "../server/pipeLatencyMetrics";

test("recordHandledCatch tracks aggregate counts and never leaks error messages or Q/A text", () => {
  resetHandledCatchSummary();
  recordHandledCatch("unit.secretScope", new TypeError("SECRET_QUESTION_TEXT_SHOULD_NOT_APPEAR"));
  recordHandledCatch("unit.secretScope", new DOMException("Aborted request", "AbortError"));

  const summary = getHandledCatchSummary();
  const entry = summary["unit.secretScope"];
  assert.ok(entry);
  assert.equal(entry.count, 2);
  assert.equal(entry.abortCount, 1);
  assert.equal(entry.lastErrorName, "AbortError");
  assert.equal(getSafeErrorName(new SyntaxError("hidden")), "SyntaxError");

  const serialized = JSON.stringify(summary);
  assert.equal(serialized.includes("SECRET_QUESTION_TEXT_SHOULD_NOT_APPEAR"), false);
  assert.equal(serialized.includes("Aborted request"), false);
  resetHandledCatchSummary();
});

test("pipeLatencyMetrics computes exact p50, p95, max, mean, cacheHits, and fallbacks per pipe", () => {
  resetPipeLatencyMetrics();
  for (const ms of [1, 2, 3, 4, 5, 6, 7, 8, 9, 100]) {
    recordPipeExecution({ pipe: "PIPE_1_DETERMINISTIC_MATH", latencyMs: ms, cached: ms === 1 });
  }
  recordPipeExecution({ pipe: "PIPE_3_SEARCH_FIRST_GROUNDED", latencyMs: 650, fallbackUsed: true });
  recordPipeExecution({ pipe: "PIPE_3_SEARCH_FIRST_GROUNDED", latencyMs: 1200 });

  const snapshot = getPipeLatencyMetrics();
  assert.equal(snapshot.totalRequests, 12);

  const p1 = snapshot.pipes.PIPE_1_DETERMINISTIC_MATH;
  assert.equal(p1.count, 10);
  assert.equal(p1.p50Ms, 5);
  assert.equal(p1.p95Ms, 100);
  assert.equal(p1.maxMs, 100);
  assert.equal(p1.cacheHits, 1);

  const p3 = snapshot.pipes.PIPE_3_SEARCH_FIRST_GROUNDED;
  assert.equal(p3.count, 2);
  assert.equal(p3.p50Ms, 650);
  assert.equal(p3.p95Ms, 1200);
  assert.equal(p3.fallbacks, 1);

  assert.equal(
    classifyPipeForTiming({ modelUsed: "fact-bank-v2" }),
    "PIPE_2_VERIFIED_KNOWLEDGE_GRAPH"
  );
  assert.equal(
    classifyPipeForTiming({ intentCategory: "MATH", modelUsed: "local-deterministic-engine" }),
    "PIPE_1_DETERMINISTIC_MATH"
  );
  assert.equal(
    classifyPipeForTiming({ searchMs: 280, modelUsed: "deepseek-v4-flash" }),
    "PIPE_3_SEARCH_FIRST_GROUNDED"
  );
  resetPipeLatencyMetrics();
});

test("core server boundary files contain zero empty catch blocks", () => {
  const emptyCatchRe = /catch\s*(?:\(\s*[^)]*\s*\))?\s*\{\s*(?:\/\/[^\r\n]*\s*)*\}/;
  for (const file of [
    "server.ts",
    "server/routes/answerRoutes.ts",
    "server/routes/duelRoutes.ts",
    "server/routes/errorAndCurationRoutes.ts",
    "server/routes/deepseekAndBalanceRoutes.ts",
    "server/fourPipeRouter.ts",
    "server/bangunWebEngine.ts",
    "server/groqEngine.ts",
    "server/knowledgeGraphStore.ts",
    "server/learnedCache.ts",
    "server/wikiSearch.ts",
  ]) {
    const src = fs.readFileSync(file, "utf8");
    assert.equal(emptyCatchRe.test(src), false, `Found empty catch block in ${file}`);
  }
});
