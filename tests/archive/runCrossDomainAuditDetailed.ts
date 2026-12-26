/**
 * Detailed Cross-Domain 360 Diagnostic Runner
 * Runs all 360 questions, captures exact passes and failures, records latency and engines,
 * and saves detailed failure records into /tmp/cross_domain_failures_detailed.json
 */
import { CROSS_DOMAIN_CASES } from "./testCrossDomain300";
import { processCerdasCermatQuery } from "../../server/aiEngine";
import * as fs from "fs";

interface FailureRecord {
  testId: string;
  category: string;
  question: string;
  expected: string;
  actual: string;
  engine: string;
  latencyMs: number;
  rootCauseCategory?: string;
  rootCauseDetail?: string;
  relatedFile?: string;
  relatedFunction?: string;
}

async function runAudit() {
  console.log("Starting Cross-Domain 360 Diagnostic Audit...");
  const failures: FailureRecord[] = [];
  const passes: string[] = [];
  const allResults: any[] = [];

  for (let i = 0; i < CROSS_DOMAIN_CASES.length; i++) {
    const tc = CROSS_DOMAIN_CASES[i];
    const start = Date.now();
    try {
      const res = await processCerdasCermatQuery({ question: tc.question });
      const ok = tc.expected.test(res.answer);
      const latency = res.latencyMs || (Date.now() - start);

      const record = {
        testId: tc.id,
        category: tc.category,
        question: tc.question,
        expected: tc.expected.toString(),
        actual: res.answer,
        engine: res.engine || "UNKNOWN",
        latencyMs: latency,
        modelUsed: res.modelUsed || "",
      };

      allResults.push({ ...record, ok });

      if (ok) {
        passes.push(tc.id);
      } else {
        failures.push(record);
        console.log(`[FAIL] ${tc.id} [${tc.category}]: "${tc.question}" -> Actual: "${res.answer}" | Expected: ${tc.expected}`);
      }
    } catch (err: any) {
      const record = {
        testId: tc.id,
        category: tc.category,
        question: tc.question,
        expected: tc.expected.toString(),
        actual: `ERROR: ${err?.message || "Unknown error"}`,
        engine: "ERROR",
        latencyMs: Date.now() - start,
      };
      failures.push(record);
      allResults.push({ ...record, ok: false });
      console.log(`[ERROR] ${tc.id} [${tc.category}]: "${tc.question}" -> ${err?.message}`);
    }

    if ((i + 1) % 40 === 0 || i === CROSS_DOMAIN_CASES.length - 1) {
      console.log(`[PROGRESS] ${i + 1}/360 processed | Pass: ${passes.length} | Fail: ${failures.length}`);
    }

    // Small delay to be gentle on external rate limits if not local
    await new Promise((r) => setTimeout(r, 60));
  }

  const score = `${passes.length}/${CROSS_DOMAIN_CASES.length} (${((passes.length / CROSS_DOMAIN_CASES.length) * 100).toFixed(1)}%)`;
  console.log(`\n================================================================`);
  console.log(`DIAGNOSTIC AUDIT COMPLETE: ${score}`);
  console.log(`Total Failures: ${failures.length}`);
  console.log(`================================================================\n`);

  fs.writeFileSync("/tmp/cross_domain_failures_detailed.json", JSON.stringify(failures, null, 2));
  fs.writeFileSync("/tmp/cross_domain_all_results.json", JSON.stringify(allResults, null, 2));
}

runAudit().catch(console.error);
