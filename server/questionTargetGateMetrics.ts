/**
 * Agregat metadata gerbang target + alasan fallback + ledger token.
 * Hanya angka/kategori: tidak pernah menyimpan isi soal, jawaban, entitas,
 * PIN, atau secret. Dibaca lewat endpoint di balik PIN.
 */
export interface TargetGateMetrics {
  gate: {
    total: number;
    allowed: number;
    rejected: number;
    byReason: Record<string, number>;
    byRelation: Record<string, number>;
    latencyAvgMs: number;
    latencyMaxMs: number;
  };
  fallback: {
    total: number;
    byReason: Record<string, number>;
    byRoute: Record<string, number>;
  };
  ledger: {
    requests: number;
    billedTokens: number;
    promptTokens: number;
    completionTokens: number;
    reasoningTokens: number;
  };
}

const gate = { total: 0, allowed: 0, rejected: 0, byReason: {} as Record<string, number>, byRelation: {} as Record<string, number>, latencyTotalMs: 0, latencyMaxMs: 0 };
const fallback = { total: 0, byReason: {} as Record<string, number>, byRoute: {} as Record<string, number> };
const ledger = { requests: 0, billedTokens: 0, promptTokens: 0, completionTokens: 0, reasoningTokens: 0 };

function bump(map: Record<string, number>, key: string): void {
  map[key] = (map[key] || 0) + 1;
}

export function recordTargetGateDecision(input: {
  allowed: boolean;
  reason: string;
  relation?: string | null;
  latencyMs?: number;
}): void {
  gate.total += 1;
  if (input.allowed) gate.allowed += 1;
  else gate.rejected += 1;
  bump(gate.byReason, input.reason.split(":")[0]);
  bump(gate.byRelation, input.relation || "NONE");
  const latency = Math.max(0, input.latencyMs || 0);
  gate.latencyTotalMs += latency;
  gate.latencyMaxMs = Math.max(gate.latencyMaxMs, latency);
}

export type FallbackReason =
  | "timeout" | "empty_response" | "validator_rejected" | "network_error"
  | "rate_limited" | "provider_unavailable" | "unknown_error";

export function classifyFallbackReason(error: unknown): FallbackReason {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? "");
  const lower = text.toLowerCase();
  if (/timeout|timed out|abort|deadline/.test(lower)) return "timeout";
  if (/empty|kosong|no content|blank/.test(lower)) return "empty_response";
  if (/validator|intent mismatch|rejected|tidak valid/.test(lower)) return "validator_rejected";
  if (/429|rate.?limit|too many/.test(lower)) return "rate_limited";
  if (/network|fetch failed|econn|socket|dns/.test(lower)) return "network_error";
  if (/unavailable|503|502|overloaded|cooldown/.test(lower)) return "provider_unavailable";
  return "unknown_error";
}

export function recordFallbackReason(input: {
  from: string;
  to: string;
  reason: FallbackReason | string;
  billedTokens?: number;
}): void {
  fallback.total += 1;
  bump(fallback.byReason, input.reason);
  bump(fallback.byRoute, `${input.from}->${input.to}`);
  if (input.billedTokens) ledger.billedTokens += Math.max(0, Math.round(input.billedTokens));
}

export function recordTokenLedger(input: {
  billedTokens?: number;
  promptTokens?: number;
  completionTokens?: number;
  reasoningTokens?: number;
}): void {
  ledger.requests += 1;
  ledger.billedTokens += Math.max(0, Math.round(input.billedTokens || 0));
  ledger.promptTokens += Math.max(0, Math.round(input.promptTokens || 0));
  ledger.completionTokens += Math.max(0, Math.round(input.completionTokens || 0));
  ledger.reasoningTokens += Math.max(0, Math.round(input.reasoningTokens || 0));
}

export function getTargetGateMetrics(): TargetGateMetrics {
  return {
    gate: {
      total: gate.total,
      allowed: gate.allowed,
      rejected: gate.rejected,
      byReason: { ...gate.byReason },
      byRelation: { ...gate.byRelation },
      latencyAvgMs: gate.total ? gate.latencyTotalMs / gate.total : 0,
      latencyMaxMs: gate.latencyMaxMs,
    },
    fallback: {
      total: fallback.total,
      byReason: { ...fallback.byReason },
      byRoute: { ...fallback.byRoute },
    },
    ledger: { ...ledger },
  };
}

export function resetTargetGateMetricsForTest(): void {
  gate.total = 0; gate.allowed = 0; gate.rejected = 0;
  gate.byReason = {}; gate.byRelation = {}; gate.latencyTotalMs = 0; gate.latencyMaxMs = 0;
  fallback.total = 0; fallback.byReason = {}; fallback.byRoute = {};
  ledger.requests = 0; ledger.billedTokens = 0; ledger.promptTokens = 0;
  ledger.completionTokens = 0; ledger.reasoningTokens = 0;
}
