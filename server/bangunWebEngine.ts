/**
 * BANGUNWEB DEEPSEEK V4 FLASH — ISOLATED BENCHMARK ENGINE
 * Location: server/bangunWebEngine.ts
 *
 * Strictly isolated benchmark provider (NOT connected to production cascade
 * LOCAL -> GROQ -> GEMINI). Implements OpenAI-compatible chat completions
 * protocol against BANGUNWEB_BASE_URL with safe error classification,
 * configurable timeouts, bounded retries, and zero API key exposure.
 */

import "./envLoader";
import {
  isGenuineUncertainty,
  parseOptionsFromQuestion,
  deteksi_multiple_question,
  normalizeMultipleChoiceAnswer,
  sanitizeFinalAnswer,
} from "./quizUtils";
import { normalizeInputForGroq, buildGroqSystemInstruction, extractStreamingJsonAnswer } from "./groqEngine";
import { normalizeDiscordInput } from "./inputNormalizer";
import { parseUniversalQuestionIR } from "./universalQuestionParser";
import { buildStructuredFallbackContext } from "./reasoningPlanner";
import { canonicalizeAnswer } from "./constraintReasoning";
import { detectChatChallenge } from "./chatChallengeDetector";
import { isRiddleQuestion, isBooleanLiteral } from "./autoRouter";
import { verifyAnswerContract } from "./answerVerifier";
import { UniversalQuestionIR } from "./types/universalQuestionIR";
import { enforceRequestedTargetUnit } from "../src/utils/questionTargetGuard";

export const DEFAULT_BANGUNWEB_BASE_URL = "https://router.bangunweb.com/v1";
export const DEFAULT_BANGUNWEB_MODEL = "deepseek-v4-flash";
export const DEFAULT_BANGUNWEB_TIMEOUT_MS = 8000;
export const MAX_BANGUNWEB_RETRIES = 1;

export interface BangunWebConfig {
  baseURL: string;
  model: string;
  hasApiKey: boolean;
}

export type DeepSeekPromptVariant = "baseline" | "optimized";
export type DeepSeekReasoningEffort = "none" | "low" | "medium" | "high";

export interface BangunWebQueryOptions {
  question: string;
  mode?: string;
  timeoutMs?: number;
  maxRetries?: number;
  maxTokens?: number;
  /** Prompt strategy selector: defaults to "optimized" for lowest latency and token usage */
  promptVariant?: DeepSeekPromptVariant;
  /** Optional reasoning effort override (defaults to "none" in optimized mode for fast quiz response) */
  reasoningEffort?: DeepSeekReasoningEffort;
  /** Optional custom fetch implementation strictly for isolated unit/mock testing */
  fetchImpl?: typeof fetch;
  /** Optional API key override strictly for isolated invalid-key recovery tests */
  overrideApiKey?: string;
  /** Optional factual context snippet retrieved from Wikipedia/Web search */
  retrievedContext?: string;
  /** Optional real-time streaming callback invoked as soon as `"answer"` tokens arrive */
  onPartialAnswer?: (partial: string, complete: boolean, modelUsed: string) => void;
  /** Round17: caller AbortSignal forwarded to the provider fetch. */
  signal?: AbortSignal;
  /** Round17: opaque per-request id for token reconciliation (no question content). */
  requestId?: string;
}

export interface BangunWebBenchmarkResult {
  answer: string;
  model: string;
  provider: string;
  latencyMs: number;
  category?: string;
  confidence?: number;
  explanation?: string;
  detectedType?: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  success: boolean;
  error?: string;
  httpStatus?: number;
  isTimeout?: boolean;
}

export function getBangunWebConfig(): BangunWebConfig {
  const baseURL = (process.env.BANGUNWEB_BASE_URL || DEFAULT_BANGUNWEB_BASE_URL).trim().replace(/\/+$/, "");
  const model = (process.env.BANGUNWEB_MODEL || DEFAULT_BANGUNWEB_MODEL).trim();
  const apiKey = process.env.BANGUNWEB_API_KEY;
  return {
    baseURL,
    model,
    hasApiKey: Boolean(apiKey && apiKey.trim().length > 0),
  };
}

// Round17 token instrumentation: every BangunWeb call (DeepSeek + web-search
// model) records usage numbers only — never question/answer content — so
// billed tokens can be reconciled against displayed usage per request.
export interface BangunWebTokenLedgerEntry {
  requestId: string; model: string; attempt: number; success: boolean;
  promptTokens?: number; completionTokens?: number; totalTokens?: number;
  latencyMs: number; httpStatus?: number; aborted?: boolean; at: string;
}
const tokenLedger: BangunWebTokenLedgerEntry[] = [];
export function recordBangunWebTokenUsage(entry: BangunWebTokenLedgerEntry): void {
  tokenLedger.push(entry);
  if (tokenLedger.length > 500) tokenLedger.splice(0, tokenLedger.length - 500);
  console.log(`[BANGUNWEB TOKEN] ${JSON.stringify(entry)}`);
}
export function getBangunWebTokenLedger(): BangunWebTokenLedgerEntry[] { return [...tokenLedger]; }
export function clearBangunWebTokenLedger(): void { tokenLedger.length = 0; }

export function isBangunWebAvailable(): boolean {
  return getBangunWebConfig().hasApiKey;
}

function redactSecrets(message: string, apiKey?: string): string {
  let clean = String(message || "");
  if (apiKey && apiKey.trim().length > 3) {
    clean = clean.split(apiKey.trim()).join("[REDACTED]");
  }
  clean = clean.replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, "Bearer [REDACTED]");
  return clean;
}

