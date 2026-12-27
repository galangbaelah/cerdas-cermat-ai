/**
 * SEMANTIC ANSWER CACHE & ANTI-COLLISION KEY BUILDER
 * Location: server/semanticCache.ts
 *
 * Upgrades caching from naive surface normalization to intent/entity/constraint-aware
 * semantic keying so valid paraphrases share cache hits while minimal-pair queries with
 * different meanings (e.g., prime count vs prime sum, nitrit vs nitrat, ordinals, years,
 * negations, MCQ options, follow-up sessions) NEVER collide.
 */

import crypto from "crypto";
import type { EngineAnswerResult } from "./aiEngine";
import { isAnswerBackedBySource, UNSOURCED_ANSWER_TTL_MS } from "../shared/answerEvidence";
import { detectOptionStructure, extractRequestedCardinality } from "./quizUtils";
import { classifyTemporal, isSimulationActive } from "./temporalEngine";
import { resolveAllEntities } from "./entityResolver";
import { detectRequestedEntityType } from "./entityValidator";
import { normalizeDiscordInput } from "./inputNormalizer";
import { detectChatChallenge } from "./chatChallengeDetector";
import { isMathQuestion } from "./localMath";
import { detectUnanchoredAnaphor } from "./conversationContext";
import { isFreshnessQuery } from "./tavilySearch";
import {
  ENGINE_CACHE_KEY_PREFIX,
  ENGINE_CACHE_VERSION,
  getLearnedCache,
  setLearnedCache,
  invalidateLearnedCache,
  invalidateLearnedCacheWhere,
  clearLearnedCacheInMemory,
  getLearnedCacheSize,
} from "./learnedCache";

export { ENGINE_CACHE_KEY_PREFIX, ENGINE_CACHE_VERSION };

export interface SemanticCacheStats {
  hits: number;
  semanticHits: number;
  learnedHits: number;
  misses: number;
  hitRate: number;
  memorySize: number;
  learnedSize: number;
  invalidations: number;
  skippedUnreliable: number;
}

interface CacheEntry {
  data: EngineAnswerResult;
  rawQuestion: string;
  timestamp: number;
  ttlMs: number;
}

const DEFAULT_CACHE_TTL_MS = 60 * 60 * 1000;
const MAX_CACHE_SIZE = 1000;
const localSemanticCache = new Map<string, CacheEntry>();

let cacheHits = 0;
let semanticHits = 0;
let learnedHits = 0;
let cacheMisses = 0;
let cacheInvalidations = 0;
let skippedUnreliable = 0;

// Safe canonical phrasing aliases ONLY (never conflate distinct scientific/chemical/entity terms)
const PHRASE_SYNONYMS: Array<[RegExp, string]> = [
  [/\brepublik\s+indonesia\b/gi, "indonesia"],
  [/\bnegara\s+indonesia\b/gi, "indonesia"],
  [/\bnkri\b/gi, "indonesia"],
  [/\bri\b/gi, "indonesia"],
  [/\bunited\s+states(?:\s+of\s+america)?\b/gi, "amerika_serikat"],
  [/\busa\b/gi, "amerika_serikat"],
  [/\bamerika\s+serikat\b/gi, "amerika_serikat"],
  [/\bbritania\s+raya\b/gi, "inggris"],
  [/\bunited\s+kingdom\b/gi, "inggris"],
  [/\bibu\s*kota\b/gi, "ibu_kota"],
  [/\bibukota\b/gi, "ibu_kota"],
  [/\bpusat\s+pemerintahan\b/gi, "ibu_kota"],
  [/\bwakil\s+presiden\b/gi, "wakil_presiden"],
  [/\bwapres\b/gi, "wakil_presiden"],
  [/\b(?:saat\s+ini|sekarang|kini|terkini|aktif\s+saat\s+ini)\b/gi, "waktu_sekarang"],
  [/\byang\s+menemukan\b/gi, "penemu"],
  [/\borang\s+yang\s+menemukan\b/gi, "penemu"],
  [/\bmenciptakan\b/gi, "penemu"],
  [/\bpencipta\b/gi, "penemu"],
  [/\bditulis(?:\s+oleh)?\b/gi, "penulis"],
  [/\bpertama\s+kali\b/gi, "pertama"],
  [/\bke-?1\b/gi, "pertama"],
  [/\bkesatu\b/gi, "pertama"],
  [/\bke-?2\b/gi, "kedua"],
  [/\bke-?3\b/gi, "ketiga"],
  [/\bke-?4\b/gi, "keempat"],
  [/\bke-?5\b/gi, "kelima"],
  [/\blambang\s+kimia\b/gi, "simbol_kimia"],
  [/\bsimbol\s+unsur\b/gi, "simbol_kimia"],
  [/\blambang\s+unsur\b/gi, "simbol_kimia"],
  [/\bnama\s+ilmiah\b/gi, "nama_ilmiah"],
  [/\bmata\s+uang\b/gi, "mata_uang"],
];

