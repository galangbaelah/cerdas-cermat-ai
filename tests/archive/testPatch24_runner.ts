/**
 * CERDAS CERMAT AI — PATCH #24 MASTER TEST SUITE RUNNER
 * Location: server/testPatch24_runner.ts
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { TEST_CASES_24_PART1, TestCase24 } from "./testPatch24";
import { TEST_CASES_24_PART2 } from "./testPatch24_part2";
import { TEST_CASES_24_PART3 } from "./testPatch24_part3";

export async function runPatch24TestSuite() {
  console.log("================================================================================");
  console.log("CERDAS CERMAT AI — PATCH #24 UNIVERSAL REASONING AUDIT & STRESS SUITE");
  console.log("================================================================================\n");

  const allTests: TestCase24[] = [
    ...TEST_CASES_24_PART1,
    ...TEST_CASES_24_PART2,
    ...TEST_CASES_24_PART3,
  ];

  let passed = 0;
  let failed = 0;
  const latencies: number[] = [];
  const failures: Array<{ id: string; q: string; expected: string; actual: string }> = [];

  const startAll = Date.now();

  for (const tc of allTests) {
    const t0 = Date.now();
    try {
      const res = await processCerdasCermatQuery({ question: tc.question });
      const elapsed = Date.now() - t0;
      latencies.push(elapsed);
      const isPass = tc.validate(res.answer);

      if (isPass) {
        passed++;
        console.log(`[PASS] [${tc.id}] (${tc.domain} | ${tc.structure}) ${tc.question.slice(0, 45)}... -> "${res.answer}" (${elapsed}ms)`);
      } else {
        failed++;
        console.error(`[FAIL] [${tc.id}] (${tc.domain} | ${tc.structure}) ${tc.question}`);
        console.error(`       Expected: ${tc.expectedDescription}`);
        console.error(`       Actual:   "${res.answer}" (${elapsed}ms)`);
        failures.push({ id: tc.id, q: tc.question, expected: tc.expectedDescription, actual: res.answer });
      }
    } catch (err: any) {
      failed++;
      console.error(`[ERROR] [${tc.id}] Error: ${err?.message || err}`);
      failures.push({ id: tc.id, q: tc.question, expected: tc.expectedDescription, actual: `ERROR: ${err?.message}` });
    }
  }

  const totalTime = Date.now() - startAll;
  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length * 0.5)] || 0;
  const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;
  const p99 = latencies[Math.floor(latencies.length * 0.99)] || 0;
  const avg = Math.round(totalTime / allTests.length);

  console.log("\n================================================================================");
  console.log("PATCH #24 STRESS TEST AUDIT SUMMARY");
  console.log("================================================================================");
  console.log(`Total Tested: ${allTests.length}`);
  console.log(`Passed: ${passed} (${((passed / allTests.length) * 100).toFixed(1)}%) | Failed: ${failed}`);
  console.log(`Total Time: ${totalTime}ms | Avg Latency: ${avg}ms`);
  console.log(`P50: ${p50}ms | P95: ${p95}ms | P99: ${p99}ms`);
  console.log("================================================================================\n");

  if (failures.length > 0) {
    console.error("FAILURES DETAIL:");
    for (const f of failures) {
      console.error(`- [${f.id}] "${f.q}" => Expected: ${f.expected}, Got: "${f.actual}"`);
    }
  }

  return { passed, failed, total: allTests.length, p50, p95, p99, avg, failures };
}

if (process.argv[1]?.endsWith("testPatch24_runner.ts")) {
  runPatch24TestSuite();
}
