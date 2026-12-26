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

import { enforceRequestedTargetUnit } from "../src/utils/questionTargetGuard";
import {
  convertIndonesianWordNumbersInArithmetic,
  solveQuadraticQuery,
  solvePolygonAnglesAndDiagonals,
} from "../src/utils/mathSolver";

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

export function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y > 0n) {
    const temp = y;
    y = x % y;
    x = temp;
  }
  return x;
}

export function lcm(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  const absA = a < 0n ? -a : a;
  const absB = b < 0n ? -b : b;
  return (absA * absB) / gcd(absA, absB);
}

export function computeBigIntFactorial(n: bigint): bigint {
  if (n < 0n) throw new Error("Factorial not defined for negative numbers");
  if (n > 100n) throw new Error("Factorial input too large");
  if (n === 0n || n === 1n) return 1n;
  let res = 1n;
  for (let i = 2n; i <= n; i++) {
    res *= i;
  }
  return res;
}

export class Fraction {
  readonly num: bigint;
  readonly den: bigint;

  constructor(num: bigint | number, den: bigint | number = 1n) {
    let n = typeof num === "bigint" ? num : BigInt(Math.trunc(num));
    let d = typeof den === "bigint" ? den : BigInt(Math.trunc(den));
    if (d === 0n) throw new Error("Division by zero in fraction");
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = gcd(n < 0n ? -n : n, d);
    this.num = n / g;
    this.den = d / g;
  }

  static fromNumber(val: number): Fraction {
    if (Number.isInteger(val)) {
      return new Fraction(BigInt(val), 1n);
    }
    const str = val.toString();
    const parts = str.split(".");
    if (parts.length === 2) {
      const decimals = parts[1].length;
      const den = 10n ** BigInt(decimals);
      const isNeg = parts[0].startsWith("-");
      const absInt = isNeg ? parts[0].slice(1) : parts[0];
      const absNum = BigInt(absInt) * den + BigInt(parts[1]);
      const num = isNeg ? -absNum : absNum;
      return new Fraction(num, den);
    }
    return new Fraction(BigInt(Math.round(val)), 1n);
  }

