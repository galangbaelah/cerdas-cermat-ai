import { recordHandledCatch } from "../../shared/catchTelemetry";
import type { Express, Request, Response } from "express";
import { Type } from "@google/genai";
import {
  processCerdasCermatQuery,
  consumePreFiredVerification,
  classifyGeminiError,
  GeminiErrorType,
  PRIMARY_MODEL,
  FALLBACK_MODELS,
} from "../aiEngine";
import { processGroqQuery, isGroqAvailable, getGroqClient, GROQ_PRIMARY_MODEL, GROQ_FALLBACK_MODELS } from "../groqEngine";
import { maybeEnqueueFactCandidate } from "../factCurationQueue";
import { isTavilyAvailable, isFreshnessQuery, type TavilySearchResultItem } from "../tavilySearch";
import { executeWikiSearch, shouldAttemptWikiLookup } from "../wikiSearch";
import { searchWebForUnseenRiddle, searchWebContextForQuery } from "../riddleWebSearch";
import { retrieveLocalContext } from "../localRAG";
import { isRiddleQuestion } from "../autoRouter";
import {
  queryBangunWebDeepSeek,
  isBangunWebAvailable,
  getBangunWebConfig,
  computeDeepSeekMaxTokens,
  getBangunWebTokensForRequest,
} from "../bangunWebEngine";
import { areQuizAnswersEquivalent } from "../smartDifficultyRouter";
import { resolveVerifyOutcome, verifyProviderFor } from "../selectiveVerify";
import { normalizeDiscordInput } from "../inputNormalizer";
import { detectChatChallenge } from "../chatChallengeDetector";
import { parseUniversalQuestionIR } from "../universalQuestionParser";
import {
  parseOptionsFromQuestion,
  normalizeMultipleChoiceAnswer,
  sanitizeFinalAnswer,
  isGenuineUncertainty,
} from "../quizUtils";
import { detectTrapQuestion } from "../trapDetector";
import { enforceRequestedTargetUnit } from "../../src/utils/questionTargetGuard";
import { validateQueryInput } from "../requestGuards";
import {
  parseImageData,
  getGenAI,
  clientDisconnectSignal,
  rejectInvalid,
  geminiWithTimeout,
} from "../serverHelpers";

// Ensure unused helper imports do not break strict readers if referenced only in conditional blocks
void Type;
void GROQ_PRIMARY_MODEL;
void GROQ_FALLBACK_MODELS;
void isTavilyAvailable;
void isFreshnessQuery;
void searchWebForUnseenRiddle;
void searchWebContextForQuery;
void retrieveLocalContext;
void isRiddleQuestion;
void getBangunWebConfig;
void computeDeepSeekMaxTokens;
void getBangunWebTokensForRequest;
void normalizeDiscordInput;
void detectChatChallenge;
void parseUniversalQuestionIR;
void parseOptionsFromQuestion;
void normalizeMultipleChoiceAnswer;
void detectTrapQuestion;
void enforceRequestedTargetUnit;
void PRIMARY_MODEL;
void FALLBACK_MODELS;
void geminiWithTimeout;
void getGenAI;
void processGroqQuery;
void areQuizAnswersEquivalent;
void resolveVerifyOutcome;
void verifyProviderFor;
void sanitizeFinalAnswer;
void isGenuineUncertainty;
void executeWikiSearch;
void shouldAttemptWikiLookup;
void consumePreFiredVerification;
void queryBangunWebDeepSeek;
void isBangunWebAvailable;
void isGroqAvailable;
void (undefined as unknown as TavilySearchResultItem);

export async function handleVerifyRoute(
  req: Request,
  res: Response,
  verifySignal: AbortSignal
): Promise<unknown> {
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
  // verifySignal supplied by thin mount in server.ts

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
        } catch (err) { recordHandledCatch("server.routes.answerRoutes.1", err); }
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
        } catch (err) { recordHandledCatch("server.routes.answerRoutes.2", err); }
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
}

export function registerAnswerRoutes(app: Express): void {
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
}
