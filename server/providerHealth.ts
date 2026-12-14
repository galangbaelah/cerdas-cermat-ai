/**
 * PROVIDER HEALTH, CIRCUIT COOLDOWN & ROUTE TELEMETRY TRACKER
 * Location: server/providerHealth.ts
 *
 * Tracks rolling latency, consecutive failures, and adaptive cooldown state
 * per inference engine (LOCAL, GROQ, DEEPSEEK, GEMINI) so the Intelligent Latency Router
 * avoids burning timeout budgets on degraded external providers.
 */

import type { EngineType } from "./autoRouter";

export interface ProviderHealthStats {
  engine: EngineType;
  successCount: number;
  failureCount: number;
  consecutiveFailures: number;
  rollingAvgLatencyMs: number;
  lastLatencyMs?: number;
  lastSuccessAt?: number;
  lastFailureAt?: number;
  lastErrorType?: string;
  cooldownUntilMs: number;
  healthy: boolean;
}

export interface RouteDecisionRecord {
  timestamp: string;
  questionPreview: string;
  selectedEngine: EngineType;
  reason: string;
  tier?: string;
  cacheHit?: boolean;
  latencyMs: number;
  fallbackUsed?: boolean;
}

interface InternalHealthState {
  successCount: number;
  failureCount: number;
  consecutiveFailures: number;
  rollingAvgLatencyMs: number;
  lastLatencyMs?: number;
  lastSuccessAt?: number;
  lastFailureAt?: number;
  lastErrorType?: string;
  cooldownUntilMs: number;
}

const DEFAULT_DEGRADED_COOLDOWN_MS = 20_000;
const RATE_LIMIT_COOLDOWN_MS = 25_000;
const MAX_ROUTE_HISTORY = 100;

const healthMap = new Map<EngineType, InternalHealthState>();
const modelCooldownMap = new Map<string, number>();
const routeHistory: RouteDecisionRecord[] = [];

function getOrCreate(engine: EngineType): InternalHealthState {
  let state = healthMap.get(engine);
  if (!state) {
    state = {
      successCount: 0,
      failureCount: 0,
      consecutiveFailures: 0,
      rollingAvgLatencyMs: engine === "LOCAL" ? 2 : engine === "GROQ" ? 350 : engine === "DEEPSEEK" ? 1300 : 1800,
      cooldownUntilMs: 0,
    };
    healthMap.set(engine, state);
  }
  return state;
}

export function recordProviderOutcome(params: {
  engine: EngineType;
  latencyMs: number;
  success: boolean;
  errorType?: string;
  isSimulated?: boolean;
}): void {
  if (params.isSimulated) return;

  const state = getOrCreate(params.engine);
  const now = Date.now();
  const clampedLatency = Math.max(0, Math.round(params.latencyMs));

  if (params.success) {
    state.successCount++;
    state.consecutiveFailures = 0;
    state.cooldownUntilMs = 0;
    state.lastSuccessAt = now;
    state.lastLatencyMs = clampedLatency;
    // Exponential moving average (EMA) biased slightly toward recent calls
    state.rollingAvgLatencyMs = Math.round(state.rollingAvgLatencyMs * 0.7 + clampedLatency * 0.3);
  } else {
    state.failureCount++;
    state.consecutiveFailures++;
    state.lastFailureAt = now;
    state.lastErrorType = params.errorType || "UNKNOWN";

    const errUpper = (params.errorType || "").toUpperCase();
    if (errUpper.includes("RATE_LIMIT") || errUpper.includes("429") || errUpper.includes("QUOTA")) {
      state.cooldownUntilMs = now + RATE_LIMIT_COOLDOWN_MS;
    } else if (state.consecutiveFailures >= 2) {
      state.cooldownUntilMs = now + DEFAULT_DEGRADED_COOLDOWN_MS;
    }
  }
}

export function isProviderHealthy(engine: EngineType): boolean {
  if (engine === "LOCAL") return true;
  const state = healthMap.get(engine);
  if (!state) return true;
  return Date.now() >= state.cooldownUntilMs;
}

export function setModelCooldown(model: string, durationMs: number): void {
  if (!model) return;
  const clamped = Math.max(1_000, Math.min(120_000, Math.round(durationMs)));
  const targetUntil = Date.now() + clamped;
  const existing = modelCooldownMap.get(model) || 0;
  if (targetUntil > existing) {
    modelCooldownMap.set(model, targetUntil);
  }
}

export function isModelHealthy(model: string): boolean {
  if (!model) return true;
  const until = modelCooldownMap.get(model);
  if (!until) return true;
  if (Date.now() >= until) {
    modelCooldownMap.delete(model);
    return true;
  }
  return false;
}

export function getModelCooldownUntil(model: string): number {
  return modelCooldownMap.get(model) || 0;
}

export function getProviderHealthStatus(engine: EngineType): ProviderHealthStats {
  const state = getOrCreate(engine);
  const now = Date.now();
  return {
    engine,
    successCount: state.successCount,
    failureCount: state.failureCount,
    consecutiveFailures: state.consecutiveFailures,
    rollingAvgLatencyMs: state.rollingAvgLatencyMs,
    lastLatencyMs: state.lastLatencyMs,
    lastSuccessAt: state.lastSuccessAt,
    lastFailureAt: state.lastFailureAt,
    lastErrorType: state.lastErrorType,
    cooldownUntilMs: state.cooldownUntilMs,
    healthy: engine === "LOCAL" || now >= state.cooldownUntilMs,
  };
}

export function recordRouteDecision(record: RouteDecisionRecord): void {
  routeHistory.push(record);
  if (routeHistory.length > MAX_ROUTE_HISTORY) {
    routeHistory.shift();
  }
}

export function getRouterTelemetry(): {
  providers: Record<EngineType, ProviderHealthStats>;
  recentRoutes: RouteDecisionRecord[];
} {
  return {
    providers: {
      LOCAL: getProviderHealthStatus("LOCAL"),
      GROQ: getProviderHealthStatus("GROQ"),
      DEEPSEEK: getProviderHealthStatus("DEEPSEEK"),
      GEMINI: getProviderHealthStatus("GEMINI"),
    },
    recentRoutes: routeHistory.slice(-25),
  };
}

export function resetProviderHealth(): void {
  healthMap.clear();
  modelCooldownMap.clear();
  routeHistory.length = 0;
}
