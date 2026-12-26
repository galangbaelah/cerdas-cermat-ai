import "./envLoader";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import crypto from "crypto";
import { solveLocalMath, solveDeterministicMath, isMathQuestion } from "./localMath";
import { solveUnifiedKnowledge, isIntentCompatible } from "./knowledgeEngine";
import { solveLocalGeneralKnowledge, solveNegationMembership } from "./localGeneralKnowledge";
import { solveEngineBoostKnowledge } from "./engineBoostSolvers";
import { routeQuestion, EngineType, isRiddleQuestion, isBooleanLiteral, classifyExplicitIntent, ExplicitIntentCategory } from "./autoRouter";
import { processGroqQuery, isGroqAvailable, areStrongGroqModelsRateLimited } from "./groqEngine";
import { retrieveLocalContext } from "./localRAG";
import { detectTrapQuestion } from "./trapDetector";
import { detectChatChallenge } from "./chatChallengeDetector";
import { parseHumanQuestion, ParsedQuestion } from "./questionUnderstanding";
import { solveMultiHopRelational } from "./relationalTargetClassifier";
import { parseUniversalQuestionIR } from "./universalQuestionParser";
import { processDeepReasoningGraph, detectUnknownOrInsufficientKnowledge } from "./deepReasoningGraph";
import { solveSemanticTranslation } from "./semanticTranslation";
import { solveRiddle } from "./riddleEngine";
import { verifyAnswer } from "./semanticVerifier";
import { verifySemanticAnswer, createAnswerCandidate as createSemanticCandidate } from "./semanticVerification";
import { analyzeAmbiguity } from "./ambiguityEngine";
import { evaluateAnswerability } from "./answerabilityEngine";
import { isStrictLocalResult, verifyProviderFor } from "./selectiveVerify";
import {
  analyzeReasoning,
  validateCandidateAnswer,
  buildStructuredAIPrompt,
  ReasoningResult,
} from "./reasoningEngine";
import {
  analyzeAnswerIntelligence,
  resolveAnswerConflict,
  AnswerCandidate,
} from "./answerIntelligence";
import { canonicalizeAnswer } from "./constraintReasoning";
import { applyGroundedGuards } from "./groundedAnswer";
import { validateAnagramAnswer } from "./anagramValidator";
import {
  normalizeMultipleChoiceAnswer,
  sanitizeFinalAnswer,
  detectOptionStructure,
  solveLocalOptions,
  parseOptionsFromQuestion,
  deteksi_multiple_question,
  ekstrak_huruf_multiple,
  extractRequestedCardinality,
  asksForDonor,
} from "./quizUtils";
import {
  classifyTemporal,
  resolveTemporalFact,
  getReferenceDate,
  isSimulationActive,
  runWithTemporalContext,
  solveIndonesianTimezone,
} from "./temporalEngine";
import { buildStructuredFallbackContext, classifyKnowledgeGap } from "./reasoningPlanner";
import { KnowledgeGapStatus, KnowledgeGapClassification } from "./types/universalQuestionIR";
import { verifyAnswerContract, calculateUnifiedConfidence } from "./answerVerifier";
import { validateAndTransformAnswer } from "./entityValidator";
import {
  resolveFollowUpQuery,
  updateSessionContext,
  inferEntityType,
  getSessionContext,
  detectUnanchoredAnaphor,
  isSingleHierarchicalPlace,
  seedSessionContextFromClientTurns,
} from "./conversationContext";
import { resolveAllEntities } from "./entityResolver";
import { normalizeDiscordInput } from "./inputNormalizer";
import { isGibberishInput } from "./gibberishDetector";
import {
  isTavilyAvailable,
  executeTavilySearch,
  shouldPerformWebSearch,
  isFreshnessQuery,
  TavilySearchResultItem,
} from "./tavilySearch";
import {
  queryBangunWebDeepSeek,
  isBangunWebAvailable,
  computeDeepSeekMaxTokens,
  BangunWebBenchmarkResult,
  getBangunWebTokensForRequest,
} from "./bangunWebEngine";
import { classifyQuestionDifficulty } from "./smartDifficultyRouter";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import {
  clearQuestionTargetShadowMetrics,
  getQuestionTargetShadowMetrics,
  isQuestionTargetShadowEnabled,
  recordQuestionTargetShadow,
  setQuestionTargetShadowEnabled,
} from "./questionTargetShadow";
import { lookupFactBankAnswerForGate } from "./factBank";
import { knowledgeGraphStore } from "./knowledgeGraphStore";
import { classifyExecutionPipe, runParallelSearchFirstGrounding } from "./fourPipeRouter";
import { executeSerperSearch, isSerperAvailable } from "./serperSearch";
import { maybeEnqueueFactCandidate } from "./factCurationQueue";
import { raceHedged, validateExternalAnswer, hedgeDelayMs, externalDeadlineMs, getHedgeMetrics } from "./hedgedExternal";
import {
  canUncontractedLegacySolverPassGate,
  evaluateLocalAnswerGate,
} from "../shared/questionTargetGate";
import {
  classifyFallbackReason,
  getTargetGateMetrics,
  recordFallbackReason,
  recordTargetGateDecision,
  recordTokenLedger,
} from "./questionTargetGateMetrics";
export { getTargetGateMetrics };

export {
  clearQuestionTargetShadowMetrics,
  getQuestionTargetShadowMetrics,
  setQuestionTargetShadowEnabled,
};
import { solveInstantKnowledgeBank } from "../src/utils/instantKnowledgeBank";
import { solveSmartLocalSolvers } from "../src/utils/smartLocalSolvers";
import { solveAdvancedLocalMath } from "../src/utils/advancedLocalMath";
import { solveBrowserWordMath } from "../src/utils/browserWordMath";
import { enforceRequestedTargetUnit } from "../src/utils/questionTargetGuard";
import { executeWikiSearch, shouldAttemptWikiLookup } from "./wikiSearch";
import { searchWebForUnseenRiddle, searchWebContextForQuery } from "./riddleWebSearch";
import {
  buildSemanticCacheKey,
  getSemanticCache,
  getLearnedSemanticCache,
  recordSemanticCacheMiss,
  setSemanticCache,
  cacheWithSemanticTtl,
  clearAllSemanticCache,
  invalidateSemanticCache,
  updateSemanticCacheEntry,
  getSemanticCacheStats,
} from "./semanticCache";
import { validateSmartAnswer, guardAnswerReliability } from "./answerReliabilityAndValidator";
import {
  recordProviderOutcome,
  isProviderHealthy,
  setModelCooldown,
  isModelHealthy,
  recordRouteDecision,
  getRouterTelemetry,
  resetProviderHealth,
} from "./providerHealth";

export {
  invalidateSemanticCache,
  updateSemanticCacheEntry,
  getSemanticCacheStats,
  getRouterTelemetry,
  resetProviderHealth,
};

// Centralized model configuration (low-latency first; avoids slow latest aliases & default high thinking)
export const PRIMARY_MODEL = "gemini-3.5-flash-lite";
export const FALLBACK_MODELS = [
  "gemini-4-hydrogen",
];

export const MAX_RETRIES_PER_MODEL = 0;
export const MAX_TOTAL_MODEL_ATTEMPTS = 2;
/** Maximum distinct live LLM providers (DEEPSEEK / GROQ / GEMINI) attempted per text query in AUTO mode. */
export const MAX_LIVE_LLM_PROVIDERS_PER_QUERY = 2;

interface InternalQueryResultMeta {
  question: string;
  universalIR: ReturnType<typeof parseUniversalQuestionIR> | null;
  parsedQuestion: ParsedQuestion | null;
  isRiddle: boolean;
  smartValidationResult?: ReturnType<typeof validateSmartAnswer>;
  smartValidatedAnswer?: string;
  factVerifiedAnswer?: string;
  trapChecked?: boolean;
}

const internalResultMeta = new WeakMap<EngineAnswerResult, InternalQueryResultMeta>();

export enum GeminiErrorType {
  RATE_LIMIT = "RATE_LIMIT",
  QUOTA_EXCEEDED = "QUOTA_EXCEEDED",
  TEMPORARY = "TEMPORARY",
  AUTH_ERROR = "AUTH_ERROR",
  INVALID_REQUEST = "INVALID_REQUEST",
  MODEL_UNAVAILABLE = "MODEL_UNAVAILABLE",
  UNKNOWN = "UNKNOWN",
}

export interface ClassifiedError {
  type: GeminiErrorType;
  statusCode?: number;
  retryAfterMs?: number;
  isFallbackEligible: boolean;
  message: string;
  detail?: string;
}

/**
 * Classifies any error thrown by the Gemini SDK / HTTP response
 */
export function classifyGeminiError(err: any): ClassifiedError {
  const status = err?.status || err?.statusCode || (typeof err?.code === "number" ? err.code : undefined);
  const msg = (err?.message || String(err || "")).toLowerCase();
  const rawMsg = err?.message || String(err || "");

  // Extract retry-after if available in error message or headers
  let retryAfterMs: number | undefined = undefined;
  const retryMatch = rawMsg.match(/retry(?:-after|\s+after|\s+in)?\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)\s*(s|sec|seconds|ms|m)?/i);
  if (retryMatch) {
    const val = parseFloat(retryMatch[1]);
    const unit = (retryMatch[2] || "s").toLowerCase();
    if (unit.startsWith("m") && !unit.startsWith("ms")) {
      retryAfterMs = val * 60 * 1000;
    } else if (unit === "ms") {
      retryAfterMs = val;
    } else {
      retryAfterMs = val * 1000;
    }
  }

  // 1. Quota & Rate Limit (429 / RESOURCE_EXHAUSTED)
  if (
    status === 429 ||
    msg.includes("resource_exhausted") ||
    msg.includes("quota exceeded") ||
    msg.includes("too many requests") ||
    msg.includes("rate limit") ||
    msg.includes("free_tier") ||
    msg.includes("exhausted")
  ) {
    if (msg.includes("per day") || msg.includes("rpd") || msg.includes("daily")) {
      return {
        type: GeminiErrorType.QUOTA_EXCEEDED,
        statusCode: 429,
        retryAfterMs,
        isFallbackEligible: true,
        message: "Quota harian model tercapai (RPD).",
        detail: "Batas kuota harian tercapai. Beralih ke model cadangan.",
      };
    }
    return {
      type: GeminiErrorType.RATE_LIMIT,
      statusCode: 429,
      retryAfterMs,
      isFallbackEligible: true,
      message: "Batas kecepatan permintaan tercapai (RPM/TPM).",
      detail: "Batas penggunaan tercapai. Beralih ke model cadangan.",
    };
  }

  // 2. Authentication / Permission (401 / 403) - DO NOT FALLBACK
  if (
    status === 401 ||
    status === 403 ||
    msg.includes("api key not valid") ||
    msg.includes("permission_denied") ||
    msg.includes("unauthenticated")
  ) {
    return {
      type: GeminiErrorType.AUTH_ERROR,
      statusCode: status || 401,
      isFallbackEligible: false,
      message: "Autentikasi API Key gagal atau izin tidak mencukupi.",
      detail: "Periksa konfigurasi GEMINI_API_KEY.",
    };
  }

  // 3. Invalid Request (400) - DO NOT FALLBACK
  if (
    status === 400 ||
    msg.includes("invalid_argument") ||
    msg.includes("bad request") ||
    msg.includes("malformed")
  ) {
    return {
      type: GeminiErrorType.INVALID_REQUEST,
      statusCode: 400,
      isFallbackEligible: false,
      message: "Permintaan tidak valid atau format input salah.",
    };
  }

  // 4. Model Unavailable (404)
  if (
    status === 404 ||
    msg.includes("not found") ||
    msg.includes("is not supported") ||
    msg.includes("model not found")
  ) {
    return {
      type: GeminiErrorType.MODEL_UNAVAILABLE,
      statusCode: 404,
      isFallbackEligible: true,
      message: "Model tidak tersedia pada project ini.",
    };
  }

  // 5. Temporary server / network failure (500, 502, 503, 504, UNAVAILABLE)
  if (
    status === 503 ||
    status === 502 ||
    status === 504 ||
    status === 500 ||
    msg.includes("unavailable") ||
    msg.includes("overloaded") ||
    msg.includes("timeout") ||
    msg.includes("fetch failed") ||
    msg.includes("econnreset")
  ) {
    return {
      type: GeminiErrorType.TEMPORARY,
      statusCode: status || 503,
      retryAfterMs: retryAfterMs || 1000,
      isFallbackEligible: true,
      message: "Layanan AI sementara tidak tersedia.",
    };
  }

  return {
    type: GeminiErrorType.UNKNOWN,
    statusCode: status || 500,
    isFallbackEligible: false,
    message: "Terjadi kesalahan internal pada layanan AI.",
  };
}

export interface EngineAnswerResult {
  answer: string;
  category: string;
  confidence: number;
  explanation: string;
  mode: string;
  detectedType: string;
  question: string;
  latencyMs: number;
  providerLatencyMs?: number;
  timestamp: string;
  modelUsed: string;
  engine: EngineType;
  fallbackUsed: boolean;
  fallbackFrom?: EngineType;
  cached?: boolean;
  isTrapQuestion?: boolean;
  trapWarning?: string;
  parsedQuestion?: ParsedQuestion;
  knowledgeGapStatus?: KnowledgeGapStatus;
  gapReason?: string;
  contractStatus?: "VALID" | "TYPE_MISMATCH" | "IMPOSSIBLE_PREMISE" | "UNCERTAIN" | "ACCEPTED";
  originalQuery?: string;
  normalizedQuery?: string;
  webSearchResults?: TavilySearchResultItem[];
  searchEngineUsed?: "TAVILY" | "WIKIPEDIA" | "WEB_SEARCH" | "GOOGLE_SEARCH" | "NONE";
  searchLatencyMs?: number;
  providerDisplay?: string;
  promptTokens?: number;
  completionTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
  billedTokens?: number;
  requestId?: string;
  tokenBreakdown?: {
    calls: number;
    models: string[];
    bangunWebTokens?: number;
    groqTokens?: number;
  };
  /** True when an escalated external answer is eligible for one selective verify call */
  verifyEligible?: boolean;
  /** Provider that would verify this answer (the other external engine) */
  verifyProvider?: "GROQ" | "DEEPSEEK";
  /** Job ID for parallel pre-fired server-side DeepSeek verification */
  verifyJobId?: string;
  routingReason?: string;
  cacheType?: "EXACT" | "SEMANTIC" | "LEARNED_SEMANTIC";
  reliabilityVerified?: boolean;
  reliabilityReason?: string;
  validationModified?: boolean;
  intentCategory?: ExplicitIntentCategory;
  stageTimingsMs?: StageTimingsMs;
}

export interface StageTimingsMs {
  normalizeMs?: number;
  cacheMs?: number;
  intentMs?: number;
  localSolversMs?: number;
  routerMs?: number;
  localRagMs?: number;
  searchMs?: number;
  providerMs?: number;
  postProcessMs?: number;
  totalMs: number;
}

export interface StageTimingRecord {
  at: string;
  mode: string;
  engine: EngineType;
  modelUsed: string;
  cached: boolean;
  cacheType?: string;
  intentCategory?: ExplicitIntentCategory;
  localOnly?: boolean;
  ms: StageTimingsMs;
}

