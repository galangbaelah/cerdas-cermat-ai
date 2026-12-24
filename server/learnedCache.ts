/**
 * Persistent Disk-Backed Learned Answers Cache
 * Location: server/learnedCache.ts
 *
 * Stores high-confidence, static AI & Web Search answers to disk
 * (server/data/learned_answers.json) so repeat questions stay ~1 ms even across
 * server restarts. Local deterministic answers, uncertain outputs, simulated runs,
 * and temporal/freshness queries are intentionally excluded.
 */

import fs from "fs";
import path from "path";
import type { EngineAnswerResult } from "./aiEngine";

/**
 * Engine cache version. Bump this whenever answering behaviour changes
 * (routing, solvers, validators, prompts) so answers cached by a previous
 * deployment are never served again. Evidence 2026-12-14: after a fix went
 * live, previously-asked questions still returned the old wrong answers
 * labelled CACHE from this persistent disk cache (14-day TTL), while
 * reworded variants were answered correctly by the new code.
 * Every semantic cache key is prefixed with ENGINE_CACHE_KEY_PREFIX, and
 * persisted entries without the current prefix are dropped on load.
 *
 * MUST stay in sync with CLIENT_ENGINE_CACHE_VERSION in
 * src/utils/instantCacheVersion.ts (guarded by
 * server/testCacheVersion20261214.ts): the browser instant cache is
 * checked before the backend, so server-only versioning is not enough —
 * that gap is exactly why stale answers survived the 20261214.1 bump.
 */
export const ENGINE_CACHE_VERSION = "20261215.56";
export const ENGINE_CACHE_KEY_PREFIX = `ENG:${ENGINE_CACHE_VERSION}:`;

const LEARNED_CACHE_DIR = path.resolve(process.cwd(), "server/data");
const LEARNED_CACHE_FILE = path.join(LEARNED_CACHE_DIR, "learned_answers.json");
const MAX_LEARNED_ENTRIES = 1500;
const LEARNED_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const FLUSH_DEBOUNCE_MS = 800;

interface LearnedCacheRecord {
  data: EngineAnswerResult;
  timestamp: number;
}

const learnedMap = new Map<string, LearnedCacheRecord>();
let initialized = false;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let bypassInMemory = false;

function initOnce(): void {
  if (initialized) return;
  initialized = true;
  try {
    if (!fs.existsSync(LEARNED_CACHE_FILE)) return;
    const raw = fs.readFileSync(LEARNED_CACHE_FILE, "utf-8");
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return;
    const now = Date.now();
    for (const [k, v] of Object.entries(parsed)) {
      // Drop entries written by an older engine deployment (see
      // ENGINE_CACHE_VERSION): they may hold answers the current code
      // would no longer produce.
      if (!k.startsWith(ENGINE_CACHE_KEY_PREFIX)) continue;
      const rec = v as LearnedCacheRecord;
      if (
        rec &&
        rec.data &&
        typeof rec.data.answer === "string" &&
        rec.data.answer.trim().length > 0 &&
        typeof rec.timestamp === "number" &&
        now - rec.timestamp <= LEARNED_TTL_MS
      ) {
        learnedMap.set(k, rec);
      }
    }
  } catch {
    // Non-fatal: start with empty learned cache if file is absent or corrupt
  }
}

function scheduleFlush(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(async () => {
    flushTimer = null;
    try {
      await fs.promises.mkdir(LEARNED_CACHE_DIR, { recursive: true });
      const payload: Record<string, LearnedCacheRecord> = {};
      for (const [k, v] of learnedMap.entries()) {
        payload[k] = v;
      }
      const tmpFile = `${LEARNED_CACHE_FILE}.tmp.${process.pid}`;
      await fs.promises.writeFile(tmpFile, JSON.stringify(payload), "utf-8");
      await fs.promises.rename(tmpFile, LEARNED_CACHE_FILE);
    } catch {
      // Ignore background disk persistence errors
    }
  }, FLUSH_DEBOUNCE_MS);
  if (typeof flushTimer.unref === "function") {
    flushTimer.unref();
  }
}

export function getLearnedCache(key: string): EngineAnswerResult | null {
  if (bypassInMemory) return null;
  initOnce();
  const entry = learnedMap.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > LEARNED_TTL_MS) {
    learnedMap.delete(key);
    scheduleFlush();
    return null;
  }
  // Refresh LRU order
  learnedMap.delete(key);
  learnedMap.set(key, entry);
  return {
    ...entry.data,
    cached: true,
    latencyMs: 1,
    providerLatencyMs: undefined,
    searchLatencyMs: undefined,
  };
}

export function setLearnedCache(key: string, data: EngineAnswerResult): void {
  if (!key || !data?.answer) return;
  const trimmed = data.answer.trim();
  if (!trimmed || /^(?:tidak\s+pasti|ambigu|premise\s+mismatch)/i.test(trimmed)) return;
  if (data.engine === "LOCAL") return;
  if (data.reliabilityVerified === false) return;
  if (typeof data.confidence === "number" && data.confidence < 85) return;
  if (data.detectedType === "TEMPORAL_FUTURE_UNRESOLVED" || data.detectedType === "EXTERNAL_FAILURE") return;
  if (data.knowledgeGapStatus === "EXTERNAL_FAILURE" || data.knowledgeGapStatus === "AMBIGUOUS" || data.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE") {
    return;
  }

  bypassInMemory = false;
  initOnce();

  if (learnedMap.size >= MAX_LEARNED_ENTRIES) {
    const oldestKey = learnedMap.keys().next().value;
    if (oldestKey !== undefined) learnedMap.delete(oldestKey);
  }
  learnedMap.delete(key);
  learnedMap.set(key, {
    data: {
      ...data,
      cached: false,
    },
    timestamp: Date.now(),
  });
  scheduleFlush();
}

export function invalidateLearnedCache(key: string): boolean {
  if (!key) return false;
  initOnce();
  const existed = learnedMap.delete(key);
  if (existed) {
    scheduleFlush();
  }
  return existed;
}

export function updateLearnedCache(key: string, data: EngineAnswerResult): boolean {
  if (!key || !data?.answer) return false;
  invalidateLearnedCache(key);
  setLearnedCache(key, data);
  return learnedMap.has(key);
}

export function clearLearnedCacheInMemory(): void {
  learnedMap.clear();
  initialized = true;
  bypassInMemory = true;
}

export function getLearnedCacheSize(): number {
  initOnce();
  return learnedMap.size;
}
