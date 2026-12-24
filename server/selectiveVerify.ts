/**
 * Round-15: strict-local gate + selective verification policy.
 *
 * A. LOKAL KETAT mode: only calculator-grade deterministic solvers and
 *    curated full-confidence fact banks may answer. Anything else is
 *    TIDAK PASTI with zero external calls. AUTO behaviour is unchanged.
 *    Audit of local paths (modelUsed):
 *    - ALLOW (deterministic/curated): local-deterministic-engine (math),
 *      local-smart-solver (math/logic), local-deep-reasoning-engine
 *      (curated entity graph), local-unified-knowledge (curated banks +
 *      class-target gates), local-temporal-engine (dated office facts),
 *      local-answerability-engine / local-context-guard /
 *      local-gibberish-guard (TIDAK PASTI guards),
 *      local-negation-membership (exact-one-outlier MCQ),
 *      local-fast-typing-engine (exact echo), instant-knowledge-bank
 *      (curated culture bank, confidence 99).
 *    - DENY (false-positive prone / not curated): learned/semantic cache
 *      (may hold AI answers), riddle/trap banks, relational target
 *      classifier (live v1.3.3: Europa -> Ganymede), knowledge/RAG
 *      engines, ambiguity guard, anything cached.
 * B. Selective verify: only escalated external answers (Groq/DeepSeek),
 *    exactly one verifier call, only when the Verify setting is on.
 *    Local answers never trigger verify. Target-class validator decides
 *    disagreements when it can; otherwise TIDAK PASTI, never a
 *    wrong-target guess. Verifier failure keeps the primary answer
 *    (clear fallback, no hang).
 */
import { validateAndTransformAnswer } from "./entityValidator";

export interface StrictGateCandidate {
  engine?: string;
  modelUsed?: string;
  confidence?: number;
  cached?: boolean;
  answer?: string;
  category?: string;
}

const STRICT_ALLOWED_MODELS = new Set([
  "local-deterministic-engine",
  "local-smart-solver",
  "local-deep-reasoning-engine",
  "local-unified-knowledge",
  "local-temporal-engine",
  "local-fact-bank-engine",
  "local-answerability-engine",
  "local-context-guard",
  "local-gibberish-guard",
  "local-negation-membership",
  "local-fast-typing-engine",
  "local-reasoning-engine",
  "instant-knowledge-bank",
  "instant-browser-local",
  "instant-browser-word-math",
  "instant-advanced-math",
  "instant-smart-solver",
]);

export function isStrictLocalResult(r: StrictGateCandidate | null | undefined): boolean {
  if (!r || r.engine !== "LOCAL") return false;
  // Cache may hold external AI answers; a cached entry is only strict
  // when its origin model is itself allowlisted (checked below).
  const answer = (r.answer || "").trim();
  if (!answer) return false;
  if (/^tidak\s+pasti/i.test(answer)) return true; // guards may always abstain
  if (!r.modelUsed || !STRICT_ALLOWED_MODELS.has(r.modelUsed)) return false;
  // Confidence is recorded as 0..1 in graph paths and 0..100 elsewhere;
  // require full confidence in either scale.
  const c = r.confidence ?? 0;
  return c >= 99 || (c > 0.99 && c <= 1);
}

export type VerifyProvider = "GROQ" | "DEEPSEEK";

export function shouldSelectiveVerify(params: {
  autoVerify?: boolean;
  engine?: string;
  cached?: boolean;
  mode?: string;
}): boolean {
  if (!params.autoVerify) return false;
  if (params.cached) return false;
  if ((params.mode || "AUTO").toUpperCase() === "LOKAL KETAT") return false;
  return params.engine === "GROQ" || params.engine === "DEEPSEEK";
}

/** The verifier is always the other external provider: exactly one call. */
export function verifyProviderFor(engine?: string): VerifyProvider | null {
  if (engine === "GROQ") return "DEEPSEEK";
  if (engine === "DEEPSEEK") return "GROQ";
  return null;
}

export interface VerifyOutcome {
  decision: "AGREED" | "PRIMARY" | "SECONDARY" | "TIDAK_PASTI" | "PRIMARY_FALLBACK";
  answer: string;
  reason: string;
}

function normalizeAnswer(a: string): string {
  return a.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Decide a primary-vs-verifier disagreement with the target-class
 * validator. Equivalent answers agree; exactly one target-valid answer
 * wins; both invalid or undecidable disagreement -> TIDAK PASTI.
 * A missing/failed verifier keeps the primary (fallback, no hang).
 */
export function resolveVerifyOutcome(
  question: string,
  primaryAnswer: string,
  secondaryAnswer: string | null | undefined
): VerifyOutcome {
  const primary = (primaryAnswer || "").trim();
  if (!secondaryAnswer || !secondaryAnswer.trim()) {
    return {
      decision: "PRIMARY_FALLBACK",
      answer: primary,
      reason: "Verifier tidak tersedia/gagal; jawaban utama dipertahankan.",
    };
  }
  const secondary = secondaryAnswer.trim();
  if (normalizeAnswer(primary) === normalizeAnswer(secondary)) {
    return { decision: "AGREED", answer: primary, reason: "Dua AI sepakat." };
  }
  const pv = validateAndTransformAnswer(question, primary);
  const sv = validateAndTransformAnswer(question, secondary);
  const pAnswer = pv.transformedAnswer || primary;
  const sAnswer = sv.transformedAnswer || secondary;
  if (normalizeAnswer(pAnswer) === normalizeAnswer(sAnswer)) {
    return { decision: "AGREED", answer: pAnswer, reason: "Sepakat setelah validator kelas target." };
  }
  if (pv.isValid && !sv.isValid) {
    return { decision: "PRIMARY", answer: pAnswer, reason: `Validator kelas target menolak jawaban verifier: ${sv.reason || "kelas target tidak cocok"}` };
  }
  if (!pv.isValid && sv.isValid) {
    return { decision: "SECONDARY", answer: sAnswer, reason: `Validator kelas target menolak jawaban utama: ${pv.reason || "kelas target tidak cocok"}` };
  }
  return {
    decision: "TIDAK_PASTI",
    answer: "TIDAK PASTI",
    reason: pv.isValid && sv.isValid
      ? "Dua AI berbeda dan validator kelas target tidak dapat memutuskan."
      : "Kedua jawaban melanggar kelas target soal.",
  };
}