// Kata yang membalik makna (dari/ke/oleh, mengapa/bagaimana) sengaja tidak ada di sini.
const QUESTION_FILLER_WORDS = new Set([
  "apa", "apakah", "siapa", "siapakah", "dimana", "di", "mana", "dimanakah",
  "kapan", "kapankah", "berapa", "berapakah",
  "manakah", "sebutkan", "sebutkanlah", "jelaskan",
  "tolong", "jawab", "jawablah", "yang", "yg", "adalah", "ialah", "merupakan",
  "itu", "ini", "pada", "untuk", "dengan", "sebuah",
  "suatu", "sang", "si", "ya", "dong", "kah", "lah", "nama", "namanya", "negara", "kota",
  "terletak", "berada", "bernama", "disebut",
]);

function extractTargetUnitSignature(qLower: string): string {
  const m = qLower.match(/\b(?:dalam|ke|satuan|berapa)\s+(km\/jam|m\/s|cm2|m2|cm²|m²|cm³|m³|km|cm|mm|dm|meter|m|kg|gram|g|mg|ton|liter|ml|jam|menit|detik|hari|minggu|bulan|tahun|persen|%)\b/i);
  return m ? m[1].toLowerCase() : "";
}

function extractMathQuantifierSignature(qLower: string): string {
  const flags: string[] = [];
  if (/\b(?:jumlah\s+semua|penjumlahan|hasil\s+jumlah|hasil\s+penjumlahan|total\s+(?:dari|bilangan|semua)|sum)\b/i.test(qLower)) {
    flags.push("MATH_SUM");
  } else if (/\b(?:banyak(?:nya)?|berapa\s+banyak|jumlah\s+bilangan|ada\s+berapa|count)\b/i.test(qLower)) {
    flags.push("MATH_COUNT");
  }
  if (/\bselisih\b/i.test(qLower)) flags.push("DIFF");
  if (/\bluas\b/i.test(qLower)) flags.push("AREA");
  if (/\bkeliling\b/i.test(qLower)) flags.push("PERIMETER");
  if (/\bvolume\b/i.test(qLower)) flags.push("VOLUME");
  if (/\brata-?rata\b/i.test(qLower)) flags.push("MEAN");
  if (/\bmedian\b/i.test(qLower)) flags.push("MEDIAN");
  if (/\bmodus\b/i.test(qLower)) flags.push("MODE");
  if (/\bpeluang|probabilitas\b/i.test(qLower)) flags.push("PROB");
  if (/\bkombinasi\b/i.test(qLower)) flags.push("COMB");
  if (/\bpermutasi\b/i.test(qLower)) flags.push("PERM");
  if (/\bfaktorial\b|!/i.test(qLower)) flags.push("FACT");
  if (/\blog(?:aritma)?\b/i.test(qLower)) flags.push("LOG");
  if (/\bakar\b|√/i.test(qLower)) flags.push("ROOT");
  return flags.join("+");
}

