/**
 * Pintu masuk solver inti untuk server. Browser memanggil modul yang sama satu
 * per satu di browserWordMath/advancedLocalMath, sehingga rumus dan format
 * jawabannya tidak bisa berbeda.
 */
import { solveSharedGeometry } from "./geometryCore";
import { solveSharedScaleRatio } from "./scaleRatioCore";
import { solveSharedSequence } from "./sequenceCore";
import {
  solveSharedDiscount,
  solveSharedPercentRatio,
  solveSharedProfitLossAndTax,
  type SharedMathHit,
} from "./socialArithmeticCore";
import { solveSharedSpeedDistanceTime } from "./speedDistanceTimeCore";

const UNSAFE_CORE_RE =
  /\b(bukan|kecuali|selain|tidak\s+termasuk|tebak|jebakan|pilih\s+tepat|sebutkan\s+semua|pernyataan\s+yang)\b/i;

export function solveSharedCoreMath(rawQuestion: string): SharedMathHit | null {
  const raw = (rawQuestion || "").trim();
  if (raw.length < 6 || raw.length > 260 || UNSAFE_CORE_RE.test(raw)) return null;
  return (
    solveSharedPercentRatio(raw) ||
    solveSharedSequence(raw) ||
    solveSharedGeometry(raw) ||
    solveSharedSpeedDistanceTime(raw) ||
    solveSharedDiscount(raw, { preserveCompactPrefix: true }) ||
    solveSharedProfitLossAndTax(raw, { preserveCompactPrefix: true }) ||
    solveSharedScaleRatio(raw)
  );
}
