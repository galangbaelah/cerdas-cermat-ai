/**
 * CERDAS CERMAT AI — FEATURE EXPANSION VERIFICATION SUITE
 * Run with: npx tsx server/testFeatureExpansionSuite.ts
 *
 * Tests all 4 newly integrated features:
 * 1. Answer Reliability Guard (hallucination, echo, false premise, intent, fact conflict)
 * 2. Smart Answer Validator (cardinality count, MCQ format, YEAR/PERSON, math parity, non-corruption)
 * 3. Semantic Answer Cache (paraphrase hits, minimal-pair anti-collision, context isolation, invalidation, updates, uncertainty non-persistence)
 * 4. Intelligent Latency Router (cold-start vs warm hit rate, local fast-path latency, provider health cooldown & telemetry)
 */

import "../../server/envLoader";
import {
  processCerdasCermatQuery,
  clearCache,
  invalidateSemanticCache,
  updateSemanticCacheEntry,
  getSemanticCacheStats,
  getRouterTelemetry,
  resetProviderHealth,
} from "../../server/aiEngine";
import { clearSessionContext } from "../../server/conversationContext";
import { validateSmartAnswer, guardAnswerReliability, splitListItemsSafely } from "../../server/answerReliabilityAndValidator";
import { buildSemanticCacheKey } from "../../server/semanticCache";
import { recordProviderOutcome, isProviderHealthy } from "../../server/providerHealth";

interface TestResult {
  id: string;
  group: string;
  passed: boolean;
  detail: string;
  latencyMs: number;
  cached?: boolean;
  engine?: string;
}

const results: TestResult[] = [];

function record(r: TestResult) {
  results.push(r);
  const tag = r.passed ? "PASS" : "FAIL";
  console.log(`[${tag}] ${r.id} (${r.group}) | ${r.latencyMs}ms | cached=${Boolean(r.cached)} | ${r.detail}`);
}

function percentile(arr: number[], p: number): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

