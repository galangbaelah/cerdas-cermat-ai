/**
 * Zero-Roundtrip Browser Word-Problem Math Solver (0 ms)
 * Location: src/utils/browserWordMath.ts
 *
 * Pure TypeScript deterministic solver for high-frequency Indonesian Cerdas Cermat
 * math & physics word problems. Runs directly in the browser (0 ms live preview & submit)
 * with strict safety guards so complex multi-step or ambiguous problems delegate to AI.
 */

import { solveAdvancedLocalMath } from './advancedLocalMath';
import { parseExplicitPi } from './smartLocalSolvers';
import { extractRequestedTargetUnit, convertUnitValue } from './questionTargetGuard';

export interface BrowserWordMathHit {
  answer: string;
  explanation: string;
  category: 'MATEMATIKA' | 'FISIKA';
}

const UNSAFE_WORD_MATH_PATTERN =
  /\b(bukan|kecuali|selain|tidak\s+termasuk|tebak|jebakan|pilih\s+tepat|sebutkan\s+semua|pernyataan\s+yang)\b/i;

function gcdNum(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function lcmNum(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round(a) * Math.round(b)) / gcdNum(a, b);
}

function parseIndoNumber(raw: string): number {
  const cleaned = raw.trim().replace(/\s+/g, '');
  // Thousands dot pattern e.g. 160.000 or 1.250.000
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(cleaned)) {
    return parseFloat(cleaned.replace(/\./g, '').replace(',', '.'));
  }
  // Indonesian decimal comma e.g. 2,5
  if (/^\d+,\d+$/.test(cleaned)) {
    return parseFloat(cleaned.replace(',', '.'));
  }
  return parseFloat(cleaned);
}

function formatNum(val: number): string {
  if (!Number.isFinite(val)) return '';
  const rounded = Math.round(val * 10000) / 10000;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
    return String(Math.round(rounded));
  }
  return String(parseFloat(rounded.toFixed(4)));
}