function extractConstraintMarkers(qLower: string): string {
  const markers: string[] = [];
  // Negation / exception polarity
  if (/\b(?:bukan|kecuali|selain|tidak\s+termasuk|bukan\s+merupakan|yang\s+salah|tidak\s+benar|tanpa)\b/i.test(qLower)) {
    markers.push("NEG");
  } else {
    markers.push("POS");
  }

  // Superlative polarity (never conflate terbesar vs terkecil)
  const sups = qLower.match(/\b(?:terbesar|terluas|terkecil|tersempit|tertinggi|terendah|terpanjang|terpendek|tercepat|terlambat|terbanyak|tersedikit|terdalam|terdangkal|terpanas|terdingin|paling\s+[a-z]+)\b/gi);
  if (sups && sups.length > 0) {
    markers.push("SUP:" + Array.from(new Set(sups.map((s) => s.toLowerCase().replace(/\s+/g, "_")))).sort().join(","));
  }

  // Ordinal rank (pertama vs kedua vs ketiga vs terakhir)
  const ords = qLower.match(/\b(?:pertama|kesatu|kedua|ketiga|keempat|kelima|keenam|ketujuh|kedelapan|kesembilan|kesepuluh|terakhir|ke-?\d+)\b/gi);
  if (ords && ords.length > 0) {
    markers.push("ORD:" + Array.from(new Set(ords.map((o) => o.toLowerCase()))).sort().join(","));
  }

  // Cardinality request
  const card = extractRequestedCardinality(qLower);
  if (card !== null) {
    markers.push(`CARD:${card}`);
  }

  // Explicit 4-digit years
  const years = qLower.match(/\b(?:1\d{3}|20\d{2})\b/g);
  if (years && years.length > 0) {
    markers.push("YR:" + Array.from(new Set(years)).sort().join(","));
  }

  return markers.join("|");
}

/**
 * Generates an intent-, entity-, constraint-, and context-aware semantic cache key.
 * The key is prefixed with the engine cache version so a deployment that
 * changes answering behaviour never serves answers cached by older code
 * (in-memory or the persistent learned cache). Bump ENGINE_CACHE_VERSION
 * in learnedCache.ts with such changes.
 */
export function buildSemanticCacheKey(params: {
  mode: string;
  question: string;
  image?: { mimeType: string; data: string } | null;
  contextSignature?: string;
}): string {
  return ENGINE_CACHE_KEY_PREFIX + buildSemanticCacheKeyUnversioned(params);
}

