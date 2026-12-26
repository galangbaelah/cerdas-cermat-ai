/**
 * Aggregate per-pipe latency telemetry (p50 / p95 / max / mean) for PIPE_1..PIPE_4.
 * Strictly numeric & categorical — zero question or answer text is ever recorded.
 */
import type { QuizExecutionPipe } from "./fourPipeRouter";

export interface PipeLatencyBucketSummary {
  pipe: QuizExecutionPipe;
  count: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
  meanMs: number;
  cacheHits: number;
  fallbacks: number;
}

export interface PipeLatencyMetricsSnapshot {
  pipes: Record<QuizExecutionPipe, PipeLatencyBucketSummary>;
  totalRequests: number;
}

const ALL_PIPES: QuizExecutionPipe[] = [
  "PIPE_1_DETERMINISTIC_MATH",
  "PIPE_2_VERIFIED_KNOWLEDGE_GRAPH",
  "PIPE_3_SEARCH_FIRST_GROUNDED",
  "PIPE_4_COMPLEX_REASONING",
];

const MAX_SAMPLES_PER_PIPE = 500;

interface InternalPipeBucket {
  samples: number[];
  count: number;
  cacheHits: number;
  fallbacks: number;
}

const buckets = new Map<QuizExecutionPipe, InternalPipeBucket>();

function ensureBucket(pipe: QuizExecutionPipe): InternalPipeBucket {
  let b = buckets.get(pipe);
  if (!b) {
    b = { samples: [], count: 0, cacheHits: 0, fallbacks: 0 };
    buckets.set(pipe, b);
  }
  return b;
}

function round2(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100) / 100;
}

function computePercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const rank = Math.ceil((p / 100) * sorted.length) - 1;
  const idx = Math.max(0, Math.min(sorted.length - 1, rank));
  return round2(sorted[idx]);
}

export function classifyPipeForTiming(input: {
  intentCategory?: string;
  modelUsed?: string;
  searchMs?: number;
  engine?: string;
}): QuizExecutionPipe {
  const model = (input.modelUsed || "").toLowerCase();
  if (model.includes("fact-bank") || model.includes("knowledge-graph") || model.includes("instant-knowledge-bank")) {
    return "PIPE_2_VERIFIED_KNOWLEDGE_GRAPH";
  }
  if (input.intentCategory === "MATH" || model.includes("deterministic-engine") || model.includes("math")) {
    return "PIPE_1_DETERMINISTIC_MATH";
  }
  if (
    input.intentCategory === "FRESH_FACT" ||
    (typeof input.searchMs === "number" && input.searchMs > 0)
  ) {
    return "PIPE_3_SEARCH_FIRST_GROUNDED";
  }
  return "PIPE_4_COMPLEX_REASONING";
}

export function recordPipeExecution(entry: {
  pipe: QuizExecutionPipe;
  latencyMs: number;
  cached?: boolean;
  fallbackUsed?: boolean;
}): void {
  const bucket = ensureBucket(entry.pipe);
  const ms = Number.isFinite(entry.latencyMs) && entry.latencyMs >= 0 ? entry.latencyMs : 0;
  bucket.count += 1;
  if (entry.cached) bucket.cacheHits += 1;
  if (entry.fallbackUsed) bucket.fallbacks += 1;
  bucket.samples.push(ms);
  if (bucket.samples.length > MAX_SAMPLES_PER_PIPE) {
    bucket.samples.shift();
  }
}

export function getPipeLatencyMetrics(): PipeLatencyMetricsSnapshot {
  const pipes = {} as Record<QuizExecutionPipe, PipeLatencyBucketSummary>;
  let totalRequests = 0;

  for (const pipe of ALL_PIPES) {
    const b = ensureBucket(pipe);
    totalRequests += b.count;
    const sorted = [...b.samples].sort((a, z) => a - z);
    const sum = sorted.reduce((acc, v) => acc + v, 0);
    pipes[pipe] = {
      pipe,
      count: b.count,
      p50Ms: computePercentile(sorted, 50),
      p95Ms: computePercentile(sorted, 95),
      maxMs: sorted.length > 0 ? round2(sorted[sorted.length - 1]) : 0,
      meanMs: sorted.length > 0 ? round2(sum / sorted.length) : 0,
      cacheHits: b.cacheHits,
      fallbacks: b.fallbacks,
    };
  }

  return { pipes, totalRequests };
}

export function resetPipeLatencyMetrics(): void {
  buckets.clear();
}
