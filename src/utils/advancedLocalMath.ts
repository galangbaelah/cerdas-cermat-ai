/**
 * Expanded Deterministic 0ms Math & Logic Solvers
 * Location: src/utils/advancedLocalMath.ts
 *
 * Pure TypeScript, zero external dependencies (runs identically in browser 0ms preview
 * and Node server). Covers high-frequency Indonesian Cerdas Cermat problems where
 * LLMs commonly miscount or lose precision:
 * 1. Layered & simple percentages, profit/loss %, simple savings interest (bunga tunggal)
 * 2. Fraction arithmetic (+, -, *, /, mixed numbers) & fraction-of-number word problems
 * 3. Distant terms (Un) & series sums (Sn) for arithmetic and geometric sequences
 * 4. Direct & inverse proportion (perbandingan senilai & berbalik nilai)
 * 5. Word-problem KPK cycles & FPB equal-distribution problems
 * 6. Compound time arithmetic (jam/menit/detik) & speed unit conversions (km/jam <-> m/s)
 */

import { solveSharedFractionOfChain } from '../../shared/math';
import { extractRequestedTargetUnit, convertUnitValue } from './questionTargetGuard';

export interface AdvancedMathHit {
  answer: string;
  explanation: string;
  category: 'MATEMATIKA' | 'FISIKA';
}

const UNSAFE_GUARD_RE =
  /\b(bukan|kecuali|selain|tidak\s+termasuk|tebak|jebakan|pilih\s+tepat|sebutkan\s+semua|pernyataan\s+yang)\b/i;

function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcmInt(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round(a) * Math.round(b)) / gcdInt(a, b);
}

function parseIndoNum(raw: string): number {
  const s = raw.trim().replace(/\s+/g, '');
  if (/^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(s)) {
    return parseFloat(s.replace(/\./g, '').replace(',', '.'));
  }
  if (/^-?\d+,\d+$/.test(s)) {
    return parseFloat(s.replace(',', '.'));
  }
  return parseFloat(s);
}

function fmtNum(val: number): string {
  if (!Number.isFinite(val)) return '';
  const rounded = Math.round(val * 1_000_000) / 1_000_000;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
    return String(Math.round(rounded));
  }
  return String(parseFloat(rounded.toFixed(4)));
}