export function classifyBangunWebHttpError(status: number, bodySnippet = ""): {
  message: string;
  retryable: boolean;
} {
  const detail = bodySnippet ? ` (${bodySnippet.slice(0, 120)})` : "";
  switch (status) {
    case 401:
      return {
        message: "HTTP 401 Unauthorized: API key BangunWeb tidak valid atau tidak berwenang.",
        retryable: false,
      };
    case 404:
      return {
        message: `HTTP 404 Not Found: Endpoint atau model BangunWeb tidak ditemukan${detail}.`,
        retryable: false,
      };
    case 429:
      return {
        message: "HTTP 429 Rate Limit: Batas kuota atau frekuensi permintaan BangunWeb tercapai.",
        retryable: false,
      };
    case 500:
      return {
        message: `HTTP 500 Internal Server Error pada server BangunWeb${detail}.`,
        retryable: true,
      };
    case 502:
      return {
        message: "HTTP 502 Bad Gateway dari router BangunWeb.",
        retryable: true,
      };
    case 503:
      return {
        message: "HTTP 503 Service Unavailable: Layanan BangunWeb sedang sibuk atau maintenance.",
        retryable: true,
      };
    default:
      return {
        message: `HTTP ${status} Error dari BangunWeb${detail}.`,
        retryable: status >= 500 && status < 600,
      };
  }
}

/**
 * Builds the DeepSeek system prompt using the exact GROQ system instruction
 * plus strict single-turn JSON & no-trailing-dot compliance rules.
 */
export function buildDeepSeekSystemPrompt(
  mode = "AUTO",
  questionIR?: UniversalQuestionIR | null
): string {
  const groqBase = buildGroqSystemInstruction(mode, undefined, questionIR);
  return `${groqBase}

ATURAN TAMBAHAN OUTPUT KETAT (WAJIB DIPATUHI):
- Kembalikan HANYA 1 objek JSON valid sesuai skema di atas tanpa teks pengantar dan tanpa blok markdown \`\`\`.
- Field "answer" HARUS singkat, padat, langsung ke inti jawaban, TANPA awalan seperti "Jawaban:"/"Jawabannya adalah", TANPA penjelasan di dalam "answer", dan TANPA tanda titik (.) di akhir jawaban singkat/entitas/angka.
- FOKUS TEPAT pada apa yang ditanya soal dan satuan yang diminta (contoh: jika ditanya "berapa hari", wajib jawab dalam "hari", JANGAN ubah ke "jam"; jika ditanya "berapa meter", wajib jawab dalam "m").
- Jika soal adalah jebakan logika atau perbandingan semantik, selesaikan dengan ringkas/cepat dan isi "answer" hanya dengan jawaban finalnya.
- Jika pertanyaan menanyakan entitas/jabatan yang tidak ada secara faktual (premis mustahil, mis. Presiden negara monarki) atau informasi tidak cukup/ambigu: isi "answer" TEPAT "TIDAK PASTI".
- Jika soal pilihan ganda meminta beberapa jawaban (atau kardinalitas tertentu seperti TEPAT DUA), evaluasi seluruh opsi A-H dengan teliti dan keluarkan seluruh opsi yang benar.`;
}

/**
 * Builds the ultra-fast, token-efficient DeepSeek-specific system prompt preserving all
 * essential GROQ-aligned Cerdas Cermat rules without redundant examples, duplicate IR blocks,
 * or verbose explanation generation.
 */
