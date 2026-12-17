/**
 * CERDAS CERMAT AI — UNIVERSAL ANSWER INTELLIGENCE & CONFLICT RESOLVER v1
 * Location: server/answerIntelligence.ts
 *
 * Implements the deterministic intelligence orchestration layer:
 * "understand → select strategy → generate candidate → verify → resolve conflicts → confidence gate → answer"
 *
 * Features:
 * 1. Strategy Selector: Prioritizes deterministic engines (Chat Challenge -> Premise -> Ambiguity -> Options -> Math -> Temporal -> Translation -> Riddle -> Reasoning -> Knowledge -> AI)
 * 2. Deterministic Precedence: Never allows an AI call to override a verified deterministic result
 * 3. Candidate Verification: Evaluates AI candidates against negation, cardinality, premise, direction, script, and constraints
 * 4. Semantic Conflict Resolver: Non-majority, rule-based conflict evaluation across 10 conflict classes
 * 5. Confidence Gating: HIGH, MEDIUM, LOW (LOW never silently guesses)
 * 6. Structured Diagnostic Logging without leaking sensitive data
 */

import { detectChatChallenge } from "./chatChallengeDetector";
import { parseHumanQuestion, ParsedQuestion } from "./questionUnderstanding";
import { analyzeAmbiguity, AmbiguityAnalysis } from "./ambiguityEngine";
import { analyzeReasoning, ReasoningResult, validateCandidateAnswer } from "./reasoningEngine";
import { detectOptionStructure, solveLocalOptions } from "./quizUtils";
import { classifyTemporal, resolveTemporalFact, getReferenceDate } from "./temporalEngine";
import { solveSemanticTranslation, analyzeTranslationQuery } from "./semanticTranslation";
import { solveRiddle, detectRiddle } from "./riddleEngine";
import { solveLocalMath, isMathQuestion, solveDeterministicMath } from "./localMath";
import { solveLocalGeneralKnowledge } from "./localGeneralKnowledge";
import { solveUnifiedKnowledge } from "./knowledgeEngine";
import { verifyAnswer } from "./semanticVerifier";
import { canonicalizeAnswer } from "./constraintReasoning";

export interface AnswerCandidate {
  answer: string;
  source: "LOCAL" | "GROQ" | "GEMINI" | "KNOWLEDGE" | "REASONING";
  confidence: number;
  reasoning?: string;
  groundedBySearch?: boolean;
  citationCount?: number;
}

export interface AnswerConflict {
  conflict: boolean;
  candidates: AnswerCandidate[];
  reason?: string;
}

export type ConflictClass =
  | "FACTUAL_CONFLICT"
  | "TRANSLATION_CONFLICT"
  | "PREMISE_CONFLICT"
  | "NEGATION_CONFLICT"
  | "TEMPORAL_CONFLICT"
  | "MATHEMATICAL_CONFLICT"
  | "OPTION_CONFLICT"
  | "RIDDLE_CONFLICT"
  | "FORMAT_CONFLICT"
  | "UNKNOWN_CONFLICT";

export type StrategyType =
  | "DIRECT_LOCAL"
  | "MATH"
  | "OPTION"
  | "MULTIPLE_OPTION"
  | "TRANSLATION"
  | "RIDDLE"
  | "REASONING"
  | "KNOWLEDGE"
  | "TEMPORAL"
  | "AI"
  | "AMBIGUOUS"
  | "PREMISE_MISMATCH"
  | "UNKNOWN";

export interface AnswerIntelligenceResult {
  strategy: StrategyType;
  candidates: AnswerCandidate[];
  selectedAnswer: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  conflict: boolean;
  verificationStatus:
    | "VERIFIED"
    | "SEMANTIC_EQUIVALENT"
    | "CONFLICT"
    | "UNKNOWN";
  reason?: string;
  conflictType?: ConflictClass;
  latency?: number;
}

export interface AnswerIntelligenceInput {
  question: string;
  parsedQuestion?: ParsedQuestion;
  ambiguity?: AmbiguityAnalysis;
  reasoning?: ReasoningResult;
  candidates?: AnswerCandidate[];
  cleanQuestion?: string;
}

