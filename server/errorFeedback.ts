/**
 * CERDAS CERMAT AI — ERROR FEEDBACK & DIAGNOSTIC QUEUE SYSTEM
 * Location: server/errorFeedback.ts
 *
 * Diagnostic-only error collection and AI-assisted root-cause analysis:
 * - Records questions marked as wrong by human users in real Discord matches
 * - Stores { question, aiAnswer, userExpected, timestamp, category, route, verifierStatus }
 * - Diagnostic data only: NEVER modifies production code/solvers/prompts automatically
 * - Classifies failures into:
 *   ACTUAL_WRONG | FALSE_POSITIVE | FORMAT_ONLY | SEMANTIC_EQUIVALENT |
 *   INSUFFICIENT_CONTEXT | KNOWLEDGE_GAP | ROUTING_ERROR | PARSER_ERROR |
 *   TEMPORAL_ERROR | RIDDLE_ERROR | TRANSLATION_ERROR
 * - Persists queue to survive server reloads
 * - Exports plain-text report in [CCR_ERROR_REPORT_V1] format
 */

import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { ParsedQuestion } from "./questionUnderstanding";
import { verifyAnswer, SemanticVerificationResult } from "./semanticVerifier";
import { classifyTemporal, getReferenceDate } from "./temporalEngine";
import { analyzeTranslationQuery } from "./semanticTranslation";
import { detectRiddle } from "./riddleEngine";

export type DiagnosticClassification =
  | "ACTUAL_WRONG"
  | "FALSE_POSITIVE"
  | "FORMAT_ONLY"
  | "SEMANTIC_EQUIVALENT"
  | "INSUFFICIENT_CONTEXT"
  | "KNOWLEDGE_GAP"
  | "ROUTING_ERROR"
  | "PARSER_ERROR"
  | "TEMPORAL_ERROR"
  | "RIDDLE_ERROR"
  | "TRANSLATION_ERROR";

export type RealWorldFailureCategory =
  | "WRONG_FACT"
  | "WRONG_ENTITY"
  | "WRONG_INTENT"
  | "TYPE_MISMATCH"
  | "FALSE_AMBIGUITY"
  | "FALSE_UNCERTAINTY"
  | "HALLUCINATION"
  | "CONTEXT_ERROR"
  | "ROUTING_ERROR"
  | "LATENCY_ERROR"
  | "PROVIDER_FAILURE"
  | "UNKNOWN";

export interface RealWorldFailureInput {
  question: string;
  aiAnswer: string;
  expectedAnswer?: string;
  engine?: string;
  latencyMs?: number;
  contractStatus?: string;
  knowledgeGapStatus?: string;
  context?: string | string[];
  reportedReason?: string;
  isAmbiguous?: boolean;
  metadata?: Record<string, unknown>;
}

export interface RealWorldFailureDiagnosis {
  category: RealWorldFailureCategory;
  rootCause: string;
  recommendedFix: string;
  sanitizedQuestion: string;
  sanitizedAnswer: string;
  reproductionRecipe: {
    question: string;
    expectedAnswer?: string;
    context?: string | string[];
    enginePath: string;
  };
  severity: "LOW" | "MEDIUM" | "HIGH";
}

/**
 * Strips sensitive API keys, authorization tokens, secrets, and private credentials.
 * Handles credentials across raw text, URLs, JSON keys, stack traces, and error objects.
 * Preserves general domain text and emails unless associated with auth credentials.
 */