export function buildOptimizedDeepSeekSystemPrompt(mode = "AUTO"): string {
  const currentYear = new Date().getFullYear();
  const upperMode = (mode || "AUTO").toUpperCase();
  let modeDirective = "";
  if (upperMode === "TEBAK LIRIK") {
    modeDirective = `\n6. MODE KHUSUS TEBAK LIRIK: Cocokkan lirik persis ke lagu aslinya (Indonesia/Inggris/K-Pop/J-Pop/global), jawab HANYA format "<Judul Lagu> - <Penyanyi>" sesuai lirik input (utamakan [Fakta: ...] bila ada). Jika diminta melanjutkan atau mengisi rumpang ("..."), jawab TEPAT kata/baris lanjutannya saja. Set category: "TEBAK LIRIK".`;
  } else if (upperMode === "TEBAK LOGO") {
    modeDirective = `\n6. MODE KHUSUS TEBAK LOGO: Identifikasi nama resmi merek/brand/aplikasi/organisasi/klub olahraga dari deskripsi atau petunjuk yang diberikan; jawab HANYA nama singkat resminya. Set category: "TEBAK LOGO".`;
  } else if (upperMode === "SOAL GAMBAR") {
    modeDirective = `\n6. MODE KHUSUS SOAL GAMBAR: Jawab langsung entitas/objek/jawaban terpendek yang paling tepat. Set category: "SOAL GAMBAR".`;
  } else if (upperMode === "TEBAK-TEBAKAN") {
    modeDirective = `\n6. MODE KHUSUS TEBAK-TEBAKAN & PLESETAN: Ini soal humor/plesetan kata/teka-teki Indonesia/TTS nyeleneh, BUKAN ujian sains serius! JANGAN jawab "TIDAK PASTI" hanya karena premisnya lucu/aneh, dan JANGAN beri penjelasan ilmiah kaku. Utamakan punchline plesetan populer atau hasil pencarian pada blok [Fakta: ...] bila tersedia. Jawab SUPER SINGKAT (inti jawabannya saja). Set category: "TEBAK-TEBAKAN".`;
  }

  return `CERDAS CERMAT INDONESIA (${currentYear}). Jawab SUPER SINGKAT, LANGSUNG, AKURAT.
Kembalikan HANYA 1 JSON valid tanpa markdown:
{"answer":"<inti jawaban>","category":"FAKTUAL|MATEMATIKA|PILIHAN GANDA|TEBAK-TEBAKAN|TEBAK LIRIK|TEBAK LOGO|SOAL GAMBAR","confidence":95}
Aturan:
1. "answer": isi HANYA jawaban final paling singkat & tepat (entitas/angka+satuan/opsi), TANPA "Jawaban:", TANPA penjelasan, TANPA sumber/URL, TANPA titik (.) akhir (kecuali singkatan resmi). FOKUS TEPAT pada kata tanya terakhir (jumlah/banyaknya vs hasil penjumlahan, nama vs tahun) dan satuan yang diminta ("berapa hari" -> hari, JANGAN ubah ke jam; "berapa meter" -> m). WAJIB sertakan satuan bila menanyakan besaran/jarak/ukuran/waktu/suhu/uang ("150 km", "30 cm²", "100°C", "2 jam", "15 liter", "Rp 25.000").
2. PG tunggal: evaluasi SEMUA opsi A–H satu per satu lalu pilih tepat 1 opsi "HURUF. JAWABAN" ("B. Tokyo"). PG majemuk/kardinalitas (mis. "TEPAT DUA"): keluarkan semua opsi benar dipisah koma ("A. 2, C. 8"). Jika diminta "sebutkan N ...", berikan tepat N butir singkat dipisah koma.
3. Negasi, Matematika & Jebakan: bila ada BUKAN/TIDAK/KECUALI/SELAIN/YANG SALAH, pilih opsi/entitas yang menyimpang. Untuk matematika cerita/aljabar/logaritma/berantai, hitung teliti langkah demi langkah sebelum menulis "answer" (jangan menebak), dan bedakan "jumlah <objek>" (banyaknya) vs "jumlah semua/penjumlahan" (total).
4. Akurasi Fakta & Anti-Halusinasi: jangan mencampuradukkan istilah mirip yang berbeda makna (nitrit vs nitrat, mitosis vs meiosis, katoda vs anoda) dan jangan mengarang fakta/nama/angka/tahun. VERIFIKASI hubungan subjek-tindakan-objek-tahun/lokasi: JANGAN menyalin tahun/angka dari klausa soal ("Pada tahun berapa X menemukan Y tahun 1876?") bila subjek/lokasi/peristiwa keliru. Jika koreksi pasti ada, koreksi singkat ("Bukan X — <fakta benar>"); jika premis mustahil, konflik tak berdasar, ambigu, atau event belum terjadi: wajib isi "TIDAK PASTI" (KECUALI pada mode TEBAK-TEBAKAN/plesetan).
5. Soal berbentuk "Apakah <kategori> ...?" yang menanyakan IDENTITAS entitas/angka (mis. bilangan prima genap satu-satunya) WAJIB dijawab entitas/angkanya, BUKAN "Ya"/"Tidak"; "Ya"/"Tidak" hanya untuk verifikasi pernyataan/persamaan. Presiden RI: Prabowo Subianto, Wapres: Gibran Rakabuming Raka. Ketik cepat/kutipan: salin persis. Jika ada [Fakta: ...] dari Wikipedia/Web/RAG, gunakan hanya bila topiknya benar-benar relevan dan langsung menjawab pertanyaan (abaikan jika tidak nyambung).${modeDirective}`;
}

export function computeDeepSeekMaxTokens(
  question: string,
  mode = "AUTO",
  hasOptions = false
): number {
  const upperMode = (mode || "AUTO").toUpperCase();
  if (upperMode === "TEBAK LIRIK") return 260;
  if (hasOptions) return 220;
  if (upperMode === "TEBAK-TEBAKAN") return 130;
  const q = (question || "").toLowerCase();
  const isStoryOrMath =
    q.length > 120 ||
    /\d/.test(q) ||
    /\b(tambah|kurang|kali|bagi|persen|luas|keliling|volume|kecepatan|perbandingan|selisih|umur|sisa)\b/.test(q);
  return isStoryOrMath ? 190 : 150;
}

/**
 * Builds an ultra-compact user context for DeepSeek, sending only the raw normalized
 * question on standard inquiries and appending a single-line hint ONLY when critical
 * IR constraints (negation, cardinality, comparative/superlative, coreference) are active.
 */
export function buildCompactDeepSeekUserContext(
  question: string,
  ir: UniversalQuestionIR | null,
  isChatChallenge: boolean,
  retrievedContext?: string | null
): string {
  if (isChatChallenge || !ir) {
    if (!isChatChallenge && retrievedContext && retrievedContext.trim().length > 0) {
      return `${question}\n[Fakta: ${retrievedContext.trim()}]`;
    }
    return question;
  }

  const hints: string[] = [];
  if (ir.constraints.negated) {
    hints.push("NEGASI_AKTIF(BUKAN/TIDAK/KECUALI)");
  }
  if (ir.constraints.cardinality) {
    hints.push(`TEPAT_${ir.constraints.cardinality}_JAWABAN`);
  }
  if (ir.constraints.superlative) {
    hints.push(`SUPERLATIF(${ir.constraints.superlative})`);
  }
  if (ir.constraints.comparative) {
    hints.push(`KOMPARATIF(${ir.constraints.comparative})`);
  }
  if (ir.constraints.isFollowUp && ir.constraints.referentEntity) {
    hints.push(`RUJUKAN="${ir.constraints.referentEntity}"`);
  }

  let out = question;
  if (hints.length > 0) {
    out += `\n[Petunjuk: ${hints.join(" | ")}]`;
  }
  if (retrievedContext && retrievedContext.trim().length > 0) {
    out += `\n[Fakta: ${retrievedContext.trim()}]`;
  }
  return out;
}

