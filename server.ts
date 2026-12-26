import express from "express";
import crypto from "crypto";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import {
  processCerdasCermatQuery,
  tryLocalCerdasCermatFast,
  consumePreFiredVerification,
  classifyGeminiError,
  GeminiErrorType,
  PRIMARY_MODEL,
  FALLBACK_MODELS,
  getTargetGateMetrics,
  getQuestionTargetShadowMetrics,
} from "./server/aiEngine";
import {
  processGroqQuery,
  isGroqAvailable,
  getGroqClient,
  GROQ_PRIMARY_MODEL,
  GROQ_FALLBACK_MODELS,
} from "./server/groqEngine";
import { isTavilyAvailable, isFreshnessQuery, TavilySearchResultItem } from "./server/tavilySearch";
import { isSerperAvailable } from "./server/serperSearch";
import { knowledgeGraphStore } from "./server/knowledgeGraphStore";
import {
  approveFactCandidate,
  listFactCandidates,
  maybeEnqueueFactCandidate,
  removeFactCandidate,
} from "./server/factCurationQueue";
import { executeWikiSearch, shouldAttemptWikiLookup } from "./server/wikiSearch";
import { searchWebForUnseenRiddle, searchWebContextForQuery } from "./server/riddleWebSearch";
import { retrieveLocalContext } from "./server/localRAG";
import { isRiddleQuestion } from "./server/autoRouter";
import {
  queryBangunWebDeepSeek,
  queryBangunWebAccountBalance,
  isBangunWebAvailable,
  getBangunWebConfig,
  computeDeepSeekMaxTokens,
  getBangunWebTokenLedgerSummary,
  getBangunWebTokensForRequest,
} from "./server/bangunWebEngine";
import { areQuizAnswersEquivalent } from "./server/smartDifficultyRouter";
import { resolveVerifyOutcome, verifyProviderFor } from "./server/selectiveVerify";
import { normalizeDiscordInput } from "./server/inputNormalizer";
import { detectChatChallenge } from "./server/chatChallengeDetector";
import { parseUniversalQuestionIR } from "./server/universalQuestionParser";
import {
  parseOptionsFromQuestion,
  normalizeMultipleChoiceAnswer,
  sanitizeFinalAnswer,
  isGenuineUncertainty,
} from "./server/quizUtils";
import { detectTrapQuestion } from "./server/trapDetector";
import { enforceRequestedTargetUnit } from "./src/utils/questionTargetGuard";
import { ENGINE_CACHE_VERSION } from "./server/learnedCache";
import { isProviderHealthy } from "./server/providerHealth";
import { FACT_BANK_FACTS } from "./shared/factBank/factBank";
import { APP_VERSION_NUMBER } from "./src/constants/appVersion";
import {
  handleGetAuthStatus,
  handleSetupFirstPin,
  handleVerifyPin,
  requirePinAuth,
  getPinAuthStatus,
  authRateLimit,
  parseTrustProxySetting,
} from "./server/pinAuth";
import {
  addErrorRecord,
  getErrorRecords,
  removeErrorRecord,
  clearErrorRecords,
  getErrorCount,
  exportErrorReport,
  markExpectedAnswer,
  analyzeErrorsWithGemini,
  diagnoseRealWorldFailure,
  sanitizeDiagnosticText,
} from "./server/errorFeedback";
import { validateQueryInput, expensiveRateLimit, MAX_QUESTION_CHARS } from "./server/requestGuards";
import {
  ApproveFactCandidateSchema,
  ErrorRecordIdSchema,
  ErrorReportSchema,
  ExpectedAnswerSchema,
  FactCandidateIdSchema,
} from "./server/validationSchemas";

dotenv.config();

const app = express();
const PORT = 3000;

// Only trust forwarding headers when the owner explicitly opts in via
// TRUST_PROXY (e.g. TRUST_PROXY=1 behind Cloud Run). By default req.ip is
// the socket address, so clients cannot spoof x-forwarded-for to bypass
// the PIN lockout. See parseTrustProxySetting in server/pinAuth.ts.
app.set("trust proxy", parseTrustProxySetting());

// Body limits split by route: image-bearing answer routes may carry base64
// photos; everything else stays small so a huge JSON body cannot be used to
// exhaust memory before auth/validation even runs.
const IMAGE_ROUTE_RE = /^\/api\/cerdas-cermat\/(answer|stream|duel)$/;
app.use((req, res, next) => {
  const limit = IMAGE_ROUTE_RE.test(req.path) ? "15mb" : "256kb";
  express.json({ limit })(req, res, next);
});
app.use(express.urlencoded({ extended: true, limit: "64kb" }));

// Helper to parse base64 image data and mime type
function parseImageData(rawImage: any): { mimeType: string; data: string } | null {
  if (!rawImage) return null;
  if (typeof rawImage === "object" && rawImage.data) {
    let mime = rawImage.mimeType || "image/jpeg";
    let data = String(rawImage.data);
    if (data.startsWith("data:")) {
      const match = data.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mime = match[1];
        data = match[2];
      }
    }
    return { mimeType: mime, data };
  }
  if (typeof rawImage === "string") {
    if (rawImage.startsWith("data:")) {
      const match = rawImage.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        return { mimeType: match[1], data: match[2] };
      }
    }
    // Clean raw base64 string
    const cleanData = rawImage.replace(/\s/g, "");
    return { mimeType: "image/jpeg", data: cleanData };
  }
  return null;
}

// Lazy-initialize Gemini client (server-side only)
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!genAIClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing");
    }
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return genAIClient;
}

// Health check endpoint: public liveness + non-sensitive version fields so
// the deployment pipeline can verify the live build without guessing from
// the bundle. No configuration, provider, model, or secret details.
app.get("/api/health", (_req, res) => {
  res.set("Cache-Control", "no-cache, no-store, must-revalidate");
  res.json({ status: "ok", app: "CERDAS CERMAT AI", version: APP_VERSION_NUMBER, cacheVersion: ENGINE_CACHE_VERSION });
});

// Private Owner PIN Authentication Routes (public before unlock)
app.get("/api/auth/status", handleGetAuthStatus);
app.post("/api/auth/setup-pin", authRateLimit, handleSetupFirstPin);
app.post("/api/auth/verify-pin", authRateLimit, handleVerifyPin);

// PIN-protected lightweight AI provider readiness summary (strictly boolean/numeric, zero secret exposure, bypasses expensiveRateLimit)
app.get("/api/cerdas-cermat/providers", requirePinAuth, (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  const deepseekConfigured = isBangunWebAvailable();
  const groqConfigured = isGroqAvailable();
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
  const tavilyConfigured = isTavilyAvailable();
  const serperConfigured = isSerperAvailable();
  const kgStats = knowledgeGraphStore.getStats();
  return res.json({
    success: true,
    data: {
      local: {
        configured: true,
        healthy: true,
        factCount: kgStats.totalFacts,
        approvedCount: kgStats.approvedCount,
        packCount: kgStats.packCount,
      },
      deepseek: { configured: deepseekConfigured, healthy: deepseekConfigured && isProviderHealthy("DEEPSEEK") },
      groq: { configured: groqConfigured, healthy: groqConfigured && isProviderHealthy("GROQ") },
      gemini: { configured: geminiConfigured, healthy: geminiConfigured && isProviderHealthy("GEMINI") },
      search: { configured: true, serperConfigured, tavilyConfigured, wikiEnabled: true },
    },
  });
});

// Enforce server-side PIN session verification on all protected AI, benchmark, and balance routes
app.use("/api/cerdas-cermat", requirePinAuth, expensiveRateLimit);
app.use("/api/benchmark", requirePinAuth, expensiveRateLimit);
app.use("/api/bangunweb", requirePinAuth);

// Abort upstream AI work when the client disconnects mid-request, so a
// closed tab / aborted prefetch stops burning provider tokens.
function clientDisconnectSignal(req: any, res: any): AbortSignal {
  const controller = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) controller.abort();
  });
  return controller.signal;
}

function rejectInvalid(res: any, error: string) {
  return res.status(400).json({ success: false, errorType: "INVALID_REQUEST", error });
}

