/**
 * CERDAS CERMAT AI — RIDDLE & TRICK QUESTION ENGINE
 * Location: server/riddleEngine.ts
 *
 * Classifies and resolves questions where surface wording differs from semantic intent:
 * - Paradoxical properties ("has keys but cannot open doors", "gets wetter as it dries")
 * - Inanimate object personification ("has a face and two hands but no arms", "punya kaki tapi tidak bisa berjalan")
 * - Wordplay and pun detection
 * - Distinguishes riddles from literal factual questions (anti-overclassification)
 */

import { solveTransformationRiddle } from "./constraintReasoning";
import { solveInstantRiddleBank } from "../src/utils/knowledge/riddleAndTrickBank";
import { KNOWN_RIDDLES } from "../shared/knownRiddles";

export type { RiddleClassification } from "../shared/knownRiddles";
import type { RiddleClassification } from "../shared/knownRiddles";

export interface RiddleAnalysis {
  isRiddle: boolean;
  classification: RiddleClassification;
  confidence: number;
  reason?: string;
  identifiedArchetype?: string;
}

export interface RiddleResult {
  answer: string;
  explanation: string;
  category: "TEBAK-TEBAKAN";
}



/**
 * Structural markers indicative of riddles or trick questions.
 */
const RIDDLE_STRUCTURAL_SIGNALS = [
  /what\s+has\s+[\w\s]+(?:but|yet)\s+(?:cannot|can't|no)\b/i,
  /what\s+(?:gets|becomes)\s+[\w\s]+as\s+it\s+[\w\s]+/i,
  /apa\s+yang\s+punya\s+[\w\s]+tapi\s+(?:tidak|nggak|bukan)\b/i,
  /semakin\s+[\w\s]+(?:semakin|malah)\s+[\w\s]+/i,
  /\btebak-tebakan\b/i,
  /\btebak\s+siapakah\s+aku\b/i,
  /\bsiapakah\s+aku\b/i,
  /\briddle\s+me\s+this\b/i,
];

/**
 * High-confidence literal factual markers that disqualify a question from being a riddle.
 */
const LITERAL_EXCLUSIONS = [
  /(?:apa|apakah|sebutkan)?\s*ibukota\b/i,
  /(?:siapa|apakah)?\s*penemu\b/i,
  /(?:siapa|apakah)?\s*presiden\b/i,
  /(?:siapa|apakah)?\s*pencipta\b/i,
  /(?:berapa|apakah)?\s*hasil\b/i,
  /(?:apa|apakah)?\s*rumus\b/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*candi\s+buddha\b/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*gunung\s+tertinggi\b/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*planet\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*hewan\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*samudra\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*benua\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*sungai\s+ter/i,
  /^apakah\s+[\w\s]+terjadi\s+pada\b/i,
  /^what\s+is\s+the\s+capital\b/i,
  /^who\s+invented\b/i,
  /^who\s+is\s+the\s+president\b/i,
  /^who\s+won\b/i,
];

/**
 * Detects whether a question is a riddle, wordplay, trick question, or literal.
 */
export function detectRiddle(question: string): RiddleAnalysis {
  if (!question || typeof question !== "string") {
    return { isRiddle: false, classification: "LITERAL", confidence: 1.0 };
  }

  const clean = question.trim();

  // 1. Literal factual check (Anti-Overclassification Guard)
  for (const exclusion of LITERAL_EXCLUSIONS) {
    if (exclusion.test(clean)) {
      return {
        isRiddle: false,
        classification: "LITERAL",
        confidence: 0.99,
        reason: "Matches explicit literal factual question structure",
      };
    }
  }

  // 2. Known riddles direct match
  for (const item of KNOWN_RIDDLES) {
    for (const pat of item.patterns) {
      if (pat.test(clean)) {
        return {
          isRiddle: true,
          classification: item.classification,
          confidence: 0.98,
          reason: "Matches classic riddle archetype",
          identifiedArchetype: item.answer,
        };
      }
    }
  }

  // 2a. Large shared local riddle, plesetan & logic-trick bank
  const sharedRiddleDetect = solveInstantRiddleBank(clean);
  if (sharedRiddleDetect) {
    return {
      isRiddle: true,
      classification: sharedRiddleDetect.classification,
      confidence: 0.98,
      reason: "Matches shared local riddle & trick bank",
      identifiedArchetype: sharedRiddleDetect.answer,
    };
  }

  // 2b. Transformation riddle check (rotations, glyphs, flips)
  const transRiddle = solveTransformationRiddle(clean);
  if (transRiddle.isTransformation) {
    return {
      isRiddle: true,
      classification: "RIDDLE",
      confidence: 0.99,
      reason: "Transformation / visual glyph riddle detected",
      identifiedArchetype: transRiddle.answer,
    };
  }

  // 3. Structural riddle signals
  for (const sig of RIDDLE_STRUCTURAL_SIGNALS) {
    if (sig.test(clean)) {
      return {
        isRiddle: true,
        classification: "RIDDLE",
        confidence: 0.9,
        reason: "Contains paradoxical or personified riddle structure",
      };
    }
  }

  // 4. Default: Literal
  return {
    isRiddle: false,
    classification: "LITERAL",
    confidence: 0.95,
  };
}

/**
 * Solves known riddles deterministically without LLM roundtrip.
 */
export function solveRiddle(question: string): RiddleResult | null {
  if (!question || typeof question !== "string") return null;
  const clean = question.trim();

  for (const item of KNOWN_RIDDLES) {
    for (const pat of item.patterns) {
      if (pat.test(clean)) {
        return {
          answer: item.answer,
          explanation: item.explanation,
          category: "TEBAK-TEBAKAN",
        };
      }
    }
  }

  // Large shared local riddle, plesetan & logic-trick bank
  const sharedHit = solveInstantRiddleBank(clean);
  if (sharedHit) {
    return {
      answer: sharedHit.answer,
      explanation: sharedHit.explanation,
      category: "TEBAK-TEBAKAN",
    };
  }

  // Transformation riddle solver
  const transRiddle = solveTransformationRiddle(clean);
  if (transRiddle.isTransformation && transRiddle.answer) {
    return {
      answer: transRiddle.answer,
      explanation: transRiddle.explanation || "Teka-teki transformasi visual / angka.",
      category: "TEBAK-TEBAKAN",
    };
  }

  // Orthographic letter riddle solver ("Huruf apa yang ada di tengah-tengah air?", "huruf di tengah kata ...")
  const midLetterMatch = clean.match(/huruf\s+(?:apa\s+)?(?:yang\s+)?(?:ada\s+)?di\s+tengah(?:-tengah)?\s+(?:kata\s+)?([a-zA-Z]+)/i);
  if (midLetterMatch) {
    const word = midLetterMatch[1].trim();
    if (word.length > 0 && !/^(?:kalimat|paragraf|halaman|baris|bait|soal|cerita)$/i.test(word)) {
      const midIdx = Math.floor(word.length / 2);
      const midChar = word[midIdx];
      return {
        answer: `Huruf '${midChar}'`,
        explanation: `Secara ortografis (ejaan kata), huruf di tengah-tengah kata "${word}" adalah huruf '${midChar}'.`,
        category: "TEBAK-TEBAKAN",
      };
    }
  }

  return null;
}