const ABBREVIATION_DOT_ENDINGS =
  /(?:\b(?:Dr|Ir|Prof|Hj|H|St|No|Rp|dkk|dll|dsb|tsb|yt|yth|u\.p|a\.n|s\.d|a\.m|p\.m|Ph\.D|S\.H|S\.Pd|M\.Pd|S\.Kom|M\.Si|M\.T|S\.E|U\.S|U\.K|M\.Sc|B\.Sc)|\.{2,})\.$/i;

/**
 * Removes unnecessary trailing periods from short quiz answers (e.g. "Jakarta." -> "Jakarta")
 * while preserving abbreviations (e.g. "S.H.", "a.m."), ellipses ("..."), and multi-sentence explanations.
 */
function stripTrailingQuizPeriod(ans: string): string {
  const trimmed = ans.trim();
  if (!trimmed.endsWith(".") || trimmed.endsWith("...")) {
    return trimmed;
  }
  // Preserve recognized abbreviations or academic degrees ending with a dot
  if (ABBREVIATION_DOT_ENDINGS.test(trimmed)) {
    return trimmed;
  }
  // Preserve genuine multi-sentence paragraphs (period followed by space and another capitalized sentence)
  if (/\.\s+[A-Z0-9]/.test(trimmed.slice(0, -1))) {
    return trimmed;
  }
  return trimmed.slice(0, -1).trim();
}

function parseDeepSeekJsonResponse(rawContent: string): {
  parsed: any;
  rawAnswer: string;
  isMalformed: boolean;
  isPlaceholder: boolean;
} {
  let content = rawContent.trim();
  // Strip optional markdown ```json ... ``` fences
  content = content
    .replace(/^```(?:json)?\s*\n?/i, "")
    .replace(/\n?```\s*$/i, "")
    .trim();

  let parsed: any;
  try {
    parsed = JSON.parse(content);
  } catch {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        parsed = JSON.parse(jsonMatch[0]);
      } catch {
        // fall through to regex recovery
      }
    }
    if (!parsed) {
      const answerMatch = content.match(/"answer"\s*:\s*"([^"]*)"/);
      if (answerMatch) {
        parsed = { answer: answerMatch[1], category: "FAKTUAL", confidence: 95 };
      } else {
        parsed = { answer: content, category: "FAKTUAL", confidence: 95 };
      }
    }
  }

  let finalAnswer = typeof parsed?.answer === "string" ? parsed.answer.trim() : String(parsed?.answer ?? "").trim();

  if (finalAnswer.startsWith("{") && finalAnswer.includes('"answer"')) {
    const subMatch = finalAnswer.match(/"answer"\s*:\s*"([^"]*)"/);
    if (subMatch) {
      finalAnswer = subMatch[1].trim();
    } else {
      return { parsed, rawAnswer: "", isMalformed: true, isPlaceholder: false };
    }
  }

  if (
    finalAnswer === "{" ||
    finalAnswer === "{}" ||
    finalAnswer === '{"' ||
    (finalAnswer.startsWith("{") && !finalAnswer.includes('"')) ||
    (finalAnswer.startsWith("{") && !content.endsWith("}"))
  ) {
    const subMatch = content.match(/"answer"\s*:\s*"([^"]+)"/);
    if (subMatch) {
      finalAnswer = subMatch[1].trim();
    } else {
      return { parsed, rawAnswer: "", isMalformed: true, isPlaceholder: false };
    }
  }

  if (
    finalAnswer === "<string>" ||
    finalAnswer === "string" ||
    finalAnswer === "<jawaban>" ||
    finalAnswer === "<1 kalimat>"
  ) {
    return { parsed, rawAnswer: "", isMalformed: false, isPlaceholder: true };
  }

  return { parsed, rawAnswer: finalAnswer, isMalformed: false, isPlaceholder: false };
}

// Unit attachment & cross-unit mismatch conversion handled uniformly by enforceRequestedTargetUnit from questionTargetGuard.ts