interface InternalTimingBag {
  t0: number;
  tLocalStart?: number;
  intentCategory?: ExplicitIntentCategory;
  stages: Partial<StageTimingsMs>;
}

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

  // Strictly numeric & categorical record — NEVER include question or answer text.
  const record: StageTimingRecord = {
    at: new Date().toISOString(),
    mode: String(result.mode || "AUTO").slice(0, 24),
    engine: result.engine,
    modelUsed: String(result.modelUsed || "unknown").slice(0, 64),
    cached: Boolean(result.cached),
    ...(result.cacheType ? { cacheType: result.cacheType } : {}),
    ...(timingBag.intentCategory ? { intentCategory: timingBag.intentCategory } : {}),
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

// Parallel Pre-Fired DeepSeek Verification Registry (starts DeepSeek in parallel with Groq so verify completes ~300ms faster)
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

export interface PartialAnswerStreamEvent {
  answer: string;
  complete: boolean;
  engine: EngineType;
  modelUsed: string;
  providerDisplay?: string;
  elapsedMs: number;
}

export interface ProcessQueryOptions {
  question?: string;
  mode?: string;
  image?: { mimeType: string; data: string } | null;
  simulateGroqError?: boolean;
  simulateApiFailure?: boolean;
  simulatedDate?: Date | string | null;
  sessionId?: string;
  /** Recent turns as seen by the client, including instant browser answers
   * that never reached the server; seeds follow-up context. */
  clientTurns?: Array<{ question: string; answer: string }>;
  autoVerify?: boolean;
  onPartialAnswer?: (ev: PartialAnswerStreamEvent) => void;
  getGenAI?: () => GoogleGenAI;
  localOnly?: boolean;
  /** Aborted when the HTTP client disconnects; cancels upstream AI calls. */
  signal?: AbortSignal;
  /** Shared opaque request ID for per-request BangunWeb token reconciliation. */
  requestId?: string;
  /** Pillar 3: Answer-Only First ultra-short token cap for minimum LLM latency. */
  fastAnswerOnly?: boolean;
}

export async function tryLocalCerdasCermatFast(
  question: string,
  mode = "AUTO"
): Promise<EngineAnswerResult | null> {
  if (!question || !question.trim()) return null;
  return await internalProcessCerdasCermatQuery({
    question: question.trim(),
    mode,
    localOnly: true,
  });
}

/**
 * Robust AI Answering Engine with local math evaluation, caching,
 * single-request JSON, quota detection, and multi-model fallback.
 */
export async function processCerdasCermatQuery(options: ProcessQueryOptions): Promise<EngineAnswerResult> {
  const question = (options.question || "").trim();
  if (!question || options.image || !isQuestionTargetShadowEnabled()) {
    return processCerdasCermatQueryWithoutTargetShadow(options);
  }

  // Architecture stage 1: parse the target in shadow mode only. The parsed
  // target is compared as aggregate metadata after the legacy path answers;
  // it must not influence routing, solvers, validators, cache, or the answer.
  const session = options.sessionId ? getSessionContext(options.sessionId) : null;
  const previousEntityText =
    session?.activeEntity?.name ||
    session?.activeLocation?.name ||
    session?.activeOrganization?.name ||
    session?.activeCreation?.name;
  const parserStarted = performance.now();
  let target: ReturnType<typeof parseQuestionTarget> | null = null;
  try {
    target = parseQuestionTarget(question, { previousEntityText });
  } catch {
    // Shadow instrumentation must never break answering. A parser failure is
    // represented as an unknown target in aggregate metadata, without text.
    target = {
      rawKind: "unknown",
      negated: false,
      knowns: [],
      confidence: 0,
      ambiguities: ["parser_error"],
    };
  }
  const parserLatencyMs = performance.now() - parserStarted;
  const result = await processCerdasCermatQueryWithoutTargetShadow(options);
  try {
    recordQuestionTargetShadow(
      target,
      { engine: result.engine, confidence: result.confidence, cached: result.cached },
      parserLatencyMs,
    );
  } catch {
    // Aggregate shadow metrics are best-effort and must not alter answers.
  }
  try {
    recordTokenLedger({
      billedTokens: (result as { billedTokens?: number }).billedTokens,
      promptTokens: (result as { promptTokens?: number }).promptTokens,
      completionTokens: (result as { completionTokens?: number }).completionTokens,
      reasoningTokens: (result as { reasoningTokens?: number }).reasoningTokens,
    });
  } catch { /* ledger metadata best-effort */ }
  return result;
}

async function processCerdasCermatQueryWithoutTargetShadow(
  options: ProcessQueryOptions,
): Promise<EngineAnswerResult> {
  // LOKAL KETAT: deterministic/curated local solvers only. No escalation,
  // no verify, zero external calls; uncertainty is TIDAK PASTI. AUTO and
  // every other mode keep the existing escalation behaviour unchanged.
  if ((options.mode || "AUTO").toUpperCase() === "LOKAL KETAT" && !options.image) {
    const startTime = Date.now();
    const strictTiming: InternalTimingBag = { t0: performance.now(), stages: {} };
    const local = await internalProcessCerdasCermatQuery(
      {
        ...options,
        mode: "AUTO",
        autoVerify: false,
        localOnly: true,
      },
      strictTiming
    );
    const tAfterStrict = performance.now();
    if (local && isStrictLocalResult(local)) {
      const strictRes: EngineAnswerResult = { ...local, mode: "LOKAL KETAT", verifyEligible: false };
      finalizeAndRecordStageTimings(strictRes, strictTiming, tAfterStrict, true);
      return strictRes;
    }
    const strictMiss: EngineAnswerResult = {
      answer: "TIDAK PASTI",
      category: "LOKAL KETAT",
      confidence: 100,
      explanation:
        "Mode Lokal Ketat: tidak ada solver deterministik/bank terkurasi berkeyakinan penuh untuk soal ini, jadi tidak dieskalasi ke AI eksternal.",
      mode: "LOKAL KETAT",
      detectedType: "STRICT_LOCAL_GATE",
      question: (options.question || "").trim(),
      latencyMs: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      modelUsed: "local-strict-gate",
      engine: "LOCAL",
      fallbackUsed: false,
      cached: false,
      knowledgeGapStatus: "INSUFFICIENT_EVIDENCE",
      gapReason: "Di luar cakupan solver lokal ketat.",
      verifyEligible: false,
    } as EngineAnswerResult;
    finalizeAndRecordStageTimings(strictMiss, strictTiming, tAfterStrict, true);
    return strictMiss;
  }
  const timingBag: InternalTimingBag = { t0: performance.now(), stages: {} };
  const result = (options.simulatedDate
    ? await runWithTemporalContext(options.simulatedDate, () => internalProcessCerdasCermatQuery(options, timingBag))
    : await internalProcessCerdasCermatQuery(options, timingBag)) as EngineAnswerResult | null;
  const tAfterInternal = performance.now();

  if (!result) {
    const missResult: EngineAnswerResult = {
      answer: "TIDAK PASTI",
      category: "UMUM",
      confidence: 0,
      explanation: "Tidak ditemukan jawaban lokal yang pasti untuk pertanyaan ini.",
      mode: (options.mode || "AUTO").toUpperCase(),
      detectedType: "LOCAL_MISS",
      question: (options.question || "").trim(),
      latencyMs: Math.round(tAfterInternal - timingBag.t0),
      timestamp: new Date().toISOString(),
      modelUsed: "local-only-gate",
      engine: "LOCAL",
      fallbackUsed: false,
      cached: false,
      knowledgeGapStatus: "INSUFFICIENT_EVIDENCE",
      gapReason: "Permintaan localOnly tidak menemukan kecocokan lokal.",
      verifyEligible: false,
    } as EngineAnswerResult;
    finalizeAndRecordStageTimings(missResult, timingBag, tAfterInternal, options.localOnly);
    return missResult;
  }

  const resultMeta = internalResultMeta.get(result);
  const rawQuestionTrimmed = (options.question || "").trim();
  const metaMatchesQuestion = Boolean(resultMeta && resultMeta.question === rawQuestionTrimmed);

  // A misconception banner is only relevant when THIS question is itself a
  // trap. Cached/learned neighbours and resolved-context rewrites can carry
  // a banner from a different question (live evidence 2026-12-14: capital
  // of NTT showing the US-capital banner); strip it centrally here so every
  // path (cache, learned cache, local, AI) is covered.
  if (
    (result as any).trapWarning &&
    rawQuestionTrimmed &&
    !(metaMatchesQuestion && resultMeta?.trapChecked && !result.cached) &&
    !detectTrapQuestion(rawQuestionTrimmed).isTrap
  ) {
    delete (result as any).trapWarning;
    delete (result as any).isTrapQuestion;
  }

  // SEMANTIC VERIFICATION LAYER (PATCH #28)
  // SPEED OPTIMIZATION: Skip redundant re-parsing and verification for already verified deterministic local answers
  // and cached answers (already verified before/upon caching; rectifications sync back to cache below).
  const isDeterministicLocal =
    result.engine === "LOCAL" &&
    (result.confidence === 100 || (result.modelUsed && result.modelUsed.startsWith("local-")));

  let semanticRectified = false;
  if (!options.image && rawQuestionTrimmed && result.answer && !isDeterministicLocal && !result.cached) {
    const universalIR = metaMatchesQuestion && resultMeta
      ? resultMeta.universalIR
      : parseUniversalQuestionIR(rawQuestionTrimmed);
    const parsedQ = metaMatchesQuestion && resultMeta
      ? resultMeta.parsedQuestion
      : parseHumanQuestion(rawQuestionTrimmed);

    const initialCandidate = createSemanticCandidate({
      answer: result.answer,
      sourceEngine: result.engine || "RESOLVED",
      confidence: result.confidence,
      reasoningChain: [result.explanation || ""],
    });

    const verification = verifySemanticAnswer([initialCandidate], {
      question: rawQuestionTrimmed,
      universalIR,
      parsedQuestion: parsedQ,
      sessionId: options.sessionId,
      detectedCategory: result.category,
    });

    const isOptionFormat = /^[A-H]\.\s+/i.test(result.answer.trim());
    if (
      verification.verified &&
      verification.finalAnswer &&
      verification.finalAnswer !== result.answer &&
      (!isOptionFormat || /^[A-H]\.\s+/i.test(verification.finalAnswer.trim()))
    ) {
      console.log(`[SEMANTIC VERIFIER] Rectified answer (${verification.reason})`);
      result.answer = verification.finalAnswer;
      if (verification.category) result.category = verification.category;
      if (verification.explanation) {
        result.explanation = `${result.explanation ? result.explanation + " | " : ""}${verification.explanation}`;
      }
      result.confidence = Math.max(result.confidence, verification.confidence);
      semanticRectified = true;
    }
  }

  // ANAGRAM VALIDATOR (round34): jawaban anagram eksternal/cache wajib memakai
  // multiset huruf persis kata asal dan beda kata; selain itu abstain, jangan
  // tampilkan kata yang hurufnya meleset (mis. "melati" -> "timah").
  if (!options.image && rawQuestionTrimmed && result.answer) {
    const anagramCheck = validateAnagramAnswer(rawQuestionTrimmed, result.answer);
    if (anagramCheck.applicable && !anagramCheck.valid) {
      console.warn(`[ANAGRAM VALIDATOR] Answer rejected (${anagramCheck.reason})`);
      result.answer = "TIDAK PASTI";
      result.confidence = 0;
      result.knowledgeGapStatus = "INSUFFICIENT_EVIDENCE";
      result.reliabilityVerified = false;
      result.reliabilityReason = anagramCheck.reason;
      result.explanation = "Jawaban anagram yang dihasilkan tidak memakai huruf yang persis sama dengan kata asal, jadi tidak ditampilkan.";
      invalidateSemanticCache(rawQuestionTrimmed, options.mode || "AUTO");
    }
  }

  // SMART ANSWER VALIDATOR & FINAL ANSWER RELIABILITY GUARD (Feature Expansion)
  if (!result.cached && result.knowledgeGapStatus !== "EXTERNAL_FAILURE") {
    const rawQ = (options.question || result.question || "").trim();
    const isSpecialized =
      (options.mode || "").toUpperCase() === "TEBAK LIRIK" ||
      (options.mode || "").toUpperCase() === "TEBAK LOGO" ||
      ((options.mode || "").toUpperCase() === "SOAL GAMBAR" && Boolean(options.image));
    const isRiddleQ = Boolean(
      rawQ &&
        !isSpecialized &&
        (metaMatchesQuestion && resultMeta ? resultMeta.isRiddle : isRiddleQuestion(rawQ))
    );

    let smartVal = undefined;
    if (!options.image && rawQ && result.answer && !isDeterministicLocal) {
      if (
        metaMatchesQuestion &&
        resultMeta?.smartValidationResult &&
        resultMeta.smartValidatedAnswer === result.answer
      ) {
        smartVal = resultMeta.smartValidationResult;
      } else {
        smartVal = validateSmartAnswer({
          question: rawQ,
          answer: result.answer,
          category: result.category,
          engine: result.engine,
          confidence: result.confidence,
          isSpecializedAiMode: isSpecialized,
          isRiddle: isRiddleQ,
        });
        if (smartVal.modified && smartVal.sanitizedAnswer) {
          result.answer = smartVal.sanitizedAnswer;
          result.validationModified = true;
        }
      }
    }

    const skipFactCheck = Boolean(
      metaMatchesQuestion &&
        resultMeta?.factVerifiedAnswer !== undefined &&
        resultMeta.factVerifiedAnswer === result.answer
    );

    const reliability = guardAnswerReliability({
      question: rawQ,
      answer: result.answer,
      category: result.category,
      engine: result.engine,
      confidence: result.confidence,
      detectedType: result.detectedType,
      knowledgeGapStatus: result.knowledgeGapStatus,
      isSpecializedAiMode: isSpecialized,
      isRiddle: isRiddleQ,
      validationResult: smartVal,
      explanation: result.explanation,
      skipFactCheck,
    });

    result.reliabilityVerified = reliability.reliable;
    if (reliability.reason) {
      result.reliabilityReason = reliability.reason;
    }

    if (reliability.overridden && reliability.finalAnswer) {
      console.warn(`[RELIABILITY GUARD] Adjusted answer (${reliability.reason})`);
      result.answer = reliability.finalAnswer;
      if (!reliability.reliable) {
        result.knowledgeGapStatus = "INSUFFICIENT_EVIDENCE";
      }
    }

    // Keep Semantic Cache synchronized with final reliability/validation status
    if (!options.image && rawQ && !options.simulateGroqError && !options.simulateApiFailure) {
      const resolvedQ = (result.question || "").trim();
      if (!result.reliabilityVerified) {
        invalidateSemanticCache(rawQ, options.mode || "AUTO");
        if (resolvedQ && resolvedQ !== rawQ) {
          invalidateSemanticCache(resolvedQ, options.mode || "AUTO");
        }
      } else if (result.validationModified || reliability.overridden || semanticRectified) {
        updateSemanticCacheEntry(resolvedQ || rawQ, result, options.mode || "AUTO");
      }
    }
  }

  recordRouteDecision({
    timestamp: new Date().toISOString(),
    questionPreview: (options.question || result.question || "").slice(0, 60),
    selectedEngine: result.engine,
    reason: result.routingReason || result.gapReason || result.modelUsed,
    cacheHit: Boolean(result.cached),
    latencyMs: result.latencyMs,
    fallbackUsed: result.fallbackUsed,
  });

  if (result.answer && options.sessionId) {
    const cleanAns = result.answer.replace(/^[A-H]\.\s*/i, "").replace(/\s*\([^)]*\)/g, "").trim();
    const inferredType = inferEntityType(cleanAns);
    const prevCtx = getSessionContext(options.sessionId);

    // Question-level entity extraction (e.g. "Siapa Albert Einstein?" -> Albert Einstein is the subject)
    const qEntities = resolveAllEntities(options.question || "");
    const qPerson = qEntities.find((e) => e.type === "PERSON");
    const qLocation = qEntities.find((e) => e.type === "COUNTRY" || e.type === "CITY");
    const qOrg = qEntities.find((e) => e.type === "ORGANIZATION");

    const isMathTurn = result.category === "MATEMATIKA" ||
                       /^\s*berapa\s+(?:hasil\s+dari\s+)?[\d\s\+\-\*\/x÷=]+[?\s]*$/i.test(options.question || "") ||
                       /^\d+$/.test(cleanAns);

    const isErrorOrAmbiguous = ["AMBIGUOUS", "INSUFFICIENT_EVIDENCE", "EXTERNAL_FAILURE"].includes(result.knowledgeGapStatus || "");

    let activeEntity = isMathTurn ? undefined : prevCtx?.activeEntity;
    if (isMathTurn) {
      activeEntity = undefined;
    } else if (inferredType === "PERSON" && !isErrorOrAmbiguous) {
      activeEntity = qPerson || {
        canonicalId: cleanAns.toLowerCase(),
        name: cleanAns,
        type: "PERSON",
        matchedAlias: cleanAns,
        confidence: 1,
      };
    } else if (qPerson && /^\s*siapa/i.test(options.question || "")) {
      activeEntity = qPerson;
    } else if (qLocation) {
      activeEntity = qLocation;
    } else if (qPerson) {
      activeEntity = qPerson;
    } else if (qOrg) {
      activeEntity = qOrg;
    } else if (prevCtx?.activeEntity?.type === "PERSON" && inferredType !== "PERSON") {
      activeEntity = prevCtx.activeEntity;
    } else if (
      !isErrorOrAmbiguous &&
      inferredType !== "UNKNOWN" &&
      (!activeEntity || activeEntity.type === inferredType)
    ) {
      activeEntity = {
        canonicalId: cleanAns.toLowerCase(),
        name: cleanAns,
        type: inferredType as any,
        matchedAlias: cleanAns,
        confidence: 1,
      };
    }

    // Active location tracking (prefer explicit question location over previous context)
    let activeLocation = isMathTurn ? undefined : prevCtx?.activeLocation;
    if (isMathTurn) {
      activeLocation = undefined;
    } else if (qLocation) {
      activeLocation = qLocation;
    } else if ((inferredType === "COUNTRY" || inferredType === "CITY") && !isErrorOrAmbiguous) {
      activeLocation = {
        canonicalId: cleanAns.toLowerCase(),
        name: cleanAns,
        type: inferredType as any,
        matchedAlias: cleanAns,
        confidence: 1,
      };
    }

    // Active invention / creation tracking (e.g. "Penemu telepon" -> "telepon", or "Telepon")
    let activeInvention = isMathTurn ? undefined : prevCtx?.activeInvention;
    if (!isMathTurn && !isErrorOrAmbiguous) {
      const penemuMatch = cleanAns.match(/^(?:penemu|pencipta|perancang)\s+(.+)$/i);
      if (penemuMatch && penemuMatch[1].trim().length >= 2) {
        const invName = penemuMatch[1].trim();
        activeInvention = {
          canonicalId: invName.toLowerCase(),
          name: invName,
          type: "INVENTION",
          matchedAlias: invName,
          confidence: 0.95,
        };
      } else if (/\b(?:dipatenkan|diciptakan|ditemukan|alat\s+apa)\b/i.test(options.question || "") && cleanAns.split(/\s+/).length <= 3) {
        activeInvention = {
          canonicalId: cleanAns.toLowerCase(),
          name: cleanAns,
          type: "INVENTION",
          matchedAlias: cleanAns,
          confidence: 0.95,
        };
      }
    }

    // Active list detection (e.g. "Jupiter, Saturnus") — NEVER split single "<City>, <Province/Country>" answers
    let activeList: string[] | undefined = undefined;
    if (!isMathTurn && !isSingleHierarchicalPlace(cleanAns, options.question)) {
      const splitList = cleanAns.split(/[,;]|\s+dan\s+/i).map((s) => s.trim().replace(/^[A-H]\.\s*/i, "")).filter((s) => s.length > 0);
      if (splitList.length >= 2) {
        activeList = splitList;
      }
    }

    updateSessionContext(options.sessionId, {
      activeEntity,
      activeList,
      activeLocation,
      activeInvention,
      activeOrganization: isMathTurn
        ? undefined
        : (qOrg || (inferredType === "ORGANIZATION" ? {
            canonicalId: cleanAns.toLowerCase(),
            name: cleanAns,
            type: inferredType as any,
            matchedAlias: cleanAns,
            confidence: 1,
          } : prevCtx?.activeOrganization)),
      previousAnswer: cleanAns,
      previousAnswerType: isMathTurn ? ("MATH" as any) : (inferredType as any),
      previousQuestion: options.question || "",
      previousIR: { rawQuestion: options.question || "" } as any,
    });
  }

  // ZERO EMPTY OUTPUT GUARANTEE (Requirement 6)
  if (!result.answer || result.answer.trim() === "") {
    result.answer = "TIDAK PASTI";
    result.explanation = result.explanation || "Tidak ada jawaban definitif yang dapat divalidasi.";
    result.confidence = 0;
  }

  if (!result.originalQuery) {
    result.originalQuery = options.question || "";
  }
  if (!result.normalizedQuery) {
    const n = normalizeDiscordInput(options.question || "");
    result.normalizedQuery = n.normalizedQuery;
  }

  finalizeAndRecordStageTimings(result, timingBag, tAfterInternal, options.localOnly);
  return result;
}

