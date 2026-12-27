/**
 * Shared Social Arithmetic Core (`shared/math/socialArithmeticCore.ts`)
 * Single canonical source of truth for discount (single, reverse, savings-only, stacked),
 * profit/loss, PPN/tax, and simple interest word problems across server and browser.
 */
import { formatMathNumber, formatRupiah, normalizeIndonesianNumbers } from "./mathPrimitives";

export interface SharedMathHit {
  answer: string;
  explanation: string;
  category: "MATEMATIKA";
  numericValue?: number;
}

function extractBasePrice(rawText: string, cleanLower: string): number {
  const rawPriceMatch =
    rawText.match(/(?:seharga|membeli.*?seharga)\s*(?:sebesar)?\s*(?:rp\.?|rupiah)?\s*(\d{1,3}(?:\.\d{3})+|\d+)(?!\d|\s*[%])/i) ||
    rawText.match(/(?:modal|harga(?:\s+(?:awal(?:nya)?|beli|akhir(?:nya)?|asli(?:nya)?))?|tabungan|menabung|meminjam|pinjaman)\s*(?:sebesar|adalah|=)?\s*(?:rp\.?|rupiah)?\s*(\d{1,3}(?:\.\d{3})+|\d+)(?!\d|\s*[%])/i) ||
    rawText.match(/(?:rp\.?)\s*(\d{1,3}(?:\.\d{3})+|\d+)(?!\d|\s*[%])/i);

  let price = rawPriceMatch
    ? parseFloat(rawPriceMatch[1].replace(/\./g, "").replace(",", "."))
    : NaN;

  if (Number.isNaN(price)) {
    const cleanPriceMatch =
      cleanLower.match(/(?:seharga|membeli.*?seharga)\s*(?:sebesar)?\s*(?:rp\.?|rupiah)?\s*(\d+(?:[.,]\d+)?)(?!\d|\s*[%])/i) ||
      cleanLower.match(/(?:modal|harga(?:\s+beli)?|tabungan|menabung|meminjam|pinjaman)\s*(?:sebesar|adalah|=)?\s*(?:rp\.?|rupiah)?\s*(\d+(?:[.,]\d+)?)(?!\d|\s*[%])/i) ||
      cleanLower.match(/(?:rp\.?)\s*(\d+(?:[.,]\d+)?)(?!\d|\s*[%])/i) ||
      cleanLower.match(/^(\d+)\s*(?:diskon|potongan|rabat|,)/i) ||
      cleanLower.match(/(\d+)\s*(?:diskon|potongan|rabat)/i);
    if (cleanPriceMatch) {
      price = parseFloat(cleanPriceMatch[1].replace(/\./g, "").replace(",", "."));
    }
  }
  return price;
}

interface PercentStep {
  value: number;
  isIncrease: boolean;
}

const PERCENT_DIRECTION_RE =
  /\b(?:(naik(?:kan|an)?|(?:di|me)naik(?:kan|an)|kenaikan|meningkat|(?:di|me)ningkatkan|bertambah|ppn|pajak)|((?:di|men)?diskon|potongan|(?:di|me)?potong|rabat|(?:di|me)?turun(?:kan)?|menurun|penurunan|(?:ber|di)?kurang(?:i)?))\b/g;

/** Arah tiap persen = kata kerja terakhir sebelum angkanya; "50% + 20%" / "50% ditambah 20%" mewarisi arah sebelumnya. */
function extractPercentSteps(cleanLower: string): PercentStep[] {
  const steps: PercentStep[] = [];
  const pctRegex = /(\d+(?:[.,]\d+)?)\s*%/g;
  let isIncrease = false;
  let segmentStart = 0;
  let m: RegExpExecArray | null;
  while ((m = pctRegex.exec(cleanLower)) !== null) {
    const direction = [...cleanLower.slice(segmentStart, m.index).matchAll(PERCENT_DIRECTION_RE)].pop();
    if (direction) isIncrease = Boolean(direction[1]);
    segmentStart = pctRegex.lastIndex;
    const value = parseFloat(m[1].replace(",", "."));
    if (!Number.isNaN(value) && value > 0 && value <= 100) {
      steps.push({ value, isIncrease });
    }
  }
  return steps;
}

function extractPercentages(cleanLower: string): number[] {
  return extractPercentSteps(cleanLower).map((step) => step.value);
}

