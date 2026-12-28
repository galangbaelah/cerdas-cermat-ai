/**
 * Pillar 2 — Serper.dev Fast Google Search Index Client (~200-350ms)
 * Location: server/serperSearch.ts
 *
 * Queries the live Google Search index (`gl: "id", hl: "id"`) via Serper.dev
 * when `SERPER_API_KEY` is configured, extracting Google AnswerBox, KnowledgeGraph
 * attributes, and top organic snippets for Search-First Grounded Answering.
 * Strictly zero Q/A content in console logs.
 */
import "./envLoader";
import { isDailyVolatileQuery, isFreshnessQuery, type TavilySearchResultItem, type WebSearchExecutionResult } from "./tavilySearch";
import { toCurrentSearchQuery } from "../shared/changingFact";
import { pickRelevantSnippet } from "./searchSnippet";

const SERPER_ENDPOINT = "https://google.serper.dev/search";
const DEFAULT_SERPER_TIMEOUT_MS = 1600;
const STATIC_TTL_MS = 10 * 60 * 1000;
const FRESH_TTL_MS = 2 * 60 * 1000;
const MAX_SERPER_CACHE = 150;

interface SerperResponse {
  answerBox?: { answer?: string; snippet?: string; title?: string; link?: string };
  knowledgeGraph?: {
    title?: string;
    type?: string;
    description?: string;
    descriptionLink?: string;
    attributes?: Record<string, string>;
  };
  organic?: Array<{ title?: string; link?: string; snippet?: string; date?: string }>;
}

interface SerperCacheEntry {
  results: TavilySearchResultItem[];
  formattedContext: string;
  directAnswer?: string;
  timestamp: number;
  ttlMs: number;
}

const serperCache = new Map<string, SerperCacheEntry>();
const inflightSerper = new Map<string, Promise<WebSearchExecutionResult>>();

export function isSerperAvailable(): boolean {
  const key = process.env.SERPER_API_KEY;
  return Boolean(key && key.trim().length > 0);
}

