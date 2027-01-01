import { enforceRequestedTargetUnit, convertUnitValue } from './questionTargetGuard';

function normalizeMatchUnit(u: string): string {
  const s = (u || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!s) return '';
  if (s === 'cm2' || s === 'cm persegi' || s === 'sentimeter persegi') return 'cm²';
  if (s === 'm2' || s === 'm persegi' || s === 'meter persegi') return 'm²';
  if (s === 'dm2' || s === 'dm persegi') return 'dm²';
  if (s === 'mm2' || s === 'mm persegi') return 'mm²';
  if (s === 'km2' || s === 'km persegi') return 'km²';
  if (s === 'cm3' || s === 'cm kubik' || s === 'cc') return 'cm³';
  if (s === 'dm3' || s === 'dm kubik' || s === 'l' || s === 'liter') return 'liter';
  if (s === 'm3' || s === 'm kubik' || s === 'meter kubik') return 'm³';
  if (s === 'meter') return 'm';
  if (s === 'kilometer') return 'km';
  if (s === 'sentimeter' || s === 'centimeter') return 'cm';
  if (s === 'kilogram') return 'kg';
  if (s === 'gr' || s === 'g') return 'gram';
  if (s === 'persen') return '%';
  if (s === 'rp' || s === 'rupiah') return 'rp';
  if (s === 'celcius' || s === 'celsius' || s === 'derajat celcius' || s === 'derajat celsius') return '°c';
  if (s === 'fahrenheit' || s === 'derajat fahrenheit') return '°f';
  if (s === 'reamur' || s === 'derajat reamur') return '°r';
  if (s === 'kelvin') return 'k';
  if (s === 'derajat' || s === '°') return '°';
  return s;
}

function parseScalarWithUnit(raw: string): {
  value: number;
  unit: string;
  isPercent: boolean;
  isCurrency: boolean;
} | null {
  const clean = (raw || '').trim().replace(/[.;,\s]+$/g, '');
  if (!clean || clean.length > 48) return null;

  // Currency: "Rp 80.000", "Rp80000"
  const rpMatch = clean.match(/^rp\.?\s*(-?\d{1,3}(?:\.\d{3})+|-?\d+(?:[.,]\d+)?)$/i);
  if (rpMatch) {
    const rawNum = rpMatch[1];
    const num = /^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(rawNum)
      ? parseFloat(rawNum.replace(/\./g, '').replace(',', '.'))
      : parseFloat(rawNum.replace(',', '.'));
    if (!Number.isFinite(num)) return null;
    return { value: num, unit: 'rp', isPercent: false, isCurrency: true };
  }

  // Pure fraction: "3/4"
  const fracMatch = clean.match(/^(-?\d+)\s*\/\s*(\d+)(?:\s*([a-zA-Z°%²³]+))?$/);
  if (fracMatch) {
    const num = parseInt(fracMatch[1], 10);
    const den = parseInt(fracMatch[2], 10);
    if (den === 0) return null;
    const unit = normalizeMatchUnit(fracMatch[3] || '');
    return { value: num / den, unit, isPercent: unit === '%', isCurrency: false };
  }

  // Number + optional unit: "40 cm", "2,5 m²", "25%", "36 km/jam", "100.000"
  const m = clean.match(
    /^(-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:[.,]\d+)?)\s*([a-zA-Z°%²³][a-zA-Z0-9°/%²³\s]{0,18})?$/
  );
  if (!m) return null;
  const rawNum = m[1];
  const val = /^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(rawNum)
    ? parseFloat(rawNum.replace(/\./g, '').replace(',', '.'))
    : parseFloat(rawNum.replace(',', '.'));
  if (!Number.isFinite(val)) return null;

  const unit = normalizeMatchUnit(m[2] || '');
  return {
    value: val,
    unit,
    isPercent: unit === '%',
    isCurrency: unit === 'rp',
  };
}

export function matchMathAnswerToOptions(
  rawAnswer: string,
  options: Record<string, string>,
  questionWithoutOptions: string
): { optionKey: string; optionVal: string; answer: string } | null {
  const entries = Object.entries(options);
  if (entries.length < 2) return null;

  const targetAnswer = enforceRequestedTargetUnit(rawAnswer, questionWithoutOptions).answer;
  const ansNormStr = targetAnswer.trim().toLowerCase().replace(/\s+/g, ' ');
  const ansParsed = parseScalarWithUnit(targetAnswer);

  const matches: Array<[string, string]> = [];
  for (const [k, v] of entries) {
    const optClean = v.trim();
    const optNormStr = optClean.toLowerCase().replace(/\s+/g, ' ');
    if (optNormStr === ansNormStr) {
      matches.push([k, optClean]);
      continue;
    }

    if (!ansParsed) continue;
    const optParsed = parseScalarWithUnit(optClean);
    if (!optParsed) continue;

    if (ansParsed.isPercent !== optParsed.isPercent) continue;

    if (ansParsed.unit && optParsed.unit) {
      if (ansParsed.unit === optParsed.unit) {
        if (Math.abs(ansParsed.value - optParsed.value) <= 1e-6) {
          matches.push([k, optClean]);
        }
      } else {
        const conv = convertUnitValue(ansParsed.value, ansParsed.unit, optParsed.unit);
        if (conv && Math.abs(conv.value - optParsed.value) <= 1e-4) {
          matches.push([k, optClean]);
        }
      }
    } else if (ansParsed.isCurrency && !optParsed.unit) {
      if (Math.abs(ansParsed.value - optParsed.value) <= 1e-6) {
        matches.push([k, optClean]);
      }
    } else if (ansParsed.unit && !optParsed.unit && !ansParsed.isPercent) {
      if (Math.abs(ansParsed.value - optParsed.value) <= 1e-6) {
        matches.push([k, optClean]);
      }
    } else if (!ansParsed.unit && !optParsed.unit) {
      if (Math.abs(ansParsed.value - optParsed.value) <= 1e-6) {
        matches.push([k, optClean]);
      }
    }
  }

  // Strict unambiguous gate: only accept if EXACTLY ONE option matches
  if (matches.length !== 1) return null;
  const [matchedKey, matchedVal] = matches[0];
  return {
    optionKey: matchedKey,
    optionVal: matchedVal,
    answer: `${matchedKey}. ${matchedVal}`,
  };
}
