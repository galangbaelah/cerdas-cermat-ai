/**
 * Target-Question & Requested-Unit Guard
 * Location: shared/math/targetUnits.ts
 *
 * Ensures deterministic solvers and LLMs strictly respect what the question asks
 * ("apa yang ditanya & satuannya"):
 * - Extracts the explicitly requested target unit from interrogative clauses
 *   (e.g., "berapa hari", "dalam satuan m/s", "ke cm", "= ... liter").
 * - Automatically converts compatible dimension mismatches (e.g., if question asks
 *   "berapa hari" and engine returned "144 jam", converts deterministically to "6 hari").
 * - Attaches missing requested measurement units to bare numeric answers.
 */

export type UnitDimension =
  | 'TIME'
  | 'LENGTH'
  | 'MASS'
  | 'VOLUME'
  | 'AREA'
  | 'SPEED'
  | 'TEMP'
  | 'CURRENCY'
  | 'PERCENT'
  | 'PHYSICS';

export interface RequestedUnitSpec {
  unit: string;
  dimension: UnitDimension;
  factorToBase?: number; // linear factor to dimension base unit
  attachToBareNumber: boolean;
}

interface UnitDefinition {
  canonical: string;
  display: string;
  dimension: UnitDimension;
  factorToBase?: number; // undefined for non-linear (TEMP) or dimensionless (PERCENT/CURRENCY)
  aliases: string[];
  attachToBareNumber: boolean;
}

