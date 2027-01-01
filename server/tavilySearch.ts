/**
 * Tavily Fast Web Search Integration Module
 * Location: server/tavilySearch.ts
 *
 * Implements:
 * 1. Safe, server-side Tavily Search API client (zero frontend key exposure).
 * 2. Two-tier in-memory TTL caching (24h for static facts, 15m for dynamic/fresh news).
 * 3. Strict 2500ms timeout with AbortController to protect latency.
 * 4. Graceful failover and error boundary (HTTP 429, timeout, network failure, missing key).
 * 5. Formatting of high-relevance search snippets into LLM-ready context.
 */

import "./envLoader";
import { asksChangingFact, toCurrentSearchQuery } from "../shared/changingFact";
import { pickRelevantSnippet, sourceDomain } from "./searchSnippet";

export interface TavilySearchResultItem {
  title: string;
  url: string;
  content: string;
  score?: number;
}

export interface TavilySearchApiResponse {
  query: string;
  results?: TavilySearchResultItem[];
  answer?: string;
  response_time?: number;
}

export interface WebSearchExecutionResult {
  success: boolean;
  query: string;
  answer?: string;
  results: TavilySearchResultItem[];
  formattedContext: string;
  cached: boolean;
  latencyMs: number;
  error?: string;
}

interface SearchCacheEntry {
  answer?: string;
  results: TavilySearchResultItem[];
  formattedContext: string;
  timestamp: number;
  ttlMs: number;
}

const TAVILY_SEARCH_ENDPOINT = "https://api.tavily.com/search";
const DEFAULT_SEARCH_TIMEOUT_MS = 2500;
const STATIC_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const FRESHNESS_CACHE_TTL_MS = 15 * 60 * 1000;   // 15 minutes

export const MAX_SEARCH_CACHE_SIZE = 1000;
const MAX_SNIPPET_CHARS = 220;

// In-memory search cache (keyed by normalized query)
const searchCache = new Map<string, SearchCacheEntry>();

// Inflight search promise deduplication map
const inflightSearches = new Map<string, Promise<WebSearchExecutionResult>>();

/**
 * Checks if Tavily API key is available in environment
 */
export function isTavilyAvailable(): boolean {
  const key = process.env.TAVILY_API_KEY;
  return Boolean(key && key.trim().length > 0);
}

/**
 * Determines whether a query is temporal/freshness-sensitive
 */
export function isFreshnessQuery(query: string): boolean {
  if (!query) return false;
  if (asksChangingFact(query)) return true;
  const q = query.toLowerCase();
  const isClearlyHistorical = /\b(pertama|ke-?1|kedua|ketiga|terdahulu|zaman\s+dulu|orde\s+baru|soekarno|soeharto|19\d{2})\b/i.test(q);
  if (
    !isClearlyHistorical &&
    (/\b(sedang\s+menjabat|menjabat\s+(?:pada|saat|sekarang|sebagai)|pejabat\s+(?:saat\s+ini|sekarang)|masa\s+jabatan)\b/i.test(q) ||
      /\b(ketua\s+(?:ma|mahkamah\s+agung|mk|mahkamah\s+konstitusi|mpr|dpr|dpd|bpk|ky|kpk)|menteri\s+keuangan|menkeu|kapolri|panglima\s+tni|jaksa\s+agung|gubernur\s+(?:bank\s+indonesia|bi)|paus\s+terpilih|sri\s+paus|konklaf)\b/i.test(q) ||
      (/\b(peraih\s+nobel|pemenang\s+nobel|hadiah\s+nobel)\b/i.test(q) && /\b(202[4-9]|terbaru|terkini|tahun\s+ini|terakhir|saat\s+ini)\b/i.test(q)) ||
      /\b(januari|january|jan|februari|february|feb|maret|march|mar|april|apr|mei|may|juni|june|jun|juli|july|jul|agustus|august|agu|agt|aug|september|sept|sep|oktober|october|okt|oct|november|nopember|nov|nop|desember|december|des|dec)\.?\s+202[4-9]\b/i.test(q))
  ) {
    return true;
  }
  const isStaticOrHistoricalLast =
    /\b(raja|sultan|kaisar|kerajaan|dinasti|nabi|rasul|huruf|abjad|unsur|planet|perang\s+dunia|zaman|abad|khulafaur|bab|ayat|juz)\s+terakhir\b/i.test(q);
  const hasRecentLast =
    !isStaticOrHistoricalLast &&
    !isClearlyHistorical &&
    /\b((?:\d+\s+)?(?:hari|minggu|pekan|bulan|tahun|laga|pertandingan|babak|pemilu|pilpres|piala\s+dunia|musim|edisi|juara|update|rilis|episode)\s+terakhir|terakhir\s+(?:ini|kali|tercatat))\b/i.test(q);
  const isIknLiveStatus =
    /\b(ikn|ibu\s+kota\s+nusantara)\b/i.test(q) &&
    /\b(presiden|keppres|resmi|pindah|pemindahan|menjabat|status|ibu\s+kota\s+negara|berfungsi|sudah|belum)\b/i.test(q);
  return (
    hasRecentLast ||
    isIknLiveStatus ||
    /\b(sekarang|saat\s+ini|terbaru|terkini|hari\s+ini|kemarin|minggu\s+ini|bulan\s+ini|tahun\s+ini|202[5-9]|skor|pertandingan|juara\s+terbaru|presiden\s+saat\s+ini|menteri\s+saat\s+ini|cuaca|kurs|harga\s+(?:emas|perak|saham|bitcoin|dolar)|gempa|berita)\b/i.test(q)
  );
}

