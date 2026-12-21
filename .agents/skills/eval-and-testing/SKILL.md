---
name: eval-and-testing
description: Benchmarking, regression testing, latency profiling, and E2E verification rules for Cerdas Cermat AI. Use when fixing answer accuracy bugs, tuning latency, or verifying UI/PWA releases.
---

# Evaluation, Benchmarking & Testing Skill

## 1. Anti-Overfitting Benchmark Rule
- Separate **regression tests** (known fixed bugs in `server/testRound*.ts`) from **blind/fresh evaluation** (`evals/promptfooconfig.yaml` using unseen questions written externally).
- Never add rules solely to pass a single self-authored benchmark phrase; write tests covering **paraphrases, negative traps, and boundary cases** (e.g., `"presiden ke 6"` vs `"ke 7"`, `"bukan X"` vs `"X"`).
- Track **entity-target errors** separately from aggregate score — returning the wrong entity is more severe than returning `"Tidak Dapat Dipastikan"`.

## 2. Latency Profiling (Distributions, Not Averages)
- Always report **median (p50), p95, and max latency** per category (`LOCAL`, `CACHE`, `DEEPSEEK`, `GROQ`, `GEMINI+SEARCH`), not just the mean.
- Keep `STAGE TIMING` logs strictly numeric/categorical (normalize, cache, intent, localSolvers, router, localRag, search, provider, postProcess, totalMs) with zero Q/A content.
- Measure before and after any routing/prompt change so regressions are backed by numbers.

## 3. Mandatory Automated Gate
Before reporting a task complete:
1. `npm run test:local-all` (all suites exit 0)
2. `npm run lint` (`tsc --noEmit`, 0 errors)
3. `npm run build` (Vite + esbuild server bundle succeeds)
4. For external blind eval: `npx promptfoo eval -c evals/promptfooconfig.yaml`

## 4. External E2E Smoke Checklist (Playwright / Browser)
When running E2E checks outside the runtime container:
- PIN setup/unlock & invalid-PIN lockout flow
- Answering a deterministic math question, fuzzy kisi-kisi typo match, and copy toast feedback
- `Ctrl+K` Command Palette switching modes and navigating tabs
- `Mode Mini` toggle & narrow mobile viewport (`390x844`) with no horizontal overflow or clipped dropdown
- PWA manifest presence, service worker registration, and offline indicator visibility when offline
