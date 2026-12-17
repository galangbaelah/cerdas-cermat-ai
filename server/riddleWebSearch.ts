/**
 * Live Web Search Enrichment for Unseen Tebak-Tebakan / Wordplay / Jokes
 * Location: server/riddleWebSearch.ts
 *
 * Triggered ONLY when a TEBAK-TEBAKAN / riddle query is NOT solved by the
 * 0 ms Local Riddle Bank. Uses:
 * 1. In-memory 24h TTL cache + inflight deduplication (0 ms on repeat).
 * 2. Tavily Search API (if TAVILY_API_KEY is configured).
 * 3. BangunWeb Live Web Search (`gpt-6-luna-search`) using BANGUNWEB_API_KEY
 *    with strict AbortController timeout so latency stays bounded.
 */

import "./envLoader";
import { executeTavilySearch, isTavilyAvailable, TavilySearchResultItem } from "./tavilySearch";
import { isGenuineUncertainty, sanitizeFinalAnswer } from "./quizUtils";
import { recordBangunWebTokenUsage, extractBangunWebUsageNumbers } from "./bangunWebEngine";

export type WebSearchIntent = "RIDDLE" | "LYRICS" | "FRESHNESS";

export interface RiddleWebSearchResult {
  success: boolean;
  query: string;
  directAnswer: string;
  formattedContext: string;
  results: TavilySearchResultItem[];
  searchEngineUsed: "TAVILY" | "WEB_SEARCH" | "NONE";
  latencyMs: number;
  cached: boolean;
  promptTokens?: number;
  completionTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
  billedTokens?: number;
  error?: string;
}

const DEFAULT_RIDDLE_WEB_TIMEOUT_MS = 3600;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_SIZE = 500;

interface CacheItem {
  result: RiddleWebSearchResult;
  expiresAt: number;
}

const riddleWebCache = new Map<string, CacheItem>();
const inflightQueries = new Map<string, Promise<RiddleWebSearchResult>>();

function normalizeCacheKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\w\s\d]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getCached(key: string): RiddleWebSearchResult | null {
  const hit = riddleWebCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    riddleWebCache.delete(key);
    return null;
  }
  return { ...hit.result, cached: true, latencyMs: 0 };
}

function setCached(key: string, result: RiddleWebSearchResult, ttlMs = CACHE_TTL_MS): void {
  if (!result.success) return;
  if (riddleWebCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = riddleWebCache.keys().next().value;
    if (oldestKey !== undefined) riddleWebCache.delete(oldestKey);
  }
  riddleWebCache.set(key, {
    result: { ...result, cached: false },
    expiresAt: Date.now() + ttlMs,
  });
}

/**
 * Strips inline markdown citations like `([liputan6.com](https://...))` or `[text](url)`
 * from web-search-grounded outputs while preserving the actual punchline text.
 */
export function stripMarkdownCitations(raw: string): string {
  let out = String(raw || "");
  out = out.replace(/\(\s*\[[^\]]*\]\(https?:\/\/[^)]+\)\s*\)/gi, "");
  out = out.replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/gi, "$1");
  out = out.replace(/https?:\/\/\S+/gi, "");
  out = out.replace(/\*\*(.*?)\*\*/g, "$1");
  out = out.replace(/\*(.*?)\*/g, "$1");
  out = out.replace(/\(\s*\)/g, "");
  out = out.replace(/\s+/g, " ").trim();
  // Remove trailing punctuation only if it's a dangling citation separator like " —" or "."
  out = out.replace(/[\s\-—–]+$/g, "").trim();
  return out;
}

