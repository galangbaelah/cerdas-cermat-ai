import { recordHandledCatch } from "../../shared/catchTelemetry";
import type { Express } from "express";
import crypto from "crypto";
import { Type } from "@google/genai";
import {
  PRIMARY_MODEL,
  FALLBACK_MODELS,
  processCerdasCermatQuery,
  tryLocalCerdasCermatFast,
  classifyGeminiError,
} from "../aiEngine";
import { maybeEnqueueFactCandidate } from "../factCurationQueue";
import { processGroqQuery, isGroqAvailable, getGroqClient, GROQ_PRIMARY_MODEL, GROQ_FALLBACK_MODELS } from "../groqEngine";
import { isFreshnessQuery, type TavilySearchResultItem } from "../tavilySearch";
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

void getGroqClient;
void GROQ_PRIMARY_MODEL;
void GROQ_FALLBACK_MODELS;
void getBangunWebConfig;
void (undefined as unknown as TavilySearchResultItem);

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
    } catch (err) { recordHandledCatch("server.routes.duelRoutes.1", err); }
  }
  return null;
}


export function registerDuelRoutes(app: Express): void {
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
  } catch (err) { recordHandledCatch("server.routes.duelRoutes.2", err); }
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
      } catch (err) { recordHandledCatch("server.routes.duelRoutes.3", err); } finally {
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
  } catch (err) { recordHandledCatch("server.routes.duelRoutes.4", err); }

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

}