/** Gemini call with a real abort on timeout or caller disconnect (not a Promise.race that keeps billing). */
async function geminiWithTimeout(
  ai: any,
  params: any,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<any> {
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await ai.models.generateContent({
      ...params,
      config: { ...(params.config || {}), abortSignal: controller.signal },
    });
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

// Agregat metadata gerbang target + shadow + fallback + ledger (di balik PIN
// lewat app.use /api/cerdas-cermat). Hanya angka/kategori, tanpa isi soal/jawaban.
app.get("/api/cerdas-cermat/target-gate-metrics", (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  return res.json({
    success: true,
    data: { gate: getTargetGateMetrics(), shadow: getQuestionTargetShadowMetrics() },
  });
});

// Answer endpoint for Cerdas Cermat AI (Multimodal: Text + Image or Image Only or Text Only)
app.post("/api/cerdas-cermat/answer", async (req, res) => {
  const { question, image, autoVerify = false } = req.body || {};
  const parsedImageEarly = parseImageData(image);
  const validated = validateQueryInput(req.body || {}, parsedImageEarly);
  if (!validated.ok) return rejectInvalid(res, (validated as { error: string }).error);
  const { mode, simulateGroqError, simulateApiFailure, simulatedDate, sessionId, clientTurns, fastAnswerOnly } = validated.value;

  const hasQuestion = typeof question === "string" && question.trim().length > 0;
  const parsedImage = parsedImageEarly;
  const hasImage = !!parsedImage;

  if (!hasQuestion && !hasImage) {
    return res.status(400).json({
      success: false,
      errorType: "INVALID_REQUEST",
      error: "Pertanyaan atau gambar harus disertakan.",
    });
  }

  try {
    const result = await processCerdasCermatQuery({
      question: hasQuestion ? question.trim() : "",
      mode,
      image: parsedImage,
      simulateGroqError,
      simulateApiFailure,
      simulatedDate,
      sessionId,
      clientTurns,
      autoVerify: Boolean(autoVerify),
      fastAnswerOnly,
      getGenAI,
      signal: clientDisconnectSignal(req, res),
    });

    const payloadData = {
      ...result,
      providerLatencyMs:
        result.providerLatencyMs !== undefined
          ? result.providerLatencyMs
          : result.engine === "LOCAL" && result.knowledgeGapStatus !== "EXTERNAL_FAILURE"
          ? result.latencyMs
          : undefined,
    };

    return res.json({
      success: true,
      data: payloadData,
    });
  } catch (err: any) {
    const isQuota =
      err?.message === "QUOTA_EXHAUSTED" ||
      err?.classified?.type === GeminiErrorType.QUOTA_EXCEEDED ||
      err?.classified?.type === GeminiErrorType.RATE_LIMIT;

    if (isQuota) {
      return res.status(429).json({
        success: false,
        errorType: "QUOTA_EXCEEDED",
        error: "Quota AI sedang habis. Coba lagi nanti.",
        detail: "Semua model AI saat ini mencapai batas penggunaan.",
      });
    }

    const classified = err?.classified || classifyGeminiError(err);
    const statusCode = classified.statusCode || 500;

    return res.status(statusCode).json({
      success: false,
      errorType: classified.type,
      error: classified.message || "Terjadi kesalahan pada AI engine.",
      detail: classified.detail || undefined,
    });
  }
});

// Real-Time Streaming SSE Endpoint (streams `"answer"` tokens early from Groq / DeepSeek, then sends final verified payload)
app.post("/api/cerdas-cermat/stream", async (req, res) => {
  const { question, image, autoVerify = false } = req.body || {};
  const parsedImageEarly = parseImageData(image);
  const validated = validateQueryInput(req.body || {}, parsedImageEarly);
  if (!validated.ok) return rejectInvalid(res, (validated as { error: string }).error);
  const { mode, simulateGroqError, simulateApiFailure, simulatedDate, sessionId, clientTurns, fastAnswerOnly } = validated.value;

  const hasQuestion = typeof question === "string" && question.trim().length > 0;
  const parsedImage = parsedImageEarly;
  const hasImage = !!parsedImage;

  if (!hasQuestion && !hasImage) {
    return res.status(400).json({
      success: false,
      errorType: "INVALID_REQUEST",
      error: "Pertanyaan atau gambar harus disertakan.",
    });
  }

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, no-transform, must-revalidate");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }

  let closed = false;
  res.on("close", () => {
    if (!res.writableEnded) {
      closed = true;
    }
  });

  const sendEvent = (eventName: string, payload: unknown) => {
    if (closed || res.writableEnded) return;
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    let lastStreamedAnswer = "";
    const result = await processCerdasCermatQuery({
      question: hasQuestion ? question.trim() : "",
      mode,
      image: parsedImage,
      simulateGroqError,
      simulateApiFailure,
      simulatedDate,
      sessionId,
      clientTurns,
      autoVerify: Boolean(autoVerify),
      fastAnswerOnly,
      signal: clientDisconnectSignal(req, res),
      onPartialAnswer: (ev) => {
        if (closed) return;
        const cleanPartial = ev.answer.trim();
        if (!cleanPartial || (cleanPartial === lastStreamedAnswer && !ev.complete)) return;
        lastStreamedAnswer = cleanPartial;
        sendEvent("partial", ev);
      },
      getGenAI,
    });

    const payloadData = {
      ...result,
      providerLatencyMs:
        result.providerLatencyMs !== undefined
          ? result.providerLatencyMs
          : result.engine === "LOCAL" && result.knowledgeGapStatus !== "EXTERNAL_FAILURE"
          ? result.latencyMs
          : undefined,
    };

    sendEvent("final", { success: true, data: payloadData });
    if (!res.writableEnded) res.end();
  } catch (err: any) {
    const isQuota =
      err?.message === "QUOTA_EXHAUSTED" ||
      err?.classified?.type === GeminiErrorType.QUOTA_EXCEEDED ||
      err?.classified?.type === GeminiErrorType.RATE_LIMIT;

    if (isQuota) {
      sendEvent("error", {
        success: false,
        status: 429,
        errorType: "QUOTA_EXCEEDED",
        error: "Quota AI sedang habis. Coba lagi nanti.",
        detail: "Semua model AI saat ini mencapai batas penggunaan.",
      });
    } else {
      const classified = err?.classified || classifyGeminiError(err);
      sendEvent("error", {
        success: false,
        status: classified.statusCode || 500,
        errorType: classified.type,
        error: classified.message || "Terjadi kesalahan pada AI engine.",
        detail: classified.detail || undefined,
      });
    }
    if (!res.writableEnded) res.end();
  }
});

// Silent Dual-Stage Background Auto-Verification (reuses parallel pre-fired DeepSeek job when available!)
app.post("/api/cerdas-cermat/verify", async (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  const { question, fastAnswer = "", verifyJobId, primaryEngine = "GROQ" } = req.body || {};
  const validated = validateQueryInput(req.body || {}, null);
  if (!validated.ok) return rejectInvalid(res, (validated as { error: string }).error);
  const mode = validated.value.mode;

  if (typeof question !== "string" || question.trim().length === 0) {
    return res.status(400).json({ success: false, error: "Pertanyaan tidak boleh kosong." });
  }
  // Selective verify: exactly one verifier call, by the OTHER provider.
  const verifierProvider = verifyProviderFor(String(primaryEngine).toUpperCase()) || "DEEPSEEK";
  const primaryLabel = verifierProvider === "DEEPSEEK" ? "GROQ" : "DEEPSEEK V4 FLASH";
  const verifierLabel = verifierProvider === "DEEPSEEK" ? "DEEPSEEK V4 FLASH" : "GROQ";
  if (verifierProvider === "DEEPSEEK" && !isBangunWebAvailable()) {
    return res.status(503).json({ success: false, error: "DeepSeek verifier tidak tersedia." });
  }
  if (verifierProvider === "GROQ" && !isGroqAvailable()) {
    return res.status(503).json({ success: false, error: "Groq verifier tidak tersedia." });
  }

  const cleanQuestion = question.trim();
  const cleanFast = String(fastAnswer || "").trim();
  const verifySignal = clientDisconnectSignal(req, res);

  const preFiredPromise = verifierProvider === "DEEPSEEK"
    ? consumePreFiredVerification(typeof verifyJobId === "string" ? verifyJobId : undefined)
    : null;
  let dsResult: any;
  if (verifierProvider === "GROQ") {
    const groqStart = Date.now();
    try {
      const g = await processGroqQuery({
        question: cleanQuestion,
        mode,
        maxTimeoutMs: 7500,
        signal: verifySignal,
      });
      dsResult = {
        success: true, answer: g.answer, explanation: g.explanation, category: g.category,
        detectedType: g.detectedType, confidence: g.confidence, model: g.modelUsed,
        latencyMs: Date.now() - groqStart,
        promptTokens: g.promptTokens, completionTokens: g.completionTokens, totalTokens: g.totalTokens,
      };
    } catch (e: any) {
      dsResult = { success: false, error: e?.message || "Groq verifier gagal." };
    }
  } else {
    dsResult = preFiredPromise
      ? await preFiredPromise
      : await queryBangunWebDeepSeek({
          question: cleanQuestion,
          mode,
          timeoutMs: 7500,
          maxRetries: 0,
          promptVariant: "optimized",
          reasoningEffort: "none",
          signal: verifySignal,
        });
  }

  if (verifySignal.aborted) {
    return;
  }

  if (!dsResult.success || !dsResult.answer || dsResult.answer.trim().length === 0) {
    return res.status(502).json({
      success: false,
      error: dsResult.error || "Gagal memverifikasi jawaban dengan DeepSeek.",
    });
  }

  const dsAnswer = dsResult.answer.trim();
  const agreed = cleanFast.length > 0 ? areQuizAnswersEquivalent(cleanFast, dsAnswer, cleanQuestion) : false;

  if (agreed || cleanFast.length === 0) {
    if (agreed) {
      maybeEnqueueFactCandidate({
        question: cleanQuestion,
        answer: dsAnswer,
        confidence: typeof dsResult.confidence === "number" ? dsResult.confidence : 97,
        engine: verifierProvider,
        consensusAgreed: true,
      });
    }
    return res.json({
      success: true,
      data: {
        agreed,
        consensusStatus: agreed ? "AGREED" : null,
        consensusProviders: agreed ? [primaryLabel, verifierLabel] : undefined,
        verifiedAnswer: dsAnswer,
        explanation: dsResult.explanation ?? "",
        category: dsResult.category || "FAKTUAL",
        detectedType: dsResult.detectedType || "FAKTUAL",
        confidence: typeof dsResult.confidence === "number" ? dsResult.confidence : 97,
        engine: verifierProvider,
        modelUsed: dsResult.model,
        providerDisplay: verifierLabel,
        providerLatencyMs: dsResult.latencyMs,
        ...(dsResult.promptTokens !== undefined ? { promptTokens: dsResult.promptTokens } : {}),
        ...(dsResult.completionTokens !== undefined ? { completionTokens: dsResult.completionTokens } : {}),
        ...(dsResult.totalTokens !== undefined ? { totalTokens: dsResult.totalTokens } : {}),
      },
    });
  }

  // Target-class validator decides first when it can (wrong-target
  // answers never reach the judge); undecidable disagreement falls to
  // the judge, and a split judge outcome becomes TIDAK PASTI below.
  const validatorOutcome = resolveVerifyOutcome(cleanQuestion, cleanFast, dsAnswer);
  if (validatorOutcome.decision === "PRIMARY" || validatorOutcome.decision === "SECONDARY") {
    const primaryWon = validatorOutcome.decision === "PRIMARY";
    return res.json({
      success: true,
      data: {
        agreed: false,
        consensusStatus: "TIE_BROKEN",
        consensusProviders: [primaryWon ? primaryLabel : verifierLabel, "VALIDATOR TARGET"],
        winnerEngine: primaryWon ? String(primaryEngine).toUpperCase() : verifierProvider,
        verifiedAnswer: validatorOutcome.answer,
        alternativeAnswer: primaryWon ? dsAnswer : cleanFast,
        alternativeProvider: primaryWon ? verifierLabel : primaryLabel,
        judgeProvider: "VALIDATOR TARGET",
        explanation: validatorOutcome.reason,
        category: dsResult.category || "FAKTUAL",
        confidence: 95,
        engine: primaryWon ? String(primaryEngine).toUpperCase() : verifierProvider,
        modelUsed: primaryWon ? "validator-target" : dsResult.model,
        providerDisplay: primaryWon ? primaryLabel : verifierLabel,
        providerLatencyMs: dsResult.latencyMs,
        ...(dsResult.promptTokens !== undefined ? { promptTokens: dsResult.promptTokens } : {}),
        ...(dsResult.completionTokens !== undefined ? { completionTokens: dsResult.completionTokens } : {}),
        ...(dsResult.totalTokens !== undefined ? { totalTokens: dsResult.totalTokens } : {}),
      },
    });
  }
  if (validatorOutcome.decision === "TIDAK_PASTI" && /melanggar kelas target/.test(validatorOutcome.reason)) {
    return res.json({
      success: true,
      data: {
        agreed: false,
        consensusStatus: "SPLIT",
        consensusProviders: [primaryLabel, verifierLabel],
        verifiedAnswer: "TIDAK PASTI",
        alternativeAnswer: dsAnswer,
        alternativeProvider: verifierLabel,
        explanation: validatorOutcome.reason,
        category: "KNOWLEDGE_UNCERTAINTY",
        confidence: 100,
        engine: verifierProvider,
        modelUsed: dsResult.model,
        providerDisplay: verifierLabel,
        providerLatencyMs: dsResult.latencyMs,
      },
    });
  }

  // Disagreement between primary (Candidate A) and verifier (Candidate B):
  // Invoke 3rd-Judge Tie-Breaker (optional Wikipedia snippet + Gemini Flash)
  let consensusStatus: "TIE_BROKEN" | "SPLIT" = "SPLIT";
  let consensusProviders: string[] = [];
  let winnerAnswer = dsAnswer;
  let winnerEngine: string = verifierProvider;
  let winnerModel = dsResult.model;
  let winnerProviderDisplay = verifierLabel;
  let alternativeAnswer = cleanFast;
  let alternativeProvider = primaryLabel;
  let judgeProvider: string | undefined = undefined;
  let judgeExplanation = dsResult.explanation ?? "";
  let wikiResults: TavilySearchResultItem[] | undefined = undefined;
  let wikiSearchEngineUsed: "WIKIPEDIA" | "NONE" = "NONE";

  try {
    let wikiContext = "";
    if (shouldAttemptWikiLookup(cleanQuestion)) {
      const wikiRes = await executeWikiSearch(cleanQuestion, { timeoutMs: 1400 });
      if (wikiRes.success && wikiRes.results.length > 0) {
        wikiResults = wikiRes.results;
        wikiSearchEngineUsed = "WIKIPEDIA";
        wikiContext = wikiRes.formattedContext;
      }
    }

    const judgePrompt = `Kamu adalah Juri Independen ke-3 untuk Cerdas Cermat Indonesia.
Dua AI memberikan jawaban berbeda untuk pertanyaan berikut:
Pertanyaan: "${cleanQuestion}"
Kandidat A (${primaryLabel}): "${cleanFast}"
Kandidat B (${verifierLabel}): "${dsAnswer}"${wikiContext ? `\n\n${wikiContext}` : ""}

Pilih kandidat mana yang paling akurat secara faktual/matematis ("A" atau "B"), atau "NEITHER" jika keduanya salah. Kembalikan JSON {"winner":"A|B|NEITHER","bestAnswer":"<jawaban>","reason":"<alasan singkat>"}.`;

    let rawJudge: any = null;
    if (process.env.GEMINI_API_KEY && !verifySignal.aborted) {
      const ai = getGenAI();
      for (const judgeModel of [PRIMARY_MODEL, ...FALLBACK_MODELS]) {
        if (verifySignal.aborted) break;
        try {
          const judgeCall = geminiWithTimeout(ai, {
            model: judgeModel,
            contents: [judgePrompt],
            config: {
              temperature: 0.1,
              maxOutputTokens: 160,
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  winner: { type: Type.STRING },
                  bestAnswer: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ["winner", "bestAnswer", "reason"],
              },
            },
          }, 2000, verifySignal);
          const judgeRes = await judgeCall.catch(() => null);
          if (judgeRes?.text) {
            rawJudge = JSON.parse(judgeRes.text);
            judgeProvider = "GEMINI FLASH";
            break;
          }
        } catch {
          // Try next Gemini model
        }
      }
    }

    // Failover to independent GPT-OSS-120B judge when Gemini models return 503/timeout
    if (!rawJudge && !verifySignal.aborted) {
      const groqClient = getGroqClient();
      if (groqClient) {
        try {
          const judgeCompletion = await groqClient.chat.completions.create(
            {
              model: "openai/gpt-oss-120b",
              messages: [{ role: "user", content: judgePrompt }],
              temperature: 0.1,
              max_completion_tokens: 220,
              reasoning_effort: "low",
            } as any,
            { timeout: 2200, maxRetries: 0, signal: verifySignal }
          );
          const rawText = judgeCompletion?.choices?.[0]?.message?.content || "";
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            rawJudge = JSON.parse(jsonMatch[0]);
            judgeProvider = "GPT-OSS 120B";
          }
        } catch {
          // Keep SPLIT if fallback judge fails
        }
      }
    }

    if (rawJudge && typeof rawJudge === "object" && judgeProvider) {
      const w = String(rawJudge.winner || "").trim().toUpperCase();
      const jBest = String(rawJudge.bestAnswer || "").trim();
      const jReason = String(rawJudge.reason || "").trim();

      const picksA =
        w === "A" ||
        (jBest.length > 0 && areQuizAnswersEquivalent(jBest, cleanFast) && !areQuizAnswersEquivalent(jBest, dsAnswer));
      const picksB =
        w === "B" ||
        (jBest.length > 0 && areQuizAnswersEquivalent(jBest, dsAnswer) && !areQuizAnswersEquivalent(jBest, cleanFast));

      if (picksA) {
        consensusStatus = "TIE_BROKEN";
        consensusProviders = [primaryLabel, judgeProvider];
        winnerAnswer = cleanFast;
        winnerEngine = String(primaryEngine).toUpperCase();
        winnerModel = "primary-consensus";
        winnerProviderDisplay = `${primaryLabel} + JURI ${judgeProvider}`;
        alternativeAnswer = dsAnswer;
        alternativeProvider = verifierLabel;
        if (jReason) judgeExplanation = jReason;
      } else if (picksB) {
        consensusStatus = "TIE_BROKEN";
        consensusProviders = [verifierLabel, judgeProvider];
        winnerAnswer = dsAnswer;
        winnerEngine = verifierProvider;
        winnerModel = dsResult.model;
        winnerProviderDisplay = verifierLabel;
        alternativeAnswer = cleanFast;
        alternativeProvider = primaryLabel;
        if (jReason) judgeExplanation = jReason;
      } else {
        consensusStatus = "SPLIT";
        if (jReason) judgeExplanation = jReason;
      }
    }
  } catch (judgeErr: any) {
    console.warn(`[CONSENSUS JUDGE] Tie-breaker skipped/timed out: ${judgeErr?.message}`);
  }

  if (consensusStatus === "SPLIT") {
    // Neither validator nor judge could decide: abstain rather than
    // serving a possibly wrong-target answer.
    winnerAnswer = "TIDAK PASTI";
    judgeExplanation = judgeExplanation || "Dua AI berbeda dan tidak ada penentu yang meyakinkan.";
  }

  return res.json({
    success: true,
    data: {
      agreed: false,
      consensusStatus,
      consensusProviders,
      winnerEngine,
      verifiedAnswer: winnerAnswer,
      alternativeAnswer,
      alternativeProvider,
      ...(judgeProvider ? { judgeProvider } : {}),
      explanation: judgeExplanation,
      category: dsResult.category || "FAKTUAL",
      detectedType: dsResult.detectedType || "FAKTUAL",
      confidence: typeof dsResult.confidence === "number" ? dsResult.confidence : 95,
      engine: winnerEngine,
      modelUsed: winnerModel,
      providerDisplay: winnerProviderDisplay,
      providerLatencyMs: dsResult.latencyMs,
      ...(wikiResults ? { webSearchResults: wikiResults, searchEngineUsed: wikiSearchEngineUsed } : {}),
      ...(dsResult.promptTokens !== undefined ? { promptTokens: dsResult.promptTokens } : {}),
      ...(dsResult.completionTokens !== undefined ? { completionTokens: dsResult.completionTokens } : {}),
      ...(dsResult.totalTokens !== undefined ? { totalTokens: dsResult.totalTokens } : {}),
    },
  });
});