function extractConciseDirectAnswer(rawText: string): string {
  const cleaned = stripMarkdownCitations(rawText)
    .replace(/^(?:jawabannya(?:\s+adalah)?|jawaban|yaitu)\s*[:\-]?\s*/i, "")
    .trim();
  if (!cleaned) return "";
  if (/(?:nggak|tidak|gak)\s+tahu\b/i.test(cleaned)) return "";

  let firstLine = cleaned.split("\n")[0].trim();
  // If format is "<Answer> — <short explanation>", extract the crisp punchline
  const dashSplit = firstLine.split(/\s*(?:—|–|\s-\s)\s*/);
  if (dashSplit.length >= 2 && dashSplit[0].trim().length >= 2 && dashSplit[0].trim().split(/\s+/).length <= 5) {
    firstLine = dashSplit[0].trim();
  }
  const sanitized = sanitizeFinalAnswer(firstLine.replace(/\.$/, ""));
  if (!sanitized || isGenuineUncertainty(sanitized)) return "";
  return sanitized;
}

async function queryBangunWebSearchModel(
  question: string,
  timeoutMs: number,
  intent: WebSearchIntent = "RIDDLE",
  signal?: AbortSignal,
  requestId?: string
): Promise<{
  rawText: string;
  directAnswer: string;
  results: TavilySearchResultItem[];
  latencyMs: number;
  promptTokens?: number;
  completionTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
  billedTokens?: number;
  error?: string;
}> {
  const t0 = Date.now();
  const effectiveRequestId = requestId || `bwsearch_${t0.toString(36)}`;
  const apiKey = process.env.BANGUNWEB_API_KEY?.trim();
  if (!apiKey) {
    return {
      rawText: "",
      directAnswer: "",
      results: [],
      latencyMs: Date.now() - t0,
      error: "BANGUNWEB_API_KEY belum tersedia.",
    };
  }

  const baseURL = (process.env.BANGUNWEB_BASE_URL || "https://router.bangunweb.com/v1")
    .trim()
    .replace(/\/+$/, "");

  const systemSearchPrompt =
    intent === "LYRICS"
      ? "Cari lirik lagu, judul lagu, dan penyanyinya di web. Jawab SUPER SINGKAT 1 baris (format '<Judul Lagu> - <Penyanyi>' atau tepat baris lanjutan liriknya bila diminta melengkapi), tanpa link dan tanpa basa-basi."
      : intent === "FRESHNESS"
      ? "Cari fakta terbaru/terkini yang akurat di web/berita untuk pertanyaan ini. Jawab SUPER SINGKAT 1-2 kalimat padat berisi fakta inti yang dicari, tanpa link dan tanpa kata pengantar."
      : "Cari jawaban tebak-tebakan / plesetan / teka-teki Indonesia ini di Google/web. " +
        "Jawab SUPER SINGKAT 1 baris (hanya inti jawabannya, boleh 1 keterangan pendek bila perlu), tanpa link, tanpa kata pengantar.";

  if (signal?.aborted) {
    recordBangunWebTokenUsage({
      requestId: effectiveRequestId,
      model: "gpt-6-luna-search",
      attempt: 0,
      success: false,
      latencyMs: Date.now() - t0,
      aborted: true,
      caller: "web-search",
      errorCode: "CALLER_ABORTED",
      at: new Date().toISOString(),
    });
    return {
      rawText: "",
      directAnswer: "",
      results: [],
      latencyMs: Date.now() - t0,
      error: "Pencarian web dibatalkan.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener("abort", onExternalAbort, { once: true });

  try {
    const response = await fetch(`${baseURL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-6-luna-search",
        messages: [
          {
            role: "system",
            content: systemSearchPrompt,
          },
          { role: "user", content: question },
        ],
        max_tokens: intent === "FRESHNESS" ? 130 : 95,
      }),
      signal: controller.signal,
    });

    clearTimeout(timer);
    signal?.removeEventListener("abort", onExternalAbort);
    if (!response.ok) {
      recordBangunWebTokenUsage({
        requestId: effectiveRequestId,
        model: "gpt-6-luna-search",
        attempt: 0,
        success: false,
        latencyMs: Date.now() - t0,
        httpStatus: response.status,
        caller: "web-search",
        errorCode: `HTTP_${response.status}`,
        at: new Date().toISOString(),
      });
      return {
        rawText: "",
        directAnswer: "",
        results: [],
        latencyMs: Date.now() - t0,
        error: `HTTP ${response.status} dari pencarian web`,
      };
    }

    let data: any;
    try {
      data = await response.json();
    } catch {
      recordBangunWebTokenUsage({
        requestId: effectiveRequestId,
        model: "gpt-6-luna-search",
        attempt: 0,
        success: false,
        latencyMs: Date.now() - t0,
        httpStatus: response.status,
        caller: "web-search",
        errorCode: "INVALID_JSON",
        at: new Date().toISOString(),
      });
      return {
        rawText: "",
        directAnswer: "",
        results: [],
        latencyMs: Date.now() - t0,
        error: "Respons JSON pencarian web tidak valid.",
      };
    }

    const searchModel = typeof data?.model === "string" && data.model.trim() ? data.model.trim() : "gpt-6-luna-search";
    const usageNums = extractBangunWebUsageNumbers(data?.usage);
    recordBangunWebTokenUsage({
      requestId: effectiveRequestId,
      model: searchModel,
      attempt: 0,
      success: true,
      ...usageNums,
      latencyMs: Date.now() - t0,
      httpStatus: response.status,
      caller: "web-search",
      at: new Date().toISOString(),
    });
    const msg = data?.choices?.[0]?.message;
    const rawContent = typeof msg?.content === "string" ? msg.content.trim() : "";
    const cleanText = stripMarkdownCitations(rawContent);
    const directAnswer = extractConciseDirectAnswer(cleanText);

    const annotations = Array.isArray(msg?.annotations) ? msg.annotations : [];
    const results: TavilySearchResultItem[] = [];
    const seenUrls = new Set<string>();
    for (const ann of annotations) {
      const cit = ann?.url_citation;
      const url = typeof cit?.url === "string" ? cit.url.trim() : "";
      if (!url || seenUrls.has(url)) continue;
      seenUrls.add(url);
      let title = typeof cit?.title === "string" ? cit.title.trim() : "";
      if (!title) {
        try {
          title = new URL(url).hostname.replace(/^www\./, "");
        } catch {
          title = "Referensi Web";
        }
      }
      results.push({
        title,
        url,
        content: cleanText,
      });
    }

    return {
      rawText: cleanText,
      directAnswer,
      results,
      latencyMs: Date.now() - t0,
      ...usageNums,
    };
  } catch (err: any) {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onExternalAbort);
    const isAbort = err?.name === "AbortError" || String(err?.message || "").toLowerCase().includes("abort");
    recordBangunWebTokenUsage({
      requestId: effectiveRequestId,
      model: "gpt-6-luna-search",
      attempt: 0,
      success: false,
      latencyMs: Date.now() - t0,
      aborted: Boolean(signal?.aborted || isAbort),
      caller: "web-search",
      errorCode: signal?.aborted ? "CALLER_ABORTED" : isAbort ? "TIMEOUT" : "NETWORK_ERROR",
      at: new Date().toISOString(),
    });
    return {
      rawText: "",
      directAnswer: "",
      results: [],
      latencyMs: Date.now() - t0,
      error: isAbort ? `Timeout pencarian web (${timeoutMs}ms)` : err?.message,
    };
  }
}

function buildRiddleFocusedContext(
  question: string,
  results: TavilySearchResultItem[]
): string {
  const stopWords = new Set([
    "apa", "yang", "apaan", "kenapa", "mengapa", "bagaimana", "siapa",
    "berapa", "dimana", "di", "ke", "dari", "dan", "atau", "kalau", "jika",
    "bila", "selalu", "paling", "suka", "bisa", "tidak", "tak", "ada",
  ]);
  const keywords = question
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));

  const lines: string[] = [];
  results.slice(0, 3).forEach((item, idx) => {
    const raw = String(item.content || "").replace(/\s+/g, " ").trim();
    let snippet = raw;
    if (raw.length > 550) {
      const lower = raw.toLowerCase();
      let bestPos = -1;
      for (const kw of keywords) {
        const pos = lower.indexOf(kw);
        if (pos !== -1) {
          bestPos = pos;
          break;
        }
      }
      if (bestPos === -1) {
        bestPos = lower.search(/\bjawab(?:an)?\s*:/);
      }
      const start = bestPos > 80 ? bestPos - 80 : 0;
      snippet = (start > 0 ? "..." : "") + raw.slice(start, start + 550) + (start + 550 < raw.length ? "..." : "");
    }
    lines.push(`[${idx + 1}] ${item.title}\nKutipan: "${snippet}"`);
  });
  return `Hasil Pencarian Web Tebak-Tebakan:\n${lines.join("\n")}`;
}

/**
 * Unified live web search (Tavily -> BangunWeb Web Search) with 24h cache (15m for freshness).
 */
export async function searchWebContextForQuery(
  question: string,
  options?: { timeoutMs?: number; intent?: WebSearchIntent; signal?: AbortSignal; requestId?: string; skipTavily?: boolean }
): Promise<RiddleWebSearchResult> {
  const startTime = Date.now();
  const cleanQuestion = String(question || "").trim();
  const intent: WebSearchIntent = options?.intent ?? "RIDDLE";
  if (cleanQuestion.length < 4) {
    return {
      success: false,
      query: cleanQuestion,
      directAnswer: "",
      formattedContext: "",
      results: [],
      searchEngineUsed: "NONE",
      latencyMs: 0,
      cached: false,
    };
  }

  const cacheKey = `${intent}:${normalizeCacheKey(cleanQuestion)}`;
  const cached = getCached(cacheKey);
  if (cached) {
    const { promptTokens: _p, completionTokens: _c, reasoningTokens: _r, totalTokens: _t, billedTokens: _b, ...cachedNoTokens } = cached;
    return cachedNoTokens;
  }

  const existingInflight = inflightQueries.get(cacheKey);
  if (existingInflight) {
    return existingInflight;
  }

  const runPromise = (async (): Promise<RiddleWebSearchResult> => {
    const totalTimeout = Math.max(800, Math.min(6000, options?.timeoutMs ?? DEFAULT_RIDDLE_WEB_TIMEOUT_MS));
    const ttlOverride = intent === "FRESHNESS" ? 15 * 60 * 1000 : CACHE_TTL_MS;

    // 1. Optional Tavily Search if key is configured and caller has not already tried it
    if (!options?.skipTavily && isTavilyAvailable()) {
      const tavilyQuery =
        intent === "RIDDLE"
          ? `${cleanQuestion} jawaban tebak tebakan`
          : intent === "LYRICS"
          ? `${cleanQuestion} lirik lagu penyanyi`
          : cleanQuestion;
      const tavilyRes = await executeTavilySearch(tavilyQuery, {
        overrideTimeoutMs: Math.min(1800, totalTimeout),
        includeAnswer: true,
      });
      if (tavilyRes.success && tavilyRes.results.length > 0) {
        const directSummary = tavilyRes.answer ? extractConciseDirectAnswer(tavilyRes.answer) : "";
        const focusedContext = buildRiddleFocusedContext(cleanQuestion, tavilyRes.results);
        const enrichedContext = tavilyRes.answer
          ? `Ringkasan Jawaban Web: ${stripMarkdownCitations(tavilyRes.answer)}\n\n${focusedContext}`
          : focusedContext;
        const resObj: RiddleWebSearchResult = {
          success: true,
          query: cleanQuestion,
          directAnswer: directSummary,
          formattedContext: enrichedContext,
          results: tavilyRes.results,
          searchEngineUsed: "TAVILY",
          latencyMs: Date.now() - startTime,
          cached: false,
        };
        setCached(cacheKey, resObj, ttlOverride);
        return resObj;
      }
    }

    // 2. Built-in Live Web Search via BangunWeb (`gpt-6-luna-search`) within remaining budget
    const remainingBudget = totalTimeout - (Date.now() - startTime);
    if (remainingBudget < 500) {
      return {
        success: false,
        query: cleanQuestion,
        directAnswer: "",
        formattedContext: "",
        results: [],
        searchEngineUsed: "NONE",
        latencyMs: Date.now() - startTime,
        cached: false,
        error: "Anggaran waktu pencarian web habis.",
      };
    }
    const webRes = await queryBangunWebSearchModel(
      cleanQuestion,
      Math.min(3000, remainingBudget),
      intent,
      options?.signal,
      options?.requestId
    );
    if (webRes.rawText) {
      const searchSuffix =
        intent === "RIDDLE"
          ? " jawaban tebak tebakan"
          : intent === "LYRICS"
          ? " lirik lagu"
          : "";
      const results =
        webRes.results.length > 0
          ? webRes.results
          : [
              {
                title: "Pencarian Web Live (BangunWeb Search)",
                url: `https://www.google.com/search?q=${encodeURIComponent(cleanQuestion + searchSuffix)}`,
                content: webRes.rawText,
              },
            ];

      const labelPrefix =
        intent === "LYRICS"
          ? "Hasil Pencarian Web Lirik Lagu"
          : intent === "FRESHNESS"
          ? "Hasil Pencarian Web Fakta Terbaru"
          : "Hasil Pencarian Google/Web untuk tebak-tebakan ini";
      const formattedContext = `${labelPrefix}: ${webRes.rawText}`;
      const resObj: RiddleWebSearchResult = {
        success: true,
        query: cleanQuestion,
        directAnswer: webRes.directAnswer,
        formattedContext,
        results,
        searchEngineUsed: "WEB_SEARCH",
        latencyMs: Date.now() - startTime,
        cached: false,
        ...(webRes.promptTokens !== undefined ? { promptTokens: webRes.promptTokens } : {}),
        ...(webRes.completionTokens !== undefined ? { completionTokens: webRes.completionTokens } : {}),
        ...(webRes.reasoningTokens !== undefined ? { reasoningTokens: webRes.reasoningTokens } : {}),
        ...(webRes.totalTokens !== undefined ? { totalTokens: webRes.totalTokens } : {}),
        ...(webRes.billedTokens !== undefined ? { billedTokens: webRes.billedTokens } : {}),
      };
      if (riddleWebCache.size >= MAX_CACHE_SIZE) {
        const oldestKey = riddleWebCache.keys().next().value;
        if (oldestKey !== undefined) riddleWebCache.delete(oldestKey);
      }
      riddleWebCache.set(cacheKey, {
        result: { ...resObj, cached: false },
        expiresAt: Date.now() + ttlOverride,
      });
      return resObj;
    }

    return {
      success: false,
      query: cleanQuestion,
      directAnswer: "",
      formattedContext: "",
      results: [],
      searchEngineUsed: "NONE",
      latencyMs: Date.now() - startTime,
      cached: false,
      error: webRes.error || "Pencarian web tidak mengembalikan hasil.",
    };
  })();

  inflightQueries.set(cacheKey, runPromise);
  try {
    return await runPromise;
  } finally {
    inflightQueries.delete(cacheKey);
  }
}

/**
 * Searches the live web/Google for unseen Indonesian tebak-tebakan / plesetan
 * not present in the local bank.
 */
export async function searchWebForUnseenRiddle(
  question: string,
  options?: { timeoutMs?: number; signal?: AbortSignal; requestId?: string }
): Promise<RiddleWebSearchResult> {
  return searchWebContextForQuery(question, {
    timeoutMs: options?.timeoutMs,
    signal: options?.signal,
    requestId: options?.requestId,
    intent: "RIDDLE",
  });
}
