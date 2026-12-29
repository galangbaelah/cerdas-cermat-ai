import { recordHandledCatch } from "../shared/catchTelemetry";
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
import { isAnswerBackedBySource, UNSOURCED_ANSWER_TTL_MS } from "../shared/answerEvidence";
import { getPersistentDataDir, resolveSafeDataPath } from "./dataDir";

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
export const ENGINE_CACHE_VERSION = "20261229.80";
export const ENGINE_CACHE_KEY_PREFIX = `ENG:${ENGINE_CACHE_VERSION}:`;

const MAX_LEARNED_ENTRIES = 1500;
const LEARNED_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const FLUSH_DEBOUNCE_MS = 800;

/**
 * Umur dihitung dari isi jawaban, bukan disimpan sebagai kolom baru, jadi format
 * learned_answers.json dan berkas backup lama tetap sama.
 */
function isRecordAlive(rec: LearnedCacheRecord, now: number): boolean {
  return now - rec.timestamp <= (isAnswerBackedBySource(rec.data) ? LEARNED_TTL_MS : UNSOURCED_ANSWER_TTL_MS);
}

function getLearnedCacheFile(): string {
  return resolveSafeDataPath("learned_answers.json");
}

export interface LearnedCacheRecord {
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
    const file = getLearnedCacheFile();
    if (!fs.existsSync(file)) return;
    const raw = fs.readFileSync(file, "utf-8");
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
        isRecordAlive(rec, now)
      ) {
        learnedMap.set(k, rec);
      }
    }
  } catch (err) { recordHandledCatch("server.learnedCache.1", err); }
}

async function flushLearnedCacheNow(): Promise<void> {
  const dir = getPersistentDataDir();
  const file = getLearnedCacheFile();
  await fs.promises.mkdir(dir, { recursive: true });
  const payload: Record<string, LearnedCacheRecord> = {};
  for (const [k, v] of learnedMap.entries()) {
    payload[k] = v;
  }
  const tmpFile = `${file}.tmp.${process.pid}.${Date.now()}`;
  await fs.promises.writeFile(tmpFile, JSON.stringify(payload), "utf-8");
  await fs.promises.rename(tmpFile, file);
}

function scheduleFlush(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(async () => {
    flushTimer = null;
    try {
      await flushLearnedCacheNow();
    } catch (err) { recordHandledCatch("server.learnedCache.2", err); }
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
  if (!isRecordAlive(entry, Date.now())) {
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

/** Hapus hanya entri yang cocok; mengembalikan jumlah yang terhapus. */
export function invalidateLearnedCacheWhere(matches: (key: string, data: EngineAnswerResult) => boolean): number {
  initOnce();
  const doomed = [...learnedMap].filter(([key, rec]) => matches(key, rec.data)).map(([key]) => key);
  for (const key of doomed) learnedMap.delete(key);
  if (doomed.length > 0) scheduleFlush();
  return doomed.length;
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

export function reloadLearnedCacheFromDisk(): void {
  bypassInMemory = false;
  learnedMap.clear();
  initialized = false;
  initOnce();
}

export function exportLearnedCacheEntries(): Record<string, LearnedCacheRecord> {
  initOnce();
  const out: Record<string, LearnedCacheRecord> = {};
  for (const [k, v] of learnedMap.entries()) {
    out[k] = v;
  }
  return out;
}

export async function importLearnedCacheEntries(
  entries: Record<string, LearnedCacheRecord>,
  strategy: "merge" | "replace" = "merge"
): Promise<{ imported: number; skipped: number; total: number }> {
  bypassInMemory = false;
  initOnce();
  if (strategy === "replace") {
    learnedMap.clear();
  }
  const now = Date.now();
  let imported = 0;
  let skipped = 0;
  for (const [k, rec] of Object.entries(entries || {})) {
    if (
      k.startsWith(ENGINE_CACHE_KEY_PREFIX) &&
      rec &&
      rec.data &&
      typeof rec.data.answer === "string" &&
      rec.data.answer.trim().length > 0 &&
      typeof rec.timestamp === "number" &&
      isRecordAlive(rec, now)
    ) {
      if (learnedMap.size >= MAX_LEARNED_ENTRIES) {
        const oldestKey = learnedMap.keys().next().value;
        if (oldestKey !== undefined) learnedMap.delete(oldestKey);
      }
      learnedMap.set(k, rec);
      imported++;
    } else {
      skipped++;
    }
  }
  await flushLearnedCacheNow();
  return { imported, skipped, total: learnedMap.size };
}

export function getLearnedCacheSize(): number {
  initOnce();
  return learnedMap.size;
}
