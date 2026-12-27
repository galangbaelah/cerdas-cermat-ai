/**
 * Geometri dasar: satu sumber untuk server dan browser.
 * Setiap solver abstain (null) bila satuan bercampur, dua besaran ditanyakan,
 * atau soal bertingkat, sehingga soal diteruskan ke AI, bukan ditebak.
 */
import { formatMathNumber as formatNum, parseExplicitPi, parseIndoNumber } from "./mathPrimitives";
import type { SharedMathHit } from "./socialArithmeticCore";
import { convertUnitValue, extractRequestedTargetUnit } from "./targetUnits";

type LengthUnit = "cm" | "m" | "dm" | "mm";

/** Cerita bertingkat (sisa, debit, biaya) bukan rumus volume satu langkah. */
const MULTI_STEP_VOLUME_RE =
  /\b(agar\s+penuh|supaya\s+penuh|kurang(?:nya|an)?|sisa\s+air|ditambah|dikurangi|dibuang|tumpah|bocor|debit|mengalir|per\s+(?:detik|menit|jam)|harga|biaya|rp\.?)\b/;

/** π eksplisit di soal menang; selain itu 22/7 untuk kelipatan 7 dan 3,14 untuk lainnya. */
function resolvePi(r: number, lower: string): number | null {
  const explicit = parseExplicitPi(lower);
  if (explicit === "unparsed") return null;
  if (explicit !== null) return explicit;
  const use22Per7 = /22\s*\/\s*7/.test(lower) || (!/3[.,]14/.test(lower) && (r * 2) % 7 === 0);
  return use22Per7 ? 22 / 7 : 3.14;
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

function extractDimensionUnit(text: string): LengthUnit {
  if (/\b(?:meter|m)\b/i.test(text) && !/\b(?:cm|mm|dm|km)\b/i.test(text)) return 'm';
  if (/\bdm\b/i.test(text)) return 'dm';
  if (/\bmm\b/i.test(text)) return 'mm';
  return 'cm';
}

function volumeToRequestedUnit(
  volBase: number,
  baseUnit: LengthUnit,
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

function solveTabung(lower: string): SharedMathHit | null {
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

  const rUnit = ((rMatch?.[2] || dMatch?.[2] || extractDimensionUnit(lower)) as LengthUnit);
  const tUnit = ((tMatch[2] || rUnit) as LengthUnit);
  // Avoid mixed-unit conversions silently; delegate mixed units to AI
  if (rUnit !== tUnit) return null;

  const pi = resolvePi(r, lower);
  if (pi === null) return null;
  const frac = extractFillFraction(lower);
  const volBase = pi * r * r * t * frac.value;
  const converted = volumeToRequestedUnit(volBase, rUnit, lower);

  const fracPrefix = frac.label ? `${frac.label} × ` : '';
  return {
    answer: `${formatNum(converted.value)} ${converted.unit}`,
    explanation: `Tabung (r = ${formatNum(r)} ${rUnit}, t = ${formatNum(t)} ${tUnit}): V = ${fracPrefix}π × r² × t = ${formatNum(converted.value)} ${converted.unit}.`,
    category: "MATEMATIKA",
  };
}

function solveBalok(lower: string): SharedMathHit | null {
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
  const unit = (pMatch[2] || lMatch[2] || tMatch[2] || extractDimensionUnit(lower)) as LengthUnit;
  if ((lMatch[2] && lMatch[2] !== unit) || (tMatch[2] && tMatch[2] !== unit)) return null;

  if (asksSurface) {
    const lp = 2 * (p * l + p * t + l * t);
    return {
      answer: `${formatNum(lp)} ${unit}²`,
      explanation: `Luas permukaan balok = 2(pl + pt + lt) = ${formatNum(lp)} ${unit}².`,
      category: "MATEMATIKA",
    };
  }

  const frac = extractFillFraction(lower);
  const volBase = p * l * t * frac.value;
  const converted = volumeToRequestedUnit(volBase, unit, lower);
  const fracPrefix = frac.label ? `${frac.label} × ` : '';
  return {
    answer: `${formatNum(converted.value)} ${converted.unit}`,
    explanation: `Volume balok = ${fracPrefix}${formatNum(p)} × ${formatNum(l)} × ${formatNum(t)} = ${formatNum(converted.value)} ${converted.unit}.`,
    category: "MATEMATIKA",
  };
}

function solveKubus(lower: string): SharedMathHit | null {
  if (!/\bkubus\b/.test(lower)) return null;
  const sMatch = lower.match(/(?:rusuk|sisi)(?:\s*nya)?(?:\s*(?:adalah|=|:|sepanjang))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
  if (!sMatch) return null;

  const s = parseIndoNumber(sMatch[1]);
  const unit = (sMatch[2] || extractDimensionUnit(lower)) as LengthUnit;
  if (/\bluas\s+permukaan\b/.test(lower)) {
    const lp = 6 * s * s;
    return {
      answer: `${formatNum(lp)} ${unit}²`,
      explanation: `Luas permukaan kubus = 6 × ${formatNum(s)}² = ${formatNum(lp)} ${unit}².`,
      category: "MATEMATIKA",
    };
  }
  if (/\b(volume|isi|liter)\b/.test(lower)) {
    const frac = extractFillFraction(lower);
    const converted = volumeToRequestedUnit(s * s * s * frac.value, unit, lower);
    return {
      answer: `${formatNum(converted.value)} ${converted.unit}`,
      explanation: `Volume kubus = ${frac.label ? `${frac.label} × ` : ''}${formatNum(s)}³ = ${formatNum(converted.value)} ${converted.unit}.`,
      category: "MATEMATIKA",
    };
  }
  return null;
}

function solveLingkaran(lower: string): SharedMathHit | null {
  if (!/\blingkaran\b/.test(lower) || /\b(tabung|kerucut|bola)\b/.test(lower)) return null;
  const rMatch = lower.match(/jari[\s-]*jari(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
  const dMatch = lower.match(/diameter(?:\s*nya)?(?:\s*(?:adalah|=|:))?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/i);
  if (!rMatch && !dMatch) return null;

  const r = rMatch ? parseIndoNumber(rMatch[1]) : parseIndoNumber(dMatch![1]) / 2;
  const unit = (rMatch?.[2] || dMatch?.[2] || extractDimensionUnit(lower)) as LengthUnit;
  const pi = resolvePi(r, lower);
  if (pi === null) return null;
  const frac = extractFillFraction(lower);

  if (/\bkeliling(?:nya)?\b/.test(lower)) {
    // Partial-circle perimeter includes straight boundary (+ d); delegate to AI to avoid silent wrong answers
    if (frac.value !== 1) return null;
    const k = 2 * pi * r;
    return {
      answer: `${formatNum(k)} ${unit}`,
      explanation: `Keliling lingkaran = 2 × π × ${formatNum(r)} = ${formatNum(k)} ${unit}.`,
      category: "MATEMATIKA",
    };
  }

  if (/\bluas(?:nya)?\b/.test(lower)) {
    const area = pi * r * r * frac.value;
    return {
      answer: `${formatNum(area)} ${unit}²`,
      explanation: `Luas ${frac.label ? `${frac.label} ` : ''}lingkaran = ${frac.label ? `${frac.label} × ` : ''}π × ${formatNum(r)}² = ${formatNum(area)} ${unit}².`,
      category: "MATEMATIKA",
    };
  }
  return null;
}

function solvePythagoras(lower: string): SharedMathHit | null {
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
        const unit = (u1 || u2 || extractDimensionUnit(lower)) as LengthUnit;
        const b = Math.sqrt(c * c - a * a);
        const unitSuffix = /\b(cm|m|dm|mm|meter)\b/.test(lower) ? ` ${unit}` : '';
        return {
          answer: `${formatNum(b)}${unitSuffix}`,
          explanation: `Pythagoras: √(${formatNum(c)}² - ${formatNum(a)}²) = √(${formatNum(c * c - a * a)}) = ${formatNum(b)}${unitSuffix}.`,
          category: "MATEMATIKA",
        };
      }
    }
  }

  // Case 2: Find hypotenuse from two perpendicular legs
  if (!hypMatch && /\b(sisi\s+miring(?:nya)?|hipotenusa(?:nya)?)\b/.test(lower)) {
    const legNums = Array.from(
      lower.matchAll(/(?:alas|tinggi|sisi(?:\s+(?:alas|tegak|siku-siku|penyiku))?|panjang(?:\s+sisi)?|dan|,)\s*(?:nya\s*)?(?:adalah|=|:|sepanjang)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm)?/gi)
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
      const unit = (u1 || u2 || extractDimensionUnit(lower)) as LengthUnit;
      const unitSuffix = /\b(cm|m|dm|mm|meter)\b/.test(lower) ? ` ${unit}` : '';
      return {
        answer: `${formatNum(c)}${unitSuffix}`,
        explanation: `Pythagoras: √(${formatNum(a)}² + ${formatNum(b)}²) = √(${formatNum(a * a + b * b)}) = ${formatNum(c)}${unitSuffix}.`,
        category: "MATEMATIKA",
      };
    }
  }

  return null;
}

function solvePlaneGeometry(lower: string): SharedMathHit | null {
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
          category: "MATEMATIKA",
        };
      }
      const peri = 2 * (p + l);
      return {
        answer: `${formatNum(peri)} ${unit}`,
        explanation: `Keliling persegi panjang = 2 × (${formatNum(p)} + ${formatNum(l)}) = ${formatNum(peri)} ${unit}.`,
        category: "MATEMATIKA",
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
            category: "MATEMATIKA",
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
          category: "MATEMATIKA",
        };
      }
      const peri = 4 * s;
      return {
        answer: `${formatNum(peri)} ${unit}`,
        explanation: `Keliling persegi = 4 × ${formatNum(s)} = ${formatNum(peri)} ${unit}.`,
        category: "MATEMATIKA",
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
              category: "MATEMATIKA",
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
              category: "MATEMATIKA",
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
        category: "MATEMATIKA",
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
          category: "MATEMATIKA",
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
        category: "MATEMATIKA",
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
          category: "MATEMATIKA",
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
          category: "MATEMATIKA",
        };
      }
    }
  }

  return null;
}

