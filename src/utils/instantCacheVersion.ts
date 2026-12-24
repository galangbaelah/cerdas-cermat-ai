/**
 * Client instant-cache engine version.
 *
 * MUST stay in sync with ENGINE_CACHE_VERSION in server/learnedCache.ts
 * (guarded by server/testCacheVersion20261214.ts). Bump both whenever
 * answering behaviour changes.
 *
 * Why this exists (live evidence 2026-12-14): after server fixes went
 * live, repeat questions still returned pre-fix wrong answers labelled
 * CACHE. The culprit was this browser cache: it is checked before the
 * backend (tryInstantClientSolve in instantClientSolver.ts), persists in
 * localStorage for 7 days, and its storage key / entry keys carried no
 * engine version, so the server-side cache versioning never got a chance
 * to apply. Versioning the storage key, every entry, and every entry key
 * makes answers cached by a previous deployment unreadable.
 */
export const CLIENT_ENGINE_CACHE_VERSION = "20261215.44";

export const INSTANT_CACHE_STORAGE_KEY = `cerdas_cermat_instant_cache_v3_${CLIENT_ENGINE_CACHE_VERSION}`;

/** Storage keys written by deployments without engine versioning. */
export const LEGACY_INSTANT_CACHE_STORAGE_KEYS = [
  "cerdas_cermat_instant_cache_v1",
  "cerdas_cermat_instant_cache_v2",
] as const;

export interface VersionedInstantCacheEntry {
  answer: string;
  timestamp: number;
  /** Engine version that produced this answer; absent on legacy entries. */
  engineCacheVersion?: string;
}

/**
 * An entry is only readable if it was written by the current engine
 * version and is still within TTL. Legacy entries (no version field, or
 * an older version) are rejected even if they are fresh.
 */
export function isCurrentInstantCacheEntry(
  entry: unknown,
  now: number,
  ttlMs: number
): entry is VersionedInstantCacheEntry {
  if (!entry || typeof entry !== "object") return false;
  const e = entry as VersionedInstantCacheEntry;
  return (
    e.engineCacheVersion === CLIENT_ENGINE_CACHE_VERSION &&
    typeof e.answer === "string" &&
    e.answer.trim().length > 0 &&
    typeof e.timestamp === "number" &&
    now - e.timestamp <= ttlMs
  );
}