function buildSemanticCacheKeyUnversioned(params: {
  mode: string;
  question: string;
  image?: { mimeType: string; data: string } | null;
  contextSignature?: string;
}): string {
  const normMode = (params.mode || "AUTO").toUpperCase().trim();
  const rawQuestion = (params.question || "").trim();

  // Image queries keep strict visual hash + exact trimmed text
  if (params.image && params.image.data) {
    const imgHash = crypto.createHash("sha256").update(params.image.data).digest("hex").slice(0, 16);
    return `${normMode}:IMG:${imgHash}:${rawQuestion.toLowerCase().replace(/\s+/g, " ")}`;
  }

  if (!rawQuestion) {
    return `${normMode}:EMPTY`;
  }

  // Preserve exact text for fast-typing/quoted challenges
  if (rawQuestion.includes('"') || rawQuestion.includes("'") || detectChatChallenge(rawQuestion)?.isChallenge) {
    return `${normMode}:EXACT:${rawQuestion.toLowerCase().replace(/\s+/g, " ")}`;
  }

  // Preserve exact MCQ options hash + semantic stem
  const optStruct = detectOptionStructure(rawQuestion);
  if (optStruct.hasOptions) {
    const stem = rawQuestion
      .replace(/(?:^|\n|\s)(?:\(?[A-Ha-h]\)|\[[A-Ha-h]\]|[A-Ha-h][\.\:\-])\s*[^\n]*/g, " ")
      .toLowerCase()
      .replace(/[?!.,;:]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const sortedOpts = Array.from(optStruct.options.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v.toLowerCase().trim()}`)
      .join("|");
    const optHash = crypto.createHash("sha1").update(sortedOpts).digest("hex").slice(0, 12);
    const constraints = extractConstraintMarkers(rawQuestion.toLowerCase());
    return `${normMode}:MCQ:${constraints}:${stem}:OPT_${optHash}`;
  }

  // Normalize noisy Discord typos cleanly before canonicalizing
  const normalizedInput = normalizeDiscordInput(rawQuestion).normalizedQuery || rawQuestion;
  const qLower = normalizedInput.toLowerCase().replace(/\s+/g, " ").trim();

  // Temporal & Scope signature
  const temporal = classifyTemporal(normalizedInput);
  const scopeSig = temporal.scope
    ? `${temporal.scope.domain || "GEN"}|${temporal.scope.series || "ALL"}|${temporal.scope.gender || "DEF"}|${temporal.scope.metric || "VAL"}`
    : "GEN";
  const tempSig = `${temporal.category}:${scopeSig}`;

  // Question / Entity Type signature
  let reqType = detectRequestedEntityType(normalizedInput);
  if (reqType === "UNKNOWN" && /\b(?:siapa|siapakah)\b/i.test(qLower)) {
    reqType = "PERSON";
  }

  const constraintSig = extractConstraintMarkers(qLower);
  const unitSig = extractTargetUnitSignature(qLower);
  const ctxSig = params.contextSignature ? `:CTX_${params.contextSignature}` : "";

  // Math queries preserve exact ordered tokens, operators, numbers, and quantifiers (anti-collision!)
  if (isMathQuestion(normalizedInput) || /[\+\-\*\/×÷=\^√]|(?:\d+\s*[a-zA-Z]{1,4}\b)/.test(qLower)) {
    const mathQuant = extractMathQuantifierSignature(qLower);
    const orderedMath = qLower
      .replace(/[?!.]+$/g, "")
      .replace(/\b(?:berapakah|berapa|hitunglah|hitung|tentukan|carilah|nilai\s+dari|hasil\s+dari)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    return `${normMode}:MATH:${reqType}:${constraintSig}:${mathQuant}:${unitSig}:${orderedMath}${ctxSig}`;
  }

  // Semantic Factual Query Key: canonicalize phrase variants + entities + ordered content tokens
  let canonical = qLower.replace(/[?!.,;:'"()[\]{}]/g, " ");
  for (const [pattern, replacement] of PHRASE_SYNONYMS) {
    canonical = canonical.replace(pattern, ` ${replacement} `);
  }
  canonical = canonical.replace(/\s+/g, " ").trim();

  const entities = resolveAllEntities(canonical)
    .map((e) => `${e.type}:${e.canonicalId.toLowerCase()}`)
    .sort();
  const uniqueEntities = Array.from(new Set(entities)).join(",");

  const contentTokens = canonical
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && !QUESTION_FILLER_WORDS.has(t));

  // Urutan kata dipertahankan: "Belanda menjajah Indonesia" bukan "Indonesia menjajah Belanda".
  const orderedTokens = contentTokens.join("+");

  // Guard: if canonicalized tokens became empty/too short, fall back to safe trimmed string
  if (!orderedTokens || orderedTokens.length < 3) {
    return `${normMode}:RAW:${qLower}:${tempSig}${ctxSig}`;
  }

  return `${normMode}:SEM:${reqType}:${constraintSig}:${unitSig}:E[${uniqueEntities}]:T[${orderedTokens}]:${tempSig}${ctxSig}`;
}

export function isEligibleForPersistentCache(
  result: EngineAnswerResult,
  questionText: string,
  cacheKey: string
): boolean {
  if (isSimulationActive()) return false;
  if (!result || !result.answer || !result.answer.trim()) return false;
  if (result.reliabilityVerified === false) return false;

  const ansTrim = result.answer.trim();
  if (/^(?:tidak\s+pasti|ambigu|premise\s+mismatch|belum\s+ada|belum\s+ditetapkan|belum\s+diumumkan)/i.test(ansTrim)) return false;

  if (
    result.detectedType === "TEMPORAL_FUTURE_UNRESOLVED" ||
    result.detectedType === "EXTERNAL_FAILURE" ||
    result.detectedType === "GIBBERISH_GUARD" ||
    result.detectedType === "UNCERTAINTY_GUARD" ||
    result.detectedType === "ANSWERABILITY_GUARD" ||
    result.detectedType === "AMBIGU" ||
    result.detectedType === "PREMISE_MISMATCH"
  ) {
    return false;
  }

  if (
    result.knowledgeGapStatus === "EXTERNAL_FAILURE" ||
    result.knowledgeGapStatus === "AMBIGUOUS" ||
    result.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE"
  ) {
    return false;
  }

  if (result.engine !== "LOCAL" && typeof result.confidence === "number" && result.confidence < 75) {
    return false;
  }

  if (/:IMG:/i.test(cacheKey)) return false;
  if (detectUnanchoredAnaphor(questionText)) return false;

  if (questionText && isTemporalOrFreshForPersistence(questionText)) return false;

  return true;
}

const RECENT_OFFICEHOLDER_PERSIST_GUARD =
  /\b(?:menteri|menkeu|menlu|mendagri|menhan|menkomdigi|presiden|wapres|wakil\s+presiden|gubernur|bupati|wali\s+kota|walikota|kapolri|panglima|ketua\s+(?:dpr|mpr|dpd|mk|ma|bpk|kpk|kpu|ky)|jaksa\s+agung|perdana\s+menteri)\b/i;
const RECENT_TIME_PERSIST_GUARD =
  /\b(?:saat\s+ini|sekarang|kini|hari\s+ini|terbaru|terkini|sedang\s+menjabat|menjabat\s+pada|202[4-9]|203\d)\b/i;

function isTemporalOrFreshForPersistence(questionText: string): boolean {
  if (!questionText) return false;
  if (isFreshnessQuery(questionText)) return true;
  if (RECENT_OFFICEHOLDER_PERSIST_GUARD.test(questionText) && RECENT_TIME_PERSIST_GUARD.test(questionText)) {
    return true;
  }
  const temporal = classifyTemporal(questionText);
  return (
    temporal.category === "TEMPORAL_CURRENT" ||
    temporal.category === "TEMPORAL_LATEST" ||
    temporal.category === "TEMPORAL_FUTURE_UNRESOLVED" ||
    Boolean(temporal.isFutureUnresolved)
  );
}

export function getSemanticCache(key: string, questionText?: string): EngineAnswerResult | null {
  if (isSimulationActive()) return null;
  // Elliptical follow-ups are context-bound; never serve them from a
  // question-only cache entry (another entity's answer).
  if (questionText && detectUnanchoredAnaphor(questionText) && !key.includes(':CTX_')) return null;

  const entry = localSemanticCache.get(key);
  if (entry) {
    if (Date.now() - entry.timestamp > entry.ttlMs) {
      localSemanticCache.delete(key);
    } else {
      if (questionText) {
        const temporal = classifyTemporal(questionText);
        if (!temporal.isFutureUnresolved && (entry.data.detectedType === "TEMPORAL_FUTURE_UNRESOLVED" || !entry.data.answer)) {
          localSemanticCache.delete(key);
          return null;
        }
      }
      // Refresh LRU order
      localSemanticCache.delete(key);
      localSemanticCache.set(key, entry);

      cacheHits++;
      const exactNorm = (questionText || "").trim().toLowerCase();
      const cachedRaw = (entry.rawQuestion || "").trim().toLowerCase();
      const isSemanticParaphrase = Boolean(exactNorm && cachedRaw && exactNorm !== cachedRaw);
      if (isSemanticParaphrase) semanticHits++;

      return {
        ...entry.data,
        cached: true,
        cacheType: isSemanticParaphrase ? "SEMANTIC" : "EXACT",
        latencyMs: 1,
        providerLatencyMs: undefined,
        searchLatencyMs: undefined,
      };
    }
  }

  return null;
}

export function getLearnedSemanticCache(key: string): EngineAnswerResult | null {
  if (isSimulationActive()) return null;
  const hit = getLearnedCache(key);
  if (!hit) return null;
  if (hit.question && isTemporalOrFreshForPersistence(hit.question)) {
    invalidateLearnedCache(key);
    return null;
  }
  if (/^(?:tidak\s+pasti|ambigu|premise\s+mismatch|belum\s+ada|belum\s+ditetapkan|belum\s+diumumkan)/i.test((hit.answer || "").trim())) {
    invalidateLearnedCache(key);
    return null;
  }

  cacheHits++;
  learnedHits++;
  semanticHits++;
  setSemanticCache(key, hit, 24 * 60 * 60 * 1000, hit.question);

  return {
    ...hit,
    cached: true,
    cacheType: "LEARNED_SEMANTIC",
    latencyMs: 1,
    providerLatencyMs: undefined,
    searchLatencyMs: undefined,
  };
}

export function recordSemanticCacheMiss(): void {
  cacheMisses++;
}

export function setSemanticCache(
  key: string,
  data: EngineAnswerResult,
  ttlMs: number = DEFAULT_CACHE_TTL_MS,
  rawQuestion?: string
): boolean {
  if (isSimulationActive()) return false;
  if (rawQuestion && detectUnanchoredAnaphor(rawQuestion) && !key.includes(':CTX_')) { skippedUnreliable++; return false; }
  if (!data?.answer || !data.answer.trim()) {
    skippedUnreliable++;
    return false;
  }

  if (
    data.reliabilityVerified === false ||
    data.detectedType === "TEMPORAL_FUTURE_UNRESOLVED" ||
    data.detectedType === "EXTERNAL_FAILURE" ||
    data.knowledgeGapStatus === "EXTERNAL_FAILURE"
  ) {
    skippedUnreliable++;
    return false;
  }

  // Never permanently cache unverified uncertain/low-confidence external answers
  if (
    data.engine !== "LOCAL" &&
    (/^(?:tidak\s+pasti|ambigu)/i.test(data.answer.trim()) ||
      (typeof data.confidence === "number" && data.confidence < 75))
  ) {
    skippedUnreliable++;
    return false;
  }

  // Also never store local uncertainty/ambiguous results in cache so repeat checks stay dynamic (<1ms anyway)
  if (/^(?:tidak\s+pasti|ambigu|premise\s+mismatch)/i.test(data.answer.trim())) {
    skippedUnreliable++;
    return false;
  }

  if (localSemanticCache.size >= MAX_CACHE_SIZE) {
    const firstKey = localSemanticCache.keys().next().value;
    if (firstKey) localSemanticCache.delete(firstKey);
  }

  localSemanticCache.delete(key);
  localSemanticCache.set(key, {
    data: { ...data, cached: false },
    rawQuestion: rawQuestion || data.question || "",
    timestamp: Date.now(),
    ttlMs: isAnswerBackedBySource(data) ? ttlMs : Math.min(ttlMs, UNSOURCED_ANSWER_TTL_MS),
  });
  return true;
}

export function cacheWithSemanticTtl(
  key: string,
  data: EngineAnswerResult,
  questionText: string,
  hasContextDependency = false
): void {
  if (!isEligibleForPersistentCache(data, questionText, key) && data.engine === "LOCAL") {
    // Still skip storing TIDAK PASTI / AMBIGU
    skippedUnreliable++;
    return;
  }

  const temporal = classifyTemporal(questionText);
  if (temporal.category === "TEMPORAL_FUTURE_UNRESOLVED" || temporal.isFutureUnresolved) {
    skippedUnreliable++;
    return;
  }

  const isFreshOrRecentOffice = Boolean(questionText && isTemporalOrFreshForPersistence(questionText));
  const isMutableStatusAnswer = /^(?:belum\s+ada|belum\s+ditetapkan|belum\s+diumumkan)/i.test((data.answer || "").trim());

  let ttlMs = DEFAULT_CACHE_TTL_MS;
  if (temporal.scope?.domain === "FINANCE" || /\b(harga|kurs|saham|bitcoin|btc)\b/i.test(questionText)) {
    ttlMs = 30 * 1000;
  } else if (temporal.scope?.domain === "SPORTS" && /\b(skor|live|pertandingan|klasemen|ranking saat ini)\b/i.test(questionText)) {
    ttlMs = 60 * 1000;
  } else if (temporal.category === "TEMPORAL_CURRENT" || isFreshOrRecentOffice || isMutableStatusAnswer) {
    ttlMs = 5 * 60 * 1000;
  } else if (temporal.category === "TEMPORAL_LATEST") {
    ttlMs = 15 * 60 * 1000;
  } else if (temporal.category === "TEMPORAL_HISTORICAL" || temporal.category === "TEMPORAL_STATIC") {
    ttlMs = 24 * 60 * 60 * 1000;
  }

  const stored = setSemanticCache(key, data, ttlMs, questionText);

  if (
    stored &&
    !hasContextDependency &&
    ttlMs >= 24 * 60 * 60 * 1000 &&
    data.engine !== "LOCAL" &&
    isAnswerBackedBySource(data) &&
    isEligibleForPersistentCache(data, questionText, key)
  ) {
    setLearnedCache(key, data);
  }
}

export function invalidateSemanticCache(questionOrKey: string, mode = "AUTO"): boolean {
  if (!questionOrKey) return false;
  let removed = false;

  if (localSemanticCache.delete(questionOrKey)) removed = true;
  if (invalidateLearnedCache(questionOrKey)) removed = true;

  const semanticKey = buildSemanticCacheKey({ mode, question: questionOrKey });
  if (localSemanticCache.delete(semanticKey)) removed = true;
  if (invalidateLearnedCache(semanticKey)) removed = true;

  if (removed) {
    cacheInvalidations++;
  }
  return removed;
}

const sameText = (text: string | undefined): string => (text || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Kunci tanpa mode dan konteks sesi, supaya satu soal cocok di semua mode. */
const bareKey = (key: string): string =>
  key.slice(ENGINE_CACHE_KEY_PREFIX.length).replace(/^[^:]*:/, "").replace(/:CTX_.*$/s, "");

/**
 * Lupakan satu soal yang dilaporkan salah, di memori maupun disk. Soal bergambar sering
 * bertanya sama persis ("Siapa ini?"), jadi di sana jawabannya juga harus sama.
 */
export function forgetReportedAnswer(question: string, wrongAnswer: string): number {
  const text = sameText(question);
  if (!text) return 0;
  const reportedKey = bareKey(buildSemanticCacheKey({ mode: "AUTO", question }));
  const matches = (key: string, data: EngineAnswerResult, rawQuestion?: string): boolean => {
    const asked = [rawQuestion, data.question, data.originalQuery].some((q) => sameText(q) === text);
    if (/^IMG:/.test(bareKey(key))) return asked && sameText(data.answer) === sameText(wrongAnswer);
    return asked || bareKey(key) === reportedKey;
  };
  let removed = invalidateLearnedCacheWhere(matches);
  for (const [key, entry] of [...localSemanticCache]) {
    if (matches(key, entry.data, entry.rawQuestion)) {
      localSemanticCache.delete(key);
      removed++;
    }
  }
  if (removed > 0) cacheInvalidations++;
  return removed;
}

export function updateSemanticCacheEntry(
  question: string,
  updatedData: EngineAnswerResult,
  mode = "AUTO"
): { key: string; updated: boolean } {
  const key = buildSemanticCacheKey({ mode, question });
  invalidateSemanticCache(key, mode);
  // Delegate to cacheWithSemanticTtl so temporal/freshness/officeholder answers
  // never receive a 24h TTL or leak into the 14-day persistent learnedCache.
  cacheWithSemanticTtl(key, updatedData, question, false);
  return { key, updated: localSemanticCache.has(key) };
}

export function clearAllSemanticCache(resetStats = false): void {
  localSemanticCache.clear();
  clearLearnedCacheInMemory();
  if (resetStats) {
    cacheHits = 0;
    semanticHits = 0;
    learnedHits = 0;
    cacheMisses = 0;
    cacheInvalidations = 0;
    skippedUnreliable = 0;
  }
}

export function getSemanticCacheStats(): SemanticCacheStats {
  const totalLookups = cacheHits + cacheMisses;
  return {
    hits: cacheHits,
    semanticHits,
    learnedHits,
    misses: cacheMisses,
    hitRate: totalLookups > 0 ? Number(((cacheHits / totalLookups) * 100).toFixed(2)) : 0,
    memorySize: localSemanticCache.size,
    learnedSize: getLearnedCacheSize(),
    invalidations: cacheInvalidations,
    skippedUnreliable,
  };
}