/**
 * Values that change every day (rates, commodity prices, weather, "hari ini").
 * An explicit year means a historical value, which must not be date-filtered.
 */
export function isDailyVolatileQuery(query: string): boolean {
  if (!isFreshnessQuery(query) || /\b(?:19|20)\d{2}\b/.test(query)) return false;
  return /\b(hari\s+ini|kurs|nilai\s+tukar|cuaca|harga\s+(?:emas|perak|saham|bitcoin|dolar|minyak))\b/i.test(query);
}

/**
 * Determines whether Tavily web search should be invoked.
 * Strictly prevents searching if query is already solved by LOCAL, or is pure math,
 * riddle, or unanchored anaphora.
 */
export function shouldPerformWebSearch(
  query: string,
  options?: {
    hasLocalSolution?: boolean;
    isMath?: boolean;
    isRiddle?: boolean;
    isGibberish?: boolean;
    isAnaphora?: boolean;
  }
): boolean {
  if (!isTavilyAvailable()) return false;
  if (!query || typeof query !== "string") return false;
  const q = query.trim();
  if (q.length < 3) return false;

  // 1. Guard against local solvers: If LOCAL already knows, NEVER search!
  if (options?.hasLocalSolution) return false;
  if (options?.isMath) return false;
  if (options?.isRiddle) return false;
  if (options?.isGibberish) return false;
  if (options?.isAnaphora) return false;

  return true;
}

/**
 * Cleans and normalizes query string for cache key
 */
function normalizeQueryForCache(rawQuery: string): string {
  return rawQuery
    .toLowerCase()
    .replace(/[^\w\s\d]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Formats raw search results into concise context for Groq/Gemini
 */
export function formatTavilyContext(query: string, results: TavilySearchResultItem[], asOf?: Date): string {
  if (!results || results.length === 0) return "";

  const lines: string[] = [`FAKTA DARI PENCARIAN WEB TEPERCAYA (TAVILY):`];
  if (asOf) {
    const today = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "Asia/Jakarta" }).format(asOf);
    lines.push(`Hari ini: ${today}. Pakai nama dan angka dari kutipan bertanggal paling baru; abaikan kutipan bertanggal lama. Bila jabatan sedang diisi pejabat sementara atau pelaksana tugas, dialah jawabannya.`);
  }

  results.slice(0, 3).forEach((item, idx) => {
    const cleanTitle = (item.title || "").trim();
    const domain = sourceDomain(item.url || "");
    const snippet = pickRelevantSnippet(item.content || "", query, MAX_SNIPPET_CHARS);
    lines.push(`[${idx + 1}] ${cleanTitle}${domain ? ` (${domain})` : ""}: ${snippet}`);
  });

  return lines.join("\n");
}