function fmtThousandsIndo(val: number): string {
  if (!Number.isFinite(val)) return '';
  if (Math.abs(val - Math.round(val)) < 1e-9) {
    return Math.round(val).toLocaleString('id-ID');
  }
  return val.toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

function fmtRupiah(val: number): string {
  return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
}

// ---------------------------------------------------------------------------
// 1. PERCENTAGES, PROFIT/LOSS %, SIMPLE SAVINGS INTEREST
// ---------------------------------------------------------------------------
function solvePercentAndFinance(raw: string, lower: string): AdvancedMathHit | null {
  // 1a. Chained or direct percentage: "25% dari 40% dari 500" or "30% dari 250.000"
  // Guard against interest/discount/profit stories unless simple "X% dari Y"
  if (!/\b(bunga|diskon|potongan|untung|rugi|laba|selisih|jumlahkan|sisa|awal|sebelum)\b/.test(lower)) {
    const chainMatch = lower.match(
      /(?:berapa(?:kah)?|hasil(?:\s+dari)?|nilai(?:\s+dari)?\s+)?((?:\d+(?:[.,]\d+)?\s*%\s*(?:dari|×|\*|x)\s*)+)(rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)(?:\s*(?:rupiah))?(?:\s*(?:itu|adalah|yaitu|merupakan|sama\s+dengan|=))?(?:\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilai(?:nya)?))?(?:\s*\.{2,}|\s*\?*)*\s*$/i
    );
    if (chainMatch) {
      const pctMatches = chainMatch[1].match(/\d+(?:[.,]\d+)?/g) || [];
      const baseNum = parseIndoNum(chainMatch[3]);
      if (pctMatches.length >= 1 && pctMatches.length <= 4 && Number.isFinite(baseNum)) {
        let result = baseNum;
        const pctVals = pctMatches.map((p) => parseIndoNum(p));
        if (pctVals.some((p) => !Number.isFinite(p))) return null;
        for (const p of pctVals) {
          result = (result * p) / 100;
        }
        const hasRp = Boolean(chainMatch[2]) || /\brupiah\b/.test(lower);
        const answer = hasRp
          ? fmtRupiah(result)
          : baseNum >= 1000 && Math.abs(result - Math.round(result)) < 1e-9 && /\d\.\d{3}/.test(chainMatch[3])
          ? fmtThousandsIndo(result)
          : fmtNum(result);
        const chainLabel = pctVals.map((p) => `${fmtNum(p)}%`).join(' × ');
        return {
          answer,
          explanation: `${chainLabel} × ${chainMatch[3]} = ${answer}.`,
          category: 'MATEMATIKA',
        };
      }
    }
  }

  // 1b. Profit / Loss percentage: "Beli Rp 100.000 jual Rp 125.000, berapa persen untung/rugi?"
  if (/\b(persen|%)\b/.test(lower) && /\b(untung|keuntungan|laba|rugi|kerugian)\b/.test(lower)) {
    const buyMatch = lower.match(
      /(?:harga\s+beli|membeli|dibeli|beli|modal)(?:\s+(?:seharga|senilai|sebesar|dengan\s+harga))?\s*(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)/i
    );
    const sellMatch = lower.match(
      /(?:harga\s+jual|menjual|dijual|jual)(?:\s+(?:seharga|senilai|sebesar|dengan\s+harga|kembali\s+seharga))?\s*(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)/i
    );
    if (buyMatch && sellMatch) {
      const buy = parseIndoNum(buyMatch[1]);
      const sell = parseIndoNum(sellMatch[1]);
      if (buy > 0 && Number.isFinite(sell)) {
        const diff = Math.abs(sell - buy);
        const pct = (diff / buy) * 100;
        const status = sell >= buy ? 'Untung' : 'Rugi';
        return {
          answer: `${fmtNum(pct)}%`,
          explanation: `${status} = |${fmtRupiah(sell)} - ${fmtRupiah(buy)}| ÷ ${fmtRupiah(buy)} × 100% = ${fmtNum(pct)}%.`,
          category: 'MATEMATIKA',
        };
      }
    }
  }

  // 1c. Simple savings interest (bunga tunggal)
  if (/\bbunga\b/.test(lower) && /\b(tabung|menabung|simpan|modal|bank|pinjam)\b/.test(lower)) {
    if (/\bmajemuk\b/.test(lower)) return null; // guard compound interest
    const principalMatch = lower.match(/(?:rp\.?\s*)(\d{1,3}(?:\.\d{3})+|\d{4,}(?:[.,]\d+)?)/i);
    const rateMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:per\s*tahun|\/tahun|setahun|pertahun)/i);
    const monthsMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*bulan\b/i);
    const yearsMatch = lower.match(/(?:selama|waktu|setelah)\s+(\d+(?:[.,]\d+)?)\s*tahun\b/i);

    if (principalMatch && rateMatch && (monthsMatch || yearsMatch)) {
      const p = parseIndoNum(principalMatch[1]);
      const r = parseIndoNum(rateMatch[1]);
      const years = monthsMatch ? parseIndoNum(monthsMatch[1]) / 12 : parseIndoNum(yearsMatch![1]);
      if (p > 0 && r > 0 && years > 0) {
        const interest = p * (r / 100) * years;
        const asksTotal = /\b(total\s+tabungan|jumlah\s+tabungan|seluruh\s+tabungan|tabungan\s+akhir|jumlah\s+uang\s+(?:akhir|seluruhnya)|menjadi)\b/.test(
          lower
        );
        const total = p + interest;
        return {
          answer: asksTotal ? fmtRupiah(total) : fmtRupiah(interest),
          explanation: asksTotal
            ? `Bunga = ${fmtRupiah(interest)}, Total tabungan = ${fmtRupiah(p)} + ${fmtRupiah(interest)} = ${fmtRupiah(total)}.`
            : `Bunga = ${fmtRupiah(p)} × ${fmtNum(r)}% × ${fmtNum(years)} tahun = ${fmtRupiah(interest)}.`,
          category: 'MATEMATIKA',
        };
      }
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// 2. FRACTIONS (+, -, *, /, MIXED NUMBERS & FRACTION-OF-NUMBER)
// ---------------------------------------------------------------------------
interface Frac {
  n: number;
  d: number;
}

function reduceFrac(n: number, d: number): Frac {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcdInt(n, d);
  return { n: n / g, d: d / g };
}

function parseFracToken(token: string): Frac | null {
  const mixed = token.match(/^(-?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const w = parseInt(mixed[1], 10);
    const num = parseInt(mixed[2], 10);
    const den = parseInt(mixed[3], 10);
    if (den === 0) return null;
    const sign = w < 0 ? -1 : 1;
    return reduceFrac(sign * (Math.abs(w) * den + num), den);
  }
  const simple = token.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (simple) {
    const num = parseInt(simple[1], 10);
    const den = parseInt(simple[2], 10);
    if (den === 0) return null;
    return reduceFrac(num, den);
  }
  const whole = token.match(/^(-?\d+)$/);
  if (whole) {
    return { n: parseInt(whole[1], 10), d: 1 };
  }
  return null;
}

function formatFrac(f: Frac): string {
  const r = reduceFrac(f.n, f.d);
  if (r.d === 1) return String(r.n);
  return `${r.n}/${r.d}`;
}

function solveFractions(raw: string, lower: string): AdvancedMathHit | null {
  const chain = solveSharedFractionOfChain(raw);
  if (chain) return { answer: chain.answer, explanation: chain.explanation, category: 'MATEMATIKA' };

  // 2a. Word/fraction of number: "3/4 dari 120" or "dua per tiga dari 90"
  const wordFracMap: Array<[RegExp, number, number, string]> = [
    [/^(?:seperdua|satu\s+per\s*dua|setengah)$/i, 1, 2, '1/2'],
    [/^(?:sepertiga|satu\s+per\s*tiga)$/i, 1, 3, '1/3'],
    [/^(?:dua\s+per\s*tiga)$/i, 2, 3, '2/3'],
    [/^(?:seperempat|satu\s+per\s*empat)$/i, 1, 4, '1/4'],
    [/^(?:tiga\s+per\s*empat)$/i, 3, 4, '3/4'],
    [/^(?:seperlima|satu\s+per\s*lima)$/i, 1, 5, '1/5'],
    [/^(?:dua\s+per\s*lima)$/i, 2, 5, '2/5'],
    [/^(?:tiga\s+per\s*lima)$/i, 3, 5, '3/5'],
    [/^(?:empat\s+per\s*lima)$/i, 4, 5, '4/5'],
  ];

  // Ensure it's not a geometry/discount problem handled elsewhere
  if (!/\b(tabung|balok|kubus|lingkaran|jam|menit|detik|diskon|skala)\b/.test(lower)) {
    const fracOfNum = lower.match(
      /^(?:berapa(?:kah)?\s+|hasil(?:\s+dari)?\s+|nilai(?:\s+dari)?\s+)?(\d+\s*\/\s*\d+)\s+(?:dari|×|\*|x)\s+(rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)(?:\s*(?:itu|adalah|yaitu|merupakan|sama\s+dengan|=))?(?:\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilai(?:nya)?))?\s*(?:\.\.\.|…|\?)*$/i
    );
    if (fracOfNum) {
      const f = parseFracToken(fracOfNum[1]);
      const base = parseIndoNum(fracOfNum[3]);
      if (f && Number.isFinite(base)) {
        const res = (f.n * base) / f.d;
        const answer = fracOfNum[2]
          ? fmtRupiah(res)
          : base >= 1000 && /\d\.\d{3}/.test(fracOfNum[3])
          ? fmtThousandsIndo(res)
          : fmtNum(res);
        return {
          answer,
          explanation: `${fracOfNum[1]} × ${fracOfNum[3]} = ${answer}.`,
          category: 'MATEMATIKA',
        };
      }
    }

    const wordFracOfNum = lower.match(
      /^(?:berapa(?:kah)?\s+|hasil(?:\s+dari)?\s+|nilai(?:\s+dari)?\s+)?([a-z]+(?:\s+per\s*[a-z]+)?)\s+dari\s+(rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)(?:\s*(?:itu|adalah|yaitu|merupakan|sama\s+dengan|=))?(?:\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilai(?:nya)?))?\s*(?:\.\.\.|…|\?)*$/i
    );
    if (wordFracOfNum) {
      const matched = wordFracMap.find(([re]) => re.test(wordFracOfNum[1].trim()));
      if (matched) {
        const base = parseIndoNum(wordFracOfNum[3]);
        const res = (matched[1] * base) / matched[2];
        const answer = wordFracOfNum[2] ? fmtRupiah(res) : fmtNum(res);
        return {
          answer,
          explanation: `${matched[3]} × ${wordFracOfNum[3]} = ${answer}.`,
          category: 'MATEMATIKA',
        };
      }
    }
  }

  // 2b. Binary fraction arithmetic: "3/4 + 2/5", "2 1/2 - 1 3/4", "3/4 * 2/5", "3/4 : 1/2"
  // Guard against dates like 17/08/1945 or multi-operator long expressions
  if (/\d+\/\d+\/\d+/.test(raw) || /\b(jam|menit|km|cm|liter|kg|skala)\b/.test(lower)) {
    return null;
  }

  let expr = raw
    .replace(/^(?:berapa(?:kah)?\s+(?:hasil(?:\s+dari)?\s+)?|hasil(?:\s+dari)?\s+|hitung(?:lah)?\s+)/i, '')
    .replace(/\s*[?=]+\s*$/g, '')
    .replace(/\bdibagi\b|÷/gi, ':')
    .replace(/\bdikali\b|×/gi, '*')
    .replace(/\bditambah\b/gi, '+')
    .replace(/\bdikurangi\b/gi, '-')
    .trim();

  // Replace ' x ' between fraction/number tokens with '*'
  expr = expr.replace(/(\d)\s+[xX]\s+(\d)/g, '$1 * $2');

  const binaryMatch = expr.match(
    /^(-?\d+\s+\d+\s*\/\s*\d+|-?\d+\s*\/\s*\d+|-?\d+)\s*([+\-*:])\s*(-?\d+\s+\d+\s*\/\s*\d+|-?\d+\s*\/\s*\d+|-?\d+)$/
  );
  if (!binaryMatch) return null;

  // At least one side must actually be a fraction (so normal integer math goes to normal evaluator)
  if (!binaryMatch[1].includes('/') && !binaryMatch[3].includes('/')) return null;

  const f1 = parseFracToken(binaryMatch[1]);
  const f2 = parseFracToken(binaryMatch[3]);
  const op = binaryMatch[2];
  if (!f1 || !f2) return null;

  let res: Frac;
  if (op === '+') {
    res = reduceFrac(f1.n * f2.d + f2.n * f1.d, f1.d * f2.d);
  } else if (op === '-') {
    res = reduceFrac(f1.n * f2.d - f2.n * f1.d, f1.d * f2.d);
  } else if (op === '*') {
    res = reduceFrac(f1.n * f2.n, f1.d * f2.d);
  } else {
    if (f2.n === 0) return null;
    res = reduceFrac(f1.n * f2.d, f1.d * f2.n);
  }

  const formatted = formatFrac(res);
  return {
    answer: formatted,
    explanation: `${binaryMatch[1].trim()} ${op} ${binaryMatch[3].trim()} = ${formatted}.`,
    category: 'MATEMATIKA',
  };
}

