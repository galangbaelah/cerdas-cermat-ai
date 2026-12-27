/**
 * Single-process fast orchestrator for `npm run test:local-all`.
 *
 * Previously `test:local-all` spawned 44 separate `npm run test:...` / `tsx`
 * OS processes sequentially (~3-5 minutes on Windows), re-parsing 25,000+ lines
 * of TypeScript modules 44 times. Running those 44 pure-local regression suites
 * sequentially inside a single `tsx` process cuts startup & JIT overhead by ~10x
 * while keeping full per-suite isolation and exit-code checking.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { clearCache } from "../server/aiEngine";

// Suites clear and rewrite the learned cache, so never point them at the real server/data.
const isolatedDataDir = mkdtempSync(path.join(os.tmpdir(), "cerdas-tests-"));
process.env.CERDAS_DATA_DIR = isolatedDataDir;
process.on("exit", () => rmSync(isolatedDataDir, { recursive: true, force: true }));

const pkg = JSON.parse(readFileSync(path.resolve("package.json"), "utf8")) as {
  scripts: Record<string, string>;
};

const requestedScripts = process.argv.slice(2);
if (requestedScripts.length === 0) {
  console.error("[FAST LOCAL RUNNER] No script names supplied.");
  process.exit(1);
}

const origExit = process.exit.bind(process);
let interceptedExitCode: number | null = null;
(process as { exit: typeof process.exit }).exit = ((code?: number | string | null) => {
  const numeric = typeof code === "number" ? code : code ? Number(code) : 0;
  interceptedExitCode = Number.isFinite(numeric) ? numeric : 1;
  throw new Error(`__SUITE_EXIT_${interceptedExitCode}__`);
}) as typeof process.exit;

const tAllStart = performance.now();
let completedSuites = 0;

for (let idx = 0; idx < requestedScripts.length; idx++) {
  const scriptName = requestedScripts[idx];
  const cmd = pkg.scripts[scriptName];
  if (!cmd) {
    console.error(`[FAST LOCAL RUNNER] Missing script "${scriptName}" in package.json`);
    origExit(1);
  }
  const match = cmd.match(/tsx\s+(\S+\.ts)/);
  if (!match) {
    console.error(`[FAST LOCAL RUNNER] Could not resolve .ts entry from "${scriptName}": ${cmd}`);
    origExit(1);
  }

  const relFile = match[1];
  const absFile = path.resolve(relFile);
  const fileUrl = `${pathToFileURL(absFile).href}?suite=${idx}`;

  clearCache();
  interceptedExitCode = null;
  process.exitCode = 0;

  const t0 = performance.now();
  console.log(`\n=== [${idx + 1}/${requestedScripts.length}] ${scriptName} (${relFile}) ===`);
  try {
    await import(fileUrl);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (interceptedExitCode !== null) {
      if (interceptedExitCode !== 0) {
        console.error(`[FAST LOCAL RUNNER] Suite ${scriptName} exited with code ${interceptedExitCode}`);
        origExit(interceptedExitCode);
      }
    } else {
      console.error(`[FAST LOCAL RUNNER] Suite ${scriptName} threw unhandled error:`, msg);
      origExit(1);
    }
  }

  if (process.exitCode && process.exitCode !== 0) {
    console.error(`[FAST LOCAL RUNNER] Suite ${scriptName} set non-zero exitCode=${process.exitCode}`);
    origExit(Number(process.exitCode));
  }

  completedSuites++;
  console.log(`--- [${scriptName}] OK in ${(performance.now() - t0).toFixed(0)}ms ---`);
}

const totalSec = ((performance.now() - tAllStart) / 1000).toFixed(2);
console.log(`\n[FAST LOCAL RUNNER] All ${completedSuites}/${requestedScripts.length} suites PASSED in ${totalSec}s`);
origExit(0);
