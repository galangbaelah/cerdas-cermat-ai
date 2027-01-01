/**
 * ANSWER RELIABILITY GUARD & SMART ANSWER VALIDATOR
 * Location: server/answerReliabilityAndValidator.ts
 *
 * Reuses existing verification, entity, quiz, math, and premise engines to enforce:
 * 1. Smart Answer Validator: constraint-aware format, item cardinality, MCQ format,
 *    year/person sanity, and deterministic math cross-validation without mutating valid answers.
 * 2. Answer Reliability Guard: final pre-return check for core alignment, entity consistency,
 *    factual contradiction, hallucination/speculation leaks, and false premises.
 */

import type { UniversalQuestionIR } from "./types/universalQuestionIR";
import type { EngineType } from "./autoRouter";
import { isListedOption, splitListedOptions } from "../shared/listedOptions";
import {
  demandsSeveralOptions,
  detectOptionStructure,
  extractRequestedCardinality,
  ekstrak_huruf_multiple,
  normalizeMultipleChoiceAnswer,
  isGenuineUncertainty,
} from "./quizUtils";
import { detectRequestedEntityType, validateAndTransformAnswer } from "./entityValidator";
import { verifyAnswerContract } from "./answerVerifier";
import { evaluateQuestionPremise } from "./premiseVerifier";
import { verifyAnswer } from "./semanticVerifier";
import { solveDeterministicMath, isMathQuestion } from "./localMath";
import { solveAdvancedLocalMath } from "../src/utils/advancedLocalMath";
import { isIntentCompatible } from "./knowledgeEngine";
import { detectTrapQuestion } from "./trapDetector";
import { isSingleHierarchicalPlace } from "./conversationContext";
import { enforceRequestedTargetUnit } from "../src/utils/questionTargetGuard";

export interface SmartValidationResult {
  valid: boolean;
  sanitizedAnswer: string;
  modified: boolean;
  issues: string[];
  requestedCardinality: number | null;
  detectedItemCount?: number;
  mathCrossChecked?: boolean;
  shouldEscalate?: boolean;
}

export interface ReliabilityGuardResult {
  reliable: boolean;
  finalAnswer: string;
  overridden: boolean;
  reason?: string;
  detectedIssue?:
    | "EMPTY_OR_ECHO"
    | "HALLUCINATION_LEAK"
    | "FALSE_PREMISE"
    | "ENTITY_CONFLICT"
    | "FACT_CONTRADICTION"
    | "INTENT_MISMATCH"
    | "LOW_CONFIDENCE"
    | "VALIDATOR_REJECTED";
}

const NUMBER_WORDS_MAP: Record<string, number> = {
  "1": 1, "satu": 1, "one": 1,
  "2": 2, "dua": 2, "two": 2,
  "3": 3, "tiga": 3, "three": 3,
  "4": 4, "empat": 4, "four": 4,
  "5": 5, "lima": 5, "five": 5,
  "6": 6, "enam": 6, "six": 6,
  "7": 7, "tujuh": 7, "seven": 7,
  "8": 8, "delapan": 8, "eight": 8,
};

