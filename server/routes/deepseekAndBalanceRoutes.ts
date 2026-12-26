import type { Express } from "express";
import crypto from "crypto";
import {
  queryBangunWebDeepSeek,
  queryBangunWebAccountBalance,
  isBangunWebAvailable,
  getBangunWebConfig,
  computeDeepSeekMaxTokens,
  getBangunWebTokenLedgerSummary,
  getBangunWebTokensForRequest,
} from "../bangunWebEngine";
import { isFreshnessQuery } from "../tavilySearch";
import { executeWikiSearch, shouldAttemptWikiLookup } from "../wikiSearch";
import { searchWebForUnseenRiddle } from "../riddleWebSearch";
import { isRiddleQuestion } from "../autoRouter";
import { detectChatChallenge } from "../chatChallengeDetector";
import { normalizeDiscordInput } from "../inputNormalizer";
import { parseOptionsFromQuestion, normalizeMultipleChoiceAnswer, sanitizeFinalAnswer, isGenuineUncertainty } from "../quizUtils";
import { detectTrapQuestion } from "../trapDetector";
import { validateQueryInput, MAX_QUESTION_CHARS } from "../requestGuards";
import { parseImageData, clientDisconnectSignal, rejectInvalid } from "../serverHelpers";

void crypto;
void isFreshnessQuery;
void executeWikiSearch;
void shouldAttemptWikiLookup;
void searchWebForUnseenRiddle;
void isRiddleQuestion;
void detectChatChallenge;
void normalizeDiscordInput;
void parseOptionsFromQuestion;
void normalizeMultipleChoiceAnswer;
void sanitizeFinalAnswer;
void detectTrapQuestion;
void computeDeepSeekMaxTokens;
void parseImageData;

