/**
 * Pillar 4 — Strict 4-Pipe Zero-Steal Query Router & Parallel Speculative Grounding
 * Location: server/fourPipeRouter.ts
 *
 * Categorizes every Cerdas Cermat question into one of 4 strict pipes:
 * 1. PIPE_1_DETERMINISTIC_MATH       -> Math, formulas, conversions, sequences (0-3 ms)
 * 2. PIPE_2_VERIFIED_KNOWLEDGE_GRAPH -> O(1) Knowledge Graph / FactBank (0-2 ms)
 * 3. PIPE_3_SEARCH_FIRST_GROUNDED    -> Fresh facts & unfamiliar entities: Serper/Tavily + Wikipedia, then Groq
 * 4. PIPE_4_COMPLEX_REASONING        -> Everything else: direct to the model (Groq first, DeepSeek backup)
 */
import type { QuestionTarget } from "../shared/questionTargetParser";
import { executeSerperSearch, isSerperAvailable } from "./serperSearch";
import { executeTavilySearch, isTavilyAvailable, type TavilySearchResultItem } from "./tavilySearch";
import { executeWikiSearch, shouldAttemptWikiLookup } from "./wikiSearch";

export type QuizExecutionPipe =
  | "PIPE_1_DETERMINISTIC_MATH"
  | "PIPE_2_VERIFIED_KNOWLEDGE_GRAPH"
  | "PIPE_3_SEARCH_FIRST_GROUNDED"
  | "PIPE_4_COMPLEX_REASONING";

export interface PipeClassificationInput {
  question: string;
  target: QuestionTarget | null;
  hasOptions: boolean;
  isMathOrCalculation: boolean;
  isFreshFact: boolean;
  isRiddle: boolean;
  hasImage: boolean;
  hasKnowledgeGraphHit: boolean;
  /** All entities appear in local knowledge: the model answers these without a search. */
  onlyFamiliarEntities?: boolean;
  /** A capitalised name is absent from local knowledge (possibly fictional). */
  hasUnfamiliarName?: boolean;
}

const FACTUAL_ENTITY_CUE_RE =
  /\b(siapa|siapakah|kapan|tahun\s+berapa|tanggal\s+berapa|di\s+mana|dimana|dimanakah|ibu\s*kota|mata\s*uang|bahasa\s+resmi|penemu|pencipta|penulis|pengarang|sutradara|pendiri|presiden|menteri|gubernur|ketua|kapolri|panglima|pemenang|juara|peraih|pasal|undang-undang|organel|unsur|lambang\s+kimia|rumus\s+kimia|provinsi|benua|sungai|gunung|danau|kerajaan|kesultanan|dinasti|perjanjian|prasasti|kitab)\b/i;

const STORY_REASONING_CUE_RE =
  /\b(jika\s+semua|premis|kesimpulan|perbandingan\s+umur|selisih\s+umur|bekerja\s+bersama-sama|peluang|probabilitas|rata-rata\s+nilai|urutkan\s+dari)\b/i;

const BOOLEAN_STATEMENT_CUE_RE =
  /\b(?:benar|betul)\s+atau\s+salah\b|\bya\s+atau\s+tidak\b|\btrue\s*(?:or|\/)\s*false\b|\b(?:benarkah|betulkah)\b|\bapakah\s+benar\b/i;

export function classifyExecutionPipe(input: PipeClassificationInput): QuizExecutionPipe {
  if (input.isMathOrCalculation) {
    return "PIPE_1_DETERMINISTIC_MATH";
  }
  if (input.hasKnowledgeGraphHit) {
    return "PIPE_2_VERIFIED_KNOWLEDGE_GRAPH";
  }
  if (input.hasImage || input.isRiddle) {
    return "PIPE_4_COMPLEX_REASONING";
  }
  if (STORY_REASONING_CUE_RE.test(input.question)) {
    return "PIPE_4_COMPLEX_REASONING";
  }
  if (input.isFreshFact) {
    return "PIPE_3_SEARCH_FIRST_GROUNDED";
  }
  // Open-ended factual/entity questions outside Knowledge Graph benefit hugely from
  // parallel Wikipedia/Search grounding so DeepSeek reads evidence rather than guessing.
  // Skip explicit boolean verification queries and negated queries.
  if (input.hasUnfamiliarName && !input.hasOptions && BOOLEAN_STATEMENT_CUE_RE.test(input.question)) {
    return "PIPE_3_SEARCH_FIRST_GROUNDED";
  }
  if (input.onlyFamiliarEntities) return "PIPE_4_COMPLEX_REASONING";
  if (
    !input.hasOptions &&
    !input.target?.negated &&
    !BOOLEAN_STATEMENT_CUE_RE.test(input.question) &&
    (Boolean(input.target?.relation) || FACTUAL_ENTITY_CUE_RE.test(input.question))
  ) {
    return "PIPE_3_SEARCH_FIRST_GROUNDED";
  }
  return "PIPE_4_COMPLEX_REASONING";
}

