/**
 * Local Deterministic Math Solver & Knowledge Engine (STEP 6D++ Enterprise Math Suite)
 * Covers ALL mathematics & cerdas cermat domains locally & deterministically without eval():
 * 1. Indonesian Number Normalization (Decimal comma e.g. 2,5 + 3,5, Thousands dot e.g. Rp 50.000 - Rp 15.000)
 * 2. Multiple Choice Clean Extraction & Matching (A, B, C, D)
 * 3. Arithmetic & Exact Rational Fractions (+, -, *, /, ^, %, ! postfix factorial e.g. -1x8!)
 * 4. Sequences & Series (Barisan & Deret Aritmatika Un/Sn, Geometri, Pola Bilangan, Fibonacci)
 * 5. Algebraic Function & Variable Substitution (f(x) = 3x - 5 -> f(4); jika x = 3, y = -2, 2x^2 - 3y)
 * 6. Scale & Ratio (Skala Peta, Perbandingan Senilai & Berbalik Nilai)
 * 7. Probability & Sets (Peluang Dadu/Koin/Kartu, Himpunan Irisan & Gabungan)
 * 8. Number Theory (FPB/GCD, KPK/LCM, Primes, Factorials, Factors, Odd/Even)
 * 9. Roots in Expressions (sqrt, cbrt, \sqrt, \sqrt[3])
 * 10. Permutations & Combinations (nPr, nCr, P(n,r), C(n,r))
 * 11. Geometry & Mensuration (Persegi, Segitiga, Lingkaran, Kubus, Balok, Tabung, Pythagoras)
 * 12. Statistics (Mean/Rata-rata, Median, Modus, Range/Jangkauan)
 * 13. Algebra (Linear ax + b = c, Quadratic ax^2 + bx + c = 0)
 * 14. Trigonometry (sin, cos, tan special angles in expressions and standalone)
 * 15. Math Quantities & Time Units (Lusin, Kodi, Gross, Rim, Windu, Dasawarsa, Sudut Segitiga)
 * 16. Speed, Distance, Time (s = v * t)
 * 17. Social Arithmetic (Diskon, Untung/Rugi)
 * 18. Mathematical Constants (Pi, Euler, Golden Ratio)
 */

import { findOptionForAnswer } from "../shared/listedOptions";
import { enforceRequestedTargetUnit } from "../src/utils/questionTargetGuard";
import {
  Fraction,
  computeBigIntFactorial,
  extractMultipleChoice,
  gcd,
  isCalculationRequested,
  lcm,
  normalizeIndonesianNumbers,
  replaceLatexFractions,
  solveSharedCoreMath,
  solveSharedFractionOfChain,
  type MultipleChoiceParsed,
} from "../shared/math";

export {
  Fraction,
  computeBigIntFactorial,
  extractMultipleChoice,
  gcd,
  lcm,
  normalizeIndonesianNumbers,
  replaceLatexFractions,
  type MultipleChoiceParsed,
};

export interface MathResult {
  answer: string;
  category: "MATEMATIKA" | "FISIKA" | "LOGIKA" | "PENGETAHUAN UMUM" | string;
  confidence: number;
  explanation: string;
  engine: "LOCAL";
  latencyMs: number;
  extractedExpression?: string;
  isFraction?: boolean;
  selectedOption?: string;
}

