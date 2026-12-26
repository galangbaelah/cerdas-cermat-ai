/**
 * Privacy-safe aggregate telemetry for handled catch blocks.
 * Strictly stores developer-authored static `scope` identifiers, error class names,
 * abort counts, and timestamps — NEVER `err.message`, stack traces, or user Q/A text.
 */

export interface HandledCatchStats {
  count: number;
  abortCount: number;
  lastErrorName: string;
  lastAt: string;
}

const MAX_STATIC_SCOPES = 128;
const catchRegistry = new Map<string, HandledCatchStats>();

export function isAbortLikeError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { name?: unknown; code?: unknown };
  return e.name === "AbortError" || e.code === "ABORT_ERR";
}

export function getSafeErrorName(err: unknown): string {
  if (err instanceof Error) {
    return (err.name || "Error").slice(0, 40);
  }
  if (err && typeof err === "object" && typeof (err as { name?: unknown }).name === "string") {
    return ((err as { name: string }).name || "ObjectError").slice(0, 40);
  }
  if (err === null || err === undefined) return "None";
  return typeof err;
}

export function getErrorMessage(err: unknown, fallback = "Terjadi kesalahan"): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err.trim()) return err;
  return fallback;
}

export function recordHandledCatch(scope: string, err?: unknown): void {
  const safeScope = (scope || "unknown").slice(0, 64);
  const now = new Date().toISOString();
  const abort = isAbortLikeError(err);
  const errorName = getSafeErrorName(err);

  const existing = catchRegistry.get(safeScope);
  if (existing) {
    existing.count += 1;
    if (abort) existing.abortCount += 1;
    existing.lastErrorName = errorName;
    existing.lastAt = now;
    return;
  }

  if (catchRegistry.size >= MAX_STATIC_SCOPES) {
    const oldestKey = catchRegistry.keys().next().value;
    if (oldestKey !== undefined) catchRegistry.delete(oldestKey);
  }

  catchRegistry.set(safeScope, {
    count: 1,
    abortCount: abort ? 1 : 0,
    lastErrorName: errorName,
    lastAt: now,
  });
}

export function getHandledCatchSummary(): Record<string, HandledCatchStats> {
  const out: Record<string, HandledCatchStats> = {};
  for (const [scope, stats] of catchRegistry.entries()) {
    out[scope] = { ...stats };
  }
  return out;
}

export function resetHandledCatchSummary(): void {
  catchRegistry.clear();
}