/**
 * 2. STRATEGY SELECTOR
 * Determines which engine strategy must solve the question based on strict priority:
 * 1. CHAT CHALLENGE
 * 2. PREMISE MISMATCH
 * 3. AMBIGUITY
 * 4. MULTIPLE OPTION
 * 5. SINGLE OPTION
 * 6. MATH
 * 7. TEMPORAL
 * 8. TRANSLATION
 * 9. RIDDLE
 * 10. REASONING
 * 11. KNOWLEDGE
 * 12. AI FALLBACK
 */
export function selectStrategy(
  question: string,
  parsed?: ParsedQuestion,
  ambiguity?: AmbiguityAnalysis,
  reasoning?: ReasoningResult
): StrategyType {
  const text = (question || "").trim();
  if (!text) return "UNKNOWN";

  // 1. CHAT CHALLENGE (Fast typing, reverse word, exact casing copy)
  const challengeCheck = detectChatChallenge(text);
  if (challengeCheck && challengeCheck.isChallenge) {
    return "DIRECT_LOCAL";
  }

  // 2. PREMISE MISMATCH & 3. AMBIGUITY
  const amb = ambiguity || analyzeAmbiguity(text);
  if (amb.status === "PREMISE_MISMATCH") {
    return "PREMISE_MISMATCH";
  }
  if (amb.status === "AMBIGUOUS") {
    return "AMBIGUOUS";
  }

  // 4 & 5. OPTIONS (Option-First Precedence)
  const optStructure = detectOptionStructure(text);
  if (optStructure.hasOptions && optStructure.options.size >= 2) {
    const isMulti =
      optStructure.choiceType === "MULTIPLE_CHOICE" ||
      (optStructure.requestedCardinality !== null && optStructure.requestedCardinality > 1);
    return isMulti ? "MULTIPLE_OPTION" : "OPTION";
  }

  // 6. MATH
  if (isMathQuestion(text) || solveDeterministicMath(text) !== null) {
    return "MATH";
  }

  // 7. TEMPORAL
  const temporal = classifyTemporal(text);
  if (temporal.isFutureUnresolved || (temporal.category !== "TEMPORAL_STATIC" && resolveTemporalFact(text, getReferenceDate()) !== null)) {
    return "TEMPORAL";
  }

  // 8. TRANSLATION
  const transFact = solveSemanticTranslation(text);
  const transCheck = analyzeTranslationQuery(text);
  if (transFact !== null || (transCheck && transCheck.isTranslation)) {
    return "TRANSLATION";
  }

  // 9. RIDDLE
  const riddleCheck = detectRiddle(text);
  if (riddleCheck.isRiddle || solveRiddle(text) !== null) {
    return "RIDDLE";
  }

  // 10. REASONING
  const rAnalysis = reasoning || analyzeReasoning({ question: text, parsedQuestion: parsed });
  if (rAnalysis && (rAnalysis.intent === "LOGIC" || rAnalysis.resolvedAnswer)) {
    return "REASONING";
  }

  // 11. KNOWLEDGE
  if (solveLocalGeneralKnowledge(text) !== null || solveUnifiedKnowledge(text) !== null) {
    return "KNOWLEDGE";
  }

  // 12. AI FALLBACK
  return "AI";
}

/**
 * 5. CONFLICT RESOLVER
 * Evaluates conflicting candidates against the original question.
 * Never uses simple majority voting. Evaluates factual validity, translation direction,
 * temporal boundaries, mathematical truth, and premise constraints.
 */
