import type {
  EngineAnswerResult,
  InternalTimingBag,
  StageTimingRecord,
  StageTimingsMs,
} from "./aiTypesAndErrors";
import { classifyPipeForTiming, recordPipeExecution } from "../pipeLatencyMetrics";

const MAX_RECENT_STAGE_TIMINGS = 100;
const recentStageTimings: StageTimingRecord[] = [];

function roundStageMs(v: number): number {
  if (!Number.isFinite(v) || v < 0) return 0;
  return Math.round(v * 100) / 100;
}

function finalizeAndRecordStageTimings(
  result: EngineAnswerResult,
  timingBag: InternalTimingBag,
  tAfterInternal: number,
  localOnly?: boolean
): void {
  const now = performance.now();
  const stages: StageTimingsMs = {
    ...(timingBag.stages.normalizeMs !== undefined ? { normalizeMs: timingBag.stages.normalizeMs } : {}),
    ...(timingBag.stages.cacheMs !== undefined ? { cacheMs: timingBag.stages.cacheMs } : {}),
    ...(timingBag.stages.intentMs !== undefined ? { intentMs: timingBag.stages.intentMs } : {}),
    ...(timingBag.stages.localSolversMs !== undefined
      ? { localSolversMs: timingBag.stages.localSolversMs }
      : result.engine === "LOCAL" && !result.cached && timingBag.tLocalStart !== undefined
      ? { localSolversMs: roundStageMs(tAfterInternal - timingBag.tLocalStart) }
      : {}),
    ...(timingBag.stages.routerMs !== undefined ? { routerMs: timingBag.stages.routerMs } : {}),
    ...(timingBag.stages.localRagMs !== undefined ? { localRagMs: timingBag.stages.localRagMs } : {}),
    ...(typeof result.searchLatencyMs === "number" && result.searchLatencyMs >= 0
      ? { searchMs: roundStageMs(result.searchLatencyMs) }
      : {}),
    ...(typeof result.providerLatencyMs === "number" && result.providerLatencyMs >= 0 && result.engine !== "LOCAL"
      ? { providerMs: roundStageMs(result.providerLatencyMs) }
      : {}),
    postProcessMs: roundStageMs(now - tAfterInternal),
    totalMs: roundStageMs(now - timingBag.t0),
  };
  result.stageTimingsMs = stages;
  if (timingBag.intentCategory) {
    result.intentCategory = timingBag.intentCategory;
  }

  const pipe = classifyPipeForTiming({
    intentCategory: timingBag.intentCategory,
    modelUsed: result.modelUsed,
    searchMs: stages.searchMs,
    engine: result.engine,
  });
  recordPipeExecution({
    pipe,
    latencyMs: stages.totalMs,
    cached: Boolean(result.cached),
    fallbackUsed: Boolean(result.fallbackUsed),
  });

  // Strictly numeric & categorical record — NEVER include question or answer text.
  const record: StageTimingRecord = {
    at: new Date().toISOString(),
    mode: String(result.mode || "AUTO").slice(0, 24),
    engine: result.engine,
    modelUsed: String(result.modelUsed || "unknown").slice(0, 64),
    cached: Boolean(result.cached),
    ...(result.cacheType ? { cacheType: result.cacheType } : {}),
    ...(timingBag.intentCategory ? { intentCategory: timingBag.intentCategory } : {}),
    pipe,
    ...(localOnly ? { localOnly: true } : {}),
    ms: stages,
  };
  recentStageTimings.push(record);
  if (recentStageTimings.length > MAX_RECENT_STAGE_TIMINGS) {
    recentStageTimings.splice(0, recentStageTimings.length - MAX_RECENT_STAGE_TIMINGS);
  }
  console.log(`[STAGE TIMING] ${JSON.stringify(record)}`);
}

export function getRecentStageTimings(limit = 50): StageTimingRecord[] {
  const safeLimit = Math.max(1, Math.min(MAX_RECENT_STAGE_TIMINGS, Math.floor(limit)));
  return recentStageTimings.slice(-safeLimit);
}

export function clearRecentStageTimings(): void {
  recentStageTimings.length = 0;
}

export { finalizeAndRecordStageTimings, roundStageMs };