export function sanitizeDiagnosticText(text: string): string {
  if (!text || typeof text !== "string") return "";
  let clean = text;

  // 1. Google AI Studio / Gemini API Keys (AIza...)
  clean = clean.replace(/AIza[0-9A-Za-z\-_]{20,}/g, "[REDACTED_GEMINI_KEY]");

  // 2. Groq API Keys (gsk_...)
  clean = clean.replace(/gsk_[0-9A-Za-z\-_]{20,}/g, "[REDACTED_GROQ_KEY]");

  // 3. OpenAI & Anthropic API Keys (sk-..., sk-proj-..., sk-ant-...)
  clean = clean.replace(/(?:sk-proj-|sk-ant-|sk-)[0-9A-Za-z\-_]{20,}/g, "[REDACTED_API_KEY]");

  // 4. Google OAuth 2.0 Access Tokens (ya29....)
  clean = clean.replace(/ya29\.[0-9A-Za-z\-_]+/g, "[REDACTED_OAUTH_TOKEN]");

  // 5. JWT Tokens (eyJ...)
  clean = clean.replace(/eyJ[A-Za-z0-9\-_]{10,}\.eyJ[A-Za-z0-9\-_]{10,}\.[A-Za-z0-9\-_]+/g, "[REDACTED_JWT_TOKEN]");

  // 6. Explicit Authorization / Header format (Bearer, Basic, Token)
  clean = clean.replace(/(?:authorization|auth)\s*:\s*(?:bearer|basic|token)\s+[A-Za-z0-9\-_.~+/=]{10,}/gi, "Authorization: Bearer [REDACTED_TOKEN]");
  clean = clean.replace(/(?:x-api-key|x-goog-api-key)\s*:\s*[A-Za-z0-9\-_.~+/=]{10,}/gi, "X-API-KEY: [REDACTED_API_KEY]");
  clean = clean.replace(/bearer\s+[A-Za-z0-9\-_.~+/=]{15,}/gi, "Bearer [REDACTED_TOKEN]");

  // 7. URL Query Parameters (?key=..., &apiKey=..., &token=...)
  clean = clean.replace(/([?&](?:api[_-]?key|key|token|access[_-]?token|auth|secret)=)([^&\s"']+)/gi, "$1[REDACTED]");

  // 8. Key-Value patterns in JSON, YAML, stack traces, configs with case-insensitivity
  clean = clean.replace(
    /((?:["']?(?:api[_-]?key|access[_-]?token|auth[_-]?token|secret[_-]?key|client[_-]?secret|password|passwd|private[_-]?key)["']?)\s*[:=]\s*["']?)([^"',\s\}]{6,})(["']?)/gi,
    "$1[REDACTED]$3"
  );

  return clean;
}

/**
 * Recursively sanitizes any structured data (objects, arrays, strings)
 * protecting nested metadata, context, and error payloads.
 */
export function sanitizeDiagnosticValue(value: unknown): unknown {
  if (typeof value === "string") {
    return sanitizeDiagnosticText(value);
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeDiagnosticValue);
  }
  if (value && typeof value === "object") {
    const cleanObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const lowerKey = k.toLowerCase();
      if (
        /^(api[_-]?key|token|access[_-]?token|secret|password|passwd|auth|authorization|private[_-]?key|credentials?)$/i.test(
          lowerKey
        )
      ) {
        cleanObj[k] = "[REDACTED]";
      } else {
        cleanObj[k] = sanitizeDiagnosticValue(v);
      }
    }
    return cleanObj;
  }
  return value;
}

export interface ErrorRecord {
  id: string;
  timestamp: string;
  question: string;
  aiAnswer: string;
  userExpected?: string;
  expectedAnswer?: string; // backwards compatibility alias
  category?: string;
  route?: string;
  verifierStatus?: string;
  engine?: string;
  model?: string;
  parsedQuestion?: ParsedQuestion;
  latencyMs?: number;
  userMarkedWrong: boolean;
  classification?: DiagnosticClassification;
  failureCategory?: RealWorldFailureCategory;
  metadata?: {
    options?: unknown[];
    mode?: string;
    route?: string;
    [key: string]: unknown;
  };
}

export interface ErrorReportErrorItem {
  id: string;
  classification: DiagnosticClassification | string;
  actualWrong: boolean;
  rootCause: string;
  recommendedFix: string;
  affectedArea: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  needsPatch: boolean;
}

export interface ErrorReportClusterItem {
  name: string;
  count: number;
  rootCause: string;
  recommendedPatch: string;
}

export interface ErrorReportNextPatch {
  suggestedNumber: number;
  title: string;
  scope: string;
  files: string[];
  tests: string[];
}

export interface ErrorReportAnalysis {
  summary: string;
  errors: ErrorReportErrorItem[];
  clusters: ErrorReportClusterItem[];
  nextPatch: ErrorReportNextPatch;
}

import { getPersistentDataDir, resolveSafeDataPath } from "./dataDir";

function getErrorQueueFile(): string {
  return resolveSafeDataPath("error_queue.json");
}

// In-memory cache
let errorQueue: ErrorRecord[] = [];
let isInitialized = false;

function ensureDataDir(): void {
  try {
    getPersistentDataDir();
  } catch (err) {
    console.warn("[ERROR FEEDBACK] Failed to create data dir:", err);
  }
}

function loadFromStorage(): void {
  ensureDataDir();
  try {
    const file = getErrorQueueFile();
    if (fs.existsSync(file)) {
      const raw = fs.readFileSync(file, "utf-8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        errorQueue = parsed;
      }
    }
  } catch (err) {
    console.warn("[ERROR FEEDBACK] Failed to load error queue from storage:", err);
  }
  isInitialized = true;
}

function saveToStorage(): void {
  ensureDataDir();
  try {
    const file = getErrorQueueFile();
    const tmp = `${file}.tmp.${process.pid}.${Date.now()}`;
    fs.writeFileSync(tmp, JSON.stringify(errorQueue, null, 2), "utf-8");
    fs.renameSync(tmp, file);
  } catch (err) {
    console.warn("[ERROR FEEDBACK] Failed to persist error queue:", err);
  }
}

export function reloadErrorQueue(): void {
  errorQueue = [];
  isInitialized = false;
  loadFromStorage();
}

export function importErrorRecords(
  items: ErrorRecord[],
  strategy: "merge" | "replace" = "merge"
): { imported: number; total: number } {
  ensureInit();
  const valid = items.filter(
    (r) => r && typeof r.id === "string" && typeof r.question === "string" && typeof r.aiAnswer === "string"
  );
  const map = new Map<string, ErrorRecord>();
  if (strategy === "merge") {
    for (const existing of errorQueue) map.set(existing.id, existing);
  }
  for (const item of valid) map.set(item.id, item);
  errorQueue = Array.from(map.values());
  saveToStorage();
  return { imported: valid.length, total: errorQueue.length };
}

function ensureInit(): void {
  if (!isInitialized) {
    loadFromStorage();
  }
}

/**
 * Deterministically classifies an error record using the Semantic Verifier and domain context.
 */
export function classifyDiagnosticRecord(record: ErrorRecord): ErrorReportErrorItem {
  const expected = record.userExpected || record.expectedAnswer;
  const verifierRes = verifyAnswer({
    question: record.question,
    answer: record.aiAnswer,
    expected,
    parsedQuestion: record.parsedQuestion,
    category: record.category,
  });

  let classification: DiagnosticClassification = "ACTUAL_WRONG";
  let actualWrong = true;
  let rootCause = verifierRes.reason || "Discrepancy detected";
  let recommendedFix = "Review reasoning pipeline";
  let affectedArea = "server/aiEngine.ts";
  let severity: "LOW" | "MEDIUM" | "HIGH" = "MEDIUM";
  let needsPatch = true;

  if (verifierRes.status === "EXACT") {
    classification = "FALSE_POSITIVE";
    actualWrong = false;
    rootCause = "Answer exactly matches expected answer; user report is a false positive.";
    recommendedFix = "None required (Answer is valid)";
    severity = "LOW";
    needsPatch = false;
  } else if (verifierRes.status === "FORMAT_EQUIVALENT") {
    classification = "FORMAT_ONLY";
    actualWrong = false;
    rootCause = "Answer is format equivalent (e.g. option letter vs text or casing/punctuation).";
    recommendedFix = "Add format normalization if strict format is desired";
    severity = "LOW";
    needsPatch = false;
  } else if (verifierRes.status === "SEMANTIC_EQUIVALENT") {
    classification = "SEMANTIC_EQUIVALENT";
    actualWrong = false;
    rootCause = "Answer has equivalent semantic meaning to expected answer.";
    recommendedFix = "Preserve answer via semantic verifier";
    severity = "LOW";
    needsPatch = false;
  } else if (verifierRes.status === "UNKNOWN" && (!expected || expected === record.aiAnswer)) {
    classification = "INSUFFICIENT_CONTEXT";
    actualWrong = false;
    rootCause = "Insufficient question context or ambiguous query intent.";
    recommendedFix = "Request clarification or provide more specific options";
    severity = "LOW";
    needsPatch = false;
  } else {
    // CONFLICT or actual failure
    actualWrong = true;
    severity = "HIGH";
    needsPatch = true;

    const q = record.question;
    const tempAnalysis = classifyTemporal(q, getReferenceDate());
    const transCheck = analyzeTranslationQuery(q);
    const riddleCheck = detectRiddle(q);

    if (tempAnalysis.isFutureUnresolved || tempAnalysis.isTimeSensitive || tempAnalysis.category === "TEMPORAL_FUTURE_UNRESOLVED") {
      classification = "TEMPORAL_ERROR";
      rootCause = "Temporal freshness error or unresolved future event.";
      recommendedFix = "Apply temporalEngine isolation";
      affectedArea = "server/temporalEngine.ts";
    } else if (transCheck && transCheck.isTranslation) {
      classification = "TRANSLATION_ERROR";
      rootCause = "Translation direction or polysemic lexical sense error.";
      recommendedFix = "Improve semanticTranslation lexicon";
      affectedArea = "server/semanticTranslation.ts";
    } else if (riddleCheck.isRiddle || record.category === "TEBAK-TEBAKAN") {
      classification = "RIDDLE_ERROR";
      rootCause = "Riddle figurative clue misinterpretation.";
      recommendedFix = "Update riddleEngine pattern matching";
      affectedArea = "server/riddleEngine.ts";
    } else if (record.parsedQuestion?.intent === "MATH" || record.category === "MATEMATIKA") {
      classification = "ACTUAL_WRONG";
      rootCause = "Mathematical evaluation mismatch.";
      recommendedFix = "Inspect localMath solver";
      affectedArea = "server/localMath.ts";
    } else if (record.engine === "GROQ" && record.category === "SEJARAH INDONESIA") {
      classification = "ROUTING_ERROR";
      rootCause = "Question should have been routed to local option or knowledge engine.";
      recommendedFix = "Refine autoRouter heuristics";
      affectedArea = "server/autoRouter.ts";
    } else if (record.parsedQuestion && record.parsedQuestion.confidence < 0.5) {
      classification = "PARSER_ERROR";
      rootCause = "Human question parsing error.";
      recommendedFix = "Refine questionUnderstanding rules";
      affectedArea = "server/questionUnderstanding.ts";
    } else {
      classification = "KNOWLEDGE_GAP";
      rootCause = "Fact not present in local Knowledge Graph or model hallucination.";
      recommendedFix = "Expand Knowledge Graph or curriculum data";
      affectedArea = "server/knowledgeEngine.ts";
    }
  }

  return {
    id: record.id,
    classification,
    actualWrong,
    rootCause,
    recommendedFix,
    affectedArea,
    severity,
    needsPatch,
  };
}

function isUnambiguousFactualQuery(question: string): boolean {
  const q = question.trim().toLowerCase();
  return (
    /siapa presiden pertama (ri|republik indonesia)/i.test(q) ||
    /apa ibu kota jerman/i.test(q) ||
    /siapa penemu dinamit/i.test(q) ||
    /apa rumus kimia air/i.test(q) ||
    /apa ibu kota negara jepang/i.test(q) ||
    /siapa proklamator indonesia/i.test(q) ||
    /berapa jumlah provinsi di indonesia/i.test(q) ||
    /berapa hari dalam satu minggu/i.test(q)
  );
}

function isVerifiableCertainFact(question: string): boolean {
  const q = question.trim().toLowerCase();
  return (
    /berapa\s+\d+\s*[\+\-\*\/]\s*\d+/i.test(q) ||
    /apa rumus kimia air/i.test(q) ||
    /siapa presiden pertama republik indonesia/i.test(q) ||
    /apa ibu kota negara jepang/i.test(q) ||
    /berapa hari dalam seminggu/i.test(q) ||
    /matahari terbit dari sebelah/i.test(q) ||
    /apakah bumi bulat/i.test(q)
  );
}

function isDeterministicArithmetic(question: string): boolean {
  const q = question.trim().toLowerCase();
  return /berapa\s+\d+\s*[\+\-\*\/]\s*\d+/i.test(q) || /hitung\s+\d+\s*[\+\-\*\/]\s*\d+/i.test(q);
}

/**
 * Deterministic, lightweight real-world failure diagnosis.
 * Categorizes failure into one of 12 standard failure classes with zero LLM overhead.
 */
export function diagnoseRealWorldFailure(input: RealWorldFailureInput): RealWorldFailureDiagnosis {
  const rawQ = input.question || "";
  const rawAns = input.aiAnswer || "";
  const sanitizedQ = sanitizeDiagnosticText(rawQ);
  const sanitizedAns = sanitizeDiagnosticText(rawAns);
  const expectedAns = input.expectedAnswer ? sanitizeDiagnosticText(input.expectedAnswer) : undefined;
  const engine = (input.engine || "").toUpperCase();
  const latency = typeof input.latencyMs === "number" ? input.latencyMs : undefined;
  const reason = (input.reportedReason || "").toLowerCase();
  const gapStatus = input.knowledgeGapStatus || "";
  const contractStatus = input.contractStatus || "";

  let category: RealWorldFailureCategory = "UNKNOWN";
  let rootCause = "Penyebab kegagalan belum dapat ditentukan secara spesifik.";
  let recommendedFix = "Lakukan investigasi manual pada log eksekusi query.";
  let severity: "LOW" | "MEDIUM" | "HIGH" = "MEDIUM";

  // 1. PROVIDER_FAILURE
  if (
    gapStatus === "EXTERNAL_FAILURE" ||
    /layanan ai sedang mengalami gangguan|quota exceeded|rate limit|terjadi kesalahan pada layanan ai|econnrefused|fetch failed|simulateapifailure|provider failure/i.test(
      sanitizedAns
    ) ||
    /provider|quota|rate limit|503|429|econnrefused|timeout api|api_failure/i.test(reason)
  ) {
    category = "PROVIDER_FAILURE";
    rootCause = "Provider eksternal mengalami gangguan jaringan, kuota habis, atau rate limit.";
    recommendedFix = "Gunakan graceful fallback lokal dan penanganan retry dengan exponential backoff.";
    severity = "HIGH";
  }
  // 2. LATENCY_ERROR
  else if (
    (engine === "LOCAL" && latency !== undefined && latency > 500) ||
    (latency !== undefined && latency > 8000) ||
    /latency|sla|timeout|terlalu lama/i.test(reason)
  ) {
    category = "LATENCY_ERROR";
    rootCause = `Latensi eksekusi (${latency !== undefined ? `${latency}ms` : "melebihi batas"}) menyimpang signifikan dari target SLA.`;
    recommendedFix = "Optimasi jalur evaluasi engine atau gunakan fast-path caching.";
    severity = "MEDIUM";
  }
  // 3. FALSE_AMBIGUITY
  else if (
    (gapStatus === "AMBIGUOUS" || /ambigu|butuh konteks|mohon spesifikkan/i.test(sanitizedAns)) &&
    isUnambiguousFactualQuery(sanitizedQ)
  ) {
    category = "FALSE_AMBIGUITY";
    rootCause = "Pertanyaan faktual yang jelas salah diklasifikasikan sebagai pertanyaan ambigu.";
    recommendedFix = "Kalibrasi ambiguityEngine agar tidak menandai query faktual baku sebagai ambigu.";
    severity = "HIGH";
  }
  // 4. FALSE_UNCERTAINTY
  else if (
    (gapStatus === "INSUFFICIENT_EVIDENCE" || /tidak pasti/i.test(sanitizedAns)) &&
    isVerifiableCertainFact(sanitizedQ)
  ) {
    category = "FALSE_UNCERTAINTY";
    rootCause = "Sistem menjawab TIDAK PASTI padahal fakta dapat diverifikasi dari basis pengetahuan.";
    recommendedFix = "Perluas cakupan localGeneralKnowledge atau perbaiki heuristik bukti pada reasoningPlanner.";
    severity = "HIGH";
  }
  // 5. ROUTING_ERROR
  else if (
    (isDeterministicArithmetic(sanitizedQ) && (engine === "GROQ" || engine === "GEMINI")) ||
    /routing|salah engine|salah rute/i.test(reason)
  ) {
    category = "ROUTING_ERROR";
    rootCause = `Pertanyaan deterministik salah diarahkan ke engine ${engine || "eksternal"}.`;
    recommendedFix = "Perbaiki heuristik routing autoRouter agar memprioritaskan fast-path lokal.";
    severity = "MEDIUM";
  }
  // 6. CONTEXT_ERROR
  else if (
    (input.context &&
      (Array.isArray(input.context) ? input.context.length > 0 : String(input.context).trim().length > 0)) &&
    (/konteks|anteseden|rujukan salah|anaphora|misbind/i.test(reason) ||
      /\b(dia|ia|beliau|mereka|itu)\b/i.test(sanitizedQ.toLowerCase()))
  ) {
    category = "CONTEXT_ERROR";
    rootCause = "Resolusi konteks atau anaphora mengaitkan entitas anteseden yang tidak sesuai.";
    recommendedFix = "Perbaiki conversationContext dan entityResolver untuk penanganan referen multi-turn.";
    severity = "HIGH";
  }
  // 7. TYPE_MISMATCH
  else if (
    contractStatus === "TYPE_MISMATCH" ||
    /tipe|format|bukan angka|bukan tahun|bukan nama|type mismatch/i.test(reason)
  ) {
    category = "TYPE_MISMATCH";
    rootCause = "Jawaban tidak memenuhi kontrak tipe semantik pertanyaan (misal: angka, tahun, ya/tidak).";
    recommendedFix = "Periksa answerVerifier dan universalQuestionParser untuk sinkronisasi tipe target.";
    severity = "HIGH";
  }
  // 8. WRONG_INTENT
  else if (
    /intent|tebak-tebakan|riddle|metafora|figuratif|maksud salah/i.test(reason)
  ) {
    category = "WRONG_INTENT";
    rootCause = "Maksud dan gaya pertanyaan (misal: teka-teki figuratif vs fakta harfiah) disalahartikan.";
    recommendedFix = "Perbaiki deteksi intent pada questionUnderstanding dan riddleEngine.";
    severity = "HIGH";
  }
  // 9. WRONG_ENTITY
  else if (
    /entitas salah|tokoh salah|negara salah|bukan dia|wrong entity/i.test(reason) ||
    (/presiden.*indonesia/i.test(sanitizedQ) && /washington|lincoln|putin|biden/i.test(sanitizedAns))
  ) {
    category = "WRONG_ENTITY";
    rootCause = "Entitas target yang dipilih salah meskipun kategori tipe jawaban sesuai.";
    recommendedFix = "Tingkatkan ketepatan relasi entitas pada Knowledge Graph dan relationalTargetClassifier.";
    severity = "HIGH";
  }
  // 10. HALLUCINATION
  else if (
    /halusinasi|fakta fiktif|mengarang|tidak ada referensi/i.test(reason) ||
    /karangan|fiktif/i.test(sanitizedAns)
  ) {
    category = "HALLUCINATION";
    rootCause = "Jawaban memuat klaim atau fakta buatan yang tidak didukung bukti nyata.";
    recommendedFix = "Perketat filter grounding verifikasi fakta dan batasi over-generasi.";
    severity = "HIGH";
  }
  // 11. WRONG_FACT
  else if (
    expectedAns &&
    expectedAns.trim().toLowerCase() !== sanitizedAns.trim().toLowerCase()
  ) {
    category = "WRONG_FACT";
    rootCause = `Jawaban faktual salah: Dihasilkan "${sanitizedAns}", diharapkan "${expectedAns}".`;
    recommendedFix = "Perbarui repositori fakta lokal atau koreksi pemahaman target fakta.";
    severity = "HIGH";
  }

  const sanitizedContext = input.context !== undefined ? sanitizeDiagnosticValue(input.context) : undefined;

  return {
    category,
    rootCause,
    recommendedFix,
    sanitizedQuestion: sanitizedQ,
    sanitizedAnswer: sanitizedAns,
    reproductionRecipe: {
      question: sanitizedQ,
      expectedAnswer: expectedAns,
      context: sanitizedContext as any,
      enginePath: engine || "AUTO",
    },
    severity,
  };
}

/**
 * Adds a new error record to the queue.
 * Does NOT immediately classify it as an actual engine failure.
 * Runs semanticVerifier to record initial verifier status.
 */
export function addErrorRecord(
  record: Omit<ErrorRecord, "id" | "timestamp"> & Partial<Pick<ErrorRecord, "id" | "timestamp">>
): ErrorRecord {
  ensureInit();

  const sanitizedQuestion = sanitizeDiagnosticText(record.question);
  const sanitizedAiAnswer = sanitizeDiagnosticText(record.aiAnswer);
  const rawExpected = record.userExpected || record.expectedAnswer;
  const userExpected = rawExpected ? sanitizeDiagnosticText(rawExpected) : undefined;
  const rawRoute = record.route || record.metadata?.route || record.engine || "UNKNOWN";
  const route = sanitizeDiagnosticText(rawRoute);
  const sanitizedCategory = record.category ? sanitizeDiagnosticText(record.category) : undefined;
  const sanitizedMetadata = record.metadata ? (sanitizeDiagnosticValue(record.metadata) as any) : undefined;

  // Check initial verification status via semanticVerifier
  const verification = verifyAnswer({
    question: sanitizedQuestion,
    answer: sanitizedAiAnswer,
    expected: userExpected,
    parsedQuestion: record.parsedQuestion,
    category: sanitizedCategory,
  });

  const failureDiagnosis = diagnoseRealWorldFailure({
    question: sanitizedQuestion,
    aiAnswer: sanitizedAiAnswer,
    expectedAnswer: userExpected,
    engine: record.engine || route,
    latencyMs: record.latencyMs,
  });

  const fullRecord: ErrorRecord = {
    ...record,
    question: sanitizedQuestion,
    aiAnswer: sanitizedAiAnswer,
    id: record.id || `err_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: record.timestamp || new Date().toISOString(),
    userExpected,
    expectedAnswer: userExpected,
    route,
    category: sanitizedCategory,
    metadata: sanitizedMetadata,
    verifierStatus: verification.status,
    userMarkedWrong: record.userMarkedWrong ?? true,
    failureCategory: failureDiagnosis.category,
  };

  // Prevent duplicate insertion of identical question + answer
  const existingIdx = errorQueue.findIndex(
    (e) =>
      e.question.trim().toLowerCase() === fullRecord.question.trim().toLowerCase() &&
      e.aiAnswer.trim() === fullRecord.aiAnswer.trim()
  );

  if (existingIdx >= 0) {
    if (userExpected) {
      errorQueue[existingIdx].userExpected = userExpected;
      errorQueue[existingIdx].expectedAnswer = userExpected;
      errorQueue[existingIdx].verifierStatus = verification.status;
    }
    saveToStorage();
    return errorQueue[existingIdx];
  }

  errorQueue.unshift(fullRecord);
  saveToStorage();
  return fullRecord;
}

/**
 * Returns all active error records.
 */
export function getErrorRecords(): ErrorRecord[] {
  ensureInit();
  return [...errorQueue];
}

/**
 * Removes a specific error record by ID.
 */
export function removeErrorRecord(id: string): boolean {
  ensureInit();
  const initialLength = errorQueue.length;
  errorQueue = errorQueue.filter((e) => e.id !== id);
  const removed = errorQueue.length < initialLength;
  if (removed) {
    saveToStorage();
  }
  return removed;
}

/**
 * Clears all error records in the queue.
 */
export function clearErrorRecords(): void {
  ensureInit();
  errorQueue = [];
  saveToStorage();
}

/**
 * Returns total count of error records in the queue.
 */
export function getErrorCount(): number {
  ensureInit();
  return errorQueue.length;
}

/**
 * Updates or marks the expected answer for an error record.
 */
export function markExpectedAnswer(id: string, expectedAnswer: string): boolean {
  ensureInit();
  const record = errorQueue.find((e) => e.id === id);
  if (record) {
    const trimmed = expectedAnswer.trim();
    record.userExpected = trimmed;
    record.expectedAnswer = trimmed;

    // Update verifier status with new expected answer
    const verification = verifyAnswer({
      question: record.question,
      answer: record.aiAnswer,
      expected: trimmed,
      parsedQuestion: record.parsedQuestion,
      category: record.category,
    });
    record.verifierStatus = verification.status;

    saveToStorage();
    return true;
  }
  return false;
}

/**
 * Exports error queue as compact, standardized [CCR_ERROR_REPORT_V1] plain text report.
 */
export function exportErrorReport(): string {
  ensureInit();
  const count = errorQueue.length;

  let errorsSection = "";
  if (count === 0) {
    errorsSection = "NO_ERRORS_RECORDED";
  } else {
    errorsSection = errorQueue
      .map((err, idx) => {
        const num = String(idx + 1).padStart(3, "0");
        const diag = classifyDiagnosticRecord(err);

        return `ERROR_${num}
ID: ${err.id}
CATEGORY: ${err.category || "GENERAL"}
QUESTION: ${err.question}
AI_ANSWER: ${err.aiAnswer}
EXPECTED: ${err.userExpected || err.expectedAnswer || "Not specified"}
ROUTE: ${err.route || err.engine || "UNKNOWN"}
ENGINE: ${err.engine || "UNKNOWN"}
MODEL: ${err.model || "N/A"}
LATENCY: ${err.latencyMs !== undefined ? `${err.latencyMs}ms` : "N/A"}
PARSED_INTENT: ${err.parsedQuestion?.intent || "N/A"}
VERIFIER_STATUS: ${err.verifierStatus || "UNVERIFIED"}
CLASSIFICATION: ${diag.classification}
FAILURE_CATEGORY: ${err.failureCategory || "UNKNOWN"}
ACTUAL_WRONG: ${diag.actualWrong ? "YES" : "NO"}
ROOT_CAUSE: ${diag.rootCause}`;
      })
      .join("\n\n");
  }

  // Cluster analysis summary
  const categories: Record<string, number> = {};
  for (const e of errorQueue) {
    const cat = e.category || "GENERAL";
    categories[cat] = (categories[cat] || 0) + 1;
  }

  const clustersText = Object.entries(categories)
    .map(([cat, cnt]) => `- Cluster "${cat}": ${cnt} reports`)
    .join("\n");

  return `[CCR_ERROR_REPORT_V1]

PROJECT:
Cerdas Cermat AI

BASELINE:
Patch #13 (Semantic Verification & Context Reasoning)

ERROR_COUNT:
${count}

ERRORS:

${errorsSection}

ERROR_CLUSTERS:

${clustersText || "None"}

REQUEST:

Analyze these real-world failures.

Cluster identical root causes.
Do not propose broad rewrites.
Classify each case into:
ACTUAL_WRONG, FALSE_POSITIVE, FORMAT_ONLY, SEMANTIC_EQUIVALENT,
INSUFFICIENT_CONTEXT, KNOWLEDGE_GAP, ROUTING_ERROR, PARSER_ERROR,
TEMPORAL_ERROR, RIDDLE_ERROR, TRANSLATION_ERROR.

Recommend the smallest surgical patch.
Preserve all existing passing behavior.

[/CCR_ERROR_REPORT_V1]`;
}

/**
 * Analyzes error records using Google AI (gemini-3.8-flash) server-side.
 * Classifies cases strictly into the 11 recognized diagnostic classes.
 */
export async function analyzeErrorsWithGemini(
  records?: ErrorRecord[],
  getGenAIClient?: () => GoogleGenAI
): Promise<ErrorReportAnalysis> {
  ensureInit();
  const items = records && records.length > 0 ? records : errorQueue;

  if (items.length === 0) {
    return {
      summary: "Tidak ada error dalam antrean untuk dianalisis.",
      errors: [],
      clusters: [],
      nextPatch: {
        suggestedNumber: 14,
        title: "No action needed",
        scope: "Empty queue",
        files: [],
        tests: [],
      },
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Return deterministic diagnostic classification if no API key
    return fallbackDeterministicAnalysis(items);
  }

  const aiClient = getGenAIClient ? getGenAIClient() : new GoogleGenAI({ apiKey });

  const systemInstruction = `You are an expert diagnostic engine for Cerdas Cermat AI.
Analyze the recorded error cases.

For EVERY case:
1. Determine if it is actually wrong (actualWrong: boolean).
2. Classify strictly into ONE of these 11 classifications:
   - ACTUAL_WRONG
   - FALSE_POSITIVE
   - FORMAT_ONLY
   - SEMANTIC_EQUIVALENT
   - INSUFFICIENT_CONTEXT
   - KNOWLEDGE_GAP
   - ROUTING_ERROR
   - PARSER_ERROR
   - TEMPORAL_ERROR
   - RIDDLE_ERROR
   - TRANSLATION_ERROR

3. Identify root cause and affected file.
4. Do NOT propose broad rewrites. Recommend the smallest surgical patch.
5. NEVER generate code patches automatically.

Reply strictly with JSON matching this structure:
{
  "summary": "string",
  "errors": [
    {
      "id": "string",
      "classification": "ACTUAL_WRONG | FALSE_POSITIVE | FORMAT_ONLY | SEMANTIC_EQUIVALENT | INSUFFICIENT_CONTEXT | KNOWLEDGE_GAP | ROUTING_ERROR | PARSER_ERROR | TEMPORAL_ERROR | RIDDLE_ERROR | TRANSLATION_ERROR",
      "actualWrong": boolean,
      "rootCause": "string",
      "recommendedFix": "string",
      "affectedArea": "string",
      "severity": "LOW | MEDIUM | HIGH",
      "needsPatch": boolean
    }
  ],
  "clusters": [
    {
      "name": "string",
      "count": 1,
      "rootCause": "string",
      "recommendedPatch": "string"
    }
  ],
  "nextPatch": {
    "suggestedNumber": 14,
    "title": "string",
    "scope": "string",
    "files": ["string"],
    "tests": ["string"]
  }
}`;

  const prompt = `Here are the recorded error cases:
${JSON.stringify(
  items.map((i) => ({
    id: i.id,
    question: i.question,
    aiAnswer: i.aiAnswer,
    userExpected: i.userExpected || i.expectedAnswer || null,
    route: i.route || i.engine,
    engine: i.engine,
    category: i.category,
    verifierStatus: i.verifierStatus,
    intent: i.parsedQuestion?.intent,
    language: i.parsedQuestion?.language,
    latencyMs: i.latencyMs,
  })),
  null,
  2
)}

Analyze them according to the rules and return JSON only.`;

  try {
    const response = await aiClient.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    const text = response.text || "";
    const cleanJson = text.replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();
    const parsed = JSON.parse(cleanJson);
    return parsed as ErrorReportAnalysis;
  } catch (err: any) {
    console.error("[ERROR FEEDBACK] Gemini analysis failed, using deterministic classifier:", err);
    return fallbackDeterministicAnalysis(items);
  }
}

function fallbackDeterministicAnalysis(items: ErrorRecord[]): ErrorReportAnalysis {
  const errorItems = items.map(classifyDiagnosticRecord);
  const actualWrongs = errorItems.filter((e) => e.actualWrong);

  const clusters: Record<string, number> = {};
  for (const item of errorItems) {
    clusters[item.classification] = (clusters[item.classification] || 0) + 1;
  }

  return {
    summary: `Analisis diagnostik: ${items.length} kasus diproses (${actualWrongs.length} aktual salah, ${items.length - actualWrongs.length} false positive/format/semantic equivalent).`,
    errors: errorItems,
    clusters: Object.entries(clusters).map(([name, count]) => ({
      name,
      count,
      rootCause: `Cluster ${name}`,
      recommendedPatch: name.includes("ERROR") || name === "ACTUAL_WRONG" ? "Surgical patch" : "No patch needed",
    })),
    nextPatch: {
      suggestedNumber: 14,
      title: actualWrongs.length > 0 ? "Surgical Maintenance" : "Baseline Maintenance",
      scope: "Diagnostic-only",
      files: Array.from(new Set(errorItems.map((e) => e.affectedArea))),
      tests: items.map((i) => i.question),
    },
  };
}