const UNIT_DEFINITIONS: UnitDefinition[] = [
  // TIME (base: detik) — fixed exact ratios only (bulan/tahun excluded from cross-unit auto-factor except explicit calendar table)
  { canonical: 'detik', display: 'detik', dimension: 'TIME', factorToBase: 1, aliases: ['detik', 'sekon'], attachToBareNumber: true },
  { canonical: 'menit', display: 'menit', dimension: 'TIME', factorToBase: 60, aliases: ['menit'], attachToBareNumber: true },
  { canonical: 'jam', display: 'jam', dimension: 'TIME', factorToBase: 3600, aliases: ['jam'], attachToBareNumber: true },
  { canonical: 'hari', display: 'hari', dimension: 'TIME', factorToBase: 86400, aliases: ['hari'], attachToBareNumber: true },
  { canonical: 'minggu', display: 'minggu', dimension: 'TIME', factorToBase: 604800, aliases: ['minggu', 'pekan'], attachToBareNumber: true },

  // SPEED (base: m/s) — place BEFORE length/time single units when matching regexes
  { canonical: 'km/jam', display: 'km/jam', dimension: 'SPEED', factorToBase: 1 / 3.6, aliases: ['km/jam', 'km/h', 'kilometer per jam'], attachToBareNumber: true },
  { canonical: 'm/s', display: 'm/s', dimension: 'SPEED', factorToBase: 1, aliases: ['m/s', 'm/detik', 'meter per detik', 'meter per sekon'], attachToBareNumber: true },

  // AREA (base: m²)
  { canonical: 'km²', display: 'km²', dimension: 'AREA', factorToBase: 1_000_000, aliases: ['km²', 'km2', 'kilometer persegi', 'km persegi'], attachToBareNumber: true },
  { canonical: 'hektar', display: 'hektar', dimension: 'AREA', factorToBase: 10_000, aliases: ['hektar', 'hektare', 'ha'], attachToBareNumber: true },
  { canonical: 'are', display: 'are', dimension: 'AREA', factorToBase: 100, aliases: ['are'], attachToBareNumber: true },
  { canonical: 'm²', display: 'm²', dimension: 'AREA', factorToBase: 1, aliases: ['m²', 'm2', 'meter persegi'], attachToBareNumber: true },
  { canonical: 'dm²', display: 'dm²', dimension: 'AREA', factorToBase: 0.01, aliases: ['dm²', 'dm2', 'desimeter persegi'], attachToBareNumber: true },
  { canonical: 'cm²', display: 'cm²', dimension: 'AREA', factorToBase: 0.0001, aliases: ['cm²', 'cm2', 'sentimeter persegi', 'centimeter persegi', 'cm persegi'], attachToBareNumber: true },
  { canonical: 'mm²', display: 'mm²', dimension: 'AREA', factorToBase: 0.000001, aliases: ['mm²', 'mm2', 'milimeter persegi'], attachToBareNumber: true },

  // VOLUME (base: ml = cm³)
  { canonical: 'm³', display: 'm³', dimension: 'VOLUME', factorToBase: 1_000_000, aliases: ['m³', 'm3', 'meter kubik'], attachToBareNumber: true },
  { canonical: 'liter', display: 'liter', dimension: 'VOLUME', factorToBase: 1000, aliases: ['liter', 'dm³', 'dm3', 'desimeter kubik'], attachToBareNumber: true },
  { canonical: 'ml', display: 'ml', dimension: 'VOLUME', factorToBase: 1, aliases: ['ml', 'mililiter', 'milliliter'], attachToBareNumber: true },
  { canonical: 'cm³', display: 'cm³', dimension: 'VOLUME', factorToBase: 1, aliases: ['cm³', 'cm3', 'sentimeter kubik', 'centimeter kubik', 'cm kubik', 'cc'], attachToBareNumber: true },

  // LENGTH (base: meter)
  { canonical: 'km', display: 'km', dimension: 'LENGTH', factorToBase: 1000, aliases: ['km', 'kilometer'], attachToBareNumber: true },
  { canonical: 'hm', display: 'hm', dimension: 'LENGTH', factorToBase: 100, aliases: ['hm', 'hektometer'], attachToBareNumber: true },
  { canonical: 'dam', display: 'dam', dimension: 'LENGTH', factorToBase: 10, aliases: ['dam', 'dekameter'], attachToBareNumber: true },
  { canonical: 'm', display: 'm', dimension: 'LENGTH', factorToBase: 1, aliases: ['meter', 'm'], attachToBareNumber: true },
  { canonical: 'dm', display: 'dm', dimension: 'LENGTH', factorToBase: 0.1, aliases: ['dm', 'desimeter'], attachToBareNumber: true },
  { canonical: 'cm', display: 'cm', dimension: 'LENGTH', factorToBase: 0.01, aliases: ['cm', 'sentimeter', 'centimeter'], attachToBareNumber: true },
  { canonical: 'mm', display: 'mm', dimension: 'LENGTH', factorToBase: 0.001, aliases: ['mm', 'milimeter'], attachToBareNumber: true },

  // MASS (base: gram)
  { canonical: 'ton', display: 'ton', dimension: 'MASS', factorToBase: 1_000_000, aliases: ['ton'], attachToBareNumber: true },
  { canonical: 'kuintal', display: 'kuintal', dimension: 'MASS', factorToBase: 100_000, aliases: ['kuintal', 'kwintal'], attachToBareNumber: true },
  { canonical: 'kg', display: 'kg', dimension: 'MASS', factorToBase: 1000, aliases: ['kg', 'kilogram'], attachToBareNumber: true },
  { canonical: 'pon', display: 'pon', dimension: 'MASS', factorToBase: 500, aliases: ['pon'], attachToBareNumber: true },
  { canonical: 'ons', display: 'ons', dimension: 'MASS', factorToBase: 100, aliases: ['ons', 'hg', 'hektogram'], attachToBareNumber: true },
  { canonical: 'dag', display: 'dag', dimension: 'MASS', factorToBase: 10, aliases: ['dag', 'dekagram'], attachToBareNumber: true },
  { canonical: 'gram', display: 'gram', dimension: 'MASS', factorToBase: 1, aliases: ['gram', 'gr', 'g'], attachToBareNumber: true },
  { canonical: 'mg', display: 'mg', dimension: 'MASS', factorToBase: 0.001, aliases: ['mg', 'miligram'], attachToBareNumber: true },

  // TEMPERATURE (non-linear)
  { canonical: '°C', display: '°C', dimension: 'TEMP', aliases: ['°c', 'celcius', 'celsius', 'derajat celcius', 'derajat celsius'], attachToBareNumber: true },
  { canonical: '°F', display: '°F', dimension: 'TEMP', aliases: ['°f', 'fahrenheit', 'derajat fahrenheit'], attachToBareNumber: true },
  { canonical: '°R', display: '°R', dimension: 'TEMP', aliases: ['°r', 'reamur', 'derajat reamur'], attachToBareNumber: true },
  { canonical: 'K', display: 'K', dimension: 'TEMP', aliases: ['kelvin'], attachToBareNumber: true },

  // PERCENT & CURRENCY
  { canonical: '%', display: '%', dimension: 'PERCENT', aliases: ['%', 'persen'], attachToBareNumber: true },
  { canonical: 'Rp', display: 'Rp', dimension: 'CURRENCY', aliases: ['rupiah', 'rp'], attachToBareNumber: true },

  // PHYSICS
  { canonical: 'N', display: 'N', dimension: 'PHYSICS', aliases: ['newton'], attachToBareNumber: true },
  { canonical: 'J', display: 'J', dimension: 'PHYSICS', aliases: ['joule'], attachToBareNumber: true },
  { canonical: 'W', display: 'W', dimension: 'PHYSICS', aliases: ['watt'], attachToBareNumber: true },
  { canonical: 'V', display: 'V', dimension: 'PHYSICS', aliases: ['volt'], attachToBareNumber: true },
  { canonical: 'A', display: 'A', dimension: 'PHYSICS', aliases: ['ampere'], attachToBareNumber: true },
  { canonical: 'Ω', display: 'Ω', dimension: 'PHYSICS', aliases: ['ohm'], attachToBareNumber: true },
  { canonical: 'Pa', display: 'Pa', dimension: 'PHYSICS', aliases: ['pascal'], attachToBareNumber: true },
  { canonical: '°', display: '°', dimension: 'PHYSICS', aliases: ['derajat'], attachToBareNumber: true },
];

