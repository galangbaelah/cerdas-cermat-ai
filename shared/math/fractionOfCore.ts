/**
 * Pecahan berantai "a/b dari c/d dari N" (minimal dua pecahan). Satu sumber
 * untuk server dan browser; bentuk "a/b dari N" tetap ditangani solver lama.
 */
import { formatGroupedIndoNumber, formatMathNumber, formatRupiah } from "./mathPrimitives";
import type { SharedMathHit } from "./socialArithmeticCore";

const FRACTION = "\\d{1,6}\\s*\\/\\s*\\d{1,6}";
const UNIT = "cm|mm|km|m|kg|gram|g|liter|ml|menit|jam|detik|hari|orang|siswa|buah|butir";
const CHAIN_RE = new RegExp(
  "^(?:(?:berapa(?:kah)?|hitung(?:lah)?|tentukan|hasil|nilai|dari)\\s+)*" +
    `(${FRACTION}(?:\\s+dari\\s+${FRACTION})+)` +
    `(?:\\s+dari\\s+(rp\\.?\\s*)?(\\d{1,3}(?:\\.\\d{3})+|\\d+(?:[.,]\\d+)?)(?:\\s*(${UNIT}))?)?` +
    "(?:\\s*(?:adalah|=|sama\\s+dengan))?(?:\\s*berapa(?:kah)?)?\\s*[.?…]*$",
  "i"
);

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(Math.abs(b), Math.abs(a) % Math.abs(b));
}

export function solveSharedFractionOfChain(rawQuestion: string): SharedMathHit | null {
  const match = (rawQuestion || "").trim().replace(/\s+/g, " ").match(CHAIN_RE);
  if (!match) return null;

  let num = 1;
  let den = 1;
  for (const token of match[1].split(/\s+dari\s+/i)) {
    const [n, d] = token.split("/").map((part) => Number(part.trim()));
    if (d === 0) return null;
    const divisor = gcd(num * n, den * d) || 1;
    num = (num * n) / divisor;
    den = (den * d) / divisor;
    if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den)) return null;
  }

  const [, chain, currency, baseText, unit] = match;
  const steps = chain.replace(/\s*\/\s*/g, "/").replace(/\s+dari\s+/gi, " × ");
  let answer: string;
  let value = num / den;
  if (!baseText) {
    answer = den === 1 ? String(num) : `${num}/${den}`;
  } else {
    const grouped = /^\d{1,3}(?:\.\d{3})+$/.test(baseText);
    const base = Number(grouped ? baseText.replace(/\./g, "") : baseText.replace(",", "."));
    value = (num * base) / den;
    if (!Number.isFinite(value)) return null;
    if (currency) {
      answer = formatRupiah(value);
    } else if (Number.isInteger(base) && Math.abs(value * 10000 - Math.round(value * 10000)) > 1e-6) {
      // Desimal tak berhingga: pertahankan pecahan eksak, jangan dibulatkan.
      const divisor = gcd(num * base, den);
      answer = `${(num * base) / divisor}/${den / divisor}`;
    } else {
      answer = grouped ? formatGroupedIndoNumber(value) : formatMathNumber(value);
    }
    if (unit) answer += ` ${unit.toLowerCase()}`;
  }

  return {
    answer,
    explanation: `${steps}${baseText ? ` × ${baseText}` : ""} = ${answer}.`,
    category: "MATEMATIKA",
    numericValue: value,
  };
}
