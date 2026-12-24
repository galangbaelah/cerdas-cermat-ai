/**
 * Client & Server Compatible Math Solver Module
 * Location: src/utils/mathSolver.ts
 *
 * Covers:
 * 1. Indonesian Number Normalization (2,5 -> 2.5, Rp 50.000 -> 50000)
 * 2. Multiple Choice Clean Extraction & Matching (A, B, C, D)
 * 3. Arithmetic & Exact Rational Fractions (+, -, *, /, ^, %, ! postfix factorial e.g. -1x8!)
 * 4. Sequences & Series (Barisan & Deret Aritmatika Un/Sn, Geometri, Pola Bilangan, Fibonacci)
 * 5. Algebraic Function & Variable Substitution (f(x) = 3x - 5 -> f(4); jika x = 3, y = -2, 2x^2 - 3y)
 * 6. Scale & Ratio (Skala Peta, Perbandingan Senilai)
 * 7. Probability & Sets (Peluang Dadu/Koin/Kartu, Himpunan)
 * 8. Number Theory (FPB, KPK, Prima, Faktor)
 * 9. Geometry, Statistics, Algebra, Trigonometry
 */

export interface MathSolverResult {
  answer: string;
  category: "MATEMATIKA" | "FISIKA" | "LOGIKA" | "PENGETAHUAN UMUM" | string;
  confidence: 1;
  explanation: string;
  engine: "LOCAL";
  latencyMs: number;
  extractedExpression?: string;
  isFraction?: boolean;
  selectedOption?: string;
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

export function extractMultipleChoice(text: string): { cleanQuestion: string; options: Record<string, string> } {
  if (!text) return { cleanQuestion: "", options: {} };
  const options: Record<string, string> = {};

  const normalizedText = text.replace(/([?!.;:\d\)\]])([A-E][\.\:\)])/g, "$1 $2");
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
  if (Object.keys(options).length >= 2 && firstOptionIndex > 0) {
    cleanQuestion = normalizedText.slice(0, firstOptionIndex).trim();
  }

  return { cleanQuestion, options };
}

