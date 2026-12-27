/**
 * Shared Social Arithmetic Core (`shared/math/socialArithmeticCore.ts`)
 * Single canonical source of truth for discount (single, reverse, savings-only, stacked),
 * profit/loss, PPN/tax, and simple interest word problems across server and browser.
 */
import { formatMathNumber, formatRupiah, normalizeIndonesianNumbers, parseIndoNumber } from "./mathPrimitives";

export interface SharedMathHit {
  answer: string;
  explanation: string;
  category: "MATEMATIKA" | "FISIKA";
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

const TRADE_PRICE = "(?:\\s+(?!harga|dijual|menjual)[a-z]+){0,4}?\\s*(?:rp\\.?\\s*)?(\\d{1,3}(?:\\.\\d{3})+|\\d+(?:[.,]\\d+)?)";
const BUY_RE = new RegExp(`(?:harga\\s+beli(?:nya)?|membeli|dibeli|beli|modal(?:nya)?)${TRADE_PRICE}`);
const SELL_RE = new RegExp(`(?:harga\\s+jual(?:nya)?|menjual(?:nya)?|dijual|jual)${TRADE_PRICE}`);

/** Persentase: untung/rugi dari harga beli & jual, dan "A adalah berapa persen dari B". */
export function solveSharedPercentRatio(rawQuestion: string): SharedMathHit | null {
  const lower = (rawQuestion || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!/\b(?:persen|persentase)\b/.test(lower)) return null;
  // Tepat dua bilangan; jumlah barang, biaya tambahan, dsb. butuh langkah lain.
  if ((lower.match(/\d+(?:[.,]\d+)*/g) || []).length !== 2) return null;

  const partOf = lower.match(
    /^(\d+(?:[.,]\d+)*)\s+(?:adalah\s+|itu\s+)?berapa\s+persen(?:nya)?\s+dari\s+(\d+(?:[.,]\d+)*)\s*\??$/
  );
  if (partOf) {
    const part = parseIndoNumber(partOf[1]);
    const whole = parseIndoNumber(partOf[2]);
    if (!(whole > 0)) return null;
    const answer = `${formatMathNumber((part / whole) * 100)}%`;
    return { answer, explanation: `${partOf[1]} ÷ ${partOf[2]} × 100% = ${answer}.`, category: "MATEMATIKA" };
  }

  // Default persentase untung/rugi adalah terhadap harga beli.
  if (/\bdari\s+(?:harga\s+(?:jual|penjualan)|penjualan)\b/.test(lower)) return null;
  if (!/\b(?:(?:ke)?untung(?:an)?|laba|(?:ke)?rugi(?:an)?)(?:nya)?\b/.test(lower)) return null;
  const buyMatch = lower.match(BUY_RE);
  const sellMatch = lower.match(SELL_RE);
  if (!buyMatch || !sellMatch) return null;
  const buy = parseIndoNumber(buyMatch[1]);
  const sell = parseIndoNumber(sellMatch[1]);
  if (!(buy > 0) || !Number.isFinite(sell)) return null;
  const pct = (Math.abs(sell - buy) / buy) * 100;
  const answer = `${formatMathNumber(pct)}%`;
  return {
    answer,
    explanation: `${sell >= buy ? "Untung" : "Rugi"} = |${formatRupiah(sell)} − ${formatRupiah(buy)}| ÷ ${formatRupiah(buy)} × 100% = ${answer}.`,
    category: "MATEMATIKA",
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
  const bulanMatch = clean.match(/(\d+(?:\.\d+)?)\s*bulan/i);
  const tahunMatch = clean.match(/(\d+(?:\.\d+)?)\s*tahun/i);
  const isBunga = clean.includes("bunga") || clean.includes("tabungan") || clean.includes("pinjaman");
  if (isBunga && percentages.length >= 1 && (bulanMatch || tahunMatch)) {
    // Yang ditanya lama atau suku bunganya, bukan nominal.
    if (/\bberapa(?:kah)?\s+(?:lama|bulan|tahun|persen|%)|\bsuku\s+bunga(?:nya)?\s+(?:adalah\s+)?berapa/.test(clean)) return null;
    const bungaPct = percentages[0];
    const isMajemuk = /\bmajemuk\b/.test(clean);
    if (isMajemuk && bulanMatch) return null;
    const durasiTahun =
      (tahunMatch ? parseFloat(tahunMatch[1]) : 0) + (bulanMatch ? parseFloat(bulanMatch[1]) / 12 : 0);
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
      /\b(?:total|jumlah(?:nya|\s+uang|\s+akhir)?|seluruhnya|akhir(?:nya)?|tabungan(?:nya)?|menjadi|modal(?:nya)?\s+setelah|setelah\s+\d+\s+(?:tahun|bulan))\b/.test(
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

  const isUntung = clean.includes("untung") || clean.includes("laba") || clean.includes("profit");
  const isRugi = clean.includes("rugi") || clean.includes("kerugian");

  // Harga beli/modal yang ditanya: harga jual = (100% ± p) dari harga beli.
  if (
    isUntung !== isRugi &&
    /\bberapa(?:kah)?\s+(?:besar\s+)?(?:harga\s+(?:beli|pokok|pembelian)|modal)|\b(?:harga\s+(?:beli|pokok|pembelian)|modal)(?:nya)?\s+(?:adalah\s+)?berapa|\b(?:tentukan|hitung(?:lah)?)\s+(?:harga\s+(?:beli|pokok|pembelian)|modal)/.test(clean)
  ) {
    // Tepat satu nominal, yaitu harga jual; bila ada nominal lain, abstain.
    const amounts = clean.replace(/\d+(?:\.\d+)?\s*%/g, " ").match(/\d+(?:\.\d+)?/g) || [];
    if (!/\b(?:harga\s+jual|dijual|menjual)/.test(clean) || amounts.length !== 1 || percentages.length !== 1) return null;
    const sellPrice = parseFloat(amounts[0]!);
    const factor = 1 + ((isUntung ? 1 : -1) * percentages[0]) / 100;
    if (factor <= 0) return null;
    const buy = sellPrice / factor;
    return {
      answer: fmtRp(buy),
      explanation: `Harga jual = ${formatMathNumber(factor * 100)}% dari harga beli. Harga beli = ${fmtRp(sellPrice)} ÷ ${formatMathNumber(factor * 100)}% = ${fmtRp(buy)}.`,
      category: "MATEMATIKA",
      numericValue: buy,
    };
  }

  // Profit (untung / laba)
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