const ALIAS_TO_UNIT = new Map<string, UnitDefinition>();
const ALL_ALIASES_SORTED: string[] = [];

for (const def of UNIT_DEFINITIONS) {
  for (const alias of def.aliases) {
    const key = alias.toLowerCase();
    if (!ALIAS_TO_UNIT.has(key)) {
      ALIAS_TO_UNIT.set(key, def);
      ALL_ALIASES_SORTED.push(alias);
    }
  }
}

ALL_ALIASES_SORTED.sort((a, b) => b.length - a.length);

const UNIT_PATTERN = ALL_ALIASES_SORTED.map((a) =>
  a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
).join('|');

// Interrogative / target-unit regexes:
// Matches:
// 1. "berapa(kah)? (lama|waktu|jarak|...) (dalam (satuan)?)? <UNIT>"
// 2. "dalam (satuan|skala) <UNIT>" / "ke dalam (satuan)? <UNIT>" / "menjadi (satuan)? <UNIT>"
// 3. "= ... <UNIT>" / "sama dengan ... <UNIT>" / "ubah ke <UNIT>"
// Pass 1 (Highest precision): explicit "berapa <unit>", "dalam/ke satuan <unit>", "ubah/konversi ke <unit>", "= ... <unit>"
const EXPLICIT_TARGET_UNIT_REGEX = new RegExp(
  `(?:` +
    `(?:berapa(?:kah)?(?:\\s+(?:lama(?:nya)?|waktu(?:nya)?|jarak(?:nya)?|kecepatan(?:nya)?|volume(?:nya)?|luas(?:nya)?|berat(?:nya)?|massa(?:nya)?|suhu(?:nya)?|total|jumlah|besar(?:nya)?|selisih))?(?:\\s+(?:dalam(?:\\s+(?:satuan|skala))?|ke))?)` +
    `|(?:(?:dalam|ke\\s+dalam|menjadi|ke)\\s+(?:satuan|skala))` +
    `|(?:(?:diubah|konversi(?:kan)?|nyatakan)\\s+(?:ke(?:\\s+dalam)?|dalam|menjadi)(?:\\s+(?:satuan|skala))?)` +
    `|(?:(?:=|sama\\s+dengan)\\s*(?:\\.{2,}|…|\\?+|berapa(?:kah)?))` +
  `)\\s*(${UNIT_PATTERN})(?=$|[\\s?!.,;:)\\]])`,
  'gi'
);

