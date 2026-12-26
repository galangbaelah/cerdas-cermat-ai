/**
 * Live Wikipedia Indonesia (+ English fallback) Factual Grounding Engine
 * Location: server/wikiSearch.ts
 *
 * Zero-API-key live factual lookup via MediaWiki Action API (`generator=search` + `extracts`)
 * returning structured TavilySearchResultItem[] citations in a single fast HTTP call.
 */

import "./envLoader";
import { TavilySearchResultItem } from "./tavilySearch";
import { recordHandledCatch } from "../shared/catchTelemetry";

interface MediaWikiPage {
  index?: number;
  title?: string;
  extract?: string;
  fullurl?: string;
}

interface MediaWikiQueryResponse {
  query?: {
    pages?: Record<string, MediaWikiPage>;
  };
}

export interface WikiSearchExecutionResult {
  success: boolean;
  query: string;
  searchTerms: string;
  results: TavilySearchResultItem[];
  formattedContext: string;
  sourceLanguage: "id" | "en" | "none";
  cached: boolean;
  latencyMs: number;
  error?: string;
}

interface WikiCacheEntry {
  results: TavilySearchResultItem[];
  formattedContext: string;
  sourceLanguage: "id" | "en" | "none";
  searchTerms: string;
  timestamp: number;
  ttlMs: number;
}

const DEFAULT_WIKI_TIMEOUT_MS = 2200;
const STATIC_CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const FRESHNESS_CACHE_TTL_MS = 15 * 60 * 1000;   // 15 minutes
const MAX_WIKI_CACHE_SIZE = 500;

const wikiCache = new Map<string, WikiCacheEntry>();
const inflightWikiSearches = new Map<string, Promise<WikiSearchExecutionResult>>();

