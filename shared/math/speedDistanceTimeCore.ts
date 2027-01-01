/** Kecepatan, jarak, dan waktu satu segmen (km, jam, menit). Perjalanan bertingkat abstain. */
import { formatMathNumber as formatNum, parseIndoNumber } from "./mathPrimitives";
import type { SharedMathHit } from "./socialArithmeticCore";
import { convertUnitValue, extractRequestedTargetUnit } from "./targetUnits";

export function solveSharedSpeedDistanceTime(rawQuestion: string): SharedMathHit | null {
  const lower = (rawQuestion || "").toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\bkmh\b|\bkph\b|\b(?:km|kilometer)\s*(?:\/\s*(?:h|jam)|per\s+jam)\b/g, "km/jam")
    .trim();
  if (!/\b(kecepatan(?:nya)?|jarak(?:nya)?|waktu\s+tempuh|km\/jam|m\/s)\b/.test(lower)) return null;
  // Guard multi-segment journeys & clock arrival problems -> delegate to AI
  if (/\b(pukul|jam\s+\d{1,2}[.:]\d{2}|berangkat|tiba|sampai|istirahat|lalu\s+melaju|kemudian\s+melaju|berpapasan|menyusul)\b/.test(lower)) {
    return null;
  }
  const allSpeeds = lower.match(/\d+(?:[.,]\d+)?\s*(?:km\/jam|m\/s)/g) || [];
  if (allSpeeds.length > 1) return null;

  const vMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*km\/jam/i);
  const sMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:km|kilometer)\b(?!\/)/i);
  const tHourMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*jam\b/i);
  const tMinMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*menit\b/i);

  const v = vMatch ? parseIndoNumber(vMatch[1]) : null;
  const s = sMatch ? parseIndoNumber(sMatch[1]) : null;
  const tSecMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*detik\b/i);
  const inHours = (match: RegExpMatchArray | null, perHour: number) => (match ? parseIndoNumber(match[1]) / perHour : 0);
  const tHours: number | null =
    tHourMatch || tMinMatch || tSecMatch ? inHours(tHourMatch, 1) + inHours(tMinMatch, 60) + inHours(tSecMatch, 3600) : null;

  const reqTarget = extractRequestedTargetUnit(lower);

  if (v !== null && tHours !== null && s === null && /\bjarak(?:nya)?\b/.test(lower)) {
    const distKm = v * tHours;
    if (reqTarget && reqTarget.dimension === 'LENGTH' && reqTarget.unit !== 'km') {
      const conv = convertUnitValue(distKm, 'km', reqTarget.unit);
      if (conv) {
        return {
          answer: conv.formatted,
          explanation: `Jarak = ${formatNum(v)} km/jam × ${formatNum(tHours)} jam = ${formatNum(distKm)} km = ${conv.formatted}.`,
          category: "FISIKA",
        };
      }
    }
    return {
      answer: `${formatNum(distKm)} km`,
      explanation: `Jarak = kecepatan × waktu = ${formatNum(v)} km/jam × ${formatNum(tHours)} jam = ${formatNum(distKm)} km.`,
      category: "FISIKA",
    };
  }
  if (s !== null && tHours !== null && v === null && /\bkecepatan(?:nya)?\b/.test(lower)) {
    const speedKmh = s / tHours;
    // Soal isian "kecepatannya adalah … m/s" menulis satuannya setelah titik-titik.
    const speedUnit = reqTarget?.dimension === 'SPEED' ? reqTarget.unit : /(?:…|\.{2,})\s*m\/s\b/.test(lower) ? 'm/s' : 'km/jam';
    if (speedUnit !== 'km/jam') {
      const conv = convertUnitValue(speedKmh, 'km/jam', speedUnit);
      if (conv) {
        return {
          answer: conv.formatted,
          explanation: `Kecepatan = ${formatNum(s)} km ÷ ${formatNum(tHours)} jam = ${formatNum(speedKmh)} km/jam = ${conv.formatted}.`,
          category: "FISIKA",
        };
      }
    }
    return {
      answer: `${formatNum(speedKmh)} km/jam`,
      explanation: `Kecepatan = jarak ÷ waktu = ${formatNum(s)} km ÷ ${formatNum(tHours)} jam = ${formatNum(speedKmh)} km/jam.`,
      category: "FISIKA",
    };
  }
  if (s !== null && v !== null && tHours === null && /\b(?:waktu(?:nya)?|berapa\s+lama)\b/.test(lower)) {
    const timeH = s / v;
    if (reqTarget && reqTarget.dimension === 'TIME' && reqTarget.unit !== 'jam') {
      const conv = convertUnitValue(timeH, 'jam', reqTarget.unit);
      if (conv) {
        return {
          answer: conv.formatted,
          explanation: `Waktu = ${formatNum(s)} ÷ ${formatNum(v)} = ${formatNum(timeH)} jam = ${conv.formatted}.`,
          category: "FISIKA",
        };
      }
    }
    if (!reqTarget && /\bberapa\s+menit\b/.test(lower)) {
      const mins = timeH * 60;
      return {
        answer: `${formatNum(mins)} menit`,
        explanation: `Waktu = ${formatNum(s)} ÷ ${formatNum(v)} = ${formatNum(timeH)} jam = ${formatNum(mins)} menit.`,
        category: "FISIKA",
      };
    }
    return {
      answer: `${formatNum(timeH)} jam`,
      explanation: `Waktu = jarak ÷ kecepatan = ${formatNum(s)} km ÷ ${formatNum(v)} km/jam = ${formatNum(timeH)} jam.`,
      category: "FISIKA",
    };
  }
  return null;
}