import { solveLocalGeneralKnowledge, solveNegationMembership } from "./localGeneralKnowledge";
import {
  solveEngineBoostDeterministic,
  solveEngineBoostKnowledge,
  validateAnswerTarget,
} from "./engineBoostSolvers";
import { trySafeMathJsEval } from "./safeMathEval";
import {
  extractMathExpression,
  normalizeLatexAndSymbols,
  evaluateArithmeticToFraction,
} from "./mathExpressions";
export { normalizeLatexAndSymbols, extractMathExpression } from "./mathExpressions";
import {
  solveSequencesAndSeries,
  solvePolynomialDerivative,
  solveFunctionAndSubstitution,
  solveScaleAndRatio,
  solveProbabilityAndSets,
  solveNumberTheory,
  solveRootsAndPowers,
} from "./mathSequencesAndNumbers";
export { findSmallestFactorialDivisibleBy } from "./mathSequencesAndNumbers";
import {
  solveGeometry,
  solveSequentialNumberPuzzle,
  solveStatistics,
  solveAlgebra,
  solveTrigonometryStandalone,
} from "./mathGeometryAndAlgebra";
export { extractLinearEquationExpression } from "./mathGeometryAndAlgebra";
import {
  solveMathWordProblem,
  solveIndonesianWordArithmetic,
  solveClockAngle,
  solveMathUnitsAndQuantities,
  solveSocialArithmetic,
  solveShoppingChange,
  solveAgeProblem,
  solveAnimalLegs,
  solveMathConstants,
  solvePhysicsAndUnits,
  solveTimeAndDuration,
} from "./mathWordProblems";
export { parseIndonesianWordNumber, solveIndonesianWordArithmetic, solveShoppingChange, solveAgeProblem, solveAnimalLegs } from "./mathWordProblems";
import {
  solveBooleanEquality,
  solveParityListSelection,
  solveRound9Deterministic,
  solveLetterSequences,
  solveChemistryPh,
  solveLogicAndSyllogism,
  solveNationalAndWorldAcronyms,
} from "./mathLogicAndScience";
export { solveParityListSelection, solveNationalAndWorldAcronyms, solveRound9Deterministic, solveBooleanEquality } from "./mathLogicAndScience";