function normalizeCacheKey(q: string): string {
  return q
    .toLowerCase()
    .replace(/[^\w\s\d]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isFreshQuery(q: string): boolean {
  return /\b(sekarang|saat\s+ini|terbaru|terkini|hari\s+ini|tahun\s+ini|2025|2026|2027|terakhir|presiden\s+saat\s+ini|menteri|juara\s+terbaru)\b/i.test(
    q
  );
}

/**
 * Extracts concise keyword-rich Wikipedia search terms from a natural quiz question.
 * Strips question words and multiple-choice options while preserving named entities.
 */
export function buildWikiSearchTerms(rawQuestion: string): string {
  let q = (rawQuestion || "").trim();
  // Remove MCQ options (A. ... B. ... C. ...) so search focuses on the stem
  q = q.replace(/\s+(?:[A-E]\s*[\.\:\)]\s+[\s\S]*)$/i, "");
  q = q.replace(/\n+[A-E]\s*[\.\:\)]\s+[\s\S]*/gi, "");

  const cleaned = q
    .replace(/[?!.,"“”'()\[\]{}:;]+/g, " ")
    .replace(
      /\b(apakah|apa|siapakah|siapa|dimanakah|di\s+manakah|di\s+mana|dimana|kapan|kapankah|mengapa|kenapa|bagaimana|bagaimanakah|berapakah|berapa|manakah|mana|sebutkan|jelaskan|tuliskan|adalah|merupakan|ialah|yakni|yaitu|yang|terletak|berada|berasal|dari|dalam|pada|untuk|oleh|dengan|tentang|mengenai|nama|sebutan|julukan|negara|kota|tahun|tanggal|paling|saat\s+ini|sekarang|itu|tersebut|ini)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();

  // Keep at most 8 meaningful words to avoid over-constraining MediaWiki search
  const words = (cleaned.length >= 3 ? cleaned : q).split(/\s+/).filter(Boolean);
  return words.slice(0, 8).join(" ").trim();
}

export function shouldAttemptWikiLookup(question: string): boolean {
  if (!question || typeof question !== "string") return false;
  const q = question.trim();
  if (q.length < 6 || q.length > 350) return false;
  // Skip pure math arithmetic expressions
  if (/^[\d\s+\-*/^=().,%÷×]+$/.test(q)) return false;
  if (/\b(ketik\s+ulang|salin\s+kalimat|tebak[\s-]+tebakan)\b/i.test(q)) return false;

  const terms = buildWikiSearchTerms(q);
  if (terms.length < 3) return false;

  // Require either a named proper-noun entity (capitalized token after word #1 / acronym)
  // or a concrete encyclopedic topic keyword, so generic reverse-trivia descriptions
  // ("Negara yang memiliki...") do not pull unrelated noise pages from Indonesian Wikipedia.
  const hasNonInitialCapitalEntity = /\s+[A-Z][a-zA-Z0-9-]{2,}/.test(q) || /\b[A-Z]{2,}\b/.test(q);
  const hasEncyclopedicTopic =
    /\b(perjanjian|kerajaan|kesultanan|pasal|perang|revolusi|konferensi|sumpah|dekrit|bpupki|ppki|uud|pancasila|bhinneka|proklamasi|kmb|linggajati|renville|roem|presiden|wakil\s+presiden|menteri|pahlawan|gunung|sungai|danau|selat|pulau|samudera|samudra|benua|planet|galaksi|unsur|senyawa|penemu|pencipta|sutradara|penulis|novelis|nobel|piala\s+dunia|olimpiade|motogp|formula\s+1|juara\s+dunia|sejarah|dinasti|kekaisaran)\b/i.test(
      q
    );

  return hasNonInitialCapitalEntity || hasEncyclopedicTopic;
}

function formatWikiContext(query: string, results: TavilySearchResultItem[], lang: "id" | "en"): string {
  if (!results.length) return "";
  const header = lang === "id" ? "FAKTA WIKIPEDIA INDONESIA:" : "FAKTA WIKIPEDIA:";
  const lines: string[] = [header, `Topik: "${query}"`];

  results.slice(0, 3).forEach((item, idx) => {
    const cleanContent = (item.content || "").replace(/\s+/g, " ").trim();
    const snippet = cleanContent.length > 320 ? `${cleanContent.slice(0, 317)}...` : cleanContent;
    lines.push(`[${idx + 1}] ${item.title}: ${snippet}`);
  });

  return lines.join("\n");
}

async function queryWikipediaEdition(
  lang: "id" | "en",
  searchTerms: string,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<TavilySearchResultItem[]> {
  if (externalSignal?.aborted) return [];
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const apiUrl =
    `https://${lang}.wikipedia.org/w/api.php` +
    `?action=query` +
    `&generator=search` +
    `&gsrsearch=${encodeURIComponent(searchTerms)}` +
    `&gsrlimit=3` +
    `&prop=extracts|info` +
    `&inprop=url` +
    `&exintro=1` +
    `&explaintext=1` +
    `&exchars=480` +
    `&format=json` +
    `&origin=*`;

  try {
    const res = await fetch(apiUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "CerdasCermatAI/1.0 (https://localhost:3000)",
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return [];
    const data = (await res.json()) as MediaWikiQueryResponse;
    const pagesObj = data?.query?.pages;
    if (!pagesObj || typeof pagesObj !== "object") return [];

    const pages: MediaWikiPage[] = Object.values(pagesObj);
    pages.sort((a, b) => (a?.index ?? 999) - (b?.index ?? 999));

    const queryTokens = searchTerms
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 4);

    const results: TavilySearchResultItem[] = [];
    for (const p of pages) {
      const title = String(p?.title || "").trim();
      const extract = String(p?.extract || "").replace(/\s+/g, " ").trim();
      const fullurl =
        String(p?.fullurl || "").trim() ||
        `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, "_"))}`;
      if (!title || !extract || extract.length < 25) continue;
      // Skip disambiguation notices with little info
      if (/dapat merujuk kepada|may refer to/i.test(extract) && extract.length < 120) continue;

      // Relevance guard: when >= 2 meaningful search tokens exist, require at least 2 matches (or a title match)
      if (queryTokens.length >= 2) {
        const titleLower = title.toLowerCase();
        const combinedLower = `${titleLower} ${extract.toLowerCase()}`;
        const hitCount = queryTokens.filter((tok) => combinedLower.includes(tok)).length;
        const titleHit = queryTokens.some((tok) => titleLower.includes(tok));
        if (!titleHit && hitCount < Math.min(2, queryTokens.length)) {
          continue;
        }
      }

      results.push({
        title: `${title} (${lang === "id" ? "Wikipedia ID" : "Wikipedia EN"})`,
        url: fullurl,
        content: extract,
        score: Math.max(0.5, 1 - (typeof p?.index === "number" ? p.index * 0.1 : 0.1)),
      });
    }

    return results.slice(0, 3);
  } catch (err: unknown) {
    recordHandledCatch("wikiSearch.fetch", err);
    return [];
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export async function executeWikiSearch(
  query: string,
  options?: { timeoutMs?: number; signal?: AbortSignal }
): Promise<WikiSearchExecutionResult> {
  const startTime = Date.now();
  const cleanQuery = (query || "").trim();
  const searchTerms = buildWikiSearchTerms(cleanQuery);
  const cacheKey = normalizeCacheKey(searchTerms || cleanQuery);
  const timeoutMs = Math.max(600, Math.min(4000, options?.timeoutMs ?? DEFAULT_WIKI_TIMEOUT_MS));
  const externalSignal = options?.signal;

  if (externalSignal?.aborted) {
    return {
      success: false,
      query: cleanQuery,
      searchTerms,
      results: [],
      formattedContext: "",
      sourceLanguage: "none",
      cached: false,
      latencyMs: Date.now() - startTime,
      error: "Aborted",
    };
  }

  if (!searchTerms || searchTerms.length < 2) {
    return {
      success: false,
      query: cleanQuery,
      searchTerms,
      results: [],
      formattedContext: "",
      sourceLanguage: "none",
      cached: false,
      latencyMs: Date.now() - startTime,
      error: "Kata kunci pencarian Wikipedia terlalu pendek.",
    };
  }

  // 1. Check LRU cache
  const cachedEntry = wikiCache.get(cacheKey);
  if (cachedEntry) {
    if (Date.now() - cachedEntry.timestamp <= cachedEntry.ttlMs) {
      wikiCache.delete(cacheKey);
      wikiCache.set(cacheKey, cachedEntry);
      return {
        success: cachedEntry.results.length > 0,
        query: cleanQuery,
        searchTerms: cachedEntry.searchTerms,
        results: cachedEntry.results,
        formattedContext: cachedEntry.formattedContext,
        sourceLanguage: cachedEntry.sourceLanguage,
        cached: true,
        latencyMs: Date.now() - startTime,
      };
    }
    wikiCache.delete(cacheKey);
  }

  // 2. Inflight dedup (only for un-abortable calls so one caller's abort never cancels another)
  if (!externalSignal) {
    const existing = inflightWikiSearches.get(cacheKey);
    if (existing) {
      return await existing;
    }
  }

  const worker = (async (): Promise<WikiSearchExecutionResult> => {
    // Try Indonesian Wikipedia first
    let lang: "id" | "en" | "none" = "id";
    let results = await queryWikipediaEdition("id", searchTerms, timeoutMs, externalSignal);

    // Fallback to English Wikipedia if Indonesian Wikipedia returned nothing and time remains
    const elapsed = Date.now() - startTime;
    const remaining = timeoutMs - elapsed;
    if (!externalSignal?.aborted && results.length === 0 && remaining >= 650) {
      const enResults = await queryWikipediaEdition("en", searchTerms, remaining, externalSignal);
      if (enResults.length > 0) {
        results = enResults;
        lang = "en";
      } else {
        lang = "none";
      }
    } else if (results.length === 0) {
      lang = "none";
    }

    const formattedContext =
      !externalSignal?.aborted && results.length > 0 && lang !== "none"
        ? formatWikiContext(cleanQuery, results, lang)
        : "";
    const latencyMs = Date.now() - startTime;
    const ttlMs = isFreshQuery(cleanQuery) ? FRESHNESS_CACHE_TTL_MS : STATIC_CACHE_TTL_MS;

    if (!externalSignal?.aborted && results.length > 0) {
      if (wikiCache.size >= MAX_WIKI_CACHE_SIZE) {
        const oldestKey = wikiCache.keys().next().value;
        if (oldestKey) wikiCache.delete(oldestKey);
      }
      wikiCache.set(cacheKey, {
        results,
        formattedContext,
        sourceLanguage: lang,
        searchTerms,
        timestamp: Date.now(),
        ttlMs,
      });
      console.log(`[WIKI SEARCH] Found ${results.length} (${lang}) results in ${latencyMs}ms`);
    }

    return {
      success: !externalSignal?.aborted && results.length > 0,
      query: cleanQuery,
      searchTerms,
      results: externalSignal?.aborted ? [] : results,
      formattedContext,
      sourceLanguage: externalSignal?.aborted ? "none" : lang,
      cached: false,
      latencyMs,
      ...(externalSignal?.aborted ? { error: "Aborted" } : {}),
    };
  })();

  if (!externalSignal) {
    inflightWikiSearches.set(cacheKey, worker);
    try {
      return await worker;
    } finally {
      inflightWikiSearches.delete(cacheKey);
    }
  }
  return await worker;
}