// ---------------------------------------------------------------------------
// 3. ARITHMETIC & GEOMETRIC SEQUENCES (Un & Sn)
// ---------------------------------------------------------------------------
function solveSequencesUnSn(lower: string): AdvancedMathHit | null {
  if (!/\b(barisan|deret|aritmatika|aritmetika|geometri|suku\s+ke|suku\s+pertama)\b/.test(lower)) {
    return null;
  }

  const asksSum = /\b(jumlah\s+\d+\s+suku\s+pertama|jumlah\s+dari\s+\d+\s+suku)\b/.test(lower);
  const asksUn = /\bsuku\s+ke[\s-]*(\d+)\b/.test(lower);
  if (!asksSum && !asksUn) return null;

  const targetMatch = asksSum
    ? lower.match(/jumlah\s+(?:dari\s+)?(\d+)\s+suku/)
    : lower.match(/suku\s+ke[\s-]*(\d+)/);
  if (!targetMatch) return null;

  const n = parseInt(targetMatch[1], 10);
  if (!Number.isFinite(n) || n < 1 || n > 1000) return null;

  // Extract the trailing sequence part after target mention or explicit list of 3+ numbers
  // Prefer isolating the series fragment from text
  const cleanedForSeq = lower
    .replace(/(?:jumlah\s+(?:dari\s+)?\d+\s+suku(?:\s+pertama)?|suku\s+ke[\s-]*\d+)/g, ' ');
  const seqMatches = cleanedForSeq.match(/(?:^|\s|,|:|\+)(-?\d+(?:[.,]\d+)?)/g);
  if (!seqMatches || seqMatches.length < 3) return null;

  const terms = seqMatches
    .map((t) => parseIndoNum(t.replace(/^[\s,:+]+/, '')))
    .filter((v) => Number.isFinite(v));

  if (terms.length < 3 || terms.length > 10) return null;

  const a = terms[0];
  const d1 = terms[1] - terms[0];
  const isArith = terms.every((val, idx) => idx === 0 || Math.abs(val - terms[idx - 1] - d1) < 1e-6);

  const isGeo =
    !isArith &&
    terms[0] !== 0 &&
    terms.every((val) => val !== 0) &&
    (() => {
      const r = terms[1] / terms[0];
      if (!Number.isFinite(r) || r === 1) return false;
      return terms.every((val, idx) => idx === 0 || Math.abs(val / terms[idx - 1] - r) < 1e-6);
    })();

  if (/\bgeometri\b/.test(lower) && !isGeo) return null;
  if (/\b(aritmatika|aritmetika)\b/.test(lower) && !isArith) return null;

  if (isArith) {
    if (asksSum) {
      const sn = (n / 2) * (2 * a + (n - 1) * d1);
      return {
        answer: fmtNum(sn),
        explanation: `Deret aritmatika (a = ${fmtNum(a)}, b = ${fmtNum(d1)}): S_${n} = (${n}/2)(2(${fmtNum(a)}) + ${n - 1}(${fmtNum(d1)})) = ${fmtNum(sn)}.`,
        category: 'MATEMATIKA',
      };
    }
    const un = a + (n - 1) * d1;
    return {
      answer: fmtNum(un),
      explanation: `Barisan aritmatika (a = ${fmtNum(a)}, b = ${fmtNum(d1)}): U_${n} = ${fmtNum(a)} + (${n}-1)×${fmtNum(d1)} = ${fmtNum(un)}.`,
      category: 'MATEMATIKA',
    };
  }

  if (isGeo) {
    const r = terms[1] / terms[0];
    // Prevent astronomical overflow beyond safe integer range
    const estPow = Math.pow(Math.abs(r), n);
    if (!Number.isFinite(estPow) || estPow > 1e12) return null;

    if (asksSum) {
      const sn = (a * (Math.pow(r, n) - 1)) / (r - 1);
      if (!Number.isFinite(sn)) return null;
      return {
        answer: fmtNum(sn),
        explanation: `Deret geometri (a = ${fmtNum(a)}, r = ${fmtNum(r)}): S_${n} = ${fmtNum(sn)}.`,
        category: 'MATEMATIKA',
      };
    }
    const un = a * Math.pow(r, n - 1);
    if (!Number.isFinite(un)) return null;
    return {
      answer: fmtNum(un),
      explanation: `Barisan geometri (a = ${fmtNum(a)}, r = ${fmtNum(r)}): U_${n} = ${fmtNum(a)} × ${fmtNum(r)}^${n - 1} = ${fmtNum(un)}.`,
      category: 'MATEMATIKA',
    };
  }

  return null;
}

