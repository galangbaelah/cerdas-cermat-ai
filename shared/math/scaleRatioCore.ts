/** Skala peta (tiga arah) dan pembagian menurut perbandingan, dipakai server dan browser. */
import { formatMathNumber as formatNum, formatRupiah, gcdNum, parseIndoNumber } from "./mathPrimitives";
import type { SharedMathHit } from "./socialArithmeticCore";
import { convertUnitValue, extractRequestedTargetUnit } from "./targetUnits";

function solveMapScale(lower: string): SharedMathHit | null {
  if (!/\b(skala|peta)\b/.test(lower)) return null;
  if (/\b(jumlah|total|selisih|beda|gabungan)\b/.test(lower)) return null;

  const scaleMatch = lower.match(/1\s*[:]\s*(\d{1,3}(?:\.\d{3})+|\d+)/);
  if (!scaleMatch) return solveUnknownScale(lower);
  const scaleDen = parseIndoNumber(scaleMatch[1]);
  if (!Number.isFinite(scaleDen) || scaleDen <= 1) return null;

  const cmMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*cm\b/);
  const kmMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*km\b/);

  const reqTarget = extractRequestedTargetUnit(lower);

  if (cmMatch && !kmMatch && /\b(sebenarnya|asli|nyata|km|kilometer|meter)\b/.test(lower)) {
    const jp = parseIndoNumber(cmMatch[1]);
    const jsCm = jp * scaleDen;
    if (reqTarget && reqTarget.dimension === 'LENGTH') {
      const conv = convertUnitValue(jsCm, 'cm', reqTarget.unit);
      if (conv) {
        return {
          answer: conv.formatted,
          explanation: `Jarak sebenarnya = ${formatNum(jp)} cm × ${scaleDen.toLocaleString('id-ID')} = ${conv.formatted}.`,
          category: "MATEMATIKA",
        };
      }
    }
    const jsKm = jsCm / 100_000;
    return {
      answer: `${formatNum(jsKm)} km`,
      explanation: `Jarak sebenarnya = ${formatNum(jp)} cm × ${scaleDen.toLocaleString('id-ID')} = ${formatNum(jsKm)} km.`,
      category: "MATEMATIKA",
    };
  }
  if (kmMatch && !cmMatch && /\b(pada\s+peta|di\s+peta|cm)\b/.test(lower)) {
    const jsKm = parseIndoNumber(kmMatch[1]);
    const jpCm = (jsKm * 100_000) / scaleDen;
    return {
      answer: `${formatNum(jpCm)} cm`,
      explanation: `Jarak pada peta = (${formatNum(jsKm)} × 100.000) ÷ ${scaleDen.toLocaleString('id-ID')} = ${formatNum(jpCm)} cm.`,
      category: "MATEMATIKA",
    };
  }
  return null;
}

function solveUnknownScale(lower: string): SharedMathHit | null {
  if (!/\bberapa(?:kah)?\s+skala|\bskala(?:nya)?\s+(?:peta\s+)?(?:tersebut\s+)?(?:adalah|berapa)|\btentukan\s+skala/.test(lower)) return null;
  const real = lower.match(/(\d+(?:[.,]\d+)*)\s*(km|m)\b/);
  const map = lower.match(/(\d+(?:[.,]\d+)?)\s*cm\b/);
  if (!real || !map || (lower.match(/\d+(?:[.,]\d+)*/g) || []).length !== 2) return null;
  const realCm = parseIndoNumber(real[1]) * (real[2] === "km" ? 100_000 : 100);
  const scale = realCm / parseIndoNumber(map[1]);
  if (!Number.isFinite(scale) || scale <= 1 || Math.abs(scale - Math.round(scale)) > 1e-6) return null;
  const denominator = Math.round(scale).toLocaleString("id-ID");
  return {
    answer: `1 : ${denominator}`,
    explanation: `Skala = jarak pada peta : jarak sebenarnya = ${map[1]} cm : ${Math.round(realCm).toLocaleString("id-ID")} cm = 1 : ${denominator}.`,
    category: "MATEMATIKA",
  };
}

const PARTY_RE = /perbandingan\s+(?:[a-z]+\s+){0,2}?([a-z]+)\s+dan\s+([a-z]+)\s+(?:adalah\s+|=\s*)?(\d+)\s*:\s*(\d+)(?!\s*:)/;

/**
 * "Perbandingan uang Ani dan Budi 3:5, jumlahnya Rp 80.000, berapa uang Ani?"
 * Yang diketahui boleh jumlah, selisih, atau bagian salah satu pihak; pihak
 * yang ditanya harus terbaca jelas, kalau tidak abstain.
 */