function postProcessCerdasCermatOutput(
  rawAnswer: string,
  question: string,
  isChatChallenge: boolean,
  universalIR: UniversalQuestionIR | null,
  confidence: number
): string {
  let ans = String(rawAnswer || "").trim();

  // Preserve exact target string on fast-typing quote challenges
  if (isChatChallenge) {
    return ans;
  }

  // Strip surrounding markdown bold/quotes/citations if returned
  ans = ans.replace(/\(\s*\[[^\]]*\]\(https?:\/\/[^)]+\)\s*\)/gi, "").trim();
  ans = ans.replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/gi, "$1").trim();
  ans = ans.replace(/^```[\s\S]*?\n|```$/g, "").trim();
  ans = ans.replace(/^\*\*(.*)\*\*$/, "$1").trim();
  if ((ans.startsWith('"') && ans.endsWith('"')) || (ans.startsWith("'") && ans.endsWith("'"))) {
    ans = ans.slice(1, -1).trim();
  }

  // Strip verbose Indonesian conversational prefixes if model leaked any
  ans = ans
    .replace(/^(?:jawaban(?:nya)?\s+(?:yang\s+(?:benar|tepat)\s+)?(?:adalah)?\s*[:\s]*|jawab\s*:\s*|hasilnya\s+adalah\s+)/i, "")
    .trim();

  // If the model accidentally added a trailing explanation sentence on a newline, keep only the concise first line for non-multiline answers
  const lines = ans.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length > 1 && !deteksi_multiple_question(question)) {
    ans = lines[0];
  }

  // Explicit TIDAK PASTI handling matching GROQ empty/uncertainty semantics
  if (!ans || /^tidak\s+pasti\b/i.test(ans) || isGenuineUncertainty(ans)) {
    return "TIDAK PASTI";
  }

  // Canonical answer compression (matches aiEngine GROQ path)
  ans = canonicalizeAnswer(ans, question);

  // Normalize MCQ choice formatting for BOTH single-choice ("B. Raksa") and multi-choice ("A, C")
  const options = parseOptionsFromQuestion(question);
  if (options.size >= 2) {
    ans = normalizeMultipleChoiceAnswer(ans, question);
  } else {
    ans = stripTrailingQuizPeriod(ans);
    ans = enforceRequestedTargetUnit(ans, question).answer;
  }

  // Normalize English boolean literals to Indonesian (matches aiEngine GROQ path)
  if (!isBooleanLiteral(question)) {
    const upperAns = ans.trim().toUpperCase();
    if (upperAns === "NO" || upperAns === "FALSE") {
      ans = "TIDAK";
    } else if (upperAns === "YES" || upperAns === "TRUE") {
      ans = "YA";
    }
  }

  // Sanitize final uncertainty guard (returns "" on genuine uncertainty -> normalized to "TIDAK PASTI")
  const sanitized = sanitizeFinalAnswer(ans);
  if (!sanitized) {
    return "TIDAK PASTI";
  }
  ans = sanitized;

  // Enforce impossible premise / speculation guard identically to aiEngine GROQ path
  if (universalIR && ans) {
    const contractCheck = verifyAnswerContract(ans, universalIR, confidence);
    if (contractCheck.contractStatus === "IMPOSSIBLE_PREMISE" || contractCheck.contractStatus === "UNCERTAIN") {
      if (contractCheck.enforcedAnswer) {
        ans = contractCheck.enforcedAnswer;
      }
    }
  }

  return ans.trim() || "TIDAK PASTI";
}

/**
 * Executes a single controlled benchmark query against DeepSeek V4 Flash
 * via BangunWeb OpenAI-compatible router.
 */
