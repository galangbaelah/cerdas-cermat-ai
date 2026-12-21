/**
 * Sandboxed mathjs fallback evaluator for pure arithmetic expressions and
 * explicit unit conversions (e.g. "5 km ke m", "25 degC to degF", "sqrt(144) + 5!").
 *
 * Security & safety guarantees:
 * - Disables dynamic/meta functions (import, evaluate, compile, parse, createUnit, etc.).
 * - Rejects assignments, semicolons, brackets, ranges, chained powers, and oversized inputs.
 * - Requires an explicit arithmetic operator, known math function, or unit conversion
 *   so plain years/numbers in trivia questions never get falsely answered.
 */
import { create, all } from "mathjs";
import type { MathResult } from "./localMath";

const math = create(all, {
  number: "number",
  precision: 14,
});

// Capture evaluate before overriding dynamic/meta functions on the instance
const limitedEvaluate = math.evaluate.bind(math);

const blocked = () => {
  throw new Error("Disabled in safe math sandbox");
};

math.import(
  {
    import: blocked,
    createUnit: blocked,
    evaluate: blocked,
    parse: blocked,
    simplify: blocked,
    derivative: blocked,
    compile: blocked,
    help: blocked,
    range: blocked,
    matrix: blocked,
    sparse: blocked,
  },
  { override: true }
);