// ---------------------------------------------------------------------------
// 4. DIRECT & INVERSE PROPORTION (PERBANDINGAN SENILAI & BERBALIK NILAI)
// ---------------------------------------------------------------------------
function solveProportion(lower: string): AdvancedMathHit | null {
  // Guard against multi-ratio (A:B:C) or sum/difference ratio word problems ("jumlah umur")
  if (/\b(jumlah\s+umur|selisih\s+umur|jumlah\s+uang|selisih\s+uang|tambahan\s+pekerja|pekerja\s+tambahan|ditambah\s+\d+\s+(?:orang\s+)?pekerja)\b/.test(lower)) {
    return null;
  }

  const requestedTarget = extractRequestedTargetUnit(lower);
  const allNumericTokens = lower.match(/\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?/g) || [];
  const totalNumCount = allNumericTokens.length;

  // 4.0 Compound 3-variable work-rate proportion (Workers/Machines + Output + Time)
  // Example: "Jika 5 mesin menghasilkan 5 barang dalam 5 menit, berapa waktu yang dibutuhkan 100 mesin untuk menghasilkan 100 barang?"
  // Formula: rate_per_worker = P1 / (W1 * T1), so:
  // - Find T2: T2 = T1 * (W1 / W2) * (P2 / P1)
  // - Find P2: P2 = P1 * (W2 / W1) * (T2 / T1)
  // - Find W2: W2 = W1 * (P2 / P1) * (T1 / T2)
  if (
    totalNumCount === 5 &&
    !/\b(berhenti|istirahat|libur|tambahan|ditambah|dikurangi|berkurang|lebih\s+cepat|lebih\s+lambat|masing-masing|kecuali)\b/.test(
      lower
    )
  ) {
    type QtyToken = {
      kind: 'W' | 'P' | 'T';
      val: number;
      noun: string;
      start: number;
      end: number;
    };

    const collectMatches = (re: RegExp, kind: 'W' | 'P' | 'T'): QtyToken[] => {
      const out: QtyToken[] = [];
      for (const m of lower.matchAll(re)) {
        const idx = m.index ?? 0;
        const val = parseIndoNum(m[1]);
        if (!(val > 0)) continue;
        out.push({
          kind,
          val,
          noun: (m[2] || '').toLowerCase(),
          start: idx,
          end: idx + m[0].length,
        });
      }
      return out;
    };

    const wTokens = collectMatches(
      /(\d+(?:[.,]\d+)?)\s*(?:buah\s+|unit\s+|ekor\s+|orang\s+)?(mesin|pekerja|buruh|tukang|kuli|karyawan|pegawai|penjahit|orang|robot)\b/gi,
      'W'
    );
    const pTokens = collectMatches(
      /(\d+(?:[.,]\d+)?)\s*(?:buah\s+|unit\s+|ekor\s+|lembar\s+|potong\s+)?(barang|benda|produk|widget|meja|kursi|baju|kemeja|celana|buku|lembar|halaman|paket|kotak|roti|kue|sepatu|tikus|rumah|pakaian|mobil|motor|sepeda|karton|botol|kaleng|porsi|soal)\b/gi,
      'P'
    );
    const tTokens = collectMatches(
      /(\d+(?:[.,]\d+)?)\s*(hari|jam|menit|detik|minggu)\b/gi,
      'T'
    );

    const combined = [...wTokens, ...pTokens, ...tTokens].sort((a, b) => a.start - b.start);
    const nonOverlapping =
      combined.length === 5 &&
      combined.every((tok, idx) => idx === 0 || tok.start >= combined[idx - 1].end);

    if (nonOverlapping) {
      const firstThreeKinds = new Set(combined.slice(0, 3).map((t) => t.kind));
      const hasCompleteFirstClause =
        firstThreeKinds.has('W') && firstThreeKinds.has('P') && firstThreeKinds.has('T');

      if (hasCompleteFirstClause) {
        if (wTokens.length === 2 && pTokens.length === 2 && tTokens.length === 1) {
          const w1 = wTokens[0].val;
          const w2 = wTokens[1].val;
          const p1 = pTokens[0].val;
          const p2 = pTokens[1].val;
          const t1 = tTokens[0].val;
          const sourceUnit = tTokens[0].noun;
          const t2 = (t1 * w1 * p2) / (w2 * p1);
          if (Number.isFinite(t2) && t2 > 0) {
            if (requestedTarget?.dimension === 'TIME' && requestedTarget.unit !== sourceUnit) {
              const converted = convertUnitValue(t2, sourceUnit, requestedTarget.unit);
              if (converted) {
                return {
                  answer: converted.formatted,
                  explanation: `Laju kerja gabungan: ${fmtNum(t1)} × (${fmtNum(w1)} ÷ ${fmtNum(w2)}) × (${fmtNum(p2)} ÷ ${fmtNum(p1)}) = ${fmtNum(t2)} ${sourceUnit} = ${converted.formatted}.`,
                  category: 'MATEMATIKA',
                };
              }
            }
            return {
              answer: `${fmtNum(t2)} ${sourceUnit}`,
              explanation: `Laju kerja gabungan: ${fmtNum(t1)} × (${fmtNum(w1)} ÷ ${fmtNum(w2)}) × (${fmtNum(p2)} ÷ ${fmtNum(p1)}) = ${fmtNum(t2)} ${sourceUnit}.`,
              category: 'MATEMATIKA',
            };
          }
        }

        if (wTokens.length === 2 && pTokens.length === 1 && tTokens.length === 2) {
          const w1 = wTokens[0].val;
          const w2 = wTokens[1].val;
          const p1 = pTokens[0].val;
          const itemNoun = pTokens[0].noun;
          const t1 = tTokens[0].val;
          let t2 = tTokens[1].val;
          if (tTokens[1].noun !== tTokens[0].noun) {
            const conv = convertUnitValue(t2, tTokens[1].noun, tTokens[0].noun);
            if (!conv) return null;
            t2 = conv.value;
          }
          const p2 = (p1 * w2 * t2) / (w1 * t1);
          if (Number.isFinite(p2) && p2 > 0) {
            return {
              answer: `${fmtNum(p2)} ${itemNoun}`,
              explanation: `Laju kerja gabungan: ${fmtNum(p1)} × (${fmtNum(w2)} ÷ ${fmtNum(w1)}) × (${fmtNum(t2)} ÷ ${fmtNum(t1)}) = ${fmtNum(p2)} ${itemNoun}.`,
              category: 'MATEMATIKA',
            };
          }
        }

        if (wTokens.length === 1 && pTokens.length === 2 && tTokens.length === 2) {
          const w1 = wTokens[0].val;
          const workerLabel = wTokens[0].noun;
          const p1 = pTokens[0].val;
          const p2 = pTokens[1].val;
          const t1 = tTokens[0].val;
          let t2 = tTokens[1].val;
          if (tTokens[1].noun !== tTokens[0].noun) {
            const conv = convertUnitValue(t2, tTokens[1].noun, tTokens[0].noun);
            if (!conv) return null;
            t2 = conv.value;
          }
          const w2 = (w1 * p2 * t1) / (p1 * t2);
          if (Number.isFinite(w2) && w2 > 0) {
            return {
              answer: `${fmtNum(w2)} ${workerLabel}`,
              explanation: `Laju kerja gabungan: ${fmtNum(w1)} × (${fmtNum(p2)} ÷ ${fmtNum(p1)}) × (${fmtNum(t1)} ÷ ${fmtNum(t2)}) = ${fmtNum(w2)} ${workerLabel}.`,
              category: 'MATEMATIKA',
            };
          }
        }
      }
    }
  }

  // 4a. Inverse proportion: Workers & Time (STRICTLY 3 numeric quantities — never drop output counts!)
  // Handles both:
  // - "Jika 5 pekerja menyelesaikan pekerjaan dalam 12 hari, berapa hari jika dikerjakan 10 pekerja..."
  // - "Suatu pekerjaan selesai dalam 12 hari oleh 5 pekerja, berapa hari jika dikerjakan 10 pekerja?"
  const workerNoun = `(?:orang\\s+)?(?:pekerja|buruh|tukang|kuli|karyawan|pegawai|penjahit|mesin|orang)`;
  const invWorkersWorkersFirst =
    totalNumCount === 3
      ? lower.match(
          new RegExp(
            `(\\d+(?:[.,]\\d+)?)\\s*${workerNoun}[\\s\\S]{0,85}?(\\d+(?:[.,]\\d+)?)\\s*(hari|jam|menit|minggu)[\\s\\S]{0,95}?(\\d+(?:[.,]\\d+)?)\\s*${workerNoun}`,
            'i'
          )
        )
      : null;
  const invWorkersTimeFirst =
    totalNumCount === 3 && !invWorkersWorkersFirst
      ? lower.match(
          new RegExp(
            `(?:suatu\\s+)?pekerjaan[\\s\\S]{0,40}?(?:selesai|dalam)\\s*(\\d+(?:[.,]\\d+)?)\\s*(hari|jam|menit|minggu)[\\s\\S]{0,30}?(?:oleh|dengan)\\s*(\\d+(?:[.,]\\d+)?)\\s*${workerNoun}[\\s\\S]{0,95}?(\\d+(?:[.,]\\d+)?)\\s*${workerNoun}`,
            'i'
          )
        )
      : null;

  if (invWorkersWorkersFirst || invWorkersTimeFirst) {
    const w1 = parseIndoNum(invWorkersWorkersFirst ? invWorkersWorkersFirst[1] : invWorkersTimeFirst![3]);
    const t1 = parseIndoNum(invWorkersWorkersFirst ? invWorkersWorkersFirst[2] : invWorkersTimeFirst![1]);
    const sourceUnit = (invWorkersWorkersFirst ? invWorkersWorkersFirst[3] : invWorkersTimeFirst![2]).toLowerCase();
    const w2 = parseIndoNum(invWorkersWorkersFirst ? invWorkersWorkersFirst[4] : invWorkersTimeFirst![4]);
    if (w1 > 0 && t1 > 0 && w2 > 0) {
      const t2 = (w1 * t1) / w2;
      if (requestedTarget?.dimension === 'TIME' && requestedTarget.unit !== sourceUnit) {
        const converted = convertUnitValue(t2, sourceUnit, requestedTarget.unit);
        if (converted) {
          return {
            answer: converted.formatted,
            explanation: `Perbandingan berbalik nilai: (${fmtNum(w1)} × ${fmtNum(t1)}) ÷ ${fmtNum(w2)} = ${fmtNum(t2)} ${sourceUnit} = ${converted.formatted}.`,
            category: 'MATEMATIKA',
          };
        }
      }
      return {
        answer: `${fmtNum(t2)} ${sourceUnit}`,
        explanation: `Perbandingan berbalik nilai: (${fmtNum(w1)} × ${fmtNum(t1)}) ÷ ${fmtNum(w2)} = ${fmtNum(t2)} ${sourceUnit}.`,
        category: 'MATEMATIKA',
      };
    }
  }

  // 4b. Inverse proportion: Livestock food supplies ("20 ekor sapi menghabiskan persediaan 15 hari, berapa hari jika 25 ekor sapi?")
  const animalNoun = `(?:ekor\\s+)?(?:sapi|kambing|ayam|itik|bebek|ternak|ekor)`;
  const invAnimalMatch =
    totalNumCount === 3
      ? lower.match(
          new RegExp(
            `(\\d+(?:[.,]\\d+)?)\\s*${animalNoun}[\\s\\S]{0,85}?(\\d+(?:[.,]\\d+)?)\\s*(hari|minggu|jam)[\\s\\S]{0,95}?(\\d+(?:[.,]\\d+)?)\\s*${animalNoun}`,
            'i'
          )
        )
      : null;
  if (invAnimalMatch) {
    const a1 = parseIndoNum(invAnimalMatch[1]);
    const d1 = parseIndoNum(invAnimalMatch[2]);
    const sourceUnit = invAnimalMatch[3].toLowerCase();
    const a2 = parseIndoNum(invAnimalMatch[4]);
    if (a1 > 0 && d1 > 0 && a2 > 0) {
      const d2 = (a1 * d1) / a2;
      if (requestedTarget?.dimension === 'TIME' && requestedTarget.unit !== sourceUnit) {
        const converted = convertUnitValue(d2, sourceUnit, requestedTarget.unit);
        if (converted) {
          return {
            answer: converted.formatted,
            explanation: `Perbandingan berbalik nilai: (${fmtNum(a1)} × ${fmtNum(d1)}) ÷ ${fmtNum(a2)} = ${fmtNum(d2)} ${sourceUnit} = ${converted.formatted}.`,
            category: 'MATEMATIKA',
          };
        }
      }
      return {
        answer: `${fmtNum(d2)} ${sourceUnit}`,
        explanation: `Perbandingan berbalik nilai: (${fmtNum(a1)} × ${fmtNum(d1)}) ÷ ${fmtNum(a2)} = ${fmtNum(d2)} ${sourceUnit}.`,
        category: 'MATEMATIKA',
      };
    }
  }

  // 4c. Direct proportion: Unit Price ("5 buku harganya Rp 25.000, berapa harga 8 buku?")
  if (!/\b(diskon|potongan|untung|rugi|kembalian|ditambah|sisanya)\b/.test(lower)) {
    const unitPriceMatch = lower.match(
      /(\d+(?:[.,]\d+)?)\s*(?:buah\s+)?(buku|pensil|pulpen|pena|baju|kaos|sepatu|roti|telur|jeruk|apel|kg|liter|botol|kotak|bungkus)\s+(?:harga(?:nya)?|dibeli\s+dengan\s+harga|berharga|seharga)\s*(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)[\s\S]{0,65}?(\d+(?:[.,]\d+)?)\s*(?:buah\s+)?\2\b/i
    );
    if (unitPriceMatch) {
      const q1 = parseIndoNum(unitPriceMatch[1]);
      const p1 = parseIndoNum(unitPriceMatch[3]);
      const q2 = parseIndoNum(unitPriceMatch[4]);
      if (q1 > 0 && p1 > 0 && q2 > 0) {
        const p2 = (p1 / q1) * q2;
        return {
          answer: fmtRupiah(p2),
          explanation: `Perbandingan senilai: (${fmtRupiah(p1)} ÷ ${fmtNum(q1)}) × ${fmtNum(q2)} = ${fmtRupiah(p2)}.`,
          category: 'MATEMATIKA',
        };
      }
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// 5. WORD-PROBLEM KPK CYCLES & FPB EQUAL DISTRIBUTION
// ---------------------------------------------------------------------------
function solveKpkFpbWordProblems(lower: string): AdvancedMathHit | null {
  // 5a. KPK simultaneous cycle: "Lampu A menyala setiap 4 menit dan lampu B setiap 6 menit..."
  const isCycleKpk =
    /\b(setiap|tiap)\b/.test(lower) &&
    /\b(bersama(?:-sama)?|bersamaan|serentak|lagi)\b/.test(lower) &&
    !/\btanggal\b/.test(lower); // calendar month-wrap left to AI unless purely minutes/hours

  if (isCycleKpk) {
    const freqMatches = Array.from(
      lower.matchAll(/(?:setiap|tiap)\s+(\d+)\s*(detik|menit|jam|hari)\b/gi)
    );
    // Also match "A 4 menit, B 6 menit, C 8 menit" when "setiap" appears once
    let nums: number[] = [];
    let unit = '';
    if (freqMatches.length >= 2) {
      const units = new Set(freqMatches.map((m) => m[2].toLowerCase()));
      if (units.size === 1) {
        nums = freqMatches.map((m) => parseInt(m[1], 10));
        unit = freqMatches[0][2].toLowerCase();
      }
    } else if (freqMatches.length === 1) {
      unit = freqMatches[0][2].toLowerCase();
      const allUnitNums = Array.from(lower.matchAll(new RegExp(`(\\d+)\\s*${unit}\\b`, 'gi'))).map((m) =>
        parseInt(m[1], 10)
      );
      if (allUnitNums.length >= 2 && allUnitNums.length <= 4) {
        nums = allUnitNums;
      }
    }

    if (nums.length >= 2 && nums.length <= 4 && nums.every((n) => n > 0 && n <= 360)) {
      const kpkVal = nums.reduce((acc, n) => lcmInt(acc, n));
      const clockMatch = lower.match(/\bpukul\s+(\d{1,2})[:.](\d{2})\b/i);

      if (clockMatch && /\bpukul\s+berapa\b/.test(lower) && (unit === 'menit' || unit === 'jam')) {
        const baseH = parseInt(clockMatch[1], 10);
        const baseM = parseInt(clockMatch[2], 10);
        const addMins = unit === 'jam' ? kpkVal * 60 : kpkVal;
        const totalMins = (baseH * 60 + baseM + addMins) % (24 * 60);
        const outH = String(Math.floor(totalMins / 60)).padStart(2, '0');
        const outM = String(totalMins % 60).padStart(2, '0');
        const sep = clockMatch[0].includes(':') ? ':' : '.';
        return {
          answer: `${outH}${sep}${outM}`,
          explanation: `KPK(${nums.join(', ')}) = ${kpkVal} ${unit}. Ditambahkan ke pukul ${clockMatch[1]}:${clockMatch[2]} menjadi ${outH}${sep}${outM}.`,
          category: 'MATEMATIKA',
        };
      }

      if (!clockMatch && !/\bpukul\b/.test(lower)) {
        return {
          answer: `${kpkVal} ${unit}`,
          explanation: `KPK dari ${nums.join(', ')} adalah ${kpkVal} ${unit}.`,
          category: 'MATEMATIKA',
        };
      }
    }
  }

  // 5b. FPB distribution: "membagi 24 kue dan 36 permen sama banyak ... berapa terbanyak/maksimal?"
  const isDistFpb =
    /\bsama\s+banyak\b/.test(lower) &&
    /\b(terbanyak|paling\s+banyak|maksimal|maksimum)\b/.test(lower) &&
    /\b(anak|orang|plastik|kantong|bingkisan|paket|wadah|kelompok)\b/.test(lower) &&
    !/\bmasing-masing\b/.test(lower); // guard "berapa buah per plastik" vs "berapa plastik"

  if (isDistFpb) {
    const itemNums = Array.from(lower.matchAll(/\b(\d+)\s+(?:buah|butir|kue|permen|buku|pensil|pulpen|jeruk|apel|mangga|coklat|roti|potong|biji)\b/gi)).map(
      (m) => parseInt(m[1], 10)
    );
    if (itemNums.length >= 2 && itemNums.length <= 4 && itemNums.every((n) => n > 0 && n <= 10000)) {
      const fpbVal = itemNums.reduce((acc, n) => gcdInt(acc, n));
      return {
        answer: String(fpbVal),
        explanation: `FPB dari ${itemNums.join(', ')} adalah ${fpbVal}.`,
        category: 'MATEMATIKA',
      };
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// 6. COMPOUND TIME ARITHMETIC & SPEED UNIT CONVERSIONS (km/jam <-> m/s)
// ---------------------------------------------------------------------------
function solveTimeAndSpeedConversions(lower: string): AdvancedMathHit | null {
  // 6a. Speed conversions: "36 km/jam = ... m/s" or "20 m/s = ... km/jam"
  if (!/\b(jarak|waktu\s+tempuh|ditempuh|berangkat|tiba)\b/.test(lower)) {
    const kmhToMs = lower.match(
      /(\d+(?:[.,]\d+)?)\s*km\/jam\s*(?:=|adalah|sama\s+dengan|diubah\s+ke|ke|dalam(?:\s+satuan)?|berapa)\s*(?:\.{2,}\s*|\?+\s*|berapa\s+)?m\/s\b/i
    );
    if (kmhToMs) {
      const v = parseIndoNum(kmhToMs[1]);
      const ms = (v * 1000) / 3600;
      return {
        answer: `${fmtNum(ms)} m/s`,
        explanation: `${fmtNum(v)} km/jam = (${fmtNum(v)} × 1000) ÷ 3600 = ${fmtNum(ms)} m/s.`,
        category: 'FISIKA',
      };
    }

    const msToKmh = lower.match(
      /(\d+(?:[.,]\d+)?)\s*m\/s\s*(?:=|adalah|sama\s+dengan|diubah\s+ke|ke|dalam(?:\s+satuan)?|berapa)\s*(?:\.{2,}\s*|\?+\s*|berapa\s+)?km\/jam\b/i
    );
    if (msToKmh) {
      const v = parseIndoNum(msToKmh[1]);
      const kmh = (v * 3600) / 1000;
      return {
        answer: `${fmtNum(kmh)} km/jam`,
        explanation: `${fmtNum(v)} m/s = (${fmtNum(v)} × 3600) ÷ 1000 = ${fmtNum(kmh)} km/jam.`,
        category: 'FISIKA',
      };
    }
  }

  // 6b. Compound time arithmetic: "2 jam 45 menit + 1 jam 30 menit" (optionally "= ... menit/detik")
  if (!/\b(pukul|kecepatan|jarak|km\/jam|berangkat|tiba)\b/.test(lower)) {
    const compoundOpMatch = lower.match(
      /(\d+)\s*jam(?:\s+(\d+)\s*menit)?(?:\s+(\d+)\s*detik)?\s*([+\-])\s*(\d+)\s*jam(?:\s+(\d+)\s*menit)?(?:\s+(\d+)\s*detik)?/i
    );
    if (compoundOpMatch) {
      const s1 =
        parseInt(compoundOpMatch[1], 10) * 3600 +
        (compoundOpMatch[2] ? parseInt(compoundOpMatch[2], 10) * 60 : 0) +
        (compoundOpMatch[3] ? parseInt(compoundOpMatch[3], 10) : 0);
      const op = compoundOpMatch[4];
      const s2 =
        parseInt(compoundOpMatch[5], 10) * 3600 +
        (compoundOpMatch[6] ? parseInt(compoundOpMatch[6], 10) * 60 : 0) +
        (compoundOpMatch[7] ? parseInt(compoundOpMatch[7], 10) : 0);

      const totalSec = op === '+' ? s1 + s2 : s1 - s2;
      if (totalSec < 0) return null;

      if (/=\s*(?:\.{2,}|berapa|\?)*\s*detik\b|\bdalam\s+(?:satuan\s+)?detik\b/.test(lower)) {
        return {
          answer: `${totalSec} detik`,
          explanation: `Total durasi = ${totalSec} detik.`,
          category: 'MATEMATIKA',
        };
      }
      if (/=\s*(?:\.{2,}|berapa|\?)*\s*menit\b|\bdalam\s+(?:satuan\s+)?menit\b/.test(lower)) {
        const mins = totalSec / 60;
        return {
          answer: `${fmtNum(mins)} menit`,
          explanation: `Total durasi = ${fmtNum(mins)} menit.`,
          category: 'MATEMATIKA',
        };
      }

      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const sec = totalSec % 60;
      const parts: string[] = [];
      if (h > 0) parts.push(`${h} jam`);
      if (m > 0) parts.push(`${m} menit`);
      if (sec > 0) parts.push(`${sec} detik`);
      if (parts.length === 0) parts.push('0 menit');

      return {
        answer: parts.join(' '),
        explanation: `Hasil perhitungan waktu = ${parts.join(' ')}.`,
        category: 'MATEMATIKA',
      };
    }
  }

  return null;
}

export function solveAdvancedLocalMath(question: string): AdvancedMathHit | null {
  const raw = (question || '').trim();
  if (!raw || raw.length < 4 || raw.length > 320) return null;
  if (/(?:^|\s)[a-e][\.\:\)]\s+/i.test(raw)) return null;
  if (UNSAFE_GUARD_RE.test(raw)) return null;

  const lower = raw.toLowerCase().replace(/\s+/g, ' ').trim();

  return (
    solvePercentAndFinance(raw, lower) ||
    solveFractions(raw, lower) ||
    solveSequencesUnSn(lower) ||
    solveProportion(lower) ||
    solveKpkFpbWordProblems(lower) ||
    solveTimeAndSpeedConversions(lower)
  );
}