export interface ParallelGroundingResult {
  formattedContext: string;
  results: TavilySearchResultItem[];
  searchEngineUsed: "TAVILY" | "WIKIPEDIA" | "WEB_SEARCH" | "NONE";
  latencyMs: number;
  directAnswer?: string;
}

/**
 * Runs fast speculative retrieval in parallel at `t = 0 ms` for `PIPE_3_SEARCH_FIRST_GROUNDED`:
 * - Live Google Search index via Serper (~250ms) or Tavily (~450ms) when configured
 * - Wikipedia Bahasa Indonesia / English API (~250-450ms) concurrently
 * Early-returns immediately when Serper yields an authoritative AnswerBox so slow
 * secondary lookups never stall LLM answering. Strictly bounded by `budgetMs`.
 */
export async function runParallelSearchFirstGrounding(
  question: string,
  options: {
    isFreshFact: boolean;
    budgetMs?: number;
    signal?: AbortSignal;
  }
): Promise<ParallelGroundingResult> {
  const t0 = Date.now();
  const clean = (question || "").trim();
  const budgetMs = options.budgetMs ?? (options.isFreshFact ? 1600 : 950);

  if (!clean || options.signal?.aborted) {
    return { formattedContext: "", results: [], searchEngineUsed: "NONE", latencyMs: 0 };
  }

  const wikiAbortController = new AbortController();
  const onParentAbort = () => wikiAbortController.abort();
  if (options.signal) {
    options.signal.addEventListener("abort", onParentAbort, { once: true });
  }

  try {
    const serperPromise = isSerperAvailable()
      ? executeSerperSearch(clean, { timeoutMs: budgetMs, signal: options.signal }).catch(() => null)
      : Promise.resolve(null);

    const tavilyPromise =
      !isSerperAvailable() && options.isFreshFact && isTavilyAvailable()
        ? executeTavilySearch(clean, { overrideTimeoutMs: budgetMs }).catch(() => null)
        : Promise.resolve(null);

    const wikiPromise = shouldAttemptWikiLookup(clean)
      ? executeWikiSearch(clean, {
          timeoutMs: Math.min(950, budgetMs),
          signal: wikiAbortController.signal,
        }).catch(() => null)
      : Promise.resolve(null);

    // Fast-path race: if Serper returns an authoritative AnswerBox with results,
    // immediately abort the secondary Wikipedia fetch and return without waiting.
    if (isSerperAvailable()) {
      const fastWinner = await Promise.race([
        serperPromise.then((res) =>
          res && res.success && res.answer && res.results.length > 0 ? res : null
        ),
        Promise.all([serperPromise, wikiPromise]).then(() => null),
      ]);
      if (fastWinner) {
        wikiAbortController.abort();
        return {
          formattedContext: (fastWinner.formattedContext || "").trim(),
          results: fastWinner.results.slice(0, 6),
          searchEngineUsed: "WEB_SEARCH",
          latencyMs: Date.now() - t0,
          directAnswer: fastWinner.answer,
        };
      }
    }

    const [serperRes, tavilyRes, wikiRes] = await Promise.all([serperPromise, tavilyPromise, wikiPromise]);

    const contextBlocks: string[] = [];
    const mergedResults: TavilySearchResultItem[] = [];
    let primarySource: "TAVILY" | "WIKIPEDIA" | "WEB_SEARCH" | "NONE" = "NONE";
    let directAnswer: string | undefined = undefined;

    if (serperRes && serperRes.success && serperRes.results.length > 0) {
      primarySource = "WEB_SEARCH";
      directAnswer = serperRes.answer;
      if (serperRes.formattedContext) contextBlocks.push(serperRes.formattedContext);
      mergedResults.push(...serperRes.results);
    } else if (tavilyRes && tavilyRes.success && tavilyRes.results.length > 0) {
      primarySource = "TAVILY";
      directAnswer = tavilyRes.answer;
      if (tavilyRes.formattedContext) contextBlocks.push(tavilyRes.formattedContext);
      mergedResults.push(...tavilyRes.results);
    }

    if (wikiRes && wikiRes.success && wikiRes.results.length > 0) {
      if (primarySource === "NONE") primarySource = "WIKIPEDIA";
      if (wikiRes.formattedContext) contextBlocks.push(wikiRes.formattedContext);
      // Append up to 2 unique Wikipedia items if not already covered
      for (const w of wikiRes.results.slice(0, 2)) {
        if (!mergedResults.some((r) => r.url === w.url)) {
          mergedResults.push(w);
        }
      }
    }

    return {
      formattedContext: contextBlocks.join("\n\n").trim(),
      results: mergedResults.slice(0, 6),
      searchEngineUsed: primarySource,
      latencyMs: Date.now() - t0,
      ...(directAnswer ? { directAnswer } : {}),
    };
  } finally {
    if (options.signal) {
      options.signal.removeEventListener("abort", onParentAbort);
    }
  }
}