export function resolveAnswerConflict(
  question: string,
  candidates: AnswerCandidate[],
  reasoningContext?: unknown
): {
  conflict: boolean;
  selectedAnswer: string;
  conflictType?: ConflictClass;
  reason?: string;
  verificationStatus: "VERIFIED" | "SEMANTIC_EQUIVALENT" | "CONFLICT" | "UNKNOWN";
  confidence: "HIGH" | "MEDIUM" | "LOW";
} {
  const cleanQ = (question || "").trim();

  if (!candidates || candidates.length === 0) {
    return {
      conflict: false,
      selectedAnswer: "",
      verificationStatus: "UNKNOWN",
      confidence: "LOW",
      reason: "Tidak ada kandidat jawaban yang tersedia.",
    };
  }

  // If only 1 candidate, verify against question boundaries
  if (candidates.length === 1) {
    const single = candidates[0];

    // Check temporal future suppression
    const tempCheck = classifyTemporal(cleanQ);
    if (tempCheck.isFutureUnresolved) {
      return {
        conflict: false,
        selectedAnswer: "",
        verificationStatus: "VERIFIED",
        confidence: "HIGH",
        reason: "Event masa depan yang belum berlangsung/selesai ditekan untuk mencegah halusinasi.",
      };
    }

    // Check premise mismatch
    const amb = analyzeAmbiguity(cleanQ);
    if (amb.status === "PREMISE_MISMATCH") {
      return {
        conflict: true,
        selectedAnswer: "",
        conflictType: "PREMISE_CONFLICT",
        verificationStatus: "CONFLICT",
        confidence: "LOW",
        reason: amb.reason || "Kandidat melanggar batasan premis konteks yang diberikan.",
      };
    }

    // Check ambiguity
    if (amb.status === "AMBIGUOUS") {
      return {
        conflict: false,
        selectedAnswer: `Ambigu: Pertanyaan memerlukan konteks tambahan (${amb.candidates.join(" / ")}).`,
        verificationStatus: "VERIFIED",
        confidence: "HIGH",
        reason: amb.reason || "Pertanyaan memiliki beberapa interpretasi leksikal yang valid.",
      };
    }

    const conf: "HIGH" | "MEDIUM" | "LOW" =
      single.source === "LOCAL" || single.source === "KNOWLEDGE" || single.source === "REASONING"
        ? "HIGH"
        : single.groundedBySearch && (single.citationCount || 0) > 0
        ? "HIGH"
        : single.confidence >= 80
        ? "MEDIUM"
        : "LOW";

    return {
      conflict: false,
      selectedAnswer: single.answer,
      verificationStatus: "VERIFIED",
      confidence: conf,
      reason: single.reasoning || "Kandidat tunggal diverifikasi.",
    };
  }

  // If multiple candidates exist:
  const [c1, c2] = candidates;

  // 1. Check Semantic Equivalence (e.g. 6.5 vs 13/2, Soekarno vs Ir. Soekarno, B. Canberra vs Canberra)
  const verResult = verifyAnswer({ question: cleanQ, answer: c2.answer, expected: c1.answer });
  if (verResult.status === "SEMANTIC_EQUIVALENT" || verResult.status === "FORMAT_EQUIVALENT") {
    // Both mean the exact same thing
    const bestAnswer = c1.source === "LOCAL" || c1.source === "KNOWLEDGE" ? c1.answer : c2.answer;
    return {
      conflict: false,
      selectedAnswer: bestAnswer,
      verificationStatus: "SEMANTIC_EQUIVALENT",
      confidence: "HIGH",
      reason: `Kandidat ekuivalen secara semantik (${c1.answer} <=> ${c2.answer}).`,
    };
  }

  // Candidates actually differ! Resolve by domain rules:

  // Rule A: Premise Mismatch Guard
  const ambCheck = analyzeAmbiguity(cleanQ);
  if (ambCheck.status === "PREMISE_MISMATCH") {
    return {
      conflict: true,
      selectedAnswer: "",
      conflictType: "PREMISE_CONFLICT",
      verificationStatus: "CONFLICT",
      confidence: "LOW",
      reason: "Premise mismatch terdeteksi: istilah yang ditanyakan tidak terdapat pada kalimat premis konteks.",
    };
  }

  // Rule B: Temporal Conflict (Future events must not be hallucinated)
  const tempCheck = classifyTemporal(cleanQ);
  if (tempCheck.isFutureUnresolved) {
    const uncertainCand = candidates.find((c) => /tidak\s+pasti/i.test(c.answer));
    return {
      conflict: true,
      selectedAnswer: uncertainCand ? uncertainCand.answer : "TIDAK PASTI (Peristiwa masa depan belum ditentukan)",
      conflictType: "TEMPORAL_CONFLICT",
      verificationStatus: "CONFLICT",
      confidence: "HIGH",
      reason: "Event masa depan yang belum selesai; jawaban spekulatif AI ditolak.",
    };
  }

  // Rule B2: Deterministic Ground Truth Candidate Precedence
  // If one candidate is from LOCAL/KNOWLEDGE/REASONING with high confidence (>= 95),
  // it takes precedence over lower-confidence / hallucinated LLM candidates.
  const deterministicWinner = candidates.find(
    (c) => (c.source === "LOCAL" || c.source === "KNOWLEDGE" || c.source === "REASONING") && c.confidence >= 95
  );
  if (deterministicWinner) {
    const isUncertainty = /tidak\s+pasti|konflik|fiktif|mustahil/i.test(deterministicWinner.answer);
    return {
      conflict: true,
      selectedAnswer: deterministicWinner.answer,
      conflictType: isUncertainty ? "PREMISE_CONFLICT" : "FACTUAL_CONFLICT",
      verificationStatus: "VERIFIED",
      confidence: "HIGH",
      reason: `Kandidat deterministik diverifikasi (${deterministicWinner.source}: ${deterministicWinner.answer}).`,
    };
  }

  // Rule C: Translation Direction & Sense Conflict
  const transCheck = analyzeTranslationQuery(cleanQ);
  if (transCheck && transCheck.isTranslation) {
    const localTrans = solveSemanticTranslation(cleanQ);
    if (localTrans && localTrans.answer) {
      // Local translation is direction and polysemy aware
      return {
        conflict: true,
        selectedAnswer: localTrans.answer,
        conflictType: "TRANSLATION_CONFLICT",
        verificationStatus: "VERIFIED",
        confidence: "HIGH",
        reason: `Arah terjemahan ${transCheck.sourceLanguage || "ID"} -> ${transCheck.targetLanguage || "EN"} menentukan makna yang valid (${localTrans.answer}).`,
      };
    }
  }

  // Rule D: Negation & Constraints Conflict (e.g. BUKAN mamalia)
  const reasoning = analyzeReasoning({ question: cleanQ });
  if (reasoning.constraints.some((c) => /BUKAN|TIDAK|KECUALI|SELAIN/i.test(c))) {
    const val1 = validateCandidateAnswer(c1.answer, reasoning, cleanQ);
    const val2 = validateCandidateAnswer(c2.answer, reasoning, cleanQ);
    const val1Valid = val1.respectsConstraints && val1.respectsPremise && val1.respectsTemporalScope;
    const val2Valid = val2.respectsConstraints && val2.respectsPremise && val2.respectsTemporalScope;

    if (val1Valid && !val2Valid) {
      return {
        conflict: true,
        selectedAnswer: c1.answer,
        conflictType: "NEGATION_CONFLICT",
        verificationStatus: "VERIFIED",
        confidence: "HIGH",
        reason: `Kandidat 1 memenuhi batasan negasi: ${val1.rejectionReason || "valid"}`,
      };
    } else if (!val1Valid && val2Valid) {
      return {
        conflict: true,
        selectedAnswer: c2.answer,
        conflictType: "NEGATION_CONFLICT",
        verificationStatus: "VERIFIED",
        confidence: "HIGH",
        reason: `Kandidat 2 memenuhi batasan negasi: ${val2.rejectionReason || "valid"}`,
      };
    }
  }

  // Rule E: Deterministic Math Conflict
  const mathFact = solveDeterministicMath(cleanQ);
  if (mathFact && mathFact.answer) {
    return {
      conflict: true,
      selectedAnswer: mathFact.answer,
      conflictType: "MATHEMATICAL_CONFLICT",
      verificationStatus: "VERIFIED",
      confidence: "HIGH",
      reason: "Perhitungan matematika eksak lokal membatalkan aproksimasi / halusinasi model.",
    };
  }

  // Rule F: Deterministic Riddle Conflict
  const riddleFact = solveRiddle(cleanQ);
  if (riddleFact && riddleFact.answer) {
    return {
      conflict: true,
      selectedAnswer: riddleFact.answer,
      conflictType: "RIDDLE_CONFLICT",
      verificationStatus: "VERIFIED",
      confidence: "HIGH",
      reason: "Struktur teka-teki deterministik lokal membatalkan dugaan kata kunci parsial.",
    };
  }

  // Rule G: Deterministic Knowledge / Option Conflict
  const localKnowledge = solveUnifiedKnowledge(cleanQ) || solveLocalGeneralKnowledge(cleanQ);
  if (localKnowledge && localKnowledge.answer) {
    return {
      conflict: true,
      selectedAnswer: localKnowledge.answer,
      conflictType: "FACTUAL_CONFLICT",
      verificationStatus: "VERIFIED",
      confidence: "HIGH",
      reason: "Pengetahuan faktual deterministik lokal mengoreksi kandidat LLM.",
    };
  }

  // Rule H: Prefer higher confidence / non-hallucinated candidate
  const sorted = [...candidates].sort((a, b) => {
    // Prefer LOCAL/KNOWLEDGE/REASONING over GROQ/GEMINI
    const aIsLocal = a.source === "LOCAL" || a.source === "KNOWLEDGE" || a.source === "REASONING";
    const bIsLocal = b.source === "LOCAL" || b.source === "KNOWLEDGE" || b.source === "REASONING";
    if (aIsLocal && !bIsLocal) return -1;
    if (!aIsLocal && bIsLocal) return 1;
    return b.confidence - a.confidence;
  });

  const winner = sorted[0];
  return {
    conflict: true,
    selectedAnswer: winner.answer,
    conflictType: "UNKNOWN_CONFLICT",
    verificationStatus: "CONFLICT",
    confidence: winner.confidence >= 90 ? "MEDIUM" : "LOW",
    reason: `Konflik diselesaikan dengan memilih kandidat dengan prioritas sumber & confidence tertinggi (${winner.source}: ${winner.answer}).`,
  };
}