// Helper: Quick Gemini Flash candidate query for Dual-AI fallback when Groq or DeepSeek fails
async function queryGeminiDuelFallback(
  cleanQuestion: string,
  mode: string,
  signal?: AbortSignal
): Promise<{
  answer: string;
  explanation: string;
  category: string;
  confidence: number;
  modelUsed: string;
  latencyMs: number;
} | null> {
  if (!process.env.GEMINI_API_KEY || signal?.aborted) return null;
  const startedAt = Date.now();
  const ai = getGenAI();
  const prompt = `Kamu adalah mesin penjawab Cerdas Cermat Indonesia. Jawab pertanyaan berikut secara TEPAT, SINGKAT, dan AKURAT (tanpa basa-basi).
Mode: ${mode}
Pertanyaan: "${cleanQuestion}"
Kembalikan JSON valid: {"answer":"<jawaban singkat tepat>","explanation":"<penjelasan 1 kalimat singkat>","category":"<kategori>","confidence":95}`;

  for (const model of [PRIMARY_MODEL, ...FALLBACK_MODELS]) {
    if (signal?.aborted) break;
    try {
      const call = geminiWithTimeout(ai, {
        model,
        contents: [prompt],
        config: {
          temperature: 0.1,
          maxOutputTokens: 200,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
              explanation: { type: Type.STRING },
              category: { type: Type.STRING },
              confidence: { type: Type.NUMBER },
            },
            required: ["answer", "explanation", "category", "confidence"],
          },
        },
      }, 3500, signal);
      const res = await call.catch(() => null);
      if (res?.text) {
        const parsed = JSON.parse(res.text);
        const ans = String(parsed?.answer || "").trim();
        if (ans) {
          return {
            answer: ans,
            explanation: String(parsed?.explanation || "").trim(),
            category: String(parsed?.category || "FAKTUAL").trim() || "FAKTUAL",
            confidence: typeof parsed?.confidence === "number" ? parsed.confidence : 92,
            modelUsed: model,
            latencyMs: Date.now() - startedAt,
          };
        }
      }
    } catch {
      // Try next Gemini model
    }
  }
  return null;
}

