---
name: solver-and-knowledge
description: Architecture rules for local solvers, structured knowledge data, entity/temporal safety, fuzzy matching, and AI provider routing in Cerdas Cermat AI. Use when fixing wrong answers or adding facts/solvers.
---

# Solver, Knowledge & Routing Architecture Skill

## 1. Stop the "Patch Treadmill"
- Do **not** keep adding one-off `if (regex)` branches for single trivia questions.
- Prefer **structured reusable records** (`{ entity, role, order, period, startedAt, effectiveUntil, source }`) queried by a single generic matcher.
- Keep three stages strictly separated:
  1. **Intent detection** (`MATH`, `NEGATION`, `FRESH_FACT`, `ENTITY_TARGET`, `RIDDLE`, `GENERAL`)
  2. **Deterministic/data lookup** (exact -> structured/graph -> sandboxed `mathjs` fallback)
  3. **Answer-target validation** (ensure answer type matches what the question asks before returning)

## 2. Temporal, Freshness & Cache Safety
- Always verify live clock (`PRODUCTION_RUNTIME_DATE`) and `startedAt`/`effectiveUntil` bounds on dated officeholders or milestones (e.g., `"Belum ada"` for events that have not happened yet).
- **Never persist** freshness queries, dated officeholders, or `"Belum ada"` answers into `server/learnedCache.ts` or browser instant cache.
- Keep `server/learnedCache.ts` (`ENGINE_CACHE_VERSION`) and `src/utils/instantCacheVersion.ts` (`CLIENT_ENGINE_CACHE_VERSION`) strictly synchronized whenever intentionally bumping cache version.

## 3. Guarded Fuzzy & Math Rules
- In `src/utils/customKnowledgeStore.ts`, always keep **negation parity**, **numeric-token parity**, length ratio check, and normalized Levenshtein confirmation on top of `fuse.js` recall.
- In `server/safeMathEval.ts`, restrict to pure math expressions and explicit unit conversions; reject prose sentences containing years (e.g., `"perang 1945 - 1949"`).

## 4. Provider Routing & Token Budget
- Preserve **DeepSeek V4 Flash** priority in `AUTO` mode unless explicitly changed by the owner.
- Send `reasoning_effort: 'none'` on BangunWeb DeepSeek calls and keep strict provider timeouts & capped fallback hops so a single question never stalls across redundant sequential calls.
- When making provider swaps possible, keep model IDs in config constants rather than scattering hardcoded strings across solver logic.