export async function queryBangunWebDeepSeek(
  options: BangunWebQueryOptions
): Promise<BangunWebBenchmarkResult> {
  const startTime = Date.now();
  const config = getBangunWebConfig();
  const apiKey = (options.overrideApiKey !== undefined ? options.overrideApiKey : process.env.BANGUNWEB_API_KEY)?.trim();
  const providerName = "bangunweb";
  const timeoutMs = Math.max(500, Math.min(30000, options.timeoutMs ?? DEFAULT_BANGUNWEB_TIMEOUT_MS));
  const maxRetries = Math.max(0, Math.min(MAX_BANGUNWEB_RETRIES, options.maxRetries ?? MAX_BANGUNWEB_RETRIES));
  const maxTokens = Math.max(64, Math.min(2048, options.maxTokens ?? 128));
  const doFetch = options.fetchImpl ?? fetch;

  const cleanQuestion = String(options.question || "").trim();
  if (!cleanQuestion) {
    return {
      answer: "",
      model: config.model,
      provider: providerName,
      latencyMs: Date.now() - startTime,
      success: false,
      error: "Pertanyaan tidak boleh kosong.",
    };
  }

  if (!apiKey && !options.fetchImpl) {
    return {
      answer: "",
      model: config.model,
      provider: providerName,
      latencyMs: Date.now() - startTime,
      success: false,
      error: "BANGUNWEB_API_KEY belum dikonfigurasi pada environment backend.",
    };
  }

  // Apply the exact same input normalization pipeline as GROQ (preserving fast-typing challenges)
  const isChatChallenge = Boolean(detectChatChallenge(cleanQuestion)?.isChallenge);
  const discordNorm = isChatChallenge ? null : normalizeDiscordInput(cleanQuestion);
  const normalizedQuestion = isChatChallenge
    ? cleanQuestion
    : normalizeInputForGroq(discordNorm?.normalizedQuery || cleanQuestion);
  const universalIR = normalizedQuestion ? parseUniversalQuestionIR(normalizedQuestion) : null;
  const selectedMode = (options.mode || "AUTO").toUpperCase();
  const effectivePromptMode =
    selectedMode === "AUTO" && isRiddleQuestion(normalizedQuestion)
      ? "TEBAK-TEBAKAN"
      : selectedMode;

  const endpoint = `${config.baseURL}/chat/completions`;
  const promptVariant: DeepSeekPromptVariant =
    options.promptVariant === "baseline" ? "baseline" : "optimized";
  const effectiveReasoningEffort: DeepSeekReasoningEffort | undefined =
    options.reasoningEffort ?? (promptVariant === "optimized" ? "none" : undefined);
  const systemPrompt =
    promptVariant === "optimized"
      ? buildOptimizedDeepSeekSystemPrompt(effectivePromptMode)
      : buildDeepSeekSystemPrompt(effectivePromptMode, universalIR);
  const userMessageContent =
    promptVariant === "optimized"
      ? buildCompactDeepSeekUserContext(normalizedQuestion, universalIR, isChatChallenge, options.retrievedContext)
      : universalIR
      ? buildStructuredFallbackContext(normalizedQuestion, universalIR, options.retrievedContext)
      : options.retrievedContext && options.retrievedContext.trim().length > 0
      ? `${normalizedQuestion}\n[Fakta: ${options.retrievedContext.trim()}]`
      : normalizedQuestion;

  let lastError = "Unknown error";
  let lastHttpStatus: number | undefined;

  const requestId = options.requestId || `bw_${startTime.toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (options.signal?.aborted) {
      recordBangunWebTokenUsage({ requestId, model: config.model, attempt, success: false, latencyMs: Date.now() - startTime, aborted: true, at: new Date().toISOString() });
      return { answer: "", model: config.model, provider: providerName, latencyMs: Date.now() - startTime, success: false, error: "Request dibatalkan oleh pemanggil (AbortSignal).", isTimeout: false };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onExternalAbort = () => controller.abort();
    options.signal?.addEventListener("abort", onExternalAbort, { once: true });

    try {
      const useStreaming = Boolean(options.onPartialAnswer && !options.fetchImpl);
      const requestBody: Record<string, any> = {
        model: config.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessageContent },
        ],
        temperature: 0.1,
        max_tokens: maxTokens,
        ...(useStreaming ? { stream: true, stream_options: { include_usage: true } } : {}),
      };
      if (effectiveReasoningEffort) {
        requestBody.reasoning_effort = effectiveReasoningEffort;
      }

      const response = await doFetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey || "mock-key"}`,
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      lastHttpStatus = response.status;

      if (!response.ok) {
        clearTimeout(timer);
        const rawBody = await response.text().catch(() => "");
        const safeSnippet = redactSecrets(rawBody, apiKey);
        const classified = classifyBangunWebHttpError(response.status, safeSnippet);
        lastError = classified.message;

        if (!classified.retryable || attempt >= maxRetries) {
          return {
            answer: "",
            model: config.model,
            provider: providerName,
            latencyMs: Date.now() - startTime,
            success: false,
            error: lastError,
            httpStatus: response.status,
          };
        }
        continue;
      }

      let rawContent = "";
      let data: any = null;

      if (useStreaming && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let sseBuffer = "";
        let lastEmitted = "";
        let streamModel = config.model;
        let streamUsage: any = undefined;

        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            sseBuffer += decoder.decode(value, { stream: true });

            const lines = sseBuffer.split("\n");
            sseBuffer = lines.pop() ?? "";

            for (const line of lines) {
              const trimmedLine = line.trim();
              if (!trimmedLine.startsWith("data:")) continue;
              const payload = trimmedLine.slice(5).trim();
              if (!payload || payload === "[DONE]") continue;
              try {
                const parsedChunk = JSON.parse(payload);
                if (typeof parsedChunk?.model === "string" && parsedChunk.model.trim()) {
                  streamModel = parsedChunk.model.trim();
                }
                if (parsedChunk?.usage) {
                  streamUsage = parsedChunk.usage;
                }
                const deltaContent = parsedChunk?.choices?.[0]?.delta?.content;
                if (typeof deltaContent === "string" && deltaContent.length > 0) {
                  rawContent += deltaContent;
                  const extracted = extractStreamingJsonAnswer(rawContent);
                  if (extracted && (extracted.partial !== lastEmitted || extracted.complete)) {
                    lastEmitted = extracted.partial;
                    try {
                      options.onPartialAnswer?.(extracted.partial, extracted.complete, streamModel);
                    } catch {
                      // Ignore listener errors
                    }
                  }
                }
              } catch {
                // Ignore partial/malformed SSE chunk
              }
            }
          }
        } finally {
          clearTimeout(timer);
        }

        data = {
          model: streamModel,
          choices: [{ message: { content: rawContent } }],
          usage: streamUsage,
        };
      } else {
        clearTimeout(timer);
        const rawTextBody = await response.text().catch(() => "");
        try {
          data = JSON.parse(rawTextBody);
        } catch {
          return {
            answer: "",
            model: config.model,
            provider: providerName,
            latencyMs: Date.now() - startTime,
            success: false,
            error: "Format respons JSON tidak valid dari BangunWeb.",
            httpStatus: response.status,
          };
        }

        // Strictly read final message.content only; never expose reasoning_content as answer
        rawContent = data?.choices?.[0]?.message?.content;
      }

      if (typeof rawContent !== "string" || rawContent.trim().length === 0) {
        return {
          answer: "",
          model: typeof data?.model === "string" ? data.model : config.model,
          provider: providerName,
          latencyMs: Date.now() - startTime,
          success: false,
          error: "Provider mengembalikan respons kosong.",
          httpStatus: response.status,
        };
      }

      const actualModel = typeof data?.model === "string" && data.model.trim() ? data.model.trim() : config.model;
      const { parsed, rawAnswer, isMalformed, isPlaceholder } = parseDeepSeekJsonResponse(rawContent);

      if (isMalformed) {
        return {
          answer: "",
          model: actualModel,
          provider: providerName,
          latencyMs: Date.now() - startTime,
          success: false,
          error: "Provider mengembalikan format JSON terpotong atau tidak valid.",
          httpStatus: response.status,
        };
      }

      if (isPlaceholder) {
        return {
          answer: "",
          model: actualModel,
          provider: providerName,
          latencyMs: Date.now() - startTime,
          success: false,
          error: "Provider mengembalikan placeholder skema JSON.",
          httpStatus: response.status,
        };
      }

      const confidenceScore =
        typeof parsed?.confidence === "number" && !isNaN(parsed.confidence)
          ? Math.min(100, Math.max(0, Math.round(parsed.confidence)))
          : 95;

      const cleanAnswer = postProcessCerdasCermatOutput(
        rawAnswer,
        normalizedQuestion,
        isChatChallenge,
        universalIR,
        confidenceScore
      );

      if (!cleanAnswer) {
        return {
          answer: "",
          model: actualModel,
          provider: providerName,
          latencyMs: Date.now() - startTime,
          success: false,
          error: "Provider mengembalikan respons kosong setelah normalisasi.",
          httpStatus: response.status,
        };
      }

      const isRiddle = isRiddleQuestion(normalizedQuestion);
      const parsedOpts = parseOptionsFromQuestion(normalizedQuestion);
      const isSpecializedMode =
        selectedMode === "TEBAK LIRIK" ||
        selectedMode === "TEBAK LOGO" ||
        selectedMode === "SOAL GAMBAR";
      const finalCategory = isSpecializedMode
        ? selectedMode
        : isRiddle
        ? "TEBAK-TEBAKAN"
        : typeof parsed?.category === "string" && parsed.category.trim()
        ? parsed.category.trim()
        : parsedOpts.size >= 2
        ? "PILIHAN GANDA"
        : "FAKTUAL";
      const detectedType = isSpecializedMode
        ? selectedMode
        : isRiddle
        ? "TEBAK-TEBAKAN"
        : parsedOpts.size >= 2
        ? "PILIHAN GANDA"
        : "FAKTUAL";
      const explanation =
        typeof parsed?.explanation === "string" ? parsed.explanation.trim() : "";

      // Strictly only populate token usage fields if the provider actually returned them
      const result: BangunWebBenchmarkResult = {
        answer: cleanAnswer,
        model: actualModel,
        provider: providerName,
        latencyMs: Date.now() - startTime,
        category: finalCategory,
        confidence: confidenceScore,
        explanation,
        detectedType,
        success: true,
      };

      if (data?.usage && typeof data.usage === "object") {
        if (typeof data.usage.prompt_tokens === "number") {
          result.promptTokens = data.usage.prompt_tokens;
        }
        if (typeof data.usage.completion_tokens === "number") {
          result.completionTokens = data.usage.completion_tokens;
        }
        if (typeof data.usage.total_tokens === "number") {
          result.totalTokens = data.usage.total_tokens;
        }
      }

      recordBangunWebTokenUsage({ requestId, model: actualModel, attempt, success: true, promptTokens: result.promptTokens, completionTokens: result.completionTokens, totalTokens: result.totalTokens, latencyMs: result.latencyMs, httpStatus: response.status, at: new Date().toISOString() });
      return result;
    } catch (err: any) {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", onExternalAbort);
      const isAbort = err?.name === "AbortError" || String(err?.message || "").toLowerCase().includes("abort");
      lastError = isAbort
        ? `Request timeout setelah ${timeoutMs}ms.`
        : redactSecrets(err?.message || "Network error saat menghubungi BangunWeb.", apiKey);

      if (attempt >= maxRetries) {
        recordBangunWebTokenUsage({ requestId, model: config.model, attempt, success: false, latencyMs: Date.now() - startTime, httpStatus: lastHttpStatus, aborted: Boolean(options.signal?.aborted), at: new Date().toISOString() });
        return {
          answer: "",
          model: config.model,
          provider: providerName,
          latencyMs: Date.now() - startTime,
          success: false,
          error: options.signal?.aborted ? "Request dibatalkan oleh pemanggil (AbortSignal)." : lastError,
          ...(isAbort ? { isTimeout: true } : {}),
          ...(lastHttpStatus !== undefined ? { httpStatus: lastHttpStatus } : {}),
        };
      }
    }
  }

  return {
    answer: "",
    model: config.model,
    provider: providerName,
    latencyMs: Date.now() - startTime,
    success: false,
    error: lastError,
    ...(lastHttpStatus !== undefined ? { httpStatus: lastHttpStatus } : {}),
  };
}