function solveKerucutBola(lower: string): SharedMathHit | null {
  const isCone = /\bkerucut\b/.test(lower);
  const isSphere = /\bbola\b/.test(lower);
  if (isCone === isSphere || !/\bvolume(?:nya)?\b/.test(lower) || /\b(?:luas|tabung|setengah\s+bola|belahan)\b/.test(lower)) return null;
  const measure = "(?:\\s+(?:alas|kerucut|bola))?(?:\\s*nya)?(?:\\s*(?:adalah|=|:|sebesar|sepanjang))?\\s*(\\d+(?:[.,]\\d+)?)\\s*(cm|m|dm|mm)?\\b";
  const rMatch = lower.match(new RegExp(`(?:jari[\\s-]*jari|radius)${measure}`));
  const dMatch = lower.match(new RegExp(`diameter${measure}`));
  const tMatch = isCone ? lower.match(new RegExp(`tinggi${measure}`)) : null;
  const base = rMatch ?? dMatch;
  if (!base || (isCone && !tMatch)) return null;
  if (base[2] && tMatch?.[2] && base[2] !== tMatch[2]) return null;
  const r = parseIndoNumber(base[1]) / (rMatch ? 1 : 2);
  const t = tMatch ? parseIndoNumber(tMatch[1]) : 0;
  if (!(r > 0) || (isCone && !(t > 0))) return null;
  const pi = resolvePi(r, lower);
  if (pi === null) return null;
  const unit = (base[2] || tMatch?.[2] || extractDimensionUnit(lower)) as LengthUnit;
  const frac = extractFillFraction(lower.replace(/22\s*\/\s*7/g, ""));
  const volume = (isCone ? (pi * r * r * t) / 3 : (4 * pi * r ** 3) / 3) * frac.value;
  const converted = volumeToRequestedUnit(volume, unit, lower);
  const answer = `${formatNum(converted.value)} ${converted.unit}`;
  const part = frac.label ? `${frac.label} × ` : "";
  return {
    answer,
    explanation: isCone
      ? `Volume kerucut = ${part}1/3 × π × ${formatNum(r)}² × ${formatNum(t)} = ${answer}.`
      : `Volume bola = ${part}4/3 × π × ${formatNum(r)}³ = ${answer}.`,
    category: "MATEMATIKA",
  };
}

export function solveSharedGeometry(rawQuestion: string): SharedMathHit | null {
  const lower = (rawQuestion || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!lower) return null;
  const solid = MULTI_STEP_VOLUME_RE.test(lower)
    ? null
    : solveTabung(lower) || solveBalok(lower) || solveKubus(lower) || solveKerucutBola(lower);
  return solid || solveLingkaran(lower) || solvePythagoras(lower) || solvePlaneGeometry(lower);
}