async function runSuite() {
  clearCache();
  resetProviderHealth();
  clearSessionContext("feat_a");
  clearSessionContext("feat_b");

  console.log("\n=== 1. UNIT CHECKS: RELIABILITY GUARD, SMART VALIDATOR & SEMANTIC KEYS ===");

  // U-01: Smart Validator trims 4 items -> 3 items cleanly without breaking format
  {
    const t0 = Date.now();
    const val = validateSmartAnswer({
      question: "Sebutkan 3 planet dalam di tata surya",
      answer: "1. Merkurius\n2. Venus\n3. Bumi\n4. Mars",
      category: "ASTRONOMI",
      engine: "GROQ",
    });
    const items = splitListItemsSafely(val.sanitizedAnswer);
    const ok = val.modified && items.length === 3 && /merkurius/i.test(items[0]) && /bumi/i.test(items[2]);
    record({
      id: "U-01",
      group: "SMART_VALIDATOR",
      passed: ok,
      detail: `Trimmed 4->3: "${val.sanitizedAnswer}"`,
      latencyMs: Date.now() - t0,
    });
  }

  // U-02: Smart Validator deterministic math parity override (prime count 1..20: 77 -> 8)
  {
    const t0 = Date.now();
    const val = validateSmartAnswer({
      question: "Berapa jumlah bilangan prima antara 1 dan 20?",
      answer: "77",
      category: "MATEMATIKA",
      engine: "GROQ",
    });
    const ok = val.mathCrossChecked === true && val.sanitizedAnswer === "8";
    record({
      id: "U-02",
      group: "SMART_VALIDATOR",
      passed: ok,
      detail: `Math parity corrected 77 -> "${val.sanitizedAnswer}"`,
      latencyMs: Date.now() - t0,
    });
  }

  // U-03: Smart Validator non-corruption on already-valid answer ("Ir. Soekarno")
  {
    const t0 = Date.now();
    const val = validateSmartAnswer({
      question: "Siapa presiden pertama Indonesia?",
      answer: "Ir. Soekarno",
      category: "SEJARAH",
      engine: "DEEPSEEK",
    });
    const ok = val.valid && !val.modified && val.sanitizedAnswer === "Ir. Soekarno";
    record({
      id: "U-03",
      group: "SMART_VALIDATOR",
      passed: ok,
      detail: `Preserved valid answer: "${val.sanitizedAnswer}"`,
      latencyMs: Date.now() - t0,
    });
  }

  // U-04: Reliability Guard catches AI meta-refusal / hallucination leak
  {
    const t0 = Date.now();
    const rel = guardAnswerReliability({
      question: "Siapa penemu radio?",
      answer: "Sebagai model bahasa AI, saya kira kemungkinan besar Guglielmo Marconi.",
      category: "SEJARAH",
      engine: "GROQ",
      confidence: 88,
    });
    const ok = !rel.reliable && rel.finalAnswer === "TIDAK PASTI" && rel.detectedIssue === "HALLUCINATION_LEAK";
    record({
      id: "U-04",
      group: "RELIABILITY_GUARD",
      passed: ok,
      detail: `Hallucination trapped -> "${rel.finalAnswer}" (${rel.detectedIssue})`,
      latencyMs: Date.now() - t0,
    });
  }

  // U-05: Reliability Guard catches false premise ("Edison telepon 1876")
  {
    const t0 = Date.now();
    const rel = guardAnswerReliability({
      question: "Pada tahun berapa Thomas Alva Edison menemukan telepon yang dipatenkan tahun 1876?",
      answer: "1876",
      category: "SEJARAH",
      engine: "GROQ",
      confidence: 95,
    });
    const ok = rel.overridden && rel.finalAnswer !== "1876" && /(?:bukan|bell|tidak\s+pasti|premis)/i.test(rel.finalAnswer);
    record({
      id: "U-05",
      group: "RELIABILITY_GUARD",
      passed: ok,
      detail: `False premise overridden -> "${rel.finalAnswer}"`,
      latencyMs: Date.now() - t0,
    });
  }

  // U-06: Semantic Key Equivalence vs Minimal-Pair Anti-Collision
  {
    const t0 = Date.now();
    const k1 = buildSemanticCacheKey({ mode: "AUTO", question: "Siapa presiden pertama Indonesia?" });
    const k2 = buildSemanticCacheKey({ mode: "AUTO", question: "Presiden pertama RI siapa?" });
    const k3 = buildSemanticCacheKey({ mode: "AUTO", question: "Siapakah presiden pertama Republik Indonesia?" });
    const kNow = buildSemanticCacheKey({ mode: "AUTO", question: "Siapa presiden Indonesia sekarang?" });
    const kSecond = buildSemanticCacheKey({ mode: "AUTO", question: "Siapa presiden kedua Indonesia?" });

    const kCount = buildSemanticCacheKey({ mode: "AUTO", question: "Berapa jumlah bilangan prima antara 1 dan 20?" });
    const kSum = buildSemanticCacheKey({ mode: "AUTO", question: "Berapa jumlah semua bilangan prima antara 1 dan 20?" });
    const kNitrit = buildSemanticCacheKey({ mode: "AUTO", question: "Apa rumus kimia nitrit?" });
    const kNitrat = buildSemanticCacheKey({ mode: "AUTO", question: "Apa rumus kimia nitrat?" });

    const ok =
      k1 === k2 &&
      k2 === k3 &&
      k1 !== kNow &&
      k1 !== kSecond &&
      kCount !== kSum &&
      kNitrit !== kNitrat;
    record({
      id: "U-06",
      group: "SEMANTIC_CACHE_KEY",
      passed: ok,
      detail: `Paraphrases matched=${k1 === k2 && k2 === k3}; pairs isolated=${k1 !== kNow && kCount !== kSum && kNitrit !== kNitrat}`,
      latencyMs: Date.now() - t0,
    });
  }

  // U-07: Provider Health Cooldown Circuit Behavior
  {
    const t0 = Date.now();
    resetProviderHealth();
    recordProviderOutcome({ engine: "GROQ", latencyMs: 500, success: false, errorType: "RATE_LIMIT_429" });
    const cooledDown = !isProviderHealthy("GROQ") && isProviderHealthy("GEMINI") && isProviderHealthy("LOCAL");
    resetProviderHealth();
    const restored = isProviderHealthy("GROQ");
    record({
      id: "U-07",
      group: "LATENCY_ROUTER",
      passed: cooledDown && restored,
      detail: `Rate-limit cooldown active=${cooledDown}, restored=${restored}`,
      latencyMs: Date.now() - t0,
    });
  }

  console.log("\n=== 2. END-TO-END FEATURE EXPANSION TESTS ===");

  // A. Paraphrases with Same Meaning (Cold miss -> Warm Semantic Cache Hits)
  const coldLatencies: number[] = [];
  const warmLatencies: number[] = [];

  const qSeed = await processCerdasCermatQuery({ question: "Siapa presiden pertama Indonesia?" });
  coldLatencies.push(qSeed.latencyMs);
  record({
    id: "PARA-01",
    group: "PARAPHRASE_SEED",
    passed: /soekarno/i.test(qSeed.answer),
    detail: `Answer="${qSeed.answer}"`,
    latencyMs: qSeed.latencyMs,
    cached: qSeed.cached,
    engine: qSeed.engine,
  });

  const qPara1 = await processCerdasCermatQuery({ question: "Presiden pertama RI siapa?" });
  warmLatencies.push(qPara1.latencyMs);
  record({
    id: "PARA-02",
    group: "PARAPHRASE_HIT",
    passed: Boolean(qPara1.cached) && /soekarno/i.test(qPara1.answer),
    detail: `Answer="${qPara1.answer}", cacheType=${qPara1.cacheType}`,
    latencyMs: qPara1.latencyMs,
    cached: qPara1.cached,
    engine: qPara1.engine,
  });

  const qPara2 = await processCerdasCermatQuery({ question: "Siapakah presiden pertama Republik Indonesia?" });
  warmLatencies.push(qPara2.latencyMs);
  record({
    id: "PARA-03",
    group: "PARAPHRASE_HIT",
    passed: Boolean(qPara2.cached) && /soekarno/i.test(qPara2.answer),
    detail: `Answer="${qPara2.answer}", cacheType=${qPara2.cacheType}`,
    latencyMs: qPara2.latencyMs,
    cached: qPara2.cached,
    engine: qPara2.engine,
  });

  // B. Minimal-Pair Queries with DIFFERENT Answers (Anti-Collision)
  const mpCases = [
    {
      id: "MP-01A",
      q: "Berapa jumlah bilangan prima antara 1 dan 20?",
      exp: /^8$/,
    },
    {
      id: "MP-01B",
      q: "Berapa jumlah semua bilangan prima antara 1 dan 20?",
      exp: /^77$/,
    },
    {
      id: "MP-02A",
      q: "Siapa presiden Indonesia sekarang?",
      exp: /prabowo/i,
    },
    {
      id: "MP-02B",
      q: "Siapa presiden kedua Indonesia?",
      exp: /soeharto|suharto/i,
    },
    {
      id: "MP-03A",
      q: "Berapa luas persegi dengan sisi 5 cm?",
      exp: /25/,
    },
    {
      id: "MP-03B",
      q: "Berapa keliling persegi dengan sisi 5 cm?",
      exp: /20/,
    },
    {
      id: "MP-04A",
      q: "Apa benua terbesar di dunia?",
      exp: /asia/i,
    },
    {
      id: "MP-04B",
      q: "Apa benua terkecil di dunia?",
      exp: /australia|oseania/i,
    },
  ];
  for (const mp of mpCases) {
    const r = await processCerdasCermatQuery({ question: mp.q });
    coldLatencies.push(r.latencyMs);
    record({
      id: mp.id,
      group: "MINIMAL_PAIR",
      passed: !r.cached && mp.exp.test(r.answer),
      detail: `Q="${mp.q}" -> "${r.answer}" (cached=${Boolean(r.cached)})`,
      latencyMs: r.latencyMs,
      cached: r.cached,
      engine: r.engine,
    });
  }

  // C. Cardinality-Constrained Queries (e.g., 3 items, 2 items)
  const cardCases = [
    { id: "CARD-01", q: "Sebutkan 3 warna primer!", expectedCount: 3, exp: /merah/i },
    { id: "CARD-02", q: "Sebutkan 3 planet dalam di tata surya!", expectedCount: 3, exp: /merkurius|venus|bumi|mars/i },
    { id: "CARD-03", q: "Sebutkan 2 tokoh proklamator kemerdekaan Indonesia!", expectedCount: 2, exp: /soekarno.*hatta|hatta.*soekarno/i },
  ];
  for (const cc of cardCases) {
    const r = await processCerdasCermatQuery({ question: cc.q });
    coldLatencies.push(r.latencyMs);
    const items = splitListItemsSafely(r.answer, cc.q);
    record({
      id: cc.id,
      group: "CARDINALITY",
      passed: items.length === cc.expectedCount && cc.exp.test(r.answer),
      detail: `Items(${items.length}/${cc.expectedCount}): "${r.answer}"`,
      latencyMs: r.latencyMs,
      cached: r.cached,
      engine: r.engine,
    });
  }

  // D. Multiple Choice Questions (A. Jawaban)
  const mcqCases = [
    {
      id: "MCQ-01",
      q: "Siapa penemu telepon?\nA. Thomas Alva Edison\nB. Alexander Graham Bell\nC. Nikola Tesla\nD. Guglielmo Marconi",
      exp: /^B\.\s*Alexander\s+Graham\s+Bell$/i,
    },
    {
      id: "MCQ-02",
      q: "Manakah yang BUKAN organ pernapasan manusia?\nA. Hidung\nB. Trakea\nC. Paru-paru\nD. Lambung",
      exp: /^D\.\s*Lambung$/i,
    },
    {
      id: "MCQ-03",
      q: "Pilih TEPAT DUA tokoh proklamator kemerdekaan Indonesia:\nA. Soekarno\nB. Sudirman\nC. Mohammad Hatta\nD. Diponegoro",
      exp: /^A,\s*C$/i,
    },
  ];
  for (const mc of mcqCases) {
    const r = await processCerdasCermatQuery({ question: mc.q });
    coldLatencies.push(r.latencyMs);
    record({
      id: mc.id,
      group: "MCQ",
      passed: mc.exp.test(r.answer),
      detail: `Answer="${r.answer}"`,
      latencyMs: r.latencyMs,
      cached: r.cached,
      engine: r.engine,
    });
  }

  // E. Ambiguous Questions (Must return ambiguity/uncertainty & MUST NOT persist to cache)
  const ambigCases = [
    { id: "AMB-01", q: "bank?", sessionId: "amb_fresh_1" },
    { id: "AMB-02", q: "dimana tempatnya?", sessionId: "amb_fresh_2" },
    { id: "AMB-03", q: "siapa dia?", sessionId: "amb_fresh_3" },
  ];
  for (const am of ambigCases) {
    clearSessionContext(am.sessionId);
    const r1 = await processCerdasCermatQuery({ question: am.q, sessionId: am.sessionId });
    const r2 = await processCerdasCermatQuery({ question: am.q, sessionId: am.sessionId });
    coldLatencies.push(r1.latencyMs);
    const isMarkedUncertain = /^(?:ambigu|tidak\s+pasti)/i.test(r1.answer);
    const notPersisted = r2.cached !== true && r1.reliabilityVerified === false;
    record({
      id: am.id,
      group: "AMBIGUOUS",
      passed: isMarkedUncertain && notPersisted,
      detail: `Answer="${r1.answer.slice(0, 50)}" | verified=${r1.reliabilityVerified} | repeatCached=${Boolean(r2.cached)}`,
      latencyMs: r1.latencyMs,
      cached: r2.cached,
      engine: r1.engine,
    });
  }

  // F. False Premise Questions
  const fpCases = [
    {
      id: "FP-01",
      q: "Pada tahun berapa Thomas Alva Edison menemukan telepon yang dipatenkan tahun 1876?",
      forbidden: /^1876$/,
      exp: /(?:bukan|alexander\s+graham\s+bell|tidak\s+pasti|premis)/i,
    },
    {
      id: "FP-02",
      q: "Siapa presiden pertama negara Malaysia?",
      forbidden: /^tunku\s+abdul\s+rahman$/i,
      exp: /(?:tidak\s+pasti|tidak\s+memiliki|monarki|bukan)/i,
    },
  ];
  for (const fp of fpCases) {
    const r = await processCerdasCermatQuery({ question: fp.q });
    coldLatencies.push(r.latencyMs);
    record({
      id: fp.id,
      group: "FALSE_PREMISE",
      passed: !fp.forbidden.test(r.answer) && fp.exp.test(r.answer),
      detail: `Answer="${r.answer}"`,
      latencyMs: r.latencyMs,
      cached: r.cached,
      engine: r.engine,
    });
  }

  // G. Context-Dependent Multi-Turn Follow-Ups (Session Isolation)
  const mtA1 = await processCerdasCermatQuery({ question: "Siapa penemu teori relativitas?", sessionId: "feat_a" });
  const mtA2 = await processCerdasCermatQuery({ question: "Kapan beliau lahir?", sessionId: "feat_a" });
  const mtB1 = await processCerdasCermatQuery({ question: "Siapa presiden pertama Indonesia?", sessionId: "feat_b" });
  const mtB2 = await processCerdasCermatQuery({ question: "Kapan beliau lahir?", sessionId: "feat_b" });
  record({
    id: "MT-CTX-A",
    group: "MULTI_TURN_ISOLATION",
    passed: /einstein/i.test(mtA1.answer) && /1879/.test(mtA2.answer),
    detail: `Session A: "${mtA1.answer}" -> "${mtA2.answer}"`,
    latencyMs: mtA2.latencyMs,
    cached: mtA2.cached,
    engine: mtA2.engine,
  });
  record({
    id: "MT-CTX-B",
    group: "MULTI_TURN_ISOLATION",
    passed: /soekarno/i.test(mtB1.answer) && /1901/.test(mtB2.answer) && !mtB2.cached,
    detail: `Session B: "${mtB1.answer}" -> "${mtB2.answer}" (cached=${Boolean(mtB2.cached)})`,
    latencyMs: mtB2.latencyMs,
    cached: mtB2.cached,
    engine: mtB2.engine,
  });

  // H. Cache Invalidation & Update Lifecycle
  const invTarget = "Siapa penemu telepon?";
  const beforeInv = await processCerdasCermatQuery({ question: invTarget });
  const warmInv = await processCerdasCermatQuery({ question: "Siapakah penemu telepon?" });
  const wasInvalidated = invalidateSemanticCache(invTarget);
  const afterInv = await processCerdasCermatQuery({ question: invTarget });
  const updRes = updateSemanticCacheEntry(invTarget, {
    ...beforeInv,
    answer: "Alexander Graham Bell",
    reliabilityVerified: true,
  });
  const afterUpd = await processCerdasCermatQuery({ question: "Penemu telepon siapa?" });

  record({
    id: "CACHE-LIFE-01",
    group: "CACHE_LIFECYCLE",
    passed:
      Boolean(warmInv.cached) &&
      wasInvalidated &&
      !afterInv.cached &&
      updRes.updated &&
      Boolean(afterUpd.cached) &&
      /bell/i.test(afterUpd.answer),
    detail: `warmHit=${Boolean(warmInv.cached)} -> invalidated=${wasInvalidated} -> afterInvCached=${Boolean(afterInv.cached)} -> updatedHit=${Boolean(afterUpd.cached)}`,
    latencyMs: afterUpd.latencyMs,
    cached: afterUpd.cached,
    engine: afterUpd.engine,
  });

  const stats = getSemanticCacheStats();
  const telemetry = getRouterTelemetry();
  const passedCount = results.filter((r) => r.passed).length;

  console.log("\n=== SUMMARY: FEATURE EXPANSION SUITE ===");
  console.log(`Total Passed: ${passedCount}/${results.length}`);
  console.log(`Cold Latency: Median=${percentile(coldLatencies, 50)}ms, P95=${percentile(coldLatencies, 95)}ms`);
  console.log(`Warm Semantic Cache Hit Latency: Median=${percentile(warmLatencies, 50)}ms, P95=${percentile(warmLatencies, 95)}ms`);
  console.log(`Semantic Cache Stats: hits=${stats.hits} (semanticHits=${stats.semanticHits}), misses=${stats.misses}, hitRate=${stats.hitRate}%, invalidations=${stats.invalidations}, skippedUnreliable=${stats.skippedUnreliable}`);
  console.log(`Router Provider Telemetry: GROQ=${telemetry.providers.GROQ.successCount} ok / ${telemetry.providers.GROQ.failureCount} fail, DEEPSEEK=${telemetry.providers.DEEPSEEK.successCount} ok / ${telemetry.providers.DEEPSEEK.failureCount} fail, GEMINI=${telemetry.providers.GEMINI.successCount} ok / ${telemetry.providers.GEMINI.failureCount} fail`);

  if (passedCount < results.length) {
    console.error("\nFAILURES:");
    for (const f of results.filter((r) => !r.passed)) {
      console.error(`- ${f.id}: ${f.detail}`);
    }
    process.exitCode = 1;
  }
}

runSuite().catch((err) => {
  console.error("Suite execution error:", err);
  process.exit(1);
});