// Pass 2 (Fallback): "<number> <sourceUnit> ke/dalam/menjadi <targetUnit>" e.g. "500 cm ke m", "2 jam dalam menit"
const CONVERSION_TARGET_UNIT_REGEX = new RegExp(
  `\\d+(?:[.,]\\d+)?\\s*(?:${UNIT_PATTERN})\\s*(?:ke\\s+dalam|ke|dalam|menjadi)\\s*(${UNIT_PATTERN})(?=$|[\\s?!.,;:)\\]])`,
  'gi'
);

// Guard against multi-unit target requests like "berapa jam dan menit", "jam ... menit"
const MULTI_UNIT_ASKED_REGEX =
  /berapa(?:kah)?\s+(?:hari\s+(?:dan|,)\s*(?:\w+\s+)?jam|jam\s+(?:dan|,)\s*(?:\w+\s+)?menit|menit\s+(?:dan|,)\s*(?:\w+\s+)?detik|km\s+(?:dan|,)\s*(?:\w+\s+)?m\b|m\s+(?:dan|,)\s*(?:\w+\s+)?cm\b|kg\s+(?:dan|,)\s*(?:\w+\s+)?gram\b)/i;

function parseIndoNumeric(raw: string): number | null {
  const s = raw.trim().replace(/\s+/g, '');
  if (!s) return null;
  if (/^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(s)) {
    const v = parseFloat(s.replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(v) ? v : null;
  }
  if (/^-?\d+,\d+$/.test(s)) {
    const v = parseFloat(s.replace(',', '.'));
    return Number.isFinite(v) ? v : null;
  }
  if (/^-?\d+(?:\.\d+)?$/.test(s)) {
    const v = parseFloat(s);
    return Number.isFinite(v) ? v : null;
  }
  return null;
}

function formatConvertedNumber(val: number, preferIndoThousands = false): string {
  if (!Number.isFinite(val)) return '';
  const rounded = Math.round(val * 1_000_000) / 1_000_000;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-7) {
    const intVal = Math.round(rounded);
    if (preferIndoThousands && Math.abs(intVal) >= 1000) {
      return intVal.toLocaleString('id-ID');
    }
    return String(intVal);
  }
  return String(parseFloat(rounded.toFixed(4)));
}

function formatValueWithUnit(numStr: string, def: UnitDefinition): string {
  if (def.canonical === 'Rp') return `Rp ${numStr}`;
  if (def.canonical === '%' || def.canonical === '°' || def.dimension === 'TEMP') {
    if (def.canonical === 'K') return `${numStr} K`;
    return `${numStr}${def.display}`;
  }
  return `${numStr} ${def.display}`;
}

function convertTemperature(val: number, fromUnit: string, toUnit: string): number | null {
  let c: number;
  if (fromUnit === '°C') c = val;
  else if (fromUnit === '°F') c = ((val - 32) * 5) / 9;
  else if (fromUnit === '°R') c = (val * 5) / 4;
  else if (fromUnit === 'K') c = val - 273.15;
  else return null;

  if (toUnit === '°C') return c;
  if (toUnit === '°F') return (c * 9) / 5 + 32;
  if (toUnit === '°R') return (c * 4) / 5;
  if (toUnit === 'K') return c + 273.15;
  return null;
}

/**
 * Extracts the explicitly requested target unit from the question's interrogative / target clause.
 * Uses the LAST explicit interrogative match so earlier premise phrasing ("dalam 12 hari, berapa jam...?")
 * never overrides what is actually asked at the end.
 */