const MAX_EXPR_LENGTH = 160;
const SAFE_CHARS_RE = /^[0-9a-zA-Z+\-*/^%!().,\s]+$/;
const HAS_MATH_OPERATOR_RE = /[+\-*/^!]/;
const HAS_MATH_FUNC_RE = /\b(sqrt|cbrt|abs|sin|cos|tan|asin|acos|atan|log|log10|log2|ln|exp|round|floor|ceil|factorial|gcd|lcm|mod)\s*\(/i;
const UNIT_CONVERSION_RE =
  /^(?:berapa\s+|konversi\s+|ubah\s+)?(-?\d+(?:[.,]\d+)?)\s*([a-zA-Z°]{1,12})\s+(?:ke|to|in|dalam|menjadi)\s+([a-zA-Z°]{1,12})\s*\??$/i;

const INDONESIAN_UNIT_ALIASES: Record<string, string> = {
  celcius: "degC",
  celsius: "degC",
  "°c": "degC",
  c: "degC",
  fahrenheit: "degF",
  "°f": "degF",
  f: "degF",
  kelvin: "K",
  k: "K",
  detik: "s",
  sekon: "s",
  menit: "minute",
  jam: "hour",
  hari: "day",
  gram: "g",
  kilogram: "kg",
  miligram: "mg",
  meter: "m",
  kilometer: "km",
  sentimeter: "cm",
  milimeter: "mm",
  liter: "L",
  mililiter: "mL",
  inci: "inch",
  kaki: "foot",
  mil: "mile",
  pon: "lb",
  ons: "oz",
};

const KNOWN_SAFE_UNITS = new Set([
  "m", "cm", "mm", "km", "in", "inch", "ft", "foot", "yd", "mi", "mile",
  "g", "kg", "mg", "lb", "oz", "ton",
  "s", "ms", "minute", "min", "hour", "h", "day",
  "L", "l", "mL", "ml",
  "degC", "degF", "K",
  "km/h", "m/s",
]);

function normalizeUnit(raw: string): string | null {
  const lower = raw.trim().toLowerCase();
  const mapped = INDONESIAN_UNIT_ALIASES[lower] ?? raw.trim();
  return KNOWN_SAFE_UNITS.has(mapped) ? mapped : null;
}

function normalizeDecimalComma(expr: string): string {
  // Only convert decimal commas between digits (e.g. 2,5 -> 2.5), preserve function argument commas
  return expr.replace(/(\d),(\d)/g, "$1.$2");
}

function formatNumberClean(num: number): string {
  if (!Number.isFinite(num)) return "";
  if (Math.abs(num) < 1e-12) return "0";
  const rounded = Number(num.toPrecision(10));
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function hasUnsafePowerOrFactorial(expr: string): boolean {
  // Block chained exponents (e.g. 9^9^9) or extreme exponents/factorials
  if (/\^[^+\-*/()]*\^/.test(expr)) return true;
  const powMatches = expr.matchAll(/\^\s*\(?(-?\d+(?:\.\d+)?)\)?/g);
  for (const m of powMatches) {
    const exp = Number(m[1]);
    if (!Number.isFinite(exp) || Math.abs(exp) > 1000) return true;
  }
  const factMatches = expr.matchAll(/(\d+)\s*!/g);
  for (const m of factMatches) {
    if (Number(m[1]) > 170) return true;
  }
  return false;
}

function cleanQuestionToExpression(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:hitung(?:lah)?|berapa(?:\s+hasil(?:\s+dari)?)?|hasil(?:\s+dari)?|tentukan(?:\s+nilai(?:\s+dari)?)?)\s+/i, "")
    .replace(/=\s*\??\s*$/, "")
    .replace(/\?\s*$/, "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/(\d)\s*[xX]\s*(\d)/g, "$1 * $2")
    .trim();
}

export function trySafeMathJsEval(rawQuestion: string): MathResult | null {
  if (!rawQuestion || typeof rawQuestion !== "string") return null;
  const t0 = performance.now();
  const trimmed = rawQuestion.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_EXPR_LENGTH) return null;

  // 1. Explicit unit conversion (e.g. "5 km ke m", "100 degC to degF")
  const unitMatch = trimmed.match(UNIT_CONVERSION_RE);
  if (unitMatch) {
    const numStr = normalizeDecimalComma(unitMatch[1]);
    const fromUnit = normalizeUnit(unitMatch[2]);
    const toUnit = normalizeUnit(unitMatch[3]);
    if (fromUnit && toUnit && fromUnit !== toUnit) {
      try {
        const value = Number(numStr);
        if (!Number.isFinite(value)) return null;
        const converted = math.unit(value, fromUnit).toNumber(toUnit);
        if (typeof converted !== "number" || !Number.isFinite(converted)) return null;
        const formatted = formatNumberClean(converted);
        if (!formatted) return null;
        return {
          answer: `${formatted} ${toUnit === "degC" ? "°C" : toUnit === "degF" ? "°F" : toUnit}`,
          category: "MATEMATIKA",
          confidence: 0.96,
          explanation: `Konversi satuan terverifikasi via mathjs: ${value} ${fromUnit} = ${formatted} ${toUnit}`,
          engine: "LOCAL",
          latencyMs: Math.max(0, Number((performance.now() - t0).toFixed(2))),
          extractedExpression: `${value} ${fromUnit} to ${toUnit}`,
        };
      } catch {
        return null;
      }
    }
  }

  // 2. Pure math expression evaluation
  const expr = normalizeDecimalComma(cleanQuestionToExpression(trimmed));
  if (!expr || expr.length > MAX_EXPR_LENGTH) return null;
  if (!SAFE_CHARS_RE.test(expr)) return null;
  if (!/\d/.test(expr)) return null;
  if (!HAS_MATH_OPERATOR_RE.test(expr) && !HAS_MATH_FUNC_RE.test(expr)) return null;
  if (hasUnsafePowerOrFactorial(expr)) return null;

  // Reject prose words so sentences like "perang 1945 - 1949" don't evaluate to -4
  const words: string[] = Array.from(expr.match(/[a-zA-Z]+/g) ?? []);
  const allowedWords = new Set([
    "sqrt", "cbrt", "abs", "sin", "cos", "tan", "asin", "acos", "atan",
    "log", "log10", "log2", "ln", "exp", "round", "floor", "ceil",
    "factorial", "gcd", "lcm", "mod", "pi", "e", "deg", "rad",
  ]);
  if (words.some((w) => !allowedWords.has(w.toLowerCase()))) return null;

  try {
    const normalizedExpr = expr.replace(/\bln\s*\(/gi, "log(");
    const result = limitedEvaluate(normalizedExpr);
    if (typeof result !== "number" || !Number.isFinite(result)) return null;
    const formatted = formatNumberClean(result);
    if (!formatted) return null;

    return {
      answer: formatted,
      category: "MATEMATIKA",
      confidence: 0.95,
      explanation: `Dihitung deterministik dengan sandbox mathjs: ${normalizedExpr} = ${formatted}`,
      engine: "LOCAL",
      latencyMs: Math.max(0, Number((performance.now() - t0).toFixed(2))),
      extractedExpression: normalizedExpr,
    };
  } catch {
    return null;
  }
}
