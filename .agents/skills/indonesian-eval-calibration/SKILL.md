---
name: indonesian-eval-calibration
description: Calibration guide for Indonesian quiz (Cerdas Cermat) benchmark suites, trap questions, negation/temporal/entity-target rubrics, and promptfoo evaluation. Use when adding eval cases, diagnosing wrong answers, tuning prompts/routing, or measuring accuracy gains.
---

# Indonesian Eval Calibration Skill (Cerdas Cermat AI)

Use this skill alongside `eval-and-testing` when authoring fresh blind evaluations, calibrating `evals/promptfooconfig.yaml`, or reviewing accuracy regressions in Bahasa Indonesia.

## 1. Separate Datasets Strictly
- **Regression Suite (`server/testRound*.ts`)**: Previously broken questions locked against regressions. Never use these alone to claim improved intelligence.
- **Blind / Fresh Eval (`evals/promptfooconfig.yaml`)**: Unseen Indonesian questions written without peeking at local regexes or knowledge tables. Re-run with:
  ```bash
  npx promptfoo eval -c evals/promptfooconfig.yaml
  ```
- **Local-Only Smoke**: Run deterministically (`localOnly: true`) with zero external token cost; measure live AI accuracy separately from local solver accuracy.

## 2. Core Indonesian Question Archetypes to Balance
Every fresh eval batch should mix these categories (never test only trivia recall):
1. **Negation & Exception (`bukan`, `kecuali`, `tidak termasuk`, `yang salah`)**
   - Verify the solver flips the target correctly and never echoes an excluded entity.
2. **Temporal & Officeholders (`saat ini`, `sekarang`, `pertama yang berkantor tetap di`, era/abad)**
   - Verify `Belum ada` / current-date answers are not confused with historical defaults and are **never** written into permanent learned cache.
3. **Entity-Target Disambiguation (`siapa` vs `kapan` vs `di mana` vs `judul` vs `pencipta`)**
   - Track **wrong-entity-type** errors explicitly (e.g., returning a year for a `"siapa"` question or a commander for a `"tanggal"` question) — always score more severely than an honest `"Tidak Dapat Dipastikan"`.
4. **Multi-Step Word Math & Physics Traps**
   - Net-rate tank with leak (including leak >= inflow → `"Tidak pernah penuh"`), calorimetry `Q = m·c·ΔT` (never confused with temperature conversion), unit conversions (`lusin/kodi/gross/rim`, `m³` vs `L`), inverse/multi-stage word problems that must reject local shortcuts safely.
5. **Era-Scoped Historical Questions**
   - E.g., Great Wall initial builder (`Dinasti Qin`) vs Ming rebuild (`Dinasti Ming`), Hukum Newton I/II/III vs statement definitions.
6. **Indonesian Typography, Typos & Discord Noise**
   - Informal abbreviations (`yg`, `dgn`, `brp`, `ibukota`, `penmu`), stray Discord mentions/timestamps, and multiple-choice formatting (`A. ...`, `B) ...`).

## 3. Assertion Calibration Rules (Avoid Brittle False Fails)
- **Exact numeric / short-entity**: Use `equals` or strict normalized match only when a single canonical answer exists (e.g., `"132"`).
- **Entity / phrase variants**: Use `icontains` or `llm-rubric` / regex accepting valid Indonesian variants (e.g., `"Ir. Soekarno"` vs `"Soekarno"`, `"Belum ada"` vs `"Belum ada presiden"`).
- **Trap protection (Negative Assertions)**: Pair positive checks with `not-icontains` for the classic wrong answer (e.g., for IKN first *resident* president, assert `icontains: "Belum ada"` AND `not-icontains: "Soekarno"`).
- **Discord Brevity Check**: Assert concise output (no essay preamble, no `"Jawaban yang benar adalah:"` bloat, no leaking internal reasoning).

## 4. Scoring & Triage Metrics
Report every calibration run with four separate numbers — never hide regressions inside one average:
1. **Exact / Accepted Accuracy (%)** per archetype (Negation, Temporal, Entity, Math, History, Typo/MCQ)
2. **Wrong-Entity / Confident Hallucination Rate (%)** (wrong factual answer when it should have abstained or escalated)
3. **Abstain Rate (%)** (`"Tidak Dapat Dipastikan"` — preferred over hallucinating, tracked so it doesn't spike)
4. **Latency Distribution** (`p50`, `p95`, `max` ms) per path (`LOCAL`, `CACHE`, `DEEPSEEK`, `GROQ`)

## 5. Fix-Without-Overfitting Protocol
When an eval case fails:
1. Classify the root cause: **intent misclassification**, **local regex over-reach**, **missing freshness/date guard**, **search query quality**, **prompt constraint**, or **post-processing truncation**.
2. Add a **general rule** (not a literal phrase patch) plus **at least 2 paraphrases + 1 negative trap** in the regression suite.
3. Confirm zero regression on existing suites (`npm run test:local-all`) and re-run the blind eval on untouched variants.
