import { queryBangunWebDeepSeek, type BangunWebBenchmarkResult } from "../bangunWebEngine";
import {
  buildSemanticCacheKey,
  getSemanticCache,
  setSemanticCache,
  cacheWithSemanticTtl,
  clearAllSemanticCache,
} from "../semanticCache";
import type { EngineAnswerResult } from "./aiTypesAndErrors";

interface PreFireVerifyJob {
  promise: Promise<BangunWebBenchmarkResult>;
  createdAt: number;
}
const PREFIRE_VERIFY_TTL_MS = 25000;
const preFireVerifyJobs = new Map<string, PreFireVerifyJob>();

function startPreFiredVerification(question: string, mode: string): string {
  const now = Date.now();
  // Clean up stale entries
  for (const [k, job] of preFireVerifyJobs.entries()) {
    if (now - job.createdAt > PREFIRE_VERIFY_TTL_MS) {
      preFireVerifyJobs.delete(k);
    }
  }
  while (preFireVerifyJobs.size >= 40) {
    const oldest = preFireVerifyJobs.keys().next().value;
    if (!oldest) break;
    preFireVerifyJobs.delete(oldest);
  }

  const jobId = `vf_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const promise = queryBangunWebDeepSeek({
    question,
    mode,
    timeoutMs: 7500,
    maxRetries: 0,
    promptVariant: "optimized",
    reasoningEffort: "none",
  }).catch((err: any) => ({
    answer: "",
    model: "deepseek-v4-flash",
    provider: "bangunweb",
    latencyMs: Date.now() - now,
    success: false,
    error: err?.message || "Pre-fired verification failed",
  }));

  preFireVerifyJobs.set(jobId, { promise, createdAt: now });
  return jobId;
}

export function consumePreFiredVerification(jobId?: string): Promise<BangunWebBenchmarkResult> | null {
  if (!jobId) return null;
  const job = preFireVerifyJobs.get(jobId);
  if (!job) return null;
  preFireVerifyJobs.delete(jobId);
  if (Date.now() - job.createdAt > PREFIRE_VERIFY_TTL_MS) {
    return null;
  }
  return job.promise;
}

// Inflight request deduplication map
const inflightRequests = new Map<string, Promise<EngineAnswerResult>>();

function createCacheKey(
  mode: string,
  question: string,
  image?: { mimeType: string; data: string } | null,
  contextSignature?: string
): string {
  return buildSemanticCacheKey({ mode, question, image, contextSignature });
}

function getFromCache(key: string, questionText?: string): EngineAnswerResult | null {
  return getSemanticCache(key, questionText);
}

function setInCache(key: string, data: EngineAnswerResult, ttlMs?: number): void {
  setSemanticCache(key, data, ttlMs, data.question);
}

function cacheWithTemporalTtl(
  key: string,
  data: EngineAnswerResult,
  questionText: string,
  hasContextDependency = false
): void {
  cacheWithSemanticTtl(key, data, questionText, hasContextDependency);
}

export function clearCache(): void {
  inflightRequests.clear();
  clearAllSemanticCache(true);
}
export {
  startPreFiredVerification,
  inflightRequests,
  createCacheKey,
  getFromCache,
  setInCache,
  cacheWithTemporalTtl,
};