  add(other: Fraction): Fraction {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  sub(other: Fraction): Fraction {
    return new Fraction(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  mul(other: Fraction): Fraction {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  div(other: Fraction): Fraction {
    if (other.num === 0n) throw new Error("Division by zero");
    return new Fraction(this.num * other.den, this.den * other.num);
  }

  pow(exponent: number): Fraction {
    if (!Number.isInteger(exponent)) throw new Error("Fractional exponents not supported in exact fraction mode");
    if (Math.abs(exponent) > 30) throw new Error("Exponent too large");
    if (exponent === 0) return new Fraction(1n, 1n);
    if (exponent > 0) {
      const p = BigInt(exponent);
      return new Fraction(this.num ** p, this.den ** p);
    } else {
      const p = BigInt(-exponent);
      return new Fraction(this.den ** p, this.num ** p);
    }
  }

  factorial(): Fraction {
    if (this.den !== 1n) throw new Error("Factorial only supported on non-negative integers");
    return new Fraction(computeBigIntFactorial(this.num), 1n);
  }

  negate(): Fraction {
    return new Fraction(-this.num, this.den);
  }

  toString(): string {
    if (this.den === 1n) {
      return this.num.toString();
    }
    return `${this.num}/${this.den}`;
  }

  toNumber(): number {
    return Number(this.num) / Number(this.den);
  }
}

// ============================================================================
// 1. INDONESIAN NUMBER & MULTIPLE CHOICE NORMALIZATION
// ============================================================================

export interface MultipleChoiceParsed {
  cleanQuestion: string;
  options: Record<string, string>; // e.g. { A: "50", B: "75", C: "100", D: "125" }
}

/**
 * Separates multiple choice options (A. B. C. D.) from question text
 */
export function extractMultipleChoice(text: string): MultipleChoiceParsed {
  if (!text) return { cleanQuestion: "", options: {} };
  const options: Record<string, string> = {};

  // Normalize text to separate inline options without whitespace (e.g. "?A.", "AfrikaB.", "Hiu PausC.")
  const normalizedText = text.replace(/([^\s\n])([A-Ea-e][\.\:\)])/g, "$1 $2");

  // Matches options like A. 100 or A) 100 or (A) 100 or [A] 100
  const optionRegex = /(?:^|[\s\n;,])(?:(?:\(?([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])[\.\:]))\s*([^A-Ea-e\n\(\[\.,:][^\n]*?)(?=(?:[\s\n;,](?:\(?[A-Ea-e]\)|\[[A-Ea-e]\]|[A-Ea-e][\.\:]))|$)/g;

  let match: RegExpExecArray | null;
  let firstOptionIndex = -1;

  while ((match = optionRegex.exec(normalizedText)) !== null) {
    const key = (match[1] || match[2] || match[3]).toUpperCase();
    const val = match[4].trim();
    if (key && val) {
      options[key] = val;
      if (firstOptionIndex === -1 || match.index < firstOptionIndex) {
        firstOptionIndex = match.index;
      }
    }
  }

  let cleanQuestion = text;
  if (Object.keys(options).length >= 2) {
    if (firstOptionIndex > 0) {
      cleanQuestion = normalizedText.slice(0, firstOptionIndex).trim();
    } else {
      // Fallback find first key pattern in raw text
      const firstKeyMatch = text.match(/(?:^|[\s\n;,?]|\b)(?:\(?([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])[\.\:])/);
      if (firstKeyMatch && firstKeyMatch.index !== undefined && firstKeyMatch.index > 0) {
        cleanQuestion = text.slice(0, firstKeyMatch.index).trim();
      }
    }
  }

  return { cleanQuestion, options };
}

/**
 * Normalizes Indonesian number formatting:
 * - Removes Rp currency and dot thousands separator: Rp 50.000 -> 50000
 * - Converts Indonesian decimal comma to dot: 2,5 -> 2.5 (only if no space after comma)
 */
export function normalizeIndonesianNumbers(text: string): string {
  if (!text) return "";
  let s = text;

  // 1. Currency with thousands: "Rp 50.000", "Rp. 50.000"
  s = s.replace(/rp\.?\s*(\d{1,3}(?:\.\d{3})+)/gi, (_, num) => {
    return num.replace(/\./g, "");
  });

  // 2. Standalone thousands separator: e.g. 50.000 or 1.000.000
  s = s.replace(/\b(\d{1,3})\.(\d{3})(?:\.(\d{3}))*\b/g, (match) => {
    return match.replace(/\./g, "");
  });

  // 3. Indonesian decimal comma: digits immediately followed by comma and digits (no space)
  // e.g. 2,5 -> 2.5, 12,75 -> 12.75 (does not affect "2, 4, 6" because of the space)
  s = s.replace(/(\d+),(\d+)/g, "$1.$2");

  return s;
}

export function replaceLatexFractions(text: string): string {
  if (!text) return "";
  let result = "";
  let i = 0;

  while (i < text.length) {
    if (text.startsWith("\\frac", i)) {
      let cursor = i + 5;
      while (cursor < text.length && /\s/.test(text[cursor])) cursor++;

      if (cursor < text.length && text[cursor] === "{") {
        const numStart = cursor + 1;
        const numEnd = findMatchingBrace(text, cursor);
        if (numEnd !== -1) {
          cursor = numEnd + 1;
          while (cursor < text.length && /\s/.test(text[cursor])) cursor++;
          if (cursor < text.length && text[cursor] === "{") {
            const denStart = cursor + 1;
            const denEnd = findMatchingBrace(text, cursor);
            if (denEnd !== -1) {
              const rawNum = text.substring(numStart, numEnd);
              const rawDen = text.substring(denStart, denEnd);
              const parsedNum = replaceLatexFractions(rawNum);
              const parsedDen = replaceLatexFractions(rawDen);
              result += `((${parsedNum}) / (${parsedDen}))`;
              i = denEnd + 1;
              continue;
            }
          }
        }
      } else if (cursor < text.length && /\d/.test(text[cursor])) {
        const num = text[cursor];
        cursor++;
        while (cursor < text.length && /\s/.test(text[cursor])) cursor++;
        if (cursor < text.length && (/\d/.test(text[cursor]) || text[cursor] === "{")) {
          if (text[cursor] === "{") {
            const denEnd = findMatchingBrace(text, cursor);
            if (denEnd !== -1) {
              const rawDen = text.substring(cursor + 1, denEnd);
              result += `((${num}) / (${replaceLatexFractions(rawDen)}))`;
              i = denEnd + 1;
              continue;
            }
          } else {
            const den = text[cursor];
            result += `((${num}) / (${den}))`;
            i = cursor + 1;
            continue;
          }
        }
      }
    }
    result += text[i];
    i++;
  }
  return result;
}

function findMatchingBrace(str: string, openPos: number): number {
  let depth = 1;
  for (let i = openPos + 1; i < str.length; i++) {
    if (str[i] === "{") depth++;
    else if (str[i] === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

export function normalizeLatexAndSymbols(text: string): string {
  if (!text) return "";
  let s = text.trim();

  s = normalizeIndonesianNumbers(s);
  s = s.replace(/```(?:math|latex)?\s*([\s\S]*?)```/gi, "$1");
  s = s.replace(/`([^`]+)`/g, "$1");
  s = replaceLatexFractions(s);
  s = convertIndonesianWordNumbersInArithmetic(s);

  s = s.replace(/\\sqrt\[3\]\{([^}]+)\}/g, "cbrt($1)");
  s = s.replace(/\\sqrt\{([^}]+)\}/g, "sqrt($1)");
  s = s.replace(/∛\s*\(?(\d+(?:\.\d+)?)\)?/g, "cbrt($1)");
  s = s.replace(/√\s*\(?(\d+(?:\.\d+)?)\)?/g, "sqrt($1)");

  s = s.replace(/\\times\b/g, "*");
  s = s.replace(/\\cdot\b/g, "*");
  s = s.replace(/\\div\b/g, "/");
  s = s.replace(/\\minus\b/g, "-");
  s = s.replace(/\\left\s*([([{\\])/g, "$1");
  s = s.replace(/\\right\s*([)\]}\\])/g, "$1");
  s = s.replace(/\\left/g, "");
  s = s.replace(/\\right/g, "");

  s = s.replace(/×/g, "*");
  s = s.replace(/÷/g, "/");
  s = s.replace(/[−–—]/g, "-");
  s = s.replace(/(\d|\))\s*:\s*(\d|\()/g, "$1 / $2");

  // Unicode superscripts: ⁰¹²³⁴⁵⁶⁷⁸⁹
  const supMap: Record<string, string> = {
    "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
    "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
  };
  s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m) => "^" + m.split("").map((c) => supMap[c] || c).join(""));

  // Convert multiplication 'x'/'X' to '*' using lookahead so chained multiplications
  // (e.g. "250 x 9 - 228 + 4", "2 x 3 x 4", "-1x8!") work without touching algebra like "2x - 5" or "2x-5"
  s = s.replace(/(\d|\))\s*[xX]\s*(?=\d|\()/g, "$1 * ");
  s = s.replace(/(\d|\))\s+[xX]\s+(?=-\d)/g, "$1 * ");
  s = s.replace(/\*\*/g, "^");
  s = s.replace(/\b(?:persen|percent)\b/gi, "%");

  s = s.replace(/(\d+(?:\.\d+)?)\s*%\s*(?:dari|of)\s*(\d+(?:\.\d+)?)/gi, "(($1 / 100) * $2)");
  s = s.replace(/(\d+(?:\.\d+)?)\s*%\s*\*\s*(\d+(?:\.\d+)?)/g, "(($1 / 100) * $2)");

  s = s
    .replace(/\b(?:hasil\s+)?perkalian\s+(\d+(?:\.\d+)?)\s+(?:dan|dengan)\s+(\d+(?:\.\d+)?)\b/gi, "$1 * $2")
    .replace(/\b(?:hasil\s+)?penjumlahan\s+(\d+(?:\.\d+)?)\s+(?:dan|dengan)\s+(\d+(?:\.\d+)?)\b/gi, "$1 + $2")
    .replace(/\b(?:hasil\s+)?pengurangan\s+(\d+(?:\.\d+)?)\s+(?:dan|dengan|oleh)\s+(\d+(?:\.\d+)?)\b/gi, "$1 - $2")
    .replace(/\b(?:hasil\s+)?pembagian\s+(\d+(?:\.\d+)?)\s+(?:dan|dengan|oleh)\s+(\d+(?:\.\d+)?)\b/gi, "$1 / $2")
    .replace(/\b(?:hasil\s+)?selisih\s+(?:antara\s+)?(\d+(?:\.\d+)?)\s+dan\s+(\d+(?:\.\d+)?)\b/gi, "$1 - $2")
    .replace(/\s+dikali\s+/gi, " * ")
    .replace(/\s+kali\s+/gi, " * ")
    .replace(/\s+dibagi\s+/gi, " / ")
    .replace(/\s+bagi\s+/gi, " / ")
    .replace(/\s+ditambah\s+/gi, " + ")
    .replace(/\s+tambah\s+/gi, " + ")
    .replace(/\s+plus\s+/gi, " + ")
    .replace(/\s+dikurangi\s+/gi, " - ")
    .replace(/\s+kurang(?!\s+(?:dari|lebih)\b)\s+/gi, " - ")
    .replace(/\s+minus\s+/gi, " - ");
  // Roots BEFORE 'pangkat' -> '^' so "akar pangkat 3 dari 27" is not mangled
  // (parity with src/utils/mathSolver.ts). Only when a number follows.
  s = s.replace(/\bakar\s+pangkat\s+(?:3|tiga)\s+(?:dari\s+)?(?:\(\s*(\d+(?:\.\d+)?)\s*\)|(\d+(?:\.\d+)?))/gi, (_, p1, p2) => `cbrt(${p1 || p2})`);
  s = s.replace(/\bakar\s+kubik\s+(?:dari\s+)?(?:\(\s*(\d+(?:\.\d+)?)\s*\)|(\d+(?:\.\d+)?))/gi, (_, p1, p2) => `cbrt(${p1 || p2})`);
  s = s.replace(/\bakar\s+(?!pangkat\s+(?:[4-9]|\d{2,}|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\b)(?:pangkat\s+(?:2|dua)\s+|kuadrat\s+)?(?:dari\s+)?(?:\(\s*(\d+(?:\.\d+)?)\s*\)|(\d+(?:\.\d+)?))/gi, (_, p1, p2) => `sqrt(${p1 || p2})`);
  s = s.replace(/\s+pangkat\s+/gi, " ^ ");

  s = s.replace(/(\d+)\s*!\s*\(\s*\1\s+faktorial\s*\)/gi, "$1!");
  s = s.replace(/\b(\d+)\s+faktorial\b/gi, "$1!");
  s = s.replace(/\bfaktorial\s+(?:dari\s+)?(\d+)\b/gi, "$1!");
  s = s.replace(/\\binom\s*\{\s*(\d+)\s*\}\s*\{\s*(\d+)\s*\}/g, "comb($1, $2)");
  s = s.replace(/\^(\d+(?:\.\d+)?)\s*\\?log\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/gi, "logbase($1, $2)");
  s = s.replace(/\\?log_\{?(\d+(?:\.\d+)?)\}?\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/gi, "logbase($1, $2)");
  s = s.replace(/\blog(\d+(?:\.\d+)?)\s*\(\s*(\d+(?:\.\d+)?)\s*\)/gi, "logbase($1, $2)");
  s = s.replace(/\b(?:logaritma|log)\s+(?:dengan\s+)?basis\s+(\d+(?:\.\d+)?)\s+(?:dari\s+)?(\d+(?:\.\d+)?)/gi, "logbase($1, $2)");
  s = s.replace(/\blog\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/gi, "logten($1)");
  s = s.replace(/\bln\s*\(\s*1\s*\)/gi, "0");
  s = s.replace(/\bakar\s+pangkat\s+(\d+)\s+(?:dari\s+)?(\d+(?:\.\d+)?)/gi, "nroot($1, $2)");
  s = s.replace(/\\sqrt\[(\d+)\]\{([^}]+)\}/g, "nroot($1, $2)");
  s = s.replace(/\bC\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, "comb($1, $2)");
  s = s.replace(/\bP\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, "perm($1, $2)");
  s = s.replace(/(\d+)\s*[pP]\s*(\d+)/g, "perm($1, $2)");
  s = s.replace(/(\d+)\s*[cC]\s*(\d+)/g, "comb($1, $2)");
  if (!/\b(?:berurutan|urut(?:an)?|ketua|wakil|sekretaris|bendahara|juara|peringkat|posisi|jabatan|susunan|berbeda)\b/i.test(s)) {
    s = s.replace(
      /(?:ada\s+)?(?:berapa(?:kah)?\s+)?(?:banyak(?:nya)?\s+cara\s+)?(?:untuk\s+)?memilih\s+(\d+)\s+(?:[a-z]+\s+){0,2}?dari\s+(\d+)(?:\s+[a-z]+)*(?:\s+(?:adalah|itu|berapa|\?))*/gi,
      "comb($2, $1)"
    );
  }

  // Normalize LaTeX trig commands and degree markers before compound trig wrapping
  s = s.replace(/\\(sin|cos|tan|csc|sec|cot)\b/gi, "$1");
  s = s.replace(/\^\s*\{\s*\\?(?:circ|degree)\s*\}|\^\s*\\(?:circ|degree)\b|\\(?:circ|degree)\b/gi, "°");
  s = s.replace(/(\d|\))\s*(?=(?:sin|cos|tan|sqrt|cbrt|abs|logbase|logten|nroot)\b)/gi, "$1 * ");

  // Wrap trig function calls in expressions (e.g. "sin 30° + cos 60°" -> "sin(30) + cos(60)")
  // ONLY when compound arithmetic operators are present AND all trig angles yield exact rationals
  if (/[+\-*/^]/.test(s) && /\b(?:sin|cos|tan)\b/i.test(s)) {
    const exactRatAngles: Record<string, Set<number>> = {
      sin: new Set([0, 30, 90, 150, 180, 210, 270, 330, 360]),
      cos: new Set([0, 60, 90, 120, 180, 240, 270, 300, 360]),
      tan: new Set([0, 45, 135, 180, 225, 315, 360]),
    };
    const trigCalls = Array.from(s.matchAll(/\b(sin|cos|tan)\s*\(?\s*(-?\d+)\s*(?:°|derajat|deg)?\s*\)?/gi));
    const allExactRational =
      trigCalls.length > 0 &&
      trigCalls.every((m) => {
        const fn = m[1].toLowerCase();
        const deg = ((parseInt(m[2], 10) % 360) + 360) % 360;
        return exactRatAngles[fn]?.has(deg);
      });
    if (allExactRational) {
      s = s.replace(/\b(sin|cos|tan)\s*\(?\s*(-?\d+)\s*(?:°|derajat|deg)?\s*\)?/gi, (_, fn, deg) => `${fn.toLowerCase()}(${deg})`);
    }
  }

  return s;
}

function cleanExpressionEnds(expr: string): string {
  let s = expr.trim();
  s = s.replace(/\s*=\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilainya|\?+|\.{2,}|_+)?\s*\?*\s*$/i, "");
  s = s.replace(/\s*=\s*$/i, "");
  s = s.replace(/\s*\?+\s*$/i, "");
  s = s.replace(/^[:;,.\s]+/, "");
  s = s.replace(/[:;,.\s]+$/, "");

  let openCount = (s.match(/\(/g) || []).length;
  let closeCount = (s.match(/\)/g) || []).length;
  while (openCount > closeCount && s.startsWith("(")) {
    s = s.slice(1).trim();
    openCount--;
  }
  while (closeCount > openCount && s.endsWith(")")) {
    s = s.slice(0, -1).trim();
    closeCount--;
  }

  return s;
}

function isValidArithmeticString(expr: string): boolean {
  if (!expr || expr.length === 0) return false;
  if (!/^[\d\s\+\-\*\/\^\!\%\(\)\,\.a-zA-Z]+$/.test(expr)) return false;
  if (!/[\+\-\*\/\^\!\%]|sqrt|cbrt|abs|sin|cos|tan|perm|comb|logbase|logten|nroot/.test(expr)) return false;
  if (!/\d/.test(expr)) return false;
  return true;
}

export function extractMathExpression(raw: string): string | null {
  if (!raw || typeof raw !== "string") return null;

  // Target guard: geometry/option-list questions must be answered by their
  // target solvers, never by evaluating a fraction lifted from the question
  // text ("π=22/7" -> "22/7", "bukan kelipatan 3: 12, ..." -> "3/12").
  if (/\b(?:keliling|luas|volume|lingkaran|segitiga|persegi|balok|kubus|tabung|kerucut|manakah|kelipatan|bilangan\s+prima|genap|ganjil)\b/i.test(raw)
      && !/^\s*[\d\s\+\-\*\/×÷\(\)\.\,=\?]+$/.test(raw)) {
    return null;
  }
  // Chemistry concentration/pH/pOH questions must NEVER lift raw powers like
  // "10^-4" and return "1/10000" instead of the target pH/pOH value.
  if (/\b(?:pH|pOH)\b/i.test(raw) || /\bkonsentrasi\s+ion\b/i.test(raw) || /\[\s*(?:H\+|OH[-–−])\s*\]/i.test(raw)) {
    return null;
  }

  // Pre-convert multiplication 'x'/'X' and strip trailing empty "=" / "= ?" / "= berapa?"
  // so pure arithmetic like "250 x 9 - 228 + 4 =" is never mistaken for an algebraic equation
  const algebraicProbe = raw
    .replace(/(\d|\))\s*[xX]\s*(?=\d|\()/g, "$1 * ")
    .replace(/(\d|\))\s+[xX]\s+(?=-\d)/g, "$1 * ")
    .replace(/\s*=\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilainya|\?+|\.{2,}|_+)?\s*\?*\s*$/i, "");

  // Delegate only if an actual equality (LHS = RHS) involves a single-letter algebraic variable
  if (algebraicProbe.includes("=")) {
    const hasAlgebraicVar = /(?:^|[^a-zA-Z])(?:\d+\s*)?[a-zA-Z](?=[^a-zA-Z]|$)/.test(algebraicProbe);
    if (hasAlgebraicVar) {
      return null;
    }
  }

  const latexBlockRegex = /\\(?:\(|\[)([\s\S]+?)\\(?:\)|\])|\$\$([\s\S]+?)\$\$|\$([^\$\n]+?)\$/g;
  let blockMatch: RegExpExecArray | null;

  while ((blockMatch = latexBlockRegex.exec(raw)) !== null) {
    const candidateInner = blockMatch[1] || blockMatch[2] || blockMatch[3];
    if (candidateInner) {
      let cleaned = normalizeLatexAndSymbols(candidateInner);
      cleaned = cleanExpressionEnds(cleaned);
      if (isValidArithmeticString(cleaned)) return cleaned;
    }
  }

  let normalized = raw
    .replace(/\\\(|\\\)|\\\[|\\\]/g, " ")
    .replace(/^(?:no\.?\s*)?\d{1,3}\s*[\.\)]\s+(?=[a-zA-Z√∛\\(])/i, "")
    .trim();
  normalized = normalizeLatexAndSymbols(normalized);

  let directCandidate = normalized
    .replace(/^(?:(?:dia|ia)\s+jawab|pertanyaan(?:nya)?|soal(?:nya)?|jawab(?:annya)?|tanya)\s*[:\-]?\s+/i, "")
    .replace(/\s*=\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilainya|\?+|\.{2,}|_+)?(?:\s+(?:ya|sih|dong|nih))?\s*\?*\s*$/i, "")
    .replace(/\s*=\s*$/i, "")
    .replace(/(?:\s+\.{2,}|\s*\?+)+\s*$/i, "")
    .replace(/\s+(?:itu\s+)?(?:adalah|yaitu|merupakan|sama\s+dengan|ada|menjadi|jadi)?\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilainya)(?:\s+(?:ya|sih|dong|nih))?\s*(?:\.{2,}|\?*)*$/i, "")
    .replace(/\s+(?:itu|adalah|yaitu|merupakan)(?:\s+\.{2,}|\s*\?*)*$/i, "")
    .replace(/^(?:jika\s+diketahui|diketahui)\s+/i, "")
    .replace(/^(?:berapakah|berapa)\s+hasil\s+(?:dari\s+)?(?:operasi\s+(?:hitung\s+|berikut\s*:)?)?\s*/i, "")
    .replace(/^(?:tentukan\s+)?(?:hasil|nilai)\s+(?:dari\s+)?(?:operasi\s+(?:hitung\s+|berikut\s*:)?)?\s*/i, "")
    .replace(/^(?:penjumlahan|pengurangan|perkalian|pembagian)\s+(?:dari\s+)?/i, "")
    .replace(/^(?:tolong\s+)?(?:hitung(?:lah|kan)?|coba\s+hitung)\s+/i, "")
    .replace(/^(?:berapa(?:kah)?(?:\s+hasil(?:nya)?)?(?:\s+dari)?)\s+/i, "")
    .replace(/^(?:hasil(?:nya)?(?:\s+dari)?)\s+/i, "")
    .replace(/^(?:nilai(?:\s+dari)?)\s+/i, "");

  directCandidate = cleanExpressionEnds(directCandidate);
  if (isValidArithmeticString(directCandidate)) {
    try {
      if (evaluateArithmeticToFraction(directCandidate) !== null) {
        return directCandidate;
      }
    } catch {
      // Fall through to balanced/sub-expression/standalone extractors
    }
  }

  const isYearRangeArtifact = (cand: string): boolean => {
    const stripped = cand.replace(/^\(|\)$/g, "").trim();
    if (!/^(?:1\d{3}|20\d{2})\s*-\s*(?:1\d{3}|20\d{2})$/.test(stripped)) return false;
    if (/\b(?:hitung|hasil|selisih|kurang|dikurangi|berapa\s+lama|berapa\s+tahun)\b/i.test(raw) || /=/.test(raw)) {
      return false;
    }
    return !/\s-\s/.test(stripped) || /\b(?:tahun|periode|masa|era|perang|siapa(?:kah)?|di\s+mana|kapan|apa\s+nama|pahlawan|tokoh|raja|sultan|presiden)\b/i.test(raw);
  };

  // Balanced-parenthesis arithmetic extractor (handles nested expressions like "((25 / 100) * 800)" inside sentences)
  let bestBalanced: string | null = null;
  for (let i = 0; i < normalized.length; i++) {
    if (normalized[i] === "(") {
      let depth = 0;
      for (let j = i; j < normalized.length; j++) {
        if (normalized[j] === "(") depth++;
        else if (normalized[j] === ")") {
          depth--;
          if (depth === 0) {
            const slice = cleanExpressionEnds(normalized.slice(i, j + 1));
            if (isValidArithmeticString(slice) && !isYearRangeArtifact(slice) && (!bestBalanced || slice.length > bestBalanced.length)) {
              try {
                if (evaluateArithmeticToFraction(slice) !== null) {
                  bestBalanced = slice;
                }
              } catch {
                // Ignore non-evaluable prose parentheticals
              }
            }
            break;
          }
        }
      }
    }
  }
  if (bestBalanced) return bestBalanced;

  const atom = "(?:\\(*\\s*(?:[a-zA-Z]+\\s*\\([^()]+\\)|-?\\d+(?:\\.\\d+)?!?)\\s*\\)*)";
  const subExprRegex = new RegExp(`(?:${atom}(?:\\s*[+\\-*/^]\\s*${atom})+|[a-zA-Z]+\\s*\\([^()]+\\))`, "g");
  let match: RegExpExecArray | null;
  let bestCandidate: string | null = null;

  while ((match = subExprRegex.exec(normalized)) !== null) {
    const candidate = cleanExpressionEnds(match[0]);
    if (isValidArithmeticString(candidate) && !isYearRangeArtifact(candidate)) {
      if (!bestCandidate || candidate.length > bestCandidate.length) {
        bestCandidate = candidate;
      }
    }
  }

  const standaloneFact = normalized.match(/(-?\d+)\s*!/);
  if (standaloneFact && (!bestCandidate || bestCandidate.length < standaloneFact[0].length)) {
    return standaloneFact[0];
  }

  return bestCandidate;
}

// ============================================================================
// 2. RECURSIVE-DESCENT EVALUATOR (No eval)
// ============================================================================
function evaluateArithmeticToFraction(expr: string): Fraction | null {
  const tokens = expr.match(/\d+(?:\.\d+)?|[a-zA-Z]+|[+\-*/^()!%,]/g);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;

  function parsePrimary(): Fraction {
    if (pos >= tokens!.length) throw new Error("Unexpected end of expression");
    let token = tokens![pos++];

    if (token === "(") {
      let val = parseAddSub();
      if (pos >= tokens!.length || tokens![pos++] !== ")") throw new Error("Mismatched parenthesis");
      while (pos < tokens!.length && tokens![pos] === "!") {
        pos++;
        val = val.factorial();
      }
      return val;
    }

    if (token === "-") return parsePrimary().negate();
    if (token === "+") return parsePrimary();

    const lowerToken = token.toLowerCase();
    if (lowerToken === "sqrt" || lowerToken === "cbrt" || lowerToken === "abs" || lowerToken === "sin" || lowerToken === "cos" || lowerToken === "tan" || lowerToken === "perm" || lowerToken === "comb" || lowerToken === "logbase" || lowerToken === "logten" || lowerToken === "nroot") {
      if (pos < tokens!.length && tokens![pos] === "(") {
        pos++;
        let arg1 = parseAddSub();
        let arg2: Fraction | null = null;
        if (pos < tokens!.length && tokens![pos] === ",") {
          pos++;
          arg2 = parseAddSub();
        }
        if (pos >= tokens!.length || tokens![pos++] !== ")") throw new Error("Mismatched parenthesis in function");

        let val: Fraction;
        if (lowerToken === "sqrt") {
          const num = arg1.toNumber();
          if (num < 0) throw new Error("Square root of negative number");
          val = Fraction.fromNumber(Math.sqrt(num));
        } else if (lowerToken === "cbrt") {
          val = Fraction.fromNumber(Math.cbrt(arg1.toNumber()));
        } else if (lowerToken === "nroot") {
          if (!arg2) throw new Error("nroot requires two arguments");
          const deg = arg1.toNumber();
          const rad = arg2.toNumber();
          if (deg <= 0 || (rad < 0 && deg % 2 === 0)) throw new Error("Invalid nroot arguments");
          const rootVal = Math.pow(Math.abs(rad), 1 / deg) * (rad < 0 ? -1 : 1);
          const rounded = Math.round(rootVal);
          val = Math.abs(rootVal - rounded) < 1e-9 ? new Fraction(BigInt(rounded), 1n) : Fraction.fromNumber(Math.round(rootVal * 1e6) / 1e6);
        } else if (lowerToken === "logbase" || lowerToken === "logten") {
          const base = lowerToken === "logten" ? 10 : arg1.toNumber();
          const targetNum = lowerToken === "logten" ? arg1.toNumber() : (arg2 ? arg2.toNumber() : NaN);
          if (!(base > 0 && base !== 1 && targetNum > 0)) throw new Error("Invalid logarithm arguments");
          const rawLog = Math.log(targetNum) / Math.log(base);
          let exactFrac: Fraction | null = null;
          for (let q = 1; q <= 6; q++) {
            const pFloat = rawLog * q;
            const pInt = Math.round(pFloat);
            if (Math.abs(pFloat - pInt) < 1e-9) {
              exactFrac = new Fraction(BigInt(pInt), BigInt(q));
              break;
            }
          }
          val = exactFrac ?? Fraction.fromNumber(Math.round(rawLog * 1e6) / 1e6);
        } else if (lowerToken === "abs") {
          val = arg1.num < 0n ? arg1.negate() : arg1;
        } else if (lowerToken === "sin") {
          const rawDeg = arg1.toNumber();
          if (Math.abs(rawDeg - Math.round(rawDeg)) > 1e-9) throw new Error("Non-integer trig angle");
          const deg = ((Math.round(rawDeg) % 360) + 360) % 360;
          if (deg === 30 || deg === 150) val = new Fraction(1n, 2n);
          else if (deg === 210 || deg === 330) val = new Fraction(-1n, 2n);
          else if (deg === 90) val = new Fraction(1n, 1n);
          else if (deg === 0 || deg === 180) val = new Fraction(0n, 1n);
          else if (deg === 270) val = new Fraction(-1n, 1n);
          else throw new Error("Irrational sin angle");
        } else if (lowerToken === "cos") {
          const rawDeg = arg1.toNumber();
          if (Math.abs(rawDeg - Math.round(rawDeg)) > 1e-9) throw new Error("Non-integer trig angle");
          const deg = ((Math.round(rawDeg) % 360) + 360) % 360;
          if (deg === 60 || deg === 300) val = new Fraction(1n, 2n);
          else if (deg === 120 || deg === 240) val = new Fraction(-1n, 2n);
          else if (deg === 0) val = new Fraction(1n, 1n);
          else if (deg === 90 || deg === 270) val = new Fraction(0n, 1n);
          else if (deg === 180) val = new Fraction(-1n, 1n);
          else throw new Error("Irrational cos angle");
        } else if (lowerToken === "tan") {
          const rawDeg = arg1.toNumber();
          if (Math.abs(rawDeg - Math.round(rawDeg)) > 1e-9) throw new Error("Non-integer trig angle");
          const deg = ((Math.round(rawDeg) % 360) + 360) % 360;
          if (deg === 45 || deg === 225) val = new Fraction(1n, 1n);
          else if (deg === 135 || deg === 315) val = new Fraction(-1n, 1n);
          else if (deg === 0 || deg === 180) val = new Fraction(0n, 1n);
          else throw new Error("Undefined or irrational tan angle");
        } else if (lowerToken === "perm") {
          if (!arg2) throw new Error("perm requires two arguments");
          const n = arg1.num;
          const r = arg2.num;
          if (n < r || n < 0n || r < 0n) throw new Error("Invalid permutation arguments");
          let p = 1n;
          for (let i = 0n; i < r; i++) p *= (n - i);
          val = new Fraction(p, 1n);
        } else if (lowerToken === "comb") {
          if (!arg2) throw new Error("comb requires two arguments");
          const n = arg1.num;
          const r = arg2.num;
          if (n < r || n < 0n || r < 0n) throw new Error("Invalid combination arguments");
          let p = 1n;
          for (let i = 0n; i < r; i++) p *= (n - i);
          const rFact = computeBigIntFactorial(r);
          val = new Fraction(p / rFact, 1n);
        } else {
          throw new Error("Unknown function " + lowerToken);
        }

        while (pos < tokens!.length && tokens![pos] === "!") {
          pos++;
          val = val.factorial();
        }
        return val;
      }
    }

    if (lowerToken === "pi") return Fraction.fromNumber(Math.PI);
    if (lowerToken === "e") return Fraction.fromNumber(Math.E);

    const num = parseFloat(token);
    if (isNaN(num)) throw new Error("Invalid number: " + token);
    let val = Fraction.fromNumber(num);

    while (pos < tokens!.length && tokens![pos] === "!") {
      pos++;
      val = val.factorial();
    }

    return val;
  }

  function parsePower(): Fraction {
    let left = parsePrimary();
    if (pos < tokens!.length && tokens![pos] === "^") {
      pos++;
      const right = parsePower();
      if (right.den !== 1n) throw new Error("Non-integer power");
      const expNum = Number(right.num);
      return left.pow(expNum);
    }
    return left;
  }

  function parseMulDiv(): Fraction {
    let left = parsePower();
    while (pos < tokens!.length) {
      const op = tokens![pos];
      if (op === "*" || op === "/" || op === "%") {
        pos++;
        const right = parsePower();
        if (op === "*") left = left.mul(right);
        else if (op === "/") left = left.div(right);
        else {
          if (left.den === 1n && right.den === 1n) {
            left = new Fraction(left.num % right.num, 1n);
          } else {
            left = Fraction.fromNumber(left.toNumber() % right.toNumber());
          }
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parseAddSub(): Fraction {
    let left = parseMulDiv();
    while (pos < tokens!.length) {
      const op = tokens![pos];
      if (op === "+" || op === "-") {
        pos++;
        const right = parseMulDiv();
        if (op === "+") left = left.add(right);
        else left = left.sub(right);
      } else {
        break;
      }
    }
    return left;
  }

  const res = parseAddSub();
  if (pos !== tokens.length) return null;
  return res;
}

// ============================================================================
// 3. SEQUENCES & SERIES SOLVER (Barisan & Deret Aritmatika, Geometri, Pola)
// ============================================================================
function solveSequencesAndSeries(text: string): MathResult | null {
  const clean = text.trim();

  // Suku ke-n barisan aritmatika / geometri
  const sukuKeMatch = clean.match(/(?:suku\s+ke-(\d+)|u_?(\d+))\s+(?:dari\s+)?(?:barisan|deret)?\s*[:\s]?\s*([-\d\s,\.]+)/i);
  if (sukuKeMatch) {
    const n = parseInt(sukuKeMatch[1] || sukuKeMatch[2], 10);
    const nums = sukuKeMatch[3]
      .replace(/\.{2,}/g, " ")
      .trim()
      .split(/[\s,]+/)
      .filter((t) => t.length > 0)
      .map(Number)
      .filter((v) => !isNaN(v));

    if (nums.length >= 2 && n > 0) {
      const a = nums[0];
      const diff = nums[1] - nums[0];
      // Check if arithmetic
      let isArith = true;
      for (let i = 1; i < nums.length; i++) {
        if (Math.abs(nums[i] - nums[i - 1] - diff) > 1e-9) {
          isArith = false;
          break;
        }
      }

      if (isArith) {
        const un = a + (n - 1) * diff;
        return {
          answer: un.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Barisan aritmatika a = ${a}, b = ${diff}. Suku ke-${n} (Un) = a + (n-1)b = ${a} + ${n - 1} * ${diff} = ${un}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }

      // Check if geometric
      if (nums[0] !== 0 && nums.slice(0, -1).every((v) => v !== 0)) {
        const r = nums[1] / nums[0];
        let isGeo = true;
        for (let i = 1; i < nums.length; i++) {
          if (nums[i - 1] === 0 || Math.abs(nums[i] / nums[i - 1] - r) > 1e-9) {
            isGeo = false;
            break;
          }
        }
        if (isGeo && n <= 30) {
          const un = a * Math.pow(r, n - 1);
          return {
            answer: un.toString(),
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Barisan geometri a = ${a}, r = ${r}. Suku ke-${n} (Un) = a * r^(n-1) = ${a} * ${r}^${n - 1} = ${un}`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
    }
  }

  // Jumlah n suku pertama (Sn)
  const sumNMatch = clean.match(/jumlah\s+(\d+)\s+suku\s+pertama.*(?:barisan|deret)\s*[:\s]?\s*([-\d\s,\.]+)/i);
  if (sumNMatch) {
    const n = parseInt(sumNMatch[1], 10);
    const nums = sumNMatch[2]
      .replace(/\.{2,}/g, " ")
      .trim()
      .split(/[\s,]+/)
      .filter((t) => t.length > 0)
      .map(Number)
      .filter((v) => !isNaN(v));

    if (nums.length >= 2 && n > 0) {
      const a = nums[0];
      const diff = nums[1] - nums[0];
      let isArith = true;
      for (let i = 1; i < nums.length; i++) {
        if (nums[i] - nums[i - 1] !== diff) {
          isArith = false;
          break;
        }
      }
      if (isArith) {
        const sn = (n / 2) * (2 * a + (n - 1) * diff);
        return {
          answer: sn.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Deret aritmatika a = ${a}, b = ${diff}. Sn = n/2 * (2a + (n-1)b) = ${sn}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // Angka berikutnya dalam pola bilangan: "angka berikutnya dari 1, 4, 9, 16, ..."
  const nextNumberMatch = clean.match(/(?:angka|bilangan|suku)\s+berikutnya\s+(?:dari\s+)?(?:barisan|pola)?\s*[:\s]?\s*([-\d\s,\.]+)/i);
  if (nextNumberMatch) {
    const nums = nextNumberMatch[1]
      .replace(/\.+/g, " ")
      .trim()
      .split(/[\s,]+/)
      .filter((t) => t.length > 0)
      .map(Number)
      .filter((v) => !isNaN(v));

    if (nums.length >= 3) {
      // 1. Check arithmetic
      const diff1 = nums[1] - nums[0];
      let isArith = true;
      for (let i = 1; i < nums.length; i++) {
        if (nums[i] - nums[i - 1] !== diff1) {
          isArith = false;
          break;
        }
      }
      if (isArith) {
        const next = nums[nums.length - 1] + diff1;
        return {
          answer: next.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Pola bertambah ${diff1}. Angka berikutnya adalah ${next}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }

      // 2. Check 2nd level differences (e.g. 1, 4, 9, 16 -> diffs 3, 5, 7)
      const diffs: number[] = [];
      for (let i = 1; i < nums.length; i++) {
        diffs.push(nums[i] - nums[i - 1]);
      }
      const diff2 = diffs[1] - diffs[0];
      let isLevel2 = true;
      for (let i = 1; i < diffs.length; i++) {
        if (diffs[i] - diffs[i - 1] !== diff2) {
          isLevel2 = false;
          break;
        }
      }
      if (isLevel2) {
        const nextDiff = diffs[diffs.length - 1] + diff2;
        const next = nums[nums.length - 1] + nextDiff;
        return {
          answer: next.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Pola tingkat 2 dengan beda selisih ${diff2}. Angka berikutnya adalah ${next}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }

      // 3. Check Fibonacci: F[i] = F[i-1] + F[i-2]
      let isFibo = true;
      for (let i = 2; i < nums.length; i++) {
        if (nums[i] !== nums[i - 1] + nums[i - 2]) {
          isFibo = false;
          break;
        }
      }
      if (isFibo) {
        const next = nums[nums.length - 1] + nums[nums.length - 2];
        return {
          answer: next.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Pola Fibonacci. Angka berikutnya = ${nums[nums.length - 1]} + ${nums[nums.length - 2]} = ${next}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  return null;
}

// ============================================================================
// 3b. POLYNOMIAL DERIVATIVE EVALUATION (strict grammar, abstain otherwise)
// ============================================================================
function solvePolynomialDerivative(text: string): MathResult | null {
  const normalized = text
    .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m) => "^" + [...m].map((ch) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(ch)).join(""))
    .replace(/⁻/g, "-")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/[−–]/g, "-");
  const def = normalized.match(/\b([fghp])\s*\(\s*x\s*\)\s*=\s*([^;?]+)/i);
  if (!def) return null;
  const fnName = def[1].toLowerCase();
  let expr = def[2]
    .replace(/\s+(?:pada|dengan|untuk|jika|berapa(?:kah)?|tentukan|hitung(?:lah)?|nilai|maka)\b.*$/i, "")
    .replace(/[.,]\s*$/, "")
    .trim();
  // A trailing clause after a comma is not part of the polynomial.
  expr = expr.split(",")[0].trim();

  const prime = normalized.match(new RegExp(`\\b${fnName}\\s*['’]\\s*\\(\\s*(-?\\d+(?:\\.\\d+)?)\\s*\\)`, "i"));
  const atX = normalized.match(/\bturunan\b[^?]*?\bx\s*=\s*(-?\d+(?:\.\d+)?)/i)
    || normalized.match(/\bx\s*=\s*(-?\d+(?:\.\d+)?)[^?]*?\bturunan\b/i);
  if (!prime && !atX) return null;
  const x = parseFloat((prime ?? atX)![1]);
  if (!Number.isFinite(x)) return null;

  const compact = expr.replace(/\s+/g, "").replace(/\*\*/g, "^");
  if (!compact || /[^0-9.xX+\-*^]/.test(compact)) return null;
  const terms = compact.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join("") !== compact) return null;

  let derivative = 0;
  for (const term of terms) {
    const m = term.match(/^([+-]?(?:\d+(?:\.\d+)?)?)(?:\*?[xX](?:\^(\d+))?)?$/);
    if (!m || m[0] !== term) return null;
    const hasX = /[xX]/.test(term);
    if (!hasX && !/\d/.test(m[1])) return null;
    const coefficient = m[1] === "" || m[1] === "+" ? 1 : m[1] === "-" ? -1 : parseFloat(m[1]);
    const degree = hasX ? (m[2] ? parseInt(m[2], 10) : 1) : 0;
    if (!Number.isFinite(coefficient) || degree > 6) return null;
    if (degree > 0) derivative += coefficient * degree * Math.pow(x, degree - 1);
  }

  const rounded = Math.round(derivative * 1e10) / 1e10;
  const formatted = String(rounded).replace(".", ",");
  return {
    answer: formatted,
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `Turunan polinomial ${fnName}(x) = ${expr} dievaluasi pada x = ${String(x).replace(".", ",")} menghasilkan ${formatted}.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

// ============================================================================
// 4. FUNCTION EVALUATION & VARIABLE SUBSTITUTION (f(x) & Variable Assignment)
// ============================================================================
function solveFunctionAndSubstitution(text: string): MathResult | null {
  const clean = normalizeIndonesianNumbers(text).trim();

  // Composite/nested function calls: "f(x)=2x+3, berapa f(f(2))?" must be
  // evaluated to completion (f(2)=7, then f(7)=17), never stopped at the
  // innermost call. Supports f(g(2)), f(f(f(2))) etc. when every called
  // function is defined; otherwise abstains (null) so it escalates.
  const nestedCall = clean.match(/\b([fghP])\s*\(\s*[fghP]\s*\(/i);
  if (nestedCall) {
    const defs = new Map<string, string>();
    for (const m of clean.matchAll(/\b([fghP])\s*\(\s*[xX]\s*\)\s*=\s*([^,;?]+)/gi)) {
      const expr = m[2].trim().replace(/\s+(?:berapa|berapakah|tentukan|hitung|nilai|maka|jika).*$/i, "").trim();
      if (expr) defs.set(m[1].toLowerCase(), expr);
    }
    // Target = the outermost nested call after the definitions.
    const afterDefs = clean.slice(clean.lastIndexOf("=") + 1);
    const targetMatch = afterDefs.match(/\b([fghP])\s*\(/i) || clean.match(/\b([fghP])\s*\(\s*[fghP]\s*\(/i);
    if (targetMatch && targetMatch.index !== undefined) {
      const src = afterDefs.includes("(") && targetMatch[0] ? afterDefs : clean;
      let depth = 0;
      let end = -1;
      const start = src.indexOf("(", targetMatch.index);
      for (let i = start; i < src.length; i++) {
        if (src[i] === "(") depth++;
        else if (src[i] === ")") { depth--; if (depth === 0) { end = i; break; } }
      }
      const callText = end > start ? src.slice(targetMatch.index, end + 1).replace(/\s+/g, "") : "";
      const evalCall = (call: string, guard: number): string | null => {
        if (guard > 8) return null;
        const cm = call.match(/^([fghP])\((.+)\)$/i);
        if (!cm) return null;
        const expr = defs.get(cm[1].toLowerCase());
        if (!expr) return null;
        let innerVal: string | null = null;
        if (/^-?\d+(?:\.\d+)?$/.test(cm[2])) innerVal = cm[2];
        else if (/^[fghP]\(/i.test(cm[2])) innerVal = evalCall(cm[2], guard + 1);
        else {
          try {
            const fr = evaluateArithmeticToFraction(normalizeLatexAndSymbols(cm[2]));
            innerVal = fr !== null ? fr.toString() : null;
          } catch { innerVal = null; }
        }
        if (innerVal === null) return null;
        const substituted = expr
          .replace(/(\d*)\s*[xX]\^2/g, (_m, coef) => `${coef === "" ? "1" : coef === "-" ? "-1" : coef} * (${innerVal})^2`)
          .replace(/(\d*)\s*[xX]/g, (_m, coef) => `${coef === "" ? "1" : coef === "-" ? "-1" : coef} * (${innerVal})`);
        try {
          const frac = evaluateArithmeticToFraction(normalizeLatexAndSymbols(substituted));
          return frac !== null ? frac.toString() : null;
        } catch { return null; }
      };
      const ans = callText ? evalCall(callText, 0) : null;
      if (ans !== null) {
        return {
          answer: ans,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Fungsi komposit ${callText} dievaluasi tuntas dari dalam ke luar = ${ans}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      // Nested call we cannot fully evaluate: abstain rather than letting a
      // later loose solver answer only the innermost call.
      return null;
    }
    return null;
  }

  // Function evaluation: "Diketahui f(x) = 3x - 5, berapakah nilai f(4)?"
  const funcMatch = clean.match(/(?:diketahui\s+)?([fghP])\([xX]\)\s*=\s*([^,;]+)[,;]?.*?\1\((-?\d+(?:\.\d+)?)\)/i);
  if (funcMatch) {
    const fnName = funcMatch[1];
    const exprRaw = funcMatch[2].trim();
    const xVal = funcMatch[3];

    // Substitute x with (xVal)
    let substituted = exprRaw
      .replace(/(\d*)\s*[xX]\^2/g, (_, coef) => {
        const c = coef === "" ? "1" : coef === "-" ? "-1" : coef;
        return `${c} * (${xVal})^2`;
      })
      .replace(/(\d*)\s*[xX]/g, (_, coef) => {
        const c = coef === "" ? "1" : coef === "-" ? "-1" : coef;
        return `${c} * (${xVal})`;
      });

    substituted = normalizeLatexAndSymbols(substituted);
    try {
      const frac = evaluateArithmeticToFraction(substituted);
      if (frac !== null) {
        const ans = frac.toString();
        return {
          answer: ans,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `${fnName}(x) = ${exprRaw} -> ${fnName}(${xVal}) = ${ans}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    } catch {
      // Fall through
    }
  }

  // Variable substitution: "Jika x = 3 dan y = -2, tentukan nilai dari 2x^2 - 3y"
  const varAssignMatch = clean.match(/jika\s+([a-zA-Z]\s*=\s*-?\d+(?:\.\d+)?(?:\s*(?:dan|,)\s*[a-zA-Z]\s*=\s*-?\d+(?:\.\d+)?)*)[,;]?\s*(?:tentukan\s+|maka\s+)?(?:nilai\s+(?:dari\s+)?)?([a-zA-Z0-9\s\+\-\*\/\^\(\)]+)$/i);
  if (varAssignMatch) {
    const assigns = varAssignMatch[1];
    const targetExpr = varAssignMatch[2].trim();

    const varValues: Record<string, string> = {};
    const pairRegex = /([a-zA-Z])\s*=\s*(-?\d+(?:\.\d+)?)/g;
    let pMatch: RegExpExecArray | null;
    while ((pMatch = pairRegex.exec(assigns)) !== null) {
      varValues[pMatch[1]] = pMatch[2];
    }

    let subExpr = targetExpr;
    for (const [v, val] of Object.entries(varValues)) {
      const regSquare = new RegExp(`(\\d*)\\s*${v}\\^2`, "gi");
      subExpr = subExpr.replace(regSquare, (_, coef) => {
        const c = coef === "" ? "1" : coef === "-" ? "-1" : coef;
        return `${c} * (${val})^2`;
      });
      const regLinear = new RegExp(`(\\d*)\\s*${v}`, "gi");
      subExpr = subExpr.replace(regLinear, (_, coef) => {
        const c = coef === "" ? "1" : coef === "-" ? "-1" : coef;
        return `${c} * (${val})`;
      });
    }

    subExpr = normalizeLatexAndSymbols(subExpr);
    try {
      const frac = evaluateArithmeticToFraction(subExpr);
      if (frac !== null) {
        const ans = frac.toString();
        return {
          answer: ans,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Substitusi ke ${targetExpr} = ${ans}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    } catch {
      // Fall through
    }
  }

  return null;
}

// ============================================================================
// 5. SCALE & RATIO (Skala Peta, Perbandingan Senilai)
// ============================================================================
function solveScaleAndRatio(text: string): MathResult | null {
  const clean = normalizeIndonesianNumbers(text).toLowerCase().trim();

  // Skala peta: jarak peta cm -> jarak sebenarnya km (supports both "skala ... jarak peta" and "jarak pada peta berskala 1 : N adalah M cm")
  const mapDistMatch =
    clean.match(/skala\s+(?:peta\s+)?1\s*:\s*(\d+).*jarak\s+(?:pada\s+)?peta\s+(\d+(?:\.\d+)?)\s*cm.*jarak\s+sebenarnya/i) ||
    clean.match(/jarak.*peta.*(?:berskala|skala)\s+1\s*:\s*(\d+).*?(?:adalah|=|:)?\s*(\d+(?:\.\d+)?)\s*cm.*jarak\s+sebenarnya/i);
  if (mapDistMatch) {
    const scale = parseFloat(mapDistMatch[1]);
    const mapCm = parseFloat(mapDistMatch[2]);
    const realCm = mapCm * scale;
    const realKm = realCm / 100000;
    const ans = realKm >= 1 ? `${realKm} km` : `${realCm / 100} m`;
    return {
      answer: ans,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Jarak sebenarnya = ${mapCm} cm * ${scale} = ${realCm} cm = ${ans}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Jarak sebenarnya km + jarak peta cm -> skala
  const findScaleMatch = clean.match(/jarak\s+sebenarnya\s+(\d+(?:\.\d+)?)\s*km.*jarak\s+(?:pada\s+)?peta\s+(\d+(?:\.\d+)?)\s*cm.*skala/i);
  if (findScaleMatch) {
    const realKm = parseFloat(findScaleMatch[1]);
    const mapCm = parseFloat(findScaleMatch[2]);
    const realCm = realKm * 100000;
    const scale = Math.round(realCm / mapCm);
    return {
      answer: `1 : ${scale.toLocaleString("id-ID")}`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Skala = ${mapCm} cm : ${realCm} cm = 1 : ${scale}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Perbandingan senilai: strictly skip sum/difference ratio word problems (jumlah/selisih/total/beda)
  // and use non-greedy number capture so multi-digit values like 80000 or 24 are never truncated to last digit
  if (!/\b(jumlah|total|selisih|beda|gabungan)\b/i.test(clean)) {
    const ratioMatch = clean.match(/perbandingan.*?(\d+)\s*:\s*(\d+).*?jika.*?(?:adalah|=|rp\.?\s*)?\b(\d+(?:\.\d+)?)\b.*?berapa/i);
    if (ratioMatch) {
      const r1 = parseFloat(ratioMatch[1]);
      const r2 = parseFloat(ratioMatch[2]);
      const val1 = parseFloat(ratioMatch[3]);
      if (r1 !== 0 && !isNaN(val1) && val1 > 0) {
        const val2 = (r2 / r1) * val1;
        return {
          answer: val2.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Nilai = (${r2} / ${r1}) * ${val1} = ${val2}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // Konsumsi BBM / Bahan bakar rasio: "Sebuah mobil menghabiskan 1 liter bensin untuk 12 km. Berapa liter bensin yang dibutuhkan untuk jarak 180 km?"
  if (clean.includes("liter") && clean.includes("km") && (clean.includes("bensin") || clean.includes("bbm") || clean.includes("bahan bakar") || clean.includes("solar"))) {
    const fuelMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*liter.*?(?:untuk|menempuh)\s*(\d+(?:[.,]\d+)?)\s*km.*?(?:jarak|menempuh)?\s*(\d+(?:[.,]\d+)?)\s*km/i);
    if (fuelMatch) {
      const liter1 = parseFloat(fuelMatch[1].replace(",", "."));
      const km1 = parseFloat(fuelMatch[2].replace(",", "."));
      const targetKm = parseFloat(fuelMatch[3].replace(",", "."));
      if (km1 !== 0) {
        const requiredLiters = (targetKm / km1) * liter1;
        const formatted = Number.isInteger(requiredLiters) ? requiredLiters.toString() : requiredLiters.toFixed(2);
        return {
          answer: `${formatted} liter`,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Konsumsi bahan bakar = (${targetKm} km / ${km1} km) * ${liter1} liter = ${formatted} liter.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  return null;
}

// ============================================================================
// 6. PROBABILITY & SETS (Peluang & Himpunan)
// ============================================================================
function solveProbabilityAndSets(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  // Round25 gate kelengkapan: peluang gabungan dadu+koin adalah DUA kejadian.
  // Solver satu objek tidak boleh return langkah pertama; gabungan yang tidak
  // termodel penuh ditolak (null) agar eskalasi, bukan dijawab separuh.
  const hasDie = /\bdadu\b/.test(clean);
  const hasCoin = /\b(?:koin|uang\s+logam)\b/.test(clean);
  if (hasDie && hasCoin && /\b(?:peluang|probabilitas)\b/.test(clean)) {
    const thirdObject = /\b(?:kartu|kelereng|bola|permen|pulpen|spidol)\b/.test(clean);
    const coinSide = /\bsisi\s+(?:angka|gambar)\b/.test(clean) || /\b(?:angka|gambar)\b[^?]*\b(?:koin|uang\s+logam)\b/.test(clean);
    let dieFavorable: number | null = null;
    let dieLabel = "";
    const gt = clean.match(/(?:lebih\s+(?:dari|besar\s+dari)|>)\s*(\d+)/);
    const lt = clean.match(/(?:kurang\s+dari|lebih\s+kecil\s+dari|<)\s*(\d+)/);
    const face = clean.match(/mata\s+dadu\s+(\d)/);
    if (/\bprima\b/.test(clean)) { dieFavorable = 3; dieLabel = "prima {2,3,5}"; }
    else if (/\bgenap\b/.test(clean)) { dieFavorable = 3; dieLabel = "genap {2,4,6}"; }
    else if (/\bganjil\b/.test(clean)) { dieFavorable = 3; dieLabel = "ganjil {1,3,5}"; }
    else if (gt) { const n = parseInt(gt[1], 10); dieFavorable = [1,2,3,4,5,6].filter((x) => x > n).length; dieLabel = `lebih dari ${n}`; }
    else if (lt) { const n = parseInt(lt[1], 10); dieFavorable = [1,2,3,4,5,6].filter((x) => x < n).length; dieLabel = `kurang dari ${n}`; }
    else if (face) { dieFavorable = 1; dieLabel = `mata ${face[1]}`; }
    if (thirdObject || !coinSide || dieFavorable === null || dieFavorable === 0) return null;
    const frac = new Fraction(BigInt(dieFavorable), 12n);
    return {
      answer: frac.toString(),
      category: "MATEMATIKA",
      confidence: 0.98,
      explanation: `Peluang gabungan = P(dadu ${dieLabel}) × P(sisi koin) = ${dieFavorable}/6 × 1/2 = ${frac.toString()}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Peluang pelemparan sebuah dadu
  if (/\bdadu\b/i.test(clean) && (/\bpeluang\b/i.test(clean) || /\bprobabilitas\b/i.test(clean) || /\bkombinasi\b/i.test(clean) || /\bruang\s+sampel\b/i.test(clean) || /\bpasangan\s+angka\b/i.test(clean))) {
    // Dua buah dadu
    if (/\bdua\s+(?:buah\s+)?dadu\b/i.test(clean) && /\b(?:kombinasi|ruang\s+sampel|pasangan\s+angka)\b/i.test(clean)) {
      return {
        answer: "36",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Dua buah dadu bersisi 6 memiliki total ruang sampel 6 x 6 = 36 kombinasi.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/genap/i.test(clean)) {
      return {
        answer: "1/2",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Titik sampel genap pada dadu {2, 4, 6} ada 3 dari 6, peluang = 3/6 = 1/2 (50%)",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/ganjil/i.test(clean)) {
      return {
        answer: "1/2",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Titik sampel ganjil pada dadu {1, 3, 5} ada 3 dari 6, peluang = 3/6 = 1/2 (50%)",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/prima/i.test(clean)) {
      return {
        answer: "1/2",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Titik sampel prima pada dadu {2, 3, 5} ada 3 dari 6, peluang = 3/6 = 1/2 (50%)",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    const gtMatch = clean.match(/(?:lebih\s+(?:dari|besar\s+dari)|>)\s*(\d+)/i);
    const gteMatch = clean.match(/(?:minimal|paling\s+sedikit|tidak\s+kurang\s+dari|>=)\s*(\d+)/i);
    const ltMatch = clean.match(/(?:kurang\s+dari|lebih\s+kecil\s+dari|<)\s*(\d+)/i);
    const lteMatch = clean.match(/(?:maksimal|paling\s+banyak|tidak\s+lebih\s+dari|<=)\s*(\d+)/i);
    const dieFacePredicate =
      gtMatch ? (x: number) => x > parseInt(gtMatch[1], 10)
      : gteMatch ? (x: number) => x >= parseInt(gteMatch[1], 10)
      : ltMatch ? (x: number) => x < parseInt(ltMatch[1], 10)
      : lteMatch ? (x: number) => x <= parseInt(lteMatch[1], 10)
      : null;
    if (dieFacePredicate && !/\bdua\s+(?:buah\s+)?dadu\b/i.test(clean)) {
      const favorable = [1, 2, 3, 4, 5, 6].filter(dieFacePredicate);
      const frac = new Fraction(BigInt(favorable.length), 6n);
      return {
        answer: frac.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Titik sampel dadu yang memenuhi adalah {${favorable.join(", ")}} (${favorable.length} dari 6), peluang = ${frac.toString()}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    const angkaDadu = clean.match(/(?:angka|mata\s+dadu)\s+(\d)/i);
    if (angkaDadu) {
      return {
        answer: "1/6",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Titik sampel muncul angka ${angkaDadu[1]} ada 1 dari 6 sisi dadu, peluang = 1/6`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Peluang koin / uang logam
  if (/\b(?:koin|uang\s+logam)\b/i.test(clean)) {
    if (/\bdua\s+koin\b|\b2\s+koin\b/i.test(clean) && /\b(?:ruang\s+sampel|kemungkinan)\b/i.test(clean)) {
      return {
        answer: "4",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Pelemparan dua koin uang logam menghasilkan 2^2 = 4 titik sampel: {(A,A), (A,G), (G,A), (G,G)}.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/\b(?:gambar|angka)\b/i.test(clean) && (/\bpeluang\b/i.test(clean) || /\bprobabilitas\b/i.test(clean))) {
      return {
        answer: "1/2",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Peluang muncul sisi gambar atau angka pada pelemparan satu koin adalah 1 dari 2 kemungkinan = 1/2 (50%).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Peluang pengambilan 1 benda berwarna dari kantong/kotak/tas (kelereng, bola, permen, kartu, dll.)
  if (/\b(?:peluang|probabilitas)\b/i.test(clean) && !/\bdua\s+(?:bola|kelereng)|tanpa\s+pengembalian\b/i.test(clean)) {
    const nounGroup = "(?:kelereng|bola|permen|kartu|pulpen|spidol|benda|kaus\\s+kaki|kancing)";
    const bagItems = Array.from(clean.matchAll(new RegExp(`(\\d+)\\s+${nounGroup}\\s+(?:berwarna\\s+)?([a-z]+)`, "gi")));
    const targetMatch = clean.match(new RegExp(`(?:terambil(?:nya)?|mendapatkan|mengambil)\\s+(?:satu\\s+|sebuah\\s+|1\\s+)?${nounGroup}\\s+(?:berwarna\\s+)?([a-z]+)`, "i"));
    if (bagItems.length >= 2 && targetMatch) {
      const totalCount = bagItems.reduce((acc, m) => acc + parseInt(m[1], 10), 0);
      const targetColor = targetMatch[1].toLowerCase();
      const matchedBucket = bagItems.find((m) => m[2].toLowerCase() === targetColor);
      if (matchedBucket && totalCount > 0) {
        const targetCount = parseInt(matchedBucket[1], 10);
        const frac = new Fraction(BigInt(targetCount), BigInt(totalCount));
        return {
          answer: frac.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Peluang terambil ${targetColor} = ${targetCount} dari total ${totalCount} = ${frac.toString()}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // Peluang komplementer: "Jika peluang terjadinya hujan adalah 0,3, berapakah peluang TIDAK terjadinya hujan?"
  const compMatch = clean.match(/peluang\s+(?:terjadinya\s+)?([a-z]+)\s+adalah\s+(0[,\.]\d+).*peluang\s+tidak\s+(?:terjadinya\s+)?\1/i);
  if (compMatch) {
    const p = parseFloat(compMatch[2].replace(",", "."));
    const pComp = Math.round((1 - p) * 100) / 100;
    return {
      answer: `${pComp}`.replace(".", ","),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Peluang komplemen P(bukan A) = 1 - P(A) = 1 - ${p} = ${pComp} (${Math.round(pComp * 100)}%).`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Nilai probabilitas peristiwa pasti (1) dan mustahil (0)
  if (/\bpasti\s+terjadi\b/i.test(clean) && (/\bprobabilitas\b/i.test(clean) || /\bpeluang\b/i.test(clean))) {
    return {
      answer: "1",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Nilai peluang atau probabilitas bagi suatu peristiwa yang pasti terjadi (kepastian mutlak) adalah 1.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (/\bmustahil\s+(?:terjadi)?\b/i.test(clean) && (/\bprobabilitas\b/i.test(clean) || /\bpeluang\b/i.test(clean))) {
    return {
      answer: "0",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Nilai peluang atau probabilitas bagi suatu peristiwa yang mustahil (kemustahilan) adalah 0.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Kartu bridge: jumlah kartu As
  if (/\bkartu\s+bridge\b/i.test(clean) && /\bjumlah\s+kartu\s+as\b/i.test(clean)) {
    return {
      answer: "4",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Dalam satu set standar kartu bridge (52 lembar), terdapat 4 kartu As (Sekop, Hati, Keriting, Wajik).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Peluang kartu bridge (52 kartu)
  if (/peluang.*kartu\s+bridge/i.test(clean)) {
    if (/kartu\s+as\b/i.test(clean)) {
      return {
        answer: "1/13",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Jumlah kartu As ada 4 dari total 52 kartu bridge = 4/52 = 1/13",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/kartu\s+(?:king|queen|jack)\b/i.test(clean)) {
      return {
        answer: "1/13",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Jumlah kartu tersebut ada 4 dari total 52 kartu = 4/52 = 1/13",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Himpunan gabungan: n(A U B) = n(A) + n(B) - n(A ∩ B)
  const himpunanMatch = clean.match(/(\d+)\s+siswa.*(\d+)\s+gemar\s+([a-zA-Z]+).*(\d+)\s+gemar\s+([a-zA-Z]+).*(\d+)\s+gemar\s+keduanya/i);
  if (himpunanMatch) {
    const total = parseInt(himpunanMatch[1], 10);
    const nA = parseInt(himpunanMatch[2], 10);
    const nB = parseInt(himpunanMatch[4], 10);
    const nBoth = parseInt(himpunanMatch[6], 10);
    const nUnion = nA + nB - nBoth;
    const nNeither = total - nUnion;
    return {
      answer: nNeither.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Yang gemar salah satu atau keduanya = ${nA} + ${nB} - ${nBoth} = ${nUnion}. Yang tidak gemar keduanya = ${total} - ${nUnion} = ${nNeither}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// ============================================================================
// 7. NUMBER THEORY, ROOTS, GEOMETRY, STATISTICS, ALGEBRA, ETC.
// ============================================================================
function isPrime(n: number): boolean {
  if (n <= 1) return false;
  if (n <= 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

function solveNumberTheory(text: string): MathResult | null {
  const clean = text.trim();

  const hasCombinedOrUnknown =
    /[+\-*/×÷^=]|\b(?:ditambah|dikurangi|dikali|dibagi|kuadrat|pangkat|selisih|jumlah)\b/i.test(clean) ||
    (/\b(?:fpb|gcd)\b/i.test(clean) && /\b(?:kpk|lcm)\b/i.test(clean)) ||
    /\b[a-z]\b/i.test(clean);

  if (!hasCombinedOrUnknown) {
    const fpbMatch = clean.match(/(?:fpb|gcd)\s+(?:dari\s+)?(\d+(?:\s*(?:dan|,|\s)\s*\d+)+)/i);
    if (fpbMatch) {
      const vals = (fpbMatch[1].match(/\d+/g) || []).map((v) => BigInt(v));
      if (vals.length >= 2) {
        const ans = vals.reduce((acc, v) => gcd(acc, v));
        return {
          answer: ans.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `FPB(${vals.join(", ")}) = ${ans}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }

    const kpkMatch = clean.match(/(?:kpk|lcm)\s+(?:dari\s+)?(\d+(?:\s*(?:dan|,|\s)\s*\d+)+)/i);
    if (kpkMatch) {
      const vals = (kpkMatch[1].match(/\d+/g) || []).map((v) => BigInt(v));
      if (vals.length >= 2) {
        const ans = vals.reduce((acc, v) => lcm(acc, v));
        return {
          answer: ans.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `KPK(${vals.join(", ")}) = ${ans}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  } else if (
    !/[+\-*/×÷^=]|\b(?:ditambah|dikurangi|dikali|dibagi|kuadrat|pangkat|selisih|jumlah)\b/i.test(clean) &&
    /\b(?:fpb|gcd)\b/i.test(clean) &&
    /\b(?:kpk|lcm)\b/i.test(clean)
  ) {
    const bothMatch = clean.match(
      /(?:fpb|gcd)\s+dan\s+(?:kpk|lcm)\s+(?:dari\s+)?(\d+(?:\s*(?:dan|,|\s)\s*\d+)+)/i
    );
    const revBothMatch = !bothMatch
      ? clean.match(/(?:kpk|lcm)\s+dan\s+(?:fpb|gcd)\s+(?:dari\s+)?(\d+(?:\s*(?:dan|,|\s)\s*\d+)+)/i)
      : null;
    const numsRaw = bothMatch?.[1] || revBothMatch?.[1];
    if (numsRaw) {
      const vals = (numsRaw.match(/\d+/g) || []).map((v) => BigInt(v));
      if (vals.length >= 2 && vals.every((v) => v > 0n)) {
        const fpb = vals.reduce((acc, v) => gcd(acc, v));
        const kpk = vals.reduce((acc, v) => lcm(acc, v));
        return {
          answer: revBothMatch ? `KPK: ${kpk}, FPB: ${fpb}` : `FPB: ${fpb}, KPK: ${kpk}`,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `FPB(${vals.join(", ")}) = ${fpb} dan KPK(${vals.join(", ")}) = ${kpk}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  const checkPrimeMatch = clean.match(/apakah\s+(\d+)\s+(?:adalah\s+)?bilangan\s+prima/i);
  if (checkPrimeMatch) {
    const n = parseInt(checkPrimeMatch[1], 10);
    const prime = isPrime(n);
    return {
      answer: prime ? `YA` : `TIDAK`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: prime ? `${n} hanya memiliki faktor 1 dan ${n}` : `${n} memiliki faktor selain 1 dan dirinya sendiri`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  if (/bilangan\s+prima\s+(?:yang\s+)?terkecil/i.test(clean) && !/\b(?:di\s+)?(?:antara|dari)\b/i.test(clean)) {
    const afterMatch = clean.match(/(?:lebih\s+besar\s+(?:dari|pada)|setelah|di\s+atas|>)\s*(?:angka\s+)?(\d+)/i);
    if (afterMatch) {
      const minVal = parseInt(afterMatch[1], 10);
      let p = minVal + 1;
      while (!isPrime(p)) {
        p++;
      }
      return {
        answer: p.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `${p} adalah bilangan prima terkecil yang lebih besar dari ${minVal}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/dua\s+digit|2\s+digit/i.test(clean)) {
      return {
        answer: "11",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "11 adalah bilangan prima dua digit terkecil.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    return {
      answer: "2",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "2 adalah bilangan prima terkecil sekaligus satu-satunya bilangan prima genap.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const rangePrimeMatch = clean.match(/bilangan\s+prima\s+(?:(?:terbesar|terkecil|paling\s+besar|paling\s+kecil|dan)\s+)*(?:yang\s+(?:terletak|berada|ada)\s+)?(?:di\s+)?(?:antara|dari)\s+(?:angka\s+)?(\d+)\s+(?:dan|sampai(?:\s+dengan)?|hingga|ke|-)\s+(?:angka\s+)?(\d+)/i);
  const underPrimeMatch = !rangePrimeMatch
    ? clean.match(/bilangan\s+prima\s+(?:(?:terbesar|terkecil|paling\s+besar|paling\s+kecil|dan)\s+)*(?:yang\s+)?(?:kurang\s+dari|di\s+bawah|lebih\s+kecil\s+dari)\s+(?:angka\s+)?(\d+)/i)
    : null;
  const firstNPrimeMatch = !rangePrimeMatch && !underPrimeMatch
    ? clean.match(/(\d+)\s+bilangan\s+prima\s+pertama/i)
    : null;

  if (rangePrimeMatch || underPrimeMatch || firstNPrimeMatch) {
    let primes: number[] = [];
    let scopeDesc = "";

    if (rangePrimeMatch) {
      const a = parseInt(rangePrimeMatch[1], 10);
      const b = parseInt(rangePrimeMatch[2], 10);
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const isInclusive = /\bdari\b/i.test(rangePrimeMatch[0]) && !/\bantara\b/i.test(rangePrimeMatch[0]);
      if (hi - lo <= 10000) {
        for (let i = isInclusive ? lo : lo + 1; isInclusive ? i <= hi : i < hi; i++) {
          if (isPrime(i)) primes.push(i);
        }
        scopeDesc = isInclusive ? `dari ${lo} sampai ${hi}` : `antara ${lo} dan ${hi}`;
      }
    } else if (underPrimeMatch) {
      const limit = parseInt(underPrimeMatch[1], 10);
      if (limit > 0 && limit <= 10000) {
        for (let i = 2; i < limit; i++) {
          if (isPrime(i)) primes.push(i);
        }
        scopeDesc = `kurang dari ${limit}`;
      }
    } else if (firstNPrimeMatch) {
      const nCount = parseInt(firstNPrimeMatch[1], 10);
      if (nCount > 0 && nCount <= 200) {
        let cand = 2;
        while (primes.length < nCount) {
          if (isPrime(cand)) primes.push(cand);
          cand++;
        }
        scopeDesc = `${nCount} bilangan prima pertama`;
      }
    }

    if (scopeDesc) {
      const explicitSumRegex =
        /\b(?:jumlah\s+(?:semua|seluruh|keseluruhan|total|nilai|semuanya|bilangannya)|hasil\s+(?:pen)?jumlahan|penjumlahan|dijumlahkan|total\s+(?:penjumlahan|nilai|semua|seluruh)|jumlahkan|jumlahnya)\b/i;
      const asksSum = explicitSumRegex.test(clean);
      const asksCount =
        !asksSum &&
        /\b(?:banyak(?:nya)?|ada\s+berapa|berapa\s+(?:banyak|jumlah|buah)|jumlah\s+(?:bilangan|angka|buah|unsur|anggota))\b/i.test(clean);
      const asksProduct = /\b(perkalian|hasil\s+kali|dikalikan)\b/i.test(clean);
      const asksAvg = /\b(rata[\s-]*rata|rerata|mean)\b/i.test(clean);
      const asksDiff = /\bselisih\b/i.test(clean);
      const asksMax = /\b(terbesar|paling\s+besar|maksimum|tertinggi)\b/i.test(clean);
      const asksMin = /\b(terkecil|paling\s+kecil|minimum|terendah)\b/i.test(clean);

      if (asksCount) {
        return {
          answer: primes.length.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Terdapat ${primes.length} bilangan prima ${scopeDesc}, yaitu: ${primes.join(", ") || "tidak ada"}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (asksSum) {
        const sum = primes.reduce((acc, v) => acc + v, 0);
        return {
          answer: sum.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: primes.length > 0
            ? `Bilangan prima ${scopeDesc} adalah ${primes.join(", ")}. Jumlahnya = ${primes.join(" + ")} = ${sum}.`
            : `Tidak ada bilangan prima ${scopeDesc}, jumlah = 0.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (asksProduct && primes.length > 0) {
        const prod = primes.reduce((acc, v) => acc * v, 1);
        if (Number.isSafeInteger(prod)) {
          return {
            answer: prod.toString(),
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Bilangan prima ${scopeDesc} adalah ${primes.join(", ")}. Hasil kalinya = ${primes.join(" × ")} = ${prod}.`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
      if (asksAvg && primes.length > 0) {
        const sum = primes.reduce((acc, v) => acc + v, 0);
        const avg = Math.round((sum / primes.length) * 10000) / 10000;
        return {
          answer: avg.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan prima ${scopeDesc} adalah ${primes.join(", ")} (total ${sum} ÷ ${primes.length}) = ${avg}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (asksDiff && primes.length >= 2) {
        const diff = primes[primes.length - 1] - primes[0];
        return {
          answer: diff.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan prima terbesar (${primes[primes.length - 1]}) − terkecil (${primes[0]}) ${scopeDesc} = ${diff}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (asksMax && !asksMin && primes.length > 0) {
        const maxVal = primes[primes.length - 1];
        return {
          answer: maxVal.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan prima terbesar ${scopeDesc} adalah ${maxVal}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (asksMin && !asksMax && primes.length > 0) {
        const minVal = primes[0];
        return {
          answer: minVal.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan prima terkecil ${scopeDesc} adalah ${minVal}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }

      return {
        answer: primes.join(", ") || "Tidak ada",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Bilangan prima ${scopeDesc}: ${primes.join(", ") || "tidak ada"}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Perfect squares in range (e.g. "Berapa jumlah bilangan kuadrat sempurna antara 1 dan 50 (tidak termasuk 1 dan 50)?")
  const squareRangeMatch = clean.match(/bilangan\s+kuadrat(?:\s+sempurna)?\s+(?:yang\s+(?:terletak|berada|ada)\s+)?(?:di\s+)?(?:antara|dari)\s+(?:angka\s+)?(\d+)\s+(?:dan|sampai(?:\s+dengan)?|hingga|ke|-)\s+(?:angka\s+)?(\d+)/i);
  if (squareRangeMatch) {
    const a = parseInt(squareRangeMatch[1], 10);
    const b = parseInt(squareRangeMatch[2], 10);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const explicitExcl = /\b(?:tidak\s+termasuk|eksklusif)\b/i.test(clean);
    const explicitIncl = /\binklusif\b/i.test(clean) || (/\btermasuk\b/i.test(clean) && !/\btidak\s+termasuk\b/i.test(clean));
    const isInclusive = explicitExcl
      ? false
      : explicitIncl || (/\bdari\b/i.test(squareRangeMatch[0]) && !/\bantara\b/i.test(squareRangeMatch[0]));
    if (hi >= 0 && hi <= 1000000) {
      const squares: number[] = [];
      for (let k = 0; k * k <= hi; k++) {
        const sq = k * k;
        if (isInclusive ? (sq >= lo && sq <= hi) : (sq > lo && sq < hi)) {
          squares.push(sq);
        }
      }
      const explicitSum =
        /\b(?:jumlah\s+(?:semua|seluruh|keseluruhan|total|nilai|semuanya|bilangannya)|hasil\s+(?:pen)?jumlahan|penjumlahan|dijumlahkan|total\s+(?:penjumlahan|nilai|semua|seluruh)|jumlahkan|jumlahnya)\b/i.test(clean);
      const asksCount =
        !explicitSum &&
        /\b(?:banyak(?:nya)?|ada\s+berapa|berapa\s+(?:banyak|jumlah|buah)|jumlah\s+(?:bilangan|angka|buah|unsur|anggota))\b/i.test(clean);
      const scopeDesc = isInclusive ? `dari ${lo} sampai ${hi}` : `antara ${lo} dan ${hi}`;
      if (asksCount) {
        return {
          answer: squares.length.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Terdapat ${squares.length} bilangan kuadrat sempurna ${scopeDesc}, yaitu: ${squares.join(", ") || "tidak ada"}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (explicitSum) {
        const sum = squares.reduce((acc, v) => acc + v, 0);
        return {
          answer: sum.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan kuadrat sempurna ${scopeDesc}: ${squares.join(", ")}. Jumlahnya = ${sum}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      return {
        answer: squares.join(", ") || "Tidak ada",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Bilangan kuadrat sempurna ${scopeDesc}: ${squares.join(", ") || "tidak ada"}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Multiples of K in range (e.g. "Berapa jumlah bilangan kelipatan 5 antara 1 dan 30 (inklusif)?")
  const multRangeMatch = clean.match(/bilangan\s+kelipatan\s+(\d+)\s+(?:yang\s+(?:terletak|berada|ada)\s+)?(?:di\s+)?(?:antara|dari)\s+(?:angka\s+)?(\d+)\s+(?:dan|sampai(?:\s+dengan)?|hingga|ke|-)\s+(?:angka\s+)?(\d+)/i);
  if (multRangeMatch) {
    const k = parseInt(multRangeMatch[1], 10);
    const a = parseInt(multRangeMatch[2], 10);
    const b = parseInt(multRangeMatch[3], 10);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const explicitExcl = /\b(?:tidak\s+termasuk|eksklusif)\b/i.test(clean);
    const explicitIncl = /\binklusif\b/i.test(clean) || (/\btermasuk\b/i.test(clean) && !/\btidak\s+termasuk\b/i.test(clean));
    const isInclusive = explicitExcl
      ? false
      : explicitIncl || (/\bdari\b/i.test(multRangeMatch[0]) && !/\bantara\b/i.test(multRangeMatch[0]));
    if (k > 0 && hi - lo <= 100000) {
      const multiples: number[] = [];
      for (let i = isInclusive ? lo : lo + 1; isInclusive ? i <= hi : i < hi; i++) {
        if (i % k === 0) multiples.push(i);
      }
      const explicitSum =
        /\b(?:jumlah\s+(?:semua|seluruh|keseluruhan|total|nilai|semuanya|bilangannya)|hasil\s+(?:pen)?jumlahan|penjumlahan|dijumlahkan|total\s+(?:penjumlahan|nilai|semua|seluruh)|jumlahkan|jumlahnya)\b/i.test(clean);
      const asksCount =
        !explicitSum &&
        /\b(?:banyak(?:nya)?|ada\s+berapa|berapa\s+(?:banyak|jumlah|buah)|jumlah\s+(?:bilangan|angka|buah|unsur|anggota))\b/i.test(clean);
      const scopeDesc = isInclusive ? `${lo} sampai ${hi} (inklusif)` : `antara ${lo} dan ${hi}`;
      if (asksCount) {
        return {
          answer: multiples.length.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Terdapat ${multiples.length} bilangan kelipatan ${k} (${scopeDesc}): ${multiples.join(", ") || "tidak ada"}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (explicitSum) {
        const sum = multiples.reduce((acc, v) => acc + v, 0);
        return {
          answer: sum.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan kelipatan ${k} (${scopeDesc}): ${multiples.join(", ")}. Jumlahnya = ${sum}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      return {
        answer: multiples.join(", ") || "Tidak ada",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Bilangan kelipatan ${k} (${scopeDesc}): ${multiples.join(", ") || "tidak ada"}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Vowel / Consonant letter counter on an explicit word (e.g. 'Berapa banyaknya huruf konsonan pada kata "INDONESIA"?')
  const letterTypeMatch = clean.match(/\b(?:berapa(?:kah)?\s+(?:banyak(?:nya)?|jumlah)|banyak(?:nya)?|jumlah)\s+huruf\s+(vokal|konsonan)\b/i);
  const wordTargetMatch = letterTypeMatch
    ? clean.match(/(?:pada|dalam|dari)\s+kata\s+(?:["'“]([A-Za-z]+)["'”]|([A-Za-z]{2,40}))(?:\s*\?*$)/i) ||
      clean.match(/(?:pada|dalam|dari)\s+kata\s+["'“]([A-Za-z]+)["'”]/i)
    : null;
  if (letterTypeMatch && wordTargetMatch) {
    const rawWord = (wordTargetMatch[1] || wordTargetMatch[2] || "").toUpperCase();
    if (rawWord.length > 0) {
      const letters = rawWord.replace(/[^A-Z]/g, "").split("");
      const isUnique = /\b(?:unik|berbeda)\b/i.test(clean);
      const pool = isUnique ? Array.from(new Set(letters)) : letters;
      const vowelSet = new Set(["A", "E", "I", "O", "U"]);
      const targetType = letterTypeMatch[1].toLowerCase();
      const matched = pool.filter((ch) => (targetType === "vokal" ? vowelSet.has(ch) : !vowelSet.has(ch)));
      return {
        answer: matched.length.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Pada kata "${rawWord}", huruf ${targetType}${isUnique ? " unik" : ""} adalah ${matched.join(", ") || "tidak ada"} (${matched.length} huruf).`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const factorMatch = clean.match(/faktor\s+(?:dari\s+)?(\d+)(?:\s+(?:itu|adalah|ada)\s+berapa)?\??$/i);
  if (factorMatch && !/faktor\s+prima/i.test(clean)) {
    const n = parseInt(factorMatch[1], 10);
    if (n > 0 && n <= 10000) {
      const factors: number[] = [];
      for (let i = 1; i <= n; i++) {
        if (n % i === 0) factors.push(i);
      }
      const explicitSum =
        /\b(?:jumlah\s+(?:semua|seluruh|keseluruhan|total|nilai|semuanya)|hasil\s+(?:pen)?jumlahan|penjumlahan|dijumlahkan|total\s+(?:penjumlahan|nilai|semua|seluruh)|jumlahkan|jumlahnya)\b/i.test(clean);
      if (explicitSum) {
        const sum = factors.reduce((a, b) => a + b, 0);
        return {
          answer: sum.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Faktor dari ${n} adalah ${factors.join(", ")}. Jumlahnya = ${sum}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (/\b(?:banyak(?:nya)?|ada\s+berapa|berapa\s+(?:banyak|jumlah)|jumlah\s+faktor)\b/i.test(clean)) {
        return {
          answer: factors.length.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `${n} memiliki ${factors.length} faktor: ${factors.join(", ")}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      return {
        answer: factors.join(", "),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Faktor-faktor dari ${n} adalah ${factors.join(", ")}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const oddEvenMatch = clean.match(/apakah\s+(\d+)\s+(?:bilangan\s+)?(ganjil|genap)/i);
  if (oddEvenMatch) {
    const n = parseInt(oddEvenMatch[1], 10);
    const isEven = n % 2 === 0;
    return {
      answer: isEven ? "Genap" : "Ganjil",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${n} ${isEven ? "habis dibagi 2 (genap)" : "tidak habis dibagi 2 (ganjil)"}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Smallest positive integer n such that n! is divisible by K (e.g. "Bilangan positif terkecil yang membuat faktorial habis dibagi 990?")
  const factDivMatch =
    clean.match(/(?:bilangan\s+(?:bulat\s+)?(?:positif\s+)?terkecil|nilai\s+n\s+terkecil|n\s+terkecil|faktorial\s+terkecil)[\s\S]*?(?:faktorial|n!)[\s\S]*?(?:habis\s+dibagi|kelipatan|faktor\s+dari)\s+(\d+)/i) ||
    clean.match(/(?:faktorial|n!)[\s\S]*?(?:habis\s+dibagi|kelipatan)\s+(\d+)[\s\S]*?(?:terkecil|minimal)/i) ||
    clean.match(/(?:faktorial|n!)[\s\S]*?(?:habis\s+dibagi)\s+(\d+)/i);

  if (factDivMatch) {
    const k = BigInt(factDivMatch[1]);
    if (k > 0n && k <= 1000000000n) {
      const { n, explanation } = findSmallestFactorialDivisibleBy(k);
      return {
        answer: n.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  return null;
}

export function findSmallestFactorialDivisibleBy(K: bigint): { n: bigint; explanation: string } {
  if (K <= 1n) {
    return { n: 1n, explanation: `Faktorial terkecil adalah 1! = 1 yang habis dibagi ${K}.` };
  }

  let tempK = K;
  const primeFactors: Array<{ prime: bigint; count: number }> = [];
  let d = 2n;
  while (d * d <= tempK) {
    if (tempK % d === 0n) {
      let count = 0;
      while (tempK % d === 0n) {
        count++;
        tempK /= d;
      }
      primeFactors.push({ prime: d, count });
    }
    d += (d === 2n ? 1n : 2n);
  }
  if (tempK > 1n) {
    primeFactors.push({ prime: tempK, count: 1 });
  }

  let maxN = 1n;
  for (const { prime, count } of primeFactors) {
    let n = prime;
    while (true) {
      let ep = 0n;
      let power = prime;
      while (power <= n) {
        ep += n / power;
        if (n / prime < power) break;
        power *= prime;
      }
      if (ep >= BigInt(count)) {
        if (n > maxN) maxN = n;
        break;
      }
      n += prime;
    }
  }

  const factorStr = primeFactors.map((pf) => (pf.count > 1 ? `${pf.prime}^${pf.count}` : `${pf.prime}`)).join(" × ");
  const largestPrime = primeFactors[primeFactors.length - 1].prime;
  const expl = `Faktorisasi prima dari ${K} adalah ${factorStr}. Bilangan prima terbesarnya adalah ${largestPrime}. Agar n! habis dibagi ${K}, faktorial n! harus memuat seluruh faktor prima tersebut, sehingga nilai n positif terkecil adalah ${maxN} (karena ${maxN}! memuat ${factorStr} = ${K}).`;

  return { n: maxN, explanation: expl };
}

function solveRootsAndPowers(text: string): MathResult | null {
  const clean = text.trim();

  const cubeRootMatch = clean.match(/(?:akar\s+pangkat\s+(?:3|tiga)\s+(?:dari\s+)?(\d+(?:\.\d+)?)|\\sqrt\[3\]\{(\d+(?:\.\d+)?)\})/i);
  if (cubeRootMatch) {
    const num = parseFloat(cubeRootMatch[1] || cubeRootMatch[2]);
    const res = Math.cbrt(num);
    const rounded = Math.round(res * 1000000) / 1000000;
    return {
      answer: rounded.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `cbrt(${num}) = ${rounded}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const sqrtMatch = clean.match(/(?:(?:akar(?:\s+(?:kuadrat|pangkat\s+(?:2|dua)))?\s+(?:dari\s+)?(\d+(?:\.\d+)?))|\\sqrt(?:\[2\])?\{(\d+(?:\.\d+)?)\})/i);
  if (sqrtMatch) {
    const num = parseFloat(sqrtMatch[1] || sqrtMatch[2]);
    const res = Math.sqrt(num);
    const rounded = Math.round(res * 1000000) / 1000000;
    return {
      answer: rounded.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `sqrt(${num}) = ${rounded}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

function solveGeometry(text: string): MathResult | null {
  const clean = normalizeIndonesianNumbers(text).toLowerCase().trim();

  // Persegi (exclude persegi panjang)
  if (!clean.includes("persegi panjang")) {
    const luasPersegi = clean.match(/luas\s+persegi\s+(?:dengan\s+)?sisi\s+(\d+(?:\.\d+)?)/i);
    if (luasPersegi) {
      const s = parseFloat(luasPersegi[1]);
      const ans = s * s;
      return {
        answer: ans.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Luas persegi = ${s} * ${s} = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    // Keliling Persegi
    const kelilingPersegi = clean.match(/keliling\s+persegi\s+(?:yang\s+)?(?:memiliki\s+)?(?:panjang\s+)?sisi\s+(\d+(?:\.\d+)?)/i) ||
                            clean.match(/keliling\s+persegi.*sisi\s+(\d+(?:\.\d+)?)/i);
    if (kelilingPersegi) {
      const s = parseFloat(kelilingPersegi[1]);
      const ans = 4 * s;
      return {
        answer: ans.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Keliling persegi = 4 * ${s} = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Persegi Panjang (supports both "luas persegi panjang..." and "Sebuah persegi panjang memiliki panjang 14 cm dan lebar 6 cm. Berapa luasnya?")
  const isComplexRectStory =
    /\b(harga|biaya|rp\.?|keliling\s+dan\s+luas|luas\s+dan\s+keliling|diketahui\s+(?:luas|keliling)|perbandingan|selisih|dipagari|ditanami|ubin|keramik|paving|pot|tiang|pohon)\b/i.test(
      clean
    );
  if (clean.includes("persegi panjang") && !isComplexRectStory) {
    const dimRectMatch =
      clean.match(/panjang\s*(?:nya|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m|km)?[\s\S]*?\blebar\s*(?:nya|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m|km)?/i) ||
      clean.match(/lebar\s*(?:nya|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m|km)?[\s\S]*?\bpanjang\s*(?:nya|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m|km)?/i);
    if (dimRectMatch) {
      const isLengthFirst = /^\s*panjang/i.test(dimRectMatch[0]);
      const p = parseFloat((isLengthFirst ? dimRectMatch[1] : dimRectMatch[3]).replace(",", "."));
      const uP = (isLengthFirst ? dimRectMatch[2] : dimRectMatch[4] || "").toLowerCase();
      const l = parseFloat((isLengthFirst ? dimRectMatch[3] : dimRectMatch[1]).replace(",", "."));
      const uL = (isLengthFirst ? dimRectMatch[4] : dimRectMatch[2] || "").toLowerCase();
      const sameOrSingleUnit = !uP || !uL || uP === uL;
      const unitNorm = (uP || uL) === "meter" ? "m" : (uP || uL);
      if (sameOrSingleUnit && !isNaN(p) && !isNaN(l)) {
        if (/\bluas(?:nya)?\b/i.test(clean) && !/\bkeliling(?:nya)?\b/i.test(clean)) {
          const ans = Math.round(p * l * 10000) / 10000;
          const isExplicitSentence = /luasnya|memiliki\s+panjang/i.test(clean);
          const display = unitNorm && isExplicitSentence ? `${ans} ${unitNorm}²` : ans.toString();
          return {
            answer: display,
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Luas persegi panjang = ${p} * ${l} = ${display}`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
        if (/\bkeliling(?:nya)?\b/i.test(clean) && !/\bluas(?:nya)?\b/i.test(clean)) {
          const ans = Math.round(2 * (p + l) * 10000) / 10000;
          const isExplicitSentence = /kelilingnya|memiliki\s+panjang/i.test(clean);
          const display = unitNorm && isExplicitSentence ? `${ans} ${unitNorm}` : ans.toString();
          return {
            answer: display,
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Keliling persegi panjang = 2 * (${p} + ${l}) = ${display}`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
    }
  }

  // Segitiga
  const luasSegitiga = /sama\s+dengan\s+luas/.test(clean) ? null : clean.match(/luas\s+segitiga.*alas\s+(\d+(?:\.\d+)?).*tinggi\s+(\d+(?:\.\d+)?)/i);
  if (luasSegitiga) {
    const a = parseFloat(luasSegitiga[1]);
    const t = parseFloat(luasSegitiga[2]);
    const ans = 0.5 * a * t;
    return {
      answer: ans.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Luas segitiga = 1/2 * ${a} * ${t} = ${ans}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Pythagoras (supports explicit units like "6 cm dan 8 cm" and penyiku phrasings)
  const pythagoras =
    clean.match(/(?:sisi\s+miring|hipotenusa)\s+segitiga\s+siku-siku.*?(?:sisi(?:\s+penyiku)?|panjang\s+sisi)\s+(\d+(?:\.\d+)?)\s*(?:mm|cm|dm|m|km)?\s*(?:dan|,)\s*(\d+(?:\.\d+)?)/i) ||
    clean.match(/segitiga\s+siku-siku.*?(?:sisi(?:\s+penyiku)?|alas|tinggi)\s+(\d+(?:\.\d+)?)\s*(?:mm|cm|dm|m|km)?\s*(?:dan|,)\s*(?:tinggi\s+)?(\d+(?:\.\d+)?).*?(?:sisi\s+miring|hipotenusa)/i);
  if (pythagoras) {
    const a = parseFloat(pythagoras[1]);
    const b = parseFloat(pythagoras[2]);
    const c = Math.sqrt(a * a + b * b);
    const rounded = Math.round(c * 1000) / 1000;
    return {
      answer: rounded.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `c = sqrt(${a}^2 + ${b}^2) = ${rounded}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Lingkaran (Luas dan Keliling)
  const isLingkaran = /\blingkaran\b/i.test(clean);
  const isKeliling = /\bkeliling/i.test(clean);
  const isLuas = /\bluas\b/i.test(clean);
  const isPartialCircle = /\b(setengah|separuh|seperempat|tiga\s+perempat|1\s*\/\s*2|1\s*\/\s*4|3\s*\/\s*4)\b/i.test(clean);

  if (isLingkaran && isLuas && !isKeliling && !/\b(biaya|harga|rp\.?|keliling)\b/i.test(clean)) {
    const rMatch = clean.match(/(?:\bjari-?jari\b|\bradius\b|(?:^|[\s,(])r\s*[:=])\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
    const dMatch = clean.match(/(?:\bdiameter\b|(?:^|[\s,(])d\s*[:=])\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
    const r = rMatch
      ? parseFloat(rMatch[1].replace(",", "."))
      : dMatch
      ? parseFloat(dMatch[1].replace(",", ".")) / 2
      : NaN;
    if (!isNaN(r) && r > 0) {
      let circleFactor = 1;
      if (/\b(?:setengah|separuh|1\s*\/\s*2)\b/i.test(clean)) circleFactor = 0.5;
      else if (/\b(?:seperempat|1\s*\/\s*4)\b/i.test(clean)) circleFactor = 0.25;
      else if (/\b(?:tiga\s+perempat|3\s*\/\s*4)\b/i.test(clean)) circleFactor = 0.75;

      const piVal = /(?:22\s*\/\s*7|\\frac\{22\}\{7\})/i.test(clean)
        ? 22 / 7
        : /3[.,]14\b/.test(clean)
        ? 3.14
        : r % 7 === 0
        ? 22 / 7
        : Math.PI;
      const ans = Math.round(circleFactor * piVal * r * r * 100) / 100;
      return {
        answer: ans.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Luas lingkaran = ${circleFactor !== 1 ? `${circleFactor} * ` : ""}pi * ${r}^2 = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Guard: partial circle perimeter (keliling setengah lingkaran = pi*r + d) -> delegate to AI for exact closed-arc perimeter
  if (isLingkaran && isKeliling && !isPartialCircle) {
    const dMatch = clean.match(/(?:\bdiameter\b|(?:^|[\s,(])d\s*[:=])\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
    if (dMatch) {
      const d = parseFloat(dMatch[1].replace(",", "."));
      const ans = clean.includes("22/7") || d % 7 === 0 ? (22 * d) / 7 : Math.round(Math.PI * d * 100) / 100;
      const unitMatch = clean.match(/\b(cm|meter|m|dm|mm)\b/i);
      const unitStr = unitMatch ? ` ${unitMatch[1].toLowerCase()}` : " cm";
      return {
        answer: `${ans}${unitStr}`,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Keliling lingkaran = pi * d = (22/7) * ${d} = ${ans}${unitStr}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    const rMatch = clean.match(/(?:\bjari-?jari\b|\bradius\b|(?:^|[\s,(])r\s*[:=])\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
    if (rMatch) {
      const r = parseFloat(rMatch[1].replace(",", "."));
      const ans = clean.includes("22/7") || r % 7 === 0 ? (2 * 22 * r) / 7 : Math.round(2 * Math.PI * r * 100) / 100;
      const unitMatch = clean.match(/\b(cm|meter|m|dm|mm)\b/i);
      const unitStr = unitMatch ? ` ${unitMatch[1].toLowerCase()}` : " cm";
      return {
        answer: `${ans}${unitStr}`,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Keliling lingkaran = 2 * pi * r = 2 * (22/7) * ${r} = ${ans}${unitStr}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Guard: multi-step residual, drainage, flow-rate, or cost word problems should be handled by full AI reasoning
  const isComplexVolumeStory =
    /\b(agar\s+penuh|supaya\s+penuh|kurang(?:nya|an)?|sisa\s+air|ditambah|dikurangi|dibuang|tumpah|bocor|debit|mengalir|per\s+(?:detik|menit|jam)|harga|biaya|rp\.?)\b/i.test(
      clean
    );

  // Helper: extract radius safely (NEVER match trailing 'r' of 'diameter'!) and auto-halve diameter
  const extractRadiusAndUnit = (
    src: string
  ): { r: number; fromDiameter: boolean; rawVal: number; unit: string } | null => {
    const radMatch =
      src.match(
        /(?:\bjari-?jari(?:nya)?\b|\bberjari-?jari\b|\bradius\b)\s*(?:alas|lingkaran|tabung|kerucut|bola)?\s*(?:sepanjang|sebesar|adalah|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i
      ) ||
      src.match(/(?:^|[\s,(])r\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i);
    if (radMatch) {
      const val = parseFloat(radMatch[1].replace(",", "."));
      const unit = (radMatch[2] || "").toLowerCase();
      if (!isNaN(val) && val > 0) {
        return { r: val, fromDiameter: false, rawVal: val, unit };
      }
    }

    const diaMatch =
      src.match(
        /(?:\bdiameter(?:nya)?\b|\bberdiameter\b)\s*(?:alas|lingkaran|tabung|kerucut|bola)?\s*(?:sepanjang|sebesar|adalah|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i
      ) ||
      src.match(/(?:^|[\s,(])d\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i);
    if (diaMatch) {
      const d = parseFloat(diaMatch[1].replace(",", "."));
      const unit = (diaMatch[2] || "").toLowerCase();
      if (!isNaN(d) && d > 0) {
        return { r: d / 2, fromDiameter: true, rawVal: d, unit };
      }
    }
    return null;
  };

  // Helper: extract height safely
  const extractHeightAndUnit = (src: string): { t: number; unit: string } | null => {
    const tMatch =
      src.match(
        /(?:\btinggi(?:nya)?\b|\bkedalaman(?:nya)?\b)\s*(?:tabung|kerucut|balok|air|kaleng|wadah)?\s*(?:sepanjang|sebesar|adalah|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i
      ) ||
      src.match(/(?:^|[\s,(])t\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i);
    if (tMatch) {
      const t = parseFloat(tMatch[1].replace(",", "."));
      const unit = (tMatch[2] || "").toLowerCase();
      if (!isNaN(t) && t > 0) return { t, unit };
    }
    return null;
  };

  // Helper: extract partial fill multiplier (e.g. "tiga perempat", "setengah", "3/4 bagian", "75%")
  const extractFillMultiplier = (src: string): { factor: number; label: string } => {
    // Strip explicit pi = 22/7 so "22/7" is never mistaken for a fill fraction
    const withoutPi = src.replace(/(?:pi|π)\s*[:=]?\s*(?:22\s*\/\s*7|3[.,]14)/gi, "");

    const wordFractions: Array<{ regex: RegExp; factor: number; label: string }> = [
      { regex: /\b(?:tiga\s+perempat(?:nya)?|3\s*\/\s*4)\b/i, factor: 3 / 4, label: "3/4" },
      { regex: /\b(?:seperempat(?:nya)?|satu\s+perempat(?:nya)?|1\s*\/\s*4)\b/i, factor: 1 / 4, label: "1/4" },
      { regex: /\b(?:setengah(?:nya)?|separuh(?:nya)?|satu\s+perdua(?:nya)?|1\s*\/\s*2)\b/i, factor: 1 / 2, label: "1/2" },
      { regex: /\b(?:dua\s+pertiga(?:nya)?|2\s*\/\s*3)\b/i, factor: 2 / 3, label: "2/3" },
      { regex: /\b(?:sepertiga(?:nya)?|satu\s+pertiga(?:nya)?|1\s*\/\s*3)\b/i, factor: 1 / 3, label: "1/3" },
      { regex: /\b(?:empat\s+perlima(?:nya)?|4\s*\/\s*5)\b/i, factor: 4 / 5, label: "4/5" },
      { regex: /\b(?:tiga\s+perlima(?:nya)?|3\s*\/\s*5)\b/i, factor: 3 / 5, label: "3/5" },
      { regex: /\b(?:dua\s+perlima(?:nya)?|2\s*\/\s*5)\b/i, factor: 2 / 5, label: "2/5" },
      { regex: /\b(?:seperlima(?:nya)?|satu\s+perlima(?:nya)?|1\s*\/\s*5)\b/i, factor: 1 / 5, label: "1/5" },
      { regex: /\b(?:tujuh\s+perdelapan(?:nya)?|7\s*\/\s*8)\b/i, factor: 7 / 8, label: "7/8" },
      { regex: /\b(?:lima\s+perdelapan(?:nya)?|5\s*\/\s*8)\b/i, factor: 5 / 8, label: "5/8" },
      { regex: /\b(?:tiga\s+perdelapan(?:nya)?|3\s*\/\s*8)\b/i, factor: 3 / 8, label: "3/8" },
      { regex: /\b(?:seperdelapan(?:nya)?|satu\s+perdelapan(?:nya)?|1\s*\/\s*8)\b/i, factor: 1 / 8, label: "1/8" },
    ];
    for (const wf of wordFractions) {
      if (wf.regex.test(withoutPi)) {
        return { factor: wf.factor, label: wf.label };
      }
    }

    const genericFrac = withoutPi.match(
      /(?:diisi|berisi|terisi|sebanyak|hingga|sampai)\s+(?:air\s+)?(?:hingga\s+|sampai\s+)?(\d+)\s*\/\s*(\d+)\b/i
    );
    if (genericFrac) {
      const n = parseFloat(genericFrac[1]);
      const d = parseFloat(genericFrac[2]);
      if (n > 0 && d > 0 && n <= d) {
        return { factor: n / d, label: `${n}/${d}` };
      }
    }

    const pctFill = withoutPi.match(
      /(?:diisi|berisi|terisi|sebanyak|hingga|sampai)\s+(?:air\s+)?(?:hingga\s+|sampai\s+)?(\d+(?:[.,]\d+)?)\s*%/i
    );
    if (pctFill) {
      const pct = parseFloat(pctFill[1].replace(",", "."));
      if (pct > 0 && pct <= 100) {
        return { factor: pct / 100, label: `${pct}%` };
      }
    }

    return { factor: 1, label: "" };
  };

  // Helper: convert computed volume in inputUnit^3 to requested target unit (liter, ml, cm³, dm³, m³)
  const formatVolumeWithTargetUnit = (
    volInInputUnit: number,
    inputUnitRaw: string,
    src: string
  ): { display: string; unitLabel: string } => {
    const inputUnit = inputUnitRaw === "meter" ? "m" : inputUnitRaw || "cm";
    // Convert to cm³
    let volCm3 = volInInputUnit;
    if (inputUnit === "mm") volCm3 = volInInputUnit / 1000;
    else if (inputUnit === "dm") volCm3 = volInInputUnit * 1000;
    else if (inputUnit === "m") volCm3 = volInInputUnit * 1_000_000;

    const fmt = (v: number) => {
      const rounded = Math.round(v * 10000) / 10000;
      return Number.isInteger(rounded) ? rounded.toString() : parseFloat(rounded.toFixed(4)).toString();
    };

    if (/(?:berapa(?:kah)?|dalam(?:\s+satuan)?|satuan)\s+liter\b|\bliter\s+volume\b/i.test(src)) {
      const liters = volCm3 / 1000;
      return { display: `${fmt(liters)} liter`, unitLabel: "liter" };
    }
    if (/(?:berapa(?:kah)?|dalam(?:\s+satuan)?|satuan)\s+(?:ml|mililiter)\b/i.test(src)) {
      return { display: `${fmt(volCm3)} ml`, unitLabel: "ml" };
    }
    if (/(?:berapa(?:kah)?|dalam(?:\s+satuan)?|satuan)\s+dm[³3\^]/i.test(src)) {
      const dm3 = volCm3 / 1000;
      return { display: `${fmt(dm3)} dm³`, unitLabel: "dm³" };
    }
    if (/(?:berapa(?:kah)?|dalam(?:\s+satuan)?|satuan)\s+m[³3\^]/i.test(src)) {
      const m3 = volCm3 / 1_000_000;
      return { display: `${fmt(m3)} m³`, unitLabel: "m³" };
    }
    if (/(?:berapa(?:kah)?|dalam(?:\s+satuan)?|satuan)\s+cm[³3\^]/i.test(src)) {
      return { display: `${fmt(volCm3)} cm³`, unitLabel: "cm³" };
    }

    const rounded = Math.round(volInInputUnit * 100) / 100;
    return { display: rounded.toString(), unitLabel: "" };
  };

  // Helper: select pi accurately based on explicit prompt hint or divisibility by 7
  const resolvePi = (r: number, src: string): number => {
    if (/(?:22\s*\/\s*7|\\frac\{22\}\{7\})/i.test(src)) return 22 / 7;
    if (/3[.,]14\b/.test(src)) return 3.14;
    return r % 7 === 0 ? 22 / 7 : Math.PI;
  };

  // Kubus (Volume — supports both "volume kubus..." and "Sebuah kubus memiliki panjang rusuk 5 cm. Berapa volumenya?")
  const volKubus =
    clean.includes("kubus") && /\bvolume(?:nya)?\b/i.test(clean) && !clean.includes("luas permukaan")
      ? clean.match(/(?:sisi|rusuk)(?:\s+(?:sepanjang|adalah|=|:))?\s+(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?/i)
      : null;
  if (volKubus && !isComplexVolumeStory) {
    const s = parseFloat(volKubus[1].replace(",", "."));
    const unit = (volKubus[2] || "").toLowerCase();
    const fill = extractFillMultiplier(clean);
    const rawVol = s * s * s * fill.factor;
    const formatted = formatVolumeWithTargetUnit(rawVol, unit, clean);
    const hasExplicitTargetUnit = Boolean(formatted.unitLabel);
    const normUnit = unit === "meter" ? "m" : unit;
    const displayAns =
      !hasExplicitTargetUnit && normUnit && /\bvolumenya\b/i.test(clean)
        ? `${formatted.display} ${normUnit}³`
        : formatted.display;
    return {
      answer: displayAns,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Volume kubus = ${fill.label ? `${fill.label} × ` : ""}${s}^3 = ${displayAns}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Luas Permukaan Kubus
  const lpKubus = clean.match(/luas\s+permukaan\s+kubus.*(?:sisi|rusuk)\s+(\d+(?:[.,]\d+)?)/i);
  if (lpKubus) {
    const s = parseFloat(lpKubus[1].replace(",", "."));
    const ans = 6 * s * s;
    return {
      answer: ans.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Luas permukaan kubus = 6 * s^2 = 6 * ${s}^2 = ${ans}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Balok (Volume — supports both "volume balok..." and "bak mandi berbentuk balok... berapa liter")
  const hasVolumeAsk = /\b(volume|liter|ml|mililiter|cm3|cm³|dm3|dm³|m3|m³)\b/i.test(clean);
  const volBalok = clean.match(
    /balok.*panjang\s+(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?.*lebar\s+(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?.*tinggi\s+(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?/i
  );
  if (volBalok && hasVolumeAsk && !clean.includes("luas permukaan") && !isComplexVolumeStory) {
    const p = parseFloat(volBalok[1].replace(",", "."));
    const uP = (volBalok[2] || "").toLowerCase();
    const l = parseFloat(volBalok[3].replace(",", "."));
    const uL = (volBalok[4] || uP).toLowerCase();
    const t = parseFloat(volBalok[5].replace(",", "."));
    const uT = (volBalok[6] || uP).toLowerCase();
    // Only solve directly if all three dimensions share the same unit (avoid mixed-unit bugs)
    if (uP === uL && uL === uT) {
      const fill = extractFillMultiplier(clean);
      const rawVol = p * l * t * fill.factor;
      const formatted = formatVolumeWithTargetUnit(rawVol, uP, clean);
      return {
        answer: formatted.display,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Volume balok = ${fill.label ? `${fill.label} × ` : ""}${p} × ${l} × ${t} = ${formatted.display}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Tabung (Volume)
  if (clean.includes("tabung") && clean.includes("volume") && !isComplexVolumeStory) {
    const radInfo = extractRadiusAndUnit(clean);
    const heightInfo = extractHeightAndUnit(clean);
    if (radInfo && heightInfo) {
      const uR = radInfo.unit || heightInfo.unit || "cm";
      const uT = heightInfo.unit || radInfo.unit || "cm";
      if (uR === uT) {
        const piVal = resolvePi(radInfo.r, clean);
        const fill = extractFillMultiplier(clean);
        const fullVol = piVal * radInfo.r * radInfo.r * heightInfo.t;
        const finalVol = fullVol * fill.factor;
        const formatted = formatVolumeWithTargetUnit(finalVol, uR, clean);
        const rNote = radInfo.fromDiameter ? `r = ${radInfo.rawVal}/2 = ${radInfo.r}` : `r = ${radInfo.r}`;
        return {
          answer: formatted.display,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Tabung (${rNote}, t = ${heightInfo.t}): V = ${fill.label ? `${fill.label} × ` : ""}π × ${radInfo.r}² × ${heightInfo.t} = ${formatted.display}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // Kerucut (Volume)
  if (clean.includes("kerucut") && clean.includes("volume") && !isComplexVolumeStory) {
    const radInfo = extractRadiusAndUnit(clean);
    const heightInfo = extractHeightAndUnit(clean);
    if (radInfo && heightInfo) {
      const uR = radInfo.unit || heightInfo.unit || "cm";
      const uT = heightInfo.unit || radInfo.unit || "cm";
      if (uR === uT) {
        const piVal = resolvePi(radInfo.r, clean);
        const fill = extractFillMultiplier(clean);
        const finalVol = (1 / 3) * piVal * radInfo.r * radInfo.r * heightInfo.t * fill.factor;
        const formatted = formatVolumeWithTargetUnit(finalVol, uR, clean);
        return {
          answer: formatted.display,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Volume kerucut = ${fill.label ? `${fill.label} × ` : ""}1/3 × π × ${radInfo.r}² × ${heightInfo.t} = ${formatted.display}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // Bola (Volume & Luas Permukaan)
  if (clean.includes("bola") && clean.includes("volume") && !isComplexVolumeStory) {
    const radInfo = extractRadiusAndUnit(clean);
    if (radInfo) {
      const piVal = resolvePi(radInfo.r, clean);
      const fill = extractFillMultiplier(clean);
      const finalVol = (4 / 3) * piVal * Math.pow(radInfo.r, 3) * fill.factor;
      const formatted = formatVolumeWithTargetUnit(finalVol, radInfo.unit || "cm", clean);
      return {
        answer: formatted.display,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Volume bola = ${fill.label ? `${fill.label} × ` : ""}4/3 × π × ${radInfo.r}³ = ${formatted.display}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  if (clean.includes("bola") && clean.includes("luas permukaan")) {
    const radInfo = extractRadiusAndUnit(clean);
    if (radInfo) {
      const piVal = resolvePi(radInfo.r, clean);
      const ans = Math.round(4 * piVal * radInfo.r * radInfo.r * 100) / 100;
      return {
        answer: ans.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Luas permukaan bola = 4 × π × ${radInfo.r}² = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  return null;
}

function solveStatistics(text: string): MathResult | null {
  const clean = text.trim();

  // Round25: rata-rata sisa/gabungan dimodelkan tertimbang (total nilai),
  // bukan rata-rata daftar angka mentah. Pola tak lengkap -> tolak.
  const fmtAvg = (v: number) => Number.isInteger(v) ? String(v) : (Math.round(v * 100) / 100).toString().replace(".", ",");
  const sisa = clean.match(/(\d+)\s+(?:siswa|orang|anak)[^?]*?rata-rata[^\d]*(\d+(?:[.,]\d+)?)[^?]*?(\d+)\s+(?:siswa|orang|anak)[^?]*?rata-rata\s*(\d+(?:[.,]\d+)?)[^?]*?\b(?:dikeluarkan|keluar|pergi|pindah)\b/i)
    || clean.match(/rata-rata[^\d]*(\d+)\s+(?:siswa|orang|anak)[^?]*?(?:adalah|=)\s*(\d+(?:[.,]\d+)?)[^?]*?(\d+)\s+(?:siswa|orang|anak)[^?]*?rata-rata\s*(\d+(?:[.,]\d+)?)[^?]*?\b(?:dikeluarkan|keluar|pergi|pindah)\b/i);
  if (/\b(?:dikeluarkan|tersisa|sisanya)\b/i.test(clean) && /rata-rata/i.test(clean)) {
    if (!sisa) return null;
    const n = parseFloat(sisa[1]), avg = parseFloat(sisa[2].replace(",", "."));
    const m = parseFloat(sisa[3]), avgOut = parseFloat(sisa[4].replace(",", "."));
    if (!(n > m && m > 0)) return null;
    const rest = (n * avg - m * avgOut) / (n - m);
    return { answer: fmtAvg(rest), category: "MATEMATIKA", confidence: 0.98,
      explanation: `Total awal ${n} × ${avg} dikurangi ${m} × ${avgOut}, dibagi sisa ${n - m} = ${fmtAvg(rest)}.`,
      engine: "LOCAL", latencyMs: 0 };
  }
  const gabungan = clean.match(/(\d+)\s+(?:siswa|orang|anak)[^?]*?rata-rata\s*(\d+(?:[.,]\d+)?)[^?]*?(\d+)\s+(?:siswa|orang|anak)[^?]*?rata-rata\s*(\d+(?:[.,]\d+)?)[^?]*?rata-rata\s+gabungan/i);
  if (gabungan) {
    const n1 = parseFloat(gabungan[1]), a1 = parseFloat(gabungan[2].replace(",", "."));
    const n2 = parseFloat(gabungan[3]), a2 = parseFloat(gabungan[4].replace(",", "."));
    const comb = (n1 * a1 + n2 * a2) / (n1 + n2);
    return { answer: fmtAvg(comb), category: "MATEMATIKA", confidence: 0.98,
      explanation: `Rata-rata gabungan = (${n1} × ${a1} + ${n2} × ${a2}) / ${n1 + n2} = ${fmtAvg(comb)}.`,
      engine: "LOCAL", latencyMs: 0 };
  }
  // Round26: rata-rata tambah data dimodelkan tertimbang eksak desimal,
  // bukan diserahkan ke eksternal yang membulatkan kasar (16 vs 16,43).
  const tambah = clean.match(/rata-rata\s+(\d+)\s+(?:bilangan|angka|data|nilai|siswa|orang)[^?]*?(?:adalah|=)\s*(\d+(?:[.,]\d+)?)[^?]*?(?:satu|1|sebuah|seorang)\s+(?:bilangan|angka|data|nilai|siswa)?\s*(\d+(?:[.,]\d+)?)\s+(?:ditambahkan|ditambah|masuk|bergabung)/i)
    || clean.match(/(\d+)\s+(?:bilangan|angka|data|nilai|siswa|orang)[^?]*?rata-rata(?:nya)?\s*(?:adalah|=)?\s*(\d+(?:[.,]\d+)?)[^?]*?(?:ditambahkan|ditambah)\s+(?:satu|1|sebuah)?\s*(?:bilangan|angka|data|nilai)?\s*(\d+(?:[.,]\d+)?)/i);
  if (/rata-rata/i.test(clean) && /\b(?:ditambahkan|ditambah)\b/i.test(clean) && !/gabungan/i.test(clean)) {
    if (!tambah) return null;
    const n = parseFloat(tambah[1]), avg = parseFloat(tambah[2].replace(",", ".")), x = parseFloat(tambah[3].replace(",", "."));
    if (!(n > 0)) return null;
    const baru = (n * avg + x) / (n + 1);
    return { answer: fmtAvg(baru), category: "MATEMATIKA", confidence: 0.98,
      explanation: `Total awal ${n} × ${avg} = ${n * avg}, ditambah ${x} menjadi ${n * avg + x}, dibagi ${n + 1} = ${fmtAvg(baru)}.`,
      engine: "LOCAL", latencyMs: 0 };
  }
  // Decimal-comma list ambiguity: "median dari 1,5, 2,5, 3,5" cannot be
  // parsed safely as comma-separated items; escalate instead of guessing.
  if (/\b(?:median|nilai\s+tengah)(?:nya)?\b/i.test(clean) && /\d,\d/.test(clean) && !clean.includes(";")) return null;

  // Guard: Speed, combined/weighted averages, given target mean ("adalah 80"), unknowns (x, y), frequency tables, or story units
  if (
    /\b(?:kecepatan(?:\s+rata-rata)?|km\/jam|total\s+jarak|jarak\s+yang\s+ditempuh|rata-ratanya\s+(?:menjadi|adalah|=|sebesar|naik|turun)|gabungan|ditambah\s+\d+\s+(?:siswa|orang|anak|nilai)|menjadi\s+\d+|nilai\s+(?:siswa|orang|anak)\s+(?:baru|tersebut|ke-\d+)|(?:siswa|orang|anak|kotak|karung|paket|benda)\s+(?:adalah(?!\s+\d+(?:[.,]\d+)?\s*,)|seberat|berbobot)|frekuensi|tabel|diganti|tertulis|hilang|disisipkan|diambil|dikeluarkan|tersisa|sisanya)\b/i.test(
      clean
    ) ||
    /\b(?:rata-rata|mean|median|modus|jangkauan)\b[^.?]{0,60}\b(?:adalah|sama\s+dengan|=|sebesar)\s*\d+/i.test(clean) ||
    /\b[a-z]\b/i.test(clean.replace(/\b(?:rata-rata|mean|median|modus|jangkauan|range|dari|data|angka|bilangan|nilai|ujian|seorang|siswa|murid|adalah|berapakah|berapa|tentukan|hitunglah|carilah|dan|nya)\b/gi, ""))
  ) {
    return null;
  }

  if (/\b(?:rata-rata|mean)(?:nya)?\b/i.test(clean)) {
    const afterPart = clean.replace(/.*?\b(?:rata-rata|mean)(?:nya)?\b/i, "");
    const beforePart = clean.replace(/\b(?:rata-rata|mean)(?:nya)?\b[\s\S]*/i, "");
    const afterMatches = afterPart.match(/\b\d+(?:[.,]\d+)?\b/g);
    const beforeMatches = beforePart.match(/\b\d+(?:[.,]\d+)?\b/g);
    const rawMatches =
      afterMatches && afterMatches.length >= 2
        ? afterMatches
        : beforeMatches && beforeMatches.length >= 2 && !/\b(?:ke-\d+|pertama|kedua|ketiga|keempat|kelima)\b/i.test(beforePart)
        ? beforeMatches
        : null;
    const matchContext = afterMatches && afterMatches.length >= 2 ? afterPart : beforePart;
    if (rawMatches && rawMatches.length >= 2) {
      let nums = rawMatches.map((n) => parseFloat(n.replace(",", "."))).filter((n) => !isNaN(n));
      // Only slice first number if question explicitly says "dari N angka: ..." or "N buah data:"
      if (nums.length > 2 && /(?:dari\s+\d+\s+(?:angka|data|bilangan)|sebanyak\s+\d+)/i.test(matchContext) && nums[0] === nums.length - 1) {
        nums = nums.slice(1);
      }
      const sum = nums.reduce((acc, v) => acc + v, 0);
      const avg = sum / nums.length;
      const formatted = Number.isInteger(avg) ? avg.toString() : (Math.round(avg * 100) / 100).toString();
      return {
        answer: formatted,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Rata-rata = (${nums.join(" + ")}) / ${nums.length} = ${formatted}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const medianMatch = clean.match(/median\s+(?:dari\s+)?(?:data\s+)?([\d\s,]+)/i);
  if (medianMatch) {
    const nums = medianMatch[1]
      .split(/[\s,]+/)
      .filter((s) => s.length > 0)
      .map(Number)
      .filter((n) => !isNaN(n))
      .sort((a, b) => a - b);
    if (nums.length >= 2) {
      const mid = Math.floor(nums.length / 2);
      const median = nums.length % 2 !== 0 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
      return {
        answer: median.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Median = ${median}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Modus (nilai paling sering muncul)
  const modusMatch = clean.match(/modus\s+(?:dari\s+)?(?:data\s+)?([\d\s,]+)/i);
  if (modusMatch) {
    const nums = modusMatch[1]
      .split(/[\s,]+/)
      .filter((s) => s.length > 0)
      .map(Number)
      .filter((n) => !isNaN(n));
    if (nums.length >= 2) {
      const freq: Record<number, number> = {};
      let maxCount = 0;
      let modusNum = nums[0];
      for (const n of nums) {
        freq[n] = (freq[n] || 0) + 1;
        if (freq[n] > maxCount) {
          maxCount = freq[n];
          modusNum = n;
        }
      }
      return {
        answer: modusNum.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Modus = ${modusNum} (muncul sebanyak ${maxCount} kali)`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Jangkauan / Range (Max - Min)
  const rangeMatch = clean.match(/(?:jangkauan|range)\s+(?:dari\s+)?(?:data\s+)?([\d\s,]+)/i);
  if (rangeMatch) {
    const nums = rangeMatch[1]
      .split(/[\s,]+/)
      .filter((s) => s.length > 0)
      .map(Number)
      .filter((n) => !isNaN(n));
    if (nums.length >= 2) {
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      const r = max - min;
      return {
        answer: r.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Jangkauan (Range) = Nilai Maksimum - Nilai Minimum = ${max} - ${min} = ${r}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Frekuensi Harapan: Fh = n * P(A)
  const fhDadu = clean.match(/frekuensi\s+harapan.*?(\d+)\s*kali/i);
  if (fhDadu) {
    const n = parseInt(fhDadu[1], 10);
    let p = 1 / 6;
    let label = "mata dadu tertentu";
    if (clean.includes("genap") || clean.includes("ganjil") || clean.includes("prima")) {
      p = 1 / 2;
      label = "mata genap/ganjil/prima (P = 1/2)";
    } else if (clean.includes("koin") || clean.includes("gambar") || clean.includes("angka")) {
      p = 1 / 2;
      label = "sisi koin (P = 1/2)";
    }
    const ans = Math.round(n * p);
    return {
      answer: ans.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Frekuensi Harapan = n * P = ${n} * ${p === 0.5 ? "1/2" : "1/6"} = ${ans}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

export function extractLinearEquationExpression(input: string): string | null {
  if (!input || typeof input !== "string" || !input.includes("=")) {
    return null;
  }

  let cleaned = input.replace(/\\\(|\\\)/g, "").trim();

  // Strip leading question/declaration prefixes before equation
  cleaned = cleaned.replace(
    /^(?:diketahui\s+(?:persamaan\s+)?|persamaan\s+|jika\s+|tentukan\s+(?:nilai\s+)?[a-zA-Z]\s+(?:jika\s+|dari\s+)?|hitunglah\s+(?:nilai\s+)?[a-zA-Z]\s+(?:jika\s+|dari\s+)?|nilai\s+[a-zA-Z]\s+dari\s+)/i,
    ""
  ).trim();

  // Trailing question patterns after the equation:
  // e.g. "Berapakah x?", "Berapa x?", "Nilai x?", "Nilai x adalah berapa?", "Berapakah nilai x?",
  // "Tentukan x", "Tentukan nilai x", "berapa nilai x", "nilai x berapa"
  const suffixRegex = /[.,;]?\s*(?:maka\s+)?(?:(?:berapakah|berapa)\s+(?:nilai\s+)?[a-zA-Z]|(?:tentukan|carilah|hitung(?:lah)?)\s+(?:nilai\s+)?[a-zA-Z]|nilai\s+[a-zA-Z](?:\s+(?:adalah\s+)?berapa(?:kah)?)?|adalah\s+berapa(?:kah)?)[\\s\.\?]*$/i;

  let candidate = cleaned.replace(suffixRegex, "").trim();
  // Strip trailing question mark or periods if left over
  candidate = candidate.replace(/[\?\s\.]+$/, "").trim();

  if (!candidate.includes("=")) return null;

  const parts = candidate.split("=");
  if (parts.length !== 2) return null;

  const left = parts[0].trim();
  const right = parts[1].trim();

  // Both sides must be non-empty and contain valid mathematical characters
  const validSideRegex = /^[\d\s\+\-\*\/\(\)\,\.a-zA-Z]+$/;
  if (!validSideRegex.test(left) || !validSideRegex.test(right)) {
    return null;
  }

  // Must contain at least one single-letter variable on at least one side
  const hasVar = /(?:^|[^a-zA-Z])([a-zA-Z])(?=[^a-zA-Z]|$)/.test(candidate);
  if (!hasVar) {
    return null;
  }

  // Must not be quadratic or higher power
  if (candidate.includes("^2") || candidate.includes("²")) {
    return null;
  }

  return `${left} = ${right}`;
}

function parseLinearExpression(expr: string, varName: string): { coeff: number; constant: number } | null {
  let s = expr
    .toLowerCase()
    .replace(/(\d+),(\d+)/g, "$1.$2")
    .replace(/\s+/g, "")
    .replace(new RegExp(`(\\d|\\))(${varName})`, "g"), "$1*$2")
    .replace(/(\d|\))\(/g, "$1*(")
    .replace(/\)\(/g, ")*(");

  if (!/^[0-9a-z+\-*/().]+$/.test(s)) return null;
  const tokens = s.match(/\d+(?:\.\d+)?|[a-z]+|[+\-*/()]/g);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  type Lin = { coeff: number; constant: number };

  const parseExpr = (): Lin => parseAddSub();

  const parsePrimary = (): Lin => {
    if (pos >= tokens.length) throw new Error("EOF");
    const tok = tokens[pos++];
    if (tok === "(") {
      const inner = parseExpr();
      if (pos >= tokens.length || tokens[pos++] !== ")") throw new Error("Paren");
      return inner;
    }
    if (tok === "-") {
      const inner = parsePrimary();
      return { coeff: -inner.coeff, constant: -inner.constant };
    }
    if (tok === "+") {
      return parsePrimary();
    }
    if (tok === varName) {
      return { coeff: 1, constant: 0 };
    }
    const num = parseFloat(tok);
    if (!isNaN(num)) {
      return { coeff: 0, constant: num };
    }
    throw new Error("Bad token: " + tok);
  };

  const parseMulDiv = (): Lin => {
    let left = parsePrimary();
    while (pos < tokens.length && (tokens[pos] === "*" || tokens[pos] === "/")) {
      const op = tokens[pos++];
      const right = parsePrimary();
      if (op === "*") {
        if (left.coeff !== 0 && right.coeff !== 0) throw new Error("Non-linear");
        if (left.coeff === 0) {
          left = { coeff: left.constant * right.coeff, constant: left.constant * right.constant };
        } else {
          left = { coeff: left.coeff * right.constant, constant: left.constant * right.constant };
        }
      } else {
        if (right.coeff !== 0 || right.constant === 0) throw new Error("Invalid div");
        left = { coeff: left.coeff / right.constant, constant: left.constant / right.constant };
      }
    }
    return left;
  };

  const parseAddSub = (): Lin => {
    let left = parseMulDiv();
    while (pos < tokens.length && (tokens[pos] === "+" || tokens[pos] === "-")) {
      const op = tokens[pos++];
      const right = parseMulDiv();
      if (op === "+") {
        left = { coeff: left.coeff + right.coeff, constant: left.constant + right.constant };
      } else {
        left = { coeff: left.coeff - right.coeff, constant: left.constant - right.constant };
      }
    }
    return left;
  };

  try {
    const out = parseExpr();
    if (pos !== tokens.length) return null;
    return out;
  } catch {
    return null;
  }
}

function solveOneVarEquationString(eqStr: string): { varName: string; valueNum: number; answerStr: string } | null {
  const cleanEq = eqStr.trim();
  const distinctVars = Array.from(new Set((cleanEq.match(/[a-zA-Z]+/g) || []).map((v) => v.toLowerCase())));
  if (distinctVars.length !== 1 || distinctVars[0].length !== 1) return null;

  const sides = cleanEq.split("=");
  if (sides.length !== 2) return null;
  const varName = distinctVars[0];
  const left = parseLinearExpression(sides[0], varName);
  const right = parseLinearExpression(sides[1], varName);
  if (!left || !right) return null;

  const A = left.coeff - right.coeff;
  const B = right.constant - left.constant;
  if (A === 0 || isNaN(A) || isNaN(B)) return null;

  let ansStr = "";
  if (Number.isInteger(A) && Number.isInteger(B)) {
    ansStr = new Fraction(BigInt(B), BigInt(A)).toString();
  } else {
    const val = B / A;
    ansStr = Number.isInteger(val) ? String(val) : String(Math.round(val * 1000000) / 1000000);
  }
  return { varName, valueNum: B / A, answerStr: ansStr };
}

function solveSequentialNumberPuzzle(text: string): MathResult | null {
  const raw = normalizeIndonesianNumbers(text).trim();
  const lower = raw.toLowerCase();

  // Trigger only for single unknown number/angka/bilangan sequential word problems
  const hasUnknownNumberTrigger =
    /(?:(?:ada\s+)?(?:sebuah|suatu)\s+(?:angka|bilangan)\b|(?:jika|bila|apabila)\s+(?:suatu|sebuah|ada)?\s*(?:angka|bilangan)(?:\s+(?:tersebut|itu))?\s+(?:dibagi|dikali|dikalikan|ditambah|dijumlah|dijumlahkan|dikurangi|dikurang)\b|\b(?:angka|bilangan)\s+(?:tersebut|itu)\s+(?:dibagi|dikali|dikalikan|ditambah|dijumlah|dijumlahkan|dikurangi|dikurang)\b)/i.test(
      lower
    );
  if (!hasUnknownNumberTrigger) return null;

  // Guard out multi-variable, powers/roots, percentages, comparisons, or self-referential ops
  if (
    /\b(kuadrat|pangkat|akar|persen|dua\s+bilangan|dua\s+angka|bilangan\s+pertama|bilangan\s+kedua|angka\s+pertama|angka\s+kedua|x\s+dan\s+y|a\s+dan\s+b|selisih\s+kedua|jumlah\s+kedua|perbandingan|rata-rata|umur|usia|lebih\s+besar|lebih\s+kecil)\b|%/i.test(
      lower
    )
  ) {
    return null;
  }
  if (
    /\b(?:ditambah|dikurang(?:i)?|dikali(?:kan)?|dibagi(?:kan)?)\s+(?:dengan\s+|oleh\s+)?(?:angka|bilangan|dirinya)\s*(?:tersebut|itu|sendiri)\b/i.test(
      lower
    )
  ) {
    return null;
  }

  // Locate final result clause ("menjadi 25", "hasilnya 25", "hasilnya adalah 25", "= 25")
  const resultMatches = Array.from(
    lower.matchAll(
      /(?:menjadi|sama\s+dengan|bernilai|=|(?:dan\s+)?hasil(?:\s*nya)?(?:\s+(?:akhir(?:nya)?|adalah|menjadi|sama\s+dengan|=))?)\s*(?:adalah\s+)?(-?\d+(?:\.\d+)?)\b(?!\s*(?:%|persen|\*|\/|\+|ditambah|dikurang|dikali|dibagi))/gi
    )
  );
  if (resultMatches.length === 0) return null;

  const lastResult = resultMatches[resultMatches.length - 1];
  if (lastResult.index === undefined) return null;

  const targetNum = parseFloat(lastResult[1]);
  if (!Number.isFinite(targetNum)) return null;

  const afterResult = lower.slice(lastResult.index + lastResult[0].length);
  if (
    /\b(?:ditambah|dijumlah|dikurang|dikali|dibagi)\b|[+\-*/=]|\d/.test(afterResult)
  ) {
    return null;
  }

  const opsSegment = lower.slice(0, lastResult.index);
  const opRegex =
    /\b(ditambah(?:kan)?(?:\s+dengan)?|dijumlah(?:kan)?(?:\s+dengan)?|dikurang(?:i)?(?:\s+dengan|\s+oleh)?|dikali(?:kan)?(?:\s+dengan)?|dibagi(?:kan)?(?:\s+dengan|\s+oleh)?)\s+(-?\d+(?:\.\d+)?)\b/gi;

  type StepOp = { op: "+" | "-" | "*" | "/"; val: number; rawVal: string };
  const steps: StepOp[] = [];
  let m: RegExpExecArray | null;
  while ((m = opRegex.exec(opsSegment)) !== null) {
    const verb = m[1].toLowerCase();
    const val = parseFloat(m[2]);
    if (!Number.isFinite(val)) return null;
    let op: StepOp["op"] = "+";
    if (verb.startsWith("ditambah") || verb.startsWith("dijumlah")) op = "+";
    else if (verb.startsWith("dikurang")) op = "-";
    else if (verb.startsWith("dikali")) op = "*";
    else if (verb.startsWith("dibagi")) op = "/";
    steps.push({ op, val, rawVal: m[2] });
  }

  if (steps.length === 0 || steps.length > 6) return null;

  // Ensure every number inside opsSegment belonged strictly to an extracted step
  const allNumbersInSegment = opsSegment.match(/-?\d+(?:\.\d+)?/g) || [];
  if (allNumbersInSegment.length !== steps.length) {
    return null;
  }

  try {
    const targetFrac = Fraction.fromNumber(targetNum);
    let cur = targetFrac;
    for (let i = steps.length - 1; i >= 0; i--) {
      const st = steps[i];
      const vFrac = Fraction.fromNumber(st.val);
      if (st.op === "+") cur = cur.sub(vFrac);
      else if (st.op === "-") cur = cur.add(vFrac);
      else if (st.op === "*") {
        if (vFrac.num === 0n) return null;
        cur = cur.div(vFrac);
      } else if (st.op === "/") {
        if (vFrac.num === 0n) return null;
        cur = cur.mul(vFrac);
      }
    }

    // Forward verification
    let check = cur;
    for (const st of steps) {
      const vFrac = Fraction.fromNumber(st.val);
      if (st.op === "+") check = check.add(vFrac);
      else if (st.op === "-") check = check.sub(vFrac);
      else if (st.op === "*") check = check.mul(vFrac);
      else check = check.div(vFrac);
    }
    if (check.num !== targetFrac.num || check.den !== targetFrac.den) {
      return null;
    }

    const ans = cur.toString();
    const stepDesc = steps.map((s) => `${s.op} ${s.rawVal}`).join(", ");
    return {
      answer: ans,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Operasi berantai (${stepDesc}) = ${targetNum} -> dibalik dari hasil: angka awal = ${ans}.`,
      engine: "LOCAL",
      latencyMs: 0,
      isFraction: cur.den !== 1n,
    };
  } catch {
    return null;
  }
}

function solveAlgebra(text: string): MathResult | null {
  const clean = text.replace(/\\\(|\\\)/g, "").trim();

  // Quadratic equation & Vieta root queries (sum, product, difference, discriminant, roots)
  if (clean.includes("^2") || clean.includes("²")) {
    const quadRes = solveQuadraticQuery(text);
    if (quadRes) return quadRes;
    return null;
  }

  // 2-variable linear system (SPLDV): e.g. "Jika x + y = 14 dan x - y = 4, berapakah nilai x * y?"
  const equalsCount = (clean.match(/=/g) || []).length;
  if (equalsCount === 2) {
    const sysMatch = clean.match(
      /^(?:jika|diketahui)\s+([^,;]+?=[^,;]+?)\s+(?:dan|,|;)\s+([^,;]+?=[^,;]+?)\s*(?:,|;|maka)\s*(?:berapakah|berapa|tentukan|hitung(?:lah)?)?\s*(?:nilai\s+)?(?:dari\s+)?([0-9a-zA-Z+\-*/^().\s]+)\??$/i
    );
    if (sysMatch) {
      const eq1Str = sysMatch[1].trim();
      const eq2Str = sysMatch[2].trim();
      const targetExprRaw = sysMatch[3].trim();
      const allVars = Array.from(
        new Set(((eq1Str + " " + eq2Str).match(/[a-zA-Z]+/g) || []).map((v) => v.toLowerCase()))
      ).filter((v) => v.length === 1);
      if (allVars.length === 2) {
        const [v1, v2] = allVars;
        const parseTwoVarSide = (side: string): { c1: number; c2: number; k: number } | null => {
          const asV1Zero = parseLinearExpression(side.replace(new RegExp(`\\b${v2}\\b`, "gi"), "0"), v1);
          const asV2Zero = parseLinearExpression(side.replace(new RegExp(`\\b${v1}\\b`, "gi"), "0"), v2);
          if (!asV1Zero || !asV2Zero) return null;
          return { c1: asV1Zero.coeff, c2: asV2Zero.coeff, k: asV1Zero.constant };
        };
        const parseTwoVarEq = (eq: string): { a: number; b: number; c: number } | null => {
          const parts = eq.split("=");
          if (parts.length !== 2) return null;
          const L = parseTwoVarSide(parts[0]);
          const R = parseTwoVarSide(parts[1]);
          if (!L || !R) return null;
          return { a: L.c1 - R.c1, b: L.c2 - R.c2, c: R.k - L.k };
        };
        const e1 = parseTwoVarEq(eq1Str);
        const e2 = parseTwoVarEq(eq2Str);
        if (e1 && e2) {
          const det = e1.a * e2.b - e2.a * e1.b;
          if (det !== 0) {
            const detX = e1.c * e2.b - e2.c * e1.b;
            const detY = e1.a * e2.c - e2.a * e1.c;
            if (Number.isInteger(det) && Number.isInteger(detX) && Number.isInteger(detY)) {
              const fracX = new Fraction(BigInt(detX), BigInt(det));
              const fracY = new Fraction(BigInt(detY), BigInt(det));
              const substituted = targetExprRaw
                .toLowerCase()
                .replace(/(\d|\))\s*([a-z])/g, "$1 * $2")
                .replace(new RegExp(`\\b${v1}\\s*${v2}\\b`, "g"), `${v1} * ${v2}`)
                .replace(new RegExp(`\\b${v1}\\b`, "g"), `(${fracX.toString()})`)
                .replace(new RegExp(`\\b${v2}\\b`, "g"), `(${fracY.toString()})`);
              try {
                const resFrac = evaluateArithmeticToFraction(substituted);
                if (resFrac !== null) {
                  return {
                    answer: resFrac.toString(),
                    category: "MATEMATIKA",
                    confidence: 1,
                    explanation: `Dari sistem persamaan diperoleh ${v1} = ${fracX.toString()}, ${v2} = ${fracY.toString()}, sehingga ${targetExprRaw} = ${resFrac.toString()}.`,
                    engine: "LOCAL",
                    latencyMs: 0,
                  };
                }
              } catch {
                // Fall through
              }
            }
          }
        }
      }
    }
    return null;
  }
  if (equalsCount > 2) return null;

  // Derived 1-variable linear query: e.g. "Jika 2x + 1 = 7, berapa nilai 3x - 2?"
  if (equalsCount === 1) {
    const derivedMatch = clean.match(
      /^(?:jika|diketahui)\s+([^,;]+?=[^,;]+?)\s*(?:,|;|maka)\s*(?:berapa(?:kah)?|tentukan|hitung(?:lah)?)?\s*(?:nilai\s+)?(?:dari\s+)?([0-9a-zA-Z+\-*/^().\s]+)\??$/i
    );
    if (derivedMatch) {
      const eqPart = derivedMatch[1].trim();
      const targetExprRaw = derivedMatch[2].trim();
      const solvedEq = solveOneVarEquationString(eqPart);
      if (solvedEq) {
        const targetVars = Array.from(new Set((targetExprRaw.match(/[a-zA-Z]+/g) || []).map((v) => v.toLowerCase())));
        if (targetVars.length === 1 && targetVars[0] === solvedEq.varName) {
          const substituted = targetExprRaw
            .toLowerCase()
            .replace(/(\d|\))\s*([a-z])/g, "$1 * $2")
            .replace(new RegExp(`\\b${solvedEq.varName}\\b`, "g"), `(${solvedEq.answerStr})`);
          try {
            const valFrac = evaluateArithmeticToFraction(substituted);
            if (valFrac !== null) {
              const ans = valFrac.toString();
              return {
                answer: ans,
                category: "MATEMATIKA",
                confidence: 1,
                explanation: `Dari ${eqPart} diperoleh ${solvedEq.varName} = ${solvedEq.answerStr}. Maka ${targetExprRaw} = ${ans}.`,
                engine: "LOCAL",
                latencyMs: 0,
              };
            }
          } catch {
            // Fall through
          }
        }
      }
      return null;
    }
  }

  // General Linear Equation solver (now supports parentheses like "3(x - 2) = 12"):
  const eqExtracted = clean
    .replace(/^(?:jika\s+|tentukan\s+(?:nilai\s+[a-z]\s+dari\s+)?|selesaikan\s+(?:persamaan\s+)?|nilai\s+[a-z]\s+dari\s+|persamaan\s+)/i, "")
    .replace(/(?:,\s*berapakah\s+(?:nilai\s+)?[a-z]\??|\s+adalah.*|\?+)$/i, "")
    .trim();

  if (eqExtracted.includes("=") && !eqExtracted.includes("^2") && !eqExtracted.includes("²")) {
    const solved = solveOneVarEquationString(eqExtracted);
    if (solved) {
      return {
        answer: solved.answerStr,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Penyelesaian ${eqExtracted} adalah ${solved.varName} = ${solved.answerStr}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const extractedEq = extractLinearEquationExpression(text);
  if (extractedEq) {
    const solved = solveOneVarEquationString(extractedEq);
    if (solved) {
      return {
        answer: solved.answerStr,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Penyelesaian ${extractedEq} adalah ${solved.varName} = ${solved.answerStr}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  return null;
}

function solveTrigonometryStandalone(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  // Kuadran rules query (contoh: "pada kuadran berapakah nilai sinus positif dan cosinus negatif")
  if (clean.includes("kuadran")) {
    if ((clean.includes("sinus positif") || clean.includes("sin positif")) && (clean.includes("cosinus negatif") || clean.includes("cos negatif"))) {
      return {
        answer: "Kuadran II (90° - 180°)",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Pada Kuadran II (90° sampai 180°), hanya fungsi Sinus (dan Cosecan) yang bernilai positif, sedangkan Cosinus dan Tangen bernilai negatif.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if ((clean.includes("tangen positif") || clean.includes("tan positif")) && (clean.includes("sinus negatif") || clean.includes("sin negatif") || clean.includes("cosinus negatif"))) {
      return {
        answer: "Kuadran III (180° - 270°)",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Pada Kuadran III (180° sampai 270°), hanya fungsi Tangen (dan Cotangen) yang bernilai positif, sedangkan Sinus dan Cosinus bernilai negatif.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if ((clean.includes("cosinus positif") || clean.includes("cos positif")) && (clean.includes("sinus negatif") || clean.includes("sin negatif") || clean.includes("tangen negatif"))) {
      return {
        answer: "Kuadran IV (270° - 360°)",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Pada Kuadran IV (270° sampai 360°), hanya fungsi Cosinus (dan Secan) yang bernilai positif, sedangkan Sinus dan Tangen bernilai negatif.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("semua positif") || (clean.includes("sin") && clean.includes("cos") && clean.includes("positif") && clean.includes("i "))) {
      return {
        answer: "Kuadran I (0° - 90°)",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Pada Kuadran I (0° sampai 90°), semua fungsi trigonometri (Sinus, Cosinus, dan Tangen) bernilai positif.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const cleanAngle = clean
    .replace(/\\\(|\\\)|\\\[|\\\]/g, " ")
    .replace(/\\(sin|cos|tan)\b/gi, "$1")
    .replace(/\^\s*\{\s*\\?(?:circ|degree)\s*\}|\^\s*\\(?:circ|degree)\b|\\(?:circ|degree)\b/gi, "")
    .replace(/derajat|°|deg/g, "")
    .trim();
  const trigCount = (cleanAngle.match(/\b(sin|cos|tan)\b/gi) || []).length;
  const trigMatch = cleanAngle.match(/\b(sin|cos|tan)\s*\(?\s*(-?\d+)\s*\)?/i);
  const remainderAfterTrig = trigMatch
    ? cleanAngle.replace(trigMatch[0], "").trim()
    : cleanAngle;
  const hasExternalArithmetic = /[+\-*/^×÷=]|\d/.test(remainderAfterTrig);
  if (trigMatch && trigCount === 1 && !hasExternalArithmetic) {
    const fn = trigMatch[1].toLowerCase();
    let angle = parseInt(trigMatch[2], 10) % 360;
    if (angle < 0) angle += 360;

    const trigTable: Record<string, Record<number, string>> = {
      sin: {
        0: "0",
        30: "1/2",
        45: "1/2 √2",
        60: "1/2 √3",
        90: "1",
        120: "1/2 √3",
        135: "1/2 √2",
        150: "1/2",
        180: "0",
        210: "-1/2",
        225: "-1/2 √2",
        240: "-1/2 √3",
        270: "-1",
        300: "-1/2 √3",
        315: "-1/2 √2",
        330: "-1/2",
        360: "0",
      },
      cos: {
        0: "1",
        30: "1/2 √3",
        45: "1/2 √2",
        60: "1/2",
        90: "0",
        120: "-1/2",
        135: "-1/2 √2",
        150: "-1/2 √3",
        180: "-1",
        210: "-1/2 √3",
        225: "-1/2 √2",
        240: "-1/2",
        270: "0",
        300: "1/2",
        315: "1/2 √2",
        330: "1/2 √3",
        360: "1",
      },
      tan: {
        0: "0",
        30: "1/3 √3",
        45: "1",
        60: "√3",
        90: "Tak terdefinisi",
        120: "-√3",
        135: "-1",
        150: "-1/3 √3",
        180: "0",
        210: "1/3 √3",
        225: "1",
        240: "√3",
        270: "Tak terdefinisi",
        300: "-√3",
        315: "-1",
        330: "-1/3 √3",
        360: "0",
      },
    };

    if (trigTable[fn] && trigTable[fn][angle] !== undefined) {
      const ans = trigTable[fn][angle];
      return {
        answer: ans,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `${fn}(${angle}°) = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }
  return null;
}

// Menghitung sudut jarum jam (sudut terkecil antara jarum pendek dan jarum panjang)
function solveClockAngle(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  if (!clean.includes("sudut") || (!clean.includes("jam") && !clean.includes("pukul"))) {
    return null;
  }

  // Pola: "pukul 03.30", "jam 04:20", "jarum jam pada pukul 07.15"
  const clockMatch = clean.match(/(?:pukul|jam)\s+(\d{1,2})[.:](\d{2})/i) ||
                     clean.match(/(\d{1,2})[.:](\d{2})\s*(?:wib|wita|wit)?/i);
  if (!clockMatch) return null;

  const rawH = parseInt(clockMatch[1], 10);
  const m = parseInt(clockMatch[2], 10);
  if (rawH < 0 || rawH > 24 || m < 0 || m >= 60) return null;

  const h = rawH % 12;
  // Jarum jam: 30° per jam + 0.5° per menit
  // Jarum menit: 6° per menit
  // Sudut = |30*H - 5.5*M|
  const angle = Math.abs(30 * h - 5.5 * m);
  const smallestAngle = Math.min(angle, 360 - angle);
  const formattedAngle = smallestAngle % 1 === 0 ? smallestAngle.toString() : smallestAngle.toFixed(1);

  const timeStr = `${rawH.toString().padStart(2, "0")}.${m.toString().padStart(2, "0")}`;
  return {
    answer: `${formattedAngle}°`,
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `Besar sudut terkecil jarum jam pada pukul ${timeStr} adalah |30(${h}) - 5.5(${m})| = ${formattedAngle}°.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

function solveMathUnitsAndQuantities(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  // Never intercept shopping/price/rate/cost word problems as pure unit conversions
  if (/\b(?:rp\.?|rupiah|harga|beli|membeli|jual|menjual|bayar|uang|kembalian|diskon|seharga|masing-masing|per\s+(?:buah|biji|pensil|buku|lembar|kg|gram))\b/i.test(clean)) {
    return null;
  }

  const hasCompoundOp = /[+\-*/×÷]|\b(?:ditambah|tambah|plus|dikurangi|kurang|dikali|kali|dibagi|bagi|dan)\b/i.test(clean);
  const totalDigitCount = (clean.match(/\d+(?:[.,]\d+)?/g) || []).length;

  // Compound quantity arithmetic: e.g. "5 lusin dikurangi 1 kodi sama dengan berapa buah?"
  const wordNums: Record<string, number> = {
    satu: 1, se: 1, dua: 2, tiga: 3, empat: 4, lima: 5,
    enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10,
  };
  const qtyMap: Record<string, number> = { lusin: 12, kodi: 20, gros: 144, gross: 144, rim: 500, buah: 1, lembar: 1, biji: 1 };
  const compoundQtyMatch = clean.match(
    /(\d+(?:\.\d+)?|satu|se|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*(lusin|kodi|gros|gross|rim|buah|lembar|biji)\s*(ditambah|tambah|plus|\+|dikurangi|kurang|-)\s*(\d+(?:\.\d+)?|satu|se|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*(lusin|kodi|gros|gross|rim|buah|lembar|biji)\s*(?:sama\s+dengan\s+|adalah\s+)?(?:ada\s+)?(?:berapa\s+)?(buah|lembar|biji)/i
  );
  if (compoundQtyMatch && !/[*/×÷]|\b(?:dikali|kali|dibagi|bagi)\b/i.test(clean) && totalDigitCount <= 2) {
    const q1 = wordNums[compoundQtyMatch[1]] ?? parseFloat(compoundQtyMatch[1]);
    const u1 = compoundQtyMatch[2];
    const opRaw = compoundQtyMatch[3];
    const isSub = opRaw === "-" || opRaw.startsWith("kurang") || opRaw.startsWith("dikurang");
    const q2 = wordNums[compoundQtyMatch[4]] ?? parseFloat(compoundQtyMatch[4]);
    const u2 = compoundQtyMatch[5];
    const targetUnit = compoundQtyMatch[6];
    const v1 = q1 * qtyMap[u1];
    const v2 = q2 * qtyMap[u2];
    const total = isSub ? v1 - v2 : v1 + v2;
    return {
      answer: `${total} ${targetUnit}`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${q1} ${u1} (${v1} ${targetUnit}) ${isSub ? "−" : "+"} ${q2} ${u2} (${v2} ${targetUnit}) = ${total} ${targetUnit}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const qtyMatch = !hasCompoundOp && totalDigitCount === 1
    ? clean.match(/(\d+(?:\.\d+)?)\s*(lusin|kodi|gros|gross|rim)\s*(?:itu\s+)?(?:ada\s+)?(?:berapa\s+)?(?:buah|lembar|biji)?/i)
    : null;
  if (qtyMatch) {
    const amount = parseFloat(qtyMatch[1]);
    const unit = qtyMatch[2];
    let multiplier = 1;
    let unitName = "buah";

    if (unit === "lusin") {
      multiplier = 12;
      unitName = "buah";
    } else if (unit === "kodi") {
      multiplier = 20;
      unitName = "lembar/buah";
    } else if (unit === "gros" || unit === "gross") {
      if (clean.includes("lusin")) {
        multiplier = 12;
        unitName = "lusin";
      } else {
        multiplier = 144;
        unitName = "buah";
      }
    } else if (unit === "rim") {
      multiplier = 500;
      unitName = "lembar";
    }

    const ans = amount * multiplier;
    const answerStr = unitName === "lusin" ? `${ans} lusin` : `${ans}`;
    return {
      answer: answerStr,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${amount} ${unit} = ${ans} ${unitName}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Compound time addition/subtraction: e.g. "3 windu ditambah 2 lustrum sama dengan berapa tahun?"
  const unitMultipliers: Record<string, number> = {
    windu: 8,
    lustrum: 5,
    dasawarsa: 10,
    dekade: 10,
    abad: 100,
    milenium: 1000,
    tahun: 1,
  };
  const compoundMatch = clean.match(
    /(\d+|satu|se|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*(windu|lustrum|dasawarsa|dekade|abad|milenium|tahun)\s*(ditambah|tambah|plus|\+|dikurangi|kurang|\-)\s*(\d+|satu|se|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*(windu|lustrum|dasawarsa|dekade|abad|milenium|tahun)\s*(?:sama\s+dengan\s+)?(?:ada\s+)?(?:berapa\s+)?tahun/i
  );
  if (compoundMatch && totalDigitCount <= 2) {
    const q1 = wordNums[compoundMatch[1].toLowerCase()] !== undefined ? wordNums[compoundMatch[1].toLowerCase()] : parseFloat(compoundMatch[1]);
    const u1 = compoundMatch[2].toLowerCase();
    const op = compoundMatch[3];
    const isSub = op === "-" || op.startsWith("kurang") || op.startsWith("dikurang");
    const q2 = wordNums[compoundMatch[4].toLowerCase()] !== undefined ? wordNums[compoundMatch[4].toLowerCase()] : parseFloat(compoundMatch[4]);
    const u2 = compoundMatch[5].toLowerCase();

    const y1 = q1 * (unitMultipliers[u1] || 1);
    const y2 = q2 * (unitMultipliers[u2] || 1);
    const total = isSub ? y1 - y2 : y1 + y2;

    return {
      answer: `${total} tahun`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${q1} ${u1} (${y1} tahun) ${isSub ? "−" : "+"} ${q2} ${u2} (${y2} tahun) = ${total} tahun`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const timeMatch = !hasCompoundOp && totalDigitCount === 1
    ? clean.match(/(\d+(?:\.\d+)?)\s*(windu|lustrum|dasawarsa|dekade|abad|milenium)\s*(?:itu\s+)?(?:ada\s+)?(?:berapa\s+)?tahun/i)
    : null;
  if (timeMatch) {
    const amount = parseFloat(timeMatch[1]);
    const unit = timeMatch[2];
    const multiplier = unitMultipliers[unit] || 1;
    const ans = amount * multiplier;
    return {
      answer: `${ans} tahun`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${amount} ${unit} = ${ans} tahun`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 1. Cardinality / Jumlah sudut siku-siku
  if (clean.includes("sudut siku-siku") || clean.includes("sudut siku")) {
    const isCountQuery = /\b(?:berapa\s+jumlah|jumlah|ada\s+berapa|hitung\s+jumlah)\b/i.test(clean);
    if (isCountQuery) {
      if (/\b(?:persegi\s+panjang|persegi|bujur\s+sangkar|segi\s+empat)\b/i.test(clean)) {
        return {
          answer: "4",
          category: "MATEMATIKA",
          confidence: 1,
          explanation: "Sebuah persegi memiliki tepat 4 sudut siku-siku (masing-masing 90 derajat).",
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (/\b(?:segitiga\s+siku-siku|segitiga)\b/i.test(clean)) {
        return {
          answer: "1",
          category: "MATEMATIKA",
          confidence: 1,
          explanation: "Sebuah segitiga siku-siku memiliki tepat 1 sudut siku-siku (90 derajat).",
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (/\b(?:lingkaran|oval|elips)\b/i.test(clean)) {
        return {
          answer: "0",
          category: "MATEMATIKA",
          confidence: 1,
          explanation: "Lingkaran tidak memiliki titik sudut sehingga jumlah sudut siku-sikunya adalah 0.",
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }

    // Boolean feasibility check for triangle with 2 right angles
    if (/\bsegitiga\b/i.test(clean) && /\b(?:dua|2)\s+sudut\s+siku-siku\b/i.test(clean)) {
      if (/^(?:apakah|mungkinkah|apakah\s+mungkin|bisa)\b/i.test(clean) || /\b(?:mungkin|bisa)\b/i.test(clean)) {
        return {
          answer: "TIDAK",
          category: "MATEMATIKA",
          confidence: 1,
          explanation: "Tidak mungkin sebuah segitiga bidang datar memiliki dua sudut siku-siku (90° + 90° = 180°), karena total ketiga sudut segitiga tepat 180° sehingga tidak menyisakan derajat untuk sudut ketiga.",
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }

    if (/\b(?:besar|berapa\s+derajat|nilai|ukuran)\b/i.test(clean) || clean === "sudut siku-siku" || clean === "sudut siku") {
      return {
        answer: "90 derajat",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Besar sudut siku-siku adalah tepat 90 derajat (90°).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    return null;
  }

  // 2. General Polygon Interior/Exterior Angle Sums & Diagonals (segitiga, persegi, segi lima .. segi-N)
  const polyRes = solvePolygonAnglesAndDiagonals(text);
  if (polyRes) return polyRes;

  // Sudut lurus, putaran penuh
  if (clean.includes("sudut lurus")) {
    return {
      answer: "180 derajat",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Besar sudut lurus adalah tepat 180 derajat (180°).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Sudut berpenyiku (komplemen) -> 90 derajat
  if (clean.includes("berpenyiku") || clean.includes("penyiku") || clean.includes("sudut komplemen")) {
    return {
      answer: "90 derajat",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Dua sudut saling berpenyiku (komplemen) jika jumlah kedua sudutnya adalah 90 derajat (90°).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Sudut berpelurus (suplemen) -> 180 derajat
  if (clean.includes("berpelurus") || clean.includes("pelurus") || clean.includes("sudut suplemen")) {
    return {
      answer: "180 derajat",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Dua sudut saling berpelurus (suplemen) jika jumlah kedua sudutnya adalah 180 derajat (180°).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  if (clean.includes("sudut satu putaran") || clean.includes("sudut penuh") || clean.includes("putaran penuh")) {
    return {
      answer: "360 derajat",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Besar sudut satu putaran penuh adalah 360 derajat (360°).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// ============================================================================
// 12b. ARITHMETIC WORD PROBLEMS (Soal Cerita Matematika)
// ============================================================================

function solveMathWordProblem(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  // 1. Subtraction: "Jika ada 3 apel lalu dimakan 1, tersisa berapa?"
  const subMatch = clean.match(/(?:jika\s+)?(?:ada|punya|memiliki)\s+(\d+(?:\.\d+)?)\s+([a-zA-Z\s]+?)(?:,\s*|\s+)(?:lalu|kemudian|terus)?\s*(?:dimakan|diambil|diberikan|dikasih|hilang|dijual|rusak|pecah|jatuh|mati|ditembak|terbang)\s+(\d+(?:\.\d+)?).*?(?:tersisa|sisa|tinggal)\s*berapa/i) ||
                   clean.match(/(?:jika\s+)?(?:ada|punya|memiliki)\s+(\d+(?:\.\d+)?)\s+([a-zA-Z\s]+?).*?(?:tersisa|sisa|tinggal)\s*berapa.*?(?:dimakan|diambil|diberikan|hilang|dijual)\s+(\d+(?:\.\d+)?)/i);
  if (subMatch) {
    const a = parseFloat(subMatch[1]);
    const benda = subMatch[2].trim();
    const b = parseFloat(subMatch[3]);
    const ans = a - b;
    return {
      answer: `${ans}`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${a} - ${b} = ${ans} (${benda})`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2. Addition: "Ada 3 apel lalu ditambah/diberi 2, berapa totalnya?"
  const addMatch = clean.match(/(?:jika\s+)?(?:ada|punya|memiliki)\s+(\d+(?:\.\d+)?)\s+([a-zA-Z\s]+?)(?:,\s*|\s+)(?:lalu|kemudian|terus)?\s*(?:diberi|ditambah|beli lagi|membeli|dapat lagi)\s+(\d+(?:\.\d+)?).*?(?:berapa\s+(?:jumlahnya|totalnya|semuanya)|menjadi\s+berapa)/i);
  if (addMatch) {
    const a = parseFloat(addMatch[1]);
    const benda = addMatch[2].trim();
    const b = parseFloat(addMatch[3]);
    const ans = a + b;
    return {
      answer: `${ans}`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${a} + ${b} = ${ans} (${benda})`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 3. Division: "Ada 12 kue dibagi rata ke 3 anak, masing-masing dapat berapa?"
  const divMatch = clean.match(/(?:ada|punya)\s+(\d+(?:\.\d+)?)\s+([a-zA-Z\s]+?)\s+dibagi(?:kan)?\s+(?:rata\s+)?(?:ke|kepada|untuk)\s+(\d+(?:\.\d+)?)\s*(?:orang|anak|bagian|kotak).*?(?:masing-masing|tiap)/i);
  if (divMatch) {
    const a = parseFloat(divMatch[1]);
    const b = parseFloat(divMatch[3]);
    if (b > 0) {
      const ans = a / b;
      return {
        answer: `${ans}`,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `${a} / ${b} = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 4. Chained percentage calculation: "40% dari 750 lalu ditambah 15%" or "40% × 750 + 15%" or "20% dari 500 lalu dikurangi 10%"
  const pctChainMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:dari|[×x*])\s*(\d+(?:[.,]\d+)?)\s*(?:,\s*)?(?:lalu|kemudian|terus)?\s*(ditambah|dikurangi|dijumlahkan|[+\-])\s*(\d+(?:[.,]\d+)?)\s*%/i);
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

  // 5. Simple percentage of number: "40% dari 750" or "Berapa 15% dari 200?"
  const pctSimpleMatch = clean.match(/(?:berapa\s+)?(\d+(?:[.,]\d+)?)\s*%\s*dari\s*(\d+(?:[.,]\d+)?)(?:\s*\?)?$/i);
  if (pctSimpleMatch) {
    const p = parseFloat(pctSimpleMatch[1].replace(",", "."));
    const base = parseFloat(pctSimpleMatch[2].replace(",", "."));
    const ans = (p / 100) * base;
    const formatted = Number.isInteger(ans) ? `${ans}` : `${parseFloat(ans.toFixed(4))}`;
    return {
      answer: formatted,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${p}% dari ${base} = ${formatted}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

function solveSpeedDistanceTime(text: string): MathResult | null {
  const clean = normalizeIndonesianNumbers(text).toLowerCase().trim();

  // Guard: multi-segment journeys ("lalu melaju...", multiple speeds/durations) or clock arrival ("berangkat pukul 08.00, pukul berapa sampai?")
  const allSpeeds = clean.match(/\d+(?:[.,]\d+)?\s*(?:km\/jam|km\/h|kph|kmh)/gi) || [];
  if (
    allSpeeds.length > 1 ||
    /\b(pukul|jam\s+\d{1,2}[:.]\d{2}|berangkat|tiba|sampai|istirahat|lalu\s+melaju|kemudian\s+melaju|berpapasan|menyusul)\b/i.test(
      clean
    )
  ) {
    return null;
  }

  // Guard: never coerce m/s or detik-based speeds into km/jam here
  if (/\b(?:m\/s|meter\/detik|meter\s+per\s+detik|m\/detik|detik)\b/i.test(clean)) {
    return null;
  }

  // Extract speed (v) in km/jam or km/h
  const speedMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*(?:km\/jam|km\/h|kph|kmh)/i) ||
                     clean.match(/kecepatan(?:\s+rata-rata)?\s*[:=]?\s*(\d+(?:[.,]\d+)?)(?!\s*(?:m\/s|meter|cm\/s))/i);

  // Extract duration (t) in hours and minutes
  const hrMinMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*jam\s*(?:(?:dan|,)?\s*(\d+(?:[.,]\d+)?)\s*menit)?/i);
  const minOnlyMatch = clean.match(/(?:selama|dalam|waktu)?\s*(\d+(?:[.,]\d+)?)\s*menit/i);

  let tHours: number | null = null;
  let durationDesc = "";
  if (hrMinMatch) {
    const hr = parseFloat(hrMinMatch[1].replace(",", "."));
    const min = hrMinMatch[2] ? parseFloat(hrMinMatch[2].replace(",", ".")) : 0;
    tHours = hr + min / 60;
    durationDesc = min > 0 ? `${hr} jam ${min} menit` : `${hr} jam`;
  } else if (minOnlyMatch && !clean.includes("jam")) {
    const min = parseFloat(minOnlyMatch[1].replace(",", "."));
    tHours = min / 60;
    durationDesc = `${min} menit`;
  }

  // Extract distance (s) in km
  const distExplicitMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*km\b(?!\/)/i) ||
                            clean.match(/jarak\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*km/i);

  // Case 1: Given speed (v) and time (t), calculate distance (s)
  if (speedMatch && tHours !== null && tHours > 0) {
    const v = parseFloat(speedMatch[1].replace(",", "."));
    const s = Math.round(v * tHours * 1000) / 1000;
    const sFormatted = Number.isInteger(s) ? `${s}` : `${parseFloat(s.toFixed(2))}`;
    return {
      answer: `${sFormatted} km`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Jarak = Kecepatan × Waktu = ${v} km/jam × ${durationDesc} = ${sFormatted} km`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Case 2: Given distance (s) and time (t), calculate speed (v)
  if (distExplicitMatch && tHours !== null && tHours > 0 && (clean.includes("kecepatan") || clean.includes("km/jam"))) {
    const s = parseFloat(distExplicitMatch[1].replace(",", "."));
    const v = Math.round((s / tHours) * 100) / 100;
    const vFormatted = Number.isInteger(v) ? `${v}` : `${parseFloat(v.toFixed(2))}`;
    return {
      answer: `${vFormatted} km/jam`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Kecepatan = Jarak ÷ Waktu = ${s} km ÷ ${durationDesc} = ${vFormatted} km/jam`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

export function parseIndonesianWordNumber(text: string): number | null {
  const clean = text.toLowerCase().trim().replace(/[?!.,]/g, "");
  if (/^\d+(?:\.\d+)?$/.test(clean)) return parseFloat(clean);

  const units: Record<string, number> = {
    nol: 0, kosong: 0,
    satu: 1, se: 1, dua: 2, tiga: 3, empat: 4,
    lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9,
    sepuluh: 10, sebelas: 11,
    seratus: 100, seribu: 1000,
  };

  const tokens = clean.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;

  let total = 0;
  let currentGroup = 0;
  let tempNumber = 0;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === "puluh") {
      tempNumber = (tempNumber || 1) * 10;
      currentGroup += tempNumber;
      tempNumber = 0;
    } else if (t === "belas") {
      tempNumber = (tempNumber || 1) + 10;
      currentGroup += tempNumber;
      tempNumber = 0;
    } else if (t === "ratus") {
      tempNumber = (tempNumber || 1) * 100;
      currentGroup += tempNumber;
      tempNumber = 0;
    } else if (t === "ribu") {
      currentGroup += tempNumber;
      total += (currentGroup || 1) * 1000;
      currentGroup = 0;
      tempNumber = 0;
    } else if (t === "juta") {
      currentGroup += tempNumber;
      total += (currentGroup || 1) * 1000000;
      currentGroup = 0;
      tempNumber = 0;
    } else if (t === "sepuluh") {
      currentGroup += 10;
    } else if (t === "sebelas") {
      currentGroup += 11;
    } else if (t === "seratus") {
      currentGroup += 100;
    } else if (t === "seribu") {
      currentGroup += 1000;
    } else if (units[t] !== undefined) {
      tempNumber += units[t];
    } else {
      return null;
    }
  }

  total += currentGroup + tempNumber;
  return total;
}

export function solveIndonesianWordArithmetic(text: string): MathResult | null {
  const clean = text.toLowerCase().trim().replace(/[?]/g, "");

  // Anchor with '^' so multi-operator expressions never silently evaluate only the last two operands
  const opMatch = clean.match(/^(?:berapa(?:kah)?\s+)?(?:hasil\s+(?:dari\s+)?)?(?:penjumlahan|pengurangan|perkalian|pembagian)?\s*(?:dari\s+)?([a-z\s0-9]+?)\s+(ditambah|dikurangi|dikali|dibagi|\+|\-|\*|\/)\s+([a-z\s0-9]+?)(?:\s*(?:adalah|sama\s+dengan|\=))?$/i);
  if (!opMatch) return null;

  const rawLeft = opMatch[1].replace(/^(?:berapa\s+|hasil\s+(?:dari\s+)?|penjumlahan\s+(?:dari\s+)?|pengurangan\s+(?:dari\s+)?|perkalian\s+(?:dari\s+)?|pembagian\s+(?:dari\s+)?)/i, "").trim();
  const rawOp = opMatch[2].toLowerCase();
  const rawRight = opMatch[3].trim();

  const num1 = parseIndonesianWordNumber(rawLeft);
  const num2 = parseIndonesianWordNumber(rawRight);

  if (num1 === null || num2 === null) return null;

  let ans: number;
  let opSymbol = "+";

  if (rawOp === "ditambah" || rawOp === "+") {
    ans = num1 + num2;
    opSymbol = "+";
  } else if (rawOp === "dikurangi" || rawOp === "-") {
    ans = num1 - num2;
    opSymbol = "-";
  } else if (rawOp === "dikali" || rawOp === "*") {
    ans = num1 * num2;
    opSymbol = "×";
  } else if (rawOp === "dibagi" || rawOp === "/") {
    if (num2 === 0) return null;
    ans = num1 / num2;
    opSymbol = "÷";
  } else {
    return null;
  }

  const formatted = Number.isInteger(ans) ? `${ans}` : `${parseFloat(ans.toFixed(4))}`;
  return {
    answer: formatted,
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `${num1} ${opSymbol} ${num2} = ${formatted}`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

function solveSocialArithmetic(text: string): MathResult | null {
  const clean = normalizeIndonesianNumbers(text).toLowerCase().trim();

  // 1. Perbandingan Berbalik Nilai (Pekerja & Hari / Proyek)
  // Contoh: "5 pekerja menyelesaikan pekerjaan dalam 12 hari, berapa hari jika dikerjakan 10 pekerja?"
  const socialNumCount = (clean.match(/\d+(?:\.\d+)?/g) || []).length;
  const isMultiRateProduction =
    /\b(?:menghasilkan|membuat|memproduksi|mencetak|mengisi|barang|produk|unit|kue|roti|halaman|soal|baju|sepatu|potong)\b/i.test(clean);
  if (
    socialNumCount === 3 &&
    !isMultiRateProduction &&
    !/\b(tambahan\s+pekerja|pekerja\s+tambahan|ditambah\s+\d+\s+(?:orang\s+)?pekerja)\b/.test(clean)
  ) {
    const workerNoun = "(?:orang\\s+)?(?:pekerja|buruh|tukang|kuli|karyawan|pegawai|orang)";
    const workerMatch =
      clean.match(
        new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${workerNoun}[\\s\\S]{0,85}?(\\d+(?:\\.\\d+)?)\\s*(hari|jam|menit|minggu)[\\s\\S]{0,95}?(\\d+(?:\\.\\d+)?)\\s*${workerNoun}`, "i")
      ) ||
      clean.match(
        new RegExp(`(?:suatu\\s+)?pekerjaan[\\s\\S]{0,40}?(?:selesai|dalam)\\s*(\\d+(?:\\.\\d+)?)\\s*(hari|jam|menit|minggu)[\\s\\S]{0,30}?(?:oleh|dengan)\\s*(\\d+(?:\\.\\d+)?)\\s*${workerNoun}[\\s\\S]{0,95}?(\\d+(?:\\.\\d+)?)\\s*${workerNoun}`, "i")
      );
    if (workerMatch) {
      const isTimeFirst = /^(?:suatu\s+)?pekerjaan/i.test(workerMatch[0]);
      const p1 = parseFloat(isTimeFirst ? workerMatch[3] : workerMatch[1]);
      const h1 = parseFloat(isTimeFirst ? workerMatch[1] : workerMatch[2]);
      const unit = (isTimeFirst ? workerMatch[2] : workerMatch[3]).toLowerCase();
      const p2 = parseFloat(workerMatch[4]);
      if (p1 > 0 && h1 > 0 && p2 > 0) {
        const h2 = (p1 * h1) / p2;
        const formattedH2 = Number.isInteger(h2) ? `${h2}` : String(parseFloat(h2.toFixed(2)));
        return {
          answer: `${formattedH2} ${unit}`,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Perbandingan berbalik nilai: (${p1} pekerja × ${h1} ${unit}) ÷ ${p2} pekerja = ${formattedH2} ${unit}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // 2. Bruto, Netto, dan Tara
  // Contoh: "Bruto 50 kg dan tara 2%, berapa netto?"
  const brutoNettoMatch = clean.match(/bruto\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(?:kg|gram).*?tara\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%/i) ||
                          clean.match(/tara\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%.*?bruto\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(?:kg|gram)/i);
  if (brutoNettoMatch && (clean.includes("netto") || clean.includes("bersih"))) {
    let bruto: number, taraPct: number;
    if (clean.indexOf("bruto") < clean.indexOf("tara")) {
      bruto = parseFloat(brutoNettoMatch[1]);
      taraPct = parseFloat(brutoNettoMatch[2]);
    } else {
      taraPct = parseFloat(brutoNettoMatch[1]);
      bruto = parseFloat(brutoNettoMatch[2]);
    }
    const taraBerat = (taraPct / 100) * bruto;
    const netto = bruto - taraBerat;
    return {
      answer: `${netto} kg`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Tara = ${taraPct}% × ${bruto} kg = ${taraBerat} kg. Netto = Bruto - Tara = ${bruto} - ${taraBerat} = ${netto} kg.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 3. Extract base price / modal / tabungan
  const rawText = text.trim();
  const rawPriceMatch = rawText.match(/(?:seharga|membeli.*?seharga)\s*(?:sebesar)?\s*(?:rp\.?|rupiah)?\s*(\d{1,3}(?:\.\d{3})+|\d+)(?!\s*[%])/i) ||
                        rawText.match(/(?:modal|harga(?:\s+beli)?|tabungan|menabung|meminjam|pinjaman)\s*(?:sebesar)?\s*(?:rp\.?|rupiah)?\s*(\d{1,3}(?:\.\d{3})+|\d+)(?!\s*[%])/i) ||
                        rawText.match(/(?:rp\.?)\s*(\d{1,3}(?:\.\d{3})+|\d+)(?!\s*[%])/i);
  let hargaAwal = rawPriceMatch ? parseFloat(rawPriceMatch[1].replace(/\./g, "").replace(",", ".")) : NaN;

  if (isNaN(hargaAwal)) {
    const cleanPriceMatch = clean.match(/(?:seharga|membeli.*?seharga)\s*(?:sebesar)?\s*(?:rp\.?|rupiah)?\s*(\d+(?:[.,]\d+)?)(?!\s*[%])/i) ||
                            clean.match(/(?:modal|harga(?:\s+beli)?|tabungan|menabung|meminjam|pinjaman)\s*(?:sebesar)?\s*(?:rp\.?|rupiah)?\s*(\d+(?:[.,]\d+)?)(?!\s*[%])/i) ||
                            clean.match(/(?:rp\.?)\s*(\d+(?:[.,]\d+)?)(?!\s*[%])/i) ||
                            clean.match(/^(\d+)\s*(?:diskon|potongan|rabat|,)/i) ||
                            clean.match(/(\d+)\s*(?:diskon|potongan|rabat)/i);
    if (cleanPriceMatch) {
      hargaAwal = parseFloat(cleanPriceMatch[1].replace(/\./g, "").replace(",", "."));
    }
  }
  if (isNaN(hargaAwal) || hargaAwal <= 0) return null;

  // Determine formatting prefix preference: e.g. "Rp1.250.000" -> "Rp" vs "Rp 1.250.000" -> "Rp "
  const hasRpPrefixWithoutSpace = /rp\d/i.test(rawText);
  const formatRp = (val: number) => {
    const formatted = Math.round(val).toLocaleString("id-ID");
    return hasRpPrefixWithoutSpace ? `Rp${formatted}` : `Rp ${formatted}`;
  };

  // Extract percentages
  const discountPercentages: number[] = [];
  const pctRegex = /(\d+(?:[.,]\d+)?)\s*%/g;
  let m: RegExpExecArray | null;
  while ((m = pctRegex.exec(clean)) !== null) {
    const val = parseFloat(m[1].replace(",", "."));
    if (!isNaN(val) && val > 0 && val <= 100) {
      discountPercentages.push(val);
    }
  }

  // 4. Bunga Tunggal Bank (Simple Interest)
  // Contoh: "Menabung Rp 2.000.000 bunga 6% per tahun selama 10 bulan, berapa total tabungan?"
  const bulanMatch = clean.match(/(\d+)\s*bulan/i);
  const tahunMatch = clean.match(/(\d+)\s*tahun/i);
  const isBunga = clean.includes("bunga") || clean.includes("tabungan") || clean.includes("pinjaman");
  if (isBunga && discountPercentages.length >= 1 && (bulanMatch || tahunMatch)) {
    const bungaPct = discountPercentages[0];
    const isMajemuk = /\bmajemuk\b/.test(clean);
    // Majemuk per bulan tanpa frekuensi kapitalisasi eksplisit: tolak, jangan
    // pakai rumus tunggal diam-diam.
    if (isMajemuk && bulanMatch && !tahunMatch) return null;
    const durasiTahun = bulanMatch && !tahunMatch ? parseInt(bulanMatch[1]) / 12 : parseInt(tahunMatch![1]);
    const totalAkhir = isMajemuk
      ? Math.round(hargaAwal * Math.pow(1 + bungaPct / 100, durasiTahun))
      : Math.round(hargaAwal + hargaAwal * (bungaPct / 100) * durasiTahun);
    const nilaiBunga = totalAkhir - Math.round(hargaAwal);
    const asksInterestOnly = /\b(?:besar|jumlah)\s+bunga(?:nya)?\b/.test(clean) || /\bbunganya\s+(?:adalah\s+)?berapa\b/.test(clean) || /\bberapa(?:kah)?\s+(?:besar\s+)?bunga(?:nya)?\b/.test(clean) || /\bbunga(?:nya)?\s+(?:yang\s+)?(?:diperoleh|didapat|diterima)\b/.test(clean);
    const asksFinalTotal = !asksInterestOnly && /\b(?:total|jumlah(?:nya|\s+uang|\s+akhir)?|seluruhnya|akhir(?:nya)?|tabungan(?:nya)?|modal(?:nya)?\s+setelah|setelah\s+\d+\s+(?:tahun|bulan))\b/.test(clean);

    if (asksFinalTotal) {
      return {
        answer: formatRp(totalAkhir),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: isMajemuk ? `Jumlah akhir bunga majemuk = Rp ${hargaAwal.toLocaleString("id-ID")} × (1 + ${bungaPct}%)^${durasiTahun} = Rp ${totalAkhir.toLocaleString("id-ID")}.` : `Bunga = Rp ${hargaAwal.toLocaleString("id-ID")} × ${bungaPct}% × ${durasiTahun * 12} bulan / 12 = Rp ${nilaiBunga.toLocaleString("id-ID")}. Total tabungan akhir = Rp ${totalAkhir.toLocaleString("id-ID")}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    } else {
      return {
        answer: formatRp(nilaiBunga),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: isMajemuk ? `Besar bunga majemuk = jumlah akhir Rp ${totalAkhir.toLocaleString("id-ID")} − modal Rp ${hargaAwal.toLocaleString("id-ID")} = Rp ${nilaiBunga.toLocaleString("id-ID")}.` : `Besar bunga = Rp ${hargaAwal.toLocaleString("id-ID")} × ${bungaPct}% × ${durasiTahun * 12} bulan / 12 = Rp ${nilaiBunga.toLocaleString("id-ID")}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 5. Untung / Keuntungan (Profit)
  // Contoh: "Pedagang membeli barang Rp 100.000 ingin untung 20%, berapa harga jual?"
  const isUntung = clean.includes("untung") || clean.includes("laba") || clean.includes("profit");
  if (isUntung && discountPercentages.length === 1 && (clean.includes("harga jual") || clean.includes("dijual"))) {
    const untungPct = discountPercentages[0];
    const nilaiUntung = (untungPct / 100) * hargaAwal;
    const hargaJual = hargaAwal + nilaiUntung;
    return {
      answer: formatRp(hargaJual),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Modal = Rp ${hargaAwal.toLocaleString("id-ID")}. Keuntungan ${untungPct}% = Rp ${nilaiUntung.toLocaleString("id-ID")}. Harga jual = Rp ${hargaJual.toLocaleString("id-ID")}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 6. Rugi (Loss)
  // Contoh: "Barang dibeli Rp 80.000 dijual rugi 15%, berapa harga jual?"
  const isRugi = clean.includes("rugi") || clean.includes("kerugian");
  if (isRugi && discountPercentages.length === 1 && (clean.includes("harga jual") || clean.includes("dijual"))) {
    const rugiPct = discountPercentages[0];
    const nilaiRugi = (rugiPct / 100) * hargaAwal;
    const hargaJual = hargaAwal - nilaiRugi;
    return {
      answer: formatRp(hargaJual),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Modal = Rp ${hargaAwal.toLocaleString("id-ID")}. Kerugian ${rugiPct}% = Rp ${nilaiRugi.toLocaleString("id-ID")}. Harga jual = Rp ${hargaJual.toLocaleString("id-ID")}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 7. Sequential / Chained Compound discount: e.g. "Rp1.250.000 diskon 20%, kemudian 15%", "diskon 20% lalu 15%"
  const isDiscountContext = clean.includes("diskon") || clean.includes("potongan") || clean.includes("rabat");
  if (discountPercentages.length >= 2 && isDiscountContext) {
    let current = hargaAwal;
    const steps: string[] = [];
    for (let i = 0; i < discountPercentages.length; i++) {
      const p = discountPercentages[i];
      const prev = current;
      current = current * (1 - p / 100);
      steps.push(`Diskon ke-${i + 1} ${p}%: Rp ${prev.toLocaleString("id-ID")} → Rp ${Math.round(current).toLocaleString("id-ID")}`);
    }
    const finalAmount = Math.round(current);
    return {
      answer: formatRp(finalAmount),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Harga awal = Rp ${hargaAwal.toLocaleString("id-ID")}. ${steps.join(". ")}. Hasil akhir = Rp ${finalAmount.toLocaleString("id-ID")}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 8. Diskon Tunggal (with reverse-discount guard so "harga setelah diskon adalah Rp X, berapa harga awalnya?" never subtracts again!)
  if (discountPercentages.length === 1 && isDiscountContext) {
    const diskonPersen = discountPercentages[0];
    const asksOriginalPrice =
      /\b(?:berapa(?:kah)?|tentukan|hitung(?:lah)?|carilah|cari|mencari|besar(?:nya)?)\s+(?:harga\s+awal(?:nya)?|harga\s+sebelum\s+diskon|harga\s+asli(?:nya)?|harga\s+mula-?mula|harga\s+semula|harga\s+sebelum\s+didiskon)\b/i.test(
        clean
      ) &&
      !/\b(?:harus\s+dibayar|yang\s+dibayar|harga\s+akhir|harga\s+setelah\s+diskon|bayar(?:nya)?)\b/i.test(
        clean
      );
    if (asksOriginalPrice) {
      if (diskonPersen > 0 && diskonPersen < 100) {
        const hargaAsli = Math.round(hargaAwal / (1 - diskonPersen / 100));
        return {
          answer: formatRp(hargaAsli),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Harga awal sebelum diskon ${diskonPersen}% = Rp ${hargaAwal.toLocaleString("id-ID")} ÷ ${1 - diskonPersen / 100} = Rp ${hargaAsli.toLocaleString("id-ID")}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      return null;
    }

    const potongan = (diskonPersen / 100) * hargaAwal;
    const hargaAkhir = hargaAwal - potongan;
    const asksFinalPrice = /\b(?:harga\s+akhir(?:nya)?|harga\s+setelah(?:nya)?|harus\s+dibayar|bayar)\b/i.test(clean);
    if (!asksFinalPrice && (clean.includes("berapa potongan") || clean.includes("besar potongan") || clean.includes("berapa diskon") || clean.includes("besar diskon"))) {
      return {
        answer: formatRp(potongan),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Besar diskon ${diskonPersen}% dari Rp ${hargaAwal.toLocaleString("id-ID")} = Rp ${potongan.toLocaleString("id-ID")}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    return {
      answer: formatRp(hargaAkhir),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Harga akhir setelah diskon ${diskonPersen}% = Rp ${hargaAkhir.toLocaleString("id-ID")}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// 14b. Shopping & Change Arithmetic (Kembalian Belanja)
export function solveShoppingChange(text: string): MathResult | null {
  const norm = text.toLowerCase().trim();
  if (!norm.includes("kembalian") && !norm.includes("uang kembali") && !norm.includes("sisa uang")) return null;

  // Pay amount (supports "membayar dengan 50.000", "membayar uang 100.000", "bayar Rp 50.000")
  const payMatch = norm.match(/(?:membayar|bayar)\s+(?:dengan\s+(?:uang\s+)?|uang\s+)?(?:rp\.?\s*)?([0-9\.]+)/);
  if (!payMatch) return null;
  const pay = parseInt(payMatch[1].replace(/[^0-9]/g, ""), 10);
  if (isNaN(pay) || pay <= 0) return null;

  // Find item purchases: '<qty> <unit>? <item> [seharga|@|dengan harga] <price>'
  const itemRegex = /(\d+)\s*(?:kg|kilo|gram|gr|liter|ltr|buah|biji|bungkus|botol|kaleng|pack|pcs|item|kotak|lembar|porsi|pasang)?\s+([a-zA-Z]+(?:\s+[a-zA-Z]+)*?)\s*(?:seharga|@|dengan\s+harga)\s*(?:rp\.?\s*)?([0-9\.]+)(?:\s+per\s*(?:kg|kilo|gram|liter|buah|biji|bungkus|botol|kaleng|pack|pcs|item|kotak|satuan))?/g;
  const items = [...norm.matchAll(itemRegex)];
  if (items.length === 0) return null;

  let totalCost = 0;
  const details: string[] = [];
  for (const it of items) {
    const qty = parseInt(it[1], 10);
    const name = it[2];
    const unitPrice = parseInt(it[3].replace(/[^0-9]/g, ""), 10);
    const subtotal = qty * unitPrice;
    totalCost += subtotal;
    details.push(`${qty} ${name} @ Rp ${unitPrice.toLocaleString("id-ID")} = Rp ${subtotal.toLocaleString("id-ID")}`);
  }

  const change = pay - totalCost;
  if (change < 0) return null;

  return {
    answer: change.toLocaleString("id-ID"),
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `Total belanja: ${details.join(", ")} (Total Rp ${totalCost.toLocaleString("id-ID")}). Pembayaran Rp ${pay.toLocaleString("id-ID")}, kembalian = Rp ${change.toLocaleString("id-ID")}.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

// 14c. Age Ratio & Future Year Equations (Soal Persamaan Umur)
export function solveAgeProblem(text: string): MathResult | null {
  const norm = text.toLowerCase().trim();
  if (!norm.includes("umur") && !norm.includes("usia")) return null;

  // Supports "umur ayah 40 tahun, anak 10 tahun", "usia kakak 24 tahun, usia
  // adik 6 tahun", and "Ibu berusia 40 tahun dan anaknya 10 tahun" (subject
  // before berusia/berumur; possessive "-nya" is not part of the name).
  const ageRegex = /(?:(?:umur|usia)\s+([a-zA-Z]+)|([a-zA-Z]+)\s+(?:berusia|berumur)|([a-zA-Z]+))\s*(?:sekarang|saat\s+ini)?\s*(?:adalah\s+)?(\d+)\s*tahun/g;
  const cleanAgeName = (raw: string) => raw.replace(/nya$/i, "");
  const matches = [...norm.matchAll(ageRegex)].filter(
    (m) => !["berusia", "berumur", "umur", "usia", "tahun", "dan", "sekarang"].includes(cleanAgeName(m[1] || m[2] || m[3] || ""))
  );
  if (matches.length >= 2) {
    const p1 = cleanAgeName(matches[0][1] || matches[0][2] || matches[0][3]);
    const a1 = parseInt(matches[0][4], 10);
    const p2 = cleanAgeName(matches[1][1] || matches[1][2] || matches[1][3]);
    const a2 = parseInt(matches[1][4], 10);

    // "menjadi" is optional: "...berapa tahun lagi usia ayah tepat dua kali usia anaknya?"
    const multMatch = norm.match(/(?:berapa\s+tahun\s+lagi(?:kah)?|kapan|dalam\s+berapa\s+tahun)\s+(?:umur|usia)?\s*[a-zA-Z]*\s*(?:akan\s+)?(?:menjadi\s*)?(?:tepat\s+)?([a-zA-Z0-9]+)\s+kali/);
    if (multMatch) {
      const multWord = multMatch[1];
      const wordMap: Record<string, number> = { dua: 2, "2": 2, tiga: 3, "3": 3, empat: 4, "4": 4, lima: 5, "5": 5 };
      const m = wordMap[multWord] || parseInt(multWord, 10);
      if (m && m > 1) {
        // a1 + x = m * (a2 + x) => a1 - m*a2 = (m - 1)*x => x = (a1 - m*a2)/(m - 1)
        const x = (a1 - m * a2) / (m - 1);
        if (x >= 0 && Number.isInteger(x)) {
          return {
            answer: `${x} tahun`,
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Umur ${p1} sekarang ${a1} tahun, umur ${p2} ${a2} tahun. Dalam ${x} tahun lagi: umur ${p1} menjadi ${a1 + x} tahun dan ${p2} menjadi ${a2 + x} tahun (${a1 + x} = ${m} × ${a2 + x}).`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
    }
  }

  // Ratio-sum / ratio-diff pattern:
  // "Umur Budi 2 kali umur Andi. Jika jumlah umur mereka 36 tahun, berapa umur Budi?"
  const ratioMatch = norm.match(
    /(?:umur|usia)\s+([a-z]+)\s+(\d+|dua|tiga|empat|lima)\s+kali\s+(?:umur|usia)\s+([a-z]+)/i
  );
  const sumOrDiffMatch = norm.match(
    /(jumlah|selisih)\s+(?:umur|usia)\s+(?:mereka|keduanya)(?:\s+adalah|\s+sekarang)?\s+(\d+)\s*tahun/i
  );
  const askAgeMatch = norm.match(/berapa(?:kah)?\s+(?:umur|usia)\s+([a-z]+)/i);
  if (ratioMatch && sumOrDiffMatch && askAgeMatch) {
    const wordMap: Record<string, number> = { dua: 2, tiga: 3, empat: 4, lima: 5 };
    const p1 = ratioMatch[1].toLowerCase();
    const mult = wordMap[ratioMatch[2].toLowerCase()] ?? parseInt(ratioMatch[2], 10);
    const p2 = ratioMatch[3].toLowerCase();
    const isDiff = sumOrDiffMatch[1].toLowerCase() === "selisih";
    const total = parseInt(sumOrDiffMatch[2], 10);
    const target = askAgeMatch[1].toLowerCase();
    const denom = isDiff ? mult - 1 : mult + 1;
    if (mult > 1 && denom > 0 && total > 0 && total % denom === 0) {
      const age2 = total / denom;
      const age1 = age2 * mult;
      const displayTarget = target === p1 ? p1 : target === p2 ? p2 : null;
      if (displayTarget) {
        const resultAge = displayTarget === p1 ? age1 : age2;
        const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
        return {
          answer: `${resultAge} tahun`,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Misalkan umur ${cap(p2)} = x, maka umur ${cap(p1)} = ${mult}x. ${isDiff ? `${mult}x - x` : `${mult}x + x`} = ${total} ⇒ x = ${age2}. Jadi umur ${cap(p1)} = ${age1} tahun dan umur ${cap(p2)} = ${age2} tahun.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }
  return null;
}

// 14d. Animal Legs Arithmetic (Perhitungan Jumlah Kaki Hewan)
export function solveAnimalLegs(text: string): MathResult | null {
  const norm = text.toLowerCase().trim();
  if (!norm.includes("kaki")) return null;

  const LEG_MAP: Record<string, number> = {
    ayam: 2, bebek: 2, burung: 2, angsa: 2, unggas: 2, pinguin: 2, manusia: 2,
    sapi: 4, kambing: 4, kerbau: 4, kuda: 4, kucing: 4, anjing: 4, domba: 4,
    gajah: 4, harimau: 4, singa: 4, rusa: 4, kelinci: 4, banteng: 4, unta: 4,
    katak: 4, kodok: 4, komodo: 4, jerapah: 4, buaya: 4, zebra: 4, babi: 4,
    laba: 8, "laba-laba": 8, kalajengking: 8, kepiting: 10,
    semut: 6, serangga: 6, lebah: 6, nyamuk: 6, lalat: 6, belalang: 6, "kupu-kupu": 6,
    ikan: 0, ular: 0, belut: 0,
  };

  const itemRegex = /(\d+)\s*(?:ekor)?\s+([a-zA-Z\-]+)/g;
  const matches = [...norm.matchAll(itemRegex)];
  const found: Array<{ qty: number; animal: string; legsPerAnimal: number; totalLegs: number }> = [];
  for (const m of matches) {
    const qty = parseInt(m[1], 10);
    const animal = m[2];
    if (LEG_MAP[animal] !== undefined) {
      found.push({ qty, animal, legsPerAnimal: LEG_MAP[animal], totalLegs: qty * LEG_MAP[animal] });
    }
  }

  if (found.length >= 2 && (norm.includes("jumlah") || norm.includes("total") || norm.includes("seluruh") || norm.includes("banyak kaki") || norm.includes("berapa kaki"))) {
    const total = found.reduce((acc, curr) => acc + curr.totalLegs, 0);
    const details = found.map((f) => `${f.qty} ${f.animal} (${f.qty}×${f.legsPerAnimal}=${f.totalLegs})`).join(" + ");
    return {
      answer: `${total} kaki`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Perhitungan jumlah kaki: ${details} = ${total} kaki.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  return null;
}

function solveMathConstants(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  if (/(?:nilai|angka)\s+(?:dari\s+)?(?:pi|\u03c0)\b/i.test(clean) || clean === "pi" || clean === "π") {
    return {
      answer: "3.14159 atau 22/7",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Pi (π) adalah konstanta rasio keliling lingkaran terhadap diameternya.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  if (/(?:nilai|angka)\s+(?:dari\s+)?(?:bilangan\s+)?euler\b/i.test(clean)) {
    return {
      answer: "2.71828",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Bilangan Euler (e) adalah basis logaritma natural bernilai sekitar 2.71828.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// ============================================================================
// 16. PHYSICS & UNIT CONVERSIONS (Kecepatan, Massa Jenis, Gaya, Energi, Ohm, Suhu)
// ============================================================================

function solvePhysicsAndUnits(text: string): MathResult | null {
  const clean = normalizeIndonesianNumbers(text).toLowerCase().trim();

  // 1. Kecepatan: km/jam ke m/s
  const kmhToMs = clean.match(/(\d+(?:[\.,]\d+)?)\s*(?:km\/jam|km\/h).*?(?:m\/s|meter\/detik)/i);
  if (kmhToMs) {
    const vKmh = parseFloat(kmhToMs[1].replace(",", "."));
    const vMs = Math.round((vKmh / 3.6) * 100) / 100;
    return {
      answer: `${vMs} m/s`,
      category: "FISIKA",
      confidence: 1,
      explanation: `${vKmh} km/jam = ${vKmh} / 3.6 = ${vMs} m/s`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2. Kecepatan: m/s ke km/jam
  const msToKmh = clean.match(/(\d+(?:[\.,]\d+)?)\s*(?:m\/s|meter\/detik).*?(?:km\/jam|km\/h)/i);
  if (msToKmh) {
    const vMs = parseFloat(msToKmh[1].replace(",", "."));
    const vKmh = Math.round((vMs * 3.6) * 100) / 100;
    return {
      answer: `${vKmh} km/jam`,
      category: "FISIKA",
      confidence: 1,
      explanation: `${vMs} m/s = ${vMs} * 3.6 = ${vKmh} km/jam`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 3. Massa Jenis (rho = m / V)
  const rhoMatch = clean.match(/massa\s+(\d+(?:\.\d+)?)\s*(gram|g|kg).*volume\s+(\d+(?:\.\d+)?)\s*(cm3|cm\^3|m3|m\^3|ml|liter).*massa\s+jenis/i) ||
                   clean.match(/massa\s+jenis.*massa\s+(\d+(?:\.\d+)?)\s*(gram|g|kg).*volume\s+(\d+(?:\.\d+)?)\s*(cm3|cm\^3|m3|m\^3|ml|liter)/i);
  if (rhoMatch) {
    const m = parseFloat(rhoMatch[1]);
    const mUnit = rhoMatch[2];
    const v = parseFloat(rhoMatch[3]);
    const vUnit = rhoMatch[4];
    if (v > 0) {
      const rho = Math.round((m / v) * 100) / 100;
      const unitOut = (mUnit.startsWith("k") && vUnit.includes("m3")) ? "kg/m³" : "g/cm³";
      return {
        answer: `${rho} ${unitOut}`,
        category: "FISIKA",
        confidence: 1,
        explanation: `ρ = m / V = ${m} / ${v} = ${rho} ${unitOut}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 3a. Konversi Satuan Massa Jenis (g/cm³ ke kg/m³ atau Satuan Internasional)
  // Contoh: "Massa jenis suatu zat cair adalah 0,8 g/cm³. Jika dinyatakan dalam satuan Internasional (kg/m³), berapakah..."
  const rhoConvToSI = clean.match(/(\d+(?:[\.,]\d+)?)\s*(?:g\/cm3|g\/cm\^3|g\/cm³).*?(?:kg\/m3|kg\/m\^3|kg\/m³|satuan\s+internasional|si\b)/i);
  if (rhoConvToSI) {
    const val = parseFloat(rhoConvToSI[1].replace(",", "."));
    const ans = Math.round(val * 1000 * 100) / 100;
    return {
      answer: `${ans} kg/m³`,
      category: "FISIKA",
      confidence: 1,
      explanation: `${val} g/cm³ = ${val} × 1.000 = ${ans} kg/m³`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 3b. Konversi Satuan Massa Jenis (kg/m³ ke g/cm³ atau CGS)
  const rhoConvToCGS = clean.match(/(\d+(?:[\.,]\d+)?)\s*(?:kg\/m3|kg\/m\^3|kg\/m³).*?(?:g\/cm3|g\/cm\^3|g\/cm³|cgs\b)/i);
  if (rhoConvToCGS) {
    const val = parseFloat(rhoConvToCGS[1].replace(",", "."));
    const ans = Math.round((val / 1000) * 10000) / 10000;
    return {
      answer: `${ans} g/cm³`,
      category: "FISIKA",
      confidence: 1,
      explanation: `${val} kg/m³ = ${val} / 1.000 = ${ans} g/cm³`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 4. Hukum II Newton (F = m * a)
  const gayaMatch = clean.match(/(?:gaya|f\s*=).*massa\s+(\d+(?:\.\d+)?)\s*kg.*percepatan\s+(\d+(?:\.\d+)?)\s*(?:m\/s2|m\/s\^2)/i) ||
                    clean.match(/massa\s+(\d+(?:\.\d+)?)\s*kg.*percepatan\s+(\d+(?:\.\d+)?)\s*(?:m\/s2|m\/s\^2).*(?:berapa\s+)?gaya/i);
  if (gayaMatch) {
    const m = parseFloat(gayaMatch[1]);
    const a = parseFloat(gayaMatch[2]);
    const f = Math.round(m * a * 100) / 100;
    return {
      answer: `${f} N`,
      category: "FISIKA",
      confidence: 1,
      explanation: `F = m * a = ${m} * ${a} = ${f} Newton (N)`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 5. Energi Kinetik (Ek = 1/2 * m * v^2)
  const ekMatch = clean.match(/energi\s+kinetik.*massa\s+(\d+(?:\.\d+)?)\s*kg.*kecepatan\s+(\d+(?:\.\d+)?)\s*m\/s/i) ||
                  clean.match(/massa\s+(\d+(?:\.\d+)?)\s*kg.*kecepatan\s+(\d+(?:\.\d+)?)\s*m\/s.*energi\s+kinetik/i);
  if (ekMatch) {
    const m = parseFloat(ekMatch[1]);
    const v = parseFloat(ekMatch[2]);
    const ek = 0.5 * m * v * v;
    return {
      answer: `${ek} J`,
      category: "FISIKA",
      confidence: 1,
      explanation: `Ek = 1/2 * m * v² = 0.5 * ${m} * ${v}² = ${ek} Joule (J)`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 6. Energi Potensial (Ep = m * g * h)
  const epMatch = clean.match(/energi\s+potensial.*massa\s+(\d+(?:\.\d+)?)\s*kg.*ketinggian\s+(\d+(?:\.\d+)?)\s*m/i) ||
                  clean.match(/massa\s+(\d+(?:\.\d+)?)\s*kg.*ketinggian\s+(\d+(?:\.\d+)?)\s*m.*energi\s+potensial/i);
  if (epMatch) {
    const m = parseFloat(epMatch[1]);
    const h = parseFloat(epMatch[2]);
    const gExplicit = clean.match(/\b(?:g|gravitasi)\s*(?:=|:)?\s*(\d+(?:\.\d+)?)\s*(?:m\/s|$|\s|,|\))/i);
    const g = gExplicit ? parseFloat(gExplicit[1]) : 10;
    const ep = Math.round(m * g * h * 1000) / 1000;
    return {
      answer: `${ep} J`,
      category: "FISIKA",
      confidence: 1,
      explanation: `Ep = m * g * h = ${m} * ${g} * ${h} = ${ep} Joule (J)`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 7. Hukum Ohm (V = I * R, I = V / R, R = V / I)
  const teganganMatch = clean.match(/(?:tegangan|beda\s+potensial|voltase).*arus\s+(\d+(?:\.\d+)?)\s*a(?:mpere)?.*hambatan\s+(\d+(?:\.\d+)?)\s*ohm/i);
  if (teganganMatch) {
    const i = parseFloat(teganganMatch[1]);
    const r = parseFloat(teganganMatch[2]);
    const v = Math.round(i * r * 100) / 100;
    return {
      answer: `${v} V`,
      category: "FISIKA",
      confidence: 1,
      explanation: `V = I * R = ${i} * ${r} = ${v} Volt (V)`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const arusMatch = clean.match(/(?:kuat\s+arus|arus).*tegangan\s+(\d+(?:\.\d+)?)\s*v(?:olt)?.*hambatan\s+(\d+(?:\.\d+)?)\s*ohm/i);
  if (arusMatch) {
    const v = parseFloat(arusMatch[1]);
    const r = parseFloat(arusMatch[2]);
    if (r > 0) {
      const i = Math.round((v / r) * 100) / 100;
      return {
        answer: `${i} A`,
        category: "FISIKA",
        confidence: 1,
        explanation: `I = V / R = ${v} / ${r} = ${i} Ampere (A)`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const hambatanMatch = clean.match(/hambatan.*tegangan\s+(\d+(?:\.\d+)?)\s*v(?:olt)?.*(?:arus|kuat\s+arus)\s+(\d+(?:\.\d+)?)\s*a(?:mpere)?/i);
  if (hambatanMatch) {
    const v = parseFloat(hambatanMatch[1]);
    const i = parseFloat(hambatanMatch[2]);
    if (i > 0) {
      const r = Math.round((v / i) * 100) / 100;
      return {
        answer: `${r} Ohm`,
        category: "FISIKA",
        confidence: 1,
        explanation: `R = V / I = ${v} / ${i} = ${r} Ohm (Ω)`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 8. Konversi Suhu (hanya untuk konversi 1 nilai suhu, dukung tanda negatif)
  const isTempDelta = /\b(?:selisih|kenaikan|penurunan|perubahan|menjadi|ditambah|dikurangi|kalor|kalori|kkal|kcal|joule|kj|energi\s+panas|dipanaskan|didinginkan|memanaskan|mendinginkan|massa|gram|kilogram|\bkg\b|kalor\s+jenis|lebur|uap|mendidih|mencair|membeku|menguap|dari\s+-?\d)\b|kal\/|kcal\/|j\/(?:kg|g)/i.test(clean);
  const tempNumTokens = clean.match(/-?\d+(?:\.\d+)?/g);
  if (!isTempDelta && tempNumTokens && tempNumTokens.length === 1) {
    const conn = "(?:ke|dalam(?:\\s+skala)?|berapa(?:\\s+derajat)?|sama\\s+dengan|setara\\s+dengan|=|adalah|diubah\\s+ke|dikonversi\\s+ke)";
    const cToF = clean.match(new RegExp(`(?:^|\\s)(-?\\d+(?:\\.\\d+)?)\\s*(?:°|derajat\\s+)?c(?:el[sc]ius)?(?![a-z/])\\s*${conn}\\s*(?:berapa\\s+)?(?:°|derajat\\s+)?f(?:ahrenheit)?\\b`, "i"));
    if (cToF) {
      const c = parseFloat(cToF[1]);
      const f = Math.round(((9 / 5) * c + 32) * 100) / 100;
      return {
        answer: `${f}°F`,
        category: "FISIKA",
        confidence: 1,
        explanation: `${c}°C = (9/5 * ${c}) + 32 = ${f}°F`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    const cToR = clean.match(new RegExp(`(?:^|\\s)(-?\\d+(?:\\.\\d+)?)\\s*(?:°|derajat\\s+)?c(?:el[sc]ius)?(?![a-z/])\\s*${conn}\\s*(?:berapa\\s+)?(?:°|derajat\\s+)?r(?:eamur)?\\b`, "i"));
    if (cToR) {
      const c = parseFloat(cToR[1]);
      const r = Math.round(((4 / 5) * c) * 100) / 100;
      return {
        answer: `${r}°R`,
        category: "FISIKA",
        confidence: 1,
        explanation: `${c}°C = 4/5 * ${c} = ${r}°R`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    const cToK = clean.match(new RegExp(`(?:^|\\s)(-?\\d+(?:\\.\\d+)?)\\s*(?:°|derajat\\s+)?c(?:el[sc]ius)?(?![a-z/])\\s*${conn}\\s*(?:berapa\\s+)?(?:°|derajat\\s+)?k(?:elvin)?\\b`, "i"));
    if (cToK) {
      const c = parseFloat(cToK[1]);
      const k = Math.round((c + 273) * 100) / 100;
      return {
        answer: `${k} K`,
        category: "FISIKA",
        confidence: 1,
        explanation: `${c}°C = ${c} + 273 = ${k} K`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    const fToC = clean.match(new RegExp(`(?:^|\\s)(-?\\d+(?:\\.\\d+)?)\\s*(?:°|derajat\\s+)?f(?:ahrenheit)?(?![a-z/])\\s*${conn}\\s*(?:berapa\\s+)?(?:°|derajat\\s+)?c(?:el[sc]ius)?\\b`, "i"));
    if (fToC) {
      const f = parseFloat(fToC[1]);
      const c = Math.round(((5 / 9) * (f - 32)) * 100) / 100;
      return {
        answer: `${c}°C`,
        category: "FISIKA",
        confidence: 1,
        explanation: `${f}°F = 5/9 * (${f} - 32) = ${c}°C`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 9. Usaha (W = F * s)
  const usahaMatch = clean.match(/(?:usaha|w\s*=).*gaya\s+(\d+(?:\.\d+)?)\s*n(?:ewton)?.*(?:jarak|perpindahan|sejauh)\s+(\d+(?:\.\d+)?)\s*m/i) ||
                     clean.match(/gaya\s+(\d+(?:\.\d+)?)\s*n(?:ewton)?.*(?:jarak|perpindahan|sejauh)\s+(\d+(?:\.\d+)?)\s*m.*(?:usaha|w\b)/i);
  if (usahaMatch) {
    const f = parseFloat(usahaMatch[1]);
    const s = parseFloat(usahaMatch[2]);
    const w = Math.round(f * s * 100) / 100;
    return {
      answer: `${w} J`,
      category: "FISIKA",
      confidence: 1,
      explanation: `W = F * s = ${f} N * ${s} m = ${w} Joule (J)`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 10. Tekanan (P = F / A)
  const tekananMatch = clean.match(/(?:tekanan|p\s*=).*gaya\s+(\d+(?:\.\d+)?)\s*n(?:ewton)?.*(?:luas|penampang)\s+(\d+(?:\.\d+)?)\s*(?:m2|m\^2|m²)/i) ||
                       clean.match(/gaya\s+(\d+(?:\.\d+)?)\s*n(?:ewton)?.*(?:luas|penampang)\s+(\d+(?:\.\d+)?)\s*(?:m2|m\^2|m²).*(?:berapa\s+)?tekanan/i);
  if (tekananMatch) {
    const f = parseFloat(tekananMatch[1]);
    const a = parseFloat(tekananMatch[2]);
    if (a > 0) {
      const p = Math.round((f / a) * 100) / 100;
      return {
        answer: `${p} Pa`,
        category: "FISIKA",
        confidence: 1,
        explanation: `P = F / A = ${f} N / ${a} m² = ${p} Pascal (N/m²)`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 11. Daya (P = W / t)
  const dayaMatch = clean.match(/(?:daya|p\s*=).*usaha\s+(\d+(?:\.\d+)?)\s*j(?:oule)?.*waktu\s+(\d+(?:\.\d+)?)\s*(?:s|sekon|detik)/i) ||
                    clean.match(/usaha\s+(\d+(?:\.\d+)?)\s*j(?:oule)?.*waktu\s+(\d+(?:\.\d+)?)\s*(?:s|sekon|detik).*(?:berapa\s+)?daya/i);
  if (dayaMatch) {
    const w = parseFloat(dayaMatch[1]);
    const t = parseFloat(dayaMatch[2]);
    if (t > 0) {
      const p = Math.round((w / t) * 100) / 100;
      return {
        answer: `${p} Watt`,
        category: "FISIKA",
        confidence: 1,
        explanation: `P = W / t = ${w} J / ${t} s = ${p} Watt (W)`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  return null;
}

// ============================================================================
// 17. TIME ARITHMETIC & INDONESIAN TIME ZONES (Selisih Jam, Kedatangan, WIB/WITA/WIT)
// ============================================================================

function solveTimeAndDuration(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  // 1. Durasi Perjalanan / Selisih Waktu
  const durasiMatch = clean.match(/(?:berangkat|mulai|start)\s+(?:pukul|jam)\s*(\d{1,2})[:.](\d{2}).*(?:tiba|sampai|selesai|finish)\s+(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})/i) ||
                      clean.match(/(?:lama\s+perjalanan|selisih\s+waktu|durasi).*(?:pukul|jam)\s*(\d{1,2})[:.](\d{2}).*(?:sampai|hingga|tiba|dan)\s*(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})/i);
  if (durasiMatch) {
    const h1 = parseInt(durasiMatch[1], 10);
    const m1 = parseInt(durasiMatch[2], 10);
    const h2 = parseInt(durasiMatch[3], 10);
    const m2 = parseInt(durasiMatch[4], 10);

    const min1 = h1 * 60 + m1;
    let min2 = h2 * 60 + m2;
    if (min2 < min1) {
      min2 += 24 * 60;
    }

    const diff = min2 - min1;
    const durH = Math.floor(diff / 60);
    const durM = diff % 60;

    let ans = "";
    if (durH > 0 && durM > 0) ans = `${durH} jam ${durM} menit`;
    else if (durH > 0) ans = `${durH} jam`;
    else ans = `${durM} menit`;

    return {
      answer: ans,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Dari ${String(h1).padStart(2, "0")}.${String(m1).padStart(2, "0")} sampai ${String(h2).padStart(2, "0")}.${String(m2).padStart(2, "0")} adalah ${ans} (${diff} menit).`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2. Waktu Tiba dari Waktu Berangkat + Durasi
  const tibaMatch = clean.match(/(?:berangkat|mulai)\s+(?:pukul|jam)\s*(\d{1,2})[:.](\d{2}).*lama\s+(?:perjalanan|waktu)?\s*(\d+)\s*jam(?:\s*(\d+)\s*menit)?.*tiba/i);
  if (tibaMatch) {
    const h1 = parseInt(tibaMatch[1], 10);
    const m1 = parseInt(tibaMatch[2], 10);
    const addH = parseInt(tibaMatch[3], 10);
    const addM = tibaMatch[4] ? parseInt(tibaMatch[4], 10) : 0;

    const totalMin = (h1 * 60 + m1 + addH * 60 + addM) % 1440;
    const endH = Math.floor(totalMin / 60);
    const endM = totalMin % 60;
    const ans = `${String(endH).padStart(2, "0")}.${String(endM).padStart(2, "0")}`;

    return {
      answer: ans,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${String(h1).padStart(2, "0")}.${String(m1).padStart(2, "0")} + ${addH} jam ${addM} menit = ${ans}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2b. Waktu Selesai dari Waktu Mulai + Durasi ("mulai pukul 09.47 dan berlangsung 95 menit, selesai pukul berapa?")
  const selesaiMatch =
    clean.match(
      /(?:mulai|berangkat|dimulai)\s+(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})\b[^?]*?\b(?:berlangsung|selama|durasi(?:nya)?|lama(?:nya)?)\s+(?:selama\s+)?(?:(\d+)\s*jam(?:\s*(\d+)\s*menit)?|(\d+)\s*menit)\b/i
    ) ||
    clean.match(
      /(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})\b[^?]*?\b(?:berlangsung|selama)\s+(?:(\d+)\s*jam(?:\s*(\d+)\s*menit)?|(\d+)\s*menit)\b[^?]*?\b(?:selesai|berakhir|pukul\s+berapa)\b/i
    );
  if (selesaiMatch) {
    const h1 = parseInt(selesaiMatch[1], 10);
    const m1 = parseInt(selesaiMatch[2], 10);
    const durMin = selesaiMatch[5]
      ? parseInt(selesaiMatch[5], 10)
      : parseInt(selesaiMatch[3], 10) * 60 + (selesaiMatch[4] ? parseInt(selesaiMatch[4], 10) : 0);
    if (h1 <= 23 && m1 <= 59 && durMin > 0 && durMin <= 24 * 60) {
      const totalMin = (h1 * 60 + m1 + durMin) % 1440;
      const ans = `${String(Math.floor(totalMin / 60)).padStart(2, "0")}.${String(totalMin % 60).padStart(2, "0")}`;
      return {
        answer: ans,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `${String(h1).padStart(2, "0")}.${String(m1).padStart(2, "0")} + ${durMin} menit = ${ans}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 3. Selisih Antar Zona Waktu Indonesia
  if (/selisih\s+waktu.*wib.*wit\b/i.test(clean) || /selisih\s+waktu.*wit.*wib\b/i.test(clean)) {
    return {
      answer: "2 jam",
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: "Selisih waktu antara WIB (UTC+7) dan WIT (UTC+9) adalah 2 jam. WIT lebih cepat 2 jam dari WIB.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (/selisih\s+waktu.*wib.*wita\b/i.test(clean) || /selisih\s+waktu.*wita.*wib\b/i.test(clean)) {
    return {
      answer: "1 jam",
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: "Selisih waktu antara WIB (UTC+7) dan WITA (UTC+8) adalah 1 jam. WITA lebih cepat 1 jam dari WIB.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (/selisih\s+waktu.*wita.*wit\b/i.test(clean) || /selisih\s+waktu.*wit.*wita\b/i.test(clean)) {
    return {
      answer: "1 jam",
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: "Selisih waktu antara WITA (UTC+8) dan WIT (UTC+9) adalah 1 jam. WIT lebih cepat 1 jam dari WITA.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 4. Konversi Jam Antara Zona Waktu
  const zonaConvertMatch = clean.match(/(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})\s*(wib|wita|wit).*pukul\s+berapa\s+(?:di\s+)?(wib|wita|wit|jayapura|papua|bali|makassar|jakarta|jawa)/i);
  if (zonaConvertMatch) {
    const h = parseInt(zonaConvertMatch[1], 10);
    const m = parseInt(zonaConvertMatch[2], 10);
    const fromZone = zonaConvertMatch[3].toUpperCase();
    const toTarget = zonaConvertMatch[4].toLowerCase();

    const zoneOffsets: Record<string, number> = { WIB: 7, WITA: 8, WIT: 9 };
    let toZone = "WIB";
    if (toTarget.includes("wit") && !toTarget.includes("wita")) toZone = "WIT";
    else if (toTarget.includes("wita") || toTarget.includes("bali") || toTarget.includes("makassar")) toZone = "WITA";
    else if (toTarget.includes("jayapura") || toTarget.includes("papua")) toZone = "WIT";
    else toZone = "WIB";

    const diffH = zoneOffsets[toZone] - zoneOffsets[fromZone];
    const targetH = (h + diffH + 24) % 24;
    const ans = `${String(targetH).padStart(2, "0")}.${String(m).padStart(2, "0")} ${toZone}`;

    return {
      answer: ans,
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: `${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")} ${fromZone} setara dengan ${ans} (selisih ${Math.abs(diffH)} jam).`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 5. Daerah / Provinsi Zona Waktu
  const zonaDaerahMatch = clean.match(/(?:provinsi\s+)?(bali|jakarta|jayapura|papua|maluku|aceh|jawa\s+barat|jawa\s+timur|jawa\s+tengah|sulawesi\s+selatan|sulawesi\s+utara|ntb|ntt|kalimantan\s+barat|kalimantan\s+timur)\s+(?:termasuk\s+)?zona\s+waktu/i);
  if (zonaDaerahMatch) {
    const d = zonaDaerahMatch[1];
    let zone = "WIB";
    let desc = "Waktu Indonesia Barat (UTC+7)";
    if (["bali", "sulawesi selatan", "sulawesi utara", "ntb", "ntt", "kalimantan timur"].includes(d)) {
      zone = "WITA";
      desc = "Waktu Indonesia Tengah (UTC+8)";
    } else if (["jayapura", "papua", "maluku"].includes(d)) {
      zone = "WIT";
      desc = "Waktu Indonesia Timur (UTC+9)";
    }

    return {
      answer: `${zone} (${desc})`,
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: `Wilayah ${d.toUpperCase()} termasuk dalam pembagian zona waktu ${zone}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// ============================================================================
// 18. LOGIKA MATEMATIKA (Negasi Kuantor, Implikasi, Konvers, Invers, Silogisme)
// ============================================================================

/**
 * Parity list selection ("Manakah yang BUKAN bilangan genap: 14, 27, 36, atau 50?" -> 27).
 * Only fires when exactly one listed integer satisfies the (possibly negated) parity,
 * so ambiguous lists still escalate to the LLM.
 */
export function solveParityListSelection(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  const parityMatch = clean.match(/\b(bukan|tidak\s+termasuk|kecuali)?\s*(?:merupakan\s+)?bilangan\s+(genap|ganjil)\b/);
  if (!parityMatch) return null;
  const negated = Boolean(parityMatch[1]);
  const wantEven = parityMatch[2] === "genap";

  const listPart = clean.slice(parityMatch.index! + parityMatch[0].length);
  const numbers = (listPart.match(/-?\d+/g) || []).map((n) => parseInt(n, 10));
  if (numbers.length < 3 || numbers.length > 8) return null;

  const matches = numbers.filter((n) => {
    const isEven = ((n % 2) + 2) % 2 === 0;
    return negated ? isEven !== wantEven : isEven === wantEven;
  });
  if (matches.length !== 1) return null;

  const label = `${negated ? "bukan " : ""}bilangan ${parityMatch[2]}`;
  return {
    answer: `${matches[0]}`,
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `Dari ${numbers.join(", ")}, yang ${label} adalah ${matches[0]}.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

function solveLogicAndSyllogism(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  // 1. Negasi Kuantor Universal ("Semua...")
  const negSemuaMatch = clean.match(/(?:ingkaran|negasi)\s+(?:dari\s+)?(?:pernyataan\s+)?["'“]?semua\s+([^"'”\.\?]+)["'”\.\?]?/i);
  if (negSemuaMatch) {
    const statement = negSemuaMatch[1].trim();
    let ans = "";
    if (statement.includes(" adalah ")) {
      const parts = statement.split(" adalah ");
      ans = `Beberapa ${parts[0].trim()} bukan ${parts[1].trim()}`;
    } else if (statement.includes(" yang ")) {
      const parts = statement.split(" yang ");
      ans = `Beberapa ${parts[0].trim()} tidak ${parts[1].trim()}`;
    } else {
      const verbMatch = statement.match(/^(.+?)\s+(adalah|ialah|bisa|dapat|suka|menyukai|hadir|masuk|lulus|memiliki|mempunyai|merupakan|hidup|makan|terbang)\s+(.+)$/i);
      if (verbMatch) {
        const subj = verbMatch[1].trim();
        const verb = verbMatch[2].trim();
        const pred = verbMatch[3].trim();
        const negPart = verb === "adalah" || verb === "ialah" || verb === "merupakan" ? "bukan" : "tidak";
        ans = `Beberapa ${subj} ${negPart} ${verb === "adalah" || verb === "ialah" || verb === "merupakan" ? "" : verb + " "}${pred}`.replace(/\s+/g, " ").trim();
      } else {
        const words = statement.split(/\s+/);
        if (words.length > 2) {
          const lastWord = words[words.length - 1];
          const subj = words.slice(0, -1).join(" ");
          ans = `Beberapa ${subj} tidak ${lastWord}`;
        } else {
          const subject = words[0];
          const predicate = words.slice(1).join(" ");
          ans = `Beberapa ${subject} tidak ${predicate}`;
        }
      }
    }

    return {
      answer: ans,
      category: "LOGIKA",
      confidence: 1,
      explanation: `Negasi dari kuantor universal (∀x, P(x)) adalah kuantor eksistensial (∃x, ~P(x)): "${ans}".`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2. Negasi Kuantor Eksistensial ("Ada / Beberapa...")
  const negAdaMatch = clean.match(/(?:ingkaran|negasi)\s+(?:dari\s+)?(?:pernyataan\s+)?["'“]?(?:ada|beberapa)\s+([^"'”\.\?]+)["'”\.\?]?/i);
  if (negAdaMatch) {
    const statement = negAdaMatch[1].trim();
    let ans = "";
    if (statement.includes(" adalah ")) {
      const parts = statement.split(" adalah ");
      ans = `Semua ${parts[0].trim()} bukan ${parts[1].trim()}`;
    } else if (statement.includes(" yang ")) {
      const parts = statement.split(" yang ");
      ans = `Semua ${parts[0].trim()} tidak ${parts[1].trim()}`;
    } else {
      const verbMatch = statement.match(/^(.+?)\s+(adalah|ialah|bisa|dapat|suka|menyukai|hadir|masuk|lulus|memiliki|mempunyai|merupakan|hidup|makan|terbang)\s+(.+)$/i);
      if (verbMatch) {
        const subj = verbMatch[1].trim();
        const verb = verbMatch[2].trim();
        const pred = verbMatch[3].trim();
        const negPart = verb === "adalah" || verb === "ialah" || verb === "merupakan" ? "bukan" : "tidak";
        ans = `Semua ${subj} ${negPart} ${verb === "adalah" || verb === "ialah" || verb === "merupakan" ? "" : verb + " "}${pred}`.replace(/\s+/g, " ").trim();
      } else {
        const words = statement.split(/\s+/);
        if (words.length > 2) {
          const lastWord = words[words.length - 1];
          const subj = words.slice(0, -1).join(" ");
          ans = `Semua ${subj} tidak ${lastWord}`;
        } else {
          const subject = words[0];
          const predicate = words.slice(1).join(" ").replace(/^yang\s+/i, "");
          ans = `Semua ${subject} tidak ${predicate}`;
        }
      }
    }

    return {
      answer: ans,
      category: "LOGIKA",
      confidence: 1,
      explanation: `Negasi dari kuantor eksistensial (∃x, P(x)) adalah kuantor universal (∀x, ~P(x)): "${ans}".`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 3. Negasi Implikasi: ~(p => q) = p ^ ~q
  const negImplMatch = clean.match(/(?:ingkaran|negasi)\s+(?:dari\s+)?(?:pernyataan\s+)?["'“]?jika\s+(.+?)\s+maka\s+([^"'”\.\?]+)["'”\.\?]?/i);
  if (negImplMatch) {
    const p = negImplMatch[1].trim();
    const q = negImplMatch[2].trim();
    const ans = `${p} dan tidak ${q}`;

    return {
      answer: ans,
      category: "LOGIKA",
      confidence: 1,
      explanation: `Ingkaran dari implikasi (p => q) adalah ~(p => q) ≡ p ∧ ~q: "${ans}".`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 4. Konvers, Invers, Kontraposisi
  const equivMatch = clean.match(/(konvers|invers|kontraposisi)\s+(?:dari\s+)?(?:pernyataan\s+)?["'“]?jika\s+(.+?)\s+maka\s+([^"'”\.\?]+)["'”\.\?]?/i);
  if (equivMatch) {
    const type = equivMatch[1].toLowerCase();
    const p = equivMatch[2].trim();
    const q = equivMatch[3].trim();

    let ans = "";
    let desc = "";
    if (type === "konvers") {
      ans = `Jika ${q} maka ${p}`;
      desc = "Konvers dari p => q adalah q => p";
    } else if (type === "invers") {
      ans = `Jika tidak ${p} maka tidak ${q}`;
      desc = "Invers dari p => q adalah ~p => ~q";
    } else if (type === "kontraposisi") {
      ans = `Jika tidak ${q} maka tidak ${p}`;
      desc = "Kontraposisi dari p => q adalah ~q => ~p";
    }

    return {
      answer: ans,
      category: "LOGIKA",
      confidence: 1,
      explanation: `${desc}: "${ans}".`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// ============================================================================
// 19. SINGKATAN & AKRONIM NASIONAL & DUNIA (UNESCO, BMKG, KPK, ASEAN, PBB, BPK, dll)
// ============================================================================

const ACRONYMS_DICT: Record<string, { full: string; desc: string }> = {
  UNESCO: { full: "United Nations Educational, Scientific and Cultural Organization", desc: "Organisasi Pendidikan, Keilmuan, dan Kebudayaan PBB" },
  WHO: { full: "World Health Organization", desc: "Organisasi Kesehatan Dunia" },
  ASEAN: { full: "Association of Southeast Asian Nations", desc: "Perhimpunan Bangsa-Bangsa Asia Tenggara" },
  UNICEF: { full: "United Nations Children's Fund", desc: "Dana Anak Perserikatan Bangsa-Bangsa" },
  PBB: { full: "Perserikatan Bangsa-Bangsa", desc: "United Nations (UN)" },
  FAO: { full: "Food and Agriculture Organization", desc: "Organisasi Pangan dan Pertanian PBB" },
  ILO: { full: "International Labour Organization", desc: "Organisasi Buruh Internasional" },
  IMF: { full: "International Monetary Fund", desc: "Dana Moneter Internasional" },
  WTO: { full: "World Trade Organization", desc: "Organisasi Perdagangan Dunia" },
  NATO: { full: "North Atlantic Treaty Organization", desc: "Pakta Pertahanan Atlantik Utara" },
  OPEC: { full: "Organization of the Petroleum Exporting Countries", desc: "Organisasi Negara-Negara Pengekspor Minyak Bumi" },
  FIFA: { full: "Fédération Internationale de Football Association", desc: "Federasi Sepak Bola Internasional" },
  IOC: { full: "International Olympic Committee", desc: "Komite Olimpiade Internasional" },
  UNHCR: { full: "United Nations High Commissioner for Refugees", desc: "Komisioner Tinggi PBB untuk Pengungsi" },
  WWF: { full: "World Wide Fund for Nature", desc: "Organisasi Konservasi Lingkungan Dunia" },
  APEC: { full: "Asia-Pacific Economic Cooperation", desc: "Kerja Sama Ekonomi Asia Pasifik" },
  OECD: { full: "Organisation for Economic Co-operation and Development", desc: "Organisasi Kerja Sama dan Pembangunan Ekonomi" },
  INTERPOL: { full: "International Criminal Police Organization", desc: "Organisasi Kepolisian Kriminalitas Internasional" },

  KPK: { full: "Komisi Pemberantasan Korupsi", desc: "Lembaga penegakan hukum tindak pidana korupsi di Indonesia" },
  BMKG: { full: "Badan Meteorologi, Klimatologi, dan Geofisika", desc: "Lembaga pengamatan cuaca, iklim, gempa, dan tsunami Indonesia" },
  BPK: { full: "Badan Pemeriksa Keuangan", desc: "Lembaga pemeriksa pengelolaan dan tanggung jawab keuangan negara" },
  DPR: { full: "Dewan Perwakilan Rakyat", desc: "Lembaga legislatif perwakilan rakyat Indonesia" },
  MPR: { full: "Majelis Permusyawaratan Rakyat", desc: "Lembaga legislatif tertinggi negara Indonesia" },
  DPD: { full: "Dewan Perwakilan Daerah", desc: "Lembaga perwakilan daerah tingkat nasional di parlemen Indonesia" },
  MK: { full: "Mahkamah Konstitusi", desc: "Lembaga yudikatif pengawal konstitusi dan undang-undang" },
  MA: { full: "Mahkamah Agung", desc: "Lembaga yudikatif tertinggi peradilan di Indonesia" },
  KY: { full: "Komisi Yudisial", desc: "Lembaga pengawas etik hakim dan pengusul calon hakim agung" },
  KPU: { full: "Komisi Pemilihan Umum", desc: "Lembaga penyelenggara pemilihan umum di Indonesia" },
  BAWASLU: { full: "Badan Pengawas Pemilihan Umum", desc: "Lembaga pengawas jalannya pemilu di Indonesia" },
  TNI: { full: "Tentara Nasional Indonesia", desc: "Kekuatan militer dan pertahanan kedaulatan negara Republik Indonesia" },
  POLRI: { full: "Kepolisian Negara Republik Indonesia", desc: "Lembaga penegak hukum dan ketertiban masyarakat di Indonesia" },
  BIN: { full: "Badan Intelijen Negara", desc: "Lembaga intelijen nasional Republik Indonesia" },
  BNN: { full: "Badan Narkotika Nasional", desc: "Lembaga pencegahan dan pemberantasan penyalahgunaan narkotika" },
  BASARNAS: { full: "Badan Nasional Pencarian dan Pertolongan", desc: "Lembaga SAR (Search and Rescue) nasional" },
  BNPB: { full: "Badan Nasional Penanggulangan Bencana", desc: "Lembaga penanggulangan bencana nasional di Indonesia" },
  BRIN: { full: "Badan Riset dan Inovasi Nasional", desc: "Lembaga riset dan inovasi terpadu nasional" },
  BPOM: { full: "Badan Pengawas Obat dan Makanan", desc: "Lembaga pengawas mutu dan keamanan obat serta makanan" },
  OJK: { full: "Otoritas Jasa Keuangan", desc: "Lembaga pengatur dan pengawas sektor industri jasa keuangan" },
  BI: { full: "Bank Indonesia", desc: "Bank sentral Republik Indonesia pemegang otoritas moneter" },
  LPS: { full: "Lembaga Penjamin Simpanan", desc: "Lembaga penjamin simpanan nasabah perbankan di Indonesia" },
  BPS: { full: "Badan Pusat Statistik", desc: "Lembaga penyedia data dan sensus statistik resmi nasional" },
  BUMN: { full: "Badan Usaha Milik Negara", desc: "Perusahaan yang seluruh atau sebagian besar modalnya milik negara" },
  BUMD: { full: "Badan Usaha Milik Daerah", desc: "Perusahaan yang dimiliki oleh pemerintah daerah" },
  APBN: { full: "Anggaran Pendapatan dan Belanja Negara", desc: "Rencana keuangan tahunan pemerintah pusat Indonesia" },
  APBD: { full: "Anggaran Pendapatan dan Belanja Daerah", desc: "Rencana keuangan tahunan pemerintah daerah" },
  KEMENDIKBUDRISTEK: { full: "Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi", desc: "Kementerian bidang pendidikan, kebudayaan, riset, dan teknologi" },
  KEMENKEU: { full: "Kementerian Keuangan", desc: "Kementerian bidang keuangan dan fiskal negara" },
  KEMENKES: { full: "Kementerian Kesehatan", desc: "Kementerian urusan kesehatan publik" },
  KEMENKUMHAM: { full: "Kementerian Hukum dan Hak Asasi Manusia", desc: "Kementerian bidang hukum dan hak asasi manusia" },
  KEMLU: { full: "Kementerian Luar Negeri", desc: "Kementerian bidang hubungan luar negeri dan diplomasi" },
  KEMHAN: { full: "Kementerian Pertahanan", desc: "Kementerian bidang pertahanan kedaulatan negara" },
  KEMENAG: { full: "Kementerian Agama", desc: "Kementerian urusan keagamaan di Indonesia" },
  KOMINFO: { full: "Kementerian Komunikasi dan Informatika", desc: "Kementerian bidang komunikasi dan informatika" },
  BSSN: { full: "Badan Siber dan Sandi Negara", desc: "Lembaga pengamanan siber dan sandi negara" },
  BPJS: { full: "Badan Penyelenggara Jaminan Sosial", desc: "Lembaga penyelenggara jaminan sosial kesehatan dan ketenagakerjaan" },
};

export function solveNationalAndWorldAcronyms(text: string): MathResult | null {
  const clean = text.trim();

  // 1. "Kepanjangan dari [AKRONIM]" atau "Apa kepanjangan [AKRONIM]"
  const matchAcro = clean.match(/(?:apa\s+)?(?:kepanjangan|singkatan)\s+(?:dari\s+|singkatan\s+dari\s+)?([a-zA-Z]{2,18})/i) ||
                    clean.match(/\b([a-zA-Z]{2,18})\s+(?:adalah|merupakan)?\s*(?:singkatan|kepanjangan)\s+dari/i);
  if (matchAcro) {
    const acroKey = matchAcro[1].toUpperCase();
    const found = ACRONYMS_DICT[acroKey];
    if (found) {
      return {
        answer: found.full,
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: `${acroKey} adalah singkatan dari "${found.full}" (${found.desc}).`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 2. Pencarian terbalik: "Singkatan dari Badan Meteorologi, Klimatologi, dan Geofisika adalah..."
  const asksForAcronym = /\b(singkatan|kepanjangan|akronim|disingkat|kependekan)\b/i.test(clean);
  if (asksForAcronym) {
    for (const [key, val] of Object.entries(ACRONYMS_DICT)) {
      const lowerFull = val.full.toLowerCase();
      if (clean.toLowerCase().includes(lowerFull)) {
        return {
          answer: key,
          category: "PENGETAHUAN UMUM",
          confidence: 1,
          explanation: `"${val.full}" disingkat sebagai ${key}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  return null;
}

function solveLetterSequences(text: string): MathResult | null {
  if (!text || typeof text !== "string") return null;

  // Extract pattern like "A, C, E, G" or "B, E, H, K, ..."
  const match = text.match(/\b([A-Za-z](?:\s*,\s*[A-Za-z]){2,})/);
  if (!match) return null;

  const rawLetters = match[1]
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => s.length === 1 && s >= "A" && s <= "Z");

  if (rawLetters.length < 3) return null;

  const nums = rawLetters.map((c) => c.charCodeAt(0) - 64); // A=1, B=2, ... Z=26

  // Check constant difference
  const deltas: number[] = [];
  for (let i = 1; i < nums.length; i++) {
    deltas.push(nums[i] - nums[i - 1]);
  }

  const isConstantDelta = deltas.every((d) => d === deltas[0]);
  if (isConstantDelta) {
    const step = deltas[0];
    let nextNum = nums[nums.length - 1] + step;
    // Wrap around 1..26
    nextNum = ((nextNum - 1) % 26 + 26) % 26 + 1;
    const nextChar = String.fromCharCode(64 + nextNum);
    const sign = step >= 0 ? `+${step}` : `${step}`;
    return {
      answer: nextChar,
      category: "LOGIKA / TPA",
      confidence: 1,
      explanation: `Pola deret huruf: ${rawLetters.join(", ")} memiliki selisih konstan ${sign}, sehingga huruf berikutnya adalah ${nextChar}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Check arithmetic delta (e.g. +1, +2, +3 or +1, +3, +5)
  const secondDeltas: number[] = [];
  for (let i = 1; i < deltas.length; i++) {
    secondDeltas.push(deltas[i] - deltas[i - 1]);
  }
  if (secondDeltas.length >= 1 && secondDeltas.every((sd) => sd === secondDeltas[0])) {
    const stepDiff = secondDeltas[0];
    const nextDelta = deltas[deltas.length - 1] + stepDiff;
    let nextNum = nums[nums.length - 1] + nextDelta;
    nextNum = ((nextNum - 1) % 26 + 26) % 26 + 1;
    const nextChar = String.fromCharCode(64 + nextNum);
    return {
      answer: nextChar,
      category: "LOGIKA / TPA",
      confidence: 1,
      explanation: `Pola deret huruf: ${rawLetters.join(", ")} dengan pola pertambahan bertingkat (+${deltas.join(", +")}), sehingga huruf berikutnya adalah ${nextChar}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// ============================================================================
// MASTER SOLVER & DETECTOR WITH MULTIPLE CHOICE MATCHING
// ============================================================================


// ============================================================================
// ROUND-9 DETERMINISTIC SOLVERS (v1.2.8)
// Strict structural patterns with confidence gates: anything ambiguous,
// missing a required element, or outside the pattern returns null and
// escalates. Tested with phrasing/number/name variations, trap lookalikes
// with different answers, and out-of-pattern negatives.
// ============================================================================

function round9Result(answer: string, category: string, explanation: string): MathResult {
  return { answer, category, confidence: 1, explanation, engine: "LOCAL", latencyMs: 0 };
}
function fmtNum(n: number): string {
  const r = Math.round(n * 10000) / 10000;
  return Number.isInteger(r) ? String(r) : String(r).replace(".", ",");
}
function fmtRp(n: number): string {
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}

/** Universal syllogism: "Semua <group> <predicate>. <Entity> adalah <group>.
 *  Kesimpulan apa yang ditarik?" -> "<Entity> <predicate>".
 *  Also entity-first order. Partikular premises ("Sebagian...") never fire. */
function solveUniversalSyllogism(text: string): MathResult | null {
  const clean = text.trim();
  if (/\b(?:sebagian|beberapa|ada\s+yang|tidak\s+semua)\b/i.test(clean)) return null;
  const sentences = clean.split(/\.\s+/).map((x) => x.replace(/[?.!]+$/, "").trim()).filter(Boolean);
  if (sentences.length < 2 || sentences.length > 3) return null;
  const ask = sentences[sentences.length - 1];
  if (!/\b(?:kesimpulan|simpulan|jadi|maka|dapat\s+disimpulkan)\b/i.test(ask) && sentences.length !== 2) return null;
  const premises = sentences.slice(0, sentences.length - (sentences.length === 3 ? 1 : 0));
  if (premises.length !== 2) return null;
  let universal: string | null = null;
  let membership: string | null = null;
  for (const prem of premises) {
    if (/^semua\s+/i.test(prem)) universal = prem;
    else if (/\b(?:adalah|merupakan|termasuk)\b/i.test(prem)) membership = prem;
  }
  if (!universal || !membership) return null;
  const mem = membership.match(/^(.+?)\s+(?:adalah|merupakan|termasuk(?:\s+kelompok)?)\s+(.+)$/i);
  if (!mem) return null;
  const entity = mem[1].trim();
  const group = mem[2].trim().toLowerCase();
  if (!entity || entity.split(/\s+/).length > 4) return null;
  if (group.split(/\s+/).length > 3) return null;
  const univBody = universal.replace(/^semua\s+/i, "").trim();
  const lowerBody = univBody.toLowerCase();
  if (!lowerBody.startsWith(group + " ")) return null;
  const predicate = univBody.slice(group.length).trim();
  if (!predicate || predicate.split(/\s+/).length > 8) return null;
  if (/^(?:adalah|merupakan)\s+/i.test(predicate)) {
    const predNoun = predicate.replace(/^(?:adalah|merupakan)\s+/i, "").trim();
    if (!predNoun) return null;
    const ent = entity.charAt(0).toUpperCase() + entity.slice(1);
    return round9Result(`${ent} adalah ${predNoun}`, "LOGIKA",
      `Semua ${group} adalah ${predNoun} dan ${entity} adalah ${group}, jadi ${entity} adalah ${predNoun}.`);
  }
  const ent = entity.charAt(0).toUpperCase() + entity.slice(1);
  return round9Result(`${ent} ${predicate}`, "LOGIKA",
    `Semua ${group} ${predicate} dan ${entity} adalah ${group}, jadi ${entity} ${predicate}.`);
}

/** Price percent change: "Harga Rp250.000 naik 12 persen. Berapa harga
 *  barunya?" / turun/diskon variants. Exactly one percent, explicit
 *  direction, explicit final-price question. */
function solvePricePercentChange(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  if (/\b(?:bunga|pajak|untung|rugi|laba|tabungan|pinjaman|bruto|netto|tara)\b/.test(clean)) return null;
  // Reverse percent ("naik 20% menjadi Rp360.000, berapa harga awalnya?")
  // is a different problem owned by the engine-boost solver.
  if (/\b(?:harga\s+(?:awal|semula|sebelumnya|asli)|sebelum\s+(?:naik|turun|diskon))\b/.test(clean)) return null;
  if (/\bmenjadi\s+rp/.test(clean)) return null;
  const pctMatches = [...clean.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:%|persen\b)/g)];
  if (pctMatches.length !== 1) return null;
  const dir = clean.match(/\b(naik|meningkat|bertambah|dinaikkan|turun|menurun|berkurang|diturunkan|diskon|didiskon|potongan)\b/);
  if (!dir) return null;
  const isUp = /^(?:naik|meningkat|bertambah|dinaikkan)$/.test(dir[1]);
  if (!/\b(?:harga\s+(?:baru|sekarang|akhir|setelah|yang\s+dibayar)|dibayar|bayar|berapa(?:kah)?\s+(?:harga|yang\s+dibayar|total)|total(?:nya)?\s+berapa|menjadi\s+berapa)\b/.test(clean)) return null;
  const amount = clean.match(/(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(ribu|juta)?\b(?![\d.,]*\s*(?:%|persen))/);
  if (!amount) return null;
  let base = parseFloat(amount[1].replace(/\./g, "").replace(",", "."));
  if (amount[2] === "ribu") base *= 1000;
  if (amount[2] === "juta") base *= 1000000;
  const pct = parseFloat(pctMatches[0][1].replace(",", "."));
  if (!(base > 0) || !(pct > 0) || pct > 100) return null;
  if (!isUp && pct >= 100) return null;
  const final = isUp ? base * (1 + pct / 100) : base * (1 - pct / 100);
  return round9Result(fmtRp(final), "MATEMATIKA",
    `${fmtRp(base)} ${isUp ? "naik" : "turun"} ${fmtNum(pct)}% menjadi ${fmtRp(final)}.`);
}

/** Median / nilai tengah of an explicit number list, either order. */
function solveMedianNilaiTengah(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  if (!/\b(?:median|nilai\s+tengah)(?:nya)?\b/.test(clean)) return null;
  if (/\b(?:frekuensi|tabel|rata-rata|mean|modus|jangkauan|range)\b/.test(clean) || /\b[xy]\b/.test(clean)) return null;
  // Explicit list only: comma/semicolon separated pure numbers (decimal
  // comma allowed inside an item when items are semicolon separated, or
  // when every comma is followed by a space).
  const listMatch = clean.match(/(\d+(?:[.,]\d+)?(?:\s*[,;]\s*\d+(?:[.,]\d+)?)+(?:\s*,?\s*dan\s+\d+(?:[.,]\d+)?)?)/);
  if (!listMatch) return null;
  const rawList = listMatch[1];
  if (/\d,\d/.test(rawList) && !rawList.includes(";")) return null; // decimal-comma ambiguity
  const nums = rawList
    .split(rawList.includes(";") ? /\s*;\s*|\s+dan\s+/ : /\s*,\s*|\s+dan\s+/)
    .map((tok) => tok.trim())
    .filter((tok) => /^\d+(?:[.,]\d+)?$/.test(tok))
    .map((tok) => parseFloat(tok.replace(",", ".")))
    .filter((n) => !isNaN(n))
    .sort((a, b) => a - b);
  if (nums.length < 3 || nums.length > 15) return null;
  const mid = Math.floor(nums.length / 2);
  const median = nums.length % 2 !== 0 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
  return round9Result(fmtNum(median), "MATEMATIKA",
    `Data terurut ${nums.map(fmtNum).join(", ")}; nilai tengahnya ${fmtNum(median)}.`);
}

/** Plane figures with explicit dimensions, any word order. Asking both
 *  luas AND keliling, or missing a dimension, escalates. */
function solvePlaneFigureGeneral(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  // Round25 answer-type gate besaran: "luas X sama dengan luas persegi
  // panjang, berapakah lebar/panjangnya?" targetnya cm, bukan luas cm².
  if (/sama\s+dengan\s+luas\s+persegi\s+panjang/.test(clean) && /\b(?:lebar|panjang)(?:nya)?\b[^?]*\bpersegi\s+panjang\b|\bberapakah\s+(?:lebar|panjang)\b/.test(clean)) {
    const numEq = "(\\d+(?:[.,]\\d+)?)";
    const alasEq = clean.match(new RegExp(`alas(?:nya)?\\s*(?:sepanjang\\s+)?${numEq}\\s*(mm|cm|dm|meter|m|km)?`));
    const tinggiEq = clean.match(new RegExp(`tinggi(?:nya)?\\s*(?:sepanjang\\s+)?${numEq}\\s*(mm|cm|dm|meter|m|km)?`));
    const isTriEq = /\bsegitiga\b/.test(clean);
    const isParaEq = /\bjajar\s*genjang\b/.test(clean);
    if ((!isTriEq && !isParaEq) || !alasEq || !tinggiEq) return null;
    const area = (isTriEq ? 0.5 : 1) * parseFloat(alasEq[1].replace(",", ".")) * parseFloat(tinggiEq[1].replace(",", "."));
    const unitEq = (alasEq[2] || tinggiEq[2] || "cm").replace("meter", "m");
    const asksWidth = /\blebar(?:nya)?\s+persegi\s+panjang|berapakah\s+lebar\b/.test(clean);
    const known = asksWidth
      ? clean.match(new RegExp(`(?:berpanjang|panjangnya|panjang)\\s*${numEq}\\s*(?:mm|cm|dm|meter|m|km)?`))
      : clean.match(new RegExp(`(?:berlebar|lebarnya|lebar)\\s*${numEq}\\s*(?:mm|cm|dm|meter|m|km)?`));
    if (!known) return null;
    const knownVal = parseFloat(known[1].replace(",", "."));
    if (!(knownVal > 0)) return null;
    const unknown = area / knownVal;
    const fmtEq = (v: number) => (Math.round(v * 100) / 100).toString().replace(".", ",");
    return { answer: `${fmtEq(unknown)} ${unitEq}`, category: "MATEMATIKA", confidence: 0.98,
      explanation: `Luas bangun pertama = ${fmtEq(area)} ${unitEq}². ${asksWidth ? "Lebar" : "Panjang"} persegi panjang = ${fmtEq(area)} / ${fmtEq(knownVal)} = ${fmtEq(unknown)} ${unitEq}.`,
      engine: "LOCAL", latencyMs: 0 };
  }
  const askLuas = /\bluas(?:nya)?\b/.test(clean);
  const askKeliling = /\bkeliling(?:nya)?\b/.test(clean);
  if (askLuas === askKeliling) return null; // both or neither -> escalate
  if (/\b(?:harga|biaya|rp\.?|ubin|keramik|pagar|dipagari|ditanami|pohon|tiang)\b/.test(clean)) return null;
  const num = "(\\d+(?:[.,]\\d+)?)";
  const unit = "(mm|cm|dm|meter|m|km)?";
  const val = (x: string) => parseFloat(x.replace(",", "."));
  const unitOf = (u?: string) => (u === "meter" ? "m" : u || "");
  const finish = (value: number, u: string, formula: string) => {
    const spelledSquare = askLuas && /\b(?:sentimeter|meter|milimeter|desimeter)\s+persegi\b/.test(clean);
    const suffix = u ? (askLuas ? (spelledSquare ? ` ${u} persegi` : ` ${u}²`) : ` ${u}`) : "";
    return round9Result(`${fmtNum(value)}${suffix}`, "MATEMATIKA", `${formula} = ${fmtNum(value)}${suffix}.`);
  };

  // Persegi panjang A x/kali B (not panjang/lebar wording; existing solver)
  let m = clean.match(new RegExp(`persegi\\s+panjang\\s+(?:berukuran\\s+)?${num}\\s*${unit}\\s*(?:x|×|kali)\\s*${num}\\s*${unit}`));
  if (m) {
    const a = val(m[1]), b = val(m[3]);
    const u = unitOf(m[2] || m[4]);
    if (m[2] && m[4] && unitOf(m[2]) !== unitOf(m[4])) return null;
    return askLuas
      ? finish(a * b, u, `Luas persegi panjang = ${fmtNum(a)} × ${fmtNum(b)}`)
      : finish(2 * (a + b), u, `Keliling persegi panjang = 2 × (${fmtNum(a)} + ${fmtNum(b)})`);
  }
  // Persegi sisi A (any order). "sentimeter persegi" is a square UNIT, not
  // the square shape: without this guard it swallowed segitiga questions
  // phrased "berapa sentimeter persegi luasnya?".
  const shapePersegi = clean.replace(/\b(?:sentimeter|meter|milimeter|desimeter|kilometer)\s+persegi\b/g, "");
  if (/\bpersegi\b/.test(shapePersegi) && !/persegi\s+panjang/.test(shapePersegi)) {
    m = clean.match(new RegExp(`sisi(?:nya)?\\s*(?:sepanjang\\s+)?${num}\\s*${unit}`));
    if (m) {
      const a = val(m[1]);
      return askLuas
        ? finish(a * a, unitOf(m[2]), `Luas persegi = ${fmtNum(a)} × ${fmtNum(a)}`)
        : finish(4 * a, unitOf(m[2]), `Keliling persegi = 4 × ${fmtNum(a)}`);
    }
    return null;
  }
  // Segitiga / jajar genjang alas A tinggi B (luas only)
  if (askLuas && /\b(?:segitiga|jajar\s*genjang)\b/.test(clean)) {
    const alas = clean.match(new RegExp(`alas(?:nya)?\\s*(?:sepanjang\\s+)?${num}\\s*${unit}`));
    const tinggi = clean.match(new RegExp(`tinggi(?:nya)?\\s*(?:sepanjang\\s+)?${num}\\s*${unit}`));
    if (alas && tinggi) {
      const a = val(alas[1]), t = val(tinggi[1]);
      const u = unitOf(alas[2] || tinggi[2]);
      const isTri = /\bsegitiga\b/.test(clean);
      return finish(isTri ? 0.5 * a * t : a * t, u,
        isTri ? `Luas segitiga = ½ × ${fmtNum(a)} × ${fmtNum(t)}` : `Luas jajar genjang = ${fmtNum(a)} × ${fmtNum(t)}`);
    }
    return null;
  }
  // Trapesium: dua sisi sejajar a dan b, tinggi t (luas only)
  if (askLuas && /\btrapesium\b/.test(clean)) {
    const sejajar = clean.match(new RegExp(`sisi\\s+sejajar(?:nya)?\\s*(?:adalah\\s+)?${num}\\s*${unit}\\s*(?:dan|,)\\s*${num}\\s*${unit}`));
    const tinggi = clean.match(new RegExp(`tinggi(?:nya)?\\s*(?:sepanjang\\s+)?${num}\\s*${unit}`));
    if (sejajar && tinggi) {
      const a = val(sejajar[1]), b = val(sejajar[3]), t = val(tinggi[1]);
      return finish(0.5 * (a + b) * t, unitOf(sejajar[2] || sejajar[4] || tinggi[2]),
        `Luas trapesium = ½ × (${fmtNum(a)} + ${fmtNum(b)}) × ${fmtNum(t)}`);
    }
    return null;
  }
  // Belah ketupat / layang-layang: diagonal d1 dan d2 (luas only)
  if (askLuas && /\b(?:belah\s+ketupat|layang-layang)\b/.test(clean)) {
    const diag = clean.match(new RegExp(`diagonal(?:nya)?\\s*(?:adalah\\s+)?${num}\\s*${unit}\\s*(?:dan|,)\\s*${num}\\s*${unit}`));
    if (diag) {
      const d1 = val(diag[1]), d2 = val(diag[3]);
      return finish(0.5 * d1 * d2, unitOf(diag[2] || diag[4]),
        `Luas = ½ × diagonal₁ × diagonal₂ = ½ × ${fmtNum(d1)} × ${fmtNum(d2)}`);
    }
    return null;
  }
  return null;
}

export function solveRound9Deterministic(text: string): MathResult | null {
  if (!text || typeof text !== "string") return null;
  return (
    solveUniversalSyllogism(text) ||
    solvePricePercentChange(text) ||
    solveMedianNilaiTengah(text) ||
    solvePlaneFigureGeneral(text)
  );
}

/**
 * Boolean equality verification: "Apakah 2 + 2 sama dengan 5?" -> "Tidak".
 * Both sides must be pure arithmetic; open questions ("... sama dengan
 * berapa?") never match because the right side must evaluate to a number.
 */
export function solveBooleanEquality(rawQuestion: string): MathResult | null {
  if (!rawQuestion) return null;
  const m = rawQuestion.trim().match(
    /^(?:apakah|benarkah)\s+(?:hasil\s+(?:dari\s+)?)?(.+?)\s+(?:sama\s+dengan|=|adalah|ialah)\s+(.+?)\s*\??$/i
  );
  if (!m) return null;
  const evalSide = (side: string): number | null => {
    const expr = extractMathExpression(side) ?? (/^[\d\s+\-*/().,%]+$/.test(side.trim()) ? side.trim() : null);
    if (!expr) return null;
    try {
      const frac = evaluateArithmeticToFraction(expr);
      return frac === null ? null : Number(frac.num) / Number(frac.den);
    } catch { return null; }
  };
  const left = evalSide(m[1]);
  const right = evalSide(m[2]);
  if (left === null || right === null) return null;
  const equal = Math.abs(left - right) < 1e-9;
  return {
    answer: equal ? "Ya" : "Tidak",
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `${m[1].trim()} = ${left}, ${equal ? "sama dengan" : "tidak sama dengan"} ${right}.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

/**
 * Deterministic exact chemistry pH / pOH solver.
 * Handles exact powers of 10 (10^-n, 10^(-n), 10⁻ⁿ, 1 × 10^-n, 0,0001) for
 * [H+] / [OH-] and pH + pOH = 14. Abstains (returns null -> escalates to
 * DeepSeek) on non-integer log coefficients, weak acids/bases, buffers,
 * dilutions, mixtures, polyprotic acids/bases, or concentration targets.
 */
function normalizeUnicodeSuperscriptMinus(s: string): string {
  const supMap: Record<string, string> = {
    "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
    "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
    "⁻": "-", "−": "-", "–": "-", "⁺": "+",
  };
  return s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻−–⁺]/g, (ch) => supMap[ch] ?? ch);
}

function solveChemistryPh(raw: string): MathResult | null {
  const norm = normalizeUnicodeSuperscriptMinus(raw)
    .replace(/\u00a0/g, " ")
    .replace(/10\s*([−–-]\s*\d{1,2})(?=\s*(?:M|mol\b|[,.;:?!)]|$))/gi, "10^$1")
    .trim();
  const lower = norm.toLowerCase();
  if (!/\b(?:ph|poh)\b/.test(lower)) return null;

  // Abstain on complex acid-base problems that require multi-step chemistry
  if (
    /\b(?:asam\s+lemah|basa\s+lemah|ka\s*=|kb\s*=|pka|pkb|derajat\s+ionisasi|penyangga|buffer|hidrolisis|titrasi|pengenceran|diencerkan|dicampur|campuran|netralisasi|mol\s+zat|massa|gram|valensi|h2so4|h3po4|ba\(oh\)2|ca\(oh\)2|mg\(oh\)2|al\(oh\)3|nh3|nh4oh|ch3cooh)\b/.test(lower) ||
    /\b\d+(?:[.,]\d+)?\s*(?:ml|cm3|dm3|liter)\b/i.test(lower)
  ) {
    return null;
  }

  // pH + pOH = 14 only holds at 25 °C (pKw = 14). An explicit other
  // temperature must escalate instead of silently using 14.
  for (const m of lower.matchAll(/(-?\d+(?:[.,]\d+)?)\s*(?:°\s*c\b|derajat(?:\s+celsius)?\b)/g)) {
    if (Math.abs(parseFloat(m[1].replace(",", ".")) - 25) > 1e-9) return null;
  }

  // Concentration as the requested target is not a pH/pOH value question.
  if (/\b(?:berapa(?:kah)?|tentukan|hitung(?:lah)?|carilah)\s+(?:nilai\s+)?(?:konsentrasi|molaritas)\b/.test(lower)) return null;

  // Known-vs-asked detection: the token followed by a value is known; the
  // other token is asked. This is wording-order independent ("pH itu
  // berapa?" and "berapakah nilai pH?" are the same target), and the copula
  // is optional ("memiliki pOH 4", "pOH-nya 5").
  const known = new Map<string, { value: number; raw: string }>();
  for (const m of lower.matchAll(/\b(ph|poh)(?:-nya)?(?:\s+(?:suatu\s+)?larutan)?(?:\s+(?:tersebut|itu))?\s*(?:=|adalah|sebesar|senilai)?\s*(\d+(?:[.,]\d+)?)\b/g)) {
    // A value immediately followed by °C is a temperature, not pH/pOH.
    const after = lower.slice((m.index ?? 0) + m[0].length);
    if (/^\s*(?:°\s*c\b|derajat\b)/.test(after)) continue;
    const value = parseFloat(m[2].replace(",", "."));
    if (Number.isFinite(value) && value >= 0 && value <= 14) known.set(m[1], { value, raw: m[2] });
  }
  if (known.size > 1) return null; // Both stated: ambiguous/overdetermined here.

  const hasIonContext =
    /\[\s*(?:h\+|oh-)\s*\]|\bion\s+(?:h\+|oh-|hidrogen|hidroksida)\b|\bkonsentrasi\b/.test(lower) ||
    /\b(?:h\+|oh-|hidrogen|hidroksida)\s*(?:=|adalah|sebesar|senilai)\b/.test(lower);
  let asksPh = false;
  let asksPoh = false;
  if (known.has("poh") && /\bph\b/.test(lower)) asksPh = true;
  else if (known.has("ph") && /\bpoh\b/.test(lower)) asksPoh = true;
  else if (known.size === 0) {
    // Concentration questions name only the asked token.
    asksPh = /\bph\b/.test(lower) && !/\bpoh\b/.test(lower);
    asksPoh = /\bpoh\b/.test(lower) && !/\bph\b/.test(lower);
  }
  if (!asksPh && !asksPoh) return null;

  // Case 1: direct pH <-> pOH conversion.
  if (!hasIonContext && known.size === 1) {
    const [knownName, knownValue] = [...known.entries()][0];
    const askedName = asksPh ? "pH" : "pOH";
    const result = Math.round((14 - knownValue.value) * 1000) / 1000;
    const formatted = String(result).replace(".", ",");
    return {
      answer: formatted,
      category: "KIMIA",
      confidence: 1,
      explanation: `${askedName} = 14 - ${knownName === "ph" ? "pH" : "pOH"} = 14 - ${knownValue.raw} = ${formatted}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (!hasIonContext) return null;

  // Case 2: concentration of [H+] or [OH-] -> exact power of 10.
  // Bare species count only with concentration/value proximity, so a
  // reaction equation that merely mentions H+/OH- cannot hijack the solver.
  const speciesValue = String.raw`(?:\s*(?:=|adalah|sebesar|senilai)\s*|\s+)(?:10\s*\^|0[.,]0*1\b)`;
  const hasHPlus =
    /\[\s*h\+\s*\]|\bion\s+(?:h\+(?=$|[\s,.;:?!)])|hidrogen\b)/.test(lower) ||
    new RegExp(String.raw`\bkonsentrasi\b[^?]{0,40}\b(?:h\+(?=$|[\s,.;:?!)])|hidrogen\b)`).test(lower) ||
    new RegExp(String.raw`\b(?:h\+|hidrogen\b)${speciesValue}`).test(lower);
  const hasOHMinus =
    /\[\s*oh-\s*\]|\bion\s+(?:oh-(?=$|[\s,.;:?!)])|hidroksida\b)/.test(lower) ||
    new RegExp(String.raw`\bkonsentrasi\b[^?]{0,40}\b(?:oh-(?=$|[\s,.;:?!)])|hidroksida\b)`).test(lower) ||
    new RegExp(String.raw`\b(?:oh-|hidroksida\b)${speciesValue}`).test(lower);
  // A stated pH/pOH plus a stated concentration is overdetermined here;
  // ignoring either value can silently answer from inconsistent data.
  if (known.size === 1 && /(?:10\s*\^\s*\(?\s*-?\d+|\b0[.,]0*1\b)/.test(lower)) return null;
  if (hasHPlus === hasOHMinus) return null; // Neither or ambiguous both

  // Check scientific notation: optional coefficient × 10^(-n)
  const sciMatch = lower.match(/(?:(\d+(?:[.,]\d+)?)\s*[x×*·]\s*)?10\s*\^\s*\(?\s*(-?\d+)\s*\)?/);
  const decMatch = !sciMatch ? lower.match(/\b(0[.,]0*1)\b/) : null;

  let exponent: number | null = null;
  if (sciMatch) {
    if (sciMatch[1]) {
      const coeff = parseFloat(sciMatch[1].replace(",", "."));
      if (!Number.isFinite(coeff) || Math.abs(coeff - 1) > 1e-9) {
        // Non-unit coefficient (e.g. 2 × 10^-4 -> 4 - log 2): escalate to DeepSeek
        return null;
      }
    }
    const exp = parseInt(sciMatch[2], 10);
    if (!Number.isInteger(exp) || exp > 0 || exp < -14) return null;
    exponent = -exp;
  } else if (decMatch) {
    const decimals = decMatch[1].split(/[.,]/)[1] || "";
    if (!/^0*1$/.test(decimals) || decimals.length > 14) return null;
    exponent = decimals.length;
  } else {
    return null;
  }

  if (exponent === null || exponent < 0 || exponent > 14) return null;

  if (hasHPlus) {
    if (asksPh) {
      return {
        answer: String(exponent),
        category: "KIMIA",
        confidence: 1,
        explanation: `pH = -log[H+] = -log(10^-${exponent}) = ${exponent}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    const poh = 14 - exponent;
    return {
      answer: String(poh),
      category: "KIMIA",
      confidence: 1,
      explanation: `pH = -log[H+] = ${exponent}, sehingga pOH = 14 - ${exponent} = ${poh}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // hasOHMinus
  if (asksPoh) {
    return {
      answer: String(exponent),
      category: "KIMIA",
      confidence: 1,
      explanation: `pOH = -log[OH-] = -log(10^-${exponent}) = ${exponent}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  const ph = 14 - exponent;
  return {
    answer: String(ph),
    category: "KIMIA",
    confidence: 1,
    explanation: `pOH = -log[OH-] = ${exponent}, sehingga pH = 14 - ${exponent} = ${ph}.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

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
  if (!res && /\b(keliling|luas|volume|lingkaran|jari-jari|diameter|kubus|balok|tabung|kerucut|bola|prisma|limas|persegi|segitiga)\b/i.test(targetQuestion)) {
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
    if (expr) {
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
  if (!res) res = solveGeometry(targetQuestion);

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
  if (!res) res = solveSpeedDistanceTime(targetQuestion);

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
    const cleanAnswer = res.answer.trim().toLowerCase();
    for (const [optKey, optVal] of Object.entries(options)) {
      const cleanOpt = optVal.trim().toLowerCase();
      if (cleanOpt === cleanAnswer || cleanOpt.startsWith(cleanAnswer) || cleanAnswer.startsWith(cleanOpt)) {
        res = {
          ...res,
          selectedOption: optKey,
          answer: `${optKey}. ${optVal}`,
          explanation: `${res.explanation} (Cocok dengan opsi ${optKey})`,
        };
        break;
      }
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
  const detResult = solveDeterministicMath(rawQuestion);
  if (detResult) return detResult;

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
      if (cleanOpt === cleanAnswer || cleanOpt.startsWith(cleanAnswer) || cleanAnswer.startsWith(cleanOpt)) {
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