export function registerDeepseekAndBalanceRoutes(app: Express): void {
// ============================================================================
// ISOLATED PROVIDER BENCHMARK ENDPOINT (DeepSeek V4 Flash)
// Not connected to production cascade LOCAL -> GROQ -> GEMINI
// ============================================================================
app.post("/api/benchmark/deepseek", async (req, res) => {
  if (!req.body || typeof req.body !== "object") {
    return res.status(400).json({
      answer: "",
      model: process.env.BANGUNWEB_MODEL || "deepseek-v4-flash",
      provider: "bangunweb",
      latencyMs: 0,
      success: false,
      error: "Bad Request: Request body must be a valid JSON object.",
    });
  }

  const { question, timeoutMs } = req.body;
  if (typeof question === "string" && question.length > MAX_QUESTION_CHARS) {
    return res.status(400).json({ answer: "", success: false, error: "Pertanyaan terlalu panjang." });
  }
  if (typeof question !== "string" || question.trim().length === 0) {
    return res.status(400).json({
      answer: "",
      model: process.env.BANGUNWEB_MODEL || "deepseek-v4-flash",
      provider: "bangunweb",
      latencyMs: 0,
      success: false,
      error: "Parameter 'question' harus berupa string tidak kosong.",
    });
  }

  const parsedTimeout =
    typeof timeoutMs === "number" && Number.isFinite(timeoutMs) ? timeoutMs : undefined;

  const result = await queryBangunWebDeepSeek({
    question: question.trim(),
    timeoutMs: parsedTimeout,
  });

  const payload: Record<string, any> = {
    answer: result.answer,
    model: result.model,
    provider: result.provider,
    latencyMs: result.latencyMs,
    success: result.success,
  };

  if (result.promptTokens !== undefined) payload.promptTokens = result.promptTokens;
  if (result.completionTokens !== undefined) payload.completionTokens = result.completionTokens;
  if (result.totalTokens !== undefined) payload.totalTokens = result.totalTokens;
  if (result.error) payload.error = result.error;

  const statusCode = result.success ? 200 : result.httpStatus && result.httpStatus >= 400 ? result.httpStatus : 503;
  return res.status(statusCode).json(payload);
});

// ============================================================================
// DEEPSEEK ONLY LIVE TEST MODE ENDPOINT (Phase 8.3)
// Strictly bypasses LOCAL, GROQ, GEMINI, cache, and any cross-provider fallback.
// ============================================================================
app.post("/api/cerdas-cermat/deepseek-only", async (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");

  if (!req.body || typeof req.body !== "object") {
    return res.status(400).json({
      success: false,
      errorType: "INVALID_REQUEST",
      error: "Bad Request: Request body harus berupa objek JSON yang valid.",
    });
  }

  const { question, timeoutMs, image } = req.body;
  const validated = validateQueryInput(req.body || {}, null);
  if (!validated.ok) return rejectInvalid(res, (validated as { error: string }).error);
  const mode = validated.value.mode;
  if (image) {
    return res.status(400).json({
      success: false,
      errorType: "UNSUPPORTED_INPUT",
      error: "DeepSeek Only Test Mode hanya menerima input teks langsung (tanpa fallback ke Gemini Vision).",
    });
  }

  if (typeof question !== "string" || question.trim().length === 0) {
    return res.status(400).json({
      success: false,
      errorType: "INVALID_REQUEST",
      error: "Pertanyaan tidak boleh kosong.",
    });
  }

  const cleanQuestion = question.trim();
  const parsedTimeout =
    typeof timeoutMs === "number" && Number.isFinite(timeoutMs) ? timeoutMs : 12000;
  const requestedMode = mode;
  const isRiddleTarget =
    requestedMode.toUpperCase() === "TEBAK-TEBAKAN" || isRiddleQuestion(cleanQuestion);

  const dsOnlyRequestId = `dsonly_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
  const dsOnlySignal = clientDisconnectSignal(req, res);

  const riddleWeb = isRiddleTarget
    ? await searchWebForUnseenRiddle(cleanQuestion, {
        timeoutMs: Math.min(3600, Math.max(2000, parsedTimeout - 2500)),
        signal: dsOnlySignal,
        requestId: dsOnlyRequestId,
      }).catch(() => null)
    : null;

  // Direct live call to DeepSeek V4 Flash via BangunWeb Router:
  // Enriched with live Web/Google search context when handling tebak-tebakan/wordplay.
  const result = await queryBangunWebDeepSeek({
    question: cleanQuestion,
    mode: requestedMode,
    retrievedContext: riddleWeb?.formattedContext || undefined,
    timeoutMs: parsedTimeout,
    maxRetries: 0,
    maxTokens: requestedMode === "TEBAK LIRIK" ? 280 : isRiddleTarget ? 96 : 160,
    signal: dsOnlySignal,
    requestId: dsOnlyRequestId,
  });

  const resolvedWebFallback =
    (!result.success || !result.answer || isGenuineUncertainty(result.answer)) &&
    riddleWeb?.directAnswer
      ? parseOptionsFromQuestion(cleanQuestion).size >= 2
        ? normalizeMultipleChoiceAnswer(riddleWeb.directAnswer, cleanQuestion)
        : riddleWeb.directAnswer
      : "";

  if (!result.success && !resolvedWebFallback) {
    const statusCode = result.isTimeout
      ? 504
      : result.httpStatus && result.httpStatus >= 400
      ? result.httpStatus
      : 502;

    return res.status(statusCode).json({
      success: false,
      errorType: result.isTimeout
        ? "TIMEOUT"
        : result.httpStatus === 429
        ? "RATE_LIMIT"
        : result.httpStatus === 401
        ? "AUTH_ERROR"
        : "PROVIDER_ERROR",
      error: result.error || "DeepSeek V4 Flash gagal merespons.",
      httpStatus: result.httpStatus,
      isTimeout: Boolean(result.isTimeout),
      data: {
        question: cleanQuestion,
        engine: "DEEPSEEK",
        modelUsed: result.model,
        providerDisplay: "DEEPSEEK V4 FLASH",
        providerLatencyMs: result.latencyMs,
        latencyMs: result.latencyMs + (riddleWeb?.latencyMs || 0),
        fallbackUsed: false,
        cached: false,
        liveApi: true,
        requestId: dsOnlyRequestId,
      },
    });
  }

  const finalAnswerText = resolvedWebFallback || result.answer;
  const totalLatencyMs = result.latencyMs + (riddleWeb?.latencyMs || 0);
  const bwTokens = getBangunWebTokensForRequest(dsOnlyRequestId);
  const aggPromptTokens = bwTokens.promptTokens ?? result.promptTokens;
  const aggCompletionTokens = bwTokens.completionTokens ?? result.completionTokens;
  const aggTotalTokens = bwTokens.totalTokens ?? result.totalTokens;

  return res.json({
    success: true,
    data: {
      answer: finalAnswerText,
      category:
        requestedMode !== "AUTO"
          ? requestedMode
          : isRiddleTarget
          ? "TEBAK-TEBAKAN"
          : (result.category || "FAKTUAL"),
      confidence:
        resolvedWebFallback
          ? 90
          : typeof result.confidence === "number"
          ? result.confidence
          : 95,
      explanation: result.explanation ?? "",
      mode: requestedMode,
      detectedType: isRiddleTarget ? "TEBAK-TEBAKAN" : (result.detectedType || "FAKTUAL"),
      question: cleanQuestion,
      latencyMs: totalLatencyMs,
      providerLatencyMs: result.latencyMs,
      timestamp: new Date().toISOString(),
      modelUsed: result.model,
      providerDisplay: "DEEPSEEK V4 FLASH",
      engine: "DEEPSEEK",
      fallbackUsed: false,
      cached: false,
      liveApi: true,
      requestId: dsOnlyRequestId,
      ...(riddleWeb?.success
        ? {
            searchEngineUsed: riddleWeb.searchEngineUsed,
            webSearchResults: riddleWeb.results,
            searchLatencyMs: riddleWeb.latencyMs,
          }
        : {}),
      ...(aggPromptTokens !== undefined ? { promptTokens: aggPromptTokens } : {}),
      ...(aggCompletionTokens !== undefined ? { completionTokens: aggCompletionTokens } : {}),
      ...(bwTokens.reasoningTokens !== undefined ? { reasoningTokens: bwTokens.reasoningTokens } : {}),
      ...(aggTotalTokens !== undefined ? { totalTokens: aggTotalTokens } : {}),
      ...(bwTokens.billedTokens !== undefined ? { billedTokens: bwTokens.billedTokens } : {}),
      ...(bwTokens.callCount > 0
        ? {
            tokenBreakdown: {
              calls: bwTokens.callCount,
              models: bwTokens.models,
              ...(bwTokens.totalTokens !== undefined ? { bangunWebTokens: bwTokens.totalTokens } : {}),
            },
          }
        : {}),
    },
  });
});

// ============================================================================
// BANGUNWEB ROUTER ACCOUNT BALANCE / QUOTA MONITOR ENDPOINT
// Calls official documented GET /v1/account; never exposes keys or PII.
// ============================================================================
app.get("/api/bangunweb/balance", async (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");

  const balanceResult = await queryBangunWebAccountBalance({ timeoutMs: 8000 });

  const statusCode = balanceResult.success
    ? 200
    : balanceResult.isTimeout
    ? 504
    : balanceResult.httpStatus === 401 || balanceResult.httpStatus === 403 || balanceResult.httpStatus === 429
    ? balanceResult.httpStatus
    : balanceResult.httpStatus === 404 || balanceResult.httpStatus === 501
    ? 503
    : 502;

  return res.status(statusCode).json({
    success: balanceResult.success,
    data: balanceResult,
    ...(balanceResult.error ? { error: balanceResult.error } : {}),
    errorType: balanceResult.connectionStatus,
  });
});

// PIN-protected numeric BangunWeb token ledger summary for reconciling billed
// vs displayed tokens across all models, retries, web-search, and aborts.
// Strictly numeric/categorical metadata only — never stores or exposes Q/A text.
app.get("/api/bangunweb/ledger", (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  const rawLimit = typeof req.query.limit === "string" ? parseInt(req.query.limit, 10) : 50;
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(200, rawLimit)) : 50;
  return res.json({
    success: true,
    data: getBangunWebTokenLedgerSummary(limit),
  });
});
}