// Mode Adu 2 AI Paralel (Anti-Salah / Dual-Check):
// Menjalankan Groq dan DeepSeek V4 Flash secara paralel lalu membandingkan hasilnya.
app.post("/api/cerdas-cermat/duel", async (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  const startTime = Date.now();
  const { question, image } = req.body || {};
  const parsedImage = parseImageData(image);
  const validated = validateQueryInput(req.body || {}, parsedImage);
  if (!validated.ok) return rejectInvalid(res, (validated as { error: string }).error);
  const mode = validated.value.mode;

  const hasQuestion = typeof question === "string" && question.trim().length > 0;

  if (!hasQuestion && !parsedImage) {
    return res.status(400).json({
      success: false,
      errorType: "INVALID_REQUEST",
      error: "Pertanyaan tidak boleh kosong.",
    });
  }

  // Image queries still route through Multimodal Vision cascade cleanly
  if (parsedImage) {
    try {
      const visionResult = await processCerdasCermatQuery({
        question: hasQuestion ? question.trim() : "",
        mode,
        image: parsedImage,
        sessionId: validated.value.sessionId,
        getGenAI,
        signal: clientDisconnectSignal(req, res),
      });
      return res.json({
        success: true,
        data: {
          ...visionResult,
          duelMode: false,
          agreed: false,
          consensusStatus: null,
        },
      });
    } catch (err: any) {
      const classified = err?.classified || classifyGeminiError(err);
      return res.status(classified.statusCode || 500).json({
        success: false,
        errorType: classified.type,
        error: classified.message || "Gagal memproses gambar.",
      });
    }
  }

  const rawQuestion = question.trim();
  const selectedMode = mode;

  // 1. Instant fast-typing / reverse-word challenge shortcut
  const challenge = detectChatChallenge(rawQuestion);
  if (challenge) {
    const latencyMs = Math.max(1, Date.now() - startTime);
    return res.json({
      success: true,
      data: {
        question: rawQuestion,
        answer: challenge.exactAnswer,
        explanation: challenge.explanation,
        category: challenge.category,
        mode: selectedMode,
        detectedType: challenge.category,
        confidence: challenge.confidence,
        engine: "LOCAL",
        modelUsed: "chat-challenge-detector",
        providerDisplay: "LOCAL DETECTOR",
        latencyMs,
        providerLatencyMs: latencyMs,
        timestamp: new Date().toISOString(),
        duelMode: true,
        agreed: true,
        consensusStatus: "AGREED",
        consensusProviders: ["LOCAL DETECTOR"],
        duelCandidates: [
          {
            id: "A",
            engine: "LOCAL",
            providerDisplay: "DETEKTOR KETIK",
            modelUsed: "chat-challenge-detector",
            answer: challenge.exactAnswer,
            explanation: challenge.explanation,
            latencyMs,
            confidence: 100,
            agreed: true,
          },
        ],
      },
    });
  }

  const norm = normalizeDiscordInput(rawQuestion);
  const cleanQuestion = (norm.normalizedQuery || rawQuestion).trim();

  // 1b. Instant deterministic local solver / knowledge bank / learned cache fast-path (0-2ms, zero answer-flip)
  try {
    const localFast = await tryLocalCerdasCermatFast(rawQuestion, selectedMode);
    if (
      localFast &&
      localFast.answer &&
      !isGenuineUncertainty(localFast.answer) &&
      (localFast.knowledgeGapStatus === "SOLVED_LOCALLY" || localFast.cached)
    ) {
      const latencyMs = Math.max(1, Date.now() - startTime);
      const localProviderLabel =
        localFast.engine === "LOCAL"
          ? "LOCAL DETERMINISTIK"
          : localFast.providerDisplay || `${localFast.engine} (CACHE)`;
      return res.json({
        success: true,
        data: {
          ...localFast,
          question: rawQuestion,
          latencyMs,
          providerLatencyMs: localFast.providerLatencyMs ?? latencyMs,
          duelMode: true,
          agreed: true,
          consensusStatus: "AGREED",
          consensusProviders: [localProviderLabel],
          duelCandidates: [
            {
              id: "A",
              engine: localFast.engine,
              providerDisplay: localProviderLabel,
              modelUsed: localFast.modelUsed,
              answer: localFast.answer,
              explanation: localFast.explanation || "",
              latencyMs,
              confidence: localFast.confidence ?? 100,
              agreed: true,
            },
          ],
        },
      });
    }
  } catch {
    // Fall through cleanly to parallel Groq + DeepSeek duel
  }
  const questionIR = parseUniversalQuestionIR(cleanQuestion);
  const parsedOpts = parseOptionsFromQuestion(cleanQuestion);
  const trapCheck = detectTrapQuestion(cleanQuestion);

  const normalizeCandidateAnswer = (rawAns: string): string => {
    let ans = String(rawAns || "").trim();
    if (!ans) return "";
    if (isGenuineUncertainty(ans)) {
      return "TIDAK PASTI";
    }
    if (parsedOpts.size >= 2) {
      ans = normalizeMultipleChoiceAnswer(ans, cleanQuestion);
    } else {
      ans = enforceRequestedTargetUnit(ans, cleanQuestion).answer;
    }
    const sanitized = sanitizeFinalAnswer(ans);
    if (!sanitized && isGenuineUncertainty(ans)) {
      return "TIDAK PASTI";
    }
    return sanitized;
  };

  const localRagContext = retrieveLocalContext(cleanQuestion) || "";
  const upperDuelMode = selectedMode.toUpperCase();
  const isRiddleDuel = upperDuelMode === "TEBAK-TEBAKAN" || isRiddleQuestion(cleanQuestion);
  const isLyricsDuel =
    upperDuelMode === "TEBAK LIRIK" ||
    /\b(lanjutkan\s+lirik|lirik\s+lagu|judul\s+lagu\s+dari|siapa\s+penyanyi\s+lagu)\b/i.test(cleanQuestion);
  const isFreshDuel = !isRiddleDuel && !isLyricsDuel && isFreshnessQuery(cleanQuestion);

  // Start optional Wikipedia lookup in parallel (used proactively if fast, and as tie-breaker fallback)
  const wikiPromise = shouldAttemptWikiLookup(cleanQuestion)
    ? executeWikiSearch(cleanQuestion, { timeoutMs: 1100 }).catch(() => null)
    : Promise.resolve(null);

  const duelRequestId = `duel_${startTime.toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
  const duelSignal = clientDisconnectSignal(req, res);

  // Start live web search when query is a riddle, lyrics lookup, or live/freshness fact
  const liveWebPromise = isRiddleDuel
    ? searchWebForUnseenRiddle(cleanQuestion, { timeoutMs: 3200, signal: duelSignal, requestId: duelRequestId }).catch(() => null)
    : isLyricsDuel
    ? searchWebContextForQuery(cleanQuestion, { intent: "LYRICS", timeoutMs: 2600, signal: duelSignal, requestId: duelRequestId }).catch(() => null)
    : isFreshDuel
    ? searchWebContextForQuery(cleanQuestion, { intent: "FRESHNESS", timeoutMs: 2600, signal: duelSignal, requestId: duelRequestId }).catch(() => null)
    : Promise.resolve(null);

  type RawDuelSlot = {
    engine: "GROQ" | "DEEPSEEK" | "GEMINI";
    providerDisplay: string;
    modelUsed: string;
    answer: string;
    explanation: string;
    category: string;
    detectedType: string;
    confidence: number;
    latencyMs: number;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };

  // Only pre-await live web search when query is a riddle, lyrics lookup, or live/freshness fact
  const liveWebRes = await liveWebPromise;

  const contextParts: string[] = [];
  if (localRagContext) contextParts.push(localRagContext);
  if (liveWebRes?.success && liveWebRes.formattedContext) contextParts.push(liveWebRes.formattedContext);
  const sharedDuelContext = contextParts.join("\n\n").trim();

  const groqPromise: Promise<RawDuelSlot | null> = isGroqAvailable()
    ? (async () => {
        const t0 = Date.now();
        try {
          const gRes = await processGroqQuery({
            question: cleanQuestion,
            mode: selectedMode,
            retrievedContext: sharedDuelContext,
            questionIR,
            maxTimeoutMs: 2800,
            signal: duelSignal,
          });
          const cleaned = normalizeCandidateAnswer(gRes.answer);
          if (!cleaned) return null;
          return {
            engine: "GROQ",
            providerDisplay: "GROQ",
            modelUsed: gRes.modelUsed,
            answer: cleaned,
            explanation: gRes.explanation || "",
            category: gRes.category || "FAKTUAL",
            detectedType: gRes.detectedType || "FAKTUAL",
            confidence: gRes.confidence ?? 95,
            latencyMs: Date.now() - t0,
            promptTokens: gRes.promptTokens,
            completionTokens: gRes.completionTokens,
            totalTokens: gRes.totalTokens,
          };
        } catch {
          return null;
        }
      })()
    : Promise.resolve(null);

  const deepSeekPromise: Promise<RawDuelSlot | null> = isBangunWebAvailable()
    ? (async () => {
        const dsRes = await queryBangunWebDeepSeek({
          question: cleanQuestion,
          mode: selectedMode,
          retrievedContext: sharedDuelContext || undefined,
          timeoutMs: 6500,
          maxRetries: 0,
          maxTokens: computeDeepSeekMaxTokens(cleanQuestion, selectedMode, parsedOpts.size >= 2),
          promptVariant: "optimized",
          reasoningEffort: "none",
          signal: duelSignal,
          requestId: duelRequestId,
        });
        let rawAns = dsRes.success ? dsRes.answer : "";
        if ((!rawAns || isGenuineUncertainty(rawAns)) && liveWebRes?.directAnswer) {
          rawAns = liveWebRes.directAnswer;
        }
        if (!rawAns) return null;
        const cleaned = normalizeCandidateAnswer(rawAns);
        if (!cleaned) return null;
        return {
          engine: "DEEPSEEK",
          providerDisplay: "DEEPSEEK V4 FLASH",
          modelUsed: dsRes.model,
          answer: cleaned,
          explanation: dsRes.explanation || "",
          category: dsRes.category || (isRiddleDuel ? "TEBAK-TEBAKAN" : isLyricsDuel ? "TEBAK LIRIK" : "FAKTUAL"),
          detectedType: dsRes.detectedType || (isRiddleDuel ? "TEBAK-TEBAKAN" : isLyricsDuel ? "TEBAK LIRIK" : "FAKTUAL"),
          confidence: typeof dsRes.confidence === "number" ? dsRes.confidence : 95,
          latencyMs: dsRes.latencyMs + (liveWebRes?.latencyMs || 0),
          promptTokens: dsRes.promptTokens,
          completionTokens: dsRes.completionTokens,
          totalTokens: dsRes.totalTokens,
        };
      })()
    : Promise.resolve(null);

  const [groqSlotInitial, deepSeekSlotInitial] = await Promise.all([groqPromise, deepSeekPromise]);

  let slotA: RawDuelSlot | null = groqSlotInitial;
  let slotB: RawDuelSlot | null = deepSeekSlotInitial;

  // Fallback to Gemini Flash if one of Groq / DeepSeek failed, isn't configured,
  // or if both only returned "TIDAK PASTI" (e.g. trick premise where Gemini may give a concrete riddle answer like "Nol").
  const bothUncertain =
    Boolean(slotA && slotB) &&
    isGenuineUncertainty(slotA!.answer) &&
    isGenuineUncertainty(slotB!.answer);

  if ((!slotA || !slotB || bothUncertain) && !duelSignal.aborted) {
    const gemRes = await queryGeminiDuelFallback(cleanQuestion, selectedMode, duelSignal);
    if (gemRes) {
      const cleanedGem = normalizeCandidateAnswer(gemRes.answer);
      if (cleanedGem) {
        const gemSlot: RawDuelSlot = {
          engine: "GEMINI",
          providerDisplay: "GEMINI FLASH",
          modelUsed: gemRes.modelUsed,
          answer: cleanedGem,
          explanation: gemRes.explanation,
          category: gemRes.category,
          detectedType: parsedOpts.size >= 2 ? "PILIHAN GANDA" : "FAKTUAL",
          confidence: gemRes.confidence,
          latencyMs: gemRes.latencyMs,
        };
        if (!slotA) {
          slotA = gemSlot;
        } else if (!slotB) {
          slotB = gemSlot;
        } else if (bothUncertain && !isGenuineUncertainty(cleanedGem)) {
          // Replace slotA with concrete Gemini answer so user can compare concrete vs TIDAK PASTI
          slotA = gemSlot;
        }
      }
    }
  }

  const validSlots = [slotA, slotB].filter((s): s is RawDuelSlot => Boolean(s));
  if (validSlots.length === 0) {
    return res.status(502).json({
      success: false,
      errorType: "EXTERNAL_FAILURE",
      error: "Kedua mesin AI gagal merespons. Coba kirim ulang pertanyaan.",
    });
  }

  // Only 1 engine survived
  if (validSlots.length === 1) {
    const only = validSlots[0];
    const totalLatencyMs = Date.now() - startTime;
    const onlyUncertain = isGenuineUncertainty(only.answer);
    return res.json({
      success: true,
      data: {
        question: rawQuestion,
        answer: onlyUncertain ? "" : only.answer,
        explanation: only.explanation,
        category: only.category,
        mode: selectedMode,
        detectedType: only.detectedType,
        confidence: only.confidence,
        engine: only.engine,
        modelUsed: only.modelUsed,
        providerDisplay: only.providerDisplay,
        latencyMs: totalLatencyMs,
        providerLatencyMs: only.latencyMs,
        promptTokens: only.promptTokens,
        completionTokens: only.completionTokens,
        totalTokens: only.totalTokens,
        timestamp: new Date().toISOString(),
        isTrapQuestion: trapCheck.isTrap,
        trapWarning: trapCheck.warningTitle
          ? `${trapCheck.warningTitle}: ${trapCheck.warningDetail || ""}`.trim()
          : undefined,
        duelMode: true,
        agreed: false,
        consensusStatus: null,
        duelCandidates: [
          {
            id: "A",
            engine: only.engine,
            providerDisplay: only.providerDisplay,
            modelUsed: only.modelUsed,
            answer: only.answer,
            explanation: only.explanation,
            latencyMs: only.latencyMs,
            confidence: only.confidence,
            agreed: false,
            promptTokens: only.promptTokens,
            completionTokens: only.completionTokens,
            totalTokens: only.totalTokens,
          },
        ],
      },
    });
  }

  const candA = validSlots[0];
  const candB = validSlots[1];
  const hasUncertainCand = isGenuineUncertainty(candA.answer) || isGenuineUncertainty(candB.answer);
  const sameNumberWithQuestionNoun = (a: string, b: string, q: string): boolean => {
    const mA = a.trim().match(/^(\d+(?:[.,]\d+)?)(?:\s+([a-zA-Z]+))?$/);
    const mB = b.trim().match(/^(\d+(?:[.,]\d+)?)(?:\s+([a-zA-Z]+))?$/);
    if (!mA || !mB) return false;
    if (mA[1].replace(",", ".") !== mB[1].replace(",", ".")) return false;
    if (mA[2] && mB[2]) return mA[2].toLowerCase() === mB[2].toLowerCase();
    const extraWord = (mA[2] || mB[2] || "").toLowerCase();
    return Boolean(extraWord) && q.toLowerCase().includes(extraWord);
  };
  const agreed =
    !hasUncertainCand &&
    (areQuizAnswersEquivalent(candA.answer, candB.answer) ||
      sameNumberWithQuestionNoun(candA.answer, candB.answer, cleanQuestion));

  const sumDefined = (a?: number, b?: number): number | undefined => {
    if (typeof a === "number" && typeof b === "number") return a + b;
    if (typeof a === "number") return a;
    if (typeof b === "number") return b;
    return undefined;
  };
  const combinedPromptTokens = sumDefined(sumDefined(candA.promptTokens, candB.promptTokens), liveWebRes?.promptTokens);
  const combinedCompletionTokens = sumDefined(sumDefined(candA.completionTokens, candB.completionTokens), liveWebRes?.completionTokens);
  const combinedTotalTokens = sumDefined(sumDefined(candA.totalTokens, candB.totalTokens), liveWebRes?.totalTokens);

  if (agreed) {
    // Pick the richer formatted answer if equivalent (e.g., "B. Merkurius" over "B" or "6 hari" over "6")
    const preferB =
      candB.answer.length > candA.answer.length ||
      (candB.engine === "DEEPSEEK" && candB.answer.length >= candA.answer.length);
    const chosen = preferB ? candB : candA;
    const totalLatencyMs = Date.now() - startTime;
    maybeEnqueueFactCandidate({
      question: cleanQuestion,
      answer: chosen.answer,
      confidence: Math.max(candA.confidence, candB.confidence),
      engine: chosen.engine,
      webSearchResults: liveWebRes?.results,
      consensusAgreed: true,
    });

    return res.json({
      success: true,
      data: {
        question: rawQuestion,
        answer: chosen.answer,
        explanation: chosen.explanation || candA.explanation || candB.explanation,
        category: chosen.category,
        mode: selectedMode,
        detectedType: chosen.detectedType,
        confidence: Math.max(candA.confidence, candB.confidence),
        engine: chosen.engine,
        modelUsed: chosen.modelUsed,
        providerDisplay: `${candA.providerDisplay} + ${candB.providerDisplay}`,
        latencyMs: totalLatencyMs,
        providerLatencyMs: Math.max(candA.latencyMs, candB.latencyMs),
        promptTokens: combinedPromptTokens,
        completionTokens: combinedCompletionTokens,
        totalTokens: combinedTotalTokens,
        timestamp: new Date().toISOString(),
        isTrapQuestion: trapCheck.isTrap,
        trapWarning: trapCheck.warningTitle
          ? `${trapCheck.warningTitle}: ${trapCheck.warningDetail || ""}`.trim()
          : undefined,
        duelMode: true,
        agreed: true,
        consensusStatus: "AGREED",
        consensusProviders: [candA.providerDisplay, candB.providerDisplay],
        ...(liveWebRes?.success && liveWebRes.results.length > 0
          ? { webSearchResults: liveWebRes.results, searchEngineUsed: liveWebRes.searchEngineUsed }
          : {}),
        duelCandidates: [
          {
            id: "A",
            engine: candA.engine,
            providerDisplay: candA.providerDisplay,
            modelUsed: candA.modelUsed,
            answer: candA.answer,
            explanation: candA.explanation,
            latencyMs: candA.latencyMs,
            confidence: candA.confidence,
            agreed: true,
            promptTokens: candA.promptTokens,
            completionTokens: candA.completionTokens,
            totalTokens: candA.totalTokens,
          },
          {
            id: "B",
            engine: candB.engine,
            providerDisplay: candB.providerDisplay,
            modelUsed: candB.modelUsed,
            answer: candB.answer,
            explanation: candB.explanation,
            latencyMs: candB.latencyMs,
            confidence: candB.confidence,
            agreed: true,
            promptTokens: candB.promptTokens,
            completionTokens: candB.completionTokens,
            totalTokens: candB.totalTokens,
          },
        ],
      },
    });
  }

  // Disagreement! Run fast 3rd-Judge Tie-Breaker using any unused engine + Wikipedia context
  const bothFinalUncertain =
    isGenuineUncertainty(candA.answer) && isGenuineUncertainty(candB.answer);
  let consensusStatus: "TIE_BROKEN" | "SPLIT" = "SPLIT";
  let consensusProviders: string[] = [];
  let winnerSlot: RawDuelSlot =
    !isGenuineUncertainty(candA.answer) && isGenuineUncertainty(candB.answer) ? candA : candB;
  let loserSlot: RawDuelSlot = winnerSlot === candA ? candB : candA;
  let judgeProvider: string | undefined = undefined;
  let judgeReason = "";
  let wikiResults: TavilySearchResultItem[] | undefined = undefined;
  let wikiSearchEngineUsed: "WIKIPEDIA" | "NONE" = "NONE";

  if (!bothFinalUncertain) try {
    const wikiRes = await wikiPromise;
    let wikiContext = "";
    if (wikiRes && wikiRes.success && wikiRes.results.length > 0) {
      wikiResults = wikiRes.results;
      wikiSearchEngineUsed = "WIKIPEDIA";
      wikiContext = wikiRes.formattedContext;
    }

    const judgePrompt = `Kamu adalah Juri Independen ke-3 untuk Cerdas Cermat Indonesia.
Dua AI memberikan jawaban berbeda untuk pertanyaan berikut:
Pertanyaan: "${cleanQuestion}"
Kandidat A (${candA.providerDisplay}): "${candA.answer}"
Kandidat B (${candB.providerDisplay}): "${candB.answer}"${wikiContext ? `\n\n${wikiContext}` : ""}

Pilih kandidat mana yang paling akurat secara faktual/matematis ("A" atau "B"), atau "NEITHER" jika keduanya salah. Abaikan kutipan Wikipedia jika topiknya tidak relevan dengan pertanyaan. Kembalikan JSON {"winner":"A|B|NEITHER","bestAnswer":"<jawaban>","reason":"<alasan singkat>"}.`;

    let rawJudge: any = null;
    const judgeAbort = new AbortController();
    const onDuelAbort = () => judgeAbort.abort();
    if (duelSignal.aborted) {
      judgeAbort.abort();
    } else {
      duelSignal.addEventListener("abort", onDuelAbort, { once: true });
    }
    const judgeTasks: Promise<{ parsed: any; provider: string }>[] = [];
    const canUseGeminiJudge =
      Boolean(process.env.GEMINI_API_KEY) &&
      candA.engine !== "GEMINI" &&
      candB.engine !== "GEMINI";

    if (canUseGeminiJudge && !judgeAbort.signal.aborted) {
      judgeTasks.push(
        (async () => {
          const ai = getGenAI();
          const judgeCall = geminiWithTimeout(ai, {
            model: PRIMARY_MODEL,
            contents: [judgePrompt],
            config: {
              temperature: 0.1,
              maxOutputTokens: 160,
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  winner: { type: Type.STRING },
                  bestAnswer: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ["winner", "bestAnswer", "reason"],
              },
            },
          }, 1800, judgeAbort.signal);
          const judgeRes = await judgeCall;
          if (!judgeRes?.text) throw new Error("Empty Gemini judge output");
          return { parsed: JSON.parse(judgeRes.text), provider: "GEMINI FLASH" };
        })()
      );
    }

    const groqClient = getGroqClient();
    if (groqClient && !judgeAbort.signal.aborted) {
      judgeTasks.push(
        (async () => {
          const judgeCompletion = await groqClient.chat.completions.create(
            {
              model: "openai/gpt-oss-120b",
              messages: [{ role: "user", content: judgePrompt }],
              temperature: 0.1,
              max_completion_tokens: 200,
              reasoning_effort: "low",
            } as any,
            { timeout: 1800, maxRetries: 0, signal: judgeAbort.signal }
          );
          const rawText = judgeCompletion?.choices?.[0]?.message?.content || "";
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (!jsonMatch) throw new Error("Empty GPT-OSS judge JSON");
          return { parsed: JSON.parse(jsonMatch[0]), provider: "GPT-OSS 120B" };
        })()
      );
    }

    if (judgeTasks.length > 0) {
      try {
        const fastWinner = await Promise.any(judgeTasks);
        rawJudge = fastWinner.parsed;
        judgeProvider = fastWinner.provider;
      } catch {
        // Keep SPLIT cleanly if all judges fail/timeout
      } finally {
        judgeAbort.abort();
        duelSignal.removeEventListener("abort", onDuelAbort);
      }
    } else {
      duelSignal.removeEventListener("abort", onDuelAbort);
    }

    if (rawJudge && typeof rawJudge === "object" && judgeProvider) {
      const w = String(rawJudge.winner || "").trim().toUpperCase();
      const jBest = String(rawJudge.bestAnswer || "").trim();
      judgeReason = String(rawJudge.reason || "").trim();

      const picksA =
        w === "A" ||
        (jBest.length > 0 &&
          areQuizAnswersEquivalent(jBest, candA.answer) &&
          !areQuizAnswersEquivalent(jBest, candB.answer));
      const picksB =
        w === "B" ||
        (jBest.length > 0 &&
          areQuizAnswersEquivalent(jBest, candB.answer) &&
          !areQuizAnswersEquivalent(jBest, candA.answer));

      if (picksA) {
        consensusStatus = "TIE_BROKEN";
        consensusProviders = [candA.providerDisplay, judgeProvider];
        winnerSlot = candA;
        loserSlot = candB;
      } else if (picksB) {
        consensusStatus = "TIE_BROKEN";
        consensusProviders = [candB.providerDisplay, judgeProvider];
        winnerSlot = candB;
        loserSlot = candA;
      }
    }
  } catch {
    // Keep SPLIT cleanly
  }

  const totalLatencyMs = Date.now() - startTime;
  const winnerId: "A" | "B" = winnerSlot === candA ? "A" : "B";
  const finalPrimaryAnswer = isGenuineUncertainty(winnerSlot.answer) ? "" : winnerSlot.answer;

  return res.json({
    success: true,
    data: {
      question: rawQuestion,
      answer: finalPrimaryAnswer,
      explanation: judgeReason || winnerSlot.explanation || loserSlot.explanation || trapCheck.warningDetail || "",
      category: winnerSlot.category || "FAKTUAL",
      mode: selectedMode,
      detectedType: winnerSlot.detectedType || "FAKTUAL",
      confidence: winnerSlot.confidence,
      engine: winnerSlot.engine,
      modelUsed: winnerSlot.modelUsed,
      providerDisplay: winnerSlot.providerDisplay,
      latencyMs: totalLatencyMs,
      providerLatencyMs: Math.max(candA.latencyMs, candB.latencyMs),
      promptTokens: combinedPromptTokens,
      completionTokens: combinedCompletionTokens,
      totalTokens: combinedTotalTokens,
      timestamp: new Date().toISOString(),
      isTrapQuestion: trapCheck.isTrap,
      trapWarning: trapCheck.warningTitle
        ? `${trapCheck.warningTitle}: ${trapCheck.warningDetail || ""}`.trim()
        : undefined,
      duelMode: true,
      agreed: false,
      consensusStatus,
      consensusProviders,
      alternativeAnswer: loserSlot.answer,
      alternativeProvider: loserSlot.providerDisplay,
      ...(judgeProvider ? { judgeProvider } : {}),
      ...(wikiResults ? { webSearchResults: wikiResults, searchEngineUsed: wikiSearchEngineUsed } : {}),
      duelCandidates: [
        {
          id: "A",
          engine: candA.engine,
          providerDisplay: candA.providerDisplay,
          modelUsed: candA.modelUsed,
          answer: candA.answer,
          explanation: candA.explanation,
          latencyMs: candA.latencyMs,
          confidence: candA.confidence,
          agreed: false,
          isJudgeWinner: consensusStatus === "TIE_BROKEN" && winnerId === "A",
          promptTokens: candA.promptTokens,
          completionTokens: candA.completionTokens,
          totalTokens: candA.totalTokens,
        },
        {
          id: "B",
          engine: candB.engine,
          providerDisplay: candB.providerDisplay,
          modelUsed: candB.modelUsed,
          answer: candB.answer,
          explanation: candB.explanation,
          latencyMs: candB.latencyMs,
          confidence: candB.confidence,
          agreed: false,
          isJudgeWinner: consensusStatus === "TIE_BROKEN" && winnerId === "B",
          promptTokens: candB.promptTokens,
          completionTokens: candB.completionTokens,
          totalTokens: candB.totalTokens,
        },
      ],
    },
  });
});

// ============================================================================
// ERROR FEEDBACK & DIAGNOSTIC ENDPOINTS (Patch #12)
// ============================================================================

// 1. Get all error records
app.get("/api/cerdas-cermat/errors", (_req, res) => {
  const records = getErrorRecords();
  return res.json({
    success: true,
    count: records.length,
    data: records,
  });
});

// 2. Report a wrong answer (Add to error queue)
app.post("/api/cerdas-cermat/errors/report", (req, res) => {
  if (!req.body || typeof req.body !== "object") {
    return res.status(400).json({
      success: false,
      error: "Bad Request: Request body must be a valid JSON object.",
    });
  }

  const parsed = ErrorReportSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "question and aiAnswer are required.";
    return res.status(400).json({
      success: false,
      error: firstIssue,
    });
  }

  const { question, aiAnswer, expectedAnswer, userExpected, route, engine, model, category, parsedQuestion, latencyMs, metadata } = parsed.data;

  try {
    const metaRoute = typeof metadata?.route === "string" ? metadata.route : undefined;
    const record = addErrorRecord({
      question,
      aiAnswer,
      userExpected: userExpected ?? expectedAnswer,
      expectedAnswer: expectedAnswer ?? userExpected,
      route: route ?? metaRoute ?? engine,
      engine,
      model,
      category,
      parsedQuestion: parsedQuestion as any,
      latencyMs,
      userMarkedWrong: true,
      metadata: metadata as any,
    });

    return res.json({
      success: true,
      data: record,
      count: getErrorCount(),
    });
  } catch (err: any) {
    const safeError = err?.message ? sanitizeDiagnosticText(err.message) : "Failed to record error.";
    return res.status(500).json({
      success: false,
      error: safeError,
    });
  }
});

// 3. Mark/update expected answer for an error record
app.post("/api/cerdas-cermat/errors/:id/expected", (req, res) => {
  const idParsed = ErrorRecordIdSchema.safeParse(req.params.id);
  const bodyParsed = ExpectedAnswerSchema.safeParse(req.body);

  if (!idParsed.success || !bodyParsed.success) {
    return res.status(400).json({
      success: false,
      error: "expectedAnswer string is required.",
    });
  }

  const updated = markExpectedAnswer(idParsed.data, bodyParsed.data.expectedAnswer);
  if (!updated) {
    return res.status(404).json({
      success: false,
      error: "Error record not found.",
    });
  }

  return res.json({
    success: true,
    message: "Expected answer updated successfully.",
  });
});

// 4. Delete single error record
app.delete("/api/cerdas-cermat/errors/:id", (req, res) => {
  const { id } = req.params;
  const removed = removeErrorRecord(id);
  return res.json({
    success: removed,
    count: getErrorCount(),
  });
});

// 5. Clear all error records
app.delete("/api/cerdas-cermat/errors", (_req, res) => {
  clearErrorRecords();
  return res.json({
    success: true,
    count: 0,
  });
});

// 5b. Pillar 5 — Auto-Curation FactBank Candidate Queue (PIN-protected via app.use("/api/cerdas-cermat"))
app.get("/api/cerdas-cermat/curation/candidates", (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  return res.json({
    success: true,
    data: {
      candidates: listFactCandidates(),
      stats: knowledgeGraphStore.getStats(),
    },
  });
});

app.post("/api/cerdas-cermat/curation/candidates/:id/approve", async (req, res) => {
  const idParsed = FactCandidateIdSchema.safeParse(req.params.id);
  const bodyParsed = ApproveFactCandidateSchema.safeParse(req.body || {});
  if (!idParsed.success || !bodyParsed.success) {
    return res.status(400).json({
      success: false,
      error: "Payload persetujuan kandidat tidak valid.",
    });
  }
  try {
    const promoted = await approveFactCandidate(idParsed.data, bodyParsed.data);
    if (!promoted) {
      return res.status(404).json({
        success: false,
        error: "Kandidat tidak ditemukan atau sudah diproses.",
      });
    }
    return res.json({
      success: true,
      data: {
        record: promoted,
        stats: knowledgeGraphStore.getStats(),
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: "Gagal menyimpan fakta terkurasi.",
    });
  }
});

app.delete("/api/cerdas-cermat/curation/candidates/:id", (req, res) => {
  const idParsed = FactCandidateIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    return res.status(400).json({
      success: false,
      error: "ID kandidat tidak valid.",
    });
  }
  const removed = removeFactCandidate(idParsed.data);
  return res.json({
    success: removed,
    data: { stats: knowledgeGraphStore.getStats() },
  });
});

// 6. Export plain-text standardized report [CCR_ERROR_REPORT_V1] for ChatGPT
app.get("/api/cerdas-cermat/errors/export", (_req, res) => {
  const reportText = exportErrorReport();
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  return res.send(reportText);
});

// 7. AI-Assisted Root Cause Diagnosis via Google AI (gemini-3.8-flash)
app.post("/api/cerdas-cermat/errors/analyze", async (_req, res) => {
  try {
    const analysis = await analyzeErrorsWithGemini(undefined, getGenAI);
    return res.json({
      success: true,
      data: analysis,
    });
  } catch (err: any) {
    console.error("[ERROR ANALYZE ENDPOINT] Analysis failed:", err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Failed to analyze error queue with Google AI.",
    });
  }
});

// 8. Deterministic Real-World Failure Diagnosis (Checkpoint #35.1 Hardened)
app.post("/api/cerdas-cermat/errors/diagnose", (req, res) => {
  if (!req.body || typeof req.body !== "object") {
    return res.status(400).json({
      success: false,
      error: "Bad Request: Request body must be a valid JSON object.",
    });
  }

  try {
    const diagnosis = diagnoseRealWorldFailure(req.body);
    return res.json({
      success: true,
      data: diagnosis,
    });
  } catch (err: any) {
    const safeError = err?.message ? sanitizeDiagnosticText(err.message) : "Failed to diagnose real-world failure.";
    return res.status(500).json({
      success: false,
      error: safeError,
    });
  }
});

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

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });
    // Vite 6 middlewareMode with hmr:false still injects /@vite/client with
    // hmrPort=24678 and calls transport.connect(...), which throws
    // "Error: WebSocket closed without opened." when no WS server is attached.
    app.get("/@vite/client", async (_req, res, next) => {
      try {
        const result = await vite.transformRequest("/@vite/client");
        if (!result) return next();
        const patched = result.code
          .replace(
            "transport.connect(createHMRHandler(handleMessage));",
            "/* HMR disabled: skip WebSocket connection */",
          )
          .replace(
            'throw new Error("send was called before connect");',
            "return;",
          )
          .replace(
            'throw new Error("invoke was called before connect");',
            "return;",
          );
        res.setHeader("Cache-Control", "no-store");
        res.type("application/javascript").send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    // Round18 cache headers: hashed Vite assets are immutable for a year;
    // index.html must never be cached so a fresh publish is picked up at once.
    app.use("/assets", express.static(path.join(distPath, "assets"), {
      maxAge: "1y", immutable: true,
      setHeaders: (res) => res.setHeader("Cache-Control", "public, max-age=31536000, immutable"),
    }));
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("index.html")) res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      },
    }));
    app.get("*", (_req, res) => {
      res.set("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[CERDAS CERMAT AI] Server running on http://0.0.0.0:${PORT}`);
    // Warm the local solver pipeline (JIT + lazy indexes) so the first
    // real question after a cold start does not pay the ~10x cold cost.
    // Local-only probes: zero external calls, zero token spend.
    void (async () => {
      const probes = [
        "Ibu kota negara Jepang adalah kota apa?",
        "Berapakah 15% dari 2400?",
        "Planet terdekat dari Matahari adalah planet apa?",
        "Sungai terpanjang di Pulau Kalimantan adalah sungai apa?",
        "Siapa Ketua Mahkamah Agung RI saat ini?",
        "Apa nama stadion kandang klub sepak bola xzq99 warm probe?",
      ];
      for (const q of probes) {
        try {
          await tryLocalCerdasCermatFast(q, "AUTO");
        } catch {
          // Warm-up is best-effort only.
        }
      }
    })();
  });
}

startServer();