export function solveDeterministicMath(rawQuestion: string): MathResult | null {
  if (!rawQuestion || typeof rawQuestion !== "string") return null;

  // 0. Extract multiple choice options if present (A, B, C, D)
  const { cleanQuestion, options } = extractMultipleChoice(rawQuestion);
  const targetQuestion = cleanQuestion || rawQuestion;

  // Round25 gate kelengkapan (entry): klausa kedua yang tidak termodel solver
  // mana pun -> eskalasi utuh, jangan biarkan solver satu langkah menjawab.
  {
    const q = targetQuestion.toLowerCase();
    const dieCoin = /\bdadu\b/.test(q) && /\b(?:koin|uang\s+logam)\b/.test(q) && /\b(?:peluang|probabilitas)\b/.test(q);
    const dieCoinUnmodeled = dieCoin && (/\b(?:kartu|kelereng|bola|permen)\b/.test(q)
      || !/\bsisi\s+(?:angka|gambar)\b/.test(q)
      || !/\b(?:prima|genap|ganjil)\b|mata\s+dadu\s+\d|(?:lebih|kurang)\s+(?:dari|besar\s+dari|kecil\s+dari)\s+\d+/.test(q));
    const equalAreaUnmodeled = /sama\s+dengan\s+luas\s+persegi\s+panjang/.test(q)
      && /\b(?:lebar|panjang)\b/.test(q)
      && !/(?:berpanjang|panjangnya|berlebar|lebarnya)\s*\d/.test(q);
    if (dieCoinUnmodeled || equalAreaUnmodeled) return null;
  }

  // 0a. Boolean equality first, else the plain-arithmetic answer conflicts
  // with the correct Ya/Tidak in semanticVerifier Step 10b.
  const boolEq = solveBooleanEquality(targetQuestion);
  if (boolEq) return boolEq;

  // 0a2. "2/3 dari 3/4 dari 80": sebelum aritmetika umum mengambil pecahan
  // pertama saja dan menjawab "2/3".
  const fractionChain = solveSharedFractionOfChain(targetQuestion);
  if (fractionChain && Object.keys(options).length === 0) {
    return {
      answer: fractionChain.answer,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: fractionChain.explanation,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 0b. Chained Percentage Calculation:
  // Pattern 1: "40% × 750 + 15%", "40% * 750 + 15%", "40% dari 750 lalu ditambah 15%"
  const pctChainMatch = targetQuestion.trim().match(/^(\d+(?:[.,]\d+)?)\s*%\s*(?:dari|[×x*])\s*(\d+(?:[.,]\d+)?)\s*(?:,\s*)?(?:lalu|kemudian|terus)?\s*(ditambah|dikurangi|dijumlahkan|[+\-])\s*(\d+(?:[.,]\d+)?)\s*%$/i);
  if (pctChainMatch) {
    const p1 = parseFloat(pctChainMatch[1].replace(",", "."));
    const base = parseFloat(pctChainMatch[2].replace(",", "."));
    const op = pctChainMatch[3].toLowerCase();
    const p2 = parseFloat(pctChainMatch[4].replace(",", "."));
    const val1 = (p1 / 100) * base;
    const delta = (p2 / 100) * val1;
    const isMinus = op.includes("kurang") || op === "-";
    const ans = isMinus ? val1 - delta : val1 + delta;
    const formatted = Number.isInteger(ans) ? `${ans}` : `${parseFloat(ans.toFixed(4))}`;
    return {
      answer: formatted,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${p1}% × ${base} = ${val1}. ${isMinus ? "-" : "+"} ${p2}% (${delta}) = ${formatted}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Pattern 2: Sequential percentage increase/decrease on a numeric value:
  // e.g. "Sebuah nilai awal 100 dinaikkan 20% lalu hasilnya diturunkan 20%, berapa nilai akhirnya?"
  if (!/rp\.?/i.test(targetQuestion)) {
    const seqBaseMatch = targetQuestion.match(
      /(?:nilai\s+awal|bilangan(?:\s+awal)?|angka(?:\s+awal)?|modal|harga|jumlah(?:\s+awal)?)\s+(\d+(?:[.,]\d+)?)/i
    );
    const seqSteps = Array.from(
      targetQuestion.matchAll(
        /\b(dinaikkan|naik|ditambah|bertambah|meningkat|diturunkan|turun|dikurangi|berkurang|dipotong|didiskon|diskon)\s+(?:sebesar\s+)?(\d+(?:[.,]\d+)?)\s*%/gi
      )
    );
    if (seqBaseMatch && seqSteps.length >= 2) {
      let current = parseFloat(seqBaseMatch[1].replace(",", "."));
      for (const st of seqSteps) {
        const dir = st[1].toLowerCase();
        const pct = parseFloat(st[2].replace(",", "."));
        const isUp = /^(?:dinaikkan|naik|ditambah|bertambah|meningkat)$/.test(dir);
        current = isUp ? current * (1 + pct / 100) : current * (1 - pct / 100);
      }
      const rounded = Math.round(current * 10000) / 10000;
      return {
        answer: Number.isInteger(rounded) ? String(rounded) : String(rounded),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Perubahan persentase beruntun menghasilkan nilai akhir ${rounded}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  let res: MathResult | null = null;

  // 0c. Parity list selection (negated even/odd among listed integers) — before
  // generic arithmetic extraction can hijack the number list.
  res = solveParityListSelection(targetQuestion);

  // 0c2. Inti bersama server-browser (persen, untung/rugi, bunga, deret, skala,
  // perbandingan, geometri, kecepatan) sebelum solver khusus server.
  if (!res) {
    const core = solveSharedCoreMath(targetQuestion);
    if (core) {
      // Bila soal menulis satuannya dengan kata ("sentimeter persegi"), server menjawab dengan kata juga.
      const answer = /\b(?:senti|mili|desi|kilo)?meter\s+persegi\b/i.test(targetQuestion)
        ? core.answer.replace(/²$/, " persegi")
        : core.answer;
      res = { answer, category: core.category, confidence: 1, explanation: core.explanation, engine: "LOCAL", latencyMs: 0 };
    }
  }

  // 0d0. Round-9 strict deterministic solvers (syllogism, price percent
  // change, median/nilai tengah, plane figures) before looser patterns.
  if (!res) res = solveRound9Deterministic(targetQuestion);

  // 0d. Engine-boost deterministic patterns (unit conversion, debit, travel
  // time, reverse percentage, ratio sum/difference, map scale all directions,
  // unit price, day offsets, factors, next-term sequences). Strict patterns;
  // run before looser generic solvers that previously answered some of these
  // shapes confidently wrong (e.g. map-scale reverse -> "1/500000").
  if (!res) res = solveEngineBoostDeterministic(targetQuestion);

  // 1. Sequences & Series (Barisan & Deret Angka)
  if (!res) res = solveSequencesAndSeries(targetQuestion);

  // 1b. Letter Sequences / Deret Huruf TPA (A, C, E, G atau B, E, H, K)
  if (!res) res = solveLetterSequences(targetQuestion);

  // 2. Polynomial derivative first (strict grammar), then algebraic
  // function & variable substitution (f(x), jika x=..., y=...).
  if (!res) res = solvePolynomialDerivative(targetQuestion);
  if (!res) res = solveFunctionAndSubstitution(targetQuestion);

  // 3. Scale & Ratio (Skala peta, perbandingan)
  if (!res) res = solveScaleAndRatio(targetQuestion);

  // 4. Probability & Sets (Peluang & Himpunan)
  if (!res) res = solveProbabilityAndSets(targetQuestion);

  // 4b. Geometry & Shapes (Prioritized if geometry terms are present to prevent parenthetical fractions like "(gunakan pi = 22/7)" from being extracted as standalone arithmetic)
  const geometryFirst = !res && /\b(keliling|luas|volume|lingkaran|jari-jari|diameter|kubus|balok|tabung|kerucut|bola|prisma|limas|persegi|segitiga)\b/i.test(targetQuestion);
  if (geometryFirst) {
    res = solveGeometry(targetQuestion);
  }

  // 4c. Sequential Unknown-Number Word Problems ("Ada sebuah angka. Jika angka tersebut dibagi 2, hasilnya ditambah 10 menjadi 25")
  // Must run BEFORE extractMathExpression so partial sub-strings like "2 + 10" are never hijacked.
  if (!res) res = solveSequentialNumberPuzzle(targetQuestion);

  // 4d. Chemistry exact pH / pOH solver (handles [H+], [OH-], and pH + pOH = 14).
  // Strictly handles exact powers of 10 (10^-n or 0,0001) and escalates weak
  // acids/bases, buffers, dilutions, non-integer logs, or concentration targets.
  if (!res) res = solveChemistryPh(targetQuestion);

  // 5. Core Arithmetic, Fractions, Roots, Factorials in Expressions (-1x8!, 5! + 3!, 2,5 + 3,5)
  if (!res) {
    const expr = extractMathExpression(targetQuestion);
    // Pecahan tunggal yang masih punya "dari <angka>" baru sebagian soal.
    const isPartialFractionOf =
      Boolean(expr) &&
      /^\(?\s*\d+\s*\/\s*\d+\s*\)?$/.test(expr!) &&
      /\d+\s*\/\s*\d+\s+dari\s+(?:rp\.?\s*)?\d/i.test(targetQuestion);
    // "Perbandingan umur A dan B 3:4 ..." memakai ":" sebagai notasi rasio, bukan pembagian.
    const isRatioNotation =
      /\b(?:perbandingan|rasio)\b/i.test(targetQuestion) && /\d\s*:\s*\d/.test(targetQuestion);
    // "Siapa yang mengusulkan 2/3 anggota MPR harus hadir?" menyebut pecahan tanpa minta dihitung.
    const isRequested =
      Boolean(expr) &&
      isCalculationRequested(normalizeLatexAndSymbols(targetQuestion.replace(/\\\(|\\\)|\\\[|\\\]/g, " ")), expr!);
    if (expr && isRequested && !isPartialFractionOf && !isRatioNotation) {
      try {
        const frac = evaluateArithmeticToFraction(expr);
        if (frac !== null) {
          const wantsDecimal = /\b(?:desimal|decimal|koma)\b/i.test(rawQuestion);
          const wantsFraction = /\bpecahan(?:\s+(?:biasa|campuran|sederhana))?\b/i.test(rawQuestion);
          const exprHasDecimal = /\d+\.\d+/.test(expr);
          const exprHasSlashFraction = /\d+\s*\/\s*\d+/.test(expr);
          const preferDecimal =
            frac.den !== 1n &&
            (wantsDecimal || (!wantsFraction && exprHasDecimal && !exprHasSlashFraction));

          let formatted = frac.toString();
          let isFraction = frac.den !== 1n;
          if (preferDecimal) {
            let d = frac.den;
            let twos = 0;
            let fives = 0;
            while (d % 2n === 0n) { d /= 2n; twos++; }
            while (d % 5n === 0n) { d /= 5n; fives++; }
            const scale = Math.max(twos, fives);
            if (d === 1n && scale <= 12) {
              const neg = frac.num < 0n;
              const absNum = neg ? -frac.num : frac.num;
              const scaled = absNum * (2n ** BigInt(scale - twos)) * (5n ** BigInt(scale - fives));
              const digits = scaled.toString().padStart(scale + 1, "0");
              const intPart = digits.slice(0, digits.length - scale);
              const fracPart = digits.slice(digits.length - scale).replace(/0+$/, "");
              formatted = `${neg ? "-" : ""}${intPart}${fracPart ? `.${fracPart}` : ""}`;
              isFraction = false;
            } else if (wantsDecimal) {
              const rounded = Math.round(frac.toNumber() * 1e6) / 1e6;
              formatted = Number.isFinite(rounded) ? rounded.toString() : frac.toString();
              isFraction = false;
            }
          }

          res = {
            answer: formatted,
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `${expr} = ${formatted}`,
            engine: "LOCAL",
            latencyMs: 0,
            extractedExpression: expr,
            isFraction,
          };
        }
      } catch {
        // Fall through
      }
    }
  }

  // 5b. Arithmetic Word Problems ("Jika ada 3 apel lalu dimakan 1, tersisa berapa?")
  if (!res) res = solveMathWordProblem(targetQuestion);

  // 5c. Indonesian Word Numbers Arithmetic ("delapan puluh ditambah dua puluh")
  if (!res) res = solveIndonesianWordArithmetic(targetQuestion);

  // 6. Number Theory (FPB, KPK, Prima, Faktor)
  if (!res) res = solveNumberTheory(targetQuestion);

  // 7. Roots & Powers Standalone (Akar Kuadrat, Akar Pangkat 3)
  if (!res) res = solveRootsAndPowers(targetQuestion);

  // 8. Geometry & Shapes (Luas, Keliling, Volume, Pythagoras)
  if (!res && !geometryFirst) res = solveGeometry(targetQuestion);

  // 9. Statistics (Mean, Median, Modus, Range)
  if (!res) res = solveStatistics(targetQuestion);

  // 10. Algebra (Linear & Quadratic Equations)
  if (!res) res = solveAlgebra(targetQuestion);

  // 11. Trigonometry Standalone
  if (!res) res = solveTrigonometryStandalone(targetQuestion);

  // 11b. Clock Angle (Sudut Jarum Jam)
  if (!res) res = solveClockAngle(targetQuestion);

  // 12. Math Quantities & Time Units (Lusin, Kodi, Sudut Segitiga)
  if (!res) res = solveMathUnitsAndQuantities(targetQuestion);

  // 13. Speed, Distance, Time (s = v * t)

  // 14. Social Arithmetic (Diskon, Untung/Rugi)
  if (!res) res = solveSocialArithmetic(targetQuestion);
  if (!res) res = solveShoppingChange(targetQuestion);
  if (!res) res = solveAgeProblem(targetQuestion);
  if (!res) res = solveAnimalLegs(targetQuestion);

  // 15. Constants & Definitions (Pi, Euler, Golden Ratio)
  if (!res) res = solveMathConstants(targetQuestion);

  // 16. Physics & Unit Conversions (Kecepatan, Massa Jenis, Gaya, Energi, Ohm, Suhu)
  if (!res) res = solvePhysicsAndUnits(targetQuestion);

  // 17. Time Arithmetic & Indonesian Time Zones (Selisih Jam, Kedatangan, WIB/WITA/WIT)
  if (!res) res = solveTimeAndDuration(targetQuestion);

  // 18. Logic & Syllogism (Negasi Kuantor, Implikasi, Konvers, Invers, Silogisme)
  if (!res) res = solveLogicAndSyllogism(targetQuestion);

  // 19. Sandboxed mathjs fallback (pure expressions & explicit unit conversions)
  if (!res) res = trySafeMathJsEval(targetQuestion);

  if (!res) return null;

  // Answer-target validator: a local answer whose type cannot answer the
  // question word (ratio for a map distance, fraction for a price, no year
  // for "tahun berapa") is rejected so the question escalates to AI instead
  // of being answered confidently wrong.
  if (!validateAnswerTarget(targetQuestion, res.answer)) return null;

  // Match with multiple choice options if present; otherwise enforce requested target unit
  if (Object.keys(options).length > 0) {
    const optKey = findOptionForAnswer(res.answer, options);
    if (optKey) {
      res = {
        ...res,
        selectedOption: optKey,
        answer: `${optKey}. ${options[optKey]}`,
        explanation: `${res.explanation} (Cocok dengan opsi ${optKey})`,
      };
    } else if (Object.keys(options).length >= 2) {
      // Hasil yang tidak ada di antara pilihannya pasti bukan jawaban soal ini.
      return null;
    }
  } else {
    const guarded = enforceRequestedTargetUnit(res.answer, rawQuestion);
    if (guarded.adjusted && guarded.answer) {
      res = {
        ...res,
        answer: guarded.answer,
        explanation: guarded.reason ? `${res.explanation} (${guarded.reason})` : res.explanation,
      };
    }
  }

  return res;
}

export function isMathQuestion(question: string): boolean {
  if (!question || typeof question !== "string") return false;
  return solveDeterministicMath(question) !== null;
}

export function solveLocalMath(rawQuestion: string): MathResult | null {
  if (!rawQuestion || typeof rawQuestion !== "string") return null;

  // Deterministic math solver first (0ms guaranteed)
  return solveDeterministicMath(rawQuestion) ?? solveLocalMathFallback(rawQuestion);
}

// Reuse a deterministic miss when the request already ran the full math cascade.
export function solveLocalMathFallback(rawQuestion: string): MathResult | null {

  // Negation/membership MCQ on the RAW question, before option extraction:
  // the lettered-option parser mangles inline lists ("negara di Asia:
  // Thailand, ..." -> fake option "A: Thailand"). The solver's own
  // exactly-one-outlier gate is the confidence check.
  const negationResult = solveNegationMembership(rawQuestion);
  if (negationResult) return negationResult;

  // Fallback to local acronyms and general knowledge if called directly
  const { cleanQuestion, options } = extractMultipleChoice(rawQuestion);
  const targetQuestion = cleanQuestion || rawQuestion;

  let res: MathResult | null = null;
  res = solveNationalAndWorldAcronyms(targetQuestion);
  if (!res) res = solveEngineBoostKnowledge(targetQuestion);
  if (!res) res = solveLocalGeneralKnowledge(targetQuestion, options);
  if (!res && cleanQuestion && cleanQuestion !== rawQuestion) {
    res = solveLocalGeneralKnowledge(rawQuestion, options);
  }

  if (!res) return null;

  if (Object.keys(options).length > 0) {
    if (res.selectedOption && options[res.selectedOption]) {
      return res;
    }
    const cleanAnswer = res.answer.trim().toLowerCase().replace(/^[a-h]\.\s*/, "");
    let optionMatched = false;
    for (const [optKey, optVal] of Object.entries(options)) {
      const cleanOpt = optVal.trim().toLowerCase();
      if (cleanOpt === cleanAnswer) {
        res = {
          ...res,
          selectedOption: optKey,
          answer: `${optKey}. ${optVal}`,
          explanation: `${res.explanation} (Cocok dengan opsi ${optKey})`,
        };
        optionMatched = true;
        break;
      }
    }
    if (!optionMatched) {
      return null;
    }
  }

  return res;
}
