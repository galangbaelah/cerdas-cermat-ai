/**
 * Pure shared math primitives for both server (`server/localMath.ts`) and browser
 * (`src/utils/mathSolver.ts`, `src/utils/browserWordMath.ts`).
 */

import { splitListedOptions } from "../listedOptions";

export interface MultipleChoiceParsed {
  cleanQuestion: string;
  options: Record<string, string>; // e.g. { A: "50", B: "75", C: "100", D: "125" }
}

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

export function gcdNum(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function lcmNum(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round(a) * Math.round(b)) / gcdNum(a, b);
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
    }
    const p = BigInt(-exponent);
    return new Fraction(this.den ** p, this.num ** p);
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

export function parseIndoNumber(raw: string): number {
  const cleaned = raw.trim().replace(/\s+/g, "");
  // Thousands dot pattern e.g. 160.000 or 1.250.000
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(cleaned)) {
    return parseFloat(cleaned.replace(/\./g, "").replace(",", "."));
  }
  // Indonesian decimal comma e.g. 2,5
  if (/^\d+,\d+$/.test(cleaned)) {
    return parseFloat(cleaned.replace(",", "."));
  }
  return parseFloat(cleaned);
}

export function formatMathNumber(val: number): string {
  if (!Number.isFinite(val)) return "";
  const rounded = Math.round(val * 10000) / 10000;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
    return String(Math.round(rounded));
  }
  return String(parseFloat(rounded.toFixed(4)));
}

export function formatGroupedIndoNumber(val: number): string {
  if (!Number.isFinite(val)) return "";
  const rounded = Math.round(val * 10000) / 10000;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
    return String(Math.round(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  const [intPart, decPart] = parseFloat(rounded.toFixed(4)).toString().split(".");
  return `${intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${decPart}`;
}

export function formatRupiah(val: number, options?: { compactPrefix?: boolean }): string {
  const formatted = Math.round(val).toLocaleString("id-ID");
  return options?.compactPrefix ? `Rp${formatted}` : `Rp ${formatted}`;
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
  s = s.replace(/rp\.?\s*(\d{1,3}(?:\.\d{3})+)/gi, (_, num) => num.replace(/\./g, ""));

  // 2. Standalone thousands separator: e.g. 50.000 or 1.000.000
  s = s.replace(/\b(\d{1,3})\.(\d{3})(?:\.(\d{3}))*\b/g, (match) => match.replace(/\./g, ""));

  // 3. Indonesian decimal comma: digits immediately followed by comma and digits (no space)
  s = s.replace(/(\d+),(\d+)/g, "$1.$2");

  return s;
}

/**
 * Separates multiple choice options (A. B. C. D. E.) from question text.
 * Handles inline fused tokens like "?A.", "AfrikaB.", "Hiu PausC." while preserving
 * proper abbreviations when fewer than 2 options exist.
 */
export function extractMultipleChoice(text: string): MultipleChoiceParsed {
  if (!text) return { cleanQuestion: "", options: {} };
  const options: Record<string, string> = {};

  const listed = splitListedOptions(text);
  if (listed) return { cleanQuestion: listed.stem, options: Object.fromEntries(listed.options) };

  const normalizedText = text.replace(/([^\s\n])([A-Ea-e][\.\:\)])/g, "$1 $2");
  const optionRegex =
    /(?:^|[\s\n;,])(?:(?:\(?([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])[\.\:]))\s*([^A-Ea-e\n\(\[\.,:][^\n]*?)(?=(?:[\s\n;,](?:\(?[A-Ea-e]\)|\[[A-Ea-e]\]|[A-Ea-e][\.\:]))|$)/g;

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
      const firstKeyMatch = text.match(/(?:^|[\s\n;,?]|\b)(?:\(?([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])[\.\:])/);
      if (firstKeyMatch && firstKeyMatch.index !== undefined && firstKeyMatch.index > 0) {
        cleanQuestion = text.slice(0, firstKeyMatch.index).trim();
      }
    }
  }

  return { cleanQuestion, options };
}

export function findMatchingBrace(str: string, openPos: number): number {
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
              result += `((${replaceLatexFractions(rawNum)}) / (${replaceLatexFractions(rawDen)}))`;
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

/** Nilai π yang ditulis di soal; "unparsed" bila disebut tetapi tidak terbaca pasti. */
export function parseExplicitPi(lower: string): number | 'unparsed' | null {
  const m = lower.match(/(?:π|\bpi\b)\s*(?:=|≈|~|sama\s+dengan|adalah|sebesar|bernilai|:)?\s*(\d+)\s*\/\s*(\d+)/)
    || lower.match(/(?:π|\bpi\b)\s*(?:=|≈|~|sama\s+dengan|adalah|sebesar|bernilai|:)\s*(\d+(?:[.,]\d+)?)/)
    || lower.match(/(?:π|\bpi\b)\s+(3[.,]1\d*)/);
  if (m) return m[2] ? Number(m[1]) / Number(m[2]) : parseIndoNumber(m[1]);
  // π mentioned together with a fraction/decimal nearby but not parseable above
  if (/(?:π|\bpi\b)/.test(lower) && /\d+\s*\/\s*\d+|\d+[.,]\d+/.test(lower)) return 'unparsed';
  return null;
}