async function internalProcessCerdasCermatQuery(options: ProcessQueryOptions & { localOnly: true }, timingBag?: InternalTimingBag): Promise<EngineAnswerResult | null>;
async function internalProcessCerdasCermatQuery(options: ProcessQueryOptions, timingBag?: InternalTimingBag): Promise<EngineAnswerResult>;
async function internalProcessCerdasCermatQuery(options: ProcessQueryOptions, timingBag?: InternalTimingBag): Promise<EngineAnswerResult | null> {
  const {
    question = "",
    mode = "AUTO",
    image = null,
    simulateGroqError = false,
    simulateApiFailure = false,
    sessionId = "default",
    clientTurns,
    autoVerify = false,
    onPartialAnswer,
    getGenAI = () => new GoogleGenAI(),
    localOnly = false,
    signal,
    fastAnswerOnly = false,
  } = options;
  const startTime = Date.now();

  let precomputedCleanQuestion = "";
  let precomputedTarget: ReturnType<typeof parseQuestionTarget> | null = null;
  let precomputedExpectedGateAnswer: string | undefined = undefined;
  let precomputedExpectedComputed = false;

  // Tahap 3 gerbang wajib: setiap return lokal/cache di bawah melewati
  // gateLocalResult. Ditolak = tidak ditampilkan, cache dibersihkan, dan
  // alur lanjut mengalir ke solver/eskalasi berikutnya.
  const gateLocalResult = (result: EngineAnswerResult): boolean => {
    if (result.engine !== "LOCAL" && !result.cached) return true;
    const gateStart = performance.now();
    try {
      // Fondasi v1.4.36: hit cache parafrase dinilai dari pertanyaan
      // sekarang, bukan pertanyaan lama yang menghasilkan cache.
      const gateQuestion = result.cached ? question : result.question || question;
      const usePrecomputed = precomputedTarget !== null && gateQuestion === precomputedCleanQuestion;
      const target = usePrecomputed ? precomputedTarget! : parseQuestionTarget(gateQuestion);
      const expectedAnswer = usePrecomputed
        ? (precomputedExpectedComputed
            ? precomputedExpectedGateAnswer
            : ((precomputedExpectedComputed = true),
              (precomputedExpectedGateAnswer = knowledgeGraphStore.lookupExpectedForGate(gateQuestion, target))))
        : knowledgeGraphStore.lookupExpectedForGate(gateQuestion, target);
      const decision = evaluateLocalAnswerGate({
        question: gateQuestion,
        target,
        answer: result.answer,
        modelUsed: result.modelUsed,
        cached: result.cached,
        expectedAnswer,
      });
      recordTargetGateDecision({
        allowed: decision.allowed,
        reason: decision.reason,
        relation: target.relation,
        latencyMs: performance.now() - gateStart,
      });
      if (!decision.allowed) {
        invalidateSemanticCache(gateQuestion, selectedMode);
        console.warn(`[TARGET GATE] Local answer rejected (${decision.reason}); escalating.`);
      }
      return decision.allowed;
    } catch {
      // Fondasi v1.4.36: server fail-closed sama seperti client.
      return false;
    }
  };

  const rawCleanQuestion = question.trim();
  const selectedMode = (mode || "AUTO").toUpperCase();
  const isSpecializedAiMode =
    selectedMode === "TEBAK LIRIK" ||
    selectedMode === "TEBAK LOGO" ||
    (selectedMode === "SOAL GAMBAR" && Boolean(image));

  // 0. CHAT & FAST TYPING CHALLENGE CHECK (Absolute 0ms priority for giveaway / typing contests)
  // Preserves exact casing, emojis, quotes, internal punctuation, and target strings
  if (!image && rawCleanQuestion && selectedMode !== "TEBAK LIRIK") {
    const chatChallenge = detectChatChallenge(rawCleanQuestion);
    if (chatChallenge && chatChallenge.isChallenge) {
      const latencyMs = Date.now() - startTime;
      const finalResult: EngineAnswerResult = {
        answer: chatChallenge.exactAnswer,
        category: chatChallenge.category,
        confidence: chatChallenge.confidence,
        explanation: chatChallenge.explanation,
        mode: selectedMode,
        detectedType: chatChallenge.category,
        question: rawCleanQuestion,
        originalQuery: rawCleanQuestion,
        normalizedQuery: rawCleanQuestion,
        latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "local-fast-typing-engine",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
        knowledgeGapStatus: "SOLVED_LOCALLY",
        gapReason: "Diselesaikan via chat challenge detector.",
      };
      console.log(`[ENGINE: CHAT CHALLENGE] Extracted target text deterministically (${latencyMs}ms)`);
      if (gateLocalResult(finalResult)) return finalResult;
    }
  }

  // 0a. GIBBERISH & RANDOM NON-SENSICAL TEXT CHECK (Checkpoint #46 Requirement 5)
  if (!image && rawCleanQuestion && isGibberishInput(rawCleanQuestion)) {
    const latencyMs = Date.now() - startTime;
    const finalResult: EngineAnswerResult = {
      answer: "TIDAK PASTI",
      category: "TIDAK VALID",
      confidence: 100,
      explanation: "Teks acak atau tidak membentuk pertanyaan yang bermakna.",
      mode: selectedMode,
      detectedType: "GIBBERISH_GUARD",
      question: rawCleanQuestion,
      originalQuery: rawCleanQuestion,
      normalizedQuery: rawCleanQuestion,
      latencyMs,
      timestamp: new Date().toISOString(),
      modelUsed: "local-gibberish-guard",
      engine: "LOCAL",
      fallbackUsed: false,
      cached: false,
      knowledgeGapStatus: "INSUFFICIENT_EVIDENCE",
      gapReason: "Teks acak atau tidak bermakna.",
    };
    console.log(`[ENGINE: GIBBERISH GUARD] Detected random gibberish (${latencyMs}ms)`);
    if (gateLocalResult(finalResult)) return finalResult;
  }

  // 0b. CONSERVATIVE INPUT NORMALIZATION (Checkpoint #46 Requirement 2)
  const normResult = normalizeDiscordInput(rawCleanQuestion);
  const normalizedText = normResult.normalizedQuery || rawCleanQuestion;

  // 0b.2 CLIENT TURN SYNC: instant browser answers never reach the server,
  // so without this the session context misses the most recent turn and
  // follow-ups resolve to stale entities (live evidence 2026-12-14:
  // "Apa ibu kota Jepang?" answered instantly in the browser, then
  // "Di pulau apa kota itu berada?" resolved "kota itu" to an older city).
  if (!image && clientTurns && clientTurns.length > 0) {
    seedSessionContextFromClientTurns(sessionId, clientTurns);
  }

  // 0c. UNANCHORED ANAPHOR & MISSING REFERENT CHECK (Checkpoint #46 Requirement 4)
  // Skip for specialized AI modes (e.g. TEBAK LIRIK snippets often contain "dia", "nya", "mereka")
  const isAnaphor =
    !isSpecializedAiMode &&
    (detectUnanchoredAnaphor(rawCleanQuestion) ||
      (normalizedText !== rawCleanQuestion && detectUnanchoredAnaphor(normalizedText)));
  const sessionCtx = getSessionContext(sessionId);
  const hasPriorContext = Boolean(sessionCtx && (sessionCtx.activeEntity || sessionCtx.previousAnswer || sessionCtx.activeLocation));

  if (!image && isAnaphor && !hasPriorContext) {
    const latencyMs = Date.now() - startTime;
    const finalResult: EngineAnswerResult = {
      answer: "TIDAK PASTI — konteks pertanyaan belum cukup.",
      category: "AMBIGU",
      confidence: 95,
      explanation: "Pertanyaan memerlukan konteks atau anteseden rujukan yang belum tersedia.",
      mode: selectedMode,
      detectedType: "AMBIGU",
      question: rawCleanQuestion,
      originalQuery: rawCleanQuestion,
      normalizedQuery: normalizedText,
      latencyMs,
      timestamp: new Date().toISOString(),
      modelUsed: "local-context-guard",
      engine: "LOCAL",
      fallbackUsed: false,
      cached: false,
      knowledgeGapStatus: "AMBIGUOUS",
      gapReason: "Memerlukan konteks tambahan untuk mengidentifikasi entitas rujukan.",
    };
    console.log(`[ENGINE: CONTEXT GUARD] Unresolved anaphor detected (${latencyMs}ms)`);
    if (gateLocalResult(finalResult)) return finalResult;
  }

  const followUp =
    !image && !isSpecializedAiMode && normalizedText
      ? resolveFollowUpQuery(normalizedText, sessionId)
      : { resolvedQuestion: normalizedText, isFollowUp: false };
  if (followUp.hasUnresolvedAnaphor) {
    const latencyMs = Date.now() - startTime;
    const finalResult: EngineAnswerResult = {
      answer: "TIDAK PASTI — konteks pertanyaan belum cukup.",
      category: "AMBIGU",
      confidence: 95,
      explanation: followUp.unresolvedReason || "Pertanyaan memuat kata ganti atau anaphora tanpa anteseden konteks dalam sesi percakapan.",
      mode: selectedMode,
      detectedType: "AMBIGU",
      question: rawCleanQuestion,
      originalQuery: rawCleanQuestion,
      normalizedQuery: normalizedText,
      latencyMs,
      timestamp: new Date().toISOString(),
      modelUsed: "local-context-guard",
      engine: "LOCAL",
      fallbackUsed: false,
      cached: false,
      knowledgeGapStatus: "AMBIGUOUS",
      gapReason: "Memerlukan konteks tambahan untuk mengidentifikasi entitas rujukan.",
    };
    console.log(`[ENGINE: CONTEXT GUARD] Unresolved anaphor detected (${latencyMs}ms)`);
    if (gateLocalResult(finalResult)) return finalResult;
  }
  if (followUp.isFollowUp && (followUp as any).directAnswer) {
    const latencyMs = Date.now() - startTime;
    const finalResult: EngineAnswerResult = {
      answer: (followUp as any).directAnswer,
      category: "DAFTAR",
      confidence: 100,
      explanation: `Rujukan ordinal urutan ke-${rawCleanQuestion.match(/\d+|kedua|ketiga|keempat|kelima/i)?.[0] || ""} dari daftar aktif sebelumnya.`,
      mode: selectedMode,
      detectedType: "CONTEXTUAL_ORDINAL",
      question: rawCleanQuestion,
      latencyMs,
      timestamp: new Date().toISOString(),
      modelUsed: "local-context-engine",
      engine: "LOCAL",
      fallbackUsed: false,
      cached: false,
      knowledgeGapStatus: "SOLVED_LOCALLY",
      gapReason: "Diselesaikan via konteks percakapan lokal.",
    };
    console.log(`[ENGINE: CONTEXT ORDINAL] Resolved direct list item (${latencyMs}ms)`);
    if (gateLocalResult(finalResult)) return finalResult;
  }
  const cleanQuestion = followUp.resolvedQuestion;
  const hasContextDependency = Boolean(followUp.isFollowUp);
  const contextSignature = hasContextDependency
    ? [
        sessionCtx?.activeEntity?.canonicalId || "",
        sessionCtx?.activeLocation?.canonicalId || "",
        followUp.referentEntity?.canonicalId || "",
        followUp.resolvedQuestion === normalizedText ? (sessionCtx?.previousAnswer || "").slice(0, 30) : "",
      ]
        .filter(Boolean)
        .join("|")
    : undefined;
  const cacheKey = createCacheKey(selectedMode, cleanQuestion, image, contextSignature);

  // 0d. STRUCTURED FACT BANK SEBELUM CACHE (fondasi v1.4.36: fakta bersumber mengalahkan cache) (architecture stage 2, expanded): polities,
  // landmarks, organelle/organ function, bounded countries. Answers only on
  // exact entity+relation from the stage-1 target parser; otherwise
  // abstains to the legacy path below.
  let allowUncontractedLegacyKnowledge = true;
  if (!image && !isSpecializedAiMode && cleanQuestion) {
    try {
      const previousEntityText =
        sessionCtx?.activeEntity?.name ||
        sessionCtx?.activeLocation?.name ||
        sessionCtx?.activeOrganization?.name ||
        sessionCtx?.activeCreation?.name;
      precomputedCleanQuestion = cleanQuestion;
      precomputedTarget = parseQuestionTarget(cleanQuestion, { previousEntityText });
      const isExplicitBooleanStatement =
        /\b(?:benar|betul)\s+atau\s+salah\b|\bya\s+atau\s+tidak\b|\btrue\s*(?:or|\/)\s*false\b|\b(?:benarkah|betulkah)\b|\bapakah\s+benar\b/i.test(cleanQuestion);
      const fact = isExplicitBooleanStatement ? null : knowledgeGraphStore.lookup(precomputedTarget);
      if (fact) {
        const latencyMs = Date.now() - startTime;
        const finalResult: EngineAnswerResult = {
          answer: fact.answer,
          category:
            fact.entityType === "ORGANELLE" || fact.entityType === "ORGAN" ||
            fact.entityType === "CELL_FUNCTION" || fact.entityType === "BODY_FUNCTION"
              ? "BIOLOGI"
              : fact.entityType === "ELEMENT" || fact.entityType === "ELEMENT_SYMBOL" ||
                  fact.entityType === "QUANTITY" || fact.entityType === "SUBSTANCE" ||
                  fact.entityType === "ATMOSPHERE_LAYER" || fact.entityType === "PLANET" ||
                  fact.entityType === "CELESTIAL_BODY"
                ? "IPA"
                : fact.entityType === "COUNTRY" || fact.entityType === "PROVINCE" ||
                    fact.entityType === "RIVER" || fact.entityType === "MOUNTAIN" ||
                    fact.entityType === "LAKE" || fact.entityType === "REGION" ||
                    fact.entityType === "MUSICAL_INSTRUMENT" || fact.entityType === "DISH"
                  ? "GEOGRAFI"
                  : fact.entityType === "INVENTION"
                    ? "TEKNOLOGI"
                    : "SEJARAH",
          confidence: 100,
          explanation: `Fakta terstruktur ${fact.entityName} (${fact.relation}), terverifikasi ${fact.verifiedAt}.`,
          mode: selectedMode,
          detectedType: "FACT_BANK",
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-fact-bank-engine",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: "SOLVED_LOCALLY",
          gapReason: "Diselesaikan via fact bank terstruktur.",
        };
        if (gateLocalResult(finalResult)) {
          setInCache(cacheKey, finalResult);
          return finalResult;
        }
      }
      precomputedExpectedGateAnswer = knowledgeGraphStore.lookupExpectedForGate(cleanQuestion, precomputedTarget);
      precomputedExpectedComputed = true;
      allowUncontractedLegacyKnowledge = canUncontractedLegacySolverPassGate(
        cleanQuestion,
        precomputedTarget,
        precomputedExpectedGateAnswer,
      );
    } catch (error) {
      // Fact bank is an abstaining fast path; failures fall through to legacy.
      console.warn("[FACT BANK] lookup_failed", error instanceof Error ? error.name : "unknown");
    }
  }

  // 1. Check Semantic Memory Cache & Persistent Learned Cache (0-1ms fast path)
  const tAfterNorm = performance.now();
  if (timingBag) timingBag.stages.normalizeMs = roundStageMs(tAfterNorm - timingBag.t0);
  const cachedResult = getFromCache(cacheKey, cleanQuestion);
  if (cachedResult) {
    if (timingBag) timingBag.stages.cacheMs = roundStageMs(performance.now() - tAfterNorm);
    console.log(`[AI ENGINE] Semantic Cache Hit (${cachedResult.cacheType || "EXACT"}) (${Date.now() - startTime}ms)`);
    // A semantic-cache neighbour may carry a misconception banner from a
    // different question; only keep it if this question itself is a trap.
    if ((cachedResult as any).trapWarning && !detectTrapQuestion(rawCleanQuestion).isTrap) {
      const { trapWarning, isTrapQuestion, ...rest } = cachedResult as any;
      return rest;
    }
    if (gateLocalResult(cachedResult)) return cachedResult;
  }

  const isFreshnessCached = Boolean(!image && cleanQuestion && isFreshnessQuery(cleanQuestion));
  if (
    !image &&
    !simulateGroqError &&
    !simulateApiFailure &&
    !isSimulationActive() &&
    !isFreshnessCached &&
    !hasContextDependency
  ) {
    const persistedHit = getLearnedSemanticCache(cacheKey);
    if (persistedHit) {
      if (timingBag) timingBag.stages.cacheMs = roundStageMs(performance.now() - tAfterNorm);
      console.log(`[LEARNED SEMANTIC CACHE HIT] Served persistent answer (${Date.now() - startTime}ms)`);
      if (gateLocalResult(persistedHit)) return persistedHit;
    }
  }

  recordSemanticCacheMiss();
  const tAfterCache = performance.now();
  if (timingBag) {
    timingBag.stages.cacheMs = roundStageMs(tAfterCache - tAfterNorm);
    timingBag.intentCategory = classifyExplicitIntent({
      question: cleanQuestion,
      image,
      isFreshFact: isFreshnessCached,
    });
    const tAfterIntent = performance.now();
    timingBag.stages.intentMs = roundStageMs(tAfterIntent - tAfterCache);
    timingBag.tLocalStart = tAfterIntent;
  }

  // 2. Check Inflight Request Deduplication
  const existingInflight = inflightRequests.get(cacheKey);
  if (existingInflight) {
    console.log(`[AI ENGINE] Joining inflight request`);
    return await existingInflight;
  }

  // 2a. BOOLEAN LITERAL FAST-PATH (0ms Deterministic Preservation - X9)
  if (!image && !isSpecializedAiMode && cleanQuestion) {
    const boolLiteral = isBooleanLiteral(cleanQuestion);
    if (boolLiteral) {
      const latencyMs = Date.now() - startTime;
      const finalResult: EngineAnswerResult = {
        answer: boolLiteral,
        category: "BOOLEAN",
        confidence: 100,
        explanation: "",
        mode: selectedMode,
        detectedType: "BOOLEAN_LITERAL",
        question: cleanQuestion,
        latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "local-boolean-literal-engine",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
        knowledgeGapStatus: "SOLVED_LOCALLY",
        gapReason: "Diselesaikan via deterministic boolean literal.",
      };
      console.log(`[ENGINE: BOOLEAN LITERAL] Preserved deterministic literal (${latencyMs}ms)`);
      setInCache(cacheKey, finalResult);
      if (gateLocalResult(finalResult)) return finalResult;
    }
  }

  // 2a.1 Ambiguous Boolean Choice ("TRUE or FALSE?", "Benar atau Salah?")
  if (!image && cleanQuestion) {
    const qNorm = cleanQuestion.trim().toLowerCase().replace(/[?!.]/g, "");
    if (qNorm === "true or false" || qNorm === "benar atau salah" || qNorm === "true/false") {
      const latencyMs = Date.now() - startTime;
      const finalResult: EngineAnswerResult = {
        answer: "Pernyataan tidak lengkap untuk menentukan TRUE atau FALSE.",
        category: "LOGIKA",
        confidence: 100,
        explanation: "Pertanyaan ini hanya menyebutkan pilihan 'TRUE or FALSE' tanpa adanya proposisi atau premis yang dapat dinilai kebenarannya.",
        mode: selectedMode,
        detectedType: "LOGIKA",
        question: cleanQuestion,
        latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "local-deterministic-engine",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
        knowledgeGapStatus: "AMBIGUOUS",
        gapReason: "Pertanyaan hanya menyebutkan pilihan tanpa proposisi atau premis logika.",
      };
      setInCache(cacheKey, finalResult);
      if (gateLocalResult(finalResult)) return finalResult;
    }
  }

  // 2b. CHAT & FAST TYPING CHALLENGE CHECK (0ms Deterministic extraction — skip when unchanged from step 0)
  if (!image && !isSpecializedAiMode && cleanQuestion && cleanQuestion !== rawCleanQuestion) {
    const chatChallenge = detectChatChallenge(cleanQuestion);
    if (chatChallenge && chatChallenge.isChallenge) {
      const latencyMs = Date.now() - startTime;
      const finalResult: EngineAnswerResult = {
        answer: chatChallenge.exactAnswer,
        category: chatChallenge.category,
        confidence: chatChallenge.confidence,
        explanation: chatChallenge.explanation,
        mode: selectedMode,
        detectedType: chatChallenge.category,
        question: cleanQuestion,
        latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "local-fast-typing-engine",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
        knowledgeGapStatus: "SOLVED_LOCALLY",
        gapReason: "Diselesaikan via chat challenge detector.",
      };
      console.log(`[ENGINE: CHAT CHALLENGE] Extracted target text deterministically (${latencyMs}ms)`);
      setInCache(cacheKey, finalResult);
      if (gateLocalResult(finalResult)) return finalResult;
    }
  }

  // 2b.1 HUMAN QUESTION UNDERSTANDING LAYER (0ms deterministic semantic structure analysis)
  const parsedQuestion: ParsedQuestion | null = !image && cleanQuestion ? parseHumanQuestion(cleanQuestion) : null;
  if (parsedQuestion) {
    // If parsedQuestion identified challenge (fallback safeguard), preserve deterministic output
    if (parsedQuestion.challenge) {
      const challengeResult = detectChatChallenge(cleanQuestion);
      if (challengeResult && challengeResult.isChallenge) {
        const latencyMs = Date.now() - startTime;
        const finalResult: EngineAnswerResult = {
          answer: challengeResult.exactAnswer,
          category: challengeResult.category,
          confidence: challengeResult.confidence,
          explanation: challengeResult.explanation,
          mode: selectedMode,
          detectedType: challengeResult.category,
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-fast-typing-engine",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: "SOLVED_LOCALLY",
          gapReason: "Diselesaikan via chat challenge detector.",
        };
        setInCache(cacheKey, finalResult);
        if (gateLocalResult(finalResult)) return finalResult;
      }
    }
  }

  // Precompute option structure once for cleanQuestion (reused across guards and external routers)
  const cleanOptionStructure = cleanQuestion ? detectOptionStructure(cleanQuestion) : null;
  const hasOptionsCached = Boolean(cleanOptionStructure?.hasOptions);

  // 2b.2 AMBIGUITY & PREMISE GUARD v2 (0ms deterministic semantic decision layer)
  if (!image && !isSpecializedAiMode && cleanQuestion) {
    // If options (A, B, C, D) are explicitly provided in the question, they constrain the domain;
    // Otherwise, run ambiguity & premise guard.
    if (!hasOptionsCached) {
      const sessionCtx = getSessionContext(sessionId);
      const priorContextText = sessionCtx
        ? [sessionCtx.previousAnswer, ...(sessionCtx.history?.map((h) => `${h.question} ${h.answer}`) || [])].filter(Boolean).join(" ")
        : undefined;
      const ambiguityCheck = analyzeAmbiguity({ question: cleanQuestion, conversationalContext: priorContextText });

      if (ambiguityCheck.status === "PREMISE_MISMATCH") {
        const isLexicalInquiry = /\b(apa\s+(?:arti|makna)\s+(?:dari\s+)?kata|terjemahkan\s+kata|arti\s+dari\s+kata|definisi\s+kata|dalam\s+konteks)\b/i.test(cleanQuestion);
        if (!isLexicalInquiry) {
          const latencyMs = Date.now() - startTime;
          const finalResult: EngineAnswerResult = {
            answer: `Premise Mismatch: Kata '${ambiguityCheck.term}' tidak ditemukan dalam kalimat yang diberikan.`,
            category: "LOGIKA",
            confidence: 100,
            explanation: ambiguityCheck.reason,
            mode: selectedMode,
            detectedType: "PREMISE_MISMATCH",
            question: cleanQuestion,
            latencyMs,
            timestamp: new Date().toISOString(),
            modelUsed: "local-ambiguity-guard",
            engine: "LOCAL",
            fallbackUsed: false,
            cached: false,
            knowledgeGapStatus: "INSUFFICIENT_EVIDENCE",
            gapReason: ambiguityCheck.reason,
          };
          console.log(`[ENGINE: AMBIGUITY GUARD] Premise mismatch detected (${latencyMs}ms)`);
          setInCache(cacheKey, finalResult);
          if (gateLocalResult(finalResult)) return finalResult;
        }
      }

      if (ambiguityCheck.status === "AMBIGUOUS") {
        const latencyMs = Date.now() - startTime;
        const rawCandStr = ambiguityCheck.candidates.join(" / ");
        const candStr = rawCandStr
          ? ` (${rawCandStr.length > 140 ? `${rawCandStr.slice(0, 137)}...` : rawCandStr})`
          : "";
        const finalResult: EngineAnswerResult = {
          answer: `Ambigu: Pertanyaan memerlukan konteks tambahan${candStr}.`,
          category: "AMBIGU",
          confidence: 95,
          explanation: ambiguityCheck.reason,
          mode: selectedMode,
          detectedType: "AMBIGU",
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-ambiguity-guard",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: "AMBIGUOUS",
          gapReason: ambiguityCheck.reason,
        };
        console.log(`[ENGINE: AMBIGUITY GUARD] Ambiguity detected (${latencyMs}ms)`);
        setInCache(cacheKey, finalResult);
        if (gateLocalResult(finalResult)) return finalResult;
      }

      if (ambiguityCheck.status === "CLEAR" && ambiguityCheck.resolvedAnswer) {
        const latencyMs = Date.now() - startTime;
        const finalResult: EngineAnswerResult = {
          answer: ambiguityCheck.resolvedAnswer,
          category: "BAHASA",
          confidence: ambiguityCheck.confidence,
          explanation: ambiguityCheck.reason,
          mode: selectedMode,
          detectedType: "TERJEMAHAN_KONTEKSTUAL",
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-ambiguity-guard",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: "SOLVED_LOCALLY",
          gapReason: ambiguityCheck.reason || "Diselesaikan via disambiguasi konteks.",
        };
        console.log(`[ENGINE: AMBIGUITY GUARD] Contextual sense resolved (${latencyMs}ms)`);
        setInCache(cacheKey, finalResult);
        if (gateLocalResult(finalResult)) return finalResult;
      }
    }
  }

  // 2b.2 UNIVERSAL QUESTION IR (Patch #24 Semantic Representation & Patch #30 Adaptive Strategy)
  const universalIR = cleanQuestion ? parseUniversalQuestionIR(cleanQuestion) : null;
  if (universalIR?.strategySelection) {
    console.log(
      `[ADAPTIVE STRATEGY] Strategy: ${universalIR.adaptiveStrategy} | Depth: ${universalIR.explanationDepth} | Reason: ${universalIR.strategySelection.reason}`
    );
  }

  // 2b.2b UNIVERSAL ANSWERABILITY GUARD (Section 4: Factual Premise & Category Mistake Verification)
  if (!image && !isSpecializedAiMode && cleanQuestion) {
    if (!hasOptionsCached) {
      const ansEval = evaluateAnswerability({
        question: cleanQuestion,
        universalIR,
      });
      if (!ansEval.answerable && ansEval.enforcedAnswer) {
        const isAmbigu = ansEval.status === "AMBIGUOUS";
        const latencyMs = Date.now() - startTime;
        const finalResult: EngineAnswerResult = {
          answer: ansEval.enforcedAnswer,
          category: isAmbigu ? "AMBIGU" : "KNOWLEDGE_UNCERTAINTY",
          confidence: ansEval.confidence,
          explanation: ansEval.reason,
          mode: selectedMode,
          detectedType: isAmbigu ? "AMBIGU" : "ANSWERABILITY_GUARD",
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-answerability-engine",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: isAmbigu ? "AMBIGUOUS" : "INSUFFICIENT_EVIDENCE",
          gapReason: ansEval.reason,
        };
        console.log(`[ENGINE: ANSWERABILITY GUARD] ${ansEval.status} detected (${latencyMs}ms)`);
        setInCache(cacheKey, finalResult);
        if (gateLocalResult(finalResult)) return finalResult;
      }
    }
  }

  // 2b.3 UNIVERSAL REASONING & QUALITY ENGINE (0ms structured analysis layer)
  const reasoningAnalysis: ReasoningResult | null =
    !image && !isSpecializedAiMode && cleanQuestion
      ? analyzeReasoning({ question: cleanQuestion, parsedQuestion: parsedQuestion || undefined })
      : null;

  if (
    reasoningAnalysis &&
    reasoningAnalysis.intent === "LOGIC" &&
    reasoningAnalysis.resolvedAnswer &&
    !/\b(?:siapakah|siapa|kesimpulan\s+yang\s+tepat|apa\s+kesimpulan)\b/i.test(cleanQuestion)
  ) {
    const latencyMs = Date.now() - startTime;
    const finalResult: EngineAnswerResult = {
      answer: reasoningAnalysis.resolvedAnswer,
      category: "LOGIKA",
      confidence: reasoningAnalysis.confidence,
      explanation: reasoningAnalysis.reason || "Evaluasi logika deduktif terstruktur.",
      mode: selectedMode,
      detectedType: "LOGIKA",
      question: cleanQuestion,
      latencyMs,
      timestamp: new Date().toISOString(),
      modelUsed: "local-reasoning-engine",
      engine: "LOCAL",
      fallbackUsed: false,
      cached: false,
      knowledgeGapStatus: "SOLVED_LOCALLY",
      gapReason: "Diselesaikan via penalaran logika deduktif terstruktur.",
    };
    console.log(`[ENGINE: REASONING] Resolved formal logic (${latencyMs}ms)`);
    setInCache(cacheKey, finalResult);
    if (gateLocalResult(finalResult)) return finalResult;
  }

  // 2c. TRAP DEFENSE CHECK (0ms Deterministic Defense against semantic & trick questions)
  // OPTION-FIRST OVERRIDE: If structured options (A, B, C, D...) are detected,
  // trap defense result MUST be passed through the option formatter to preserve option letters (e.g. "B. Canberra").
  if (!image && !isSpecializedAiMode && cleanQuestion) {
    const trapCheck = detectTrapQuestion(cleanQuestion);
    if (trapCheck.isTrap && trapCheck.suggestedAnswer) {
      const optStructure = detectOptionStructure(cleanQuestion);
      if (optStructure.hasOptions && optStructure.options.size > 0) {
        let matchedKey: string | null = null;
        let matchedVal: string | null = null;
        const lowerAns = trapCheck.suggestedAnswer.toLowerCase().trim();

        for (const [key, val] of optStructure.options.entries()) {
          const lowerVal = val.toLowerCase().trim();
          if (lowerVal === lowerAns || lowerVal.includes(lowerAns) || lowerAns.includes(lowerVal)) {
            matchedKey = key;
            matchedVal = val;
            break;
          }
        }

        if (matchedKey && matchedVal) {
          const latencyMs = Date.now() - startTime;
          const finalResult: EngineAnswerResult = {
            answer: `${matchedKey}. ${matchedVal}`,
            category: "SOAL JEBAKAN",
            confidence: 100,
            explanation: `${trapCheck.warningTitle}: ${trapCheck.warningDetail}`,
            mode: selectedMode,
            detectedType: "PILIHAN GANDA",
            question: cleanQuestion,
            latencyMs,
            timestamp: new Date().toISOString(),
            modelUsed: "local-trap-defense-engine",
            engine: "LOCAL",
            fallbackUsed: false,
            cached: false,
            knowledgeGapStatus: "SOLVED_LOCALLY",
            gapReason: "Diselesaikan via trap defense engine.",
            isTrapQuestion: true,
            trapWarning: `${trapCheck.warningTitle}: ${trapCheck.warningDetail}`,
          };
          console.log(`[ENGINE: TRAP DEFENSE] Defended trap with option format (${latencyMs}ms)`);
          cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
          if (gateLocalResult(finalResult)) return finalResult;
        }
        // If options are present but trap answer did NOT match any option,
        // DO NOT return bare trap answer; fall through to Option Structure resolution.
      } else {
        const latencyMs = Date.now() - startTime;
        const finalResult: EngineAnswerResult = {
          answer: trapCheck.suggestedAnswer,
          category: "SOAL JEBAKAN",
          confidence: 100,
          explanation: `${trapCheck.warningTitle}: ${trapCheck.warningDetail}`,
          mode: selectedMode,
          detectedType: "SOAL JEBAKAN",
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-trap-defense-engine",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: "SOLVED_LOCALLY",
          gapReason: "Diselesaikan via trap defense engine.",
          isTrapQuestion: true,
          trapWarning: `${trapCheck.warningTitle}: ${trapCheck.warningDetail}`,
        };
        console.log(`[ENGINE: TRAP DEFENSE] Defended trap deterministically (${latencyMs}ms)`);
        setInCache(cacheKey, finalResult);
        if (gateLocalResult(finalResult)) return finalResult;
      }
    }
  }

  // 2c.2 UNKNOWN / INSUFFICIENT KNOWLEDGE GUARD (Patch #23 Requirement 6)
  if (!image && !isSpecializedAiMode && cleanQuestion) {
    const unkCheck = detectUnknownOrInsufficientKnowledge(cleanQuestion);
    if (unkCheck) {
      const latencyMs = Date.now() - startTime;
      const finalResult: EngineAnswerResult = {
        answer: unkCheck.answer,
        category: "KNOWLEDGE_UNCERTAINTY",
        confidence: 100,
        explanation: unkCheck.explanation,
        mode: selectedMode,
        detectedType: "UNCERTAINTY_GUARD",
        question: cleanQuestion,
        latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "local-deep-reasoning-engine",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
        knowledgeGapStatus: unkCheck.answer.toLowerCase().includes("ambigu") ? "AMBIGUOUS" : "INSUFFICIENT_EVIDENCE",
        gapReason: unkCheck.explanation,
      };
      console.log(`[ENGINE: UNCERTAINTY GUARD] Detected unknown/insufficient knowledge (${latencyMs}ms)`);
      setInCache(cacheKey, finalResult);
      if (gateLocalResult(finalResult)) return finalResult;
    }
  }

  // 2d. TEMPORAL GUARD CHECK (0ms Deterministic Guard for Future Unresolved Events)
  const earlyDetMathHit =
    !image && !isSpecializedAiMode && cleanQuestion ? solveDeterministicMath(cleanQuestion) : null;
  const isMathOrCalculation =
    earlyDetMathHit !== null || universalIR?.domain === "MATHEMATICS" || universalIR?.intent === "CALCULATION";
  if (!image && !isSpecializedAiMode && cleanQuestion && !isMathOrCalculation) {
    const temporalAnalysis = classifyTemporal(cleanQuestion);
    if (temporalAnalysis.isFutureUnresolved) {
      const latencyMs = Date.now() - startTime;
      const finalResult: EngineAnswerResult = {
        answer: "TIDAK PASTI (Peristiwa masa depan belum ditentukan)",
        category: "EVENT MASA DEPAN",
        confidence: 0,
        explanation: `Event tersebut belum selesai atau belum berlangsung (Kategori: ${temporalAnalysis.category}). Sesuai aturan cerdas cermat, hasil akhir belum dapat diketahui secara faktual sehingga dinyatakan tidak pasti.`,
        mode: selectedMode,
        detectedType: "TEMPORAL_FUTURE_UNRESOLVED",
        question: cleanQuestion,
        latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "local-temporal-engine",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
        knowledgeGapStatus: "INSUFFICIENT_EVIDENCE",
        gapReason: "Peristiwa masa depan belum berlangsung atau belum ditentukan.",
      };
      console.log(`[ENGINE: TEMPORAL GUARD] Future unresolved event detected (${latencyMs}ms): Returning TIDAK PASTI`);
      if (gateLocalResult(finalResult)) return finalResult;
    }
  }

  // 2d.2 INDONESIAN TIMEZONE DETERMINISTIC SOLVER (WIB, WITA, WIT)
  if (!image && !isSpecializedAiMode && cleanQuestion) {
    const tzResult = solveIndonesianTimezone(cleanQuestion);
    if (tzResult && tzResult.answer) {
      const latencyMs = Date.now() - startTime;
      const finalResult: EngineAnswerResult = {
        answer: tzResult.answer,
        category: "WAKTU",
        confidence: 100,
        explanation: tzResult.explanation,
        mode: selectedMode,
        detectedType: "TEMPORAL_TIMEZONE",
        question: cleanQuestion,
        latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "local-temporal-engine",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
        knowledgeGapStatus: "SOLVED_LOCALLY",
        gapReason: "Diselesaikan via kalkulasi zona waktu Indonesia.",
      };
      console.log(`[ENGINE: TEMPORAL] Solved Indonesian timezone deterministically (${latencyMs}ms)`);
      cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
      if (gateLocalResult(finalResult)) return finalResult;
    }
  }

  // 2d.24 NEGATION/MEMBERSHIP MCQ (v1.2.8): inline option lists are not a
  // lettered option structure and not math, so this solver was unreachable
  // in the live pipeline (questions leaked to DeepSeek/Gemini routing).
  // Its exactly-one-outlier gate is the confidence check; null escalates.
  if (!image && !isSpecializedAiMode && cleanQuestion) {
    const negationHit = solveNegationMembership(cleanQuestion);
    if (negationHit && negationHit.answer) {
      const latencyMs = Date.now() - startTime;
      const finalResult: EngineAnswerResult = {
        answer: negationHit.answer,
        category: negationHit.category || "PENGETAHUAN UMUM",
        confidence: 100,
        explanation: negationHit.explanation,
        mode: selectedMode,
        detectedType: "PILIHAN GANDA",
        question: cleanQuestion,
        latencyMs,
        providerLatencyMs: latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "local-negation-membership",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
        knowledgeGapStatus: "SOLVED_LOCALLY",
        gapReason: "Diselesaikan via solver negasi-keanggotaan lokal (tepat satu outlier).",
        parsedQuestion: parsedQuestion || undefined,
      };
      cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
      if (gateLocalResult(finalResult)) return finalResult;
    }
  }

  // 2d.25 EARLY DETERMINISTIC MATH FAST-PATH (1-3ms, skips heavy knowledge graph traversal)
  if (
    !image &&
    !isSpecializedAiMode &&
    selectedMode !== "TEBAK-TEBAKAN" &&
    cleanQuestion &&
    !/\b(bukan|kecuali|selain|tidak\s+termasuk|pilih\s+tepat|sebutkan\s+semua|lebih\s+dari\s+satu|pernyataan\s+yang|tebak|jebakan)\b/i.test(cleanQuestion) &&
    !isRiddleQuestion(cleanQuestion)
  ) {
    const optStructFast = detectOptionStructure(cleanQuestion);
    if (!optStructFast.hasOptions) {
      const fastAdv = solveAdvancedLocalMath(cleanQuestion);
      const fastWord = fastAdv ? null : solveBrowserWordMath(cleanQuestion);
      const fastPick = fastAdv || fastWord || earlyDetMathHit;

      if (fastPick && fastPick.answer && isIntentCompatible(cleanQuestion, fastPick.answer, fastPick.category)) {
        const guardedAns = enforceRequestedTargetUnit(fastPick.answer, cleanQuestion).answer;
        const latencyMs = Date.now() - startTime;
        const modelUsed = fastAdv
          ? "local-advanced-math-solver"
          : fastWord
          ? "local-browser-word-math"
          : "local-deterministic-engine";
        const confidence =
          "confidence" in fastPick && typeof fastPick.confidence === "number"
            ? fastPick.confidence <= 1
              ? Math.round(fastPick.confidence * 100)
              : Math.round(fastPick.confidence)
            : 100;
        const finalResult: EngineAnswerResult = {
          answer: guardedAns,
          category: fastPick.category || "MATEMATIKA",
          confidence,
          explanation: fastPick.explanation,
          mode: selectedMode,
          detectedType: fastPick.category || "MATEMATIKA",
          question: cleanQuestion,
          latencyMs,
          providerLatencyMs: latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed,
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: "SOLVED_LOCALLY",
          gapReason: "Diselesaikan kilat via jalur lokal matematika deterministik.",
          parsedQuestion: parsedQuestion || undefined,
        };
        console.log(`[ENGINE: FAST MATH] Solved deterministically (${latencyMs}ms)`);
        cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
        if (gateLocalResult(finalResult)) return finalResult;
      }
    } else if (
      optStructFast.choiceType !== "MULTIPLE_CHOICE" &&
      earlyDetMathHit &&
      earlyDetMathHit.selectedOption &&
      isIntentCompatible(cleanQuestion, earlyDetMathHit.answer, earlyDetMathHit.category)
    ) {
      const latencyMs = Date.now() - startTime;
      const finalResult: EngineAnswerResult = {
        answer: earlyDetMathHit.answer,
        category: earlyDetMathHit.category || "MATEMATIKA",
        confidence: 100,
        explanation: earlyDetMathHit.explanation,
        mode: selectedMode,
        detectedType: "PILIHAN GANDA",
        question: cleanQuestion,
        latencyMs,
        providerLatencyMs: latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "local-deterministic-engine",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
        knowledgeGapStatus: "SOLVED_LOCALLY",
        gapReason: "Diselesaikan kilat via kalkulasi pilihan ganda matematika lokal.",
        parsedQuestion: parsedQuestion || undefined,
      };
      console.log(`[ENGINE: FAST OPTION MATH] Solved deterministically (${latencyMs}ms)`);
      cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
      if (gateLocalResult(finalResult)) return finalResult;
    }
  }

  // 2d.3 DEEP REASONING GRAPH & GENERALIZATION ENGINE (Patch #23 & #27)
  if (!image && !isSpecializedAiMode && cleanQuestion && allowUncontractedLegacyKnowledge) {
    const deepResult = processDeepReasoningGraph(cleanQuestion, universalIR || undefined);
    if (deepResult && deepResult.answer) {
      const optStructure = detectOptionStructure(cleanQuestion);
      let formattedAnswer = deepResult.answer;
      let shouldReturnDeep = true;

      // Validate deepResult with Phase 4 Entity-Type Validator
      const deepValidation = validateAndTransformAnswer(cleanQuestion, deepResult.answer, deepResult.category);
      if (asksForDonor(cleanQuestion) && !isIntentCompatible(cleanQuestion, deepResult.answer, deepResult.category)) {
        shouldReturnDeep = false;
      } else if (!deepValidation.isValid) {
        shouldReturnDeep = false;
      } else if (deepValidation.transformedAnswer && deepValidation.transformedAnswer !== deepResult.answer) {
        formattedAnswer = deepValidation.transformedAnswer;
      }

      const isAlreadyFormattedMulti = /^[A-H](?:,\s*[A-H])+$/i.test(deepResult.answer.trim());
      if (optStructure.hasOptions && optStructure.options.size > 0 && !isAlreadyFormattedMulti) {
        let matchedKey: string | null = null;
        let matchedVal: string | null = null;
        const lowerAns = deepResult.answer.toLowerCase().trim();

        for (const [key, val] of optStructure.options.entries()) {
          const lowerVal = val.toLowerCase().trim();
          if (lowerVal === lowerAns || lowerVal.includes(lowerAns) || lowerAns.includes(lowerVal)) {
            matchedKey = key;
            matchedVal = val;
            break;
          }
        }
        if (matchedKey && matchedVal) {
          formattedAnswer = `${matchedKey}. ${matchedVal}`;
        } else {
          shouldReturnDeep = false;
        }
      }

      if (shouldReturnDeep) {
        const latencyMs = Date.now() - startTime;
        const isMultiHopGraph = deepResult.engine === "CROSS_DOMAIN" || Boolean(universalIR?.relations && universalIR.relations.length > 1);
        const finalResult: EngineAnswerResult = {
          answer: formattedAnswer,
          category: deepResult.category,
          confidence: deepResult.confidence,
          explanation: deepResult.explanation,
          mode: selectedMode,
          detectedType: `DEEP_${deepResult.engine}`,
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-deep-reasoning-engine",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: isMultiHopGraph ? "SOLVABLE_BY_REASONING" : "SOLVED_LOCALLY",
          gapReason: isMultiHopGraph
            ? `Diselesaikan via penalaran graph multi-hop (${deepResult.engine}).`
            : `Diselesaikan secara deterministik pada basis graf pengetahuan lokal.`,
          parsedQuestion: parsedQuestion || undefined,
        };
        console.log(`[ENGINE: DEEP REASONING] Solved via ${deepResult.engine} (${latencyMs}ms)`);
        cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
        if (gateLocalResult(finalResult)) return finalResult;
      }
    }
  }

  // 2d.4 UNIVERSAL QUESTION UNDERSTANDING: MULTI-HOP RELATIONAL & TARGET CLASS SOLVER (Patch #22)
  if (!image && !isSpecializedAiMode && cleanQuestion && parsedQuestion?.frame) {
    const relResult = solveMultiHopRelational(parsedQuestion.frame);
    if (relResult && relResult.answer) {
      const optStructure = detectOptionStructure(cleanQuestion);
      let formattedAnswer = relResult.answer;
      let shouldReturnRel = true;

      if (!optStructure.hasOptions) {
        const relVal = validateAndTransformAnswer(cleanQuestion, formattedAnswer, relResult.category);
        if (!relVal.isValid) {
          shouldReturnRel = false;
        } else if (relVal.transformedAnswer && relVal.transformedAnswer !== formattedAnswer) {
          formattedAnswer = relVal.transformedAnswer;
        }
      }

      if (shouldReturnRel && optStructure.hasOptions && optStructure.options.size > 0) {
        let matchedKey: string | null = null;
        let matchedVal: string | null = null;
        const lowerAns = relResult.answer.toLowerCase().trim();

        for (const [key, val] of optStructure.options.entries()) {
          const lowerVal = val.toLowerCase().trim();
          if (lowerVal === lowerAns || lowerVal.includes(lowerAns) || lowerAns.includes(lowerVal)) {
            matchedKey = key;
            matchedVal = val;
            break;
          }
        }
        if (matchedKey && matchedVal) {
          formattedAnswer = `${matchedKey}. ${matchedVal}`;
        } else {
          shouldReturnRel = false;
        }
      }

      if (shouldReturnRel) {
        const latencyMs = Date.now() - startTime;
        const finalResult: EngineAnswerResult = {
          answer: formattedAnswer,
          category: relResult.category || "GEOGRAFI",
          confidence: 100,
          explanation: relResult.explanation || `Target class ${relResult.targetClass} resolved for ${relResult.subject}.`,
          mode: selectedMode,
          detectedType: "RELATIONAL_TARGET",
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-relational-engine",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: "SOLVABLE_BY_REASONING",
          gapReason: `Diselesaikan via multi-hop relational solver (${relResult.targetClass}).`,
          parsedQuestion: parsedQuestion || undefined,
        };
        console.log(`[ENGINE: RELATIONAL TARGET] Solved multi-hop relational deterministically (${latencyMs}ms)`);
        cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
        if (gateLocalResult(finalResult)) return finalResult;
      }
    }
  }

  // 2e. OPTION STRUCTURE DETECTOR (Option-First Precedence)
  // When an option structure (A, B, C, D...) is present, it MUST take precedence over Direct Fact lookup!
  if (!image && !isSpecializedAiMode && cleanQuestion) {
    const optStructure = detectOptionStructure(cleanQuestion);
    if (optStructure.hasOptions) {
      // 2e.1 0ms Local Deterministic Option Solver
      const localOptionResult = solveLocalOptions(
        cleanQuestion,
        optStructure.options,
        optStructure.choiceType,
        optStructure.requestedCardinality
      );
      if (localOptionResult) {
        const latencyMs = Date.now() - startTime;
        const finalResult: EngineAnswerResult = {
          answer: localOptionResult.answer,
          category: localOptionResult.category,
          confidence: 100,
          explanation: localOptionResult.explanation,
          mode: selectedMode,
          detectedType: optStructure.choiceType === "MULTIPLE_CHOICE" ? "MULTIPLE_CHOICE" : "PILIHAN GANDA",
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-option-engine",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: "SOLVED_LOCALLY",
          gapReason: "Diselesaikan via option solver lokal.",
        };
        console.log(`[ENGINE: LOCAL OPTION] Solved option structure deterministically (${latencyMs}ms)`);
        cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
        if (gateLocalResult(finalResult)) return finalResult;
      }

      // 2e.2 0ms Local Math with Options. Negation/membership MCQ is NOT a
      // math question, so isMathQuestion alone never reached its solver and
      // those questions leaked to DeepSeek (live v1.2.7 evidence). The
      // membership solver has its own exactly-one-outlier confidence gate.
      const localMathOptResult =
        earlyDetMathHit ||
        solveNegationMembership(cleanQuestion) ||
        (isMathQuestion(cleanQuestion) ? solveLocalMath(cleanQuestion) : null);
      if (localMathOptResult && isIntentCompatible(cleanQuestion, localMathOptResult.answer, localMathOptResult.category)) {
        const latencyMs = Date.now() - startTime;
        const confidence = localMathOptResult.confidence <= 1 ? Math.round(localMathOptResult.confidence * 100) : Math.round(localMathOptResult.confidence);
        const finalResult: EngineAnswerResult = {
          answer: localMathOptResult.answer,
          category: localMathOptResult.category,
          confidence,
          explanation: localMathOptResult.explanation,
          mode: selectedMode,
          detectedType: localMathOptResult.category || "MATEMATIKA",
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-deterministic-engine",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: "SOLVED_LOCALLY",
          gapReason: "Diselesaikan via kalkulasi matematika lokal.",
          parsedQuestion: parsedQuestion || undefined,
        };
        console.log(`[ENGINE: LOCAL OPTION MATH] Solved deterministically (${latencyMs}ms)`);
        cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
        if (gateLocalResult(finalResult)) return finalResult;
      }

      // 2e.3 0ms Local Semantic Translation with Options (preserves option formatting e.g. "B. Paint")
      const localTransOpt = solveSemanticTranslation(cleanQuestion);
      if (localTransOpt && localTransOpt.answer) {
        const ansCandidates = localTransOpt.answer.toLowerCase().split(/\s*[\/,]\s*|\s+atau\s+/i);
        let matchedKey: string | null = null;
        let matchedVal: string | null = null;

        for (const [k, v] of optStructure.options.entries()) {
          const vLower = v.toLowerCase().trim();
          for (const cand of ansCandidates) {
            const cTrim = cand.trim();
            if (cTrim && (vLower === cTrim || vLower.includes(cTrim) || cTrim.includes(vLower))) {
              matchedKey = k;
              matchedVal = v;
              break;
            }
          }
          if (matchedKey) break;
        }

        if (matchedKey && matchedVal) {
          const latencyMs = Date.now() - startTime;
          const finalResult: EngineAnswerResult = {
            answer: `${matchedKey}. ${matchedVal}`,
            category: "BAHASA",
            confidence: 100,
            explanation: localTransOpt.explanation,
            mode: selectedMode,
            detectedType: "PILIHAN GANDA",
            question: cleanQuestion,
            latencyMs,
            timestamp: new Date().toISOString(),
            modelUsed: "local-semantic-translation",
            engine: "LOCAL",
            fallbackUsed: false,
            cached: false,
            knowledgeGapStatus: "SOLVED_LOCALLY",
            gapReason: "Diselesaikan via terjemahan semantik lokal.",
            parsedQuestion: parsedQuestion || undefined,
          };
          console.log(`[ENGINE: LOCAL OPTION TRANSLATION] Solved deterministically (${latencyMs}ms)`);
          cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
          if (gateLocalResult(finalResult)) return finalResult;
        }
      }

      // 2e.4 0ms Local Riddle with Options (preserves option formatting e.g. "B. Piano")
      const localRiddleOpt = solveRiddle(cleanQuestion);
      if (localRiddleOpt && localRiddleOpt.answer) {
        const ansLower = localRiddleOpt.answer.toLowerCase();
        let matchedKey: string | null = null;
        let matchedVal: string | null = null;

        for (const [k, v] of optStructure.options.entries()) {
          const vLower = v.toLowerCase().trim();
          if (vLower === ansLower || vLower.includes(ansLower) || ansLower.includes(vLower)) {
            matchedKey = k;
            matchedVal = v;
            break;
          }
        }

        if (matchedKey && matchedVal) {
          const latencyMs = Date.now() - startTime;
          const finalResult: EngineAnswerResult = {
            answer: `${matchedKey}. ${matchedVal}`,
            category: "TEBAK-TEBAKAN",
            confidence: 100,
            explanation: localRiddleOpt.explanation,
            mode: selectedMode,
            detectedType: "PILIHAN GANDA",
            question: cleanQuestion,
            latencyMs,
            timestamp: new Date().toISOString(),
            modelUsed: "local-riddle-engine",
            engine: "LOCAL",
            fallbackUsed: false,
            cached: false,
            knowledgeGapStatus: "SOLVED_LOCALLY",
            gapReason: "Diselesaikan via tebak-tebakan lokal.",
            parsedQuestion: parsedQuestion || undefined,
          };
          console.log(`[ENGINE: LOCAL OPTION RIDDLE] Solved deterministically (${latencyMs}ms)`);
          cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
          if (gateLocalResult(finalResult)) return finalResult;
        }
      }
    } else {
      // 2f. DIRECT FACT: TEMPORAL DETERMINISTIC FACT RESOLVER (only when NO option structure exists)
      const temporalFact = resolveTemporalFact(cleanQuestion, getReferenceDate());
      if (temporalFact) {
        const latencyMs = Date.now() - startTime;
        const finalResult: EngineAnswerResult = {
          answer: temporalFact.answer,
          category: temporalFact.category,
          confidence: Math.round(temporalFact.confidence * 100),
          explanation: temporalFact.explanation,
          mode: selectedMode,
          detectedType: temporalFact.category,
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-temporal-engine",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: "SOLVED_LOCALLY",
          gapReason: "Diselesaikan via temporal engine lokal.",
          parsedQuestion: parsedQuestion || undefined,
        };
        console.log(`[ENGINE: TEMPORAL FACT] Resolved factual answer (${latencyMs}ms)`);
        cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
        if (gateLocalResult(finalResult)) return finalResult;
      }

      // 2g. DIRECT FACT: SEMANTIC TRANSLATION RESOLVER (0ms deterministic sense-aware translation)
      const transFact = solveSemanticTranslation(cleanQuestion);
      if (transFact) {
        const latencyMs = Date.now() - startTime;
        const finalResult: EngineAnswerResult = {
          answer: transFact.answer,
          category: transFact.category || "BAHASA",
          confidence: transFact.ambiguous ? 60 : 100,
          explanation: transFact.explanation,
          mode: selectedMode,
          detectedType: transFact.ambiguous ? "AMBIGUOUS" : "TRANSLATION",
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-semantic-translation",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: transFact.ambiguous ? "AMBIGUOUS" : "SOLVED_LOCALLY",
          gapReason: transFact.explanation || "Diselesaikan via terjemahan semantik lokal.",
          parsedQuestion: parsedQuestion || undefined,
        };
        console.log(`[ENGINE: SEMANTIC TRANSLATION] Resolved answer (${latencyMs}ms, ambiguous=${Boolean(transFact.ambiguous)})`);
        cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
        if (gateLocalResult(finalResult)) return finalResult;
      }

      // 2h. DIRECT FACT: RIDDLE RESOLVER (0ms deterministic riddle solver)
      const riddleFact = solveRiddle(cleanQuestion);
      if (riddleFact) {
        const latencyMs = Date.now() - startTime;
        const finalResult: EngineAnswerResult = {
          answer: riddleFact.answer,
          category: riddleFact.category || "TEBAK-TEBAKAN",
          confidence: 100,
          explanation: riddleFact.explanation,
          mode: selectedMode,
          detectedType: "TEBAK-TEBAKAN",
          question: cleanQuestion,
          latencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: "local-riddle-engine",
          engine: "LOCAL",
          fallbackUsed: false,
          cached: false,
          knowledgeGapStatus: "SOLVED_LOCALLY",
          gapReason: "Diselesaikan via tebak-tebakan lokal.",
          parsedQuestion: parsedQuestion || undefined,
        };
        console.log(`[ENGINE: RIDDLE] Resolved riddle answer (${latencyMs}ms)`);
        cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
        if (gateLocalResult(finalResult)) return finalResult;
      }

      // 2i. DIRECT FACT: LOCAL KNOWLEDGE RESOLVER (0ms deterministic knowledge lookup)
      // Skipped when the fail-closed target gate pre-check proves an uncontracted
      // legacy substring match would be unconditionally rejected (saves 50-500ms CPU).
      const directKnowledge = allowUncontractedLegacyKnowledge
        ? (solveUnifiedKnowledge(cleanQuestion) || solveLocalGeneralKnowledge(cleanQuestion) || solveEngineBoostKnowledge(cleanQuestion))
        : null;
      if (directKnowledge && directKnowledge.answer && isIntentCompatible(cleanQuestion, directKnowledge.answer, directKnowledge.category)) {
        const directValidation = validateAndTransformAnswer(cleanQuestion, directKnowledge.answer, directKnowledge.category);
        if (directValidation.isValid) {
          if (directValidation.transformedAnswer) {
            directKnowledge.answer = directValidation.transformedAnswer;
          }
          const latencyMs = Date.now() - startTime;
          const confidence = directKnowledge.confidence <= 1 ? Math.round(directKnowledge.confidence * 100) : Math.round(directKnowledge.confidence);
          const finalResult: EngineAnswerResult = {
            answer: directKnowledge.answer,
            category: directKnowledge.category || "PENGETAHUAN UMUM",
            confidence,
            explanation: directKnowledge.explanation,
            mode: selectedMode,
            detectedType: directKnowledge.category || "PENGETAHUAN UMUM",
            question: cleanQuestion,
            latencyMs,
            timestamp: new Date().toISOString(),
            modelUsed: "local-unified-knowledge",
            engine: "LOCAL",
            fallbackUsed: false,
            cached: false,
            knowledgeGapStatus: "SOLVED_LOCALLY",
            gapReason: "Diselesaikan via basis data pengetahuan lokal.",
            parsedQuestion: parsedQuestion || undefined,
          };
          console.log(`[ENGINE: DIRECT KNOWLEDGE] Solved deterministically (${latencyMs}ms)`);
          cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
          if (gateLocalResult(finalResult)) return finalResult;
        }
      }

      // 2j. Curated Instant Knowledge Bank & Smart Local Solvers (#1-#17, 0-1ms deterministic)
      if (selectedMode !== "TEBAK-TEBAKAN") {
        const bankHit = allowUncontractedLegacyKnowledge ? solveInstantKnowledgeBank(cleanQuestion) : null;
        const bankValidation = bankHit && bankHit.answer
          ? validateAndTransformAnswer(cleanQuestion, bankHit.answer, bankHit.category)
          : null;
        if (bankHit && bankHit.answer && bankValidation?.isValid) {
          const finalBankAns = bankValidation.transformedAnswer || bankHit.answer;
          const latencyMs = Date.now() - startTime;
          const finalResult: EngineAnswerResult = {
            answer: finalBankAns,
            category: bankHit.category,
            confidence: 99,
            explanation: bankHit.explanation,
            mode: selectedMode,
            detectedType: bankHit.category,
            question: cleanQuestion,
            latencyMs,
            providerLatencyMs: latencyMs,
            timestamp: new Date().toISOString(),
            modelUsed: "instant-knowledge-bank",
            engine: "LOCAL",
            fallbackUsed: false,
            cached: false,
            knowledgeGapStatus: "SOLVED_LOCALLY",
            gapReason: "Diselesaikan instan via Bank Pengetahuan Cerdas Cermat lokal.",
            parsedQuestion: parsedQuestion || undefined,
          };
          console.log(`[ENGINE: INSTANT BANK] Solved deterministically (${latencyMs}ms)`);
          cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
          if (gateLocalResult(finalResult)) return finalResult;
        }

        const smartSolverHit = solveSmartLocalSolvers(cleanQuestion);
        const smartValidation = smartSolverHit && smartSolverHit.answer
          ? validateAndTransformAnswer(cleanQuestion, smartSolverHit.answer, smartSolverHit.category)
          : null;
        if (smartSolverHit && smartSolverHit.answer && smartValidation?.isValid) {
          const finalSmartAns = smartValidation.transformedAnswer || smartSolverHit.answer;
          const latencyMs = Date.now() - startTime;
          const finalResult: EngineAnswerResult = {
            answer: finalSmartAns,
            category: smartSolverHit.category,
            confidence: 100,
            explanation: smartSolverHit.explanation,
            mode: selectedMode,
            detectedType: smartSolverHit.category,
            question: cleanQuestion,
            latencyMs,
            providerLatencyMs: latencyMs,
            timestamp: new Date().toISOString(),
            modelUsed: "local-smart-solver",
            engine: "LOCAL",
            fallbackUsed: false,
            cached: false,
            knowledgeGapStatus: "SOLVED_LOCALLY",
            gapReason: "Diselesaikan deterministik via Smart Local Solver (satuan/kalender/deret/sandi/anagram).",
            parsedQuestion: parsedQuestion || undefined,
          };
          console.log(`[ENGINE: SMART SOLVER] Solved deterministically (${latencyMs}ms)`);
          cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
          if (gateLocalResult(finalResult)) return finalResult;
        }

        const advancedMathHit = solveAdvancedLocalMath(cleanQuestion);
        if (advancedMathHit && advancedMathHit.answer && isIntentCompatible(cleanQuestion, advancedMathHit.answer, advancedMathHit.category)) {
          const guardedAdvAnswer = !detectOptionStructure(cleanQuestion).hasOptions
            ? enforceRequestedTargetUnit(advancedMathHit.answer, cleanQuestion).answer
            : advancedMathHit.answer;
          const latencyMs = Date.now() - startTime;
          const finalResult: EngineAnswerResult = {
            answer: guardedAdvAnswer,
            category: advancedMathHit.category,
            confidence: 100,
            explanation: advancedMathHit.explanation,
            mode: selectedMode,
            detectedType: advancedMathHit.category,
            question: cleanQuestion,
            latencyMs,
            providerLatencyMs: latencyMs,
            timestamp: new Date().toISOString(),
            modelUsed: "local-advanced-math-solver",
            engine: "LOCAL",
            fallbackUsed: false,
            cached: false,
            knowledgeGapStatus: "SOLVED_LOCALLY",
            gapReason: "Diselesaikan deterministik 0ms via Advanced Local Math Solver.",
            parsedQuestion: parsedQuestion || undefined,
          };
          console.log(`[ENGINE: ADVANCED MATH] Solved deterministically (${latencyMs}ms)`);
          cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
          if (gateLocalResult(finalResult)) return finalResult;
        }
      }
    }
  }

  // 3. AUTO ROUTER: Determine engine (skip local checks since steps 2a-2j already evaluated local solvers)
  const tRouterStart = performance.now();
  if (timingBag && timingBag.tLocalStart !== undefined) {
    timingBag.stages.localSolversMs = roundStageMs(tRouterStart - timingBag.tLocalStart);
  }
  const decidedEngine = routeQuestion({
    question: cleanQuestion,
    mode: selectedMode,
    image,
    groqAvailable: simulateGroqError ? true : undefined,
    deepseekAvailable:
      !simulateGroqError && !simulateApiFailure && isBangunWebAvailable() && isProviderHealthy("DEEPSEEK"),
    skipLocalChecks: true,
  });
  if (timingBag) {
    timingBag.stages.routerMs = roundStageMs(performance.now() - tRouterStart);
  }

  console.log(`[AUTO ROUTER] Assigned Engine: ${decidedEngine}`);

  // JALUR 1: LOCAL (Deterministic math calculation & verified Knowledge Graph facts)
  if (decidedEngine === "LOCAL") {
    const localMathResult = earlyDetMathHit || solveLocalMath(cleanQuestion);
    if (localMathResult && isIntentCompatible(cleanQuestion, localMathResult.answer, localMathResult.category)) {
      const guardedLocalAnswer = !detectOptionStructure(cleanQuestion).hasOptions
        ? enforceRequestedTargetUnit(localMathResult.answer, cleanQuestion).answer
        : localMathResult.answer;
      const latencyMs = Date.now() - startTime;
      const confidence = localMathResult.confidence <= 1 ? Math.round(localMathResult.confidence * 100) : Math.round(localMathResult.confidence);
      const finalResult: EngineAnswerResult = {
        answer: guardedLocalAnswer,
        category: localMathResult.category,
        confidence,
        explanation: localMathResult.explanation,
        mode: selectedMode,
        detectedType: localMathResult.category || "MATEMATIKA",
        question: cleanQuestion,
        latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "local-deterministic-engine",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
        knowledgeGapStatus: "SOLVED_LOCALLY",
        gapReason: "Diselesaikan via kalkulasi matematika lokal.",
      };
      console.log(`[ENGINE: LOCAL ${localMathResult.category === "MATEMATIKA" ? "MATH" : "DETERMINISTIC"}] Solved deterministically (${latencyMs}ms)`);
      cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
      if (gateLocalResult(finalResult)) return finalResult;
    } else if (localMathResult) {
      console.warn(`[INTENT VALIDATOR] Rejected local math answer due to intent mismatch. Delegating to LLM.`);
    }

    const localKnowledgeResult = solveUnifiedKnowledge(cleanQuestion);
    if (localKnowledgeResult && isIntentCompatible(cleanQuestion, localKnowledgeResult.answer, localKnowledgeResult.category)) {
      const optStructure = detectOptionStructure(cleanQuestion);
      let isValidOptionMatch = true;
      if (!optStructure.hasOptions) {
        const localVal = validateAndTransformAnswer(cleanQuestion, localKnowledgeResult.answer, localKnowledgeResult.category);
        if (!localVal.isValid) {
          isValidOptionMatch = false;
        } else if (localVal.transformedAnswer) {
          localKnowledgeResult.answer = localVal.transformedAnswer;
        }
      } else if (optStructure.options.size > 0) {
        let matchedKey: string | null = null;
        let matchedVal: string | null = null;
        const lowerAns = localKnowledgeResult.answer.toLowerCase().trim();
        for (const [key, val] of optStructure.options.entries()) {
          const lowerVal = val.toLowerCase().trim();
          if (lowerVal === lowerAns || lowerVal.includes(lowerAns) || lowerAns.includes(lowerVal)) {
            matchedKey = key;
            matchedVal = val;
            break;
          }
        }
        if (matchedKey && matchedVal) {
          localKnowledgeResult.answer = `${matchedKey}. ${matchedVal}`;
        } else {
          isValidOptionMatch = false;
        }
      }

      if (isValidOptionMatch) {
        const latencyMs = Date.now() - startTime;
        const confidence = localKnowledgeResult.confidence <= 1 ? Math.round(localKnowledgeResult.confidence * 100) : Math.round(localKnowledgeResult.confidence);
        const finalResult: EngineAnswerResult = {
          answer: localKnowledgeResult.answer,
        category: localKnowledgeResult.category,
        confidence,
        explanation: localKnowledgeResult.explanation,
        mode: selectedMode,
        detectedType: localKnowledgeResult.category,
        question: cleanQuestion,
        latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "local-knowledge-engine",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
        knowledgeGapStatus: "SOLVED_LOCALLY",
        gapReason: "Diselesaikan via basis data pengetahuan lokal.",
      };
      console.log(`[ENGINE: LOCAL KNOWLEDGE] Solved deterministically (${latencyMs}ms)`);
      cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion);
      if (gateLocalResult(finalResult)) return finalResult;
      }
    } else if (localKnowledgeResult) {
      console.warn(`[INTENT VALIDATOR] Rejected local knowledge answer due to intent mismatch. Delegating to LLM.`);
    }
  }

  if (localOnly) {
    return null;
  }

  // 4. Wrap execution in inflight promise to prevent duplicate external calls
  const executionPromise = (async (): Promise<EngineAnswerResult> => {
    let fallbackUsed = false;
    let fallbackFrom: EngineType | undefined = undefined;
    const tRagStart = performance.now();
    let retrievedContext = retrieveLocalContext(cleanQuestion) || "";
    if (timingBag) {
      timingBag.stages.localRagMs = roundStageMs(performance.now() - tRagStart);
    }
    let webSearchResults: TavilySearchResultItem[] | undefined = undefined;
    let searchEngineUsed: "TAVILY" | "WIKIPEDIA" | "WEB_SEARCH" | "GOOGLE_SEARCH" | "NONE" = "NONE";
    let searchLatencyMs = 0;
    let riddleWebDirectFallback = "";
    const attemptedLiveProviders = new Set<EngineType>();
    let uncertaintyRecoveryAttempted = false;
    let triedTavilyInRequest = false;
    let triedFreshnessWebSearch = false;
    let triedWikiInRequest = false;

    if (retrievedContext) {
      console.log(`[LOCAL RAG] Found verified factual context (chars=${retrievedContext.length})`);
    }

    const queryRequestId =
      options.requestId || `req_${startTime.toString(36)}_${crypto.randomBytes(3).toString("hex")}`;

    // Reconcile all BangunWeb calls (main + retries + gpt-6-luna-search + recovery) plus optional Groq tokens
    const buildReconciledTokenFields = (groqUsage?: {
      promptTokens?: number;
      completionTokens?: number;
      totalTokens?: number;
      modelUsed?: string;
    }) => {
      const bw = getBangunWebTokensForRequest(queryRequestId);
      const gp = groqUsage?.promptTokens;
      const gc = groqUsage?.completionTokens;
      const gt = groqUsage?.totalTokens ?? (gp !== undefined && gc !== undefined ? gp + gc : undefined);

      const promptTokens =
        bw.promptTokens !== undefined || gp !== undefined
          ? (bw.promptTokens ?? 0) + (gp ?? 0)
          : undefined;
      const completionTokens =
        bw.completionTokens !== undefined || gc !== undefined
          ? (bw.completionTokens ?? 0) + (gc ?? 0)
          : undefined;
      const totalTokens =
        bw.totalTokens !== undefined || gt !== undefined
          ? (bw.totalTokens ?? 0) + (gt ?? 0)
          : undefined;
      const billedTokens = bw.billedTokens;

      const models = [...bw.models];
      if (groqUsage?.modelUsed && !models.includes(groqUsage.modelUsed)) {
        models.push(groqUsage.modelUsed);
      }
      const calls = bw.callCount + (groqUsage && gt !== undefined ? 1 : 0);

      return {
        requestId: queryRequestId,
        ...(promptTokens !== undefined ? { promptTokens } : {}),
        ...(completionTokens !== undefined ? { completionTokens } : {}),
        ...(bw.reasoningTokens !== undefined ? { reasoningTokens: bw.reasoningTokens } : {}),
        ...(totalTokens !== undefined ? { totalTokens } : {}),
        ...(billedTokens !== undefined ? { billedTokens } : {}),
        ...(calls > 0
          ? {
              tokenBreakdown: {
                calls,
                models,
                ...(bw.totalTokens !== undefined ? { bangunWebTokens: bw.totalTokens } : {}),
                ...(gt !== undefined ? { groqTokens: gt } : {}),
              },
            }
          : {}),
      };
    };

    const isRiddleCached = Boolean(cleanQuestion && isRiddleQuestion(cleanQuestion));
    const isUnseenRiddleQuery =
      !image &&
      !isSpecializedAiMode &&
      (selectedMode === "TEBAK-TEBAKAN" || isRiddleCached);
    const MAX_TOTAL_EXTERNAL_BUDGET_MS = isUnseenRiddleQuery ? 9000 : 8500;

    // Helper: On uncertain/low-confidence AI outputs, run at most one live web search
    // (for temporal/officeholder/freshness queries) + parallel Wikipedia lookup before accepting TIDAK PASTI.
    const tryWikiUncertaintyRecovery = async (
      currentAnswer: string,
      currentConfidence: number,
      currentContractStatus?: string,
      currentEngine?: EngineType
    ): Promise<{
      answer: string;
      explanation?: string;
      confidence: number;
      results?: TavilySearchResultItem[];
      searchEngineUsed?: "TAVILY" | "WIKIPEDIA" | "WEB_SEARCH";
      wikiLatencyMs?: number;
      engine: EngineType;
      modelUsed: string;
      providerDisplay?: string;
    } | null> => {
      if (image || uncertaintyRecoveryAttempted) return null;
      if (currentContractStatus === "IMPOSSIBLE_PREMISE" || currentContractStatus === "AMBIGUOUS") return null;
      const trimmedCurrent = (currentAnswer || "").trim();
      // Explicit factual negative ("Belum ada") is verified-negative, not uncertainty.
      if (/^belum\s+ada\b/i.test(trimmedCurrent)) return null;
      const isUncertain =
        !trimmedCurrent ||
        /^tidak\s+pasti$/i.test(trimmedCurrent) ||
        currentConfidence < 75;
      if (!isUncertain) return null;

      uncertaintyRecoveryAttempted = true;
      let recoveredResults: TavilySearchResultItem[] | undefined = undefined;
      let recoveredSearchEngine: "TAVILY" | "WIKIPEDIA" | "WEB_SEARCH" | undefined = undefined;
      let recoveredLatencyMs: number | undefined = undefined;
      let combinedContext = retrievedContext || "";

      const needsTemporalWebLookup =
        isFreshnessCached ||
        /\b(?:sedang\s+menjabat|menjabat\s+(?:pada|saat)|ketua\s+(?:ma|mk|mpr|dpr|dpd|bpk|ky|kpk|mahkamah\s+agung|mahkamah\s+konstitusi)|kapolri|panglima\s+tni|jaksa\s+agung|gubernur\s+(?:bi|bank\s+indonesia)|menteri)\b/i.test(
          cleanQuestion
        );

      let recoveryWikiPromise: Promise<Awaited<ReturnType<typeof executeWikiSearch>> | null> | null = null;
      const startRecoveryWiki = () => {
        if (searchEngineUsed === "NONE" && !triedWikiInRequest && !recoveryWikiPromise && shouldAttemptWikiLookup(cleanQuestion)) {
          const wikiRem = MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime);
          if (wikiRem >= 1800) {
            triedWikiInRequest = true;
            recoveryWikiPromise = executeWikiSearch(cleanQuestion, {
              timeoutMs: Math.min(2000, wikiRem - 900),
            }).catch(() => null);
          }
        }
      };

      if (searchEngineUsed === "NONE" && needsTemporalWebLookup && !simulateApiFailure) {
        const remaining = MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime);
        if (remaining >= 1400 && !triedTavilyInRequest && isTavilyAvailable()) {
          triedTavilyInRequest = true;
          startRecoveryWiki();
          const tavRes = await executeTavilySearch(cleanQuestion, {
            overrideTimeoutMs: Math.min(2000, remaining - 700),
          });
          if (tavRes.success && tavRes.results.length > 0 && tavRes.formattedContext) {
            recoveredResults = tavRes.results;
            recoveredSearchEngine = "TAVILY";
            recoveredLatencyMs = tavRes.latencyMs;
            combinedContext = combinedContext
              ? `${combinedContext}\n\n${tavRes.formattedContext}`
              : tavRes.formattedContext;
          }
        }
        const remAfterTavily = MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime);
        if (!recoveredResults && remAfterTavily >= 1400 && !triedFreshnessWebSearch && isBangunWebAvailable()) {
          triedFreshnessWebSearch = true;
          startRecoveryWiki();
          const freshWeb = await searchWebContextForQuery(cleanQuestion, {
            intent: "FRESHNESS",
            timeoutMs: Math.min(2400, remAfterTavily - 700),
            skipTavily: triedTavilyInRequest,
            signal,
            requestId: queryRequestId,
          });
          if (freshWeb.success && freshWeb.formattedContext) {
            recoveredResults = freshWeb.results;
            recoveredSearchEngine =
              freshWeb.searchEngineUsed === "TAVILY" ? "TAVILY" : "WEB_SEARCH";
            recoveredLatencyMs = freshWeb.latencyMs;
            combinedContext = combinedContext
              ? `${combinedContext}\n\n${freshWeb.formattedContext}`
              : freshWeb.formattedContext;
          }
        }
      }

      if (searchEngineUsed === "NONE" && !recoveredResults) {
        startRecoveryWiki();
        const wikiRes = recoveryWikiPromise ? await recoveryWikiPromise : null;
        if (wikiRes && wikiRes.success && wikiRes.results.length > 0 && wikiRes.formattedContext) {
          recoveredResults = wikiRes.results;
          recoveredSearchEngine = "WIKIPEDIA";
          recoveredLatencyMs = wikiRes.latencyMs;
          combinedContext = combinedContext
            ? `${combinedContext}\n\n${wikiRes.formattedContext}`
            : wikiRes.formattedContext;
        }
      }

      // Propagate any newly retrieved live context so downstream fallback engines also benefit
      if (recoveredResults && recoveredSearchEngine) {
        retrievedContext = combinedContext;
        searchEngineUsed = recoveredSearchEngine;
        searchLatencyMs = recoveredLatencyMs ?? searchLatencyMs;
        webSearchResults = recoveredResults;
      }

      const afterLookupRemaining = MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime);
      if (afterLookupRemaining < 900) return null;

      // Skip re-querying DeepSeek if DeepSeek itself already failed and no new context was added
      if (currentEngine === "DEEPSEEK" && !recoveredResults) return null;

      if (
        isBangunWebAvailable() &&
        (currentEngine === "DEEPSEEK" || attemptedLiveProviders.size < MAX_LIVE_LLM_PROVIDERS_PER_QUERY) &&
        (currentEngine !== "DEEPSEEK" || recoveredResults)
      ) {
        attemptedLiveProviders.add("DEEPSEEK");
        const dsRetry = await queryBangunWebDeepSeek({
          question: cleanQuestion,
          mode: selectedMode,
          retrievedContext: combinedContext || undefined,
          timeoutMs: Math.min(3500, afterLookupRemaining),
          maxRetries: 0,
          promptVariant: "optimized",
          reasoningEffort: "none",
          signal,
          requestId: queryRequestId,
          precomputed: { universalIR, isChatChallenge: false, isRiddle: isRiddleCached },
        });
        if (
          dsRetry.success &&
          dsRetry.answer &&
          dsRetry.answer.trim().length > 0 &&
          !/^tidak\s+pasti$/i.test(dsRetry.answer.trim())
        ) {
          return {
            answer: dsRetry.answer.trim(),
            explanation: dsRetry.explanation,
            confidence: Math.max(88, typeof dsRetry.confidence === "number" ? dsRetry.confidence : 92),
            ...(recoveredResults
              ? {
                  results: recoveredResults,
                  searchEngineUsed: recoveredSearchEngine,
                  wikiLatencyMs: recoveredLatencyMs,
                }
              : {}),
            engine: "DEEPSEEK",
            modelUsed: dsRetry.model,
            providerDisplay: "DEEPSEEK V4 FLASH",
          };
        }
      }

      if (
        isGroqAvailable() &&
        recoveredResults &&
        (attemptedLiveProviders.has("GROQ") || attemptedLiveProviders.size < MAX_LIVE_LLM_PROVIDERS_PER_QUERY)
      ) {
        attemptedLiveProviders.add("GROQ");
        try {
          const groqRetry = await processGroqQuery({
            question: cleanQuestion,
            mode: selectedMode,
            retrievedContext: combinedContext,
            questionIR: universalIR,
            maxTimeoutMs: Math.min(2500, MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime)),
            signal,
          });
          const cand = (groqRetry.answer || "").trim();
          if (cand && !/^tidak\s+pasti$/i.test(cand)) {
            return {
              answer: canonicalizeAnswer(cand, cleanQuestion),
              explanation: groqRetry.explanation,
              confidence: Math.max(85, groqRetry.confidence || 88),
              results: recoveredResults,
              searchEngineUsed: recoveredSearchEngine,
              wikiLatencyMs: recoveredLatencyMs,
              engine: "GROQ",
              modelUsed: groqRetry.modelUsed,
              providerDisplay: "GROQ",
            };
          }
        } catch {
          // Ignore recovery Groq failure
        }
      }

      return null;
    };

    // 4b. FAST WEB / WIKIPEDIA ENRICHMENT
    // Invoked for unseen TEBAK-TEBAKAN/plesetan, TEBAK LIRIK, or freshness/live-events queries.
    const isLyricsLookupQuery =
      !image &&
      (selectedMode === "TEBAK LIRIK" ||
        /\b(lanjutkan\s+lirik|lirik\s+lagu|judul\s+lagu\s+dari|siapa\s+penyanyi\s+lagu)\b/i.test(cleanQuestion));

    if (isUnseenRiddleQuery && !simulateApiFailure) {
      const riddleSearch = await searchWebForUnseenRiddle(cleanQuestion, {
        timeoutMs: 2800,
        signal,
        requestId: queryRequestId,
      });
      if (riddleSearch.success) {
        searchEngineUsed = riddleSearch.searchEngineUsed;
        searchLatencyMs = riddleSearch.latencyMs;
        webSearchResults = riddleSearch.results;
        riddleWebDirectFallback = riddleSearch.directAnswer || "";
        if (riddleSearch.formattedContext) {
          retrievedContext = retrievedContext
            ? `${retrievedContext}\n\n${riddleSearch.formattedContext}`
            : riddleSearch.formattedContext;
        }
        console.log(
          `[RIDDLE WEB SEARCH] Enriched unseen riddle via ${riddleSearch.searchEngineUsed} (${riddleSearch.latencyMs}ms, cached=${riddleSearch.cached})`
        );
      }
    } else if (isLyricsLookupQuery && !simulateApiFailure) {
      const lyricsSearch = await searchWebContextForQuery(cleanQuestion, {
        intent: "LYRICS",
        timeoutMs: 2200,
        signal,
        requestId: queryRequestId,
      });
      if (lyricsSearch.success) {
        searchEngineUsed = lyricsSearch.searchEngineUsed;
        searchLatencyMs = lyricsSearch.latencyMs;
        webSearchResults = lyricsSearch.results;
        if (lyricsSearch.formattedContext) {
          retrievedContext = retrievedContext
            ? `${retrievedContext}\n\n${lyricsSearch.formattedContext}`
            : lyricsSearch.formattedContext;
        }
      }
    } else if (
      !image &&
      isFreshnessCached &&
      !(
        !simulateApiFailure &&
        !simulateGroqError &&
        !isTavilyAvailable() &&
        Boolean(process.env.GEMINI_API_KEY) &&
        isModelHealthy("gemini-google-search")
      )
    ) {
      const canHandOffToGeminiSearch =
        !simulateApiFailure &&
        !simulateGroqError &&
        Boolean(process.env.GEMINI_API_KEY) &&
        isModelHealthy("gemini-google-search");
      const freshnessStartRemaining = MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime);
      let parallelWikiPromise: Promise<Awaited<ReturnType<typeof executeWikiSearch>> | null> | null = null;
      const startParallelWiki = () => {
        if (!canHandOffToGeminiSearch && !parallelWikiPromise && shouldAttemptWikiLookup(cleanQuestion)) {
          const wikiRem = MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime);
          if (wikiRem >= 600) {
            triedWikiInRequest = true;
            parallelWikiPromise = executeWikiSearch(cleanQuestion, {
              timeoutMs: Math.min(1200, wikiRem),
            }).catch(() => null);
          }
        }
      };

      let triedTavily = false;
      if (isSerperAvailable() && freshnessStartRemaining >= 600) {
        const serperTimeout = Math.min(1600, freshnessStartRemaining);
        const serperPromise = executeSerperSearch(cleanQuestion, { timeoutMs: serperTimeout, signal });
        startParallelWiki();
        const serperRes = await serperPromise;
        if (serperRes.success && serperRes.results.length > 0) {
          searchEngineUsed = "WEB_SEARCH";
          searchLatencyMs = serperRes.latencyMs;
          webSearchResults = serperRes.results;
          retrievedContext = retrievedContext
            ? `${retrievedContext}\n\n${serperRes.formattedContext}`
            : serperRes.formattedContext;
        }
      }

      if (searchEngineUsed === "NONE" && shouldPerformWebSearch(cleanQuestion) && freshnessStartRemaining >= 600) {
        triedTavily = true;
        triedTavilyInRequest = true;
        const searchTimeout = Math.min(1800, freshnessStartRemaining);
        const tavilyPromise = executeTavilySearch(cleanQuestion, { overrideTimeoutMs: searchTimeout });
        // Run Wikipedia in parallel as a zero-extra-wait fallback if live search is empty/times out.
        startParallelWiki();
        const searchRes = await tavilyPromise;
        if (searchRes.success && searchRes.results.length > 0) {
          searchEngineUsed = "TAVILY";
          searchLatencyMs = searchRes.latencyMs;
          webSearchResults = searchRes.results;
          retrievedContext = retrievedContext
            ? `${retrievedContext}\n\n${searchRes.formattedContext}`
            : searchRes.formattedContext;
        }
      }

      if (searchEngineUsed === "NONE" && !simulateApiFailure && isBangunWebAvailable() && !canHandOffToGeminiSearch) {
        const remainingForFreshWeb = MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime);
        if (remainingForFreshWeb >= 800) {
          triedFreshnessWebSearch = true;
          const freshWebPromise = searchWebContextForQuery(cleanQuestion, {
            intent: "FRESHNESS",
            timeoutMs: Math.min(triedTavily ? 1800 : 2200, remainingForFreshWeb),
            skipTavily: triedTavily,
            signal,
            requestId: queryRequestId,
          });
          // Start Wikipedia right after live search dispatch so both run concurrently.
          startParallelWiki();
          const freshWeb = await freshWebPromise;
          if (freshWeb.success && freshWeb.formattedContext) {
            searchEngineUsed = freshWeb.searchEngineUsed;
            searchLatencyMs = freshWeb.latencyMs;
            webSearchResults = freshWeb.results;
            retrievedContext = retrievedContext
              ? `${retrievedContext}\n\n${freshWeb.formattedContext}`
              : freshWeb.formattedContext;
          }
        }
      }

      if (searchEngineUsed === "NONE" && !canHandOffToGeminiSearch) {
        startParallelWiki();
        const wikiRes = parallelWikiPromise ? await parallelWikiPromise : null;
        if (wikiRes && wikiRes.success && wikiRes.results.length > 0) {
          searchEngineUsed = "WIKIPEDIA";
          searchLatencyMs = wikiRes.latencyMs;
          webSearchResults = wikiRes.results;
          retrievedContext = retrievedContext
            ? `${retrievedContext}\n\n${wikiRes.formattedContext}`
            : wikiRes.formattedContext;
        }
      }
    } else if (!image && !simulateApiFailure && !simulateGroqError) {
      // Pillar 2 & 4: 4-Pipe Zero-Steal Router — Search-First Parallel Grounding
      // For open-ended factual/entity questions outside Knowledge Graph, query Serper (when
      // configured) + Wikipedia ID/EN concurrently at t=0ms so DeepSeek reads verified evidence.
      const executionPipe = classifyExecutionPipe({
        question: cleanQuestion,
        target: precomputedTarget,
        hasOptions: hasOptionsCached,
        isMathOrCalculation,
        isFreshFact: isFreshnessCached,
        isRiddle: isRiddleCached,
        hasImage: Boolean(image),
        hasKnowledgeGraphHit: false,
      });
      const canRunLiveSearchGrounding =
        isSerperAvailable() ||
        (process.env.CERDAS_ENABLE_LIVE_WIKI_GROUNDING !== "0" &&
          (Boolean(process.env.GROQ_API_KEY) || Boolean(process.env.GEMINI_API_KEY) ||
            (Boolean(process.env.BANGUNWEB_API_KEY) && process.env.BANGUNWEB_API_KEY !== "test-bw-key")));
      if (executionPipe === "PIPE_3_SEARCH_FIRST_GROUNDED" && canRunLiveSearchGrounding) {
        const tSearch0 = performance.now();
        const grounded = await runParallelSearchFirstGrounding(cleanQuestion, {
          isFreshFact: false,
          budgetMs: 850,
          signal,
        });
        if (timingBag) {
          timingBag.stages.searchMs = roundStageMs((timingBag.stages.searchMs || 0) + (performance.now() - tSearch0));
        }
        if (grounded.searchEngineUsed !== "NONE" && grounded.formattedContext) {
          searchEngineUsed = grounded.searchEngineUsed;
          searchLatencyMs = grounded.latencyMs;
          webSearchResults = grounded.results;
          triedWikiInRequest = true;
          retrievedContext = retrievedContext
            ? `${retrievedContext}\n\n${grounded.formattedContext}`
            : grounded.formattedContext;
        }
      }
    }

    // SMART DIFFICULTY ROUTER (DeepSeek-first since 2026-12-15):
    // All external AUTO questions go to DeepSeek V4 Flash first (50/50, 1.91s avg,
    // 940 tok in the 50-question A/B vs v4.1); Groq is fallback on failure/timeout.
    // Simple tier timeout is capped at 4.2s (when Groq fallback is healthy) so DeepSeek finishes cleanly while keeping fast fallback headroom.
    const hasOptionsInQuery = hasOptionsCached;
    const difficulty = classifyQuestionDifficulty(cleanQuestion, selectedMode, hasOptionsInQuery, Boolean(image));

    // Fast Web-Grounded Extraction (~220ms Groq) for unseen tebak-tebakan when web search already found a direct answer or explicit "Jawaban:" clue
    const hasExplicitWebRiddleClue =
      isUnseenRiddleQuery &&
      !hasOptionsInQuery &&
      searchEngineUsed !== "NONE" &&
      Boolean(
        riddleWebDirectFallback ||
          /\b(?:jawaban(?:nya)?|jawab)\s*[:\-]\s*\S+/i.test(retrievedContext)
      );

    if (
      hasExplicitWebRiddleClue &&
      decidedEngine !== "DEEPSEEK" &&
      !simulateGroqError &&
      !simulateApiFailure &&
      isGroqAvailable()
    ) {
      const remainingFastRiddle = MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime);
      if (remainingFastRiddle > 700) {
        try {
          const groqRiddleStart = Date.now();
          const groqRiddleRes = await processGroqQuery({
            question: cleanQuestion,
            mode: "TEBAK-TEBAKAN",
            retrievedContext,
            questionIR: universalIR,
            maxTimeoutMs: Math.min(2200, remainingFastRiddle),
          });
          const candRiddle = (groqRiddleRes.answer || "").trim();
          if (
            candRiddle &&
            !/^tidak\s+pasti/i.test(candRiddle) &&
            (groqRiddleRes.confidence ?? 90) >= 80
          ) {
            const totalLatencyMs = Date.now() - startTime;
            const fastRiddleResult: EngineAnswerResult = {
              answer: sanitizeFinalAnswer(candRiddle) || candRiddle,
              category: "TEBAK-TEBAKAN",
              confidence: Math.max(90, groqRiddleRes.confidence || 92),
              explanation: groqRiddleRes.explanation || "",
              mode: selectedMode,
              detectedType: "TEBAK-TEBAKAN",
              question: cleanQuestion,
              latencyMs: totalLatencyMs,
              providerLatencyMs: Date.now() - groqRiddleStart,
              timestamp: new Date().toISOString(),
              modelUsed: groqRiddleRes.modelUsed,
              providerDisplay: "GROQ",
              engine: "GROQ",
              fallbackUsed: false,
              cached: false,
              knowledgeGapStatus: "NEEDS_AI_FALLBACK",
              gapReason: `Diekstrak kilat dari hasil pencarian web (${searchEngineUsed}).`,
              routingReason: "Ekstraksi kilat web tebak-tebakan via Groq.",
              webSearchResults,
              searchEngineUsed,
              searchLatencyMs: searchLatencyMs > 0 ? searchLatencyMs : undefined,
              verifyEligible: false,
              ...buildReconciledTokenFields({
                promptTokens: groqRiddleRes.promptTokens,
                completionTokens: groqRiddleRes.completionTokens,
                totalTokens: groqRiddleRes.totalTokens,
                modelUsed: groqRiddleRes.modelUsed,
              }),
            };
            console.log(
              `[RIDDLE WEB FAST EXTRACT -> GROQ] Answered (${totalLatencyMs}ms)`
            );
            cacheWithTemporalTtl(cacheKey, fastRiddleResult, cleanQuestion);
            return fastRiddleResult;
          }
        } catch {
          // Fall through seamlessly to DeepSeek below
        }
      }
    }

    // For freshness queries (2025–2026 / live officials / recent events), if NO live web search
    // succeeded (NONE or WIKIPEDIA only) and Gemini Google Search is healthy, skip ungrounded
    // DeepSeek/Groq calls so we don't spend tokens/latency on stale training guesses.
    const preferGeminiGoogleSearchForFreshness =
      !image &&
      !simulateGroqError &&
      !simulateApiFailure &&
      isFreshnessCached &&
      (searchEngineUsed === "NONE" || searchEngineUsed === "WIKIPEDIA") &&
      Boolean(process.env.GEMINI_API_KEY) &&
      isModelHealthy("gemini-google-search");

    // v1.4.43 hedged fallback: hasil Groq mentah bila hedge menang atas DeepSeek lambat.
    let hedgedGroqRaw: Awaited<ReturnType<typeof processGroqQuery>> | null = null;
    let hedgedGroqLatencyMs = 0;
    const externalExpectedTemporal = (() => {
      try { return lookupFactBankAnswerForGate(cleanQuestion, parseQuestionTarget(cleanQuestion)); }
      catch { return null; }
    })();
    const isGroqCooldownFailoverToDeepSeek =
      difficulty.tier !== "SMART_COMPLEX" && areStrongGroqModelsRateLimited();
    if (
      !image &&
      !simulateGroqError &&
      !simulateApiFailure &&
      !preferGeminiGoogleSearchForFreshness &&
      (difficulty.tier === "SMART_COMPLEX" || isGroqCooldownFailoverToDeepSeek || decidedEngine === "DEEPSEEK" || searchEngineUsed === "TAVILY" || isUnseenRiddleQuery) &&
      isBangunWebAvailable() &&
      isProviderHealthy("DEEPSEEK")
    ) {
      const groqReadyFallback = !simulateGroqError && isGroqAvailable() && isProviderHealthy("GROQ");
      // v1.4.45: hedging default mati; sisihkan reserve budget untuk fallback Groq
      // agar bila DeepSeek timeout, Groq tetap punya waktu cukup untuk menjawab.
      const totalRemaining = MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime);
      const groqReserveMs = groqReadyFallback ? 2200 : 0;
      const dsCapMs = groqReadyFallback
        ? Math.max(3500, Math.min(externalDeadlineMs(), totalRemaining - groqReserveMs))
        : externalDeadlineMs();
      const remainingForDeepSeek = Math.min(dsCapMs, totalRemaining);
      if (remainingForDeepSeek > 1200) {
        let dsCallStart = Date.now();
        try {
          dsCallStart = Date.now();
          attemptedLiveProviders.add("DEEPSEEK");
          const hedgeMs = groqReadyFallback && !hasOptionsInQuery ? hedgeDelayMs() : 0;
          const dsCall = (dsSignal: AbortSignal) => queryBangunWebDeepSeek({
            question: cleanQuestion,
            mode: selectedMode,
            retrievedContext: retrievedContext || undefined,
            timeoutMs: remainingForDeepSeek,
            maxRetries: 0,
            maxTokens: computeDeepSeekMaxTokens(cleanQuestion, selectedMode, hasOptionsInQuery, fastAnswerOnly),
            promptVariant: "optimized",
            reasoningEffort: "none",
            signal: signal ? AbortSignal.any([signal, dsSignal]) : dsSignal,
            requestId: queryRequestId,
            precomputed: { universalIR, isChatChallenge: false, isRiddle: isRiddleCached },
            onPartialAnswer: onPartialAnswer
              ? (partial, complete, modelUsed) => {
                  onPartialAnswer({
                    answer: partial,
                    complete,
                    engine: "DEEPSEEK",
                    modelUsed,
                    providerDisplay: "DEEPSEEK V4 FLASH",
                    elapsedMs: Date.now() - startTime,
                  });
                }
              : undefined,
          });
          let dsResult: Awaited<ReturnType<typeof queryBangunWebDeepSeek>>;
          if (hedgeMs > 0 && hedgeMs < remainingForDeepSeek) {
            const hedgeStart = Date.now();
            const race = await raceHedged({
              hedgeAfterMs: hedgeMs,
              primary: (sig) => dsCall(sig),
              hedge: async (sig) => {
                attemptedLiveProviders.add("GROQ");
                return processGroqQuery({
                  question: cleanQuestion,
                  mode: selectedMode,
                  retrievedContext,
                  questionIR: universalIR,
                  maxTimeoutMs: Math.max(700, MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime)),
                  allowWeakFallback: false,
                  signal: sig,
                });
              },
              validate: (v: any) => validateExternalAnswer(cleanQuestion, v?.answer || "", {
                expectedTemporalAnswer: externalExpectedTemporal,
              }),
            });
            if (race.winner === "hedge") {
              hedgedGroqRaw = race.value as Awaited<ReturnType<typeof processGroqQuery>>;
              hedgedGroqLatencyMs = Date.now() - hedgeStart;
              const m = getHedgeMetrics();
              console.log(`[HEDGE] Groq menang atas DeepSeek lambat (${hedgedGroqLatencyMs}ms, hedgeWins=${m.hedgeWins}/${m.races})`);
              throw new Error("HEDGED_GROQ_WON");
            }
            dsResult = race.value as Awaited<ReturnType<typeof queryBangunWebDeepSeek>>;
          } else {
            dsResult = await dsCall(signal as AbortSignal);
          }
          const dsProviderLatencyMs = Date.now() - dsCallStart;

          if (dsResult.success && dsResult.answer && dsResult.answer.trim().length > 0) {
            let finalDsAnswer = dsResult.answer.trim();
            let finalDsConfidence = typeof dsResult.confidence === "number" ? dsResult.confidence : 96;
            let finalDsExplanation = dsResult.explanation ?? "";
            let finalDsModel = dsResult.model;

            const wikiRecovery = await tryWikiUncertaintyRecovery(
              finalDsAnswer,
              finalDsConfidence,
              undefined,
              "DEEPSEEK"
            );
            if (wikiRecovery) {
              finalDsAnswer = wikiRecovery.answer;
              finalDsConfidence = wikiRecovery.confidence;
              if (wikiRecovery.explanation) finalDsExplanation = wikiRecovery.explanation;
              finalDsModel = wikiRecovery.modelUsed;
              if (wikiRecovery.results) {
                searchEngineUsed = wikiRecovery.searchEngineUsed || "WIKIPEDIA";
                searchLatencyMs = wikiRecovery.wikiLatencyMs ?? searchLatencyMs;
                webSearchResults = wikiRecovery.results;
              }
            }

            if (
              (!finalDsAnswer || /^tidak\s+pasti$/i.test(finalDsAnswer.trim())) &&
              riddleWebDirectFallback
            ) {
              finalDsAnswer = hasOptionsInQuery
                ? normalizeMultipleChoiceAnswer(riddleWebDirectFallback, cleanQuestion)
                : riddleWebDirectFallback;
              finalDsConfidence = 90;
            }

            // Deterministic post-verification & canonicalization for DeepSeek outputs (non-riddle / non-specialized)
            let dsFactVerifiedAnswer: string | undefined = undefined;
            if (finalDsAnswer && !isSpecializedAiMode && !isRiddleCached) {
              const dsVerifier = verifyAnswer({
                question: cleanQuestion,
                answer: finalDsAnswer,
                parsedQuestion: parsedQuestion || undefined,
                category: dsResult.category,
              });
              if (dsVerifier.status === "CONFLICT" && dsVerifier.normalizedExpected) {
                console.warn(`[AI ENGINE] DeepSeek answer overridden by deterministic verifier (${dsVerifier.reason})`);
                finalDsAnswer = dsVerifier.normalizedExpected;
              }
              finalDsAnswer = canonicalizeAnswer(finalDsAnswer, cleanQuestion);
              if (!hasOptionsInQuery) {
                const dsVal = validateAndTransformAnswer(cleanQuestion, finalDsAnswer, dsResult.category);
                if (!dsVal.isValid) {
                  console.warn(`[ENTITY GATE] DeepSeek answer rejected (${dsVal.reason}). Escalating...`);
                  throw new Error(`DeepSeek entity-type gate rejected: ${dsVal.reason}`);
                }
                if (dsVal.transformedAnswer) {
                  finalDsAnswer = dsVal.transformedAnswer;
                }
              }
              if (universalIR && finalDsAnswer) {
                const dsContract = verifyAnswerContract(finalDsAnswer, universalIR, finalDsConfidence);
                if (
                  (dsContract.contractStatus === "IMPOSSIBLE_PREMISE" || dsContract.contractStatus === "UNCERTAIN") &&
                  dsContract.enforcedAnswer
                ) {
                  finalDsAnswer = dsContract.enforcedAnswer;
                  finalDsConfidence = dsContract.adjustedConfidence;
                }
              }
              dsFactVerifiedAnswer = finalDsAnswer;
            }

            if (!hasOptionsInQuery) {
              finalDsAnswer = enforceRequestedTargetUnit(finalDsAnswer, cleanQuestion).answer;
            } else if (finalDsAnswer) {
              finalDsAnswer = normalizeMultipleChoiceAnswer(finalDsAnswer, cleanQuestion);
            }

            const dsValidation = validateSmartAnswer({
              question: cleanQuestion,
              answer: finalDsAnswer,
              category: dsResult.category || "FAKTUAL",
              engine: "DEEPSEEK",
              universalIR,
              confidence: finalDsConfidence,
              isSpecializedAiMode,
              isRiddle: !isSpecializedAiMode && isRiddleCached,
            });
            if (dsValidation.shouldEscalate && dsValidation.issues.length > 0) {
              console.warn(`[SMART VALIDATOR] DeepSeek answer failed constraint check (${dsValidation.issues.join("; ")}). Escalating...`);
              throw new Error(`DeepSeek smart validation failed: ${dsValidation.issues[0]}`);
            }
            if (dsValidation.modified && dsValidation.sanitizedAnswer) {
              finalDsAnswer = dsValidation.sanitizedAnswer;
            }

            finalDsAnswer = applyGroundedGuards(cleanQuestion, finalDsAnswer, webSearchResults).answer;
            const dsExternal = hasOptionsInQuery ? { valid: true } : validateExternalAnswer(cleanQuestion, finalDsAnswer, {
              expectedTemporalAnswer: externalExpectedTemporal,
            });
            if (!dsExternal.valid) {
              console.warn(`[EXTERNAL VALIDATOR] DeepSeek answer rejected (${dsExternal.reason}). Escalating...`);
              throw new Error(`DeepSeek external validator rejected: ${dsExternal.reason}`);
            }
            recordProviderOutcome({
              engine: "DEEPSEEK",
              latencyMs: dsProviderLatencyMs,
              success: true,
              isSimulated: simulateGroqError || simulateApiFailure,
            });

            const latencyMs = Date.now() - startTime;
            const isRiddle = !isSpecializedAiMode && isRiddleCached;
            const finalResult: EngineAnswerResult = {
              answer: finalDsAnswer,
              category: isSpecializedAiMode
                ? selectedMode
                : isRiddle
                ? "TEBAK-TEBAKAN"
                : (dsResult.category || "FAKTUAL"),
              confidence: finalDsConfidence,
              explanation: finalDsExplanation,
              mode: selectedMode,
              detectedType: isSpecializedAiMode
                ? selectedMode
                : isRiddle
                ? "TEBAK-TEBAKAN"
                : (dsResult.detectedType || (hasOptionsInQuery ? "PILIHAN GANDA" : "FAKTUAL")),
              question: cleanQuestion,
              latencyMs,
              providerLatencyMs: dsProviderLatencyMs,
              timestamp: new Date().toISOString(),
              modelUsed: finalDsModel,
              providerDisplay: "DEEPSEEK V4 FLASH",
              engine: "DEEPSEEK",
              fallbackUsed: isGroqCooldownFailoverToDeepSeek,
              ...(isGroqCooldownFailoverToDeepSeek ? { fallbackFrom: "GROQ" as EngineType } : {}),
              cached: false,
              knowledgeGapStatus: "NEEDS_AI_FALLBACK",
              gapReason:
                searchEngineUsed === "WIKIPEDIA"
                  ? "Diselesaikan via DeepSeek dengan referensi Wikipedia."
                  : searchEngineUsed === "WEB_SEARCH" || searchEngineUsed === "TAVILY"
                  ? `Diselesaikan via DeepSeek dengan referensi web (${searchEngineUsed}).`
                  : difficulty.reason,
              routingReason: isGroqCooldownFailoverToDeepSeek
                ? "Model utama Groq dalam cooldown 429 — dialihkan langsung ke DeepSeek."
                : difficulty.reason,
              webSearchResults,
              searchEngineUsed,
              searchLatencyMs: searchLatencyMs > 0 ? searchLatencyMs : undefined,
              verifyEligible: isGroqAvailable() && !simulateGroqError && !simulateApiFailure,
              verifyProvider: "GROQ",
              ...(() => {
                const bwAgg = buildReconciledTokenFields();
                return {
                  requestId: bwAgg.requestId,
                  promptTokens: bwAgg.promptTokens ?? dsResult.promptTokens,
                  completionTokens: bwAgg.completionTokens ?? dsResult.completionTokens,
                  ...(bwAgg.reasoningTokens !== undefined ? { reasoningTokens: bwAgg.reasoningTokens } : {}),
                  totalTokens: bwAgg.totalTokens ?? dsResult.totalTokens,
                  ...(bwAgg.billedTokens !== undefined ? { billedTokens: bwAgg.billedTokens } : {}),
                  ...(bwAgg.tokenBreakdown ? { tokenBreakdown: bwAgg.tokenBreakdown } : {}),
                };
              })(),
            };

            const trapCheck = detectTrapQuestion(cleanQuestion);
            if (trapCheck.isTrap) {
              finalResult.isTrapQuestion = true;
              finalResult.trapWarning = `${trapCheck.warningTitle}: ${trapCheck.warningDetail}`;
            }

            if (universalIR?.entities && universalIR.entities.length > 0) {
              updateSessionContext(sessionId, {
                activeEntity: universalIR.entities[0],
                previousAnswer: finalResult.answer,
                previousIR: universalIR,
              });
            }

            internalResultMeta.set(finalResult, {
              question: cleanQuestion,
              universalIR,
              parsedQuestion,
              isRiddle: isRiddleCached,
              smartValidationResult: dsValidation,
              smartValidatedAnswer: finalResult.answer,
              factVerifiedAnswer: dsFactVerifiedAnswer,
              trapChecked: true,
            });
            console.log(`[SMART ROUTER -> DEEPSEEK] Answered (${latencyMs}ms) [${difficulty.reason}]`);
            cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion, hasContextDependency);
            maybeEnqueueFactCandidate({
              question: cleanQuestion,
              answer: finalResult.answer,
              confidence: finalResult.confidence,
              engine: "DEEPSEEK",
              webSearchResults,
              isSimulated: simulateGroqError || simulateApiFailure,
            });
            return finalResult;
          }
          recordProviderOutcome({
            engine: "DEEPSEEK",
            latencyMs: dsProviderLatencyMs,
            success: false,
            errorType: dsResult.httpStatus === 429 ? "RATE_LIMIT" : dsResult.error,
            isSimulated: simulateGroqError || simulateApiFailure,
          });
          recordFallbackReason({ from: "DEEPSEEK", to: "GROQ", reason: classifyFallbackReason(dsResult.error || "empty_response") });
          console.warn(`[SMART ROUTER] DeepSeek returned empty/error (${dsResult.error}). Falling back to GROQ...`);
        } catch (dsErr: any) {
          if (dsErr?.message === "HEDGED_GROQ_WON") {
            // DeepSeek dibatalkan karena hedge menang: bukan kegagalan provider,
            // jangan trip circuit breaker. Lanjut ke jalur Groq di bawah.
          } else {
          recordProviderOutcome({
            engine: "DEEPSEEK",
            latencyMs: Date.now() - dsCallStart,
            success: false,
            errorType: dsErr?.message || "DEEPSEEK_EXCEPTION",
            isSimulated: simulateGroqError || simulateApiFailure,
          });
          recordFallbackReason({ from: "DEEPSEEK", to: "GROQ", reason: classifyFallbackReason(dsErr) });
          console.warn(`[SMART ROUTER] DeepSeek failed (${dsErr?.message}). Falling back to GROQ...`);
          }
        }
      }
    }

    // JALUR 2: GROQ (Ultra-fast ~0.25s path for simple factual trivia or fallback from DeepSeek)
    const canTryGroq =
      !image &&
      !preferGeminiGoogleSearchForFreshness &&
      !attemptedLiveProviders.has("GROQ") &&
      (simulateGroqError || simulateApiFailure || attemptedLiveProviders.size < MAX_LIVE_LLM_PROVIDERS_PER_QUERY) &&
      (decidedEngine === "GROQ" || isGroqAvailable()) &&
      (simulateGroqError || simulateApiFailure || isProviderHealthy("GROQ"));
    if (canTryGroq) {
      const remainingForGroq = MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime);
      if (remainingForGroq <= 300) {
        console.warn(`[AI ENGINE] External budget exhausted (${Date.now() - startTime}ms) before Groq call. Skipping to fallback.`);
      } else {
        let groqCallStart = Date.now();
        try {
          if (simulateGroqError || simulateApiFailure) {
            throw new Error("Simulated GROQ error: RATE_LIMIT / TEMPORARY_ERROR");
          }

          // PARALLEL PRE-FIRE VERIFICATION:
          // Only pre-fire DeepSeek when autoVerify is ON, DeepSeek is healthy, and query is ungrounded FAST_SIMPLE
          const canPreFireVerify =
            Boolean(autoVerify) &&
            isBangunWebAvailable() &&
            isProviderHealthy("DEEPSEEK") &&
            difficulty.tier === "FAST_SIMPLE" &&
            !isMathOrCalculation &&
            !simulateGroqError &&
            !simulateApiFailure &&
            searchEngineUsed === "NONE";
          const preFiredVerifyJobId = canPreFireVerify
            ? startPreFiredVerification(cleanQuestion, selectedMode)
            : undefined;

          const hasStrongExternalAlternative =
            (isBangunWebAvailable() && isProviderHealthy("DEEPSEEK")) ||
            isProviderHealthy("GEMINI");
          groqCallStart = Date.now();
          attemptedLiveProviders.add("GROQ");
          const groqResult = hedgedGroqRaw ?? await processGroqQuery({
            question: cleanQuestion,
            mode: selectedMode,
            retrievedContext,
            questionIR: universalIR,
            maxTimeoutMs: remainingForGroq,
            allowWeakFallback: !hasStrongExternalAlternative,
            signal,
            fastAnswerOnly,
            onPartialAnswer: onPartialAnswer
              ? (partial, complete, modelUsed) => {
                  onPartialAnswer({
                    answer: partial,
                    complete,
                    engine: "GROQ",
                    modelUsed,
                    providerDisplay: "GROQ",
                    elapsedMs: Date.now() - startTime,
                  });
                }
              : undefined,
          });
          const groqProviderLatencyMs = Date.now() - groqCallStart;

        // SEMANTIC VERIFIER & REASONING STAGE FOR GROQ
        if (reasoningAnalysis) {
          const selfCheck = validateCandidateAnswer(groqResult.answer, reasoningAnalysis, cleanQuestion);
          if (selfCheck.hallucinationRisk === "HIGH" || !selfCheck.respectsConstraints || !selfCheck.respectsPremise) {
            console.warn(`[AI ENGINE] Groq answer rejected by candidate reasoning self-check: ${selfCheck.rejectionReason}`);
            throw new Error(`Groq candidate reasoning violation: ${selfCheck.rejectionReason}`);
          }
        }

        const groqVerifier = verifyAnswer({
          question: cleanQuestion,
          answer: groqResult.answer,
          parsedQuestion: parsedQuestion || undefined,
          category: groqResult.category,
        });

        if (groqVerifier.status === "CONFLICT") {
          if (groqVerifier.normalizedExpected) {
            console.warn(`[AI ENGINE] Groq answer overridden by deterministic verifier (${groqVerifier.reason})`);
            groqResult.answer = groqVerifier.normalizedExpected;
          } else {
            console.warn(`[AI ENGINE] Groq answer rejected by semanticVerifier (CONFLICT: ${groqVerifier.reason}). Delegating to Gemini...`);
            throw new Error(`Groq answer semantic CONFLICT: ${groqVerifier.reason}`);
          }
        }

        // ANSWER INTELLIGENCE CONFLICT RESOLVER & CONFIDENCE GATE (Patch #17)
        const groqCandidate: AnswerCandidate = {
          answer: groqResult.answer,
          source: "GROQ",
          confidence: groqResult.confidence,
          reasoning: groqResult.explanation,
        };
        const groqResolved = resolveAnswerConflict(cleanQuestion, [groqCandidate], reasoningAnalysis);
        if (groqResolved.conflict && groqResolved.confidence === "LOW") {
          console.warn(`[AI ENGINE] Groq answer rejected by Answer Intelligence (${groqResolved.conflictType}: ${groqResolved.reason}). Delegating to Gemini...`);
          throw new Error(`Groq answer conflict: ${groqResolved.conflictType}`);
        } else if (groqResolved.selectedAnswer && groqResolved.selectedAnswer !== groqResult.answer) {
          groqResult.answer = groqResolved.selectedAnswer;
        }

        const groqFactVerifiedAnswer = groqResult.answer;

        // Canonical compression (Patch #18)
        if (groqResult.answer) {
          groqResult.answer = canonicalizeAnswer(groqResult.answer, cleanQuestion);
        }

        // Normalize multiple-choice if question has options, otherwise enforce requested target unit
        if (groqResult.answer && hasOptionsCached) {
          groqResult.answer = normalizeMultipleChoiceAnswer(groqResult.answer, cleanQuestion);
        } else if (groqResult.answer) {
          groqResult.answer = enforceRequestedTargetUnit(groqResult.answer, cleanQuestion).answer;
        }

        // Normalize English boolean to Indonesian for Indonesian inquiries
        const upperAns = groqResult.answer.trim().toUpperCase();
        if (upperAns === "NO" || upperAns === "FALSE") {
          groqResult.answer = "TIDAK";
        } else if (upperAns === "YES" || upperAns === "TRUE") {
          groqResult.answer = "YA";
        }

        // Output safety guard: Never emit an empty string
        if (!groqResult.answer || groqResult.answer.trim().length === 0) {
          groqResult.answer = "TIDAK PASTI";
        }

        let groqContractStatus: "VALID" | "TYPE_MISMATCH" | "IMPOSSIBLE_PREMISE" | "UNCERTAIN" | "ACCEPTED" | undefined = undefined;
        if (universalIR && groqResult.answer) {
          const contractCheck = verifyAnswerContract(groqResult.answer, universalIR, groqResult.confidence);
          groqContractStatus = contractCheck.contractStatus;
          if (contractCheck.contractStatus === "IMPOSSIBLE_PREMISE" || contractCheck.contractStatus === "UNCERTAIN") {
            if (contractCheck.enforcedAnswer) {
              groqResult.answer = contractCheck.enforcedAnswer;
              groqResult.confidence = contractCheck.adjustedConfidence;
              groqResult.explanation = contractCheck.reason || groqResult.explanation;
            }
          } else if (!contractCheck.isValid && contractCheck.contractStatus === "TYPE_MISMATCH") {
            console.warn(`[AI ENGINE] Groq answer violates answer contract (${contractCheck.reason}). Delegating to Gemini...`);
            throw new Error(`Groq answer type mismatch: ${contractCheck.reason}`);
          }
        }

        // If Groq returned "TIDAK PASTI" or low confidence (<75), attempt Wikipedia uncertainty recovery
        let groqFinalEngine: EngineType = "GROQ";
        let groqFinalModel = groqResult.modelUsed;
        let groqProviderDisplay: string | undefined = undefined;
        const groqWikiRecovery = await tryWikiUncertaintyRecovery(
          groqResult.answer,
          groqResult.confidence,
          groqContractStatus,
          "GROQ"
        );
        if (groqWikiRecovery) {
          groqResult.answer = groqWikiRecovery.answer;
          groqResult.confidence = groqWikiRecovery.confidence;
          if (groqWikiRecovery.explanation) groqResult.explanation = groqWikiRecovery.explanation;
          groqFinalEngine = groqWikiRecovery.engine;
          groqFinalModel = groqWikiRecovery.modelUsed;
          groqProviderDisplay = groqWikiRecovery.providerDisplay;
          if (groqWikiRecovery.results) {
            searchEngineUsed = groqWikiRecovery.searchEngineUsed || "WIKIPEDIA";
            searchLatencyMs = groqWikiRecovery.wikiLatencyMs ?? searchLatencyMs;
            webSearchResults = groqWikiRecovery.results;
          }
        }

          const groqValidation = validateSmartAnswer({
            question: cleanQuestion,
            answer: groqResult.answer,
            category: groqResult.category,
            engine: groqFinalEngine,
            universalIR,
            confidence: groqResult.confidence,
            isSpecializedAiMode,
            isRiddle: !isSpecializedAiMode && isRiddleCached,
          });
          if (groqValidation.shouldEscalate && groqValidation.issues.length > 0) {
            console.warn(`[SMART VALIDATOR] Groq answer failed constraint check (${groqValidation.issues.join("; ")}). Escalating to Gemini...`);
            throw new Error(`Smart validation failed: ${groqValidation.issues[0]}`);
          }
          if (groqValidation.modified && groqValidation.sanitizedAnswer) {
            groqResult.answer = groqValidation.sanitizedAnswer;
          }

          groqResult.answer = applyGroundedGuards(cleanQuestion, groqResult.answer, webSearchResults).answer;
          const groqExternal = hasOptionsInQuery ? { valid: true } : validateExternalAnswer(cleanQuestion, groqResult.answer, {
            expectedTemporalAnswer: externalExpectedTemporal,
          });
          if (!groqExternal.valid) {
            console.warn(`[EXTERNAL VALIDATOR] Groq answer rejected (${groqExternal.reason}). Escalating...`);
            throw new Error(`Groq external validator rejected: ${groqExternal.reason}`);
          }
          recordProviderOutcome({
            engine: groqFinalEngine,
            latencyMs: groqProviderLatencyMs,
            success: true,
            isSimulated: simulateGroqError || simulateApiFailure,
          });

        const latencyMs = Date.now() - startTime;
        const isRiddle = !isSpecializedAiMode && isRiddleCached;
        const finalResult: EngineAnswerResult = {
          answer: groqResult.answer,
          category: isSpecializedAiMode ? selectedMode : isRiddle ? "TEBAK-TEBAKAN" : groqResult.category,
          confidence: groqResult.confidence,
          explanation: groqResult.explanation,
          mode: selectedMode,
          detectedType: isSpecializedAiMode
            ? selectedMode
            : isRiddle
            ? "TEBAK-TEBAKAN"
            : (groqResult.detectedType || (cleanQuestion.match(/[A-E]\s*[\.\):\-]/i) ? "PILIHAN GANDA" : selectedMode)),
          question: cleanQuestion,
          latencyMs,
          providerLatencyMs: groqProviderLatencyMs,
          timestamp: new Date().toISOString(),
          modelUsed: groqFinalModel,
          ...(groqProviderDisplay ? { providerDisplay: groqProviderDisplay } : {}),
          engine: groqFinalEngine,
          fallbackUsed: groqResult.fallbackUsed || false,
          ...(groqResult.fallbackUsed ? { fallbackFrom: "GROQ" as EngineType } : {}),
          cached: false,
          knowledgeGapStatus: "NEEDS_AI_FALLBACK",
          gapReason:
            searchEngineUsed === "TAVILY"
              ? "Diselesaikan via LLM dengan referensi web Tavily."
              : searchEngineUsed === "WEB_SEARCH"
              ? "Diselesaikan via LLM dengan referensi web live."
              : searchEngineUsed === "WIKIPEDIA"
              ? "Diselesaikan via LLM dengan referensi Wikipedia."
              : "Diselesaikan via Groq LLM.",
          contractStatus: groqContractStatus,
          webSearchResults,
          searchEngineUsed,
          searchLatencyMs: searchLatencyMs > 0 ? searchLatencyMs : undefined,
          ...buildReconciledTokenFields({
            promptTokens: groqResult.promptTokens,
            completionTokens: groqResult.completionTokens,
            totalTokens: groqResult.totalTokens,
            modelUsed: groqResult.modelUsed,
          }),
          verifyEligible:
            groqFinalEngine === "GROQ" &&
            isBangunWebAvailable() &&
            !simulateGroqError &&
            !simulateApiFailure &&
            searchEngineUsed === "NONE",
          verifyProvider: verifyProviderFor(groqFinalEngine) || undefined,
          ...(preFiredVerifyJobId && groqFinalEngine === "GROQ" ? { verifyJobId: preFiredVerifyJobId } : {}),
          routingReason: difficulty.reason,
        };

        if (universalIR?.entities && universalIR.entities.length > 0) {
          updateSessionContext(sessionId, {
            activeEntity: universalIR.entities[0],
            previousAnswer: finalResult.answer,
            previousIR: universalIR,
          });
        }

        console.log(`[ENGINE: GROQ] Answered (${latencyMs}ms) via ${groqResult.modelUsed}`);
        const trapCheck = detectTrapQuestion(cleanQuestion);
        if (trapCheck.isTrap) {
          finalResult.isTrapQuestion = true;
          finalResult.trapWarning = `${trapCheck.warningTitle}: ${trapCheck.warningDetail}`;
        }
        internalResultMeta.set(finalResult, {
          question: cleanQuestion,
          universalIR,
          parsedQuestion,
          isRiddle: isRiddleCached,
          smartValidationResult: groqValidation,
          smartValidatedAnswer: finalResult.answer,
          factVerifiedAnswer: groqFactVerifiedAnswer,
          trapChecked: true,
        });
        cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion, hasContextDependency);
        maybeEnqueueFactCandidate({
          question: cleanQuestion,
          answer: finalResult.answer,
          confidence: finalResult.confidence,
          engine: groqFinalEngine,
          webSearchResults,
          isSimulated: simulateGroqError || simulateApiFailure,
        });
        return finalResult;
      } catch (groqErr: any) {
        recordProviderOutcome({
          engine: "GROQ",
          latencyMs: Date.now() - groqCallStart,
          success: false,
          errorType: groqErr?.message || "GROQ_FAILURE",
          isSimulated: simulateGroqError || simulateApiFailure,
        });
        recordFallbackReason({ from: "GROQ", to: "GEMINI", reason: classifyFallbackReason(groqErr) });
        console.warn(`[AUTO ROUTER] Groq failed (${groqErr?.message}). Falling back to GEMINI for text question...`);
        fallbackUsed = true;
        fallbackFrom = "GROQ";
      }
      }
    }

    // JALUR 3: GEMINI (Multimodal image input OR text fallback from Groq)
    const ai = getGenAI();

    // Model sequence: PRIMARY followed by FALLBACKS
    const modelSequence = [PRIMARY_MODEL, ...FALLBACK_MODELS];
    let attemptsCount = 0;
    let lastError: ClassifiedError | null = null;
    let successfulModel = PRIMARY_MODEL;
    let geminiProviderLatencyMs: number | undefined = undefined;

    const specializedModeInstruction =
      selectedMode === "TEBAK LOGO"
        ? `\nMODE KHUSUS AKTIF: TEBAK LOGO & BRAND\n- Fokus utama: identifikasi logo, simbol, emblem, ikon aplikasi, merek dagang, klub olahraga, atau instansi pada gambar/petunjuk.\n- Amati bentuk, warna, tipografi, dan siluet logo meski tanpa teks atau terpotong.\n- Field 'answer' WAJIB berisi HANYA nama resmi brand/organisasi/klub paling singkat dan tepat.\n- Set 'detected_type': "LOGO" dan 'category': "TEBAK LOGO".\n`
        : selectedMode === "TEBAK LIRIK"
        ? `\nMODE KHUSUS AKTIF: TEBAK LIRIK LAGU\n- Fokus utama: mengenali lagu asli (Indonesia, Inggris, K-Pop, J-Pop, maupun global) secara akurat dari potongan lirik teks atau tangkapan layar lirik.\n- Jika input berisi potongan lirik untuk ditebak lagunya: isi 'answer' dengan format singkat "<Judul Lagu> - <Penyanyi>" sesuai lirik pada input.\n- Jika input secara eksplisit meminta melanjutkan atau melengkapi bagian lirik yang rumpang ("lanjutkan lirik...", "..."), isi 'answer' TEPAT kata/baris lanjutan liriknya.\n- Set 'detected_type': "LIRIK" dan 'category': "TEBAK LIRIK".\n`
        : selectedMode === "SOAL GAMBAR"
        ? `\nMODE KHUSUS AKTIF: SOAL GAMBAR / VISUAL QUIZ\n- Fokus utama: analisis visual menyeluruh terhadap foto, screenshot soal kuis, pilihan ganda bergambar, hewan, karakter fiksi/anime, bendera, landmark, atau soal matematika bergambar.\n- Jawab langsung dengan entitas/nilai/opsi terpendek yang paling tepat.\n- Set 'category': "SOAL GAMBAR".\n`
        : "";

    const systemInstruction = `Kamu adalah MESIN JAWAB CERDAS CERMAT & IMAGE INTELLIGENCE yang CEPAT, AKURAT, dan RINGKAS.
${specializedModeInstruction}
ATURAN UTAMA:
1. 'answer' HANYA berisi jawaban inti paling singkat dan pasti tanpa basa-basi (misal: "200", "Tokyo", "B. Paus", "Naruto Uzumaki", "Nike", "Hati-Hati di Jalan — Tulus").
2. FOKUS PADA KELAS TARGET & SATUANNYA: Cermati klausa pertanyaan terakhir sebelum menjawab. Jika ditanya provinsi -> jawab nama provinsi, BUKAN ibu kotanya. Jika ditanya bahasa resmi -> jawab "Bahasa <Nama>", BUKAN nama negaranya. Jika ditanya mata uang/benua/kota/tokoh -> jawab kelas target persis, JANGAN menjawab entitas perantara dari soal. Jika ditanya "berapa hari" -> wajib jawab dalam "hari", JANGAN ubah ke "jam". Jika ditanya "berapa meter" -> jawab dalam "m", JANGAN ubah ke "km"/"cm". Jika soal menanyakan selisih/sisa/persentase tertentu, jawab tepat yang ditanyakan.
3. Jangan halusinasi/mengarang: jika gambar buram/tidak terbaca, jawab "IMAGE TIDAK JELAS" atau "TIDAK PASTI".
4. Jika ada gambar + teks: gabungkan keduanya. Jika hanya gambar: baca seluruh area gambar (soal/pilihan ganda/matematika/hewan/karakter/logo/lirik) dan jawab langsung.
5. PILIHAN GANDA: Bandingkan SEMUA opsi (A/B/C/D/E). Format wajib "HURUF. ISI JAWABAN" (atau dipisah koma jika diminta "TEPAT DUA/TIGA"). Perhatikan kata negasi (BUKAN, KECUALI, TIDAK BENAR, TIDAK TERMASUK).
6. MATEMATIKA: Hitung cermat dari teks/gambar, output 'answer' hanya hasil akhir beserta satuan yang diminta.
7. SOAL JEBAKAN, PREMIS KELIRU & FAKTA: Waspadai jebakan (Musa bukan pembawa bahtera -> Nuh; semua 12 bulan punya 28 hari; menyalip posisi 2 -> posisi 2; ibu kota Australia -> Canberra, Brazil -> Brasilia, Turki -> Ankara; 1 gross = 144, 1 kodi = 20, 1 rim = 500). VERIFIKASI hubungan subjek-tindakan-objek-tahun/lokasi: JANGAN langsung mengambil angka/tahun dari soal ("Pada tahun berapa Edison menemukan telepon tahun 1876?") bila premis salah. Jika miskonsepsi/premis keliru punya koreksi faktual pasti, koreksi singkat & akurat ("Bukan Edison — telepon oleh Alexander Graham Bell (1876)"); jika dasar tidak cukup atau premis tidak berdasar, wajib jawab "TIDAK PASTI".
8. TEMPORAL (tanggal acuan ${getReferenceDate().toISOString().slice(0, 10)}): Untuk jabatan aktif, jumlah wilayah terbaru, atau fakta yang bisa berubah, utamakan konteks retrieval/search terbaru yang disediakan — jangan menebak dari data lama. Event masa depan yang belum terjadi setelah ${getReferenceDate().toISOString().slice(0, 10)} -> "TIDAK PASTI (Peristiwa masa depan belum ditentukan)". Jika soal menanyakan "siapa pertama/pernah" untuk hal yang terverifikasi secara faktual BELUM terjadi atau belum ada keputusan resminya hingga tanggal acuan, jawab singkat "Belum ada".`;

    const baseGenerateConfig = {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: {
            type: Type.STRING,
            description: "Jawaban singkat dan paling akurat sesuai aturan cerdas cermat.",
          },
          category: {
            type: Type.STRING,
            description: "Kategori topik pertanyaan.",
          },
          confidence: {
            type: Type.INTEGER,
            description: "Tingkat keyakinan jawaban (0 - 100)",
          },
          detected_type: {
            type: Type.STRING,
            description: "Tipe soal/gambar: PILIHAN GANDA, MATEMATIKA, TEBAK-TEBAKAN, HEWAN, KARAKTER, LOGO, LIRIK, atau NORMAL",
          },
          explanation: {
            type: Type.STRING,
            description: "Penjelasan sangat singkat (maks 1 kalimat pendek).",
          },
        },
        required: [
          "answer",
          "category",
          "confidence",
          "detected_type",
          "explanation",
        ],
      },
    };

    // Construct contents
    const contents: any[] = [];
    if (image) {
      contents.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.data,
        },
      });
    }

    if (cleanQuestion) {
      let promptText = cleanQuestion;
      if (universalIR) {
        promptText = buildStructuredFallbackContext(cleanQuestion, universalIR, retrievedContext);
      } else if (retrievedContext) {
        promptText += `\n\nREFERENSI FAKTA RESMI TEPERCAYA (Gunakan data ini jika relevan):\n${retrievedContext}`;
      }
      contents.push(promptText);
    } else {
      const defaultVisualPrompt =
        selectedMode === "TEBAK LOGO"
          ? "Identifikasi logo pada gambar ini. Sebutkan HANYA nama resmi brand, merek, perusahaan, aplikasi, organisasi, atau klub olahraga tersebut secara singkat."
          : selectedMode === "TEBAK LIRIK"
          ? "Baca potongan lirik atau petunjuk lagu pada gambar ini, lalu identifikasi lagu dan penyanyinya dalam format singkat 'Judul Lagu - Penyanyi' (atau lanjutkan lirik jika diminta melengkapi)."
          : selectedMode === "SOAL GAMBAR"
          ? "Analisis gambar soal ini secara menyeluruh (objek, hewan, karakter, bendera, angka matematika, atau screenshot pilihan ganda) dan berikan jawaban singkat yang paling tepat sesuai aturan sistem."
          : "Analisis gambar ini secara seksama. Deteksi apakah ini soal kuis, pilihan ganda, matematika, hewan, karakter fiksi, logo merek, lirik lagu, atau objek lainnya, lalu berikan jawaban yang paling tepat, singkat, dan sesuai aturan sistem.";
      contents.push(defaultVisualPrompt);
    }

    let rawResponseText: string | null = null;
    let triedGeminiGoogleSearch = false;
    const GEMINI_TOTAL_BUDGET_MS = image ? 13000 : 11500;
    const GOOGLE_SEARCH_COOLDOWN_KEY = "gemini-google-search";
    const textPromptForSearch = contents.find((c) => typeof c === "string") || cleanQuestion;

    interface GroundedSearchResult {
      text: string;
      citations: TavilySearchResultItem[];
      model: string;
      elapsed: number;
    }

    const tryGeminiGoogleSearch = async (
      promptInput: string,
      timeoutMs: number,
      preferredModel: string
    ): Promise<GroundedSearchResult | null> => {
      if (
        image ||
        simulateApiFailure ||
        !promptInput ||
        timeoutMs < 2000 ||
        signal?.aborted ||
        !isModelHealthy(GOOGLE_SEARCH_COOLDOWN_KEY) ||
        typeof (ai as any)?.interactions?.create !== "function"
      ) {
        return null;
      }
      triedGeminiGoogleSearch = true;
      const attemptStart = Date.now();
      const attemptController = new AbortController();
      const onClientAbort = () => attemptController.abort();
      signal?.addEventListener("abort", onClientAbort, { once: true });
      let timeoutTimer: ReturnType<typeof setTimeout> | null = null;
      try {
        console.log(`[AI ENGINE] Google Search Grounding via '${preferredModel}' (timeout ${timeoutMs}ms)...`);
        const isGemini4 = preferredModel.startsWith("gemini-4-");
        const refDateStr = getReferenceDate().toISOString().slice(0, 10);
        const groundedModeNote =
          selectedMode === "TEBAK LIRIK"
            ? " Mode TEBAK LIRIK: jawab '<Judul Lagu> - <Penyanyi>' atau baris lanjutan lirik."
            : selectedMode === "TEBAK-TEBAKAN"
            ? " Mode TEBAK-TEBAKAN: jawab punchline singkat, jangan kaku."
            : "";
        const groundedSystemInstruction = `Mesin jawab cerdas cermat cepat & akurat (acuan: ${refDateStr}). Gunakan Google Search bila perlu verifikasi fakta terbaru.${groundedModeNote}
Aturan:
- "answer": inti jawaban paling singkat & tepat (entitas/angka+satuan). Fokus target terakhir (provinsi bukan ibu kota; bahasa = "Bahasa X").
- Pilihan ganda: cek semua opsi A–H, perhatikan negasi BUKAN/KECUALI, format "HURUF. ISI".
- Jika soal menanyakan "pertama/pernah" untuk hal yang terverifikasi BELUM terjadi/resmi hingga ${refDateStr} (mis. belum ada Keppres/penetapan), jawab "Belum ada". Jika event masa depan/tak terverifikasi, jawab "TIDAK PASTI".
- "explanation": maks 10 kata sangat singkat.
Kembalikan HANYA 1 JSON valid tanpa markdown fence:
{"answer":"...","category":"FAKTUAL","confidence":95,"detected_type":"NORMAL","explanation":"..."}`;
        const interactionPromise = ai.interactions.create(
          {
            model: preferredModel,
            input: promptInput,
            system_instruction: groundedSystemInstruction,
            tools: [{ type: "google_search" }],
            generation_config: {
              max_output_tokens: hasOptionsInQuery ? 260 : 200,
              ...(isGemini4 ? { thinking_level: "low" as const } : {}),
            },
            store: false,
          },
          { signal: attemptController.signal, maxRetries: 0 }
        );
        void interactionPromise.catch(() => {});
        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutTimer = setTimeout(() => {
            attemptController.abort();
            reject(new Error(`Google Search grounding timeout (${timeoutMs}ms)`));
          }, timeoutMs);
        });
        const interaction: any = await Promise.race([interactionPromise, timeoutPromise]);
        const outputText = typeof interaction?.output_text === "string" ? interaction.output_text.trim() : "";
        if (!outputText) return null;

        const citations: TavilySearchResultItem[] = [];
        const seenUrls = new Set<string>();
        for (const step of interaction?.steps ?? []) {
          if (step?.type === "model_output") {
            for (const block of step.content ?? []) {
              if (block?.type === "text") {
                for (const ann of block.annotations ?? []) {
                  if (
                    ann?.type === "url_citation" &&
                    typeof ann.url === "string" &&
                    ann.url &&
                    !seenUrls.has(ann.url)
                  ) {
                    seenUrls.add(ann.url);
                    const cleanTitle =
                      typeof ann.title === "string" && ann.title.trim()
                        ? ann.title.trim()
                        : "Google Search";
                    citations.push({
                      title: cleanTitle,
                      url: ann.url,
                      content:
                        typeof ann.cited_text === "string" && ann.cited_text.trim()
                          ? ann.cited_text.trim()
                          : cleanTitle,
                      score: 1,
                    });
                  }
                }
              }
            }
          }
        }

        const elapsed = Date.now() - attemptStart;
        console.log(
          `[AI ENGINE] Google Search Grounding SUCCESS | Model: ${preferredModel} | Citations: ${citations.length} | Latency: ${elapsed}ms`
        );
        return { text: outputText, citations, model: preferredModel, elapsed };
      } catch (err: any) {
        if (signal?.aborted) throw err;
        const status = err?.status ?? err?.statusCode;
        const msg = String(err?.message || err || "");
        if (
          status === 429 ||
          status === 403 ||
          status === 400 ||
          /\b(429|403|400)\b|RESOURCE_EXHAUSTED|quota|PERMISSION_DENIED|INVALID_ARGUMENT/i.test(msg)
        ) {
          setModelCooldown(GOOGLE_SEARCH_COOLDOWN_KEY, 60_000);
        }
        console.warn(
          `[AI ENGINE] Google Search Grounding skipped/failed (${Date.now() - attemptStart}ms): ${msg.slice(0, 140)}`
        );
        return null;
      } finally {
        if (timeoutTimer) clearTimeout(timeoutTimer);
        signal?.removeEventListener("abort", onClientAbort);
      }
    };

    let geminiAttempted = false;
    const remainingBeforeGemini = MAX_TOTAL_EXTERNAL_BUDGET_MS - (Date.now() - startTime);
    const allowEmergencyGeminiRescue =
      remainingBeforeGemini >= 1500 &&
      (lastError?.type === GeminiErrorType.TEMPORARY ||
        lastError?.type === GeminiErrorType.UNKNOWN ||
        !lastError ||
        /timeout|abort|network|external_validator_reject|empty_answer/i.test(String(lastError?.message || "")));
    const providerCapReached =
      !image &&
      !simulateApiFailure &&
      !simulateGroqError &&
      !preferGeminiGoogleSearchForFreshness &&
      attemptedLiveProviders.size >= MAX_LIVE_LLM_PROVIDERS_PER_QUERY &&
      !allowEmergencyGeminiRescue;

    if (providerCapReached) {
      console.warn(
        `[AI ENGINE] Provider cap (${MAX_LIVE_LLM_PROVIDERS_PER_QUERY}) reached after [${[...attemptedLiveProviders].join(", ")}]. Skipping Gemini to avoid chained timeout/token drain.`
      );
      lastError = {
        type: GeminiErrorType.RATE_LIMIT,
        message: `Batas maksimal ${MAX_LIVE_LLM_PROVIDERS_PER_QUERY} provider LLM per soal tercapai (${[...attemptedLiveProviders].join(" + ")} sudah dicoba).`,
        statusCode: 503,
        isFallbackEligible: false,
      };
    } else if (!simulateApiFailure) {
      geminiAttempted = true;
      attemptedLiveProviders.add("GEMINI");
      const baseSequence = [PRIMARY_MODEL, ...FALLBACK_MODELS];
      const healthyGeminiModels = baseSequence.filter((m) => isModelHealthy(m));
      const unhealthyGeminiModels = baseSequence.filter((m) => !isModelHealthy(m));
      const activeGeminiSequence = [...healthyGeminiModels, ...unhealthyGeminiModels];

      const wantsProactiveGoogleSearch =
        !image &&
        Boolean(cleanQuestion) &&
        (isFreshnessCached ||
          isUnseenRiddleQuery ||
          isLyricsLookupQuery ||
          selectedMode === "TEBAK LIRIK" ||
          selectedMode === "TEBAK-TEBAKAN") &&
        (searchEngineUsed === "NONE" || searchEngineUsed === "WIKIPEDIA");

      if (wantsProactiveGoogleSearch) {
        const remainingForSearch = GEMINI_TOTAL_BUDGET_MS - (Date.now() - startTime);
        const compactSearchInput =
          searchEngineUsed !== "NONE" && retrievedContext && retrievedContext.trim().length > 0
            ? `${cleanQuestion}\n[Fakta: ${retrievedContext.trim().slice(0, 1200)}]`
            : cleanQuestion || textPromptForSearch;
        const grounded = await tryGeminiGoogleSearch(
          compactSearchInput,
          Math.min(4200, remainingForSearch),
          activeGeminiSequence[0] || PRIMARY_MODEL
        );
        if (grounded) {
          rawResponseText = grounded.text;
          successfulModel = grounded.model;
          geminiProviderLatencyMs = grounded.elapsed;
          searchEngineUsed = "GOOGLE_SEARCH";
          searchLatencyMs = grounded.elapsed;
          if (grounded.citations.length > 0) {
            webSearchResults = grounded.citations;
          }
        }
      }

      // Fallback loop over candidate models
      for (let i = 0; i < activeGeminiSequence.length && !rawResponseText; i++) {
        const elapsedSoFar = Date.now() - startTime;
        if (elapsedSoFar >= GEMINI_TOTAL_BUDGET_MS) {
          console.warn(`[AI ENGINE] Total time elapsed (${elapsedSoFar}ms) reached GEMINI_TOTAL_BUDGET_MS (${GEMINI_TOTAL_BUDGET_MS}ms). Breaking immediately to fast fallback.`);
          break;
        }

        if (attemptsCount >= MAX_TOTAL_MODEL_ATTEMPTS) {
          console.warn(`[AI ENGINE] Reached MAX_TOTAL_MODEL_ATTEMPTS (${MAX_TOTAL_MODEL_ATTEMPTS}). Stopping fallback.`);
          break;
        }

        const model = activeGeminiSequence[i];
        attemptsCount++;
        if (i > 0 || model !== PRIMARY_MODEL) fallbackUsed = true;

        // Retries within the same model
        let modelRetries = 0;
        let modelSuccess = false;

        while (modelRetries <= MAX_RETRIES_PER_MODEL) {
          const attemptStart = Date.now();
          const remainingBudget = Math.max(1000, GEMINI_TOTAL_BUDGET_MS - (Date.now() - startTime));
          const perModelCap = model === PRIMARY_MODEL ? (image ? 6500 : 6000) : 5500;
          const attemptTimeoutMs = Math.min(perModelCap, remainingBudget);

          if (Date.now() - startTime >= GEMINI_TOTAL_BUDGET_MS) {
            break;
          }

          try {
            console.log(`[AI ENGINE] Attempt ${attemptsCount} using model '${model}' (retry ${modelRetries}, timeout ${attemptTimeoutMs}ms)...`);
            if (signal?.aborted) throw new Error("Client disconnected");
            const attemptController = new AbortController();
            const onClientAbort = () => attemptController.abort();
            signal?.addEventListener("abort", onClientAbort, { once: true });
            const timeoutTimer = setTimeout(() => attemptController.abort(), attemptTimeoutMs);
            const isGemini4 = model.startsWith("gemini-4-");
            const modelConfig = isGemini4
              ? {
                  ...baseGenerateConfig,
                  maxOutputTokens: 450,
                  thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                  abortSignal: attemptController.signal,
                }
              : {
                  ...baseGenerateConfig,
                  temperature: 0.1,
                  maxOutputTokens: 220,
                  abortSignal: attemptController.signal,
                };
            let res;
            try {
              res = await ai.models.generateContent({
                model,
                contents,
                config: modelConfig,
              });
            } catch (err: any) {
              if (attemptController.signal.aborted && !signal?.aborted) {
                throw new Error(`AI model generateContent timeout (${attemptTimeoutMs}ms)`);
              }
              throw err;
            } finally {
              clearTimeout(timeoutTimer);
              signal?.removeEventListener("abort", onClientAbort);
            }

            if (res && res.text) {
              rawResponseText = res.text;
              successfulModel = model;
              geminiProviderLatencyMs = Date.now() - attemptStart;
              modelSuccess = true;
              console.log(`[AI ENGINE] Status: SUCCESS | Model: ${model} | Latency: ${geminiProviderLatencyMs}ms`);
              break;
            } else {
              throw new Error("Empty response from AI model.");
            }
          } catch (err: any) {
            if (signal?.aborted) throw err; // client gone: stop all upstream work
            const classified = classifyGeminiError(err);
            lastError = classified;

            console.warn(
              `[AI ENGINE] Status: FAILED | Model: ${model} | ErrorType: ${classified.type} | Msg: ${classified.message} | Latency: ${Date.now() - attemptStart}ms`
            );

            // If auth or invalid request, do NOT fallback
            if (!classified.isFallbackEligible) {
              throw classified;
            }

            // If rate limited, quota exceeded, or non-timeout 503 unavailable, cool down this model and fast failover.
            // A single client-side timeout spike should fail over for this request without banishing the primary model.
            const isClientTimeout = /generateContent timeout/i.test(String(err?.message || ""));
            if (
              classified.type === GeminiErrorType.RATE_LIMIT ||
              classified.type === GeminiErrorType.QUOTA_EXCEEDED ||
              classified.statusCode === 503
            ) {
              if (!isClientTimeout) {
                const cooldownMs =
                  classified.statusCode === 503
                    ? 10_000
                    : Math.min(30_000, Math.max(12_000, classified.retryAfterMs ?? 15_000));
                setModelCooldown(model, cooldownMs);
              }
              console.log(
                `[AI ENGINE] Model '${model}' ${isClientTimeout ? "timed out" : "rate-limited/unavailable"}. Fast failover to next model in sequence.`
              );
              break;
            }

            // For temporary transient network hiccups, allow single fast retry with exponential backoff & jitter
            if (
              classified.type === GeminiErrorType.TEMPORARY &&
              modelRetries < MAX_RETRIES_PER_MODEL &&
              (Date.now() - startTime) < 5500
            ) {
              modelRetries++;
              const jitter = Math.floor(Math.random() * 50);
              const backoffMs = Math.min(300, 100 * Math.pow(1.5, modelRetries) + jitter);
              await new Promise((r) => setTimeout(r, backoffMs));
              continue;
            }

            break;
          }
        }

        if (modelSuccess && rawResponseText) {
          break;
        }
      }
    } else {
      lastError = {
        type: GeminiErrorType.RATE_LIMIT,
        message: "Simulated complete API failure (HTTP 429/503/Timeout)",
        statusCode: 429,
        isFallbackEligible: false,
      };
    }

    // If no model succeeded or API failure simulated
    if (!rawResponseText || simulateApiFailure) {
      if (geminiAttempted || simulateApiFailure) {
        recordProviderOutcome({
          engine: "GEMINI",
          latencyMs: Date.now() - startTime,
          success: false,
          errorType: lastError?.type || "EXTERNAL_FAILURE",
          isSimulated: simulateApiFailure || simulateGroqError,
        });
      }
      console.warn(
        `[AI ENGINE: KNOWLEDGE GAP RECOVERY] External AI failure handled gracefully (${lastError?.message || "All models failed"}). Returning failure-safe recovery.`
      );
      const latencyMs = Date.now() - startTime;
      const failResult: EngineAnswerResult = {
        answer: "Layanan AI sedang mengalami kendala sementara (HTTP 429/503 atau Timeout). Silakan coba lagi.",
        category: "SISTEM",
        confidence: 0,
        explanation: lastError?.message || "Semua model AI eksternal gagal merespons.",
        mode: selectedMode,
        detectedType: "EXTERNAL_FAILURE",
        question: cleanQuestion,
        latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: "external-failure-recovery-guard",
        engine: "LOCAL",
        fallbackUsed: true,
        ...(fallbackFrom ? { fallbackFrom } : {}),
        cached: false,
        knowledgeGapStatus: "EXTERNAL_FAILURE",
        gapReason: lastError?.message || (simulateApiFailure ? "Simulasi kegagalan API eksternal." : "Semua model AI eksternal gagal merespons."),
      };
      return failResult;
    }

    // Local JSON Recovery: parse structured response without secondary request
    let parsedData: {
      _internal_reasoning?: string;
      detected_type?: string;
      answer?: string;
      category?: string;
      confidence?: number;
      explanation?: string;
    } = {};

    const parseGeminiJsonResponse = (raw: string) => {
      const cleaned = raw
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      const tryParse = (candidate: string) => {
        const parsed = JSON.parse(candidate);
        return parsed && typeof parsed === "object" ? parsed : null;
      };
      try {
        const direct = tryParse(cleaned);
        if (direct) return direct;
      } catch {
        // Try extracting the first JSON object embedded in prose
        const objMatch = cleaned.match(/\{[\s\S]*\}/);
        if (objMatch) {
          try {
            const embedded = tryParse(objMatch[0]);
            if (embedded) return embedded;
          } catch {
            // Fall through to regex extraction
          }
        }
      }
      const answerMatch = cleaned.match(/"answer"\s*:\s*"([^"]+)"/i);
      const catMatch = cleaned.match(/"category"\s*:\s*"([^"]+)"/i);
      const expMatch = cleaned.match(/"explanation"\s*:\s*"([^"]+)"/i);
      const typeMatch = cleaned.match(/"detected_type"\s*:\s*"([^"]+)"/i);
      const confMatch = cleaned.match(/"confidence"\s*:\s*([0-9]+)/i);
      return {
        answer: answerMatch ? answerMatch[1] : cleaned.replace(/[\{\}"]/g, "").trim(),
        category: catMatch ? catMatch[1] : "Umum",
        detected_type: typeMatch ? typeMatch[1] : selectedMode,
        confidence: confMatch ? parseInt(confMatch[1], 10) : 90,
        explanation: expMatch ? expMatch[1] : "Jawaban kilat terverifikasi.",
      };
    };

    parsedData = parseGeminiJsonResponse(rawResponseText);

    // Reactive 1-shot Google Search recovery when ungrounded Gemini answers TIDAK PASTI
    const initialRawAnswer = (parsedData.answer || "").trim();
    const isInitialUncertain =
      /^(?:tidak\s+pasti|tidak\s+dapat\s+dipastikan|belum\s+dapat\s+dipastikan|kurang\s+informasi)\b/i.test(
        initialRawAnswer
      ) && !/peristiwa\s+masa\s+depan|belum\s+ditentukan|belum\s+terjadi/i.test(initialRawAnswer);

    if (
      isInitialUncertain &&
      !image &&
      !simulateApiFailure &&
      !triedGeminiGoogleSearch &&
      searchEngineUsed !== "GOOGLE_SEARCH" &&
      cleanQuestion.length >= 4
    ) {
      const remainingForRecovery = GEMINI_TOTAL_BUDGET_MS - (Date.now() - startTime);
      if (remainingForRecovery >= 3000) {
        const recovered = await tryGeminiGoogleSearch(
          textPromptForSearch,
          Math.min(5500, remainingForRecovery),
          FALLBACK_MODELS[0] || PRIMARY_MODEL
        );
        if (recovered) {
          const recoveredParsed = parseGeminiJsonResponse(recovered.text);
          const recoveredAns = (recoveredParsed.answer || "").trim();
          if (
            recoveredAns &&
            !/^(?:tidak\s+pasti|tidak\s+dapat\s+dipastikan)\b/i.test(recoveredAns)
          ) {
            parsedData = recoveredParsed;
            successfulModel = recovered.model;
            geminiProviderLatencyMs = recovered.elapsed;
            searchEngineUsed = "GOOGLE_SEARCH";
            searchLatencyMs = recovered.elapsed;
            if (recovered.citations.length > 0) {
              webSearchResults = recovered.citations;
            }
          }
        }
      }
    }

    let finalAnswer = (parsedData.answer || "").trim();
    if (searchEngineUsed === "GOOGLE_SEARCH") {
      finalAnswer = finalAnswer.replace(/\s*\[\d+(?:\s*,\s*\d+)*\]/g, "").trim();
    }
    const isRiddle = !isSpecializedAiMode && isRiddleCached;
    const detectedType = isSpecializedAiMode
      ? selectedMode
      : isRiddle
      ? "TEBAK-TEBAKAN"
      : (parsedData.detected_type || selectedMode);
    const finalCategory = isSpecializedAiMode
      ? selectedMode
      : isRiddle
      ? "TEBAK-TEBAKAN"
      : (parsedData.category || "Umum");

    // Normalize multiple choice, multiple answers, and cardinality
    finalAnswer = normalizeMultipleChoiceAnswer(finalAnswer, cleanQuestion);

    // ANTI-PARTIAL GUARANTEE FOR GEMINI:
    // If local option detector determined MULTIPLE_CHOICE and options >= 2:
    // Response MUST NOT be downgraded to a single option.
    const parsedGeminiOpts = parseOptionsFromQuestion(cleanQuestion);
    const isGeminiMultiple = deteksi_multiple_question(cleanQuestion, parsedGeminiOpts);
    if (parsedGeminiOpts.size >= 2 && isGeminiMultiple) {
      const letters = ekstrak_huruf_multiple(finalAnswer, parsedGeminiOpts);
      const minExpected = extractRequestedCardinality(cleanQuestion) || 2;
      if (letters.length < Math.min(minExpected, 2)) {
        console.warn(`[GEMINI ENGINE] Anti-partial guarantee triggered: expected multiple options but got single option (count=${letters.length}). Returning NO ANSWER.`);
        finalAnswer = ""; // genuine uncertainty / unresolved
      }
    }

    // Sanitize final answer (ensures genuine uncertainty returns empty string internally)
    finalAnswer = sanitizeFinalAnswer(finalAnswer);

    let geminiContractStatus: "VALID" | "TYPE_MISMATCH" | "IMPOSSIBLE_PREMISE" | "UNCERTAIN" | "ACCEPTED" | undefined = undefined;
    let geminiFactVerifiedAnswer: string | undefined = undefined;

    // SEMANTIC VERIFIER REASONING STAGE FOR GEMINI
    if (finalAnswer && cleanQuestion) {
      if (reasoningAnalysis) {
        const check = validateCandidateAnswer(finalAnswer, reasoningAnalysis, cleanQuestion);
        if (check.hallucinationRisk === "HIGH" || !check.respectsConstraints || !check.respectsPremise) {
          console.warn(`[AI ENGINE] Gemini answer rejected by candidate reasoning self-check: ${check.rejectionReason}`);
          if (check.rejectionReason?.includes("future") || check.rejectionReason?.includes("unresolved")) {
            finalAnswer = "TIDAK PASTI (Peristiwa masa depan belum ditentukan)";
          } else if (check.rejectionReason?.includes("premise") || check.rejectionReason?.includes("konflik")) {
            finalAnswer = "TIDAK PASTI (Premis tidak valid atau bertentangan)";
          } else if (check.rejectionReason?.includes("ambiguous") || check.rejectionReason?.includes("ambigu")) {
            finalAnswer = "Ambigu: Pertanyaan memerlukan konteks tambahan";
          } else {
            finalAnswer = "TIDAK PASTI";
          }
        }
      }

      const geminiVerifier = verifyAnswer({
        question: cleanQuestion,
        answer: finalAnswer,
        parsedQuestion: parsedQuestion || undefined,
        category: finalCategory,
      });

      if (geminiVerifier.status === "CONFLICT") {
        console.warn(`[AI ENGINE] Gemini answer rejected by semanticVerifier (CONFLICT: ${geminiVerifier.reason}).`);
        if (geminiVerifier.normalizedExpected) {
          finalAnswer = geminiVerifier.normalizedExpected;
        } else {
          finalAnswer = ""; // Safe suppression
        }
      } else if (geminiVerifier.equivalent) {
        console.log(`[AI ENGINE] Gemini answer verified: ${geminiVerifier.status} (${geminiVerifier.reason})`);
      }

      // ANSWER INTELLIGENCE CONFLICT RESOLVER & CONFIDENCE GATE (Patch #17)
      if (finalAnswer) {
        const geminiCandidate: AnswerCandidate = {
          answer: finalAnswer,
          source: "GEMINI",
          confidence: parsedData.confidence || 90,
          reasoning: parsedData.explanation,
          groundedBySearch: searchEngineUsed === "GOOGLE_SEARCH",
          citationCount: webSearchResults?.length || 0,
        };
        const geminiResolved = resolveAnswerConflict(cleanQuestion, [geminiCandidate], reasoningAnalysis);
        if (geminiResolved.conflict) {
          if (geminiResolved.confidence === "LOW") {
            console.warn(`[AI ENGINE] Gemini answer rejected by Answer Intelligence (${geminiResolved.conflictType}: ${geminiResolved.reason}).`);
            finalAnswer = ""; // Safe suppression
          } else if (geminiResolved.selectedAnswer !== finalAnswer) {
            finalAnswer = geminiResolved.selectedAnswer;
          }
        }
      }

      if (finalAnswer) {
        geminiFactVerifiedAnswer = finalAnswer;
      }

      // Canonical compression (Patch #18)
      if (finalAnswer) {
        finalAnswer = canonicalizeAnswer(finalAnswer, cleanQuestion);
      }

      // Normalize multiple-choice if question has options, otherwise enforce requested target unit
      if (finalAnswer && hasOptionsCached) {
        finalAnswer = normalizeMultipleChoiceAnswer(finalAnswer, cleanQuestion);
      } else if (finalAnswer) {
        finalAnswer = enforceRequestedTargetUnit(finalAnswer, cleanQuestion).answer;
      }

      // Output safety guard: Never emit an empty string
      if (!finalAnswer || finalAnswer.trim().length === 0) {
        finalAnswer = "TIDAK PASTI";
      }

      if (finalAnswer) {
        const geminiValidation = validateSmartAnswer({
          question: cleanQuestion,
          answer: finalAnswer,
          category: finalCategory,
          engine: "GEMINI",
          universalIR,
          confidence: parsedData.confidence || 95,
          isSpecializedAiMode,
          isRiddle,
        });
        if (geminiValidation.shouldEscalate && geminiValidation.issues.length > 0) {
          console.warn(`[SMART VALIDATOR] Gemini answer rejected (${geminiValidation.issues.join("; ")}). Returning TIDAK PASTI.`);
          finalAnswer = "TIDAK PASTI";
        } else if (geminiValidation.modified && geminiValidation.sanitizedAnswer) {
          finalAnswer = geminiValidation.sanitizedAnswer;
        }
      }

      if (universalIR && finalAnswer && !/^tidak\s+pasti/i.test(finalAnswer)) {
        const contractCheck = verifyAnswerContract(finalAnswer, universalIR, parsedData.confidence || 95);
        geminiContractStatus = contractCheck.contractStatus;
        if (contractCheck.contractStatus === "IMPOSSIBLE_PREMISE" || contractCheck.contractStatus === "UNCERTAIN") {
          if (contractCheck.enforcedAnswer) {
            finalAnswer = contractCheck.enforcedAnswer;
          }
        } else if (!contractCheck.isValid && contractCheck.contractStatus === "TYPE_MISMATCH") {
          console.warn(`[AI ENGINE] Gemini answer violates answer contract (${contractCheck.reason}).`);
          finalAnswer = contractCheck.enforcedAnswer || "TIDAK PASTI (Tipe jawaban tidak sesuai dengan kategori pertanyaan)";
        }
      }
    }

    finalAnswer = applyGroundedGuards(cleanQuestion, finalAnswer, webSearchResults).answer;
    recordProviderOutcome({
      engine: "GEMINI",
      latencyMs: geminiProviderLatencyMs ?? (Date.now() - startTime),
      success: true,
      isSimulated: simulateApiFailure || simulateGroqError,
    });

    const confidenceScore =
      typeof parsedData.confidence === "number" && !isNaN(parsedData.confidence)
        ? Math.min(100, Math.max(0, Math.round(parsedData.confidence)))
        : 95;

    const latencyMs = Date.now() - startTime;
    const finalResult: EngineAnswerResult = {
      answer: finalAnswer,
      category: finalCategory,
      confidence: confidenceScore,
      explanation: parsedData.explanation || "",
      mode: selectedMode,
      detectedType,
      question: cleanQuestion || (image ? "Analisis Gambar (Image Query)" : ""),
      latencyMs,
      ...(geminiProviderLatencyMs !== undefined ? { providerLatencyMs: geminiProviderLatencyMs } : {}),
      timestamp: new Date().toISOString(),
      modelUsed: successfulModel,
      engine: "GEMINI",
      fallbackUsed,
      ...(fallbackFrom ? { fallbackFrom } : {}),
      cached: false,
      knowledgeGapStatus: "NEEDS_AI_FALLBACK",
      gapReason: fallbackUsed ? "Diselesaikan via Gemini model failover." : "Diselesaikan via Gemini LLM.",
      contractStatus: geminiContractStatus,
      webSearchResults,
      searchEngineUsed,
      searchLatencyMs: searchLatencyMs > 0 ? searchLatencyMs : undefined,
      ...buildReconciledTokenFields(),
    };

    if (universalIR?.entities && universalIR.entities.length > 0) {
      updateSessionContext(sessionId, {
        activeEntity: universalIR.entities[0],
        previousAnswer: finalResult.answer,
        previousIR: universalIR,
      });
    }

    const trapCheck = detectTrapQuestion(cleanQuestion);
    if (trapCheck.isTrap) {
      finalResult.isTrapQuestion = true;
      finalResult.trapWarning = `${trapCheck.warningTitle}: ${trapCheck.warningDetail}`;
    }

    internalResultMeta.set(finalResult, {
      question: cleanQuestion,
      universalIR,
      parsedQuestion,
      isRiddle: isRiddleCached,
      factVerifiedAnswer: geminiFactVerifiedAnswer,
      trapChecked: true,
    });

    // Save to Cache
    cacheWithTemporalTtl(cacheKey, finalResult, cleanQuestion, hasContextDependency);

    return finalResult;
  })();

  // Store in inflight map
  inflightRequests.set(cacheKey, executionPromise);

  try {
    const res = await executionPromise;
    return res;
  } catch (err: any) {
    console.error(`[AI ENGINE: KNOWLEDGE GAP RECOVERY] Unhandled execution error caught safely: ${err?.message}`);
    const latencyMs = Date.now() - startTime;
    return {
      answer: "Layanan AI sedang mengalami kendala sementara (HTTP 429/503 atau Timeout). Silakan coba lagi.",
      category: "SISTEM",
      confidence: 0,
      explanation: err?.message || "Semua model AI eksternal gagal merespons.",
      mode: selectedMode,
      detectedType: "EXTERNAL_FAILURE",
      question: cleanQuestion,
      latencyMs,
      timestamp: new Date().toISOString(),
      modelUsed: "external-failure-recovery-guard",
      engine: "LOCAL",
      fallbackUsed: true,
      cached: false,
      knowledgeGapStatus: "EXTERNAL_FAILURE",
      gapReason: err?.message || "Semua model AI eksternal gagal merespons.",
    };
  } finally {
    inflightRequests.delete(cacheKey);
  }
}