const REVERSE_ASK_RE =
  /\b(?:berapa(?:kah)?|tentukan|hitung(?:lah)?|carilah|cari|mencari|besar(?:nya)?)\s+(?:harga\s+awal(?:nya)?|harga\s+sebelum\s+(?:diskon|didiskon)|sebelum\s+diskon|harga\s+asli(?:nya)?|harga\s+mula-?mula|harga\s+semula)\b[^.?]*/i;

/**
 * Canonical discount solver supporting:
 * 1. Stacked/cascading discounts (e.g. "diskon 20% lalu 15%" / "50% + 20%"),
 *    including mixed directions ("naik 20% lalu diskon 20%")
 * 2. Reverse discount ("harga setelah diskon 25% adalah Rp150.000, berapa harga awalnya?")
 * 3. Savings-only discount ("berapa besar potongan/diskon?")
 * 4. Standard single discount ("harga awalnya Rp200.000 mendapat diskon 25%, berapa harga yang harus dibayar?")
 *
 * Uses the strict v1.4.45 positive+negative original-price guard so sentences stating
 * "harga awalnya Rp200.000 ... berapa yang harus dibayar?" NEVER invert into reverse discount.
 */
export function solveSharedDiscount(
  rawQuestion: string,
  options?: { allowStacked?: boolean; preserveCompactPrefix?: boolean }
): SharedMathHit | null {
  const rawText = (rawQuestion || "").trim();
  if (!rawText) return null;

  const clean = normalizeIndonesianNumbers(rawText).toLowerCase().trim();
  const isDiscountContext = /\b(?:(?:di|men)?diskon|potongan(?:\s+harga)?|rabat)\b/i.test(clean);
  if (!isDiscountContext) return null;

  const percentSteps = extractPercentSteps(clean);
  const percentages = percentSteps.map((step) => step.value);
  if (percentages.length === 0) return null;

  const basePrice = extractBasePrice(rawText, clean);
  if (!Number.isFinite(basePrice) || basePrice <= 0) return null;

  const compactPrefix = Boolean(options?.preserveCompactPrefix && /rp\d/i.test(rawText));
  const fmtRp = (v: number) => formatRupiah(v, { compactPrefix });

  // 1. Sequential / stacked discounts
  if (percentages.length >= 2) {
    if (options?.allowStacked === false) return null;
    // "setelah naik 20% lalu diskon 20% jadi Rp96.000, berapa harga awalnya?"
    // butuh hitung mundur berantai yang belum dimodelkan: eskalasi.
    if (REVERSE_ASK_RE.test(clean)) return null;
    let current = basePrice;
    const steps: string[] = [];
    const hasIncrease = percentSteps.some((step) => step.isIncrease);
    for (let i = 0; i < percentSteps.length; i++) {
      const { value: p, isIncrease } = percentSteps[i];
      if (p >= 100 && !isIncrease) return null;
      const prev = current;
      current = current * (isIncrease ? 1 + p / 100 : 1 - p / 100);
      const label = hasIncrease ? (isIncrease ? "Naik" : "Turun/diskon") : `Diskon ke-${i + 1}`;
      steps.push(`${label} ${formatMathNumber(p)}%: ${fmtRp(prev)} → ${fmtRp(current)}`);
    }
    const finalAmount = Math.round(current);
    return {
      answer: fmtRp(finalAmount),
      explanation: `Harga awal = ${fmtRp(basePrice)}. ${steps.join(". ")}. Hasil akhir = ${fmtRp(finalAmount)}.`,
      category: "MATEMATIKA",
      numericValue: finalAmount,
    };
  }

  // 2. Single discount
  const diskonPersen = percentages[0];
  if (diskonPersen <= 0 || diskonPersen >= 100) return null;

  const reverseAskClause = clean.match(REVERSE_ASK_RE);
  const asksOriginalPrice =
    Boolean(reverseAskClause) &&
    !/\b(?:harus\s+dibayar|yang\s+dibayar|harga\s+akhir|harga\s+setelah\s+diskon|bayar(?:nya)?)\b/i.test(
      reverseAskClause![0]
    );

  if (asksOriginalPrice) {
    const hargaAsli = Math.round(basePrice / (1 - diskonPersen / 100));
    return {
      answer: fmtRp(hargaAsli),
      explanation: `Harga awal sebelum diskon ${formatMathNumber(diskonPersen)}% = ${fmtRp(basePrice)} ÷ ${formatMathNumber(1 - diskonPersen / 100)} = ${fmtRp(hargaAsli)}.`,
      category: "MATEMATIKA",
      numericValue: hargaAsli,
    };
  }

  const potongan = (diskonPersen / 100) * basePrice;
  const hargaAkhir = Math.round(basePrice - potongan);

  const asksFinalPrice = /\b(?:harga\s+akhir(?:nya)?|harga\s+setelah(?:nya)?|harus\s+dibayar|yang\s+dibayar|bayar)\b/i.test(clean);
  const asksSavingsOnly =
    /\b(?:berapa\s+potongan|besar(?:nya)?\s+(?:diskon|potongan)|berapa\s+diskon|hemat|potongannya)\b/i.test(clean);

  if (!asksFinalPrice && asksSavingsOnly) {
    const savedRounded = Math.round(potongan);
    return {
      answer: fmtRp(savedRounded),
      explanation: `Besar diskon ${formatMathNumber(diskonPersen)}% dari ${fmtRp(basePrice)} = ${fmtRp(savedRounded)}.`,
      category: "MATEMATIKA",
      numericValue: savedRounded,
    };
  }

  return {
    answer: fmtRp(hargaAkhir),
    explanation: `Harga setelah diskon ${formatMathNumber(diskonPersen)}% = ${fmtRp(basePrice)} × ${formatMathNumber(1 - diskonPersen / 100)} = ${fmtRp(hargaAkhir)}.`,
    category: "MATEMATIKA",
    numericValue: hargaAkhir,
  };
}