/**
 * 1. MAIN INTELLIGENCE ANALYZER
 * Coordinates strategy selection, candidate generation verification, conflict resolution,
 * and confidence gating.
 */
export function analyzeAnswerIntelligence(
  input: AnswerIntelligenceInput
): AnswerIntelligenceResult {
  const startTime = Date.now();
  const rawQ = input.question || "";
  const cleanQ = input.cleanQuestion || rawQ.trim();
  const parsed = input.parsedQuestion || parseHumanQuestion(rawQ);
  const ambiguity = input.ambiguity || analyzeAmbiguity(cleanQ);
  const reasoning = input.reasoning || analyzeReasoning({ question: cleanQ, parsedQuestion: parsed });

  // 1. Strategy Selection
  const strategy = selectStrategy(cleanQ, parsed, ambiguity, reasoning);

  // 2. Initial candidates evaluation
  let candidates: AnswerCandidate[] = input.candidates ? [...input.candidates] : [];

  // If no candidates provided, check deterministic generation for this strategy
  if (candidates.length === 0) {
    if (strategy === "DIRECT_LOCAL") {
      const chal = detectChatChallenge(rawQ);
      if (chal && chal.exactAnswer) {
        candidates.push({
          answer: chal.exactAnswer,
          source: "LOCAL",
          confidence: 100,
          reasoning: "Chat Challenge deterministic extraction",
        });
      }
    } else if (strategy === "PREMISE_MISMATCH") {
      candidates.push({
        answer: "",
        source: "LOCAL",
        confidence: 100,
        reasoning: ambiguity.reason || "Premise mismatch detected",
      });
    } else if (strategy === "AMBIGUOUS") {
      const candStr = ambiguity.candidates.length > 0 ? ` (${ambiguity.candidates.join(" / ")})` : "";
      candidates.push({
        answer: `Ambigu: Pertanyaan memerlukan konteks tambahan${candStr}.`,
        source: "LOCAL",
        confidence: 95,
        reasoning: ambiguity.reason || "Ambiguous polysemy without context",
      });
    } else if (strategy === "MATH") {
      const math = solveLocalMath(cleanQ);
      if (math) {
        candidates.push({
          answer: math.answer,
          source: "LOCAL",
          confidence: 100,
          reasoning: math.explanation,
        });
      }
    } else if (strategy === "TEMPORAL") {
      const tempFact = resolveTemporalFact(cleanQ, getReferenceDate());
      if (tempFact) {
        candidates.push({
          answer: tempFact.answer,
          source: "LOCAL",
          confidence: Math.round(tempFact.confidence * 100),
          reasoning: tempFact.explanation,
        });
      } else {
        const temporal = classifyTemporal(cleanQ);
        if (temporal.isFutureUnresolved) {
          candidates.push({
            answer: "",
            source: "LOCAL",
            confidence: 100,
            reasoning: "Future unresolved event suppressed",
          });
        }
      }
    } else if (strategy === "TRANSLATION") {
      const trans = solveSemanticTranslation(cleanQ);
      if (trans) {
        candidates.push({
          answer: trans.answer,
          source: "LOCAL",
          confidence: trans.ambiguous ? 60 : 100,
          reasoning: trans.explanation,
        });
      }
    } else if (strategy === "RIDDLE") {
      const riddle = solveRiddle(cleanQ);
      if (riddle) {
        candidates.push({
          answer: riddle.answer,
          source: "LOCAL",
          confidence: 100,
          reasoning: riddle.explanation,
        });
      }
    } else if (strategy === "REASONING") {
      if (reasoning.resolvedAnswer) {
        candidates.push({
          answer: reasoning.resolvedAnswer,
          source: "REASONING",
          confidence: reasoning.confidence,
          reasoning: reasoning.reason,
        });
      }
    } else if (strategy === "KNOWLEDGE") {
      const kn = solveUnifiedKnowledge(cleanQ) || solveLocalGeneralKnowledge(cleanQ);
      if (kn) {
        candidates.push({
          answer: kn.answer,
          source: "KNOWLEDGE",
          confidence: 100,
          reasoning: kn.explanation,
        });
      }
    } else if (strategy === "OPTION" || strategy === "MULTIPLE_OPTION") {
      const optStructure = detectOptionStructure(cleanQ);
      if (optStructure.hasOptions) {
        const optRes = solveLocalOptions(
          cleanQ,
          optStructure.options,
          optStructure.choiceType,
          optStructure.requestedCardinality
        );
        if (optRes) {
          candidates.push({
            answer: optRes.answer,
            source: "LOCAL",
            confidence: 100,
            reasoning: optRes.explanation,
          });
        }
      }
    }
  }

  // 3. Resolve conflicts among candidates
  const resolution = resolveAnswerConflict(cleanQ, candidates, reasoning);
  const latency = Date.now() - startTime;
  const canonicalSelected = canonicalizeAnswer(resolution.selectedAnswer, cleanQ);

  const result: AnswerIntelligenceResult = {
    strategy,
    candidates,
    selectedAnswer: canonicalSelected,
    confidence: resolution.confidence,
    conflict: resolution.conflict,
    verificationStatus: resolution.verificationStatus,
    reason: resolution.reason,
    conflictType: resolution.conflictType,
    latency,
  };

  // 4. Structured Diagnostic Logging (No API keys or sensitive data)
  console.log(
    `[ANSWER INTELLIGENCE] Strategy: ${result.strategy} | Selected: "${result.selectedAnswer.slice(0, 30)}" | Conf: ${result.confidence} | Conflict: ${result.conflict} (${result.conflictType || "NONE"}) | Status: ${result.verificationStatus} | Latency: ${latency}ms`
  );

  return result;
}
