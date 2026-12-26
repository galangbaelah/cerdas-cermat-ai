import type { EngineType, ExplicitIntentCategory } from "../autoRouter";
import type { ParsedQuestion } from "../questionUnderstanding";
import type { KnowledgeGapStatus } from "../types/universalQuestionIR";
import type { TavilySearchResultItem } from "../tavilySearch";
import type { ReasoningResult } from "../reasoningEngine";
import type { GoogleGenAI } from "@google/genai";
import type { QuizExecutionPipe } from "../fourPipeRouter";
import type { parseUniversalQuestionIR } from "../universalQuestionParser";
import type { validateSmartAnswer } from "../answerReliabilityAndValidator";
import type { SolverContract } from "../../shared/solverContract";

export const PRIMARY_MODEL = "gemini-3.5-flash-lite";
export const FALLBACK_MODELS = [
  "gemini-4-hydrogen",
];

export const MAX_RETRIES_PER_MODEL = 0;
export const MAX_TOTAL_MODEL_ATTEMPTS = 2;
/** Maximum distinct live LLM providers (DEEPSEEK / GROQ / GEMINI) attempted per text query in AUTO mode. */
export const MAX_LIVE_LLM_PROVIDERS_PER_QUERY = 2;

export interface InternalQueryResultMeta {
  question: string;
  universalIR: ReturnType<typeof parseUniversalQuestionIR> | null;
  parsedQuestion: ParsedQuestion | null;
  isRiddle: boolean;
  smartValidationResult?: ReturnType<typeof validateSmartAnswer>;
  smartValidatedAnswer?: string;
  factVerifiedAnswer?: string;
  trapChecked?: boolean;
}

export const internalResultMeta = new WeakMap<EngineAnswerResult, InternalQueryResultMeta>();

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
  contract?: SolverContract;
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
  pipe?: QuizExecutionPipe;
  localOnly?: boolean;
  ms: StageTimingsMs;
}

export interface InternalTimingBag {
  t0: number;
  tLocalStart?: number;
  intentCategory?: ExplicitIntentCategory;
  stages: Partial<StageTimingsMs>;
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
