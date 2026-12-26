import { CROSS_DOMAIN_CASES } from "./testCrossDomain300";
import { processCerdasCermatQuery } from "../../server/aiEngine";
import * as fs from "fs";

async function main() {
  console.log("Analyzing all 360 CROSS_DOMAIN_CASES...");
  const failures: any[] = [];
  const passes: any[] = [];

  for (let i = 0; i < CROSS_DOMAIN_CASES.length; i++) {
    const c = CROSS_DOMAIN_CASES[i];
    try {
      const res = await processCerdasCermatQuery({ question: c.question });
      const ok = c.expected.test(res.answer);
      if (ok) {
        passes.push(c.id);
      } else {
        failures.push({
          id: c.id,
          category: c.category,
          question: c.question,
          expected: c.expected.toString(),
          actual: res.answer,
          engine: res.engine,
          latencyMs: res.latencyMs,
          modelUsed: res.modelUsed,
        });
      }
    } catch (e: any) {
      failures.push({
        id: c.id,
        category: c.category,
        question: c.question,
        expected: c.expected.toString(),
        actual: `ERROR: ${e?.message}`,
        engine: "ERROR",
        latencyMs: 0,
      });
    }
  }

  console.log(`Passed: ${passes.length}/360 (${((passes.length/360)*100).toFixed(1)}%)`);
  console.log(`Failed: ${failures.length}`);
  fs.writeFileSync("/tmp/exact_360_failures.json", JSON.stringify(failures, null, 2));
}

main().catch(console.error);
