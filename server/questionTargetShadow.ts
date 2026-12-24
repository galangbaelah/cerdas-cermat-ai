/**
 * Stage-1 shadow instrumentation for the shared question-target parser.
 *
 * Records aggregate metadata only. Question text, answer text, entity text,
 * PINs, and secrets are never stored or logged here.
 */
import type { QuestionTarget } from "../shared/questionTargetParser";

export interface QuestionTargetShadowResultMeta {
  engine: string;
  confidence: number;
  cached?: boolean;
}

export interface QuestionTargetShadowMetrics {
  total: number;
  byRelation: Record<string, number>;
  byEngine: Record<string, number>;
  byConfidenceBucket: Record<string, number>;
  disagreements: Record<string, number>;
  parserLatencyMs: {
    count: number;
    average: number;
    p95: number;
    max: number;
  };
}

let enabled = process.env.CERDAS_TARGET_SHADOW !== "0";
let total = 0;
const byRelation: Record<string, number> = {};
const byEngine: Record<string, number> = {};
const byConfidenceBucket: Record<string, number> = {};
const disagreements: Record<string, number> = {};
const parserLatencies: number[] = [];
const MAX_LATENCY_SAMPLES = 1000;

function increment(bucket: Record<string, number>, key: string): void {
  bucket[key] = (bucket[key] ?? 0) + 1;
}

function confidenceBucket(confidence: number): string {
  if (confidence >= 0.9) return ">=0.90";
  if (confidence >= 0.8) return "0.80-0.89";
  if (confidence >= 0.5) return "0.50-0.79";
  return "<0.50";
}

export function isQuestionTargetShadowEnabled(): boolean {
  return enabled;
}

export function setQuestionTargetShadowEnabled(value: boolean): void {
  enabled = value;
}

export function recordQuestionTargetShadow(
  target: QuestionTarget,
  result: QuestionTargetShadowResultMeta,
  parserLatencyMs: number,
): void {
  if (!enabled) return;
  total++;
  increment(byRelation, target.relation ?? "UNKNOWN");
  increment(byEngine, result.engine || "UNKNOWN");
  increment(byConfidenceBucket, confidenceBucket(target.confidence));

  const answeredLocally = result.engine === "LOCAL" && !result.cached;
  if (answeredLocally && target.ambiguities.length > 0) {
    increment(disagreements, "parser_ambiguous_local_answer");
  }
  if (answeredLocally && !target.relation) {
    increment(disagreements, "parser_abstain_local_answer");
  }
  if (answeredLocally && target.confidence < 0.5) {
    increment(disagreements, "parser_low_confidence_local_answer");
  }
  if (!answeredLocally && target.confidence >= 0.9 && target.relation) {
    increment(disagreements, "parser_confident_escalated");
  }

  if (Number.isFinite(parserLatencyMs) && parserLatencyMs >= 0) {
    parserLatencies.push(parserLatencyMs);
    if (parserLatencies.length > MAX_LATENCY_SAMPLES) {
      parserLatencies.splice(0, parserLatencies.length - MAX_LATENCY_SAMPLES);
    }
  }
}

export function getQuestionTargetShadowMetrics(): QuestionTargetShadowMetrics {
  const sorted = [...parserLatencies].sort((a, b) => a - b);
  const count = sorted.length;
  const average = count ? sorted.reduce((sum, value) => sum + value, 0) / count : 0;
  const p95 = count ? sorted[Math.min(count - 1, Math.ceil(count * 0.95) - 1)] : 0;
  return {
    total,
    byRelation: { ...byRelation },
    byEngine: { ...byEngine },
    byConfidenceBucket: { ...byConfidenceBucket },
    disagreements: { ...disagreements },
    parserLatencyMs: {
      count,
      average: Math.round(average * 100) / 100,
      p95: Math.round(p95 * 100) / 100,
      max: count ? Math.round(sorted[count - 1] * 100) / 100 : 0,
    },
  };
}

export function clearQuestionTargetShadowMetrics(): void {
  total = 0;
  for (const bucket of [byRelation, byEngine, byConfidenceBucket, disagreements]) {
    for (const key of Object.keys(bucket)) delete bucket[key];
  }
  parserLatencies.length = 0;
}
