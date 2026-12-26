/**
 * Redeploy-safe persistent data directory resolver.
 * Set `CERDAS_DATA_DIR` to a mounted volume (e.g. `/data/cerdas-cermat`) so
 * `approved_facts.json`, `fact_candidates.json`, `error_queue.json`, and
 * `learned_answers.json` survive container redeploys.
 */
import fs from "node:fs";
import path from "node:path";

export function getPersistentDataDir(): string {
  const configured = (process.env.CERDAS_DATA_DIR || "").trim();
  const dir = configured
    ? path.resolve(configured)
    : path.resolve(process.cwd(), "server/data");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function resolveSafeDataPath(relativeFile: string): string {
  const base = getPersistentDataDir();
  const resolved = path.resolve(base, relativeFile);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new Error("Unsafe persistent data path");
  }
  return resolved;
}