export function extractRequestedTargetUnit(question: string): RequestedUnitSpec | null {
  const clean = (question || '').trim().replace(/\s+/g, ' ');
  if (!clean || clean.length < 4) return null;
  if (/(?:^|\s)[A-E][\.\:\)]\s+\S+/i.test(clean)) return null;
  if (MULTI_UNIT_ASKED_REGEX.test(clean)) return null;
  if (/\bpukul\s+berapa\b/i.test(clean)) return null;

  const explicitMatches = Array.from(clean.matchAll(EXPLICIT_TARGET_UNIT_REGEX));
  for (let i = explicitMatches.length - 1; i >= 0; i--) {
    const rawUnit = (explicitMatches[i][1] || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const def = ALIAS_TO_UNIT.get(rawUnit);
    if (!def) continue;

    return {
      unit: def.canonical,
      dimension: def.dimension,
      factorToBase: def.factorToBase,
      attachToBareNumber: def.attachToBareNumber,
    };
  }

  const convMatches = Array.from(clean.matchAll(CONVERSION_TARGET_UNIT_REGEX));
  for (let i = convMatches.length - 1; i >= 0; i--) {
    const rawUnit = (convMatches[i][1] || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const def = ALIAS_TO_UNIT.get(rawUnit);
    if (!def) continue;
    return {
      unit: def.canonical,
      dimension: def.dimension,
      factorToBase: def.factorToBase,
      attachToBareNumber: def.attachToBareNumber,
    };
  }

  return null;
}

/**
 * Converts a numeric value from one known unit string to a target UnitDefinition if in the same dimension.
 */
export function convertUnitValue(
  value: number,
  fromUnitRaw: string,
  targetUnitRaw: string
): { value: number; formatted: string; targetDisplay: string } | null {
  const fromDef = ALIAS_TO_UNIT.get(fromUnitRaw.toLowerCase().replace(/\s+/g, ' ').trim());
  const toDef = ALIAS_TO_UNIT.get(targetUnitRaw.toLowerCase().replace(/\s+/g, ' ').trim());
  if (!fromDef || !toDef) return null;
  if (fromDef.dimension !== toDef.dimension) return null;
  if (fromDef.canonical === toDef.canonical) {
    const numStr = formatConvertedNumber(value);
    return {
      value,
      formatted: formatValueWithUnit(numStr, toDef),
      targetDisplay: toDef.display,
    };
  }

  if (fromDef.dimension === 'TEMP') {
    const conv = convertTemperature(value, fromDef.canonical, toDef.canonical);
    if (conv === null) return null;
    const numStr = formatConvertedNumber(conv);
    return {
      value: conv,
      formatted: formatValueWithUnit(numStr, toDef),
      targetDisplay: toDef.display,
    };
  }

  if (!fromDef.factorToBase || !toDef.factorToBase) return null;
  const converted = (value * fromDef.factorToBase) / toDef.factorToBase;
  const numStr = formatConvertedNumber(converted);
  return {
    value: converted,
    formatted: formatValueWithUnit(numStr, toDef),
    targetDisplay: toDef.display,
  };
}

/**
 * Parses a candidate answer into numeric value + unit (if any).
 * Only matches single clean value outputs like "144 jam", "2,5 km", "6", "Rp 25.000", "25%".
 */
export function parseNumericAnswerWithUnit(rawAns: string): {
  numValue: number;
  rawNumStr: string;
  unitDef: UnitDefinition | null;
} | null {
  const clean = (rawAns || '').trim();
  if (!clean || clean.length > 48) return null;
  // Never touch multi-choice, uncertainty, clock times, or compound multi-unit answers ("1 jam 30 menit")
  if (/^[A-H][\.\:\)]/i.test(clean)) return null;
  if (/^(?:tidak\s+pasti|ambigu|image\s+tidak\s+jelas)/i.test(clean)) return null;
  if (/\d{1,2}[:.]\d{2}\s*(?:wib|wita|wit)?$/i.test(clean) && !/^\d{1,3}\.\d{3}$/.test(clean)) return null;

  // Currency prefix: "Rp 25.000" / "Rp25000"
  const rpMatch = clean.match(/^rp\.?\s*(-?\d{1,3}(?:\.\d{3})+|-?\d+(?:[.,]\d+)?)$/i);
  if (rpMatch) {
    const v = parseIndoNumeric(rpMatch[1]);
    if (v === null) return null;
    return {
      numValue: v,
      rawNumStr: rpMatch[1],
      unitDef: ALIAS_TO_UNIT.get('rp') || null,
    };
  }

  // Number + optional unit: "144 jam", "2,5 km/jam", "100°C", "25%"
  const numUnitMatch = clean.match(
    new RegExp(`^(-?\\d{1,3}(?:\\.\\d{3})+|-?\\d+(?:[.,]\\d+)?)\\s*(${UNIT_PATTERN})?$`, 'i')
  );
  if (!numUnitMatch) return null;

  const v = parseIndoNumeric(numUnitMatch[1]);
  if (v === null) return null;

  const unitRaw = (numUnitMatch[2] || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const unitDef = unitRaw ? ALIAS_TO_UNIT.get(unitRaw) || null : null;

  return {
    numValue: v,
    rawNumStr: numUnitMatch[1],
    unitDef,
  };
}

/**
 * Guards any engine's answer against requested target unit mismatches.
 * Example: Question asks "berapa hari" and engine returned "144 jam" -> converts to "6 hari".
 * Example: Question asks "berapa hari" and engine returned bare "6" -> attaches "6 hari".
 */
export function enforceRequestedTargetUnit(
  answer: string,
  question: string
): { answer: string; adjusted: boolean; reason?: string } {
  const rawAns = (answer || '').trim();
  const cleanQ = (question || '').trim();
  if (!rawAns || !cleanQ) return { answer: rawAns, adjusted: false };

  const req = extractRequestedTargetUnit(cleanQ);
  if (!req) return { answer: rawAns, adjusted: false };

  const targetDef = UNIT_DEFINITIONS.find((u) => u.canonical === req.unit);
  if (!targetDef) return { answer: rawAns, adjusted: false };

  const parsedAns = parseNumericAnswerWithUnit(rawAns);
  if (!parsedAns) return { answer: rawAns, adjusted: false };

  // Case 1: Answer has NO unit (bare number, e.g. "6") -> attach requested unit if appropriate
  if (!parsedAns.unitDef) {
    if (!req.attachToBareNumber) return { answer: rawAns, adjusted: false };
    // Safety: for %, don't append % to "25% dari 800 berapa?" unless question asked "berapa persen"
    // (already guaranteed because extractRequestedTargetUnit requires unit word right after 'berapa')
    const numStr =
      targetDef.canonical === 'Rp'
        ? Math.round(parsedAns.numValue).toLocaleString('id-ID')
        : parsedAns.rawNumStr;
    const formatted = formatValueWithUnit(numStr, targetDef);
    return {
      answer: formatted,
      adjusted: formatted !== rawAns,
      reason: `Melengkapi satuan jawaban sesuai pertanyaan (${targetDef.display}).`,
    };
  }

  // Case 2: Answer ALREADY has the exact canonical requested unit
  if (parsedAns.unitDef.canonical === targetDef.canonical) {
    return { answer: rawAns, adjusted: false };
  }

  // Case 3: Answer has a DIFFERENT unit in the SAME physical dimension (e.g. "144 jam" vs "hari")
  if (parsedAns.unitDef.dimension === targetDef.dimension) {
    const conv = convertUnitValue(parsedAns.numValue, parsedAns.unitDef.canonical, targetDef.canonical);
    if (conv && conv.formatted) {
      return {
        answer: conv.formatted,
        adjusted: true,
        reason: `Menyesuaikan satuan jawaban dari ${parsedAns.unitDef.display} ke ${targetDef.display} sesuai yang ditanyakan (${rawAns} -> ${conv.formatted}).`,
      };
    }
  }

  return { answer: rawAns, adjusted: false };
}
