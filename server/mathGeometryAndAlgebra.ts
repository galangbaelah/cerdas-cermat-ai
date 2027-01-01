import type { MathResult } from "./localMath";
import { normalizeIndonesianNumbers, solveSharedBasicStatistics, Fraction, solveSharedSequentialNumberPuzzle } from "../shared/math";
import { solveQuadraticQuery } from "../src/utils/mathSolver";
import { evaluateArithmeticToFraction } from "./mathExpressions";

export function solveGeometry(text: string): MathResult | null {
  const clean = normalizeIndonesianNumbers(text).toLowerCase().trim();

  // Persegi (exclude persegi panjang)
  if (!clean.includes("persegi panjang")) {
    const luasPersegi = clean.match(/luas\s+persegi\s+(?:dengan\s+)?sisi\s+(\d+(?:\.\d+)?)/i);
    if (luasPersegi) {
      const s = parseFloat(luasPersegi[1]);
      const ans = s * s;
      return {
        answer: ans.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Luas persegi = ${s} * ${s} = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    // Keliling Persegi
    const kelilingPersegi = clean.match(/keliling\s+persegi\s+(?:yang\s+)?(?:memiliki\s+)?(?:panjang\s+)?sisi\s+(\d+(?:\.\d+)?)/i) ||
                            clean.match(/keliling\s+persegi.*sisi\s+(\d+(?:\.\d+)?)/i);
    if (kelilingPersegi) {
      const s = parseFloat(kelilingPersegi[1]);
      const ans = 4 * s;
      return {
        answer: ans.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Keliling persegi = 4 * ${s} = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Persegi Panjang (supports both "luas persegi panjang..." and "Sebuah persegi panjang memiliki panjang 14 cm dan lebar 6 cm. Berapa luasnya?")
  const isComplexRectStory =
    /\b(harga|biaya|rp\.?|keliling\s+dan\s+luas|luas\s+dan\s+keliling|diketahui\s+(?:luas|keliling)|perbandingan|selisih|dipagari|ditanami|ubin|keramik|paving|pot|tiang|pohon)\b/i.test(
      clean
    );
  if (clean.includes("persegi panjang") && !isComplexRectStory) {
    const dimRectMatch =
      clean.match(/panjang\s*(?:nya|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m|km)?[\s\S]*?\blebar\s*(?:nya|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m|km)?/i) ||
      clean.match(/lebar\s*(?:nya|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m|km)?[\s\S]*?\bpanjang\s*(?:nya|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m|km)?/i);
    if (dimRectMatch) {
      const isLengthFirst = /^\s*panjang/i.test(dimRectMatch[0]);
      const p = parseFloat((isLengthFirst ? dimRectMatch[1] : dimRectMatch[3]).replace(",", "."));
      const uP = (isLengthFirst ? dimRectMatch[2] : dimRectMatch[4] || "").toLowerCase();
      const l = parseFloat((isLengthFirst ? dimRectMatch[3] : dimRectMatch[1]).replace(",", "."));
      const uL = (isLengthFirst ? dimRectMatch[4] : dimRectMatch[2] || "").toLowerCase();
      const sameOrSingleUnit = !uP || !uL || uP === uL;
      const unitNorm = (uP || uL) === "meter" ? "m" : (uP || uL);
      if (sameOrSingleUnit && !isNaN(p) && !isNaN(l)) {
        if (/\bluas(?:nya)?\b/i.test(clean) && !/\bkeliling(?:nya)?\b/i.test(clean)) {
          const ans = Math.round(p * l * 10000) / 10000;
          const isExplicitSentence = /luasnya|memiliki\s+panjang/i.test(clean);
          const display = unitNorm && isExplicitSentence ? `${ans} ${unitNorm}²` : ans.toString();
          return {
            answer: display,
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Luas persegi panjang = ${p} * ${l} = ${display}`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
        if (/\bkeliling(?:nya)?\b/i.test(clean) && !/\bluas(?:nya)?\b/i.test(clean)) {
          const ans = Math.round(2 * (p + l) * 10000) / 10000;
          const isExplicitSentence = /kelilingnya|memiliki\s+panjang/i.test(clean);
          const display = unitNorm && isExplicitSentence ? `${ans} ${unitNorm}` : ans.toString();
          return {
            answer: display,
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Keliling persegi panjang = 2 * (${p} + ${l}) = ${display}`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
    }
  }

  // Segitiga
  const luasSegitiga = /sama\s+dengan\s+luas/.test(clean) ? null : clean.match(/luas\s+segitiga.*alas\s+(\d+(?:\.\d+)?).*tinggi\s+(\d+(?:\.\d+)?)/i);
  if (luasSegitiga) {
    const a = parseFloat(luasSegitiga[1]);
    const t = parseFloat(luasSegitiga[2]);
    const ans = 0.5 * a * t;
    return {
      answer: ans.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Luas segitiga = 1/2 * ${a} * ${t} = ${ans}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Pythagoras (supports explicit units like "6 cm dan 8 cm" and penyiku phrasings)
  const pythagoras =
    clean.match(/(?:sisi\s+miring|hipotenusa)\s+segitiga\s+siku-siku.*?(?:sisi(?:\s+penyiku)?|panjang\s+sisi)\s+(\d+(?:\.\d+)?)\s*(?:mm|cm|dm|m|km)?\s*(?:dan|,)\s*(\d+(?:\.\d+)?)/i) ||
    clean.match(/segitiga\s+siku-siku.*?(?:sisi(?:\s+penyiku)?|alas|tinggi)\s+(\d+(?:\.\d+)?)\s*(?:mm|cm|dm|m|km)?\s*(?:dan|,)\s*(?:tinggi\s+)?(\d+(?:\.\d+)?).*?(?:sisi\s+miring|hipotenusa)/i);
  if (pythagoras) {
    const a = parseFloat(pythagoras[1]);
    const b = parseFloat(pythagoras[2]);
    const c = Math.sqrt(a * a + b * b);
    const rounded = Math.round(c * 1000) / 1000;
    return {
      answer: rounded.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `c = sqrt(${a}^2 + ${b}^2) = ${rounded}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Lingkaran (Luas dan Keliling)
  const isLingkaran = /\blingkaran\b/i.test(clean);
  const isKeliling = /\bkeliling/i.test(clean);
  const isLuas = /\bluas\b/i.test(clean);
  const isPartialCircle = /\b(setengah|separuh|seperempat|tiga\s+perempat|1\s*\/\s*2|1\s*\/\s*4|3\s*\/\s*4)\b/i.test(clean);

  if (isLingkaran && isLuas && !isKeliling && !/\b(biaya|harga|rp\.?|keliling)\b/i.test(clean)) {
    const rMatch = clean.match(/(?:\bjari-?jari\b|\bradius\b|(?:^|[\s,(])r\s*[:=])\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
    const dMatch = clean.match(/(?:\bdiameter\b|(?:^|[\s,(])d\s*[:=])\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
    const r = rMatch
      ? parseFloat(rMatch[1].replace(",", "."))
      : dMatch
      ? parseFloat(dMatch[1].replace(",", ".")) / 2
      : NaN;
    if (!isNaN(r) && r > 0) {
      let circleFactor = 1;
      if (/\b(?:setengah|separuh|1\s*\/\s*2)\b/i.test(clean)) circleFactor = 0.5;
      else if (/\b(?:seperempat|1\s*\/\s*4)\b/i.test(clean)) circleFactor = 0.25;
      else if (/\b(?:tiga\s+perempat|3\s*\/\s*4)\b/i.test(clean)) circleFactor = 0.75;

      const piVal = /(?:22\s*\/\s*7|\\frac\{22\}\{7\})/i.test(clean)
        ? 22 / 7
        : /3[.,]14\b/.test(clean)
        ? 3.14
        : r % 7 === 0
        ? 22 / 7
        : Math.PI;
      const ans = Math.round(circleFactor * piVal * r * r * 100) / 100;
      return {
        answer: ans.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Luas lingkaran = ${circleFactor !== 1 ? `${circleFactor} * ` : ""}pi * ${r}^2 = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Guard: partial circle perimeter (keliling setengah lingkaran = pi*r + d) -> delegate to AI for exact closed-arc perimeter
  if (isLingkaran && isKeliling && !isPartialCircle) {
    const dMatch = clean.match(/(?:\bdiameter\b|(?:^|[\s,(])d\s*[:=])\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
    if (dMatch) {
      const d = parseFloat(dMatch[1].replace(",", "."));
      const ans = clean.includes("22/7") || d % 7 === 0 ? (22 * d) / 7 : Math.round(Math.PI * d * 100) / 100;
      const unitMatch = clean.match(/\b(cm|meter|m|dm|mm)\b/i);
      const unitStr = unitMatch ? ` ${unitMatch[1].toLowerCase()}` : " cm";
      return {
        answer: `${ans}${unitStr}`,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Keliling lingkaran = pi * d = (22/7) * ${d} = ${ans}${unitStr}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    const rMatch = clean.match(/(?:\bjari-?jari\b|\bradius\b|(?:^|[\s,(])r\s*[:=])\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
    if (rMatch) {
      const r = parseFloat(rMatch[1].replace(",", "."));
      const ans = clean.includes("22/7") || r % 7 === 0 ? (2 * 22 * r) / 7 : Math.round(2 * Math.PI * r * 100) / 100;
      const unitMatch = clean.match(/\b(cm|meter|m|dm|mm)\b/i);
      const unitStr = unitMatch ? ` ${unitMatch[1].toLowerCase()}` : " cm";
      return {
        answer: `${ans}${unitStr}`,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Keliling lingkaran = 2 * pi * r = 2 * (22/7) * ${r} = ${ans}${unitStr}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Guard: multi-step residual, drainage, flow-rate, or cost word problems should be handled by full AI reasoning
  const isComplexVolumeStory =
    /\b(agar\s+penuh|supaya\s+penuh|kurang(?:nya|an)?|sisa\s+air|ditambah|dikurangi|dibuang|tumpah|bocor|debit|mengalir|per\s+(?:detik|menit|jam)|harga|biaya|rp\.?)\b/i.test(
      clean
    );

  // Helper: extract radius safely (NEVER match trailing 'r' of 'diameter'!) and auto-halve diameter
  const extractRadiusAndUnit = (
    src: string
  ): { r: number; fromDiameter: boolean; rawVal: number; unit: string } | null => {
    const radMatch =
      src.match(
        /(?:\bjari-?jari(?:nya)?\b|\bberjari-?jari\b|\bradius\b)\s*(?:alas|lingkaran|tabung|kerucut|bola)?\s*(?:sepanjang|sebesar|adalah|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i
      ) ||
      src.match(/(?:^|[\s,(])r\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i);
    if (radMatch) {
      const val = parseFloat(radMatch[1].replace(",", "."));
      const unit = (radMatch[2] || "").toLowerCase();
      if (!isNaN(val) && val > 0) {
        return { r: val, fromDiameter: false, rawVal: val, unit };
      }
    }

    const diaMatch =
      src.match(
        /(?:\bdiameter(?:nya)?\b|\bberdiameter\b)\s*(?:alas|lingkaran|tabung|kerucut|bola)?\s*(?:sepanjang|sebesar|adalah|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i
      ) ||
      src.match(/(?:^|[\s,(])d\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i);
    if (diaMatch) {
      const d = parseFloat(diaMatch[1].replace(",", "."));
      const unit = (diaMatch[2] || "").toLowerCase();
      if (!isNaN(d) && d > 0) {
        return { r: d / 2, fromDiameter: true, rawVal: d, unit };
      }
    }
    return null;
  };

  // Helper: extract height safely
  const extractHeightAndUnit = (src: string): { t: number; unit: string } | null => {
    const tMatch =
      src.match(
        /(?:\btinggi(?:nya)?\b|\bkedalaman(?:nya)?\b)\s*(?:tabung|kerucut|balok|air|kaleng|wadah)?\s*(?:sepanjang|sebesar|adalah|=|:)?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i
      ) ||
      src.match(/(?:^|[\s,(])t\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?\b/i);
    if (tMatch) {
      const t = parseFloat(tMatch[1].replace(",", "."));
      const unit = (tMatch[2] || "").toLowerCase();
      if (!isNaN(t) && t > 0) return { t, unit };
    }
    return null;
  };

  // Helper: extract partial fill multiplier (e.g. "tiga perempat", "setengah", "3/4 bagian", "75%")
  const extractFillMultiplier = (src: string): { factor: number; label: string } => {
    // Strip explicit pi = 22/7 so "22/7" is never mistaken for a fill fraction
    const withoutPi = src.replace(/(?:pi|π)\s*[:=]?\s*(?:22\s*\/\s*7|3[.,]14)/gi, "");

    const wordFractions: Array<{ regex: RegExp; factor: number; label: string }> = [
      { regex: /\b(?:tiga\s+perempat(?:nya)?|3\s*\/\s*4)\b/i, factor: 3 / 4, label: "3/4" },
      { regex: /\b(?:seperempat(?:nya)?|satu\s+perempat(?:nya)?|1\s*\/\s*4)\b/i, factor: 1 / 4, label: "1/4" },
      { regex: /\b(?:setengah(?:nya)?|separuh(?:nya)?|satu\s+perdua(?:nya)?|1\s*\/\s*2)\b/i, factor: 1 / 2, label: "1/2" },
      { regex: /\b(?:dua\s+pertiga(?:nya)?|2\s*\/\s*3)\b/i, factor: 2 / 3, label: "2/3" },
      { regex: /\b(?:sepertiga(?:nya)?|satu\s+pertiga(?:nya)?|1\s*\/\s*3)\b/i, factor: 1 / 3, label: "1/3" },
      { regex: /\b(?:empat\s+perlima(?:nya)?|4\s*\/\s*5)\b/i, factor: 4 / 5, label: "4/5" },
      { regex: /\b(?:tiga\s+perlima(?:nya)?|3\s*\/\s*5)\b/i, factor: 3 / 5, label: "3/5" },
      { regex: /\b(?:dua\s+perlima(?:nya)?|2\s*\/\s*5)\b/i, factor: 2 / 5, label: "2/5" },
      { regex: /\b(?:seperlima(?:nya)?|satu\s+perlima(?:nya)?|1\s*\/\s*5)\b/i, factor: 1 / 5, label: "1/5" },
      { regex: /\b(?:tujuh\s+perdelapan(?:nya)?|7\s*\/\s*8)\b/i, factor: 7 / 8, label: "7/8" },
      { regex: /\b(?:lima\s+perdelapan(?:nya)?|5\s*\/\s*8)\b/i, factor: 5 / 8, label: "5/8" },
      { regex: /\b(?:tiga\s+perdelapan(?:nya)?|3\s*\/\s*8)\b/i, factor: 3 / 8, label: "3/8" },
      { regex: /\b(?:seperdelapan(?:nya)?|satu\s+perdelapan(?:nya)?|1\s*\/\s*8)\b/i, factor: 1 / 8, label: "1/8" },
    ];
    for (const wf of wordFractions) {
      if (wf.regex.test(withoutPi)) {
        return { factor: wf.factor, label: wf.label };
      }
    }

    const genericFrac = withoutPi.match(
      /(?:diisi|berisi|terisi|sebanyak|hingga|sampai)\s+(?:air\s+)?(?:hingga\s+|sampai\s+)?(\d+)\s*\/\s*(\d+)\b/i
    );
    if (genericFrac) {
      const n = parseFloat(genericFrac[1]);
      const d = parseFloat(genericFrac[2]);
      if (n > 0 && d > 0 && n <= d) {
        return { factor: n / d, label: `${n}/${d}` };
      }
    }

    const pctFill = withoutPi.match(
      /(?:diisi|berisi|terisi|sebanyak|hingga|sampai)\s+(?:air\s+)?(?:hingga\s+|sampai\s+)?(\d+(?:[.,]\d+)?)\s*%/i
    );
    if (pctFill) {
      const pct = parseFloat(pctFill[1].replace(",", "."));
      if (pct > 0 && pct <= 100) {
        return { factor: pct / 100, label: `${pct}%` };
      }
    }

    return { factor: 1, label: "" };
  };

  // Helper: convert computed volume in inputUnit^3 to requested target unit (liter, ml, cm³, dm³, m³)
  const formatVolumeWithTargetUnit = (
    volInInputUnit: number,
    inputUnitRaw: string,
    src: string
  ): { display: string; unitLabel: string } => {
    const inputUnit = inputUnitRaw === "meter" ? "m" : inputUnitRaw || "cm";
    // Convert to cm³
    let volCm3 = volInInputUnit;
    if (inputUnit === "mm") volCm3 = volInInputUnit / 1000;
    else if (inputUnit === "dm") volCm3 = volInInputUnit * 1000;
    else if (inputUnit === "m") volCm3 = volInInputUnit * 1_000_000;

    const fmt = (v: number) => {
      const rounded = Math.round(v * 10000) / 10000;
      return Number.isInteger(rounded) ? rounded.toString() : parseFloat(rounded.toFixed(4)).toString();
    };

    if (/(?:berapa(?:kah)?|dalam(?:\s+satuan)?|satuan)\s+liter\b|\bliter\s+volume\b/i.test(src)) {
      const liters = volCm3 / 1000;
      return { display: `${fmt(liters)} liter`, unitLabel: "liter" };
    }
    if (/(?:berapa(?:kah)?|dalam(?:\s+satuan)?|satuan)\s+(?:ml|mililiter)\b/i.test(src)) {
      return { display: `${fmt(volCm3)} ml`, unitLabel: "ml" };
    }
    if (/(?:berapa(?:kah)?|dalam(?:\s+satuan)?|satuan)\s+dm[³3\^]/i.test(src)) {
      const dm3 = volCm3 / 1000;
      return { display: `${fmt(dm3)} dm³`, unitLabel: "dm³" };
    }
    if (/(?:berapa(?:kah)?|dalam(?:\s+satuan)?|satuan)\s+m[³3\^]/i.test(src)) {
      const m3 = volCm3 / 1_000_000;
      return { display: `${fmt(m3)} m³`, unitLabel: "m³" };
    }
    if (/(?:berapa(?:kah)?|dalam(?:\s+satuan)?|satuan)\s+cm[³3\^]/i.test(src)) {
      return { display: `${fmt(volCm3)} cm³`, unitLabel: "cm³" };
    }

    const rounded = Math.round(volInInputUnit * 100) / 100;
    return { display: rounded.toString(), unitLabel: "" };
  };

  // Helper: select pi accurately based on explicit prompt hint or divisibility by 7
  const resolvePi = (r: number, src: string): number => {
    if (/(?:22\s*\/\s*7|\\frac\{22\}\{7\})/i.test(src)) return 22 / 7;
    if (/3[.,]14\b/.test(src)) return 3.14;
    return r % 7 === 0 ? 22 / 7 : Math.PI;
  };

  // Kubus (Volume — supports both "volume kubus..." and "Sebuah kubus memiliki panjang rusuk 5 cm. Berapa volumenya?")
  const volKubus =
    clean.includes("kubus") && /\bvolume(?:nya)?\b/i.test(clean) && !clean.includes("luas permukaan")
      ? clean.match(/(?:sisi|rusuk)(?:\s+(?:sepanjang|adalah|=|:))?\s+(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?/i)
      : null;
  if (volKubus && !isComplexVolumeStory) {
    const s = parseFloat(volKubus[1].replace(",", "."));
    const unit = (volKubus[2] || "").toLowerCase();
    const fill = extractFillMultiplier(clean);
    const rawVol = s * s * s * fill.factor;
    const formatted = formatVolumeWithTargetUnit(rawVol, unit, clean);
    const hasExplicitTargetUnit = Boolean(formatted.unitLabel);
    const normUnit = unit === "meter" ? "m" : unit;
    const displayAns =
      !hasExplicitTargetUnit && normUnit && /\bvolumenya\b/i.test(clean)
        ? `${formatted.display} ${normUnit}³`
        : formatted.display;
    return {
      answer: displayAns,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Volume kubus = ${fill.label ? `${fill.label} × ` : ""}${s}^3 = ${displayAns}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Luas Permukaan Kubus
  const lpKubus = clean.match(/luas\s+permukaan\s+kubus.*(?:sisi|rusuk)\s+(\d+(?:[.,]\d+)?)/i);
  if (lpKubus) {
    const s = parseFloat(lpKubus[1].replace(",", "."));
    const ans = 6 * s * s;
    return {
      answer: ans.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Luas permukaan kubus = 6 * s^2 = 6 * ${s}^2 = ${ans}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Balok (Volume — supports both "volume balok..." and "bak mandi berbentuk balok... berapa liter")
  const hasVolumeAsk = /\b(volume|liter|ml|mililiter|cm3|cm³|dm3|dm³|m3|m³)\b/i.test(clean);
  const volBalok = clean.match(
    /balok.*panjang\s+(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?.*lebar\s+(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?.*tinggi\s+(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|meter|m)?/i
  );
  if (volBalok && hasVolumeAsk && !clean.includes("luas permukaan") && !isComplexVolumeStory) {
    const p = parseFloat(volBalok[1].replace(",", "."));
    const uP = (volBalok[2] || "").toLowerCase();
    const l = parseFloat(volBalok[3].replace(",", "."));
    const uL = (volBalok[4] || uP).toLowerCase();
    const t = parseFloat(volBalok[5].replace(",", "."));
    const uT = (volBalok[6] || uP).toLowerCase();
    // Only solve directly if all three dimensions share the same unit (avoid mixed-unit bugs)
    if (uP === uL && uL === uT) {
      const fill = extractFillMultiplier(clean);
      const rawVol = p * l * t * fill.factor;
      const formatted = formatVolumeWithTargetUnit(rawVol, uP, clean);
      return {
        answer: formatted.display,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Volume balok = ${fill.label ? `${fill.label} × ` : ""}${p} × ${l} × ${t} = ${formatted.display}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Tabung (Volume)
  if (clean.includes("tabung") && clean.includes("volume") && !isComplexVolumeStory) {
    const radInfo = extractRadiusAndUnit(clean);
    const heightInfo = extractHeightAndUnit(clean);
    if (radInfo && heightInfo) {
      const uR = radInfo.unit || heightInfo.unit || "cm";
      const uT = heightInfo.unit || radInfo.unit || "cm";
      if (uR === uT) {
        const piVal = resolvePi(radInfo.r, clean);
        const fill = extractFillMultiplier(clean);
        const fullVol = piVal * radInfo.r * radInfo.r * heightInfo.t;
        const finalVol = fullVol * fill.factor;
        const formatted = formatVolumeWithTargetUnit(finalVol, uR, clean);
        const rNote = radInfo.fromDiameter ? `r = ${radInfo.rawVal}/2 = ${radInfo.r}` : `r = ${radInfo.r}`;
        return {
          answer: formatted.display,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Tabung (${rNote}, t = ${heightInfo.t}): V = ${fill.label ? `${fill.label} × ` : ""}π × ${radInfo.r}² × ${heightInfo.t} = ${formatted.display}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // Kerucut (Volume)
  if (clean.includes("kerucut") && clean.includes("volume") && !isComplexVolumeStory) {
    const radInfo = extractRadiusAndUnit(clean);
    const heightInfo = extractHeightAndUnit(clean);
    if (radInfo && heightInfo) {
      const uR = radInfo.unit || heightInfo.unit || "cm";
      const uT = heightInfo.unit || radInfo.unit || "cm";
      if (uR === uT) {
        const piVal = resolvePi(radInfo.r, clean);
        const fill = extractFillMultiplier(clean);
        const finalVol = (1 / 3) * piVal * radInfo.r * radInfo.r * heightInfo.t * fill.factor;
        const formatted = formatVolumeWithTargetUnit(finalVol, uR, clean);
        return {
          answer: formatted.display,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Volume kerucut = ${fill.label ? `${fill.label} × ` : ""}1/3 × π × ${radInfo.r}² × ${heightInfo.t} = ${formatted.display}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // Bola (Volume & Luas Permukaan)
  if (clean.includes("bola") && clean.includes("volume") && !isComplexVolumeStory) {
    const radInfo = extractRadiusAndUnit(clean);
    if (radInfo) {
      const piVal = resolvePi(radInfo.r, clean);
      const fill = extractFillMultiplier(clean);
      const finalVol = (4 / 3) * piVal * Math.pow(radInfo.r, 3) * fill.factor;
      const formatted = formatVolumeWithTargetUnit(finalVol, radInfo.unit || "cm", clean);
      return {
        answer: formatted.display,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Volume bola = ${fill.label ? `${fill.label} × ` : ""}4/3 × π × ${radInfo.r}³ = ${formatted.display}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  if (clean.includes("bola") && clean.includes("luas permukaan")) {
    const radInfo = extractRadiusAndUnit(clean);
    if (radInfo) {
      const piVal = resolvePi(radInfo.r, clean);
      const ans = Math.round(4 * piVal * radInfo.r * radInfo.r * 100) / 100;
      return {
        answer: ans.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Luas permukaan bola = 4 × π × ${radInfo.r}² = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  return null;
}

export function solveStatistics(text: string): MathResult | null {
  const clean = text.trim();

  // Round25: rata-rata sisa/gabungan dimodelkan tertimbang (total nilai),
  // bukan rata-rata daftar angka mentah. Pola tak lengkap -> tolak.
  const fmtAvg = (v: number) => Number.isInteger(v) ? String(v) : (Math.round(v * 100) / 100).toString().replace(".", ",");
  const sisa = clean.match(/(\d+)\s+(?:siswa|orang|anak)[^?]*?rata-rata[^\d]*(\d+(?:[.,]\d+)?)[^?]*?(\d+)\s+(?:siswa|orang|anak)[^?]*?rata-rata\s*(\d+(?:[.,]\d+)?)[^?]*?\b(?:dikeluarkan|keluar|pergi|pindah)\b/i)
    || clean.match(/rata-rata[^\d]*(\d+)\s+(?:siswa|orang|anak)[^?]*?(?:adalah|=)\s*(\d+(?:[.,]\d+)?)[^?]*?(\d+)\s+(?:siswa|orang|anak)[^?]*?rata-rata\s*(\d+(?:[.,]\d+)?)[^?]*?\b(?:dikeluarkan|keluar|pergi|pindah)\b/i);
  if (/\b(?:dikeluarkan|tersisa|sisanya)\b/i.test(clean) && /rata-rata/i.test(clean)) {
    if (!sisa) return null;
    const n = parseFloat(sisa[1]), avg = parseFloat(sisa[2].replace(",", "."));
    const m = parseFloat(sisa[3]), avgOut = parseFloat(sisa[4].replace(",", "."));
    if (!(n > m && m > 0)) return null;
    const rest = (n * avg - m * avgOut) / (n - m);
    return { answer: fmtAvg(rest), category: "MATEMATIKA", confidence: 0.98,
      explanation: `Total awal ${n} × ${avg} dikurangi ${m} × ${avgOut}, dibagi sisa ${n - m} = ${fmtAvg(rest)}.`,
      engine: "LOCAL", latencyMs: 0 };
  }
  const gabungan = clean.match(/(\d+)\s+(?:siswa|orang|anak)[^?]*?rata-rata\s*(\d+(?:[.,]\d+)?)[^?]*?(\d+)\s+(?:siswa|orang|anak)[^?]*?rata-rata\s*(\d+(?:[.,]\d+)?)[^?]*?rata-rata\s+gabungan/i);
  if (gabungan) {
    const n1 = parseFloat(gabungan[1]), a1 = parseFloat(gabungan[2].replace(",", "."));
    const n2 = parseFloat(gabungan[3]), a2 = parseFloat(gabungan[4].replace(",", "."));
    const comb = (n1 * a1 + n2 * a2) / (n1 + n2);
    return { answer: fmtAvg(comb), category: "MATEMATIKA", confidence: 0.98,
      explanation: `Rata-rata gabungan = (${n1} × ${a1} + ${n2} × ${a2}) / ${n1 + n2} = ${fmtAvg(comb)}.`,
      engine: "LOCAL", latencyMs: 0 };
  }
  // Round26: rata-rata tambah data dimodelkan tertimbang eksak desimal,
  // bukan diserahkan ke eksternal yang membulatkan kasar (16 vs 16,43).
  const tambah = clean.match(/rata-rata\s+(\d+)\s+(?:bilangan|angka|data|nilai|siswa|orang)[^?]*?(?:adalah|=)\s*(\d+(?:[.,]\d+)?)[^?]*?(?:satu|1|sebuah|seorang)\s+(?:bilangan|angka|data|nilai|siswa)?\s*(\d+(?:[.,]\d+)?)\s+(?:ditambahkan|ditambah|masuk|bergabung)/i)
    || clean.match(/(\d+)\s+(?:bilangan|angka|data|nilai|siswa|orang)[^?]*?rata-rata(?:nya)?\s*(?:adalah|=)?\s*(\d+(?:[.,]\d+)?)[^?]*?(?:ditambahkan|ditambah)\s+(?:satu|1|sebuah)?\s*(?:bilangan|angka|data|nilai)?\s*(\d+(?:[.,]\d+)?)/i);
  if (/rata-rata/i.test(clean) && /\b(?:ditambahkan|ditambah)\b/i.test(clean) && !/gabungan/i.test(clean)) {
    if (!tambah) return null;
    const n = parseFloat(tambah[1]), avg = parseFloat(tambah[2].replace(",", ".")), x = parseFloat(tambah[3].replace(",", "."));
    if (!(n > 0)) return null;
    const baru = (n * avg + x) / (n + 1);
    return { answer: fmtAvg(baru), category: "MATEMATIKA", confidence: 0.98,
      explanation: `Total awal ${n} × ${avg} = ${n * avg}, ditambah ${x} menjadi ${n * avg + x}, dibagi ${n + 1} = ${fmtAvg(baru)}.`,
      engine: "LOCAL", latencyMs: 0 };
  }
  // Decimal-comma list ambiguity: "median dari 1,5, 2,5, 3,5" cannot be
  // parsed safely as comma-separated items; escalate instead of guessing.
  if (/\b(?:median|nilai\s+tengah)(?:nya)?\b/i.test(clean) && /\d,\d/.test(clean) && !clean.includes(";")) return null;

  // Delegate unambiguous basic list statistics (mean/median/modus/range, including ", dan") to shared/math
  const sharedBasicStats = solveSharedBasicStatistics(clean);
  if (sharedBasicStats) {
    return {
      answer: sharedBasicStats.answer,
      category: sharedBasicStats.category,
      confidence: 1,
      explanation: sharedBasicStats.explanation,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Guard: Speed, combined/weighted averages, given target mean ("adalah 80"), unknowns (x, y), frequency tables, or story units
  if (
    /\b(?:kecepatan(?:\s+rata-rata)?|km\/jam|total\s+jarak|jarak\s+yang\s+ditempuh|rata-ratanya\s+(?:menjadi|adalah|=|sebesar|naik|turun)|gabungan|ditambah\s+\d+\s+(?:siswa|orang|anak|nilai)|menjadi\s+\d+|nilai\s+(?:siswa|orang|anak)\s+(?:baru|tersebut|ke-\d+)|(?:siswa|orang|anak|kotak|karung|paket|benda)\s+(?:adalah(?!\s+\d+(?:[.,]\d+)?\s*,)|seberat|berbobot)|frekuensi|tabel|diganti|tertulis|hilang|disisipkan|diambil|dikeluarkan|tersisa|sisanya)\b/i.test(
      clean
    ) ||
    /\b(?:rata-rata|mean|median|modus|jangkauan)\b[^.?]{0,60}\b(?:adalah|sama\s+dengan|=|sebesar)\s*\d+/i.test(clean) ||
    /\b[a-z]\b/i.test(clean.replace(/\b(?:rata-rata|mean|median|modus|jangkauan|range|dari|data|angka|bilangan|nilai|ujian|seorang|siswa|murid|adalah|berapakah|berapa|tentukan|hitunglah|carilah|dan|nya)\b/gi, ""))
  ) {
    return null;
  }

  if (/\b(?:rata-rata|mean)(?:nya)?\b/i.test(clean)) {
    const afterPart = clean.replace(/.*?\b(?:rata-rata|mean)(?:nya)?\b/i, "");
    const beforePart = clean.replace(/\b(?:rata-rata|mean)(?:nya)?\b[\s\S]*/i, "");
    const afterMatches = afterPart.match(/\b\d+(?:[.,]\d+)?\b/g);
    const beforeMatches = beforePart.match(/\b\d+(?:[.,]\d+)?\b/g);
    const rawMatches =
      afterMatches && afterMatches.length >= 2
        ? afterMatches
        : beforeMatches && beforeMatches.length >= 2 && !/\b(?:ke-\d+|pertama|kedua|ketiga|keempat|kelima)\b/i.test(beforePart)
        ? beforeMatches
        : null;
    const matchContext = afterMatches && afterMatches.length >= 2 ? afterPart : beforePart;
    if (rawMatches && rawMatches.length >= 2) {
      let nums = rawMatches.map((n) => parseFloat(n.replace(",", "."))).filter((n) => !isNaN(n));
      // Only slice first number if question explicitly says "dari N angka: ..." or "N buah data:"
      if (nums.length > 2 && /(?:dari\s+\d+\s+(?:angka|data|bilangan)|sebanyak\s+\d+)/i.test(matchContext) && nums[0] === nums.length - 1) {
        nums = nums.slice(1);
      }
      const sum = nums.reduce((acc, v) => acc + v, 0);
      const avg = sum / nums.length;
      const formatted = Number.isInteger(avg) ? avg.toString() : (Math.round(avg * 100) / 100).toString();
      return {
        answer: formatted,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Rata-rata = (${nums.join(" + ")}) / ${nums.length} = ${formatted}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const medianMatch = clean.match(/median\s+(?:dari\s+)?(?:data\s+)?([\d\s,]+)/i);
  if (medianMatch) {
    const nums = medianMatch[1]
      .split(/[\s,]+/)
      .filter((s) => s.length > 0)
      .map(Number)
      .filter((n) => !isNaN(n))
      .sort((a, b) => a - b);
    if (nums.length >= 2) {
      const mid = Math.floor(nums.length / 2);
      const median = nums.length % 2 !== 0 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
      return {
        answer: median.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Median = ${median}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Modus (nilai paling sering muncul)
  const modusMatch = clean.match(/modus\s+(?:dari\s+)?(?:data\s+)?([\d\s,]+)/i);
  if (modusMatch) {
    const nums = modusMatch[1]
      .split(/[\s,]+/)
      .filter((s) => s.length > 0)
      .map(Number)
      .filter((n) => !isNaN(n));
    if (nums.length >= 2) {
      const freq: Record<number, number> = {};
      let maxCount = 0;
      let modusNum = nums[0];
      for (const n of nums) {
        freq[n] = (freq[n] || 0) + 1;
        if (freq[n] > maxCount) {
          maxCount = freq[n];
          modusNum = n;
        }
      }
      return {
        answer: modusNum.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Modus = ${modusNum} (muncul sebanyak ${maxCount} kali)`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Jangkauan / Range (Max - Min)
  const rangeMatch = clean.match(/(?:jangkauan|range)\s+(?:dari\s+)?(?:data\s+)?([\d\s,]+)/i);
  if (rangeMatch) {
    const nums = rangeMatch[1]
      .split(/[\s,]+/)
      .filter((s) => s.length > 0)
      .map(Number)
      .filter((n) => !isNaN(n));
    if (nums.length >= 2) {
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      const r = max - min;
      return {
        answer: r.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Jangkauan (Range) = Nilai Maksimum - Nilai Minimum = ${max} - ${min} = ${r}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Frekuensi Harapan: Fh = n * P(A)
  const fhDadu = clean.match(/frekuensi\s+harapan.*?(\d+)\s*kali/i);
  if (fhDadu) {
    const n = parseInt(fhDadu[1], 10);
    let p = 1 / 6;
    let label = "mata dadu tertentu";
    if (clean.includes("genap") || clean.includes("ganjil") || clean.includes("prima")) {
      p = 1 / 2;
      label = "mata genap/ganjil/prima (P = 1/2)";
    } else if (clean.includes("koin") || clean.includes("gambar") || clean.includes("angka")) {
      p = 1 / 2;
      label = "sisi koin (P = 1/2)";
    }
    const ans = Math.round(n * p);
    return {
      answer: ans.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Frekuensi Harapan = n * P = ${n} * ${p === 0.5 ? "1/2" : "1/6"} = ${ans}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

export function extractLinearEquationExpression(input: string): string | null {
  if (!input || typeof input !== "string" || !input.includes("=")) {
    return null;
  }

  let cleaned = input.replace(/\\\(|\\\)/g, "").trim();

  // Strip leading question/declaration prefixes before equation
  cleaned = cleaned.replace(
    /^(?:diketahui\s+(?:persamaan\s+)?|persamaan\s+|jika\s+|tentukan\s+(?:nilai\s+)?[a-zA-Z]\s+(?:jika\s+|dari\s+)?|hitunglah\s+(?:nilai\s+)?[a-zA-Z]\s+(?:jika\s+|dari\s+)?|nilai\s+[a-zA-Z]\s+dari\s+)/i,
    ""
  ).trim();

  // Trailing question patterns after the equation:
  // e.g. "Berapakah x?", "Berapa x?", "Nilai x?", "Nilai x adalah berapa?", "Berapakah nilai x?",
  // "Tentukan x", "Tentukan nilai x", "berapa nilai x", "nilai x berapa"
  const suffixRegex = /[.,;]?\s*(?:maka\s+)?(?:(?:berapakah|berapa)\s+(?:nilai\s+)?[a-zA-Z]|(?:tentukan|carilah|hitung(?:lah)?)\s+(?:nilai\s+)?[a-zA-Z]|nilai\s+[a-zA-Z](?:\s+(?:adalah\s+)?berapa(?:kah)?)?|adalah\s+berapa(?:kah)?)[\\s\.\?]*$/i;

  let candidate = cleaned.replace(suffixRegex, "").trim();
  // Strip trailing question mark or periods if left over
  candidate = candidate.replace(/[\?\s\.]+$/, "").trim();

  if (!candidate.includes("=")) return null;

  const parts = candidate.split("=");
  if (parts.length !== 2) return null;

  const left = parts[0].trim();
  const right = parts[1].trim();

  // Both sides must be non-empty and contain valid mathematical characters
  const validSideRegex = /^[\d\s\+\-\*\/\(\)\,\.a-zA-Z]+$/;
  if (!validSideRegex.test(left) || !validSideRegex.test(right)) {
    return null;
  }

  // Must contain at least one single-letter variable on at least one side
  const hasVar = /(?:^|[^a-zA-Z])([a-zA-Z])(?=[^a-zA-Z]|$)/.test(candidate);
  if (!hasVar) {
    return null;
  }

  // Must not be quadratic or higher power
  if (candidate.includes("^2") || candidate.includes("²")) {
    return null;
  }

  return `${left} = ${right}`;
}

function parseLinearExpression(expr: string, varName: string): { coeff: number; constant: number } | null {
  let s = expr
    .toLowerCase()
    .replace(/(\d+),(\d+)/g, "$1.$2")
    .replace(/\s+/g, "")
    .replace(new RegExp(`(\\d|\\))(${varName})`, "g"), "$1*$2")
    .replace(/(\d|\))\(/g, "$1*(")
    .replace(/\)\(/g, ")*(");

  if (!/^[0-9a-z+\-*/().]+$/.test(s)) return null;
  const tokens = s.match(/\d+(?:\.\d+)?|[a-z]+|[+\-*/()]/g);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  type Lin = { coeff: number; constant: number };

  const parseExpr = (): Lin => parseAddSub();

  const parsePrimary = (): Lin => {
    if (pos >= tokens.length) throw new Error("EOF");
    const tok = tokens[pos++];
    if (tok === "(") {
      const inner = parseExpr();
      if (pos >= tokens.length || tokens[pos++] !== ")") throw new Error("Paren");
      return inner;
    }
    if (tok === "-") {
      const inner = parsePrimary();
      return { coeff: -inner.coeff, constant: -inner.constant };
    }
    if (tok === "+") {
      return parsePrimary();
    }
    if (tok === varName) {
      return { coeff: 1, constant: 0 };
    }
    const num = parseFloat(tok);
    if (!isNaN(num)) {
      return { coeff: 0, constant: num };
    }
    throw new Error("Bad token: " + tok);
  };

  const parseMulDiv = (): Lin => {
    let left = parsePrimary();
    while (pos < tokens.length && (tokens[pos] === "*" || tokens[pos] === "/")) {
      const op = tokens[pos++];
      const right = parsePrimary();
      if (op === "*") {
        if (left.coeff !== 0 && right.coeff !== 0) throw new Error("Non-linear");
        if (left.coeff === 0) {
          left = { coeff: left.constant * right.coeff, constant: left.constant * right.constant };
        } else {
          left = { coeff: left.coeff * right.constant, constant: left.constant * right.constant };
        }
      } else {
        if (right.coeff !== 0 || right.constant === 0) throw new Error("Invalid div");
        left = { coeff: left.coeff / right.constant, constant: left.constant / right.constant };
      }
    }
    return left;
  };

  const parseAddSub = (): Lin => {
    let left = parseMulDiv();
    while (pos < tokens.length && (tokens[pos] === "+" || tokens[pos] === "-")) {
      const op = tokens[pos++];
      const right = parseMulDiv();
      if (op === "+") {
        left = { coeff: left.coeff + right.coeff, constant: left.constant + right.constant };
      } else {
        left = { coeff: left.coeff - right.coeff, constant: left.constant - right.constant };
      }
    }
    return left;
  };

  try {
    const out = parseExpr();
    if (pos !== tokens.length) return null;
    return out;
  } catch {
    return null;
  }
}

function solveOneVarEquationString(eqStr: string): { varName: string; valueNum: number; answerStr: string } | null {
  const cleanEq = eqStr.trim();
  const distinctVars = Array.from(new Set((cleanEq.match(/[a-zA-Z]+/g) || []).map((v) => v.toLowerCase())));
  if (distinctVars.length !== 1 || distinctVars[0].length !== 1) return null;

  const sides = cleanEq.split("=");
  if (sides.length !== 2) return null;
  const varName = distinctVars[0];
  const left = parseLinearExpression(sides[0], varName);
  const right = parseLinearExpression(sides[1], varName);
  if (!left || !right) return null;

  const A = left.coeff - right.coeff;
  const B = right.constant - left.constant;
  if (A === 0 || isNaN(A) || isNaN(B)) return null;

  let ansStr = "";
  if (Number.isInteger(A) && Number.isInteger(B)) {
    ansStr = new Fraction(BigInt(B), BigInt(A)).toString();
  } else {
    const val = B / A;
    ansStr = Number.isInteger(val) ? String(val) : String(Math.round(val * 1000000) / 1000000);
  }
  return { varName, valueNum: B / A, answerStr: ansStr };
}

export function solveSequentialNumberPuzzle(text: string): MathResult | null {
  const hit = solveSharedSequentialNumberPuzzle(text);
  if (!hit) return null;
  return {
    answer: hit.answer,
    category: hit.category,
    confidence: 1,
    explanation: hit.explanation,
    engine: "LOCAL",
    latencyMs: 0,
    isFraction: hit.answer.includes("/"),
  };
}

export function solveAlgebra(text: string): MathResult | null {
  const clean = text.replace(/\\\(|\\\)/g, "").trim();

  // Quadratic equation & Vieta root queries (sum, product, difference, discriminant, roots)
  if (clean.includes("^2") || clean.includes("²")) {
    const quadRes = solveQuadraticQuery(text);
    if (quadRes) return quadRes;
    return null;
  }

  // 2-variable linear system (SPLDV): e.g. "Jika x + y = 14 dan x - y = 4, berapakah nilai x * y?"
  const equalsCount = (clean.match(/=/g) || []).length;
  if (equalsCount === 2) {
    const sysMatch = clean.match(
      /^(?:jika|diketahui)\s+([^,;]+?=[^,;]+?)\s+(?:dan|,|;)\s+([^,;]+?=[^,;]+?)\s*(?:,|;|maka)\s*(?:berapakah|berapa|tentukan|hitung(?:lah)?)?\s*(?:nilai\s+)?(?:dari\s+)?([0-9a-zA-Z+\-*/^().\s]+)\??$/i
    );
    if (sysMatch) {
      const eq1Str = sysMatch[1].trim();
      const eq2Str = sysMatch[2].trim();
      const targetExprRaw = sysMatch[3].trim();
      const allVars = Array.from(
        new Set(((eq1Str + " " + eq2Str).match(/[a-zA-Z]+/g) || []).map((v) => v.toLowerCase()))
      ).filter((v) => v.length === 1);
      if (allVars.length === 2) {
        const [v1, v2] = allVars;
        const parseTwoVarSide = (side: string): { c1: number; c2: number; k: number } | null => {
          const asV1Zero = parseLinearExpression(side.replace(new RegExp(`\\b${v2}\\b`, "gi"), "0"), v1);
          const asV2Zero = parseLinearExpression(side.replace(new RegExp(`\\b${v1}\\b`, "gi"), "0"), v2);
          if (!asV1Zero || !asV2Zero) return null;
          return { c1: asV1Zero.coeff, c2: asV2Zero.coeff, k: asV1Zero.constant };
        };
        const parseTwoVarEq = (eq: string): { a: number; b: number; c: number } | null => {
          const parts = eq.split("=");
          if (parts.length !== 2) return null;
          const L = parseTwoVarSide(parts[0]);
          const R = parseTwoVarSide(parts[1]);
          if (!L || !R) return null;
          return { a: L.c1 - R.c1, b: L.c2 - R.c2, c: R.k - L.k };
        };
        const e1 = parseTwoVarEq(eq1Str);
        const e2 = parseTwoVarEq(eq2Str);
        if (e1 && e2) {
          const det = e1.a * e2.b - e2.a * e1.b;
          if (det !== 0) {
            const detX = e1.c * e2.b - e2.c * e1.b;
            const detY = e1.a * e2.c - e2.a * e1.c;
            if (Number.isInteger(det) && Number.isInteger(detX) && Number.isInteger(detY)) {
              const fracX = new Fraction(BigInt(detX), BigInt(det));
              const fracY = new Fraction(BigInt(detY), BigInt(det));
              const substituted = targetExprRaw
                .toLowerCase()
                .replace(/(\d|\))\s*([a-z])/g, "$1 * $2")
                .replace(new RegExp(`\\b${v1}\\s*${v2}\\b`, "g"), `${v1} * ${v2}`)
                .replace(new RegExp(`\\b${v1}\\b`, "g"), `(${fracX.toString()})`)
                .replace(new RegExp(`\\b${v2}\\b`, "g"), `(${fracY.toString()})`);
              try {
                const resFrac = evaluateArithmeticToFraction(substituted);
                if (resFrac !== null) {
                  return {
                    answer: resFrac.toString(),
                    category: "MATEMATIKA",
                    confidence: 1,
                    explanation: `Dari sistem persamaan diperoleh ${v1} = ${fracX.toString()}, ${v2} = ${fracY.toString()}, sehingga ${targetExprRaw} = ${resFrac.toString()}.`,
                    engine: "LOCAL",
                    latencyMs: 0,
                  };
                }
              } catch {
                // Fall through
              }
            }
          }
        }
      }
    }
    return null;
  }
  if (equalsCount > 2) return null;

  // Derived 1-variable linear query: e.g. "Jika 2x + 1 = 7, berapa nilai 3x - 2?"
  if (equalsCount === 1) {
    const derivedMatch = clean.match(
      /^(?:jika|diketahui)\s+([^,;]+?=[^,;]+?)\s*(?:,|;|maka)\s*(?:berapa(?:kah)?|tentukan|hitung(?:lah)?)?\s*(?:nilai\s+)?(?:dari\s+)?([0-9a-zA-Z+\-*/^().\s]+)\??$/i
    );
    if (derivedMatch) {
      const eqPart = derivedMatch[1].trim();
      const targetExprRaw = derivedMatch[2].trim();
      const solvedEq = solveOneVarEquationString(eqPart);
      if (solvedEq) {
        const targetVars = Array.from(new Set((targetExprRaw.match(/[a-zA-Z]+/g) || []).map((v) => v.toLowerCase())));
        if (targetVars.length === 1 && targetVars[0] === solvedEq.varName) {
          const substituted = targetExprRaw
            .toLowerCase()
            .replace(/(\d|\))\s*([a-z])/g, "$1 * $2")
            .replace(new RegExp(`\\b${solvedEq.varName}\\b`, "g"), `(${solvedEq.answerStr})`);
          try {
            const valFrac = evaluateArithmeticToFraction(substituted);
            if (valFrac !== null) {
              const ans = valFrac.toString();
              return {
                answer: ans,
                category: "MATEMATIKA",
                confidence: 1,
                explanation: `Dari ${eqPart} diperoleh ${solvedEq.varName} = ${solvedEq.answerStr}. Maka ${targetExprRaw} = ${ans}.`,
                engine: "LOCAL",
                latencyMs: 0,
              };
            }
          } catch {
            // Fall through
          }
        }
      }
      return null;
    }
  }

  // General Linear Equation solver (now supports parentheses like "3(x - 2) = 12"):
  const eqExtracted = clean
    .replace(/^(?:jika\s+|tentukan\s+(?:nilai\s+[a-z]\s+dari\s+)?|selesaikan\s+(?:persamaan\s+)?|nilai\s+[a-z]\s+dari\s+|persamaan\s+)/i, "")
    .replace(/(?:,\s*berapakah\s+(?:nilai\s+)?[a-z]\??|\s+adalah.*|\?+)$/i, "")
    .trim();

  if (eqExtracted.includes("=") && !eqExtracted.includes("^2") && !eqExtracted.includes("²")) {
    const solved = solveOneVarEquationString(eqExtracted);
    if (solved) {
      return {
        answer: solved.answerStr,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Penyelesaian ${eqExtracted} adalah ${solved.varName} = ${solved.answerStr}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const extractedEq = extractLinearEquationExpression(text);
  if (extractedEq) {
    const solved = solveOneVarEquationString(extractedEq);
    if (solved) {
      return {
        answer: solved.answerStr,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Penyelesaian ${extractedEq} adalah ${solved.varName} = ${solved.answerStr}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  return null;
}

export function solveTrigonometryStandalone(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  // Kuadran rules query (contoh: "pada kuadran berapakah nilai sinus positif dan cosinus negatif")
  if (clean.includes("kuadran")) {
    if ((clean.includes("sinus positif") || clean.includes("sin positif")) && (clean.includes("cosinus negatif") || clean.includes("cos negatif"))) {
      return {
        answer: "Kuadran II (90° - 180°)",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Pada Kuadran II (90° sampai 180°), hanya fungsi Sinus (dan Cosecan) yang bernilai positif, sedangkan Cosinus dan Tangen bernilai negatif.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if ((clean.includes("tangen positif") || clean.includes("tan positif")) && (clean.includes("sinus negatif") || clean.includes("sin negatif") || clean.includes("cosinus negatif"))) {
      return {
        answer: "Kuadran III (180° - 270°)",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Pada Kuadran III (180° sampai 270°), hanya fungsi Tangen (dan Cotangen) yang bernilai positif, sedangkan Sinus dan Cosinus bernilai negatif.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if ((clean.includes("cosinus positif") || clean.includes("cos positif")) && (clean.includes("sinus negatif") || clean.includes("sin negatif") || clean.includes("tangen negatif"))) {
      return {
        answer: "Kuadran IV (270° - 360°)",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Pada Kuadran IV (270° sampai 360°), hanya fungsi Cosinus (dan Secan) yang bernilai positif, sedangkan Sinus dan Tangen bernilai negatif.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (clean.includes("semua positif") || (clean.includes("sin") && clean.includes("cos") && clean.includes("positif") && clean.includes("i "))) {
      return {
        answer: "Kuadran I (0° - 90°)",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Pada Kuadran I (0° sampai 90°), semua fungsi trigonometri (Sinus, Cosinus, dan Tangen) bernilai positif.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const cleanAngle = clean
    .replace(/\\\(|\\\)|\\\[|\\\]/g, " ")
    .replace(/\\(sin|cos|tan)\b/gi, "$1")
    .replace(/\^\s*\{\s*\\?(?:circ|degree)\s*\}|\^\s*\\(?:circ|degree)\b|\\(?:circ|degree)\b/gi, "")
    .replace(/derajat|°|deg/g, "")
    .trim();
  const trigCount = (cleanAngle.match(/\b(sin|cos|tan)\b/gi) || []).length;
  const trigMatch = cleanAngle.match(/\b(sin|cos|tan)\s*\(?\s*(-?\d+)\s*\)?/i);
  const remainderAfterTrig = trigMatch
    ? cleanAngle.replace(trigMatch[0], "").trim()
    : cleanAngle;
  const hasExternalArithmetic = /[+\-*/^×÷=]|\d/.test(remainderAfterTrig);
  if (trigMatch && trigCount === 1 && !hasExternalArithmetic) {
    const fn = trigMatch[1].toLowerCase();
    let angle = parseInt(trigMatch[2], 10) % 360;
    if (angle < 0) angle += 360;

    const trigTable: Record<string, Record<number, string>> = {
      sin: {
        0: "0",
        30: "1/2",
        45: "1/2 √2",
        60: "1/2 √3",
        90: "1",
        120: "1/2 √3",
        135: "1/2 √2",
        150: "1/2",
        180: "0",
        210: "-1/2",
        225: "-1/2 √2",
        240: "-1/2 √3",
        270: "-1",
        300: "-1/2 √3",
        315: "-1/2 √2",
        330: "-1/2",
        360: "0",
      },
      cos: {
        0: "1",
        30: "1/2 √3",
        45: "1/2 √2",
        60: "1/2",
        90: "0",
        120: "-1/2",
        135: "-1/2 √2",
        150: "-1/2 √3",
        180: "-1",
        210: "-1/2 √3",
        225: "-1/2 √2",
        240: "-1/2",
        270: "0",
        300: "1/2",
        315: "1/2 √2",
        330: "1/2 √3",
        360: "1",
      },
      tan: {
        0: "0",
        30: "1/3 √3",
        45: "1",
        60: "√3",
        90: "Tak terdefinisi",
        120: "-√3",
        135: "-1",
        150: "-1/3 √3",
        180: "0",
        210: "1/3 √3",
        225: "1",
        240: "√3",
        270: "Tak terdefinisi",
        300: "-√3",
        315: "-1",
        330: "-1/3 √3",
        360: "0",
      },
    };

    if (trigTable[fn] && trigTable[fn][angle] !== undefined) {
      const ans = trigTable[fn][angle];
      return {
        answer: ans,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `${fn}(${angle}°) = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }
  return null;
}