function formatGroupedNum(val: number): string {
  if (!Number.isFinite(val)) return '';
  const rounded = Math.round(val * 10000) / 10000;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
    return String(Math.round(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  const [intPart, decPart] = parseFloat(rounded.toFixed(4)).toString().split('.');
  return `${intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${decPart}`;
}

function formatRupiah(val: number): string {
  const rounded = Math.round(val);
  return `Rp ${rounded.toLocaleString('id-ID')}`;
}

function extractFillFraction(lower: string): { value: number; label: string } {
  const wordFracs: Array<[RegExp, number, string]> = [
    [/\b(?:tiga\s+per\s*empat(?:nya)?|3\/4)\b/i, 0.75, '3/4'],
    [/\b(?:setengah(?:nya)?|seperdua(?:nya)?|satu\s+per\s*dua(?:nya)?|1\/2)\b/i, 0.5, '1/2'],
    [/\b(?:seperempat(?:nya)?|satu\s+per\s*empat(?:nya)?|1\/4)\b/i, 0.25, '1/4'],
    [/\b(?:dua\s+per\s*tiga(?:nya)?|2\/3)\b/i, 2 / 3, '2/3'],
    [/\b(?:sepertiga(?:nya)?|satu\s+per\s*tiga(?:nya)?|1\/3)\b/i, 1 / 3, '1/3'],
    [/\b(?:dua\s+per\s*lima(?:nya)?|2\/5)\b/i, 0.4, '2/5'],
    [/\b(?:tiga\s+per\s*lima(?:nya)?|3\/5)\b/i, 0.6, '3/5'],
    [/\b(?:empat\s+per\s*lima(?:nya)?|4\/5)\b/i, 0.8, '4/5'],
    [/\b(?:seperlima(?:nya)?|1\/5)\b/i, 0.2, '1/5'],
  ];
  for (const [re, val, label] of wordFracs) {
    if (re.test(lower)) return { value: val, label };
  }
  return { value: 1, label: '' };
}

function extractDimensionUnit(text: string): 'cm' | 'm' | 'dm' | 'mm' {
  if (/\b(?:meter|m)\b/i.test(text) && !/\b(?:cm|mm|dm|km)\b/i.test(text)) return 'm';
  if (/\bdm\b/i.test(text)) return 'dm';
  if (/\bmm\b/i.test(text)) return 'mm';
  return 'cm';
}

function volumeToRequestedUnit(
  volBase: number,
  baseUnit: 'cm' | 'm' | 'dm' | 'mm',
  lower: string
): { value: number; unit: string } {
  const baseVolUnit = `${baseUnit}³`;
  const req = extractRequestedTargetUnit(lower);
  if (req && req.dimension === 'VOLUME') {
    const conv = convertUnitValue(volBase, baseVolUnit, req.unit);
    if (conv) return { value: conv.value, unit: conv.targetDisplay };
  }
  if (/\b(?:berapa(?:kah)?|dalam(?:\s+satuan)?)\s+liter\b/i.test(lower)) {
    const conv = convertUnitValue(volBase, baseVolUnit, 'liter');
    if (conv) return { value: conv.value, unit: 'liter' };
  }
  return { value: volBase, unit: baseVolUnit };
}

function solveTabung(lower: string): BrowserWordMathHit | null {
  if (!/\btabung\b/.test(lower)) return null;
  const asksVolume = /\b(volume|isi|air|liter|dm3|dm³|cm3|cm³|m3|m³)\b/.test(lower);
  if (!asksVolume || /\bluas\s+(?:permukaan|selimut)\b/.test(lower)) return null;

  const rMatch = lower.match(/jari[\s-]*jari(?:\s+alas)?(?:\s*nya)?(?:\s*(?:adalah|=|:|sebesar|sepanjang))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
  const dMatch = lower.match(/diameter(?:\s+alas)?(?:\s*nya)?(?:\s*(?:adalah|=|:|sebesar|sepanjang))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
  const tMatch = lower.match(/tinggi(?:\s+tabung|\s+kaleng|\s*nya)?(?:\s*(?:adalah|=|:|sebesar|sepanjang))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);

  if ((!rMatch && !dMatch) || !tMatch) return null;

  const r = rMatch ? parseIndoNumber(rMatch[1]) : parseIndoNumber(dMatch![1]) / 2;
  const t = parseIndoNumber(tMatch[1]);
  if (!Number.isFinite(r) || !Number.isFinite(t) || r <= 0 || t <= 0) return null;

  const rUnit = ((rMatch?.[2] || dMatch?.[2] || extractDimensionUnit(lower)) as 'cm' | 'm' | 'dm' | 'mm');
  const tUnit = ((tMatch[2] || rUnit) as 'cm' | 'm' | 'dm' | 'mm');
  // Avoid mixed-unit conversions silently; delegate mixed units to AI
  if (rUnit !== tUnit) return null;

  const piParsed = parseExplicitPi(lower);
  if (piParsed === 'unparsed') return null;
  const use22Per7 = /22\s*\/\s*7/.test(lower) || (!/3[.,]14/.test(lower) && (r % 7 === 0 || (r * 2) % 7 === 0));
  const pi = piParsed ?? (use22Per7 ? 22 / 7 : 3.14);
  const frac = extractFillFraction(lower);
  const volBase = pi * r * r * t * frac.value;
  const converted = volumeToRequestedUnit(volBase, rUnit, lower);

  const fracPrefix = frac.label ? `${frac.label} × ` : '';
  return {
    answer: `${formatNum(converted.value)} ${converted.unit}`,
    explanation: `Tabung (r = ${formatNum(r)} ${rUnit}, t = ${formatNum(t)} ${tUnit}): V = ${fracPrefix}π × r² × t = ${formatNum(converted.value)} ${converted.unit}.`,
    category: 'MATEMATIKA',
  };
}

function solveBalok(lower: string): BrowserWordMathHit | null {
  if (!/\bbalok\b/.test(lower)) return null;
  const asksSurface = /\bluas\s+permukaan\b/.test(lower);
  const asksVolume = /\b(volume|isi|air|liter|dm3|dm³|cm3|cm³|m3|m³)\b/.test(lower);
  if (!asksSurface && !asksVolume) return null;

  const pMatch = lower.match(/panjang(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
  const lMatch = lower.match(/lebar(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
  const tMatch = lower.match(/tinggi(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
  if (!pMatch || !lMatch || !tMatch) return null;

  const p = parseIndoNumber(pMatch[1]);
  const l = parseIndoNumber(lMatch[1]);
  const t = parseIndoNumber(tMatch[1]);
  const unit = (pMatch[2] || lMatch[2] || tMatch[2] || extractDimensionUnit(lower)) as 'cm' | 'm' | 'dm' | 'mm';
  if ((lMatch[2] && lMatch[2] !== unit) || (tMatch[2] && tMatch[2] !== unit)) return null;

  if (asksSurface) {
    const lp = 2 * (p * l + p * t + l * t);
    return {
      answer: `${formatNum(lp)} ${unit}²`,
      explanation: `Luas permukaan balok = 2(pl + pt + lt) = ${formatNum(lp)} ${unit}².`,
      category: 'MATEMATIKA',
    };
  }

  const frac = extractFillFraction(lower);
  const volBase = p * l * t * frac.value;
  const converted = volumeToRequestedUnit(volBase, unit, lower);
  const fracPrefix = frac.label ? `${frac.label} × ` : '';
  return {
    answer: `${formatNum(converted.value)} ${converted.unit}`,
    explanation: `Volume balok = ${fracPrefix}${formatNum(p)} × ${formatNum(l)} × ${formatNum(t)} = ${formatNum(converted.value)} ${converted.unit}.`,
    category: 'MATEMATIKA',
  };
}

function solveKubus(lower: string): BrowserWordMathHit | null {
  if (!/\bkubus\b/.test(lower)) return null;
  const sMatch = lower.match(/(?:rusuk|sisi)(?:\s*nya)?(?:\s*(?:adalah|=|:|sepanjang))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
  if (!sMatch) return null;

  const s = parseIndoNumber(sMatch[1]);
  const unit = (sMatch[2] || extractDimensionUnit(lower)) as 'cm' | 'm' | 'dm' | 'mm';
  if (/\bluas\s+permukaan\b/.test(lower)) {
    const lp = 6 * s * s;
    return {
      answer: `${formatNum(lp)} ${unit}²`,
      explanation: `Luas permukaan kubus = 6 × ${formatNum(s)}² = ${formatNum(lp)} ${unit}².`,
      category: 'MATEMATIKA',
    };
  }
  if (/\b(volume|isi|liter)\b/.test(lower)) {
    const frac = extractFillFraction(lower);
    const converted = volumeToRequestedUnit(s * s * s * frac.value, unit, lower);
    return {
      answer: `${formatNum(converted.value)} ${converted.unit}`,
      explanation: `Volume kubus = ${frac.label ? `${frac.label} × ` : ''}${formatNum(s)}³ = ${formatNum(converted.value)} ${converted.unit}.`,
      category: 'MATEMATIKA',
    };
  }
  return null;
}

function solveLingkaran(lower: string): BrowserWordMathHit | null {
  if (!/\blingkaran\b/.test(lower) || /\b(tabung|kerucut|bola)\b/.test(lower)) return null;
  const rMatch = lower.match(/jari[\s-]*jari(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
  const dMatch = lower.match(/diameter(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
  if (!rMatch && !dMatch) return null;

  const r = rMatch ? parseIndoNumber(rMatch[1]) : parseIndoNumber(dMatch![1]) / 2;
  const unit = (rMatch?.[2] || dMatch?.[2] || extractDimensionUnit(lower)) as 'cm' | 'm' | 'dm' | 'mm';
  const piParsed = parseExplicitPi(lower);
  if (piParsed === 'unparsed') return null;
  const use22Per7 = /22\s*\/\s*7/.test(lower) || (!/3[.,]14/.test(lower) && (r % 7 === 0 || (r * 2) % 7 === 0));
  const pi = piParsed ?? (use22Per7 ? 22 / 7 : 3.14);
  const frac = extractFillFraction(lower);

  if (/\bkeliling(?:nya)?\b/.test(lower)) {
    // Partial-circle perimeter includes straight boundary (+ d); delegate to AI to avoid silent wrong answers
    if (frac.value !== 1) return null;
    const k = 2 * pi * r;
    return {
      answer: `${formatNum(k)} ${unit}`,
      explanation: `Keliling lingkaran = 2 × π × ${formatNum(r)} = ${formatNum(k)} ${unit}.`,
      category: 'MATEMATIKA',
    };
  }

  if (/\bluas(?:nya)?\b/.test(lower)) {
    const area = pi * r * r * frac.value;
    return {
      answer: `${formatNum(area)} ${unit}²`,
      explanation: `Luas ${frac.label ? `${frac.label} ` : ''}lingkaran = ${frac.label ? `${frac.label} × ` : ''}π × ${formatNum(r)}² = ${formatNum(area)} ${unit}².`,
      category: 'MATEMATIKA',
    };
  }
  return null;
}

function solveSpeedDistanceTime(lower: string): BrowserWordMathHit | null {
  if (!/\b(kecepatan|jarak|waktu\s+tempuh|km\/jam|m\/s)\b/.test(lower)) return null;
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
  let tHours: number | null = null;
  if (tHourMatch && tMinMatch) {
    tHours = parseIndoNumber(tHourMatch[1]) + parseIndoNumber(tMinMatch[1]) / 60;
  } else if (tHourMatch) {
    tHours = parseIndoNumber(tHourMatch[1]);
  } else if (tMinMatch) {
    tHours = parseIndoNumber(tMinMatch[1]) / 60;
  }

  const reqTarget = extractRequestedTargetUnit(lower);

  if (v !== null && tHours !== null && s === null && /\bjarak\b/.test(lower)) {
    const distKm = v * tHours;
    if (reqTarget && reqTarget.dimension === 'LENGTH' && reqTarget.unit !== 'km') {
      const conv = convertUnitValue(distKm, 'km', reqTarget.unit);
      if (conv) {
        return {
          answer: conv.formatted,
          explanation: `Jarak = ${formatNum(v)} km/jam × ${formatNum(tHours)} jam = ${formatNum(distKm)} km = ${conv.formatted}.`,
          category: 'FISIKA',
        };
      }
    }
    return {
      answer: `${formatNum(distKm)} km`,
      explanation: `Jarak = kecepatan × waktu = ${formatNum(v)} km/jam × ${formatNum(tHours)} jam = ${formatNum(distKm)} km.`,
      category: 'FISIKA',
    };
  }
  if (s !== null && tHours !== null && v === null && /\bkecepatan\b/.test(lower)) {
    const speedKmh = s / tHours;
    if (reqTarget && reqTarget.dimension === 'SPEED' && reqTarget.unit !== 'km/jam') {
      const conv = convertUnitValue(speedKmh, 'km/jam', reqTarget.unit);
      if (conv) {
        return {
          answer: conv.formatted,
          explanation: `Kecepatan = ${formatNum(s)} km ÷ ${formatNum(tHours)} jam = ${formatNum(speedKmh)} km/jam = ${conv.formatted}.`,
          category: 'FISIKA',
        };
      }
    }
    return {
      answer: `${formatNum(speedKmh)} km/jam`,
      explanation: `Kecepatan = jarak ÷ waktu = ${formatNum(s)} km ÷ ${formatNum(tHours)} jam = ${formatNum(speedKmh)} km/jam.`,
      category: 'FISIKA',
    };
  }
  if (s !== null && v !== null && tHours === null && /\bwaktu\b/.test(lower)) {
    const timeH = s / v;
    if (reqTarget && reqTarget.dimension === 'TIME' && reqTarget.unit !== 'jam') {
      const conv = convertUnitValue(timeH, 'jam', reqTarget.unit);
      if (conv) {
        return {
          answer: conv.formatted,
          explanation: `Waktu = ${formatNum(s)} ÷ ${formatNum(v)} = ${formatNum(timeH)} jam = ${conv.formatted}.`,
          category: 'FISIKA',
        };
      }
    }
    if (!reqTarget && /\bberapa\s+menit\b/.test(lower)) {
      const mins = timeH * 60;
      return {
        answer: `${formatNum(mins)} menit`,
        explanation: `Waktu = ${formatNum(s)} ÷ ${formatNum(v)} = ${formatNum(timeH)} jam = ${formatNum(mins)} menit.`,
        category: 'FISIKA',
      };
    }
    return {
      answer: `${formatNum(timeH)} jam`,
      explanation: `Waktu = jarak ÷ kecepatan = ${formatNum(s)} km ÷ ${formatNum(v)} km/jam = ${formatNum(timeH)} jam.`,
      category: 'FISIKA',
    };
  }
  return null;
}

function solveDiscount(lower: string): BrowserWordMathHit | null {
  if (!/\b(diskon|potongan\s+harga)\b/.test(lower)) return null;
  // Guard double/stacked discounts
  const percents = lower.match(/\d+(?:[.,]\d+)?\s*%/g) || [];
  if (percents.length !== 1) return null;

  const pct = parseIndoNumber(percents[0].replace('%', ''));
  const priceMatch = lower.match(/(?:rp\.?\s*)(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)/i);
  if (!priceMatch || pct <= 0 || pct >= 100) return null;

  const price = parseIndoNumber(priceMatch[1]);
  if (!Number.isFinite(price) || price <= 0) return null;

  const asksOriginal =
    /\b(?:berapa(?:kah)?|tentukan|hitung(?:lah)?|carilah|cari|mencari|besar(?:nya)?)\s+(?:harga\s+awal(?:nya)?|sebelum\s+diskon|harga\s+sebelum\s+diskon|harga\s+asli(?:nya)?|harga\s+semula)\b/.test(lower) &&
    !/\b(?:harus\s+dibayar|yang\s+dibayar|harga\s+akhir|harga\s+setelah\s+diskon|bayar(?:nya)?)\b/.test(lower);
  if (asksOriginal) {
    const original = price / (1 - pct / 100);
    return {
      answer: formatRupiah(original),
      explanation: `Harga awal sebelum diskon ${formatNum(pct)}% = ${formatRupiah(price)} ÷ ${formatNum(1 - pct / 100)} = ${formatRupiah(original)}.`,
      category: 'MATEMATIKA',
    };
  }

  const asksSavingsOnly = /\b(besar(?:nya)?\s+(?:diskon|potongan)|hemat|potongannya)\b/.test(lower) && !/\b(bayar|setelah\s+diskon|harga\s+akhir)\b/.test(lower);
  if (asksSavingsOnly) {
    const saved = (price * pct) / 100;
    return {
      answer: formatRupiah(saved),
      explanation: `Besar diskon ${formatNum(pct)}% × ${formatRupiah(price)} = ${formatRupiah(saved)}.`,
      category: 'MATEMATIKA',
    };
  }

  const finalPrice = price * (1 - pct / 100);
  return {
    answer: formatRupiah(finalPrice),
    explanation: `Harga setelah diskon ${formatNum(pct)}% = ${formatRupiah(price)} × ${formatNum(1 - pct / 100)} = ${formatRupiah(finalPrice)}.`,
    category: 'MATEMATIKA',
  };
}

function solveMapScale(lower: string): BrowserWordMathHit | null {
  if (!/\b(skala|peta)\b/.test(lower)) return null;
  if (/\b(jumlah|total|selisih|beda|gabungan)\b/.test(lower)) return null;

  const scaleMatch = lower.match(/1\s*[:]\s*(\d{1,3}(?:\.\d{3})+|\d+)/);
  if (!scaleMatch) return null;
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
          category: 'MATEMATIKA',
        };
      }
    }
    const jsKm = jsCm / 100_000;
    return {
      answer: `${formatNum(jsKm)} km`,
      explanation: `Jarak sebenarnya = ${formatNum(jp)} cm × ${scaleDen.toLocaleString('id-ID')} = ${formatNum(jsKm)} km.`,
      category: 'MATEMATIKA',
    };
  }
  if (kmMatch && !cmMatch && /\b(pada\s+peta|di\s+peta|cm)\b/.test(lower)) {
    const jsKm = parseIndoNumber(kmMatch[1]);
    const jpCm = (jsKm * 100_000) / scaleDen;
    return {
      answer: `${formatNum(jpCm)} cm`,
      explanation: `Jarak pada peta = (${formatNum(jsKm)} × 100.000) ÷ ${scaleDen.toLocaleString('id-ID')} = ${formatNum(jpCm)} cm.`,
      category: 'MATEMATIKA',
    };
  }
  return null;
}

const HEAT_OR_PHASE_PATTERN =
  /\b(?:kalor|kalori|kkal|kcal|joule|kj|kilojoule|energi\s+panas|dipanaskan|didinginkan|memanaskan|mendinginkan|massa|gram|kilogram|\bkg\b|kalor\s+jenis|kapasitas\s+kalor|lebur|uap|mendidih|mencair|melebur|membeku|menguap|mengembun)\b|kal\/|kcal\/|j\/(?:kg|g)/i;

function solveCalorimetry(lower: string): BrowserWordMathHit | null {
  const asksHeat =
    /\b(?:kalor|energi\s+panas)\b/.test(lower) &&
    /\b(?:berapa(?:kah)?|hitung(?:lah)?|tentukan(?:lah)?|dibutuhkan|diperlukan|dilepas(?:kan)?|diserap|besar(?:nya)?)\b/.test(lower);
  if (!asksHeat) return null;

  // Reject if asking for a different target quantity (mass, specific heat, temperature, power, time, unit)
  if (
    /\b(?:berapa(?:kah)?|apa(?:kah)?|tentukan(?:lah)?|hitung(?:lah)?)\s+(?:satuan|massa|suhu(?:\s+(?:awal|akhir|campuran))?|kalor\s+jenis|kapasitas\s+kalor|daya|waktu|lama|jenis\s+zat)\b/.test(lower) ||
    /\b(?:suhu\s+akhir(?:nya)?|suhu\s+awal(?:nya)?|suhu\s+campuran)\b/.test(lower) ||
    /\b(?:apa(?:kah)?\s+satuan|satuan\s+(?:si\s+)?(?:dari\s+)?kalor)\b/.test(lower)
  ) {
    return null;
  }

  // Reject phase changes, mixing (Asas Black), heating power, or efficiency problems
  if (
    /\b(?:lebur|uap|mendidih|mencair|melebur|membeku|menguap|mengembun|es\s+batu|dicampur|campuran|az?as\s+black|asas\s+black|pemanas|kompor|watt|efisiensi|kalor\s+laten|\bl\s*=|\bu\s*=)\b/.test(lower) ||
    /\bes\b/.test(lower)
  ) {
    return null;
  }

  // Confidence gate: numbers must be exactly m + c + (T1,T2) or m + c + deltaT
  const strippedExp = lower.replace(/(?:m|dm|cm)3\b/g, 'vol').replace(/[°]/g, ' ');
  const allNums = strippedExp.match(/-?\d+(?:[.,]\d+)?/g);
  if (!allNums || (allNums.length !== 4 && allNums.length !== 3)) return null;

  const massMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(kg|kilogram|g|gram)\b/);
  if (!massMatch) return null;
  const rawMass = parseIndoNumber(massMatch[1]);
  if (!Number.isFinite(rawMass) || rawMass <= 0) return null;
  const massIsKg = massMatch[2].startsWith('k');
  const massG = massIsKg ? rawMass * 1000 : rawMass;
  const massKg = massIsKg ? rawMass : rawMass / 1000;

  let t1: number | null = null;
  let t2: number | null = null;
  const rangeMatch = lower.match(
    /dari\s+(?:suhu\s+)?(-?\d+(?:[.,]\d+)?)\s*(?:°|derajat\s*)?(cel[sc]ius|c|kelvin|k)?\s*(?:menjadi|ke|hingga|sampai(?:\s+dengan)?|naik\s+menjadi|turun\s+menjadi|→|->|-)\s*(-?\d+(?:[.,]\d+)?)\s*(?:°|derajat\s*)?(cel[sc]ius|c|kelvin|k)\b/
  );
  if (rangeMatch) {
    const s1 = rangeMatch[2]?.[0];
    const s2 = rangeMatch[4]?.[0];
    if (s1 && s2 && s1 !== s2) return null;
    t1 = parseIndoNumber(rangeMatch[1]);
    t2 = parseIndoNumber(rangeMatch[3]);
  } else {
    const tAwal = lower.match(/suhu\s+awal(?:nya)?\s*(?:adalah|=|:|sebesar)?\s*(-?\d+(?:[.,]\d+)?)\s*(?:°|derajat\s*)?(cel[sc]ius|c|kelvin|k)\b/);
    const tAkhir = lower.match(/suhu\s+akhir(?:nya)?\s*(?:adalah|=|:|sebesar)?\s*(-?\d+(?:[.,]\d+)?)\s*(?:°|derajat\s*)?(cel[sc]ius|c|kelvin|k)\b/);
    if (tAwal && tAkhir && tAwal[2][0] === tAkhir[2][0]) {
      t1 = parseIndoNumber(tAwal[1]);
      t2 = parseIndoNumber(tAkhir[1]);
    }
  }
  let deltaT: number | null = null;
  if (t1 !== null && t2 !== null && Number.isFinite(t1) && Number.isFinite(t2) && t1 !== t2) {
    if (!allNums || allNums.length !== 4) return null;
    deltaT = Math.abs(t2 - t1);
  } else {
    // Delta form: "suhunya naik/turun 15°C", "perubahan suhu sebesar 15°C"
    const deltaMatch = lower.match(
      /(?:suhu(?:nya)?\s+(?:naik|turun|berubah)|(?:kenaikan|penurunan|perubahan|selisih)\s+suhu(?:nya)?)\s*(?:sebesar\s*)?(-?\d+(?:[.,]\d+)?)\s*(?:°|derajat\s*)?(?:cel[sc]ius|c|kelvin|k)\b/
    );
    if (!deltaMatch || !allNums || allNums.length !== 3) return null;
    deltaT = Math.abs(parseIndoNumber(deltaMatch[1]));
  }
  if (!Number.isFinite(deltaT) || deltaT <= 0) return null;

  const cMatch = lower.match(
    /(?:\bc\s*=\s*|kalor\s+jenis(?:\s+[a-z]+)?(?:\s*(?:adalah|=|:|sebesar))?\s*)(\d+(?:[.,]\d+)?)\s*(kkal|kcal|kal|cal|kj|joule|j)\s*\/\s*\(?\s*(kg|kilogram|g|gram)\s*[·*•×.\s]*(?:°|derajat\s*)?(?:cel[sc]ius|c|kelvin|k)\s*\)?/
  );
  if (!cMatch) return null;
  const cVal = parseIndoNumber(cMatch[1]);
  if (!Number.isFinite(cVal) || cVal <= 0) return null;
  const cEnergyUnit = cMatch[2];
  const cMassIsKg = cMatch[3].startsWith('k');
  const effMass = cMassIsKg ? massKg : massG;

  let qCal: number | null = null;
  let qJoule: number | null = null;
  if (cEnergyUnit === 'kal' || cEnergyUnit === 'cal') {
    qCal = effMass * cVal * deltaT;
  } else if (cEnergyUnit === 'kkal' || cEnergyUnit === 'kcal') {
    qCal = effMass * cVal * deltaT * 1000;
  } else if (cEnergyUnit === 'j' || cEnergyUnit === 'joule') {
    qJoule = effMass * cVal * deltaT;
  } else if (cEnergyUnit === 'kj') {
    qJoule = effMass * cVal * deltaT * 1000;
  }

  const wantsKkal = /\b(?:berapa(?:kah)?|dalam(?:\s+satuan)?)\s*(?:kkal|kilokalori)\b/.test(lower);
  const wantsKal = /\b(?:berapa(?:kah)?|dalam(?:\s+satuan)?)\s*(?:kalori|kal)\b/.test(lower);
  const wantsKj = /\b(?:berapa(?:kah)?|dalam(?:\s+satuan)?)\s*(?:kj|kilojoule)\b/.test(lower);
  const wantsJoule = /\b(?:berapa(?:kah)?|dalam(?:\s+satuan)?)\s*(?:joule|j)\b/.test(lower);

  let outVal: number | null = null;
  let outUnit = '';
  if (wantsKkal) {
    if (qCal === null) return null;
    outVal = qCal / 1000;
    outUnit = 'kkal';
  } else if (wantsKal) {
    if (qCal === null) return null;
    outVal = qCal;
    outUnit = 'kalori';
  } else if (wantsKj) {
    if (qJoule === null) return null;
    outVal = qJoule / 1000;
    outUnit = 'kJ';
  } else if (wantsJoule) {
    if (qJoule === null) return null;
    outVal = qJoule;
    outUnit = 'J';
  } else if (qCal !== null) {
    outVal = qCal;
    outUnit = 'kalori';
  } else if (qJoule !== null) {
    outVal = qJoule;
    outUnit = 'J';
  }

  if (outVal === null || !Number.isFinite(outVal)) return null;
  const formatted = formatGroupedNum(outVal);
  return {
    answer: `${formatted} ${outUnit}`,
    explanation: `Q = m · c · ΔT = ${formatNum(effMass)} × ${formatNum(cVal)} × ${formatNum(deltaT)} = ${formatted} ${outUnit}.`,
    category: 'FISIKA',
  };
}

const NET_RATE_OUTFLOW_CUE =
  /\b(?:bocor|kebocoran|keluar|terbuang|dibuang|tumpah|dikuras|pembuangan|mengalir\s+keluar|menyusut|berkurang|lubang)\b/i;
const NET_RATE_INFLOW_CUE =
  /\b(?:diisi|mengisi|isi|masuk|aliran\s+masuk|pengisian|debit\s+masuk|ditambah)\b/i;
const NET_RATE_COMPLEX_CUE =
  /\b(?:setelah\s+\d|kemudian|lalu|dibuka\s+selama|ditutup|awalnya\s+berisi|sudah\s+terisi|setengah|seperempat|1\/\d|3\/4|2\/3|berhenti|bergantian|biaya|rupiah|\brp\b|berapa\s+(?:liter|ml|m3|volume))\b/i;

function solveNetRate(lower: string): BrowserWordMathHit | null {
  if (
    !/\b(?:tangki|bak|kolam|drum|wadah|toren|ember|penampung|debit|mengisi|diisi|keran|kran|pipa|bocor|kebocoran)\b/.test(lower) ||
    !/\b(?:penuh|terisi|lama|waktu|berapa\s+(?:lama|menit|jam|detik|sekon))\b/.test(lower)
  ) {
    return null;
  }
  if (NET_RATE_COMPLEX_CUE.test(lower)) return null;

  const hasOutflowCue = NET_RATE_OUTFLOW_CUE.test(lower);
  const hasShortLiter = /\b\d+(?:[.,]\d+)?\s*l(?:\b|\/)/i.test(lower);
  if (!hasOutflowCue && !hasShortLiter) return null;

  const timeToSec: Record<string, number> = { detik: 1, sekon: 1, menit: 60, jam: 3600 };
  const toLiters = (v: number, u: string): number => {
    const unit = u.replace(/\s+/g, ' ').trim();
    if (unit === 'ml' || unit === 'mililiter') return v / 1000;
    if (unit === 'm3' || unit === 'm³' || unit === 'meter kubik') return v * 1000;
    return v; // liter, l, dm3, dm³
  };

  const rateRegex = /(\d+(?:[.,]\d+)?)\s*(liter|mililiter|ml|meter\s+kubik|m3|m³|dm3|dm³|l)\s*(?:per|\/)\s*(detik|sekon|menit|jam)(?![a-z0-9])/gi;
  const rates: Array<{ val: number; unit: string; tUnit: string; perSec: number; start: number; end: number }> = [];
  let rm: RegExpExecArray | null;
  while ((rm = rateRegex.exec(lower)) !== null) {
    const val = parseIndoNumber(rm[1]);
    if (!Number.isFinite(val) || val < 0) continue;
    const tUnit = rm[3] === 'sekon' ? 'detik' : rm[3];
    rates.push({
      val,
      unit: rm[2],
      tUnit,
      perSec: toLiters(val, rm[2]) / timeToSec[tUnit],
      start: rm.index,
      end: rm.index + rm[0].length,
    });
  }

  // If an outflow/leak cue is present, require >= 2 parsed rates; otherwise reject and escalate.
  if (hasOutflowCue && rates.length < 2) return null;
  if (!hasOutflowCue && rates.length !== 1) return null;

  // Find volume strictly outside rate spans
  const masked = rates.reduce(
    (acc, r) => acc.slice(0, r.start) + ' '.repeat(r.end - r.start) + acc.slice(r.end),
    lower
  );
  const volRegex = /(\d+(?:[.,]\d+)?)\s*(liter|mililiter|ml|meter\s+kubik|m3|m³|dm3|dm³|l)(?![a-z0-9³\/])(?!\s*(?:per|\/))/gi;
  const vols = Array.from(masked.matchAll(volRegex));
  if (vols.length !== 1) return null;
  const volumeLiters = toLiters(parseIndoNumber(vols[0][1]), vols[0][2]);
  if (!Number.isFinite(volumeLiters) || volumeLiters <= 0) return null;

  // Confidence gate: all numeric tokens in the question must be accounted for (volume + rates)
  const strippedExp = lower.replace(/(?:m|dm|cm)3\b/g, 'vol');
  const allNums = strippedExp.match(/-?\d+(?:[.,]\d+)?/g);
  if (!allNums || allNums.length !== rates.length + 1) return null;

  let inPerSec = 0;
  let outPerSec = 0;
  let inCount = 0;
  let outCount = 0;

  if (!hasOutflowCue) {
    inPerSec = rates[0].perSec;
    inCount = 1;
  } else {
    for (let i = 0; i < rates.length; i++) {
      const prevEnd = i === 0 ? 0 : rates[i - 1].end;
      const rawClause = lower.slice(Math.max(prevEnd, rates[i].start - 80), rates[i].start);
      const segments = rawClause.split(/[,;.]|\b(?:tetapi|namun|tapi|sedangkan|sementara)\b/i);
      const clause = segments[segments.length - 1] || rawClause;
      const hasOut = NET_RATE_OUTFLOW_CUE.test(clause);
      const hasIn = NET_RATE_INFLOW_CUE.test(clause);
      if (hasOut && !hasIn) {
        outPerSec += rates[i].perSec;
        outCount++;
      } else if (hasIn && !hasOut) {
        inPerSec += rates[i].perSec;
        inCount++;
      } else if (hasOut && hasIn) {
        const lastOut = Math.max(...Array.from(clause.matchAll(new RegExp(NET_RATE_OUTFLOW_CUE.source, 'gi'))).map((m) => m.index ?? -1));
        const lastIn = Math.max(...Array.from(clause.matchAll(new RegExp(NET_RATE_INFLOW_CUE.source, 'gi'))).map((m) => m.index ?? -1));
        if (lastOut > lastIn) {
          outPerSec += rates[i].perSec;
          outCount++;
        } else {
          inPerSec += rates[i].perSec;
          inCount++;
        }
      } else {
        return null; // Ambiguous rate direction -> escalate
      }
    }
    if (inCount === 0 || outCount === 0) return null;
  }

  const netPerSec = inPerSec - outPerSec;
  if (netPerSec <= 0) {
    return {
      answer: 'Tidak pernah penuh',
      explanation: `Debit keluar (${formatNum(outPerSec * 60)} L/menit) lebih besar atau sama dengan debit masuk (${formatNum(inPerSec * 60)} L/menit), sehingga wadah tidak pernah penuh.`,
      category: 'FISIKA',
    };
  }

  const targetMatch =
    lower.match(/berapa\s+(?:lama\s+(?:dalam\s+)?)?(detik|sekon|menit|jam)\b/) ||
    lower.match(/dalam\s+(?:satuan\s+)?(detik|sekon|menit|jam)\b/);
  const targetUnit = targetMatch ? (targetMatch[1] === 'sekon' ? 'detik' : targetMatch[1]) : rates[0].tUnit;
  const outVal = volumeLiters / netPerSec / timeToSec[targetUnit];
  if (!Number.isFinite(outVal) || outVal <= 0) return null;

  const netDisplay = formatNum(netPerSec * timeToSec[targetUnit]);
  const expl = hasOutflowCue
    ? `Debit bersih = ${formatNum(inPerSec * timeToSec[targetUnit])} − ${formatNum(outPerSec * timeToSec[targetUnit])} = ${netDisplay} L/${targetUnit}. Waktu = ${formatNum(volumeLiters)} ÷ ${netDisplay} = ${formatNum(outVal)} ${targetUnit}.`
    : `Waktu = ${formatNum(volumeLiters)} ÷ ${netDisplay} = ${formatNum(outVal)} ${targetUnit}.`;
  return {
    answer: `${formatNum(outVal)} ${targetUnit}`,
    explanation: expl,
    category: 'FISIKA',
  };
}

function solveTemperature(lower: string): BrowserWordMathHit | null {
  if (/\b(?:selisih|perbedaan|beda|perubahan|kenaikan|penurunan|naik|turun|bertambah|berkurang|rata-rata)\b/i.test(lower)) {
    return null;
  }
  if (HEAT_OR_PHASE_PATTERN.test(lower)) return null;
  const allNums = lower.match(/-?\d+(?:[.,]\d+)?/g);
  if (!allNums || allNums.length !== 1) return null;

  const m = lower.match(
    /(-?\d+(?:[.,]\d+)?)\s*(?:°|derajat\s+)?(celcius|celsius|c|fahrenheit|f|reamur|r|kelvin|k)(?![a-z/])\s*(?:=|adalah|sama\s+dengan|ke|dalam(?:\s+skala)?|berapa(?:\s+derajat)?)\s*(?:berapa\s+)?(?:°|derajat\s+)?(celcius|celsius|c|fahrenheit|f|reamur|r|kelvin|k)\b/i
  );
  if (!m) return null;

  const val = parseIndoNumber(m[1]);
  const from = m[2][0].toUpperCase();
  const to = m[3][0].toUpperCase();
  if (from === to) return null;

  let c: number;
  if (from === 'C') c = val;
  else if (from === 'F') c = ((val - 32) * 5) / 9;
  else if (from === 'R') c = (val * 5) / 4;
  else c = val - 273.15;

  let res: number;
  let unit: string;
  if (to === 'C') {
    res = c;
    unit = '°C';
  } else if (to === 'F') {
    res = (c * 9) / 5 + 32;
    unit = '°F';
  } else if (to === 'R') {
    res = (c * 4) / 5;
    unit = '°R';
  } else {
    res = c + 273.15;
    unit = ' K';
  }

  return {
    answer: `${formatNum(res)}${unit}`,
    explanation: `Konversi suhu ${formatNum(val)}°${from} = ${formatNum(res)}${unit}.`,
    category: 'FISIKA',
  };
}

function solveFpbKpk(lower: string): BrowserWordMathHit | null {
  const asksFpb = /\bfpb\b/.test(lower);
  const asksKpk = /\bkpk\b/.test(lower);
  if (!asksFpb && !asksKpk) return null;
  if (asksFpb && asksKpk) return null; // Asking both -> let server/AI format cleanly
  // Reject compound arithmetic ("FPB dari 12 dan 18 dikali 5") or unknown equations ("FPB dari 12 dan x")
  if (/[+\-*/×÷^=]|\b(?:ditambah|dikurangi|dikali|dibagi|kuadrat|pangkat|selisih|jumlah)\b/i.test(lower)) return null;
  if (/\b[a-z]\b|\d+[a-z]\b/i.test(lower)) return null;

  const clauseMatch = lower.match(/\b(?:fpb|kpk)\s+(?:dari\s+)?(\d+(?:\s*(?:,|dan|\s)\s*\d+)+)/i);
  const targetSlice = clauseMatch ? clauseMatch[1] : lower;
  const nums = (targetSlice.match(/\b\d+\b/g) || []).map((n) => parseInt(n, 10)).filter((n) => n > 0 && n <= 100000);
  if (nums.length < 2 || nums.length > 4) return null;
  // Avoid word problems with clock/dates/days
  if (/\b(hari|tanggal|pukul|bersama|lampu|menit|detik|paket|kantong)\b/.test(lower)) return null;

  if (asksFpb) {
    const res = nums.reduce((acc, n) => gcdNum(acc, n));
    return {
      answer: String(res),
      explanation: `FPB dari ${nums.join(', ')} adalah ${res}.`,
      category: 'MATEMATIKA',
    };
  }
  const res = nums.reduce((acc, n) => lcmNum(acc, n));
  return {
    answer: String(res),
    explanation: `KPK dari ${nums.join(', ')} adalah ${res}.`,
    category: 'MATEMATIKA',
  };
}

function solveSequentialNumberPuzzle(lower: string): BrowserWordMathHit | null {
  const hasUnknownNumberTrigger =
    /(?:(?:ada\s+)?(?:sebuah|suatu)\s+(?:angka|bilangan)\b|(?:jika|bila|apabila)\s+(?:suatu|sebuah|ada)?\s*(?:angka|bilangan)(?:\s+(?:tersebut|itu))?\s+(?:dibagi|dikali|dikalikan|ditambah|dijumlah|dijumlahkan|dikurangi|dikurang)\b|\b(?:angka|bilangan)\s+(?:tersebut|itu)\s+(?:dibagi|dikali|dikalikan|ditambah|dijumlah|dijumlahkan|dikurangi|dikurang)\b)/i.test(
      lower
    );
  if (!hasUnknownNumberTrigger) return null;

  if (
    /\b(kuadrat|pangkat|akar|persen|dua\s+bilangan|dua\s+angka|bilangan\s+pertama|bilangan\s+kedua|angka\s+pertama|angka\s+kedua|x\s+dan\s+y|a\s+dan\s+b|selisih\s+kedua|jumlah\s+kedua|perbandingan|rata-rata|umur|usia|lebih\s+besar|lebih\s+kecil)\b|%/i.test(
      lower
    )
  ) {
    return null;
  }
  if (
    /\b(?:ditambah|dikurang(?:i)?|dikali(?:kan)?|dibagi(?:kan)?)\s+(?:dengan\s+|oleh\s+)?(?:angka|bilangan|dirinya)\s*(?:tersebut|itu|sendiri)\b/i.test(
      lower
    )
  ) {
    return null;
  }

  const resultMatches = Array.from(
    lower.matchAll(
      /(?:menjadi|sama\s+dengan|bernilai|=|(?:dan\s+)?hasil(?:\s*nya)?(?:\s+(?:akhir(?:nya)?|adalah|menjadi|sama\s+dengan|=))?)\s*(?:adalah\s+)?(-?\d+(?:[.,]\d+)?)\b(?!\s*(?:%|persen|\*|\/|\+|ditambah|dikurang|dikali|dibagi))/gi
    )
  );
  if (resultMatches.length === 0) return null;

  const lastResult = resultMatches[resultMatches.length - 1];
  if (lastResult.index === undefined) return null;

  const targetNum = parseIndoNumber(lastResult[1]);
  if (!Number.isFinite(targetNum)) return null;

  const afterResult = lower.slice(lastResult.index + lastResult[0].length);
  if (/\b(?:ditambah|dijumlah|dikurang|dikali|dibagi)\b|[+\-*/=]|\d/.test(afterResult)) {
    return null;
  }

  const opsSegment = lower.slice(0, lastResult.index);
  const opRegex =
    /\b(ditambah(?:kan)?(?:\s+dengan)?|dijumlah(?:kan)?(?:\s+dengan)?|dikurang(?:i)?(?:\s+dengan|\s+oleh)?|dikali(?:kan)?(?:\s+dengan)?|dibagi(?:kan)?(?:\s+dengan|\s+oleh)?)\s+(-?\d+(?:[.,]\d+)?)\b/gi;

  type StepOp = { op: '+' | '-' | '*' | '/'; val: number; rawVal: string };
  const steps: StepOp[] = [];
  let m: RegExpExecArray | null;
  while ((m = opRegex.exec(opsSegment)) !== null) {
    const verb = m[1].toLowerCase();
    const val = parseIndoNumber(m[2]);
    if (!Number.isFinite(val)) return null;
    let op: StepOp['op'] = '+';
    if (verb.startsWith('ditambah') || verb.startsWith('dijumlah')) op = '+';
    else if (verb.startsWith('dikurang')) op = '-';
    else if (verb.startsWith('dikali')) op = '*';
    else if (verb.startsWith('dibagi')) op = '/';
    steps.push({ op, val, rawVal: m[2] });
  }

  if (steps.length === 0 || steps.length > 6) return null;

  const allNumbersInSegment = opsSegment.match(/-?\d+(?:[.,]\d+)?/g) || [];
  if (allNumbersInSegment.length !== steps.length) {
    return null;
  }

  let cur = targetNum;
  for (let i = steps.length - 1; i >= 0; i--) {
    const st = steps[i];
    if (st.op === '+') cur -= st.val;
    else if (st.op === '-') cur += st.val;
    else if (st.op === '*') {
      if (st.val === 0) return null;
      cur /= st.val;
    } else if (st.op === '/') {
      if (st.val === 0) return null;
      cur *= st.val;
    }
  }
  if (!Number.isFinite(cur)) return null;

  let check = cur;
  for (const st of steps) {
    if (st.op === '+') check += st.val;
    else if (st.op === '-') check -= st.val;
    else if (st.op === '*') check *= st.val;
    else check /= st.val;
  }
  if (Math.abs(check - targetNum) > 1e-6) return null;

  const ans = formatNum(cur);
  if (!ans) return null;
  const stepDesc = steps.map((s) => `${s.op} ${s.rawVal}`).join(', ');
  return {
    answer: ans,
    explanation: `Operasi berantai (${stepDesc}) = ${formatNum(targetNum)} -> dibalik dari hasil: angka awal = ${ans}.`,
    category: 'MATEMATIKA',
  };
}


function solveQuadraticEquation(raw: string, lower: string): BrowserWordMathHit | null {
  // ax² + bx + c = 0 (also x^2). The simple-linear solver must never see this:
  // it would match the "- 7x + 12 = 0" tail and answer -12/7.
  const norm = raw.replace(/[−–]/g, '-').replace(/\s+/g, ' ');
  const m = norm.match(/(-?\d*(?:[.,]\d+)?)\s*x\s*(?:²|\^\s*2)\s*([+-]\s*\d*(?:[.,]\d+)?\s*x)?\s*([+-]\s*\d+(?:[.,]\d+)?)?\s*=\s*0(?![\d.,])/i);
  if (!m) return null;
  const coef = (t: string | undefined, dflt: number) => {
    if (!t) return dflt;
    const c = t.replace(/\s+/g, '').replace(/x$/i, '');
    if (c === '' || c === '+') return 1;
    if (c === '-') return -1;
    return parseIndoNumber(c);
  };
  const a = coef(m[1], 1);
  const b = m[2] ? coef(m[2], 0) : 0;
  const c = m[3] ? parseIndoNumber(m[3].replace(/\s+/g, '')) : 0;
  if (!a || ![a, b, c].every(Number.isFinite)) return null;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null; // no real roots -> escalate, never guess
  const sq = Math.sqrt(disc);
  const r1 = (-b - sq) / (2 * a);
  const r2 = (-b + sq) / (2 * a);
  const lo = Math.min(r1, r2), hi = Math.max(r1, r2);
  const expl = `Diskriminan = ${formatNum(b)}² - 4(${formatNum(a)})(${formatNum(c)}) = ${formatNum(disc)}; akar-akarnya ${formatNum(lo)} dan ${formatNum(hi)}.`;
  if (/\b(jumlah|total)\b[^?]*\bakar/.test(lower)) return { answer: formatNum(r1 + r2), explanation: expl, category: 'MATEMATIKA' };
  if (/\b(hasil\s+kali|perkalian)\b[^?]*\bakar/.test(lower)) return { answer: formatNum(r1 * r2), explanation: expl, category: 'MATEMATIKA' };
  if (/\b(terbesar|tertinggi|paling\s+besar|maksimum)\b/.test(lower)) return { answer: formatNum(hi), explanation: expl, category: 'MATEMATIKA' };
  if (/\b(terkecil|terendah|paling\s+kecil|minimum)\b/.test(lower)) return { answer: formatNum(lo), explanation: expl, category: 'MATEMATIKA' };
  // Target tanda akar: saring akar sesuai kata tanya, jangan tampilkan dua-duanya.
  // Tidak ada akar bertanda itu -> abstain (null), bukan headline akar lain.
  const signTarget = /\bakar(?:-akar)?(?:nya)?\s+positif\b|\bpositif\b[^?]*\bakar/.test(lower)
    ? 'positif'
    : /\bakar(?:-akar)?(?:nya)?\s+negatif\b|\bnegatif\b[^?]*\bakar/.test(lower)
      ? 'negatif'
      : null;
  if (signTarget) {
    const roots = lo === hi ? [lo] : [lo, hi];
    const picked = roots.filter((r) => (signTarget === 'positif' ? r > 1e-9 : r < -1e-9));
    if (picked.length === 0) return null;
    return { answer: picked.map(formatNum).join(' dan '), explanation: expl, category: 'MATEMATIKA' };
  }
  if (/\bakar(?:-akar)?(?:nya)?\b/.test(lower)) {
    return { answer: lo === hi ? formatNum(lo) : `${formatNum(lo)} dan ${formatNum(hi)}`, explanation: expl, category: 'MATEMATIKA' };
  }
  return null;
}

function solvePermutationRoles(lower: string): BrowserWordMathHit | null {
  // Permutasi eksplisit nPk / P(n,k)
  const explicit = lower.match(/\b(\d+)\s*p\s*(\d+)\b/) || lower.match(/\bp\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/);
  let n: number | null = null;
  let k: number | null = null;
  let roles: string[] = [];
  if (explicit && /\bpermutasi\b|\bp\s*\(/.test(lower)) {
    n = parseInt(explicit[1], 10);
    k = parseInt(explicit[2], 10);
  } else {
    // Jabatan berurutan dari n orang: urutan penting -> P(n,k), bukan kombinasi.
    // Tanpa jabatan/peringkat berbeda (delegasi, tim) bukan permutasi -> abstain.
    if (/\btanpa\s+(?:jabatan|urutan)\b|\bdelegasi\b|\btim\b/.test(lower)) return null;
    const from = lower.match(/\bdari\s+(\d+)\s+(?:orang|siswa|peserta|anggota|kandidat|calon)\b/);
    if (!from) return null;
    const rolePatterns: Array<[RegExp, string]> = [
      [/\bketua\b(?!\s+kelas)/, 'ketua'],
      [/\bwakil(?:\s+ketua)?\b/, 'wakil ketua'],
      [/\bsekretaris\b/, 'sekretaris'],
      [/\bbendahara\b/, 'bendahara'],
      [/\bjuara\s*1\b|\bjuara\s+satu\b/, 'juara 1'],
      [/\bjuara\s*2\b|\bjuara\s+dua\b/, 'juara 2'],
      [/\bjuara\s*3\b|\bjuara\s+tiga\b/, 'juara 3'],
    ];
    // "wakil ketua" memuat kata ketua: hitung wakil dulu, ketua polos hanya bila ada kemunculan lain.
    const hasWakil = /\bwakil(?:\s+ketua)?\b/.test(lower);
    const ketuaCount = (lower.match(/\bketua\b/g) || []).length;
    for (const [re, label] of rolePatterns) {
      if (label === 'ketua') {
        if (ketuaCount - (hasWakil ? 1 : 0) > 0) roles.push(label);
      } else if (re.test(lower)) roles.push(label);
    }
    if (roles.length < 2) return null;
    if (!/\b(?:susunan|cara|mungkin|berapa)\b/.test(lower)) return null;
    n = parseInt(from[1], 10);
    k = roles.length;
  }
  if (n === null || k === null || !(n > 0) || !(k > 0) || k > n || n > 30) return null;
  let result = 1;
  const factors: number[] = [];
  for (let i = 0; i < k; i++) { result *= n - i; factors.push(n - i); }
  const roleText = roles.length ? ` untuk ${roles.join(', ')}` : '';
  return {
    answer: roles.length ? `${formatGroupedNum(result)} susunan` : formatGroupedNum(result),
    explanation: `Urutan jabatan penting${roleText}, jadi permutasi P(${n},${k}) = ${factors.join(' × ')} = ${formatGroupedNum(result)}.`,
    category: 'MATEMATIKA',
  };
}

function solvePhysicsEnergy(lower: string): BrowserWordMathHit | null {
  const num = (re: RegExp) => { const mm = lower.match(re); return mm ? parseIndoNumber(mm[1]) : null; };
  const mass = num(/(?:bermassa|massa(?:nya)?)\s*(?:adalah|=|:|sebesar)?\s*(\d+(?:[.,]\d+)?)\s*kg/);
  if (mass === null || !(mass > 0)) return null;
  if (/\benergi\s+potensial/.test(lower)) {
    const h = num(/(?:ketinggian|tinggi(?:nya)?)\s*(?:adalah|=|:|sebesar)?\s*(\d+(?:[.,]\d+)?)\s*(?:m|meter)\b/)
      ?? num(/(\d+(?:[.,]\d+)?)\s*(?:m|meter)\s+di\s+atas/);
    if (h === null || !(h > 0)) return null;
    const g = num(/\bg\s*=\s*(\d+(?:[.,]\d+)?)/) ?? 10;
    const ep = mass * g * h;
    return { answer: `${formatNum(ep)} joule`, explanation: `Energi potensial = m·g·h = ${formatNum(mass)} × ${formatNum(g)} × ${formatNum(h)} = ${formatNum(ep)} joule.`, category: 'FISIKA' };
  }
  if (/\benergi\s+kinetik/.test(lower)) {
    const v = num(/(?:kecepatan(?:nya)?|bergerak\s+dengan\s+kecepatan)\s*(?:adalah|=|:|sebesar)?\s*(\d+(?:[.,]\d+)?)\s*m\/s/);
    if (v === null || !(v > 0)) return null;
    const ek = 0.5 * mass * v * v;
    return { answer: `${formatNum(ek)} joule`, explanation: `Energi kinetik = ½·m·v² = ½ × ${formatNum(mass)} × ${formatNum(v)}² = ${formatNum(ek)} joule.`, category: 'FISIKA' };
  }
  return null;
}

function solveSimpleLinearAlgebra(raw: string, lower: string): BrowserWordMathHit | null {
  // Guard multi-equation SPLDV or derived target ("berapa nilai dari 4x + 1?", "nilai 3x?")
  if ((raw.match(/=/g) || []).length !== 1) return null;
  if (/\b(dan|serta)\b/.test(lower) && /[a-z]\s*[+\-]/i.test(lower)) return null;

  // Never treat a quadratic tail or a given physics parameter ("jika g = 10 m/s²", "c = 1 kal/g°C")
  // as a linear equation to solve: the asked target is something else entirely.
  if (/[²³]|\^\s*[23]/.test(raw)) return null;
  if (/\b(?:jika|dengan|diketahui|ambil)\s+[a-z]\s*=/i.test(raw)) return null;
  if (
    /\b(?:kalor|kalori|kkal|joule|dipanaskan|didinginkan|massa|suhu|debit|bocor|tangki|bak|kecepatan|percepatan|gaya|usaha|tekanan|tegangan|hambatan|arus\s+listrik|gravitasi|energi|daya|frekuensi|panjang\s+gelombang|massa\s+jenis)\b/.test(lower)
  ) {
    return null;
  }
  const eqMatch = raw.match(/(?:^|[\s,:])(-?\d*)\s*([a-z])\s*([+-]\s*\d+(?:[.,]\d+)?)?\s*=\s*(-?\d+(?:[.,]\d+)?)(?:\s|$|[?,!.])/i);
  if (!eqMatch) return null;
  // Reject trivial assignment ("c = 1", "g = 10") with no coefficient or constant offset
  if (eqMatch[1] === '' && !eqMatch[3]) return null;
  // RHS carrying a physical unit means a parameter assignment, not an unknown.
  const afterEq = raw.slice((eqMatch.index ?? 0) + eqMatch[0].length);
  if (/^\s*(?:m\/s|kg|g|gram|mg|kal|kkal|kcal|cal|joule|kj|j|newton|volt|ampere|ohm|watt|pascal|hz|cm|mm|km|dm|m|meter|liter|ml|l|m3|dm3|detik|sekon|menit|jam|°|derajat|atm|bar|mol|n|w|v|a)\b/i.test(afterEq)) return null;
  if (/^\s*[a-z]+\/[a-z°]/i.test(afterEq)) return null;

  const aStr = eqMatch[1];
  const varName = eqMatch[2].toLowerCase();
  if (varName === 'e' || varName === 'i') return null;

  // Guard derived expressions BEFORE or AFTER the equation (e.g. "Berapa 3x + 1 jika 2x = 6?" or "Jika 2x = 6, berapa 3x?")
  const outsideEq = (raw.slice(0, eqMatch.index ?? 0) + ' ' + raw.slice((eqMatch.index ?? 0) + eqMatch[0].length)).toLowerCase();
  if (outsideEq && new RegExp(`\\d\\s*${varName}\\b|\\b${varName}\\s*[+\\-*/^]`).test(outsideEq)) {
    return null;
  }

  const a = aStr === '' ? 1 : aStr === '-' ? -1 : parseFloat(aStr);
  const b = eqMatch[3] ? parseIndoNumber(eqMatch[3].replace(/\s+/g, '')) : 0;
  const c = parseIndoNumber(eqMatch[4]);
  if (!Number.isFinite(a) || a === 0 || !Number.isFinite(b) || !Number.isFinite(c)) return null;

  const x = (c - b) / a;
  return {
    answer: formatNum(x),
    explanation: `Dari ${eqMatch[0].trim()}, diperoleh ${varName} = (${formatNum(c)} - ${formatNum(b)}) / ${formatNum(a)} = ${formatNum(x)}.`,
    category: 'MATEMATIKA',
  };
}

function solvePythagoras(lower: string): BrowserWordMathHit | null {
  if (!/\b(pythagoras|phytagoras|sisi\s+miring(?:nya)?|hipotenusa(?:nya)?)\b/.test(lower)) return null;
  if (/\b(luas(?:nya)?|keliling(?:nya)?|sudut|sin|cos|tan|trigonometri)\b/.test(lower)) return null;

  // Case 1: Known hypotenuse + one leg -> find missing leg
  const hypMatch = lower.match(
    /(?:sisi\s+miring|hipotenusa)(?:\s*nya)?(?:\s+(?:segitiga(?:\s+siku-siku)?))?(?:\s*(?:adalah|=|:|sebesar|sepanjang))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i
  );
  const asksLeg = /\b(sisi\s+(?:alas|tegak|siku-siku|lainnya)|panjang\s+(?:alas|tinggi)|alasnya|tingginya)\b/.test(lower);

  if (hypMatch && (asksLeg || !/\b(?:panjang\s+)?(?:sisi\s+miring(?:nya)?|hipotenusa(?:nya)?)\s*\?/.test(lower))) {
    const legMatch = lower.match(
      /(?:alas|tinggi|sisi\s+(?:alas|tegak|lainnya|siku-siku))(?:\s*nya)?(?:\s*(?:adalah|=|:|sebesar|sepanjang))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i
    );
    if (legMatch) {
      const c = parseIndoNumber(hypMatch[1]);
      const a = parseIndoNumber(legMatch[1]);
      if (Number.isFinite(c) && Number.isFinite(a) && c > a && a > 0) {
        const u1 = hypMatch[2];
        const u2 = legMatch[2];
        if (u1 && u2 && u1 !== u2) return null;
        const unit = (u1 || u2 || extractDimensionUnit(lower)) as 'cm' | 'm' | 'dm' | 'mm';
        const b = Math.sqrt(c * c - a * a);
        const unitSuffix = /\b(cm|m|dm|mm|meter)\b/.test(lower) ? ` ${unit}` : '';
        return {
          answer: `${formatNum(b)}${unitSuffix}`,
          explanation: `Pythagoras: √(${formatNum(c)}² - ${formatNum(a)}²) = √(${formatNum(c * c - a * a)}) = ${formatNum(b)}${unitSuffix}.`,
          category: 'MATEMATIKA',
        };
      }
    }
  }

  // Case 2: Find hypotenuse from two perpendicular legs
  if (!hypMatch && /\b(sisi\s+miring(?:nya)?|hipotenusa(?:nya)?)\b/.test(lower)) {
    const legNums = Array.from(
      lower.matchAll(/(?:alas|tinggi|sisi\s+(?:alas|tegak|siku-siku)|panjang(?:\s+sisi)?|dan|,)\s*(?:nya\s*)?(?:adalah|=|:|sepanjang)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/gi)
    );
    const cleanedVals: Array<{ val: number; unit?: string }> = [];
    for (const m of legNums) {
      const val = parseIndoNumber(m[1]);
      if (Number.isFinite(val) && val > 0) cleanedVals.push({ val, unit: m[2] });
    }
    if (cleanedVals.length === 2) {
      const u1 = cleanedVals[0].unit;
      const u2 = cleanedVals[1].unit;
      if (u1 && u2 && u1 !== u2) return null;
      const a = cleanedVals[0].val;
      const b = cleanedVals[1].val;
      const c = Math.sqrt(a * a + b * b);
      const unit = (u1 || u2 || extractDimensionUnit(lower)) as 'cm' | 'm' | 'dm' | 'mm';
      const unitSuffix = /\b(cm|m|dm|mm|meter)\b/.test(lower) ? ` ${unit}` : '';
      return {
        answer: `${formatNum(c)}${unitSuffix}`,
        explanation: `Pythagoras: √(${formatNum(a)}² + ${formatNum(b)}²) = √(${formatNum(a * a + b * b)}) = ${formatNum(c)}${unitSuffix}.`,
        category: 'MATEMATIKA',
      };
    }
  }

  return null;
}

function solvePlaneGeometry(lower: string): BrowserWordMathHit | null {
  if (/\b(tabung|balok|kubus|kerucut|bola|prisma|limas|gabungan|diarsir|arsiran|luas\s+permukaan|volume)\b/.test(lower)) {
    return null;
  }

  const asksLuas = /\bluas(?:nya)?\b/.test(lower);
  const asksKeliling = /\bkeliling(?:nya)?\b/.test(lower);
  if (asksLuas && asksKeliling) return null; // Asking both -> let AI format cleanly

  // 1. Persegi Panjang (check before Persegi!)
  if (/\bpersegi\s+panjang\b/.test(lower)) {
    const pMatch = lower.match(/panjang(?:\s*nya)?(?:\s*(?:adalah|=|:|sepanjang))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm|km)?/i);
    const lMatch = lower.match(/lebar(?:\s*nya)?(?:\s*(?:adalah|=|:|selebar))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm|km)?/i);

    if (pMatch && lMatch && (asksLuas || asksKeliling)) {
      const p = parseIndoNumber(pMatch[1]);
      const l = parseIndoNumber(lMatch[1]);
      if (!Number.isFinite(p) || !Number.isFinite(l) || p <= 0 || l <= 0) return null;
      const u1 = pMatch[2];
      const u2 = lMatch[2];
      if (u1 && u2 && u1 !== u2) return null;
      const unit = u1 || u2 || extractDimensionUnit(lower);
      if (asksLuas) {
        const area = p * l;
        return {
          answer: `${formatNum(area)} ${unit}²`,
          explanation: `Luas persegi panjang = ${formatNum(p)} × ${formatNum(l)} = ${formatNum(area)} ${unit}².`,
          category: 'MATEMATIKA',
        };
      }
      const peri = 2 * (p + l);
      return {
        answer: `${formatNum(peri)} ${unit}`,
        explanation: `Keliling persegi panjang = 2 × (${formatNum(p)} + ${formatNum(l)}) = ${formatNum(peri)} ${unit}.`,
        category: 'MATEMATIKA',
      };
    }

    // Missing width/length from area
    if (asksLuas && /\b(berapakah\s+(?:lebar|panjang)|berapa\s+(?:lebar|panjang)|lebarnya|panjangnya)\b/.test(lower)) {
      const areaMatch = lower.match(/luas(?:\s*nya)?(?:\s*(?:adalah|=|:|sebesar))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?(?:²|2|\s+persegi)?/i);
      if (areaMatch && (pMatch || lMatch) && !(pMatch && lMatch)) {
        const area = parseIndoNumber(areaMatch[1]);
        const side = parseIndoNumber((pMatch || lMatch)![1]);
        if (area > 0 && side > 0) {
          const unit = (pMatch || lMatch)![2] || areaMatch[2] || extractDimensionUnit(lower);
          const other = area / side;
          return {
            answer: `${formatNum(other)} ${unit}`,
            explanation: `Sisi persegi panjang = ${formatNum(area)} ÷ ${formatNum(side)} = ${formatNum(other)} ${unit}.`,
            category: 'MATEMATIKA',
          };
        }
      }
    }
    return null;
  }

  // 2. Persegi (exclude "cm persegi")
  if (/\bpersegi\b/.test(lower) && !/\b(?:cm|m|dm|mm|km)\s+persegi\b/.test(lower)) {
    const sMatch = lower.match(/(?:panjang\s+)?sisi(?:\s*nya)?(?:\s*(?:adalah|=|:|sepanjang))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm|km)?/i);
    if (sMatch && (asksLuas || asksKeliling)) {
      const s = parseIndoNumber(sMatch[1]);
      if (!Number.isFinite(s) || s <= 0) return null;
      const unit = sMatch[2] || extractDimensionUnit(lower);
      if (asksLuas) {
        const area = s * s;
        return {
          answer: `${formatNum(area)} ${unit}²`,
          explanation: `Luas persegi = ${formatNum(s)}² = ${formatNum(area)} ${unit}².`,
          category: 'MATEMATIKA',
        };
      }
      const peri = 4 * s;
      return {
        answer: `${formatNum(peri)} ${unit}`,
        explanation: `Keliling persegi = 4 × ${formatNum(s)} = ${formatNum(peri)} ${unit}.`,
        category: 'MATEMATIKA',
      };
    }

    // Reverse: find side from area or perimeter
    if (/\b(berapakah\s+(?:panjang\s+)?sisi(?:nya)?|berapa\s+(?:cm\s+)?(?:panjang\s+)?sisi(?:nya)?|sisinya)\b/.test(lower)) {
      if (asksLuas && !asksKeliling) {
        const areaMatch = lower.match(/luas(?:\s+(?:suatu\s+|sebuah\s+)?persegi)?(?:\s*nya)?(?:\s*(?:adalah|=|:|sebesar))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
        if (areaMatch) {
          const area = parseIndoNumber(areaMatch[1]);
          if (area > 0) {
            const s = Math.sqrt(area);
            const unit = areaMatch[2] || extractDimensionUnit(lower);
            return {
              answer: `${formatNum(s)} ${unit}`,
              explanation: `Sisi persegi = √${formatNum(area)} = ${formatNum(s)} ${unit}.`,
              category: 'MATEMATIKA',
            };
          }
        }
      }
      if (asksKeliling && !asksLuas) {
        const kelMatch = lower.match(/keliling(?:\s+(?:suatu\s+|sebuah\s+)?persegi)?(?:\s*nya)?(?:\s*(?:adalah|=|:|sebesar))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
        if (kelMatch) {
          const k = parseIndoNumber(kelMatch[1]);
          if (k > 0) {
            const s = k / 4;
            const unit = kelMatch[2] || extractDimensionUnit(lower);
            return {
              answer: `${formatNum(s)} ${unit}`,
              explanation: `Sisi persegi = ${formatNum(k)} ÷ 4 = ${formatNum(s)} ${unit}.`,
              category: 'MATEMATIKA',
            };
          }
        }
      }
    }
    return null;
  }

  // 3. Jajar Genjang
  if (/\bjajar\s*genjang\b/.test(lower) && asksLuas) {
    const aMatch = lower.match(/alas(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
    const tMatch = lower.match(/tinggi(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
    if (aMatch && tMatch) {
      if (aMatch[2] && tMatch[2] && aMatch[2] !== tMatch[2]) return null;
      const a = parseIndoNumber(aMatch[1]);
      const t = parseIndoNumber(tMatch[1]);
      const unit = aMatch[2] || tMatch[2] || extractDimensionUnit(lower);
      const area = a * t;
      return {
        answer: `${formatNum(area)} ${unit}²`,
        explanation: `Luas jajar genjang = ${formatNum(a)} × ${formatNum(t)} = ${formatNum(area)} ${unit}².`,
        category: 'MATEMATIKA',
      };
    }
    return null;
  }

  // 4. Belah Ketupat / Layang-layang
  if (/\b(belah\s+ketupat|layang[\s-]+layang)\b/.test(lower) && asksLuas) {
    const diagMatches = Array.from(
      lower.matchAll(/(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/g)
    );
    // Look explicitly for two diagonal values
    if (/\bdiagonal\b/.test(lower) && diagMatches.length >= 2) {
      // Skip indices like "d1" or "d2" if attached directly without space ("d1 = 12")
      const explicitDiag = Array.from(
        lower.matchAll(/(?:diagonal(?:\s*(?:1|2|i|ii|pertama|kedua)\b)?(?:\s*nya)?\s*(?:adalah|=|:)?\s*|dan\s+|d[12]\s*=\s*)(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/gi)
      );
      if (explicitDiag.length === 2) {
        const d1 = parseIndoNumber(explicitDiag[0][1]);
        const d2 = parseIndoNumber(explicitDiag[1][1]);
        if (explicitDiag[0][2] && explicitDiag[1][2] && explicitDiag[0][2] !== explicitDiag[1][2]) return null;
        const unit = explicitDiag[0][2] || explicitDiag[1][2] || extractDimensionUnit(lower);
        const area = 0.5 * d1 * d2;
        return {
          answer: `${formatNum(area)} ${unit}²`,
          explanation: `Luas = 1/2 × ${formatNum(d1)} × ${formatNum(d2)} = ${formatNum(area)} ${unit}².`,
          category: 'MATEMATIKA',
        };
      }
    }
    return null;
  }

  // 5. Trapesium
  if (/\btrapesium\b/.test(lower) && asksLuas) {
    const parallelMatch = lower.match(
      /sisi\s+sejajar(?:\s*nya)?(?:\s*(?:masing-masing|yaitu|adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?\s*(?:dan|,)\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i
    );
    const tMatch = lower.match(/tinggi(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
    if (parallelMatch && tMatch) {
      const u1 = parallelMatch[2];
      const u2 = parallelMatch[4];
      const u3 = tMatch[2];
      const definedUnits = [u1, u2, u3].filter(Boolean);
      if (new Set(definedUnits).size > 1) return null;
      const a = parseIndoNumber(parallelMatch[1]);
      const b = parseIndoNumber(parallelMatch[3]);
      const t = parseIndoNumber(tMatch[1]);
      const unit = u1 || u2 || u3 || extractDimensionUnit(lower);
      const area = 0.5 * (a + b) * t;
      return {
        answer: `${formatNum(area)} ${unit}²`,
        explanation: `Luas trapesium = 1/2 × (${formatNum(a)} + ${formatNum(b)}) × ${formatNum(t)} = ${formatNum(area)} ${unit}².`,
        category: 'MATEMATIKA',
      };
    }
    return null;
  }

  // 6. Segitiga
  if (/\bsegitiga\b/.test(lower)) {
    if (asksLuas && !/\bsisi\s+miring\b/.test(lower)) {
      const aMatch = lower.match(/alas(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
      const tMatch = lower.match(/tinggi(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
      if (aMatch && tMatch) {
        if (aMatch[2] && tMatch[2] && aMatch[2] !== tMatch[2]) return null;
        const a = parseIndoNumber(aMatch[1]);
        const t = parseIndoNumber(tMatch[1]);
        const unit = aMatch[2] || tMatch[2] || extractDimensionUnit(lower);
        const area = 0.5 * a * t;
        return {
          answer: `${formatNum(area)} ${unit}²`,
          explanation: `Luas segitiga = 1/2 × ${formatNum(a)} × ${formatNum(t)} = ${formatNum(area)} ${unit}².`,
          category: 'MATEMATIKA',
        };
      }
    }
    if (asksKeliling && /\bsama\s+sisi\b/.test(lower)) {
      const sMatch = lower.match(/sisi(?:\s*nya)?(?:\s*(?:adalah|=|:|sepanjang))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
      if (sMatch) {
        const s = parseIndoNumber(sMatch[1]);
        const unit = sMatch[2] || extractDimensionUnit(lower);
        return {
          answer: `${formatNum(3 * s)} ${unit}`,
          explanation: `Keliling segitiga sama sisi = 3 × ${formatNum(s)} = ${formatNum(3 * s)} ${unit}.`,
          category: 'MATEMATIKA',
        };
      }
    }
  }

  return null;
}

function solveStatistics(lower: string): BrowserWordMathHit | null {
  const asksMean = /\b(rata[\s-]*rata|mean)\b/.test(lower);
  const asksMedian = /\bmedian\b/.test(lower);
  const asksModus = /\bmodus\b/.test(lower);
  const asksRange = /\b(jangkauan|range)\b/.test(lower);

  const countAsked = [asksMean, asksMedian, asksModus, asksRange].filter(Boolean).length;
  if (countAsked !== 1) return null;

  // Guard frequency tables, grouped intervals, or weighted/reverse average stories
  if (
    /\b(frekuensi|tabel|diagram|interval|kelompok|gabungan|ditambah|keluar|pindah|mengikuti|susulan|siswa\s+adalah|anak\s+adalah)\b/.test(
      lower
    )
  ) {
    return null;
  }

  // Extract explicit comma-delimited number sequence (at least 3 numbers).
  // The final item is often joined with ", dan" ("8, 12, 16, dan 20") —
  // the separator must accept comma+dan together or the last number is
  // silently dropped and the mean/median comes out wrong.
  const listAreaMatch = lower.match(
    /(?:data|nilai|bilangan|angka|berat(?:\s+badan)?|tinggi(?:\s+badan)?|skor|berikut|dari|:)\s*([0-9]+(?:[.,][0-9]+)?(?:(?:\s*,\s*(?:dan|serta)\s+|\s*[,;]\s*|\s+(?:dan|serta)\s+)[0-9]+(?:[.,][0-9]+)?){2,})/i
  );
  if (!listAreaMatch) return null;

  const rawList = listAreaMatch[1];
  // Require commas or semicolons so decimal commas alone aren't confused unless space-separated items exist
  if (!/[,;]/.test(rawList)) return null;

  const parts = rawList.split(/\s*,\s*(?:dan|serta)\s+|\s*[,;]\s*|\s+(?:dan|serta)\s+/).filter(Boolean);
  const nums = parts.map((p) => parseIndoNumber(p)).filter((n) => Number.isFinite(n));
  if (nums.length < 3 || nums.length !== parts.length) return null;

  if (asksMean) {
    const sum = nums.reduce((acc, v) => acc + v, 0);
    const mean = sum / nums.length;
    return {
      answer: formatNum(mean),
      explanation: `Rata-rata = (${nums.map(formatNum).join(' + ')}) ÷ ${nums.length} = ${formatNum(mean)}.`,
      category: 'MATEMATIKA',
    };
  }

  const sorted = [...nums].sort((a, b) => a - b);
  if (asksMedian) {
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    return {
      answer: formatNum(median),
      explanation: `Data terurut [${sorted.map(formatNum).join(', ')}], median = ${formatNum(median)}.`,
      category: 'MATEMATIKA',
    };
  }

  if (asksRange) {
    const range = sorted[sorted.length - 1] - sorted[0];
    return {
      answer: formatNum(range),
      explanation: `Jangkauan = ${formatNum(sorted[sorted.length - 1])} - ${formatNum(sorted[0])} = ${formatNum(range)}.`,
      category: 'MATEMATIKA',
    };
  }

  if (asksModus) {
    const counts = new Map<number, number>();
    let maxFreq = 0;
    for (const n of nums) {
      const c = (counts.get(n) || 0) + 1;
      counts.set(n, c);
      if (c > maxFreq) maxFreq = c;
    }
    if (maxFreq <= 1) return null;
    const modes = Array.from(counts.entries())
      .filter(([, c]) => c === maxFreq)
      .map(([n]) => n);
    if (modes.length !== 1) return null; // bimodal/multimodal -> let AI explain cleanly
    return {
      answer: formatNum(modes[0]),
      explanation: `Modus (muncul ${maxFreq} kali) = ${formatNum(modes[0])}.`,
      category: 'MATEMATIKA',
    };
  }

  return null;
}

export function solveBrowserWordMath(question: string): BrowserWordMathHit | null {
  const raw = (question || '').trim();
  if (!raw || raw.length < 6 || raw.length > 260) return null;
  // Never intercept multiple-choice questions or unsafe/trap/negation prompts
  if (/(?:^|\s)[a-e][\.\:\)]\s+/i.test(raw)) return null;
  if (UNSAFE_WORD_MATH_PATTERN.test(raw)) return null;

  const lower = raw.toLowerCase().replace(/\s+/g, ' ');

  return (
    solveAdvancedLocalMath(raw) ||
    solveQuadraticEquation(raw, lower) ||
    solvePermutationRoles(lower) ||
    solvePhysicsEnergy(lower) ||
    solveCalorimetry(lower) ||
    solveNetRate(lower) ||
    solveTabung(lower) ||
    solveBalok(lower) ||
    solveKubus(lower) ||
    solveLingkaran(lower) ||
    solvePythagoras(lower) ||
    solvePlaneGeometry(lower) ||
    solveStatistics(lower) ||
    solveSpeedDistanceTime(lower) ||
    solveDiscount(lower) ||
    solveMapScale(lower) ||
    solveTemperature(lower) ||
    solveFpbKpk(lower) ||
    solveSequentialNumberPuzzle(lower) ||
    solveSimpleLinearAlgebra(raw, lower)
  );
}