function solveRatioShare(lower: string): SharedMathHit | null {
  const party = lower.match(PARTY_RE);
  if (!party) return null;
  const [, nameA, nameB] = party;
  const r1 = Number(party[3]);
  const r2 = Number(party[4]);
  if (!r1 || !r2 || nameA === nameB) return null;

  const rest = lower.slice(party.index! + party[0].length);
  const askAt = rest.lastIndexOf("berapa");
  if (askAt < 0) return null;
  const given = rest.slice(0, askAt);
  const ask = rest.slice(askAt);
  const numbers = given.match(/\d+(?:[.,]\d+)*/g) || [];
  if (numbers.length !== 1 || /\d/.test(ask)) return null;
  const value = parseIndoNumber(numbers[0]!);
  if (!(value > 0)) return null;

  // Pergeseran waktu atau "lebih banyak" butuh persamaan lain.
  if (/\btahun\s+(?:lagi|yang\s+lalu|lalu|kemudian|mendatang)\b|\blebih\s+(?:banyak|sedikit|tua|muda|panjang|pendek|berat|ringan)\b/.test(given)) return null;

  const mentions = (text: string, name: string) => new RegExp(`\\b${name}\\b`).test(text);
  const isSum = /\b(?:jumlah|total)(?:nya)?\b/.test(given);
  const isDiff = /\b(?:selisih|beda)(?:nya)?\b/.test(given);
  let parts: number;
  let basis: string;
  // "Jumlah siswa putra 20" adalah bagian putra, bukan jumlah keduanya.
  const knowsOneParty = mentions(given, nameA) !== mentions(given, nameB);
  if (isSum !== isDiff && !knowsOneParty) {
    parts = isSum ? r1 + r2 : Math.abs(r1 - r2);
    basis = isSum ? `${r1} + ${r2}` : `|${r1} − ${r2}|`;
  } else if (!isDiff && knowsOneParty) {
    parts = mentions(given, nameA) ? r1 : r2;
    basis = "bagian yang diketahui";
  } else {
    return null;
  }
  if (parts === 0) return null;

  let askedRatio: number;
  if (mentions(ask, nameA) !== mentions(ask, nameB)) askedRatio = mentions(ask, nameA) ? r1 : r2;
  else if (/\b(?:jumlah|total|seluruh)(?:nya)?\b/.test(ask)) askedRatio = r1 + r2;
  else if (/\b(?:selisih|beda)(?:nya)?\b/.test(ask)) askedRatio = Math.abs(r1 - r2);
  else if (/\byang\s+lebih\s+besar\b/.test(lower)) askedRatio = Math.max(r1, r2);
  else if (/\byang\s+lebih\s+(?:kecil|sedikit)\b/.test(lower)) askedRatio = Math.min(r1, r2);
  else return null;

  const isMoney = /\brp\.?\s*\d|\brupiah\b|\buang\b/.test(lower);
  const fmt = (n: number) => (isMoney ? formatRupiah(n, { compactPrefix: true }) : formatNum(n));
  const unit = value / parts;
  const result = unit * askedRatio;
  return {
    answer: fmt(result),
    explanation: `Jumlah bagian (${basis}) = ${parts}; 1 bagian = ${fmt(value)} ÷ ${parts} = ${fmt(unit)}; ${askedRatio} bagian = ${fmt(result)}.`,
    category: "MATEMATIKA",
    numericValue: result,
  };
}

/** "Sederhanakan perbandingan 18:24" -> "3:4" (bentuk perbandingan, bukan pecahan). */
function solveSimplifyRatio(lower: string): SharedMathHit | null {
  if (!/\b(?:sederhanakan|bentuk\s+(?:paling\s+)?sederhana)\b/.test(lower) || !/\b(?:perbandingan|rasio)\b/.test(lower)) return null;
  const pair = lower.match(/(\d+)(?:\s*\/\s*(\d+))?\s*:\s*(\d+)(?:\s*\/\s*(\d+))?(?!\s*[:\d])/);
  if (!pair || (lower.match(/\d+/g) || []).length !== pair.slice(1).filter(Boolean).length) return null;
  const a = Number(pair[1]) * Number(pair[4] ?? 1);
  const b = Number(pair[3]) * Number(pair[2] ?? 1);
  if (!a || !b) return null;
  const divisor = gcdNum(a, b);
  const answer = `${a / divisor}:${b / divisor}`;
  return { answer, explanation: `${pair[0]} = ${a}:${b}; dibagi FPB ${divisor} = ${answer}.`, category: "MATEMATIKA" };
}

export function solveSharedScaleRatio(rawQuestion: string): SharedMathHit | null {
  const lower = (rawQuestion || "").toLowerCase().replace(/\s+/g, " ").trim();
  return solveMapScale(lower) || solveRatioShare(lower) || solveSimplifyRatio(lower);
}