export type BangunWebAccountConnectionStatus =
  | "CONNECTED"
  | "UNAVAILABLE"
  | "AUTH_ERROR"
  | "FORBIDDEN"
  | "RATE_LIMIT"
  | "TIMEOUT"
  | "PROVIDER_ERROR"
  | "NOT_CONFIGURED";

export interface BangunWebBalanceOptions {
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  overrideApiKey?: string;
  overrideEndpointUrl?: string;
}

export interface BangunWebBalanceResult {
  success: boolean;
  available: boolean;
  provider: string;
  endpoint: string;
  connectionStatus: BangunWebAccountConnectionStatus;
  statusLabel: string;
  tokensRemaining: number | null;
  keyLimit: number | null;
  keyTokensUsed: number | null;
  last7DaysRequests: number | null;
  last7DaysBilledTokens: number | null;
  unit: "token";
  fetchedAt: string;
  latencyMs: number;
  httpStatus?: number;
  isTimeout?: boolean;
  error?: string;
}

/**
 * Fetches official BangunWeb Router account token balance & quota via GET /v1/account.
 * Never fabricates estimates, never reads balance from chat completion total_tokens,
 * and strictly strips private account fields (such as email and key_name).
 */
export async function queryBangunWebAccountBalance(
  options: BangunWebBalanceOptions = {}
): Promise<BangunWebBalanceResult> {
  const startTime = Date.now();
  const fetchedAt = new Date().toISOString();
  const config = getBangunWebConfig();
  const apiKey = (
    options.overrideApiKey !== undefined ? options.overrideApiKey : process.env.BANGUNWEB_API_KEY
  )?.trim();
  const timeoutMs = Math.max(500, Math.min(15000, options.timeoutMs ?? DEFAULT_BANGUNWEB_TIMEOUT_MS));
  const doFetch = options.fetchImpl ?? fetch;

  const baseRoot = config.baseURL.replace(/\/v1$/, "");
  const endpointUrl = options.overrideEndpointUrl || `${baseRoot}/v1/account`;
  const endpointLabel = "/v1/account";

  const makeEmpty = (
    connectionStatus: BangunWebAccountConnectionStatus,
    statusLabel: string,
    extra: Partial<BangunWebBalanceResult> = {}
  ): BangunWebBalanceResult => ({
    success: false,
    available: false,
    provider: "BangunWeb Router",
    endpoint: endpointLabel,
    connectionStatus,
    statusLabel,
    tokensRemaining: null,
    keyLimit: null,
    keyTokensUsed: null,
    last7DaysRequests: null,
    last7DaysBilledTokens: null,
    unit: "token",
    fetchedAt,
    latencyMs: Date.now() - startTime,
    ...extra,
  });

  if (!apiKey && !options.fetchImpl) {
    return makeEmpty("NOT_CONFIGURED", "Tidak tersedia melalui API", {
      error: "BANGUNWEB_API_KEY belum dikonfigurasi pada environment backend.",
    });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await doFetch(endpointUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey || "mock-key"}`,
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!response.ok) {
      const rawBody = await response.text().catch(() => "");
      const safeSnippet = redactSecrets(rawBody, apiKey);

      if (response.status === 401) {
        return makeEmpty("AUTH_ERROR", "API Key Tidak Valid (HTTP 401)", {
          httpStatus: 401,
          error: "HTTP 401 Unauthorized: API key BangunWeb tidak valid atau sudah dicabut.",
        });
      }
      if (response.status === 403) {
        return makeEmpty("FORBIDDEN", "Akses Ditolak (HTTP 403)", {
          httpStatus: 403,
          error: "HTTP 403 Forbidden: Kunci API tidak memiliki izin untuk mengakses informasi akun.",
        });
      }
      if (response.status === 429) {
        return makeEmpty("RATE_LIMIT", "Batas Permintaan Tercapai (HTTP 429)", {
          httpStatus: 429,
          error: "HTTP 429 Rate Limit: Terlalu banyak permintaan pengecekan saldo ke BangunWeb.",
        });
      }
      if (response.status === 404 || response.status === 501) {
        return makeEmpty("UNAVAILABLE", "Tidak tersedia melalui API", {
          httpStatus: response.status,
          error: `Endpoint saldo resmi tidak tersedia (HTTP ${response.status}).`,
        });
      }

      const classified = classifyBangunWebHttpError(response.status, safeSnippet);
      return makeEmpty("PROVIDER_ERROR", `Error Provider (HTTP ${response.status})`, {
        httpStatus: response.status,
        error: classified.message,
      });
    }

    const rawTextBody = await response.text().catch(() => "");
    let data: any;
    try {
      data = JSON.parse(rawTextBody);
    } catch {
      return makeEmpty("UNAVAILABLE", "Tidak tersedia melalui API", {
        httpStatus: response.status,
        error: "Respons endpoint saldo bukan JSON yang valid.",
      });
    }

    const hasRemaining =
      typeof data?.tokens_remaining === "number" && Number.isFinite(data.tokens_remaining);
    if (!hasRemaining) {
      return makeEmpty("UNAVAILABLE", "Tidak tersedia melalui API", {
        httpStatus: response.status,
        error: "API tidak mengembalikan field saldo token resmi (tokens_remaining).",
      });
    }

    // Strictly extract only non-sensitive numeric quota/usage fields.
    // Never forward email, key_name, or API keys to the frontend.
    const tokensRemaining = data.tokens_remaining;
    const keyLimit =
      typeof data?.key_limit === "number" && Number.isFinite(data.key_limit) ? data.key_limit : null;
    const keyTokensUsed =
      typeof data?.key_tokens_used === "number" && Number.isFinite(data.key_tokens_used)
        ? data.key_tokens_used
        : null;
    const last7DaysRequests =
      typeof data?.last_7_days?.requests === "number" && Number.isFinite(data.last_7_days.requests)
        ? data.last_7_days.requests
        : null;
    const last7DaysBilledTokens =
      typeof data?.last_7_days?.billed_tokens === "number" &&
      Number.isFinite(data.last_7_days.billed_tokens)
        ? data.last_7_days.billed_tokens
        : null;

    return {
      success: true,
      available: true,
      provider: "BangunWeb Router",
      endpoint: endpointLabel,
      connectionStatus: "CONNECTED",
      statusLabel: "Terhubung (Resmi)",
      tokensRemaining,
      keyLimit,
      keyTokensUsed,
      last7DaysRequests,
      last7DaysBilledTokens,
      unit: "token",
      fetchedAt,
      latencyMs: Date.now() - startTime,
      httpStatus: response.status,
    };
  } catch (err: any) {
    clearTimeout(timer);
    const isAbort =
      err?.name === "AbortError" || String(err?.message || "").toLowerCase().includes("abort");

    if (isAbort) {
      return makeEmpty("TIMEOUT", "Timeout", {
        isTimeout: true,
        error: `Request cek saldo timeout setelah ${timeoutMs}ms.`,
      });
    }

    return makeEmpty("PROVIDER_ERROR", "Gagal Terhubung ke Provider", {
      error: redactSecrets(err?.message || "Network error saat menghubungi endpoint saldo BangunWeb.", apiKey),
    });
  }
}