function normalizeSerperKey(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function executeSerperSearch(
  query: string,
  options: { timeoutMs?: number; signal?: AbortSignal } = {}
): Promise<WebSearchExecutionResult> {
  const startTime = Date.now();
  const cleanQuery = (query || "").trim();
  if (!cleanQuery || !isSerperAvailable()) {
    return {
      success: false,
      query: cleanQuery,
      results: [],
      formattedContext: "",
      cached: false,
      latencyMs: 0,
      error: !cleanQuery ? "Empty query" : "SERPER_API_KEY not configured",
    };
  }

  const cacheKey = normalizeSerperKey(cleanQuery);
  const cached = serperCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp <= cached.ttlMs) {
    serperCache.delete(cacheKey);
    serperCache.set(cacheKey, cached);
    return {
      success: true,
      query: cleanQuery,
      ...(cached.directAnswer ? { answer: cached.directAnswer } : {}),
      results: cached.results,
      formattedContext: cached.formattedContext,
      cached: true,
      latencyMs: Date.now() - startTime,
    };
  }

  const inflight = inflightSerper.get(cacheKey);
  if (inflight) return await inflight;

  const worker = (async (): Promise<WebSearchExecutionResult> => {
    const apiKey = (process.env.SERPER_API_KEY || "").trim();
    const timeoutMs = options.timeoutMs ?? DEFAULT_SERPER_TIMEOUT_MS;
    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    if (options.signal) {
      if (options.signal.aborted) controller.abort();
      else options.signal.addEventListener("abort", onExternalAbort, { once: true });
    }
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const search = (recency?: "qdr:d" | "qdr:w") => fetch(SERPER_ENDPOINT, {
        method: "POST",
        headers: {
          "X-API-KEY": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          q: toCurrentSearchQuery(cleanQuery),
          gl: "id",
          hl: "id",
          num: 4,
          ...(recency ? { tbs: recency } : {}),
        }),
        signal: controller.signal,
      });

      const isDaily = isDailyVolatileQuery(cleanQuery);
      let response = await search(isDaily ? "qdr:d" : undefined);
      let data: SerperResponse = response.ok ? await response.json() : {};
      // Same policy as Tavily: widen an empty day to a week, never to undated results.
      if (isDaily && response.ok && !data.answerBox && !data.organic?.length) {
        response = await search("qdr:w");
        if (response.ok) data = await response.json();
      }

      const latencyMs = Date.now() - startTime;
      if (!response.ok) {
        return {
          success: false,
          query: cleanQuery,
          results: [],
          formattedContext: "",
          cached: false,
          latencyMs,
          error: `Serper HTTP ${response.status}`,
        };
      }

      const results: TavilySearchResultItem[] = [];
      const contextLines: string[] = ["[FAKTA INDEKS GOOGLE SEARCH TERVERIFIKASI]"];
      let directAnswer: string | undefined = undefined;

      if (data.answerBox) {
        const abAns = (data.answerBox.answer || data.answerBox.snippet || "").trim();
        if (abAns) {
          directAnswer = data.answerBox.answer?.trim();
          contextLines.push(`- Google Answer Box: ${abAns}`);
          results.push({
            title: data.answerBox.title || "Google Answer Box",
            url: data.answerBox.link || "https://www.google.com",
            content: abAns.slice(0, 320),
            score: 0.99,
          });
        }
      }

      if (data.knowledgeGraph) {
        const kg = data.knowledgeGraph;
        const attrs = kg.attributes
          ? Object.entries(kg.attributes)
              .slice(0, 6)
              .map(([k, v]) => `${k}: ${v}`)
              .join("; ")
          : "";
        const kgSummary = [kg.title, kg.type ? `(${kg.type})` : "", kg.description || "", attrs]
          .filter(Boolean)
          .join(" — ")
          .trim();
        if (kgSummary) {
          contextLines.push(`- Google Knowledge Graph: ${kgSummary}`);
          results.push({
            title: kg.title || "Google Knowledge Graph",
            url: kg.descriptionLink || "https://www.google.com",
            content: kgSummary.slice(0, 360),
            score: 0.97,
          });
        }
      }

      for (const item of (data.organic || []).slice(0, 4)) {
        const title = (item.title || "").trim();
        const snippet = (item.snippet || "").trim();
        const url = (item.link || "").trim();
        if (!title && !snippet) continue;
        results.push({
          title: title || "Google Search",
          url,
          content: (item.date ? `[${item.date}] ${snippet}` : snippet).slice(0, 320),
          score: 0.9,
        });
        contextLines.push(`- ${title}${item.date ? ` [${item.date}]` : ""}: ${pickRelevantSnippet(snippet, cleanQuery, 220)}`);
      }

      const formattedContext = results.length > 0 ? contextLines.join("\n") : "";
      const ttlMs = isFreshnessQuery(cleanQuery) ? FRESH_TTL_MS : STATIC_TTL_MS;

      if (results.length > 0) {
        if (serperCache.size >= MAX_SERPER_CACHE) {
          const oldest = serperCache.keys().next().value;
          if (oldest) serperCache.delete(oldest);
        }
        serperCache.set(cacheKey, {
          results,
          formattedContext,
          directAnswer,
          timestamp: Date.now(),
          ttlMs,
        });
      }

      console.log(`[SERPER SEARCH] Retrieved ${results.length} Google results (${latencyMs}ms)`);
      return {
        success: results.length > 0,
        query: cleanQuery,
        ...(directAnswer ? { answer: directAnswer } : {}),
        results,
        formattedContext,
        cached: false,
        latencyMs,
      };
    } catch (err) {
      return {
        success: false,
        query: cleanQuery,
        results: [],
        formattedContext: "",
        cached: false,
        latencyMs: Date.now() - startTime,
        error: err instanceof Error ? err.message : "Serper failed",
      };
    } finally {
      clearTimeout(timer);
      if (options.signal) {
        options.signal.removeEventListener("abort", onExternalAbort);
      }
    }
  })();

  inflightSerper.set(cacheKey, worker);
  try {
    return await worker;
  } finally {
    inflightSerper.delete(cacheKey);
  }
}