const HALLUCINATION_OR_ARTIFACT_REGEX =
  /(?:sebagai\s+(?:ai|model\s+bahasa)|saya\s+tidak\s+(?:memiliki\s+akses|dapat\s+menjawab)|kemungkinan\s+besar|hanya\s+spekulasi|tidak\s+ada\s+catatan\s+resmi|belum\s+ada\s+konsensus|sulit\s+dipastikan\s+secara\s+pasti|```|\{"answer"\s*:|\[object\s+object\]|^undefined$|^null$|https?:\/\/\S+)/i;

const UNCERTAIN_START_REGEX = /^(?:tidak\s+pasti|tidak\s+dapat\s+dipastikan|belum\s+dapat\s+dipastikan|tidak\s+diketahui|ambigu|premise\s+mismatch|image\s+tidak\s+jelas)/i;

/**
 * Extracts explicit item-count request for open-ended list questions as well as MCQs.
 * Reuses extractRequestedCardinality from quizUtils and handles natural phrasing like
 * "Sebutkan 3 contoh planet", "Berikan 2 negara di Asia Tenggara".
 */
export function detectConstraintCardinality(question: string): number | null {
  if (!question) return null;
  const baseCard = extractRequestedCardinality(question);
  if (baseCard !== null) return baseCard;

  const qLower = question.toLowerCase();
  // "dua kali usia anaknya" is a multiplier, not a requested item count
  if (/\b(?:dua|tiga|empat|lima|2|3|4|5)\s+kali\b/i.test(qLower)) return null;
  // Exclude ordinals or relational constraints ("3 besar", "terbesar ke-2", "antara 1 dan 20")
  if (/\bke-?[1-8]\b/i.test(qLower)) return null;

  const listMatch = qLower.match(
    /\b(?:sebutkan(?:lah)?|berikan(?:lah)?|tuliskan(?:lah)?|apa\s+saja|siapa\s+saja|mana\s+saja)\s+(?:nama\s+)?([1-8]|satu|dua|tiga|empat|lima|enam|tujuh|delapan)\s+(?:contoh|jenis|macam|hal|nama|buah|bagian|ciri|sifat|manfaat|fungsi|penyebab|dampak|faktor|unsur|komponen|negara|kota|pulau|provinsi|planet|organ|hewan|tumbuhan|tokoh|warna|sila|agama|bahasa)\b/i
  );
  if (listMatch && NUMBER_WORDS_MAP[listMatch[1]]) {
    return NUMBER_WORDS_MAP[listMatch[1]];
  }

  return null;
}

/**
 * Safely splits list items without corrupting decimal numbers ("3,14"), coordinates,
 * hierarchical locations ("Blitar, Jawa Timur"), or parenthetical commas.
 */
export function splitListItemsSafely(answer: string, question = ""): string[] {
  const clean = (answer || "").trim();
  if (!clean) return [];
  if (isSingleHierarchicalPlace(clean, question)) {
    return [clean];
  }

  // Normalize numbered / bulleted multi-line lists: "1. Merkurius\n2. Venus\n3. Bumi"
  if (/\n/.test(clean) || /(?:^|\s)\d+\.\s+\S+/.test(clean)) {
    const lineSplit = clean
      .split(/\n+/)
      .map((l) => l.replace(/^\s*(?:\d+[\.\)]|[-•*])\s*/, "").trim())
      .filter(Boolean);
    if (lineSplit.length >= 2) {
      return lineSplit;
    }
    const inlineNumbered = clean
      .split(/(?:^|\s+)\d+[\.\)]\s+/)
      .map((s) => s.trim().replace(/[,;]+$/, ""))
      .filter(Boolean);
    if (inlineNumbered.length >= 2) {
      return inlineNumbered;
    }
  }

  // Mask parenthetical text and decimal commas so they aren't split
  const maskedParts: string[] = [];
  let masked = clean.replace(/\([^)]*\)/g, (m) => {
    maskedParts.push(m);
    return `__PAREN_${maskedParts.length - 1}__`;
  });
  masked = masked.replace(/(\d),(\d)/g, "$1__DEC_COMMA__$2");

  const rawParts = masked
    .split(/;\s*|,\s+|\s+(?:dan|serta|and)\s+/i)
    .map((part) =>
      part
        .replace(/__DEC_COMMA__/g, ",")
        .replace(/__PAREN_(\d+)__/g, (_, i) => maskedParts[parseInt(i, 10)] || "")
        .trim()
    )
    .filter((p) => p.length > 0);

  return rawParts;
}

function parseComparableNumber(raw: string): number | null {
  const clean = (raw || "").trim();
  if (!clean) return null;
  // Pure fraction like "3/4"
  const fracMatch = clean.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
  if (fracMatch) {
    const den = parseFloat(fracMatch[2]);
    if (den !== 0) return parseFloat(fracMatch[1]) / den;
  }
  // Reject multi-number lists like "2, 3, 5"
  if (/^\d+(?:\s*,\s*\d+)+$/.test(clean) && !/^\d+,\d{1,3}$/.test(clean)) {
    return null;
  }
  const numMatch = clean.match(/^(-?\d+(?:[.,]\d+)?)\s*(?:%|[a-zA-Z°²³\/]*)?$/);
  if (!numMatch) return null;
  const val = parseFloat(numMatch[1].replace(",", "."));
  return isNaN(val) ? null : val;
}

/**
 * SMART ANSWER VALIDATOR
 * Validates answer constraints (item count, MCQ format, YEAR, PERSON, deterministic math parity)
 * without corrupting already-correct answers.
 */
export function validateSmartAnswer(params: {
  question: string;
  answer: string;
  category?: string;
  engine?: EngineType;
  universalIR?: UniversalQuestionIR | null;
  confidence?: number;
  isSpecializedAiMode?: boolean;
  isRiddle?: boolean;
}): SmartValidationResult {
  const rawAns = (params.answer || "").trim();
  const question = (params.question || "").trim();

  if (!rawAns || !question) {
    return {
      valid: false,
      sanitizedAnswer: rawAns || "TIDAK PASTI",
      modified: false,
      issues: ["EMPTY_ANSWER_OR_QUESTION"],
      requestedCardinality: null,
    };
  }

  // Uncertain headline but deterministically solvable question: the concrete
  // local answer wins over "Tidak Dapat Dipastikan" (benchmark TRI-06, where the
  // explanation itself solved x = 24 while the headline claimed uncertainty).
  if (UNCERTAIN_START_REGEX.test(rawAns) && !params.isSpecializedAiMode && !params.isRiddle) {
    const detMath = solveDeterministicMath(question);
    if (
      detMath?.answer &&
      (detMath.confidence <= 1 ? detMath.confidence * 100 : detMath.confidence) >= 95 &&
      isIntentCompatible(question, detMath.answer, detMath.category)
    ) {
      return {
        valid: true,
        sanitizedAnswer: enforceRequestedTargetUnit(detMath.answer, question).answer,
        modified: true,
        issues: ["UNCERTAIN_HEADLINE_OVERRIDDEN_BY_DETERMINISTIC_MATH"],
        requestedCardinality: null,
        mathCrossChecked: true,
      };
    }
  }

  // Skip mutation for uncertainty markers or specialized visual/lyric modes
  if (UNCERTAIN_START_REGEX.test(rawAns) || params.isSpecializedAiMode) {
    return {
      valid: true,
      sanitizedAnswer: rawAns,
      modified: false,
      issues: [],
      requestedCardinality: null,
    };
  }

  const issues: string[] = [];
  let sanitized = rawAns;
  let modified = false;
  let shouldEscalate = false;
  let mathCrossChecked = false;

  const optStruct = detectOptionStructure(question);
  const requestedCard = detectConstraintCardinality(question);

  // 1. MULTIPLE-CHOICE FORMAT VALIDATION
  if (optStruct.hasOptions) {
    const normalizedMcq = normalizeMultipleChoiceAnswer(sanitized, question);
    if (normalizedMcq && normalizedMcq !== sanitized) {
      sanitized = normalizedMcq;
      modified = true;
    }

    const letters = ekstrak_huruf_multiple(sanitized, optStruct.options);
    if (letters.length === 0 && !isListedOption(sanitized, question)) {
      issues.push("MCQ_INVALID_OPTION");
      shouldEscalate = true;
    } else if (optStruct.choiceType === "SINGLE_CHOICE" && (!requestedCard || requestedCard === 1)) {
      const singleLetter = letters[0];
      const optText = optStruct.options.get(singleLetter);
      if (optText && !new RegExp(`^${singleLetter}\\.\\s+`, "i").test(sanitized)) {
        sanitized = `${singleLetter}. ${optText}`;
        modified = true;
      }
    } else if (requestedCard !== null && letters.length !== requestedCard) {
      issues.push(`MCQ_CARDINALITY_MISMATCH: expected ${requestedCard}, got ${letters.length}`);
      if (letters.length < requestedCard && demandsSeveralOptions(question, sanitized, optStruct.options)) {
        shouldEscalate = true;
      }
    }

    return {
      valid: issues.length === 0,
      sanitizedAnswer: sanitized,
      modified,
      issues,
      requestedCardinality: requestedCard,
      detectedItemCount: letters.length,
      shouldEscalate,
    };
  }

  // 2. EXPLICIT ITEM CARDINALITY VALIDATION (e.g., "Sebutkan 3 planet...", "2 warna primer")
  let detectedItemCount: number | undefined = undefined;
  if (requestedCard !== null && requestedCard >= 2 && !params.isRiddle) {
    const items = splitListItemsSafely(sanitized, question);
    detectedItemCount = items.length;
    if (items.length > requestedCard) {
      sanitized = items.slice(0, requestedCard).join(", ");
      detectedItemCount = requestedCard;
      modified = true;
    } else if (items.length < requestedCard) {
      issues.push(`CARDINALITY_UNDERFLOW: expected ${requestedCard}, got ${items.length}`);
      shouldEscalate = true;
    } else if (/\n|^\s*\d+\.\s+/.test(rawAns)) {
      // Normalize clean comma-separated answer-only list when count matches
      const cleanJoined = items.join(", ");
      if (cleanJoined !== sanitized) {
        sanitized = cleanJoined;
        modified = true;
      }
    }
  }

  // 3. DETERMINISTIC MATH CROSS-VALIDATION (for external LLM numeric/math answers)
  if (
    params.engine &&
    params.engine !== "LOCAL" &&
    !params.isRiddle &&
    requestedCard === null &&
    !detectTrapQuestion(question).isTrap &&
    !evaluateQuestionPremise(question).isFalsePremise
  ) {
    const isMathCtx =
      params.category === "MATEMATIKA" ||
      isMathQuestion(question) ||
      /^\s*(?:berapa\s+(?:hasil|nilai|jumlah)|hitung(?:lah)?)\b/i.test(question);

    if (isMathCtx) {
      const advMath = solveAdvancedLocalMath(question);
      const detMath = solveDeterministicMath(question);
      const detPick =
        detMath && detMath.answer
          ? {
              answer: detMath.answer,
              category: detMath.category,
              confidence: detMath.confidence <= 1 ? detMath.confidence * 100 : detMath.confidence,
            }
          : advMath && advMath.answer
          ? {
              answer: advMath.answer,
              category: advMath.category,
              confidence: 100,
            }
          : null;

      if (
        detPick &&
        detPick.answer &&
        detPick.confidence >= 95 &&
        isIntentCompatible(question, detPick.answer, detPick.category)
      ) {
        mathCrossChecked = true;
        const detGuarded = enforceRequestedTargetUnit(detPick.answer, question).answer;
        const detNum = parseComparableNumber(detGuarded);
        const candNum = parseComparableNumber(sanitized);
        if (detNum !== null && candNum !== null && Math.abs(detNum - candNum) > 1e-3) {
          issues.push(`MATH_PARITY_CONFLICT: LLM=${sanitized}, DET=${detGuarded}`);
          sanitized = detGuarded;
          modified = true;
        }
      }
    }
  }

  // 4. REQUESTED ENTITY TYPE CONSTRAINTS (YEAR / PERSON / CONTRACT)
  const reqType = detectRequestedEntityType(question);
  if (reqType === "YEAR" && !/^(?:tidak\s+pasti|bukan\b|premis\b|tidak\s+ada)/i.test(sanitized)) {
    const hasValidYear = /\b(?:1\d{3}|20\d{2}|\d+\s*(?:sm|masehi|sebelum\s+masehi)|abad\s+(?:ke-)?\d+)\b/i.test(sanitized);
    if (!hasValidYear) {
      issues.push(`YEAR_CONSTRAINT_VIOLATION: "${sanitized}"`);
      shouldEscalate = true;
    }
  }

  if (
    reqType === "PERSON" &&
    requestedCard === null &&
    !/\b(?:siapa\s+saja|sebutkan|daftar|perusahaan|organisasi|negara|kota|wilayah)\b/i.test(question.toLowerCase())
  ) {
    const lower = sanitized.toLowerCase();
    if (/^\d+(?:[.,]\d+)?$/.test(lower) || /^(?:benar|salah|ya|tidak|true|false)$/i.test(lower)) {
      issues.push(`PERSON_CONSTRAINT_VIOLATION: "${sanitized}"`);
      shouldEscalate = true;
    }
  }

  if (params.universalIR) {
    const contract = verifyAnswerContract(sanitized, params.universalIR, params.confidence ?? 85);
    if (
      (contract.contractStatus === "IMPOSSIBLE_PREMISE" || contract.contractStatus === "UNCERTAIN") &&
      contract.enforcedAnswer
    ) {
      sanitized = contract.enforcedAnswer;
      modified = true;
    } else if (!contract.isValid && contract.contractStatus === "TYPE_MISMATCH") {
      issues.push(`CONTRACT_TYPE_MISMATCH: ${contract.reason}`);
      shouldEscalate = true;
    }
  }

  // 4b. General Entity-Type Gate (rejects/transforms intermediate entities like capital instead of province, country instead of language/currency)
  const isNumericCandidate =
    params.category === "MATEMATIKA" ||
    /^-?\d+(?:[.,]\d+)?(?:\s*[a-zA-Z%°²³\/]+)?$/.test(sanitized);
  if (!params.isRiddle && !params.isSpecializedAiMode && !isNumericCandidate && !UNCERTAIN_START_REGEX.test(sanitized)) {
    const entityGate = validateAndTransformAnswer(question, sanitized, params.category);
    if (!entityGate.isValid) {
      issues.push(`ENTITY_TYPE_GATE_REJECTED: ${entityGate.reason || "Intermediate or mismatched entity type"}`);
      shouldEscalate = true;
    } else if (entityGate.transformedAnswer && entityGate.transformedAnswer !== sanitized) {
      sanitized = entityGate.transformedAnswer;
      modified = true;
    }
  }

  // 5. Redundant trailing '.0' integer cleanup for external LLM numeric outputs (e.g., pH "7.0" -> "7")
  if (
    params.engine &&
    params.engine !== "LOCAL" &&
    !optStruct.hasOptions &&
    !/\b(?:versi|version|desimal|angka\s+di\s+belakang\s+koma|titik|ip\s*address)\b/i.test(question) &&
    /^-?\d+\.0+$/.test(sanitized)
  ) {
    sanitized = sanitized.replace(/^(-?\d+)\.0+$/, "$1");
    modified = true;
  }

  return {
    valid: issues.length === 0,
    sanitizedAnswer: sanitized,
    modified,
    issues,
    requestedCardinality: requestedCard,
    detectedItemCount,
    mathCrossChecked,
    shouldEscalate,
  };
}

/**
 * ANSWER RELIABILITY GUARD
 * Final pre-return safety gate verifying core alignment, entity consistency,
 * factual contradictions, hallucination indicators, and false premises.
 */
export function guardAnswerReliability(params: {
  question: string;
  answer: string;
  category?: string;
  engine?: EngineType;
  confidence?: number;
  detectedType?: string;
  knowledgeGapStatus?: string;
  isSpecializedAiMode?: boolean;
  isRiddle?: boolean;
  validationResult?: SmartValidationResult;
  explanation?: string;
  skipFactCheck?: boolean;
}): ReliabilityGuardResult {
  const question = (params.question || "").trim();
  let answer = (params.answer || "").trim();

  // 1. Empty / JSON leak / Artifact / Question echo check
  if (!answer || isGenuineUncertainty(answer) && !UNCERTAIN_START_REGEX.test(answer)) {
    return {
      reliable: false,
      finalAnswer: "TIDAK PASTI",
      overridden: true,
      reason: "Jawaban kosong atau tidak memberikan kepastian faktual.",
      detectedIssue: "EMPTY_OR_ECHO",
    };
  }

  if (HALLUCINATION_OR_ARTIFACT_REGEX.test(answer) && !UNCERTAIN_START_REGEX.test(answer)) {
    return {
      reliable: false,
      finalAnswer: "TIDAK PASTI",
      overridden: true,
      reason: "Terdeteksi indikasi spekulasi, penolakan model, atau artefak format.",
      detectedIssue: "HALLUCINATION_LEAK",
    };
  }

  // Question-echo detector (non-challenge answers repeating the prompt verbatim or echoing "Siapakah <X>?" -> "<X>")
  const normQ = question.toLowerCase().replace(/[^a-z0-9]/g, "");
  const normA = answer.toLowerCase().replace(/[^a-z0-9]/g, "");
  const whoIsMatch = question.match(/^\s*siapa(?:kah)?\s+(?:itu\s+|sosok\s+|tokoh\s+)?([^?]+)\??\s*$/i);
  const normWhoSubject = whoIsMatch ? whoIsMatch[1].toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  if (
    params.detectedType !== "CHAT_CHALLENGE" &&
    ((normQ.length > 18 && normA === normQ) || (normWhoSubject.length >= 6 && normA === normWhoSubject))
  ) {
    return {
      reliable: false,
      finalAnswer: "TIDAK PASTI",
      overridden: true,
      reason: "Jawaban hanya mengulang teks atau subjek pertanyaan tanpa informasi peran.",
      detectedIssue: "EMPTY_OR_ECHO",
    };
  }

  // Headline/explanation contradiction: an uncertain headline whose own explanation
  // derives a concrete result ("...menghasilkan x = 24") must surface that result.
  // Conservative extraction only (explicit x = N / menghasilkan N / jadi N <unit>),
  // and never for future/temporal questions where uncertainty is the correct answer.
  if (
    UNCERTAIN_START_REGEX.test(answer) &&
    params.explanation &&
    params.knowledgeGapStatus !== "AMBIGUOUS" &&
    params.detectedType !== "TEMPORAL_FUTURE_UNRESOLVED" &&
    !/\b(?:20[3-9]\d|masa\s+depan|belum\s+(?:terjadi|berlangsung|ditentukan))\b/i.test(question)
  ) {
    const expl = params.explanation;
    // Prefer the final derived value: "36 + x = 2 * (6 + x) menghasilkan x = 24"
    // contains an early "x = 2" that is part of the equation, not the result.
    const xMatches = [...expl.matchAll(/\bx\s*=\s*(-?\d+(?:[.,]\d+)?)\s*(tahun|menit|jam|hari)?/gi)];
    const derived =
      expl.match(/\bmenghasilkan\s+x\s*=\s*(-?\d+(?:[.,]\d+)?)\s*(tahun|menit|jam|hari)?/i) ||
      (xMatches.length > 0 ? xMatches[xMatches.length - 1] : null) ||
      expl.match(/\b(?:menghasilkan|sehingga|jadi|jawabannya(?:\s+adalah)?)\s+(?:x\s*=\s*)?(-?\d+(?:[.,]\d+)?)\s*(tahun|menit|jam|hari)\b/i);
    if (derived) {
      const unit = derived[2] || (/\btahun\s+lagi\b/i.test(question) ? "tahun" : "");
      return {
        reliable: true,
        finalAnswer: unit ? `${derived[1]} ${unit}` : derived[1],
        overridden: true,
        reason: "Headline tidak pasti bertentangan dengan penjelasan yang memuat hasil konkret; hasil penjelasan dipromosikan.",
        detectedIssue: "INTENT_MISMATCH",
      };
    }
  }

  // Uncertain headline, but the explanation states exactly one year for a
  // "tahun berapa" question ("...didirikan ... pada tahun 1293."): the
  // headline contradicts its own explanation, so promote that year.
  // Conservative: unique year, absent from the question, no hedging words.
  if (
    UNCERTAIN_START_REGEX.test(answer) &&
    params.explanation &&
    detectRequestedEntityType(question) === "YEAR" &&
    !/\b(?:mungkin|kira-kira|diperkirakan|tidak\s+pasti|belum\s+pasti|sekitar)\b/i.test(params.explanation)
  ) {
    const years = [...new Set([...params.explanation.matchAll(/\b(1\d{3}|20\d{2})\b/g)].map((m) => m[1]))]
      .filter((y) => !question.includes(y));
    if (years.length === 1) {
      return {
        reliable: true,
        finalAnswer: years[0],
        overridden: true,
        reason: "Headline tidak pasti bertentangan dengan penjelasan yang menyebut satu tahun konkret; tahun penjelasan dipromosikan.",
        detectedIssue: "INTENT_MISMATCH",
      };
    }
  }

  // Pass through explicit uncertainty/ambiguity markers cleanly (marked unreliable for permanent caching)
  if (
    UNCERTAIN_START_REGEX.test(answer) ||
    params.knowledgeGapStatus === "AMBIGUOUS" ||
    params.knowledgeGapStatus === "INSUFFICIENT_EVIDENCE" ||
    params.knowledgeGapStatus === "EXTERNAL_FAILURE" ||
    params.detectedType === "TEMPORAL_FUTURE_UNRESOLVED" ||
    params.detectedType === "GIBBERISH_GUARD"
  ) {
    return {
      reliable: false,
      finalAnswer: answer,
      overridden: false,
      reason: "Output berupa penanda ketidakpastian atau ambiguitas yang sah.",
    };
  }

  if (!question || params.isSpecializedAiMode) {
    return {
      reliable: true,
      finalAnswer: answer,
      overridden: false,
    };
  }

  const hasOptions = detectOptionStructure(question).hasOptions || splitListedOptions(question) !== null;

  // 2. False-premise gate across ALL engines (including fast paths)
  if (!hasOptions && !params.isRiddle) {
    const premiseEval = evaluateQuestionPremise(question);
    const isAlreadyCorrecting = /^(?:tidak\s+pasti|bukan\b|premis\b|tidak\s+ada\b|tidak\s+pernah\b|tidak\s+memiliki\b|0\s*[—-])\b/i.test(
      answer.toLowerCase()
    );
    if (premiseEval.isFalsePremise && !isAlreadyCorrecting) {
      return {
        reliable: false,
        finalAnswer: premiseEval.enforcedAnswer || "TIDAK PASTI",
        overridden: true,
        reason: premiseEval.reason || "Pertanyaan mengandung premis keliru.",
        detectedIssue: "FALSE_PREMISE",
      };
    }
  }

  // 3. Intent & core alignment check
  if (
    !hasOptions &&
    !params.isRiddle &&
    params.engine !== "LOCAL" &&
    !isIntentCompatible(question, answer, params.category)
  ) {
    return {
      reliable: false,
      finalAnswer: "TIDAK PASTI",
      overridden: true,
      reason: "Jawaban tidak selaras dengan maksud inti pertanyaan.",
      detectedIssue: "INTENT_MISMATCH",
    };
  }

  // 4. Known-fact contradiction check (for non-LOCAL answers, skipped if caller already verified identical pair)
  if (!params.skipFactCheck && !hasOptions && !params.isRiddle && params.engine && params.engine !== "LOCAL") {
    const factCheck = verifyAnswer({
      question,
      answer,
      category: params.category,
    });
    if (factCheck.status === "CONFLICT") {
      if (factCheck.normalizedExpected) {
        answer = factCheck.normalizedExpected;
        return {
          reliable: true,
          finalAnswer: answer,
          overridden: true,
          reason: `Dikoreksi oleh fakta terverifikasi (${factCheck.reason}).`,
          detectedIssue: "FACT_CONTRADICTION",
        };
      }
      return {
        reliable: false,
        finalAnswer: "TIDAK PASTI",
        overridden: true,
        reason: `Bertentangan dengan fakta yang diketahui (${factCheck.reason}).`,
        detectedIssue: "FACT_CONTRADICTION",
      };
    }
  }

  // 5. Entity type & anchor conflict check (skip pure math/numeric answers)
  const isNumericOrMath =
    params.category === "MATEMATIKA" || /^-?\d+(?:[.,]\d+)?(?:\s*[a-zA-Z%°²³\/]+)?$/.test(answer);
  if (!hasOptions && !params.isRiddle && !isNumericOrMath) {
    const entityCheck = validateAndTransformAnswer(question, answer, params.category);
    if (!entityCheck.isValid) {
      if (params.engine !== "LOCAL") {
        return {
          reliable: false,
          finalAnswer: "TIDAK PASTI",
          overridden: true,
          reason: entityCheck.reason || "Ketidaksesuaian tipe atau relasi entitas.",
          detectedIssue: "ENTITY_CONFLICT",
        };
      }
    } else if (entityCheck.transformedAnswer && entityCheck.transformedAnswer !== answer) {
      answer = entityCheck.transformedAnswer;
    }
  }

  // 6. Smart Validator unresolved violation check
  if (params.validationResult && !params.validationResult.valid && params.engine !== "LOCAL") {
    const hasFatalTypeMismatch = params.validationResult.issues.some((i) =>
      i.startsWith("CONTRACT_TYPE_MISMATCH") ||
      i.startsWith("ENTITY_TYPE_GATE_REJECTED") ||
      i.startsWith("PERSON_CONSTRAINT_VIOLATION") ||
      i.startsWith("YEAR_CONSTRAINT_VIOLATION")
    );
    if (hasFatalTypeMismatch) {
      return {
        reliable: false,
        finalAnswer: "TIDAK PASTI",
        overridden: true,
        reason: params.validationResult.issues.join("; "),
        detectedIssue: "VALIDATOR_REJECTED",
      };
    }
    return {
      reliable: false,
      finalAnswer: answer,
      overridden: false,
      reason: params.validationResult.issues.join("; "),
      detectedIssue: "VALIDATOR_REJECTED",
    };
  }

  // 7. Confidence gate for non-local answers
  if (params.engine && params.engine !== "LOCAL" && typeof params.confidence === "number" && params.confidence < 75) {
    return {
      reliable: false,
      finalAnswer: answer,
      overridden: false,
      reason: `Confidence terlalu rendah (${params.confidence}%) untuk dianggap terverifikasi.`,
      detectedIssue: "LOW_CONFIDENCE",
    };
  }

  return {
    reliable: true,
    finalAnswer: answer,
    overridden: answer !== params.answer.trim(),
  };
}