/**
 * Unambiguous profit/loss (untung/rugi), PPN/tax, and simple-interest solver.
 */
export function solveSharedProfitLossAndTax(
  rawQuestion: string,
  options?: { preserveCompactPrefix?: boolean }
): SharedMathHit | null {
  const rawText = (rawQuestion || "").trim();
  if (!rawText) return null;

  const clean = normalizeIndonesianNumbers(rawText).toLowerCase().trim();
  const basePrice = extractBasePrice(rawText, clean);
  if (!Number.isFinite(basePrice) || basePrice <= 0) return null;

  const percentages = extractPercentages(clean);
  const compactPrefix = Boolean(options?.preserveCompactPrefix && /rp\d/i.test(rawText));
  const fmtRp = (v: number) => formatRupiah(v, { compactPrefix });

  // Simple / compound (annual) bank interest
  const bulanMatch = clean.match(/(\d+)\s*bulan/i);
  const tahunMatch = clean.match(/(\d+)\s*tahun/i);
  const isBunga = clean.includes("bunga") || clean.includes("tabungan") || clean.includes("pinjaman");
  if (isBunga && percentages.length >= 1 && (bulanMatch || tahunMatch)) {
    const bungaPct = percentages[0];
    const isMajemuk = /\bmajemuk\b/.test(clean);
    if (isMajemuk && bulanMatch && !tahunMatch) return null;
    const durasiTahun =
      bulanMatch && !tahunMatch ? parseInt(bulanMatch[1], 10) / 12 : parseInt(tahunMatch![1], 10);
    const totalAkhir = isMajemuk
      ? Math.round(basePrice * Math.pow(1 + bungaPct / 100, durasiTahun))
      : Math.round(basePrice + basePrice * (bungaPct / 100) * durasiTahun);
    const nilaiBunga = totalAkhir - Math.round(basePrice);
    const asksInterestOnly =
      /\b(?:besar|jumlah)\s+bunga(?:nya)?\b/.test(clean) ||
      /\bbunganya\s+(?:adalah\s+)?berapa\b/.test(clean) ||
      /\bberapa(?:kah)?\s+(?:besar\s+)?bunga(?:nya)?\b/.test(clean) ||
      /\bbunga(?:nya)?\s+(?:yang\s+)?(?:diperoleh|didapat|diterima)\b/.test(clean);
    const asksFinalTotal =
      !asksInterestOnly &&
      /\b(?:total|jumlah(?:nya|\s+uang|\s+akhir)?|seluruhnya|akhir(?:nya)?|tabungan(?:nya)?|modal(?:nya)?\s+setelah|setelah\s+\d+\s+(?:tahun|bulan))\b/.test(
        clean
      );

    if (asksFinalTotal) {
      return {
        answer: fmtRp(totalAkhir),
        explanation: isMajemuk
          ? `Jumlah akhir bunga majemuk = ${fmtRp(basePrice)} × (1 + ${formatMathNumber(bungaPct)}%)^${formatMathNumber(durasiTahun)} = ${fmtRp(totalAkhir)}.`
          : `Bunga = ${fmtRp(basePrice)} × ${formatMathNumber(bungaPct)}% × ${formatMathNumber(durasiTahun * 12)} bulan / 12 = ${fmtRp(nilaiBunga)}. Total tabungan akhir = ${fmtRp(totalAkhir)}.`,
        category: "MATEMATIKA",
        numericValue: totalAkhir,
      };
    }
    return {
      answer: fmtRp(nilaiBunga),
      explanation: isMajemuk
        ? `Besar bunga majemuk = jumlah akhir ${fmtRp(totalAkhir)} − modal ${fmtRp(basePrice)} = ${fmtRp(nilaiBunga)}.`
        : `Besar bunga = ${fmtRp(basePrice)} × ${formatMathNumber(bungaPct)}% × ${formatMathNumber(durasiTahun * 12)} bulan / 12 = ${fmtRp(nilaiBunga)}.`,
      category: "MATEMATIKA",
      numericValue: nilaiBunga,
    };
  }

  // Profit (untung / laba)
  const isUntung = clean.includes("untung") || clean.includes("laba") || clean.includes("profit");
  if (isUntung && percentages.length === 1 && (clean.includes("harga jual") || clean.includes("dijual"))) {
    const untungPct = percentages[0];
    const nilaiUntung = (untungPct / 100) * basePrice;
    const hargaJual = Math.round(basePrice + nilaiUntung);
    return {
      answer: fmtRp(hargaJual),
      explanation: `Modal = ${fmtRp(basePrice)}. Keuntungan ${formatMathNumber(untungPct)}% = ${fmtRp(nilaiUntung)}. Harga jual = ${fmtRp(hargaJual)}.`,
      category: "MATEMATIKA",
      numericValue: hargaJual,
    };
  }

  // Loss (rugi)
  const isRugi = clean.includes("rugi") || clean.includes("kerugian");
  if (isRugi && percentages.length === 1 && (clean.includes("harga jual") || clean.includes("dijual"))) {
    const rugiPct = percentages[0];
    const nilaiRugi = (rugiPct / 100) * basePrice;
    const hargaJual = Math.round(basePrice - nilaiRugi);
    return {
      answer: fmtRp(hargaJual),
      explanation: `Modal = ${fmtRp(basePrice)}. Kerugian ${formatMathNumber(rugiPct)}% = ${fmtRp(nilaiRugi)}. Harga jual = ${fmtRp(hargaJual)}.`,
      category: "MATEMATIKA",
      numericValue: hargaJual,
    };
  }

  // Tax / PPN (single percentage, no discount keyword)
  const isTax = /\b(?:ppn|pajak)\b/i.test(clean) && !/\b(?:diskon|potongan|rabat)\b/i.test(clean);
  if (isTax && percentages.length === 1) {
    const taxPct = percentages[0];
    const taxVal = Math.round((taxPct / 100) * basePrice);
    const total = Math.round(basePrice + taxVal);
    const asksTaxOnly =
      /\b(?:besar(?:nya)?|jumlah|berapa)\s+(?:ppn|pajak)(?:nya)?\b/i.test(clean) &&
      !/\b(?:harus\s+dibayar|total|harga\s+akhir|setelah\s+(?:ppn|pajak))\b/i.test(clean);
    if (asksTaxOnly) {
      return {
        answer: fmtRp(taxVal),
        explanation: `Besar PPN/pajak ${formatMathNumber(taxPct)}% dari ${fmtRp(basePrice)} = ${fmtRp(taxVal)}.`,
        category: "MATEMATIKA",
        numericValue: taxVal,
      };
    }
    return {
      answer: fmtRp(total),
      explanation: `PPN/pajak ${formatMathNumber(taxPct)}% = ${fmtRp(taxVal)}. Total yang dibayar = ${fmtRp(basePrice)} + ${fmtRp(taxVal)} = ${fmtRp(total)}.`,
      category: "MATEMATIKA",
      numericValue: total,
    };
  }

  return null;
}
