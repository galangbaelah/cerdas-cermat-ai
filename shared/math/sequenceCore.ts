/** Barisan & deret aritmetika/geometri: Un, Sn, dan jumlah tak hingga, dipakai server dan browser. */
import { formatMathNumber as formatNum, parseIndoNumber } from "./mathPrimitives";
import type { SharedMathHit } from "./socialArithmeticCore";

interface Progression {
  kind: "aritmatika" | "geometri";
  a: number;
  /** Beda (aritmetika) atau rasio (geometri). */
  step: number;
}

const NUM = "(-?\\d+(?:\\s*/\\s*\\d+|[.,]\\d+)?)";

function readNumber(raw: string): number {
  const [top, bottom] = raw.split("/");
  return bottom ? parseIndoNumber(top) / parseIndoNumber(bottom) : parseIndoNumber(raw);
}

const FIRST_TERM_RE = new RegExp(
  `(?:suku\\s+(?:pertama|awal)(?:nya)?(?:\\s+(?:dari|suatu|sebuah|barisan|deret|aritmatika|aritmetika|geometri))*|\\ba)\\s*(?:adalah|=|:)?\\s*${NUM}`
);

function readGivenProgression(text: string): Progression | null {
  const first = text.match(FIRST_TERM_RE);
  const beda = text.match(new RegExp(`(?:\\bbeda(?:nya)?|\\bb)\\s*(?:adalah|=|:)?\\s*${NUM}`));
  const rasio = text.match(new RegExp(`(?:\\brasio(?:nya)?|\\br)\\s*(?:adalah|=|:)?\\s*${NUM}`));
  if (!first || Boolean(beda) === Boolean(rasio)) return null;
  if ((text.match(/\d+(?:\s*\/\s*\d+|[.,]\d+)?/g) || []).length !== 2) return null;
  return {
    kind: beda ? "aritmatika" : "geometri",
    a: readNumber(first[1]),
    step: readNumber((beda ?? rasio)![1]),
  };
}

function readListedProgression(text: string): Progression | null {
  const terms = (text.match(/(?:^|\s|,|:|\+)(-?\d+(?:[.,]\d+)?)/g) || [])
    .map((t) => parseIndoNumber(t.replace(/^[\s,:+]+/, "")))
    .filter((v) => Number.isFinite(v));
  if (terms.length < 3 || terms.length > 10) return null;
  const [a] = terms;
  const diff = terms[1] - a;
  if (terms.every((v, i) => i === 0 || Math.abs(v - terms[i - 1] - diff) < 1e-6)) {
    return { kind: "aritmatika", a, step: diff };
  }
  const ratio = terms[1] / a;
  if (terms.every((v) => v !== 0) && terms.every((v, i) => i === 0 || Math.abs(v / terms[i - 1] - ratio) < 1e-6)) {
    return { kind: "geometri", a, step: ratio };
  }
  return null;
}

export function solveSharedSequence(rawQuestion: string): SharedMathHit | null {
  const lower = (rawQuestion || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!/\b(barisan|deret|aritmatika|aritmetika|geometri|suku\s+ke|suku\s+pertama)\b/.test(lower)) return null;

  const isInfinite = /\btak\s*(?:hingga|berhingga|terhingga)\b/.test(lower);
  const sumTarget = lower.match(/\bjumlah\s+(?:dari\s+)?(\d+)\s+suku(?:\s+pertama)?\b/);
  const termTargets = [...lower.matchAll(/\bsuku\s+ke[\s-]*(\d+)\b/g)];
  if (isInfinite ? !/\bjumlah\b/.test(lower) : !sumTarget && termTargets.length !== 1) return null;

  const givens = lower.replace(/\bjumlah\s+(?:dari\s+)?\d+\s+suku(?:\s+pertama)?|\bsuku\s+ke[\s-]*\d+/g, " ");
  const seq = readGivenProgression(givens) ?? readListedProgression(givens);
  if (!seq) return null;
  if (/\bgeometri\b/.test(lower) && seq.kind !== "geometri") return null;
  if (/\b(aritmatika|aritmetika)\b/.test(lower) && seq.kind !== "aritmatika") return null;

  const { a, step } = seq;
  const hit = (value: number, explanation: string): SharedMathHit | null =>
    Number.isFinite(value)
      ? { answer: formatNum(value), explanation: `${explanation} = ${formatNum(value)}.`, category: "MATEMATIKA", numericValue: value }
      : null;

  if (isInfinite) {
    if (seq.kind !== "geometri") return null;
    if (Math.abs(step) >= 1) {
      return {
        answer: "Tidak ada (deret divergen)",
        explanation: `Rasio r = ${formatNum(step)} tidak memenuhi |r| < 1, sehingga jumlah tak hingganya tidak ada.`,
        category: "MATEMATIKA",
      };
    }
    return hit(a / (1 - step), `Deret geometri tak hingga (a = ${formatNum(a)}, r = ${formatNum(step)}): S∞ = a ÷ (1 − r)`);
  }

  const n = Number(sumTarget ? sumTarget[1] : termTargets[0][1]);
  if (!(n >= 1 && n <= 1000)) return null;
  if (seq.kind === "aritmatika") {
    return sumTarget
      ? hit((n / 2) * (2 * a + (n - 1) * step), `Deret aritmatika (a = ${formatNum(a)}, b = ${formatNum(step)}): S_${n} = ${n}/2 × (2a + ${n - 1}b)`)
      : hit(a + (n - 1) * step, `Barisan aritmatika (a = ${formatNum(a)}, b = ${formatNum(step)}): U_${n} = a + ${n - 1}b`);
  }
  // Di luar rentang bilangan aman hasil pembulatan bisa salah digit.
  if (Math.abs(a) * Math.pow(Math.abs(step), n) > 1e12) return null;
  return sumTarget
    ? hit(step === 1 ? a * n : (a * (Math.pow(step, n) - 1)) / (step - 1), `Deret geometri (a = ${formatNum(a)}, r = ${formatNum(step)}): S_${n}`)
    : hit(a * Math.pow(step, n - 1), `Barisan geometri (a = ${formatNum(a)}, r = ${formatNum(step)}): U_${n} = a × r^${n - 1}`);
}