export function normalizeIndonesianNumbers(text: string): string {
  if (!text) return "";
  let s = text;

  s = s.replace(/rp\.?\s*(\d{1,3}(?:\.\d{3})+)/gi, (_, num) => {
    return num.replace(/\./g, "");
  });

  s = s.replace(/\b(\d{1,3})\.(\d{3})(?:\.(\d{3}))*\b/g, (match) => {
    return match.replace(/\./g, "");
  });

  s = s.replace(/(\d+),(\d+)/g, "$1.$2");
  return s;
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

const INDO_UNITS_1_9: Record<string, number> = {
  satu: 1,
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  delapan: 8,
  sembilan: 9,
};

const INDO_NUM_WORD_RE_PART =
  "(?:nol|kosong|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|belas|puluh|seratus|ratus|seribu|ribu|sejuta|juta)";

function parseIndonesianNumberTokenSeq(tokens: string[]): number | null {
  if (tokens.length === 0) return null;
  if (tokens.length === 1) {
    const first = tokens[0].toLowerCase();
    if (first === "nol" || first === "kosong") return 0;
  }

  let total = 0;
  let group = 0;
  let pendingUnit: number | null = null;
  let hasHundreds = false;
  let hasPuluh = false;
  let hasTensOrBelow = false;
  let seenScaleRibu = false;
  let seenScaleJuta = false;

  for (const rawTok of tokens) {
    const t = rawTok.toLowerCase();
    if (t === "nol" || t === "kosong") {
      return null;
    } else if (INDO_UNITS_1_9[t] !== undefined) {
      if (pendingUnit !== null || hasTensOrBelow) return null;
      pendingUnit = INDO_UNITS_1_9[t];
    } else if (t === "sepuluh" || t === "sebelas") {
      if (pendingUnit !== null || hasPuluh || hasTensOrBelow) return null;
      group += t === "sepuluh" ? 10 : 11;
      hasTensOrBelow = true;
    } else if (t === "belas") {
      if (pendingUnit === null || pendingUnit < 2 || pendingUnit > 9 || hasPuluh || hasTensOrBelow) return null;
      group += pendingUnit + 10;
      pendingUnit = null;
      hasTensOrBelow = true;
    } else if (t === "puluh") {
      if (pendingUnit === null || pendingUnit < 2 || pendingUnit > 9 || hasPuluh || hasTensOrBelow) return null;
      group += pendingUnit * 10;
      pendingUnit = null;
      hasPuluh = true;
    } else if (t === "ratus") {
      if (pendingUnit === null || pendingUnit < 2 || pendingUnit > 9 || hasHundreds || hasPuluh || hasTensOrBelow) {
        return null;
      }
      group += pendingUnit * 100;
      pendingUnit = null;
      hasHundreds = true;
    } else if (t === "seratus") {
      if (pendingUnit !== null || hasHundreds || hasPuluh || hasTensOrBelow || group !== 0) return null;
      group += 100;
      hasHundreds = true;
    } else if (t === "ribu") {
      if (seenScaleRibu) return null;
      const g = group + (pendingUnit ?? 0);
      if (g <= 0) return null;
      total += g * 1000;
      group = 0;
      pendingUnit = null;
      hasHundreds = false;
      hasPuluh = false;
      hasTensOrBelow = false;
      seenScaleRibu = true;
    } else if (t === "seribu") {
      if (seenScaleRibu || total !== 0 || group !== 0 || pendingUnit !== null) return null;
      total += 1000;
      seenScaleRibu = true;
    } else if (t === "juta") {
      if (seenScaleJuta || seenScaleRibu) return null;
      const g = group + (pendingUnit ?? 0);
      if (g <= 0) return null;
      total += g * 1000000;
      group = 0;
      pendingUnit = null;
      hasHundreds = false;
      hasPuluh = false;
      hasTensOrBelow = false;
      seenScaleJuta = true;
    } else if (t === "sejuta") {
      if (seenScaleJuta || seenScaleRibu || total !== 0 || group !== 0 || pendingUnit !== null) return null;
      total += 1000000;
      seenScaleJuta = true;
    } else {
      return null;
    }
  }

  return total + group + (pendingUnit ?? 0);
}

function hasArithmeticOperatorContext(text: string): boolean {
  const operand = `(?:\\d+(?:[.,]\\d+)?|\\b${INDO_NUM_WORD_RE_PART}\\b)`;
  if (new RegExp(`${operand}\\s*[+*×÷/^]\\s*${operand}`, "i").test(text)) return true;
  if (new RegExp(`${operand}\\s+[xX]\\s+${operand}`).test(text)) return true;
  if (new RegExp(`${operand}\\s*-\\s*${operand}`, "i").test(text)) return true;
  if (/[+*×÷/^]\s*\d|\d\s*[+*×÷/^]|[+\-*/^]\s*\(|\)\s*[+\-*/^]/.test(text)) return true;
  if (/\b(?:ditambah|tambah|plus|dikurangi|dikali|dibagi)\b/i.test(text)) return true;
  if (new RegExp(`${operand}\\s+(?:kurang|kali|bagi|minus|pangkat)\\s+${operand}`, "i").test(text)) return true;
  return false;
}

/**
 * Safely converts Indonesian number words ("sembilan", "sepuluh", "dua puluh lima", etc.)
 * to ASCII digits ONLY when an unambiguous arithmetic operator context is present.
 */
export function convertIndonesianWordNumbersInArithmetic(text: string): string {
  if (!text || typeof text !== "string") return text;
  if (!hasArithmeticOperatorContext(text)) return text;

  const spanRegex = new RegExp(`\\b(${INDO_NUM_WORD_RE_PART}(?:\\s+${INDO_NUM_WORD_RE_PART})*)\\b`, "gi");
  return text.replace(spanRegex, (match, _grp, offset, fullStr) => {
    const start = Number(offset);
    const str = String(fullStr);
    const before = str.slice(Math.max(0, start - 16), start);
    const after = str.slice(start + match.length, start + match.length + 16);

    // Protect fractions like "tiga per empat", ordinal/legal phrases like "ke dua", "sila dua", "pasal dua"
    if (/(?:^|\s)(?:per|ke-?|sila|pasal|ayat|bab|abad|peringkat|urutan|juara)\s*$/i.test(before)) {
      return match;
    }
    if (/^\s*per\b/i.test(after)) {
      return match;
    }

    const tokens = match.trim().split(/\s+/);
    const val = parseIndonesianNumberTokenSeq(tokens);
    if (val === null) return match;
    return String(val);
  });
}

export function normalizeLatex(text: string): string {
  if (!text) return "";
  let s = text.trim();

  s = normalizeIndonesianNumbers(s);
  s = s.replace(/```(?:math|latex)?\s*([\s\S]*?)```/gi, "$1");
  s = s.replace(/`([^`]+)`/g, "$1");
  s = replaceLatexFractions(s);
  s = convertIndonesianWordNumbersInArithmetic(s);

  s = s.replace(/\bakar\s+pangkat\s+(?:3|tiga)\s+(?:dari\s+)?(?:\(\s*(\d+(?:\.\d+)?)\s*\)|(\d+(?:\.\d+)?))/gi, (_, p1, p2) => `cbrt(${p1 || p2})`);
  s = s.replace(/\bakar\s+kubik\s+(?:dari\s+)?(?:\(\s*(\d+(?:\.\d+)?)\s*\)|(\d+(?:\.\d+)?))/gi, (_, p1, p2) => `cbrt(${p1 || p2})`);
  s = s.replace(/\bakar\s+(?!pangkat\s+(?:[4-9]|\d{2,}|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\b)(?:pangkat\s+(?:2|dua)\s+|kuadrat\s+)?(?:dari\s+)?(?:\(\s*(\d+(?:\.\d+)?)\s*\)|(\d+(?:\.\d+)?))/gi, (_, p1, p2) => `sqrt(${p1 || p2})`);
  s = s.replace(/(\d+(?:\.\d+)?|\))\s+kuadrat\b/gi, "($1 ^ 2)");
  s = s.replace(/(\d+(?:\.\d+)?|\))\s+kubik\b/gi, "($1 ^ 3)");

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

  s = s.replace(/(\d|\))\s*[xX]\s*(?=\d|\()/g, "$1 * ");
  s = s.replace(/(\d|\))\s+[xX]\s+(?=-\d)/g, "$1 * ");
  s = s.replace(/\*\*/g, "^");
  s = s.replace(/\b(?:persen|percent)\b/gi, "%");

  s = s.replace(/(\d+(?:\.\d+)?)\s*%\s*(?:dari|of)\s*(\d+(?:\.\d+)?)/gi, "(($1 / 100) * $2)");
  s = s.replace(/(\d+(?:\.\d+)?)\s*%\s*\*\s*(\d+(?:\.\d+)?)/g, "(($1 / 100) * $2)");

  s = s
    .replace(/\s+dikali\s+/gi, " * ")
    .replace(/\s+kali\s+/gi, " * ")
    .replace(/\s+dibagi\s+/gi, " / ")
    .replace(/\s+bagi\s+/gi, " / ")
    .replace(/\s+ditambah\s+/gi, " + ")
    .replace(/\s+tambah\s+/gi, " + ")
    .replace(/\s+plus\s+/gi, " + ")
    .replace(/\s+dikurangi\s+/gi, " - ")
    .replace(/\s+kurang(?!\s+(?:dari|lebih)\b)\s+/gi, " - ")
    .replace(/\s+minus\s+/gi, " - ")
    .replace(/\s+pangkat\s+/gi, " ^ ");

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

  // Normalize LaTeX trig commands and degree markers before compound trig wrapping
  s = s.replace(/\\(sin|cos|tan|csc|sec|cot)\b/gi, "$1");
  s = s.replace(/\^\s*\{\s*\\?(?:circ|degree)\s*\}|\^\s*\\(?:circ|degree)\b|\\(?:circ|degree)\b/gi, "°");
  s = s.replace(/(\d|\))\s*(?=(?:sin|cos|tan|sqrt|cbrt|abs|logbase|logten|nroot)\b)/gi, "$1 * ");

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

function isStrictArithmeticString(expr: string): boolean {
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
  // "10^-2" and return "1/100" instead of the target pH/pOH value. This
  // mirrors the server guard; the server chemistry solver owns the answer.
  if (/\b(?:pH|pOH)\b/i.test(raw) || /\bkonsentrasi\s+ion\b/i.test(raw) || /\[\s*(?:H\+|OH[-–−])\s*\]/i.test(raw)) {
    return null;
  }

  const algebraicProbe = raw
    .replace(/(\d|\))\s*[xX]\s*(?=\d|\()/g, "$1 * ")
    .replace(/(\d|\))\s+[xX]\s+(?=-\d)/g, "$1 * ")
    .replace(/\s*=\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilainya|\?+|\.{2,}|_+)?\s*\?*\s*$/i, "");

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
      let cleaned = normalizeLatex(candidateInner);
      cleaned = cleanExpressionEnds(cleaned);
      if (isStrictArithmeticString(cleaned)) return cleaned;
    }
  }

  let normalized = raw
    .replace(/\\\(|\\\)|\\\[|\\\]/g, " ")
    .replace(/^(?:no\.?\s*)?\d{1,3}\s*[\.\)]\s+(?=[a-zA-Z√∛\\(])/i, "")
    .trim();
  normalized = normalizeLatex(normalized);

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
  if (isStrictArithmeticString(directCandidate)) return directCandidate;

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
            if (isStrictArithmeticString(slice) && (!bestBalanced || slice.length > bestBalanced.length)) {
              bestBalanced = slice;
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
    if (isStrictArithmeticString(candidate)) {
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

function evaluateArithmeticTokens(expr: string): Fraction | null {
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

  const result = parseAddSub();
  if (pos !== tokens.length) return null;
  return result;
}

export function solveQuadraticQuery(rawTarget: string): MathSolverResult | null {
  const clean = rawTarget
    .replace(/\\\(|\\\)|\\\[|\\\]|\$/g, " ")
    .replace(/[−–—]/g, "-")
    .replace(/²/g, "^2")
    .replace(/\\cdot|\\times/g, "*")
    .trim();

  if ((clean.match(/=/g) || []).length !== 1) return null;

  const fullMatch = clean.match(
    /(-?\d*)\s*([a-z])\s*\^\s*2\s*([+-]\s*\d*)\s*\2(?:\s*([+-]\s*\d+))?\s*=\s*(-?\d+)(?=$|[\s,.;:?!)])/i
  );
  const noLinearMatch = !fullMatch
    ? clean.match(/(-?\d*)\s*([a-z])\s*\^\s*2(?:\s*([+-]\s*\d+))?\s*=\s*(-?\d+)(?=$|[\s,.;:?!)])/i)
    : null;

  const m = fullMatch || noLinearMatch;
  if (!m) return null;

  const aStr = m[1].trim();
  const a = aStr === "-" ? -1 : aStr === "+" ? 1 : aStr !== "" ? parseInt(aStr, 10) : 1;
  const varName = m[2].toLowerCase();
  if (varName === "e" || varName === "i") return null;

  let b = 0;
  let cLhs = 0;
  let rhs = 0;
  if (fullMatch) {
    const bStr = fullMatch[3].replace(/\s+/g, "");
    b = bStr === "+" ? 1 : bStr === "-" ? -1 : bStr !== "" ? parseInt(bStr, 10) : 1;
    cLhs = fullMatch[4] ? parseInt(fullMatch[4].replace(/\s+/g, ""), 10) : 0;
    rhs = parseInt(fullMatch[5], 10);
  } else if (noLinearMatch) {
    cLhs = noLinearMatch[3] ? parseInt(noLinearMatch[3].replace(/\s+/g, ""), 10) : 0;
    rhs = parseInt(noLinearMatch[4], 10);
  }

  const c = cLhs - rhs;
  if (!Number.isFinite(a) || a === 0 || !Number.isFinite(b) || !Number.isFinite(c)) return null;

  const D = b * b - 4 * a * c;
  const eqRemoved = clean.toLowerCase().replace(m[0].toLowerCase(), " ").replace(/\s+/g, " ").trim();
  const sumFrac = new Fraction(BigInt(-b), BigInt(a));
  const prodFrac = new Fraction(BigInt(c), BigInt(a));

  // 1. Discriminant
  if (/\b(?:diskriminan(?:nya)?|nilai\s+d)\b/i.test(eqRemoved)) {
    return {
      answer: String(D),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Diskriminan D = b² - 4ac = (${b})² - 4(${a})(${c}) = ${D}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2. Count of real roots
  if (/\bbanyak(?:nya)?\s+akar\b|\bjumlah\s+akar\s+real\s+(?:yang\s+)?berbeda\b/i.test(eqRemoved)) {
    const cnt = D > 0 ? "2" : D === 0 ? "1" : "0";
    return {
      answer: cnt,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Karena D = ${D} (${D > 0 ? "> 0" : D === 0 ? "= 0" : "< 0"}), banyaknya akar real adalah ${cnt}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 3. Sum of reciprocals: 1/x1 + 1/x2 = -b/c
  if (
    new RegExp(`1\\s*\\/\\s*${varName}_?1\\s*\\+\\s*1\\s*\\/\\s*${varName}_?2|\\bkebalikan\\s+akar`, "i").test(
      eqRemoved
    )
  ) {
    if (c === 0) return null;
    const invSum = new Fraction(BigInt(-b), BigInt(c));
    return {
      answer: invSum.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `1/${varName}₁ + 1/${varName}₂ = (${varName}₁ + ${varName}₂)/(${varName}₁·${varName}₂) = -b/c = ${invSum.toString()}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 4. Sum of squares of roots: x1^2 + x2^2 = (-b/a)^2 - 2(c/a)
  if (
    new RegExp(
      `\\bjumlah\\s+kuadrat\\s+akar|${varName}_?1\\s*\\^\\s*2\\s*\\+\\s*${varName}_?2\\s*\\^\\s*2|${varName}₁\\s*\\^\\s*2\\s*\\+\\s*${varName}₂\\s*\\^\\s*2`,
      "i"
    ).test(eqRemoved)
  ) {
    const sumSq = sumFrac.pow(2).sub(prodFrac.mul(new Fraction(2n, 1n)));
    return {
      answer: sumSq.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${varName}₁² + ${varName}₂² = (${varName}₁ + ${varName}₂)² - 2(${varName}₁·${varName}₂) = (${sumFrac.toString()})² - 2(${prodFrac.toString()}) = ${sumSq.toString()}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 5. Sum of roots (Vieta): x1 + x2 = -b/a
  if (
    new RegExp(
      `\\bjumlah\\s+(?:dari\\s+)?(?:kedua\\s+|semua\\s+)?akar(?:[-\\s]?akar)?(?:nya)?\\b|${varName}_?1\\s*\\+\\s*${varName}_?2|${varName}₁\\s*\\+\\s*${varName}₂|\\\\alpha\\s*\\+\\s*\\\\beta`,
      "i"
    ).test(eqRemoved)
  ) {
    if (/\bakar\s+real\b/i.test(eqRemoved) && D < 0) return null;
    return {
      answer: sumFrac.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Jumlah akar persamaan kuadrat (${varName}₁ + ${varName}₂) = -b/a = -(${b})/${a} = ${sumFrac.toString()}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 6. Product of roots (Vieta): x1 * x2 = c/a
  if (
    new RegExp(
      `\\b(?:hasil\\s+kali|perkalian|kali)\\s+(?:kedua\\s+|semua\\s+)?akar(?:[-\\s]?akar)?(?:nya)?\\b|${varName}_?1\\s*(?:\\*|\\.|×)?\\s*${varName}_?2|${varName}₁\\s*(?:\\*|\\.|×)?\\s*${varName}₂|\\\\alpha\\s*(?:\\*|\\.|\\\\cdot)?\\s*\\\\beta`,
      "i"
    ).test(eqRemoved)
  ) {
    if (/\bakar\s+real\b/i.test(eqRemoved) && D < 0) return null;
    return {
      answer: prodFrac.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Hasil kali akar persamaan kuadrat (${varName}₁ · ${varName}₂) = c/a = ${c}/${a} = ${prodFrac.toString()}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 7. Difference of roots: |x1 - x2| = sqrt(D) / |a|
  if (
    new RegExp(
      `\\bselisih\\s+(?:kedua\\s+)?akar(?:[-\\s]?akar)?(?:nya)?\\b|\\|?\\s*${varName}_?1\\s*-\\s*${varName}_?2\\s*\\|?`,
      "i"
    ).test(eqRemoved)
  ) {
    if (D < 0) return null;
    const sd = Math.round(Math.sqrt(D));
    if (sd * sd === D) {
      const diffFrac = new Fraction(BigInt(sd), BigInt(Math.abs(a)));
      return {
        answer: diffFrac.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Selisih akar |${varName}₁ - ${varName}₂| = √D / |a| = √${D} / ${Math.abs(a)} = ${diffFrac.toString()}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    return null;
  }

  // 8. Largest / smallest root when D is a perfect square
  if (D >= 0 && /\bakar\s+(?:terbesar|terkecil|maksimum|minimum)\b/i.test(eqRemoved)) {
    const sd = Math.round(Math.sqrt(D));
    if (sd * sd === D) {
      const r1 = new Fraction(BigInt(-b + sd), BigInt(2 * a));
      const r2 = new Fraction(BigInt(-b - sd), BigInt(2 * a));
      const larger = r1.toNumber() >= r2.toNumber() ? r1 : r2;
      const smaller = r1.toNumber() <= r2.toNumber() ? r1 : r2;
      const picked = /\b(?:terbesar|maksimum)\b/i.test(eqRemoved) ? larger : smaller;
      return {
        answer: picked.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Akar-akarnya adalah ${r1.toString()} dan ${r2.toString()}, sehingga yang diminta adalah ${picked.toString()}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    return null;
  }

  // Guard: if the question asks for any other custom expression of roots, let AI handle it
  if (
    new RegExp(
      `(?:${varName}_?[12]|${varName}[₁₂]|\\\\alpha|\\\\beta|salah\\s+satu|berkebalikan|dua\\s+kali|tiga\\s+kali|kuadrat|jumlah|selisih|kali|diskriminan)`,
      "i"
    ).test(eqRemoved)
  ) {
    return null;
  }

  // 9. Standard roots output when asking for the roots themselves
  if (D >= 0) {
    const sqrtD = Math.sqrt(D);
    const x1 = (-b + sqrtD) / (2 * a);
    const x2 = (-b - sqrtD) / (2 * a);
    const resStr = x1 === x2 ? `${varName} = ${x1}` : `${varName}1 = ${x1}, ${varName}2 = ${x2}`;
    return {
      answer: resStr,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Akar persamaan kuadrat = ${resStr}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

function extractPolygonInfo(cleanLower: string): { sides: number; label: string } | null {
  const namedPolygons: Array<[RegExp, number, string]> = [
    [/\b(?:segitiga|segi\s*tiga|trigon)\b/i, 3, "segitiga"],
    [/\b(?:segiempat|segi\s*empat|persegi\s+panjang|bujur\s+sangkar|jajar\s*genjang|belah\s+ketupat|layang[\s-]+layang|trapesium|kuadrilateral)\b/i, 4, "segi empat"],
    [/(?<!(?:cm|mm|dm|m|km|sentimeter|milimeter|desimeter|meter|kilometer)\s+)\bpersegi\b/i, 4, "persegi"],
    [/\b(?:segilima|segi\s+lima|pentagon)\b/i, 5, "segi lima"],
    [/\b(?:segienam|segi\s+enam|heksagon|hexagon)\b/i, 6, "segi enam"],
    [/\b(?:segitujuh|segi\s+tujuh|heptagon)\b/i, 7, "segi tujuh"],
    [/\b(?:segidelapan|segi\s+delapan|oktagon|octagon)\b/i, 8, "segi delapan"],
    [/\b(?:segisembilan|segi\s+sembilan|nonagon|enneagon)\b/i, 9, "segi sembilan"],
    [/\b(?:segisepuluh|segi\s+sepuluh|dekagon|decagon)\b/i, 10, "segi sepuluh"],
    [/\b(?:segisebelas|segi\s+sebelas|undekagon|hendekagon)\b/i, 11, "segi sebelas"],
    [/\b(?:segiduabelas|segi\s+dua\s+belas|dodekagon|dodecagon)\b/i, 12, "segi dua belas"],
  ];

  for (const [re, sides, label] of namedPolygons) {
    if (re.test(cleanLower)) return { sides, label };
  }

  const numMatch = cleanLower.match(/\bsegi[\s-]*(\d+)\b|\b(\d+)[\s-]?gon\b/i);
  if (numMatch) {
    const n = parseInt(numMatch[1] || numMatch[2], 10);
    if (n >= 3 && n <= 1000) return { sides: n, label: `segi-${n}` };
  }

  const wordSpanMatch = cleanLower.match(/\bsegi[\s-]+([a-z]+(?:\s+[a-z]+){0,3})/i);
  if (wordSpanMatch) {
    const words = wordSpanMatch[1].trim().split(/\s+/);
    for (let len = words.length; len >= 1; len--) {
      const slice = words.slice(0, len);
      const val = parseIndonesianNumberTokenSeq(slice);
      if (val !== null && val >= 3 && val <= 1000) {
        return { sides: val, label: `segi ${slice.join(" ")}` };
      }
    }
  }

  return null;
}

export function solvePolygonAnglesAndDiagonals(rawTarget: string): MathSolverResult | null {
  const clean = rawTarget.toLowerCase().replace(/\s+/g, " ").trim();
  if (
    /\b(?:siku-?siku|luas|keliling|volume|tinggi|alas|jari-?jari|diameter|apotema|panjang\s+sisi|sisi\s+miring|sudut\s+pusat|sudut\s+keliling|perbandingan|kubus|balok|prisma|limas|tabung|kerucut|bola|lingkaran)\b/i.test(
      clean
    )
  ) {
    return null;
  }

  const poly = extractPolygonInfo(clean);
  if (!poly) return null;
  const { sides, label } = poly;

  // 1. Diagonal count
  if (
    /\b(?:banyak(?:nya)?|jumlah|ada\s+berapa)\s+diagonal\b/i.test(clean) &&
    !/\b(?:ruang|bidang)\b/i.test(clean)
  ) {
    const diag = (sides * (sides - 3)) / 2;
    return {
      answer: String(diag),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Banyak diagonal ${label} = n(n - 3)/2 = ${sides}(${sides} - 3)/2 = ${diag}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2. Exterior angles
  if (/\bsudut\s+luar\b/i.test(clean)) {
    if (
      /\b(?:setiap|tiap|masing-masing|satu|sebuah)\b/i.test(clean) ||
      (/\bberaturan\b/i.test(clean) && !/\b(?:jumlah|total|seluruh)\b/i.test(clean))
    ) {
      const eachExt = 360 / sides;
      const fmt = Number.isInteger(eachExt) ? String(eachExt) : String(parseFloat(eachExt.toFixed(4)));
      return {
        answer: `${fmt} derajat`,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Besar setiap sudut luar ${label} beraturan = 360° / ${sides} = ${fmt}°.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/\b(?:jumlah|total|seluruh)\b/i.test(clean)) {
      return {
        answer: "360 derajat",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Jumlah besar sudut luar setiap segi banyak konveks selalu 360°.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 3. Each interior angle (regular polygon)
  if (
    /\b(?:besar|ukuran|nilai)\s+(?:setiap|tiap|masing-masing|satu|sebuah)\s+sudut(?:\s+dalam)?\b/i.test(clean) ||
    (/\bberaturan\b/i.test(clean) &&
      /\b(?:besar|ukuran|nilai)\s+sudut(?:\s+dalam)?\b/i.test(clean) &&
      !/\b(?:jumlah|total|seluruh)\b/i.test(clean))
  ) {
    const eachInt = ((sides - 2) * 180) / sides;
    const fmt = Number.isInteger(eachInt) ? String(eachInt) : String(parseFloat(eachInt.toFixed(4)));
    return {
      answer: `${fmt} derajat`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Besar setiap sudut dalam ${label} beraturan = ((${sides} - 2) × 180°) / ${sides} = ${fmt}°.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 4. Sum of interior angles: (n - 2) * 180
  if (
    /\b(?:jumlah|total|seluruh)\s+(?:besar\s+|seluruh\s+)?sudut(?:\s+dalam)?\b/i.test(clean) &&
    !/\b(?:titik\s+sudut|banyak(?:nya)?\s+sudut)\b/i.test(clean)
  ) {
    const totalDeg = (sides - 2) * 180;
    return {
      answer: `${totalDeg} derajat`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Jumlah sudut dalam ${label} = (${sides} - 2) × 180° = ${totalDeg}°.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 5. Vertex / side count (when explicitly asking for titik sudut / sisi / banyak sudut)
  if (
    (/\b(?:banyak(?:nya)?|jumlah|ada\s+berapa)\s+(?:titik\s+sudut|sisi)\b/i.test(clean) ||
      /\b(?:banyak(?:nya)?|ada\s+berapa)\s+sudut\b/i.test(clean)) &&
    !/\b(?:dalam|besar|derajat)\b/i.test(clean)
  ) {
    return {
      answer: String(sides),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${label} memiliki ${sides} sisi / titik sudut.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

export function solveMath(rawQuestion: string): MathSolverResult | null {
  if (!rawQuestion || typeof rawQuestion !== "string") return null;

  // Extract multiple choice
  const { cleanQuestion, options } = extractMultipleChoice(rawQuestion);
  const target = cleanQuestion || rawQuestion;

  let res: MathSolverResult | null = null;

  // 1. Suku ke-n / Sequences
  const sukuKeMatch = target.match(/(?:suku\s+ke-(\d+)|u_?(\d+))\s+(?:dari\s+)?(?:barisan|deret)?\s*[:\s]?\s*([-\d\s,\.]+)/i);
  if (sukuKeMatch) {
    const n = parseInt(sukuKeMatch[1] || sukuKeMatch[2], 10);
    const nums = sukuKeMatch[3]
      .replace(/\.{2,}/g, " ")
      .split(/[\s,]+/)
      .filter((t) => t.length > 0)
      .map(Number)
      .filter((v) => !isNaN(v));
    if (nums.length >= 2 && n > 0) {
      const a = nums[0];
      const diff = nums[1] - nums[0];
      const isArith = nums.slice(1).every((val, idx) => Math.abs(val - nums[idx] - diff) < 1e-9);
      if (isArith) {
        const un = a + (n - 1) * diff;
        res = {
          answer: un.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Barisan aritmatika a = ${a}, b = ${diff}, Un = ${un}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      } else if (nums[0] !== 0 && nums.slice(0, -1).every((v) => v !== 0)) {
        const r = nums[1] / nums[0];
        const isGeo = nums.slice(1).every((val, idx) => Math.abs(val / nums[idx] - r) < 1e-9);
        if (isGeo && n <= 30) {
          const un = a * Math.pow(r, n - 1);
          res = {
            answer: un.toString(),
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Barisan geometri a = ${a}, r = ${r}, Un = ${un}`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
    }
  }

  // 2. Core Arithmetic, Exact Fractions, Roots, Factorials (-1x8!, etc.)
  if (!res) {
    const expr = extractMathExpression(target);
    if (expr) {
      try {
        const frac = evaluateArithmeticTokens(expr);
        if (frac !== null) {
          const wantsDecimal = /\b(?:desimal|decimal|koma)\b/i.test(rawQuestion);
          const wantsFraction = /\bpecahan(?:\s+(?:biasa|campuran|sederhana))?\b/i.test(rawQuestion);
          const exprHasDecimal = /\d+\.\d+/.test(expr);
          const exprHasSlashFraction = /\d+\s*\/\s*\d+/.test(expr);
          const preferDecimal =
            frac.den !== 1n &&
            (wantsDecimal || (!wantsFraction && exprHasDecimal && !exprHasSlashFraction));

          let answer = frac.toString();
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
              answer = `${neg ? "-" : ""}${intPart}${fracPart ? `.${fracPart}` : ""}`;
              isFraction = false;
            } else if (wantsDecimal) {
              const rounded = Math.round(frac.toNumber() * 1e6) / 1e6;
              answer = Number.isFinite(rounded) ? rounded.toString() : frac.toString();
              isFraction = false;
            }
          }

          res = {
            answer,
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `${expr} = ${answer}`,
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

  // 3. Algebra: Quadratic Equations & Root Queries (Vieta, Discriminant, Roots)
  if (!res) {
    res = solveQuadraticQuery(target);
  }

  // 3b. Polygon Interior/Exterior Angle Sums & Diagonals (segi-N)
  if (!res) {
    res = solvePolygonAnglesAndDiagonals(target);
  }

  // 3c. Client-side 1-Variable Linear Equations (supports parentheses & derived expressions)
  if (!res) {
    const linClean = target.replace(/\\\(|\\\)/g, "").trim();
    if (linClean.includes("=") && !linClean.includes("^2") && !linClean.includes("²") && (linClean.match(/=/g) || []).length === 1) {
      const parseClientLin = (expr: string, varName: string): { coeff: number; constant: number } | null => {
        const s = expr
          .toLowerCase()
          .replace(/(\d+),(\d+)/g, "$1.$2")
          .replace(/\s+/g, "")
          .replace(new RegExp(`(\\d|\\))(${varName})`, "g"), "$1*$2")
          .replace(/(\d|\))\(/g, "$1*(")
          .replace(/\)\(/g, ")*(");
        if (!/^[0-9a-z+\-*/().]+$/.test(s)) return null;
        const toks = s.match(/\d+(?:\.\d+)?|[a-z]+|[+\-*/()]/g);
        if (!toks) return null;
        let p = 0;
        const parseE = (): { coeff: number; constant: number } => parseA();
        const parseP = (): { coeff: number; constant: number } => {
          const t = toks[p++];
          if (t === "(") {
            const inner = parseE();
            if (toks[p++] !== ")") throw new Error("paren");
            return inner;
          }
          if (t === "-") {
            const inner = parseP();
            return { coeff: -inner.coeff, constant: -inner.constant };
          }
          if (t === "+") return parseP();
          if (t === varName) return { coeff: 1, constant: 0 };
          const num = parseFloat(t);
          if (!isNaN(num)) return { coeff: 0, constant: num };
          throw new Error("tok");
        };
        const parseM = (): { coeff: number; constant: number } => {
          let l = parseP();
          while (p < toks.length && (toks[p] === "*" || toks[p] === "/")) {
            const op = toks[p++];
            const r = parseP();
            if (op === "*") {
              if (l.coeff !== 0 && r.coeff !== 0) throw new Error("nl");
              l = l.coeff === 0
                ? { coeff: l.constant * r.coeff, constant: l.constant * r.constant }
                : { coeff: l.coeff * r.constant, constant: l.constant * r.constant };
            } else {
              if (r.coeff !== 0 || r.constant === 0) throw new Error("div");
              l = { coeff: l.coeff / r.constant, constant: l.constant / r.constant };
            }
          }
          return l;
        };
        const parseA = (): { coeff: number; constant: number } => {
          let l = parseM();
          while (p < toks.length && (toks[p] === "+" || toks[p] === "-")) {
            const op = toks[p++];
            const r = parseM();
            l = op === "+"
              ? { coeff: l.coeff + r.coeff, constant: l.constant + r.constant }
              : { coeff: l.coeff - r.coeff, constant: l.constant - r.constant };
          }
          return l;
        };
        try {
          const out = parseE();
          return p === toks.length ? out : null;
        } catch {
          return null;
        }
      };
      const solveEqStr = (eqStr: string): { varName: string; answerStr: string } | null => {
        const dVars = Array.from(new Set((eqStr.match(/[a-zA-Z]+/g) || []).map((v) => v.toLowerCase())));
        if (dVars.length !== 1 || dVars[0].length !== 1) return null;
        const sides = eqStr.split("=");
        if (sides.length !== 2) return null;
        const vName = dVars[0];
        const l = parseClientLin(sides[0], vName);
        const r = parseClientLin(sides[1], vName);
        if (!l || !r) return null;
        const A = l.coeff - r.coeff;
        const B = r.constant - l.constant;
        if (A === 0 || isNaN(A) || isNaN(B)) return null;
        const answerStr = Number.isInteger(A) && Number.isInteger(B)
          ? new Fraction(BigInt(B), BigInt(A)).toString()
          : String(Math.round((B / A) * 1e6) / 1e6);
        return { varName: vName, answerStr };
      };

      const derivedM = linClean.match(/^(?:jika|diketahui)\s+([^,;]+?=[^,;]+?)\s*(?:,|;|maka)\s*(?:berapa(?:kah)?|tentukan|hitung(?:lah)?)?\s*(?:nilai\s+)?(?:dari\s+)?([0-9a-zA-Z+\-*/^().\s]+)\??$/i);
      if (derivedM) {
        const solvedEq = solveEqStr(derivedM[1].trim());
        if (solvedEq) {
          const tExpr = derivedM[2].trim();
          const tVars = Array.from(new Set((tExpr.match(/[a-zA-Z]+/g) || []).map((v) => v.toLowerCase())));
          if (tVars.length === 1 && tVars[0] === solvedEq.varName) {
            const sub = tExpr.toLowerCase().replace(/(\d|\))\s*([a-z])/g, "$1 * $2").replace(new RegExp(`\\b${solvedEq.varName}\\b`, "g"), `(${solvedEq.answerStr})`);
            try {
              const fVal = evaluateArithmeticTokens(sub);
              if (fVal !== null) {
                res = {
                  answer: fVal.toString(),
                  category: "MATEMATIKA",
                  confidence: 1,
                  explanation: `${solvedEq.varName} = ${solvedEq.answerStr}, maka ${tExpr} = ${fVal.toString()}`,
                  engine: "LOCAL",
                  latencyMs: 0,
                };
              }
            } catch {
              // ignore
            }
          }
        }
      } else {
        const directEq = linClean
          .replace(/^(?:jika\s+|tentukan\s+(?:nilai\s+[a-z]\s+dari\s+)?|selesaikan\s+(?:persamaan\s+)?|nilai\s+[a-z]\s+dari\s+|persamaan\s+)/i, "")
          .replace(/(?:,\s*berapakah\s+(?:nilai\s+)?[a-z]\??|\s+adalah.*|\?+)$/i, "")
          .trim();
        const solved = solveEqStr(directEq);
        if (solved) {
          res = {
            answer: solved.answerStr,
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `${solved.varName} = ${solved.answerStr}`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
    }
  }

  // 4. Number Theory: FPB & 5. KPK (N-arg + arithmetic/combined guard)
  const hasExtraMathOrBoth =
    (/[+\-*/×÷^=]|\b(?:ditambah|dikurangi|dikali|dibagi|kuadrat|pangkat|selisih|jumlah)\b/i.test(target)) ||
    (/\b(?:fpb|gcd)\b/i.test(target) && /\b(?:kpk|lcm)\b/i.test(target));

  if (!res && !hasExtraMathOrBoth) {
    const fpbMatch = target.match(/(?:fpb|gcd)\s+(?:dari\s+)?(\d+(?:\s*(?:,|dan|\s)\s*\d+)+)/i);
    if (fpbMatch && !/\b[a-z]\b/i.test(target)) {
      const vals = (fpbMatch[1].match(/\d+/g) || []).map((v) => BigInt(v));
      if (vals.length >= 2) {
        const ans = vals.reduce((acc, v) => gcd(acc, v));
        res = {
          answer: ans.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `FPB(${vals.join(", ")}) = ${ans}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // 5. KPK
  if (!res && !hasExtraMathOrBoth) {
    const kpkMatch = target.match(/(?:kpk|lcm)\s+(?:dari\s+)?(\d+(?:\s*(?:,|dan|\s)\s*\d+)+)/i);
    if (kpkMatch && !/\b[a-z]\b/i.test(target)) {
      const vals = (kpkMatch[1].match(/\d+/g) || []).map((v) => BigInt(v));
      if (vals.length >= 2) {
        const ans = vals.reduce((acc, v) => lcm(acc, v));
        res = {
          answer: ans.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `KPK(${vals.join(", ")}) = ${ans}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // 5b. Perfect Squares, Multiples in Range, and Word Vowel/Consonant Counters
  if (!res) {
    const ntClean = target.trim();
    const explicitSumNt =
      /\b(?:jumlah\s+(?:semua|seluruh|keseluruhan|total|nilai|semuanya|bilangannya)|hasil\s+(?:pen)?jumlahan|penjumlahan|dijumlahkan|total\s+(?:penjumlahan|nilai|semua|seluruh)|jumlahkan|jumlahnya)\b/i.test(ntClean);
    const asksCountNt =
      !explicitSumNt &&
      /\b(?:banyak(?:nya)?|ada\s+berapa|berapa\s+(?:banyak|jumlah|buah)|jumlah\s+(?:bilangan|angka|buah|unsur|anggota))\b/i.test(ntClean);

    const sqMatch = ntClean.match(/bilangan\s+kuadrat(?:\s+sempurna)?\s+(?:yang\s+(?:terletak|berada|ada)\s+)?(?:di\s+)?(?:antara|dari)\s+(?:angka\s+)?(\d+)\s+(?:dan|sampai(?:\s+dengan)?|hingga|ke|-)\s+(?:angka\s+)?(\d+)/i);
    if (sqMatch) {
      const a = parseInt(sqMatch[1], 10);
      const b = parseInt(sqMatch[2], 10);
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const explicitExcl = /\b(?:tidak\s+termasuk|eksklusif)\b/i.test(ntClean);
      const explicitIncl = /\binklusif\b/i.test(ntClean) || (/\btermasuk\b/i.test(ntClean) && !/\btidak\s+termasuk\b/i.test(ntClean));
      const isInclusive = explicitExcl
        ? false
        : explicitIncl || (/\bdari\b/i.test(sqMatch[0]) && !/\bantara\b/i.test(sqMatch[0]));
      if (hi >= 0 && hi <= 1000000) {
        const squares: number[] = [];
        for (let k = 0; k * k <= hi; k++) {
          const sq = k * k;
          if (isInclusive ? (sq >= lo && sq <= hi) : (sq > lo && sq < hi)) squares.push(sq);
        }
        const scopeDesc = isInclusive ? `dari ${lo} sampai ${hi}` : `antara ${lo} dan ${hi}`;
        if (asksCountNt) {
          res = {
            answer: squares.length.toString(),
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Terdapat ${squares.length} bilangan kuadrat sempurna ${scopeDesc}: ${squares.join(", ") || "tidak ada"}.`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        } else if (explicitSumNt) {
          const sum = squares.reduce((acc, v) => acc + v, 0);
          res = {
            answer: sum.toString(),
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Bilangan kuadrat sempurna ${scopeDesc}: ${squares.join(", ")}. Jumlahnya = ${sum}.`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        } else {
          res = {
            answer: squares.join(", ") || "Tidak ada",
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Bilangan kuadrat sempurna ${scopeDesc}: ${squares.join(", ") || "tidak ada"}`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
    }

    if (!res) {
      const multMatch = ntClean.match(/bilangan\s+kelipatan\s+(\d+)\s+(?:yang\s+(?:terletak|berada|ada)\s+)?(?:di\s+)?(?:antara|dari)\s+(?:angka\s+)?(\d+)\s+(?:dan|sampai(?:\s+dengan)?|hingga|ke|-)\s+(?:angka\s+)?(\d+)/i);
      if (multMatch) {
        const k = parseInt(multMatch[1], 10);
        const a = parseInt(multMatch[2], 10);
        const b = parseInt(multMatch[3], 10);
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        const explicitExcl = /\b(?:tidak\s+termasuk|eksklusif)\b/i.test(ntClean);
        const explicitIncl = /\binklusif\b/i.test(ntClean) || (/\btermasuk\b/i.test(ntClean) && !/\btidak\s+termasuk\b/i.test(ntClean));
        const isInclusive = explicitExcl
          ? false
          : explicitIncl || (/\bdari\b/i.test(multMatch[0]) && !/\bantara\b/i.test(multMatch[0]));
        if (k > 0 && hi - lo <= 100000) {
          const multiples: number[] = [];
          for (let i = isInclusive ? lo : lo + 1; isInclusive ? i <= hi : i < hi; i++) {
            if (i % k === 0) multiples.push(i);
          }
          const scopeDesc = isInclusive ? `${lo} sampai ${hi} (inklusif)` : `antara ${lo} dan ${hi}`;
          if (asksCountNt) {
            res = {
              answer: multiples.length.toString(),
              category: "MATEMATIKA",
              confidence: 1,
              explanation: `Terdapat ${multiples.length} bilangan kelipatan ${k} (${scopeDesc}): ${multiples.join(", ") || "tidak ada"}.`,
              engine: "LOCAL",
              latencyMs: 0,
            };
          } else if (explicitSumNt) {
            const sum = multiples.reduce((acc, v) => acc + v, 0);
            res = {
              answer: sum.toString(),
              category: "MATEMATIKA",
              confidence: 1,
              explanation: `Bilangan kelipatan ${k} (${scopeDesc}): ${multiples.join(", ")}. Jumlahnya = ${sum}.`,
              engine: "LOCAL",
              latencyMs: 0,
            };
          } else {
            res = {
              answer: multiples.join(", ") || "Tidak ada",
              category: "MATEMATIKA",
              confidence: 1,
              explanation: `Bilangan kelipatan ${k} (${scopeDesc}): ${multiples.join(", ") || "tidak ada"}`,
              engine: "LOCAL",
              latencyMs: 0,
            };
          }
        }
      }
    }

    if (!res) {
      const letterTypeMatch = ntClean.match(/\b(?:berapa(?:kah)?\s+(?:banyak(?:nya)?|jumlah)|banyak(?:nya)?|jumlah)\s+huruf\s+(vokal|konsonan)\b/i);
      const wordTargetMatch = letterTypeMatch
        ? ntClean.match(/(?:pada|dalam|dari)\s+kata\s+(?:["'“]([A-Za-z]+)["'”]|([A-Za-z]{2,40}))(?:\s*\?*$)/i) ||
          ntClean.match(/(?:pada|dalam|dari)\s+kata\s+["'“]([A-Za-z]+)["'”]/i)
        : null;
      if (letterTypeMatch && wordTargetMatch) {
        const rawWord = (wordTargetMatch[1] || wordTargetMatch[2] || "").toUpperCase();
        if (rawWord.length > 0) {
          const letters = rawWord.replace(/[^A-Z]/g, "").split("");
          const isUnique = /\b(?:unik|berbeda)\b/i.test(ntClean);
          const pool = isUnique ? Array.from(new Set(letters)) : letters;
          const vowelSet = new Set(["A", "E", "I", "O", "U"]);
          const targetType = letterTypeMatch[1].toLowerCase();
          const matched = pool.filter((ch) => (targetType === "vokal" ? vowelSet.has(ch) : !vowelSet.has(ch)));
          res = {
            answer: matched.length.toString(),
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Pada kata "${rawWord}", huruf ${targetType}${isUnique ? " unik" : ""} adalah ${matched.join(", ") || "tidak ada"} (${matched.length} huruf).`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
    }
  }

  // 6. Physics & Unit Conversions (Kecepatan, Massa Jenis, Gaya, Energi, Ohm, Suhu)
  if (!res) {
    const cleanPhy = target.toLowerCase().replace(/\s+/g, " ");

    // Kecepatan km/jam ke m/s
    const kmhToMs = cleanPhy.match(/(\d+(?:[\.,]\d+)?)\s*(?:km\/jam|km\/h)\s*(?:ke|dalam|menjadi|berapa|itu)?\s*(?:m\/s|meter\/detik)/i);
    if (kmhToMs) {
      const vKmh = parseFloat(kmhToMs[1].replace(",", "."));
      const vMs = Math.round((vKmh / 3.6) * 100) / 100;
      res = {
        answer: `${vMs} m/s`,
        category: "FISIKA",
        confidence: 1,
        explanation: `${vKmh} km/jam = ${vMs} m/s`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    // Kecepatan m/s ke km/jam
    if (!res) {
      const msToKmh = cleanPhy.match(/(\d+(?:[\.,]\d+)?)\s*(?:m\/s|meter\/detik)\s*(?:ke|dalam|menjadi|berapa|itu)?\s*(?:km\/jam|km\/h)/i);
      if (msToKmh) {
        const vMs = parseFloat(msToKmh[1].replace(",", "."));
        const vKmh = Math.round((vMs * 3.6) * 100) / 100;
        res = {
          answer: `${vKmh} km/jam`,
          category: "FISIKA",
          confidence: 1,
          explanation: `${vMs} m/s = ${vKmh} km/jam`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }

    // Massa jenis rho = m / V
    if (!res) {
      const rhoMatch = cleanPhy.match(/massa\s+(\d+(?:[\.,]\d+)?)\s*(gram|g|kg).*volume\s+(\d+(?:[\.,]\d+)?)\s*(cm3|cm\^3|m3|m\^3|ml|liter).*massa\s+jenis/i) ||
                       cleanPhy.match(/massa\s+jenis.*massa\s+(\d+(?:[\.,]\d+)?)\s*(gram|g|kg).*volume\s+(\d+(?:[\.,]\d+)?)\s*(cm3|cm\^3|m3|m\^3|ml|liter)/i);
      if (rhoMatch) {
        const m = parseFloat(rhoMatch[1].replace(",", "."));
        const v = parseFloat(rhoMatch[3].replace(",", "."));
        if (v > 0) {
          const rho = Math.round((m / v) * 100) / 100;
          const unit = rhoMatch[2].startsWith("k") && rhoMatch[4].includes("m3") ? "kg/m³" : "g/cm³";
          res = {
            answer: `${rho} ${unit}`,
            category: "FISIKA",
            confidence: 1,
            explanation: `ρ = m / V = ${m} / ${v} = ${rho} ${unit}`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
    }

    // Konversi Satuan Massa Jenis (g/cm³ ke kg/m³ atau Satuan Internasional)
    if (!res) {
      const rhoConvToSI = cleanPhy.match(/(\d+(?:[\.,]\d+)?)\s*(?:g\/cm3|g\/cm\^3|g\/cm³).*?(?:kg\/m3|kg\/m\^3|kg\/m³|satuan\s+internasional|si\b)/i);
      if (rhoConvToSI) {
        const val = parseFloat(rhoConvToSI[1].replace(",", "."));
        const ans = Math.round(val * 1000 * 100) / 100;
        res = {
          answer: `${ans} kg/m³`,
          category: "FISIKA",
          confidence: 1,
          explanation: `${val} g/cm³ = ${val} × 1.000 = ${ans} kg/m³`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }

    // Konversi Satuan Massa Jenis (kg/m³ ke g/cm³ atau CGS)
    if (!res) {
      const rhoConvToCGS = cleanPhy.match(/(\d+(?:[\.,]\d+)?)\s*(?:kg\/m3|kg\/m\^3|kg\/m³).*?(?:g\/cm3|g\/cm\^3|g\/cm³|cgs\b)/i);
      if (rhoConvToCGS) {
        const val = parseFloat(rhoConvToCGS[1].replace(",", "."));
        const ans = Math.round((val / 1000) * 10000) / 10000;
        res = {
          answer: `${ans} g/cm³`,
          category: "FISIKA",
          confidence: 1,
          explanation: `${val} kg/m³ = ${val} / 1.000 = ${ans} g/cm³`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }

    // Gaya F = m * a
    if (!res) {
      const gayaMatch = cleanPhy.match(/(?:gaya|f\s*=).*massa\s+(\d+(?:[\.,]\d+)?)\s*kg.*percepatan\s+(\d+(?:[\.,]\d+)?)\s*(?:m\/s2|m\/s\^2)/i) ||
                        cleanPhy.match(/massa\s+(\d+(?:[\.,]\d+)?)\s*kg.*percepatan\s+(\d+(?:[\.,]\d+)?)\s*(?:m\/s2|m\/s\^2).*(?:berapa\s+)?gaya/i);
      if (gayaMatch) {
        const m = parseFloat(gayaMatch[1].replace(",", "."));
        const a = parseFloat(gayaMatch[2].replace(",", "."));
        const f = Math.round(m * a * 100) / 100;
        res = {
          answer: `${f} N`,
          category: "FISIKA",
          confidence: 1,
          explanation: `F = m * a = ${m} * ${a} = ${f} Newton (N)`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }

    // Suhu
    if (!res && !/\b(?:selisih|kenaikan|penurunan|perubahan|menjadi|ditambah|dikurangi)\b/i.test(cleanPhy)) {
      const cToF = cleanPhy.match(/(?:^|\s)(-?\d+(?:[\.,]\d+)?)\s*(?:°|derajat\s+)?c(?:el[sc]ius)?\s*(?:ke|dalam|berapa|sama\s+dengan)?\s*(?:°|derajat\s+)?f(?:ahrenheit)?/i);
      if (cToF) {
        const c = parseFloat(cToF[1].replace(",", "."));
        const f = Math.round(((9 / 5) * c + 32) * 100) / 100;
        res = {
          answer: `${f}°F`,
          category: "FISIKA",
          confidence: 1,
          explanation: `${c}°C = (9/5 * ${c}) + 32 = ${f}°F`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // 7. Time Arithmetic & Indonesian Time Zones
  if (!res) {
    const cleanTime = target.toLowerCase().trim();

    // Selisih Waktu Perjalanan
    const durasiMatch = cleanTime.match(/(?:berangkat|mulai|start)\s+(?:pukul|jam)\s*(\d{1,2})[:.](\d{2}).*(?:tiba|sampai|selesai|finish)\s+(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})/i) ||
                        cleanTime.match(/(?:lama\s+perjalanan|selisih\s+waktu|durasi).*(?:pukul|jam)\s*(\d{1,2})[:.](\d{2}).*(?:sampai|hingga|tiba|dan)\s*(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})/i);
    if (durasiMatch) {
      const h1 = parseInt(durasiMatch[1], 10);
      const m1 = parseInt(durasiMatch[2], 10);
      const h2 = parseInt(durasiMatch[3], 10);
      const m2 = parseInt(durasiMatch[4], 10);

      const min1 = h1 * 60 + m1;
      let min2 = h2 * 60 + m2;
      if (min2 < min1) min2 += 24 * 60;

      const diff = min2 - min1;
      const durH = Math.floor(diff / 60);
      const durM = diff % 60;

      let ans = "";
      if (durH > 0 && durM > 0) ans = `${durH} jam ${durM} menit`;
      else if (durH > 0) ans = `${durH} jam`;
      else ans = `${durM} menit`;

      res = {
        answer: ans,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Dari ${String(h1).padStart(2, "0")}.${String(m1).padStart(2, "0")} sampai ${String(h2).padStart(2, "0")}.${String(m2).padStart(2, "0")} adalah ${ans}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    // Selisih zona waktu
    if (!res) {
      if (/selisih\s+waktu.*wib.*wit\b/i.test(cleanTime) || /selisih\s+waktu.*wit.*wib\b/i.test(cleanTime)) {
        res = {
          answer: "2 jam",
          category: "PENGETAHUAN UMUM",
          confidence: 1,
          explanation: "Selisih waktu antara WIB (UTC+7) dan WIT (UTC+9) adalah 2 jam.",
          engine: "LOCAL",
          latencyMs: 0,
        };
      } else if (/selisih\s+waktu.*(wib.*wita|wita.*wib|wita.*wit|wit.*wita)\b/i.test(cleanTime)) {
        res = {
          answer: "1 jam",
          category: "PENGETAHUAN UMUM",
          confidence: 1,
          explanation: "Selisih waktu antar zona waktu bersebelahan di Indonesia adalah 1 jam.",
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // 8. Logika Matematika (Negasi Kuantor & Implikasi)
  if (!res) {
    const cleanLog = target.toLowerCase().trim();

    // Negasi "Semua..."
    const negSemuaMatch = cleanLog.match(/(?:ingkaran|negasi)\s+(?:dari\s+)?(?:pernyataan\s+)?["'“]?semua\s+([^"'”\.\?]+)["'”\.\?]?/i);
    if (negSemuaMatch) {
      const stmt = negSemuaMatch[1].trim();
      let ans = "";
      if (stmt.includes(" adalah ")) {
        const parts = stmt.split(" adalah ");
        ans = `Ada ${parts[0]} yang bukan ${parts[1]}`;
      } else {
        const words = stmt.split(/\s+/);
        ans = `Ada ${words[0]} yang tidak ${words.slice(1).join(" ")}`;
      }
      res = {
        answer: ans,
        category: "LOGIKA",
        confidence: 1,
        explanation: `Negasi kuantor universal (∀x, P(x)) adalah (∃x, ~P(x)): "${ans}".`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    // Negasi "Ada / Beberapa..."
    if (!res) {
      const negAdaMatch = cleanLog.match(/(?:ingkaran|negasi)\s+(?:dari\s+)?(?:pernyataan\s+)?["'“]?(?:ada|beberapa)\s+([^"'”\.\?]+)["'”\.\?]?/i);
      if (negAdaMatch) {
        const stmt = negAdaMatch[1].trim();
        const words = stmt.split(/\s+/);
        const ans = `Semua ${words[0]} tidak ${words.slice(1).join(" ")}`;
        res = {
          answer: ans,
          category: "LOGIKA",
          confidence: 1,
          explanation: `Negasi kuantor eksistensial: "${ans}".`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }

    // Negasi Implikasi: ~(p => q) = p ^ ~q
    if (!res) {
      const negImplMatch = cleanLog.match(/(?:ingkaran|negasi)\s+(?:dari\s+)?(?:pernyataan\s+)?["'“]?jika\s+(.+?)\s+maka\s+([^"'”\.\?]+)["'”\.\?]?/i);
      if (negImplMatch) {
        const p = negImplMatch[1].trim();
        const q = negImplMatch[2].trim();
        res = {
          answer: `${p} dan tidak ${q}`,
          category: "LOGIKA",
          confidence: 1,
          explanation: `Ingkaran dari p => q adalah p ∧ ~q: "${p} dan tidak ${q}".`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // 9. Singkatan & Akronim Nasional / Dunia
  if (!res) {
    const acroDict: Record<string, string> = {
      UNESCO: "United Nations Educational, Scientific and Cultural Organization",
      WHO: "World Health Organization",
      ASEAN: "Association of Southeast Asian Nations",
      UNICEF: "United Nations Children's Fund",
      PBB: "Perserikatan Bangsa-Bangsa",
      KPK: "Komisi Pemberantasan Korupsi",
      BMKG: "Badan Meteorologi, Klimatologi, dan Geofisika",
      BPK: "Badan Pemeriksa Keuangan",
      DPR: "Dewan Perwakilan Rakyat",
      MPR: "Majelis Permusyawaratan Rakyat",
      DPD: "Dewan Perwakilan Daerah",
      MK: "Mahkamah Konstitusi",
      MA: "Mahkamah Agung",
      KY: "Komisi Yudisial",
      KPU: "Komisi Pemilihan Umum",
      BAWASLU: "Badan Pengawas Pemilihan Umum",
      TNI: "Tentara Nasional Indonesia",
      POLRI: "Kepolisian Negara Republik Indonesia",
      BIN: "Badan Intelijen Negara",
      BNN: "Badan Narkotika Nasional",
      BASARNAS: "Badan Nasional Pencarian dan Pertolongan",
      BNPB: "Badan Nasional Penanggulangan Bencana",
      BRIN: "Badan Riset dan Inovasi Nasional",
      BPOM: "Badan Pengawas Obat dan Makanan",
      OJK: "Otoritas Jasa Keuangan",
      BI: "Bank Indonesia",
      LPS: "Lembaga Penjamin Simpanan",
      BPS: "Badan Pusat Statistik",
      BUMN: "Badan Usaha Milik Negara",
      BUMD: "Badan Usaha Milik Daerah",
    };

    const matchAcro = target.match(/(?:apa\s+)?(?:kepanjangan|singkatan)\s+(?:dari\s+|singkatan\s+dari\s+)?([a-zA-Z]{2,18})/i) ||
                      target.match(/\b([a-zA-Z]{2,18})\s+(?:adalah|merupakan)?\s*(?:singkatan|kepanjangan)\s+dari/i);
    if (matchAcro) {
      const key = matchAcro[1].toUpperCase();
      if (acroDict[key]) {
        res = {
          answer: acroDict[key],
          category: "PENGETAHUAN UMUM",
          confidence: 1,
          explanation: `${key} adalah singkatan dari "${acroDict[key]}".`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  if (!res) return null;

  // Match multiple choice options if present
  if (Object.keys(options).length > 0) {
    const cleanAnswer = res.answer.trim().toLowerCase();
    for (const [optKey, optVal] of Object.entries(options)) {
      const cleanOpt = optVal.trim().toLowerCase();
      if (cleanOpt === cleanAnswer || cleanOpt.startsWith(cleanAnswer) || cleanAnswer.startsWith(cleanOpt)) {
        res = {
          ...res,
          selectedOption: optKey,
          answer: `${optKey}. ${optVal}`,
          explanation: `${res.explanation} (Opsi ${optKey})`,
        };
        break;
      }
    }
  }

  return res;
}

export function isMathQuestion(question: string): boolean {
  if (!question || typeof question !== "string") return false;
  return solveMath(question) !== null;
}