export interface TavilySearchOptions {
  overrideTimeoutMs?: number;
  includeAnswer?: boolean;
  simulateError?: "RATE_LIMIT" | "TIMEOUT" | "EMPTY" | "CONFLICTING";
}

/**
 * Executes a fast, cached web search query via Tavily Search API
 * Includes inflight request deduplication and LRU cache bounding
 */
export async function executeTavilySearch(
  query: string,
  optionsInput?: number | TavilySearchOptions
): Promise<WebSearchExecutionResult> {
  const startTime = Date.now();
  const cleanQuery = query.trim();
  const cacheKey = normalizeQueryForCache(cleanQuery);

  const options: TavilySearchOptions =
    typeof optionsInput === "number"
      ? { overrideTimeoutMs: optionsInput }
      : optionsInput || {};

  const overrideTimeoutMs = options.overrideTimeoutMs || DEFAULT_SEARCH_TIMEOUT_MS;

  // 1. Check in-memory search cache
  const cachedEntry = searchCache.get(cacheKey);
  if (cachedEntry) {
    const isExpired = Date.now() - cachedEntry.timestamp > cachedEntry.ttlMs;
    if (!isExpired) {
      searchCache.delete(cacheKey);
      searchCache.set(cacheKey, cachedEntry);
      const latencyMs = Date.now() - startTime;
      console.log(`[TAVILY SEARCH] Cache HIT (${latencyMs}ms)`);
      return {
        success: true,
        query: cleanQuery,
        ...(cachedEntry.answer ? { answer: cachedEntry.answer } : {}),
        results: cachedEntry.results,
        formattedContext: cachedEntry.formattedContext,
        cached: true,
        latencyMs,
      };
    } else {
      searchCache.delete(cacheKey);
    }
  }

  // 2. Inflight request deduplication
  const existingInflight = inflightSearches.get(cacheKey);
  if (existingInflight) {
    console.log(`[TAVILY SEARCH] Inflight request deduplication active`);
    return await existingInflight;
  }

  // 3. Execution worker wrapped in promise
  const searchPromise = (async (): Promise<WebSearchExecutionResult> => {
    // 3a. Check simulation hooks for testing
    if (options.simulateError === "RATE_LIMIT") {
      const latencyMs = Date.now() - startTime;
      return {
        success: false,
        query: cleanQuery,
        results: [],
        formattedContext: "",
        cached: false,
        latencyMs,
        error: "HTTP 429: Too Many Requests (Rate Limit / Quota Exceeded)",
      };
    }

    if (options.simulateError === "TIMEOUT") {
      const latencyMs = Date.now() - startTime;
      return {
        success: false,
        query: cleanQuery,
        results: [],
        formattedContext: "",
        cached: false,
        latencyMs,
        error: `Search request timed out after ${overrideTimeoutMs}ms`,
      };
    }

    if (options.simulateError === "EMPTY") {
      const latencyMs = Date.now() - startTime;
      return {
        success: true,
        query: cleanQuery,
        results: [],
        formattedContext: "",
        cached: false,
        latencyMs,
      };
    }

    if (options.simulateError === "CONFLICTING") {
      const results: TavilySearchResultItem[] = [
        {
          title: "Sumber A: Laporan Peristiwa",
          url: "https://example.com/sumber-a",
          content: "Kandidat X dikabarkan memenangkan kompetisi menurut hitungan awal.",
          score: 0.9,
        },
        {
          title: "Sumber B: Klarifikasi Resmi",
          url: "https://example.com/sumber-b",
          content: "Kandidat Y dinyatakan sebagai pemenang resmi oleh dewan juri.",
          score: 0.9,
        },
      ];
      const formattedContext = formatTavilyContext(cleanQuery, results);
      return {
        success: true,
        query: cleanQuery,
        results,
        formattedContext,
        cached: false,
        latencyMs: Date.now() - startTime,
      };
    }

    // 3b. Validate API key availability
    const apiKey = process.env.TAVILY_API_KEY;
    if (!apiKey || apiKey.trim().length === 0) {
      return {
        success: false,
        query: cleanQuery,
        results: [],
        formattedContext: "",
        cached: false,
        latencyMs: Date.now() - startTime,
        error: "TAVILY_API_KEY is not configured",
      };
    }

    // 3c. Prepare search payload
    const isFresh = isFreshnessQuery(cleanQuery);
    const ttlMs = isFresh ? FRESHNESS_CACHE_TTL_MS : STATIC_CACHE_TTL_MS;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), overrideTimeoutMs);

    try {
      console.log(`[TAVILY SEARCH] Executing web search (freshness=${isFresh})...`);

      const search = (timeRange?: "day" | "week") => fetch(TAVILY_SEARCH_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          api_key: apiKey.trim(),
          query: toCurrentSearchQuery(cleanQuery),
          search_depth: "basic",
          include_answer: options.includeAnswer ? "basic" : false,
          include_images: false,
          include_raw_content: false,
          max_results: 3,
          ...(timeRange ? { time_range: timeRange } : {}),
        }),
        signal: controller.signal,
      });

      const isDaily = isDailyVolatileQuery(cleanQuery);
      let response = await search(isDaily ? "day" : undefined);
      let data: TavilySearchApiResponse = response.ok ? await response.json() : { query: cleanQuery };
      // Nothing indexed today yet: widen to a week, never to undated old articles.
      if (isDaily && response.ok && !data.results?.length) {
        response = await search("week");
        if (response.ok) data = await response.json();
      }

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        const latencyMs = Date.now() - startTime;
        console.warn(`[TAVILY SEARCH] API error HTTP ${response.status} (${latencyMs}ms): ${errText.slice(0, 100)}`);
        return {
          success: false,
          query: cleanQuery,
          results: [],
          formattedContext: "",
          cached: false,
          latencyMs,
          error: `HTTP ${response.status}: ${errText.slice(0, 80)}`,
        };
      }

      const tavilyAnswer = typeof data.answer === "string" ? data.answer.trim() : "";
      const results = (data.results || []).map((r) => ({
        title: r.title || "",
        url: r.url || "",
        content: r.content || "",
        score: r.score,
      }));

      const formattedContext = formatTavilyContext(cleanQuery, results, isFresh ? new Date() : undefined);
      const latencyMs = Date.now() - startTime;

      // LRU Eviction & Cache insertion
      if (results.length > 0) {
        if (searchCache.size >= MAX_SEARCH_CACHE_SIZE) {
          const oldestKey = searchCache.keys().next().value;
          if (oldestKey) searchCache.delete(oldestKey);
        }
        searchCache.set(cacheKey, {
          ...(tavilyAnswer ? { answer: tavilyAnswer } : {}),
          results,
          formattedContext,
          timestamp: Date.now(),
          ttlMs,
        });
      }

      console.log(`[TAVILY SEARCH] Successfully retrieved ${results.length} results (${latencyMs}ms)`);

      return {
        success: true,
        query: cleanQuery,
        ...(tavilyAnswer ? { answer: tavilyAnswer } : {}),
        results,
        formattedContext,
        cached: false,
        latencyMs,
      };
    } catch (err: any) {
      clearTimeout(timeoutId);
      const latencyMs = Date.now() - startTime;
      const isTimeout = err?.name === "AbortError" || String(err?.message || "").includes("aborted");
      const errMsg = isTimeout
        ? `Search request timed out after ${overrideTimeoutMs}ms`
        : err?.message || "Unknown network error";

      console.warn(`[TAVILY SEARCH] Failed (${latencyMs}ms): ${errMsg}`);

      return {
        success: false,
        query: cleanQuery,
        results: [],
        formattedContext: "",
        cached: false,
        latencyMs,
        error: errMsg,
      };
    }
  })();

  inflightSearches.set(cacheKey, searchPromise);
  try {
    return await searchPromise;
  } finally {
    inflightSearches.delete(cacheKey);
  }
}

/**
 * Returns current cache diagnostics & stats
 */
export function getSearchCacheStats(): {
  size: number;
  maxSize: number;
  inflightCount: number;
} {
  return {
    size: searchCache.size,
    maxSize: MAX_SEARCH_CACHE_SIZE,
    inflightCount: inflightSearches.size,
  };
}

/**
 * Utility to clear the in-memory search cache (e.g. for testing)
 */
export function clearSearchCache(): void {
  searchCache.clear();
}
