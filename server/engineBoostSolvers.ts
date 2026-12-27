/**
 * Engine Boost Solvers (v1.2.0)
 *
 * Deterministic, general-pattern solvers for common Indonesian quiz
 * (cerdas cermat) question shapes that previously fell through to AI
 * (slow, token cost) or were answered wrongly by looser generic solvers:
 *
 *  1. Unit conversion (panjang/massa/volume/luas/waktu/kalender/jumlah/suhu),
 *     including compound quantities ("3 jam 20 menit = berapa menit?").
 *  2. Debit & volume (Q = V/t) in all three directions.
 *  3. Travel time (t = s/v) with requested-unit conversion.
 *  4. Reverse percentage (harga awal setelah naik/turun/diskon/untung).
 *  5. Ratio with known sum/difference (perbandingan + jumlah/selisih),
 *     answered for the named party — previously returned the bare ratio.
 *  6. Map scale in all directions (jarak peta <-> sebenarnya <-> skala) —
 *     the reverse direction previously returned "1/500000".
 *  7. Unit-price proportion (senilai) both directions.
 *  8. Factor / prime-factor lists and bounded multiples.
 *  9. Day-of-week offsets (mod 7), forward and backward.
 * 10. Next-term sequences (arithmetic / geometric / constant 2nd difference)
 *     for phrasings the older sequence solver missed.
 * 11. Stable general-knowledge patterns: organ functions, ranked
 *     superlatives (kedua), smallest ocean, most populous country, telescope.
 * 12. Answer-target validator: rejects local answers whose type cannot
 *     answer the question word (ratio for a map distance, fraction for a
 *     price, ...) so the question escalates to AI instead of answering
 *     confidently wrong.
 *
 * Every pattern is deliberately strict (explicit trigger phrasing, same
 * dimension, no competing operations) to avoid hijacking unrelated
 * questions. Anything ambiguous returns null and escalates.
 */

import type { MathResult } from "./localMath";
import { asksForOrganelle } from "./quizUtils";

function result(answer: string, explanation: string, category = "MATEMATIKA"): MathResult {
  return { answer, category, confidence: 1, explanation, engine: "LOCAL", latencyMs: 0 };
}

/** Parse an Indonesian-formatted number: "2,5" -> 2.5, "200.000" -> 200000, "1.250,5" -> 1250.5 */
export function parseIdNumber(raw: string): number {
  const s = raw.trim().replace(/\s/g, "");
  if (s.includes(".") && s.includes(",")) return parseFloat(s.replace(/\./g, "").replace(",", "."));
  if (s.includes(",")) return parseFloat(s.replace(",", "."));
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) return parseFloat(s.replace(/\./g, ""));
  return parseFloat(s);
}

/** Format with Indonesian grouping and decimal comma, trimming float noise. */
export function formatIdNumber(value: number, maxDecimals = 4): string {
  const rounded = Math.round(value * 10 ** maxDecimals) / 10 ** maxDecimals;
  const [intPart, decPart] = String(Math.abs(rounded)).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sign = rounded < 0 ? "-" : "";
  if (!decPart) return sign + grouped;
  const trimmed = decPart.replace(/0+$/, "");
  return trimmed ? `${sign}${grouped},${trimmed}` : sign + grouped;
}

function formatRupiah(value: number): string {
  return `Rp${formatIdNumber(Math.round(value * 100) / 100, 2)}`;
}

const NUM = String.raw`(-?\d+(?:[.,]\d+)*)`;

// Indonesian word numbers ("satu", "dua belas", "dua puluh lima") shared by
// every numeric solver, so a quantity written in words is not a reason to
// escalate to AI. Longest alternatives first so "dua belas" beats "dua".
const WORD_NUMBERS: Record<string, number> = {
  satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7,
  delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11,
};
const WORD_NUM = String.raw`(\d+(?:[.,]\d+)*|(?:dua|tiga|empat|lima|enam|tujuh|delapan|sembilan)\s+puluh(?:\s+(?:satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan))?|(?:dua|tiga|empat|lima|enam|tujuh|delapan|sembilan)\s+belas|sepuluh|sebelas|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan)`;
function parseWordOrDigit(raw: string): number {
  const key = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (WORD_NUMBERS[key] !== undefined) return WORD_NUMBERS[key];
  const puluh = key.match(/^(dua|tiga|empat|lima|enam|tujuh|delapan|sembilan)\s+puluh(?:\s+(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan))?$/);
  if (puluh) return WORD_NUMBERS[puluh[1]] * 10 + (puluh[2] ? WORD_NUMBERS[puluh[2]] : 0);
  const belas = key.match(/^(dua|tiga|empat|lima|enam|tujuh|delapan|sembilan)\s+belas$/);
  if (belas) return 10 + WORD_NUMBERS[belas[1]];
  return parseIdNumber(key);
}

// ============================================================================
// 1. UNIT CONVERSION
// ============================================================================

interface UnitDef {
  dimension: string;
  factor: number; // to dimension base unit
  display: string;
}

const UNITS: Record<string, UnitDef> = {};
function defUnit(dimension: string, factor: number, display: string, aliases: string[]) {
  for (const alias of aliases) UNITS[alias] = { dimension, factor, display };
}

// Panjang (base: meter)
defUnit("panjang", 0.001, "mm", ["mm", "milimeter"]);
defUnit("panjang", 0.01, "cm", ["cm", "sentimeter"]);
defUnit("panjang", 0.1, "dm", ["dm", "desimeter"]);
defUnit("panjang", 1, "meter", ["m", "meter"]);
defUnit("panjang", 10, "dam", ["dam", "dekameter"]);
defUnit("panjang", 100, "hm", ["hm", "hektometer"]);
defUnit("panjang", 1000, "km", ["km", "kilometer"]);
defUnit("panjang", 0.0254, "inci", ["inci", "inchi", "inch"]);
defUnit("panjang", 0.3048, "kaki", ["kaki", "feet", "foot"]);
defUnit("panjang", 0.9144, "yard", ["yard"]);
// Massa (base: gram)
defUnit("massa", 0.001, "mg", ["mg", "miligram"]);
defUnit("massa", 0.01, "cg", ["cg", "sentigram"]);
defUnit("massa", 0.1, "dg", ["dg", "desigram"]);
defUnit("massa", 1, "gram", ["g", "gram"]);
defUnit("massa", 10, "dag", ["dag", "dekagram"]);
defUnit("massa", 100, "ons", ["hg", "hektogram", "ons"]);
defUnit("massa", 1000, "kg", ["kg", "kilogram"]);
defUnit("massa", 100000, "kuintal", ["kuintal", "kwintal"]);
defUnit("massa", 1000000, "ton", ["ton"]);
// Volume (base: liter)
defUnit("volume", 0.001, "mililiter", ["ml", "mililiter", "cc", "cm3", "sentimeter kubik"]);
defUnit("volume", 0.01, "cl", ["cl", "sentiliter"]);
defUnit("volume", 0.1, "dl", ["dl", "desiliter"]);
defUnit("volume", 1, "liter", ["l", "liter", "dm3", "desimeter kubik"]);
defUnit("volume", 10, "dal", ["dal", "dekaliter"]);
defUnit("volume", 100, "hl", ["hl", "hektoliter"]);
defUnit("volume", 1000, "kiloliter", ["kl", "kiloliter", "m3", "meter kubik"]);
// Luas (base: meter persegi)
defUnit("luas", 0.000001, "mm persegi", ["mm2", "milimeter persegi"]);
defUnit("luas", 0.0001, "cm persegi", ["cm2", "sentimeter persegi"]);
defUnit("luas", 0.01, "dm persegi", ["dm2", "desimeter persegi"]);
defUnit("luas", 1, "meter persegi", ["m2", "meter persegi"]);
defUnit("luas", 100, "are", ["are"]);
defUnit("luas", 10000, "hektar", ["ha", "hektar", "hektare"]);
defUnit("luas", 1000000, "km persegi", ["km2", "kilometer persegi"]);
// Waktu (base: detik)
defUnit("waktu", 1, "detik", ["detik", "sekon"]);
defUnit("waktu", 60, "menit", ["menit"]);
defUnit("waktu", 3600, "jam", ["jam"]);
defUnit("waktu", 86400, "hari", ["hari"]);
defUnit("waktu", 604800, "minggu", ["minggu"]);
// Kalender (base: tahun) — kept separate from "waktu" so tahun<->hari
// (365, conventional) is handled explicitly, never via 86400*365 silently.
defUnit("kalender", 1 / 12, "bulan", ["bulan"]);
defUnit("kalender", 1, "tahun", ["tahun"]);
defUnit("kalender", 5, "lustrum", ["lustrum"]);
defUnit("kalender", 8, "windu", ["windu"]);
defUnit("kalender", 10, "dasawarsa", ["dasawarsa", "dekade"]);
defUnit("kalender", 100, "abad", ["abad"]);
defUnit("kalender", 1000, "milenium", ["milenium", "millenium"]);
// Jumlah (base: buah)
defUnit("jumlah", 1, "buah", ["buah", "biji", "lembar", "butir"]);
defUnit("jumlah", 12, "lusin", ["lusin"]);
defUnit("jumlah", 20, "kodi", ["kodi"]);
defUnit("jumlah", 144, "gros", ["gros", "gross"]);
defUnit("jumlah", 500, "rim", ["rim"]);

const UNIT_ALTERNATION = Object.keys(UNITS)
  .sort((a, b) => b.length - a.length)
  .map((u) => u.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  .join("|");

function convertValue(value: number, from: UnitDef, to: UnitDef): number {
  return (value * from.factor) / to.factor;
}

function solveTemperature(clean: string): MathResult | null {
  if (/\b(?:selisih|perbedaan|beda|perubahan|kenaikan|penurunan|naik|turun|kalor|kalori|kkal|joule|kj|energi\s+panas|dipanaskan|didinginkan|massa|gram|kilogram|\bkg\b|kalor\s+jenis|lebur|uap|mendidih|mencair|membeku|menguap|dari\s+-?\d)\b|kal\/|kcal\/|j\/(?:kg|g)/i.test(clean)) {
    return null;
  }
  const digitMatches = clean.match(/-?\d+(?:[.,]\d+)?/g);
  if (digitMatches && digitMatches.length > 1) return null;
  const scaleAlt = String.raw`(celcius|celsius|fahrenheit|reamur|kelvin)`;
  const m =
    clean.match(new RegExp(`${WORD_NUM}\\s*(?:derajat\\s+)?${scaleAlt}\\b[^?]*?\\b(?:sama\\s+dengan|setara\\s+dengan|adalah|=|berapa)\\b[^?]*?${scaleAlt}\\b`, "i")) ||
    clean.match(new RegExp(`(?:konversi(?:kan)?|ubah(?:lah)?)\\s+${WORD_NUM}\\s*(?:derajat\\s+)?${scaleAlt}\\b[^?]*?\\b(?:ke|menjadi|dalam)\\b[^?]*?${scaleAlt}\\b`, "i"));
  if (!m) return null;
  const value = parseWordOrDigit(m[1]);
  const from = m[2].toLowerCase();
  const to = m[3].toLowerCase();
  if (from === to) return null;
  // to Celsius
  let celsius: number;
  if (from.startsWith("cel")) celsius = value;
  else if (from === "fahrenheit") celsius = ((value - 32) * 5) / 9;
  else if (from === "reamur") celsius = (value * 5) / 4;
  else celsius = value - 273.15;
  let out: number;
  let label: string;
  if (to.startsWith("cel")) { out = celsius; label = "°C"; }
  else if (to === "fahrenheit") { out = (celsius * 9) / 5 + 32; label = "°F"; }
  else if (to === "reamur") { out = (celsius * 4) / 5; label = "°R"; }
  else { out = celsius + 273.15; label = "K"; }
  const formatted = formatIdNumber(out, 2);
  return result(
    `${formatted}${label === "K" ? " K" : label}`,
    `${formatIdNumber(value)} derajat ${from} setara dengan ${formatted} ${label === "K" ? "Kelvin" : `derajat ${to}`}.`,
    "FISIKA"
  );
}

export function solveUnitConversion(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  // Competing operations mean this is not a plain conversion question.
  if (/\b(ditambah|dikurangi|dikali|dibagi|diskon|keliling|luas\s+(?:persegi|segitiga|lingkaran)|volume\s+(?:kubus|balok|tabung))\b/i.test(clean)) {
    return null;
  }
  const temp = solveTemperature(clean);
  if (temp) return temp;

  // Special conventional calendar conversions across dimensions.
  const yearDay = clean.match(new RegExp(`^[^?]*?${WORD_NUM}\\s*tahun\\b[^?]*?berapa\\s+(hari|minggu|bulan)\\b`, "i"));
  if (yearDay && /\b(sama\s+dengan|setara|adalah|=|berapa)\b/i.test(clean)) {
    const years = parseWordOrDigit(yearDay[1]);
    const target = yearDay[2];
    if (target === "hari") {
      return result(`${formatIdNumber(years * 365)} hari`, `1 tahun = 365 hari, jadi ${formatIdNumber(years)} tahun = ${formatIdNumber(years * 365)} hari.`);
    }
    if (target === "bulan") {
      return result(`${formatIdNumber(years * 12)} bulan`, `1 tahun = 12 bulan, jadi ${formatIdNumber(years)} tahun = ${formatIdNumber(years * 12)} bulan.`);
    }
    return null; // tahun -> minggu is approximate; escalate
  }

  // Compound quantity: "3 jam 20 menit sama dengan berapa menit?",
  // "2 kg 500 gram berapa gram?"
  const compound = clean.match(
    new RegExp(
      `${WORD_NUM}\\s*(${UNIT_ALTERNATION})\\b\\s+(?:dan\\s+)?${WORD_NUM}\\s*(${UNIT_ALTERNATION})\\b[^?]*?\\b(?:sama\\s+dengan|setara\\s+dengan|adalah|=)?\\s*berapa\\s+(${UNIT_ALTERNATION})\\b`,
      "i"
    )
  );
  if (compound) {
    const [, v1raw, u1raw, v2raw, u2raw, targetRaw] = compound;
    const u1 = UNITS[u1raw.toLowerCase()];
    const u2 = UNITS[u2raw.toLowerCase()];
    const target = UNITS[targetRaw.toLowerCase()];
    if (u1 && u2 && target && u1.dimension === u2.dimension && u1.dimension === target.dimension) {
      const total =
        convertValue(parseWordOrDigit(v1raw), u1, target) + convertValue(parseWordOrDigit(v2raw), u2, target);
      const formatted = formatIdNumber(total);
      return result(
        `${formatted} ${target.display}`,
        `${formatIdNumber(parseWordOrDigit(v1raw))} ${u1.display} + ${formatIdNumber(parseWordOrDigit(v2raw))} ${u2.display} = ${formatted} ${target.display}.`
      );
    }
    return null;
  }

  // "berapa <unit> dalam <n> <unit>?"
  const inPattern = clean.match(
    new RegExp(`berapa\\s+(${UNIT_ALTERNATION})\\b[^?]*?\\bdalam\\s+${WORD_NUM}\\s*(${UNIT_ALTERNATION})\\b`, "i")
  );
  // "<n> <unit> sama dengan berapa <unit>?" / "<n> <unit> berapa <unit>?" /
  // "konversikan <n> <unit> ke <unit>" / "<n> <unit> dinyatakan dalam <unit>"
  const directPattern =
    clean.match(
      new RegExp(
        `${WORD_NUM}\\s*(${UNIT_ALTERNATION})\\b\\s*(?:sama\\s+dengan|setara\\s+dengan|adalah|=)?\\s*berapa\\s+(${UNIT_ALTERNATION})\\b`,
        "i"
      )
    ) ||
    clean.match(
      new RegExp(
        `(?:konversi(?:kan)?|ubah(?:lah)?|nyatakan)\\s+${WORD_NUM}\\s*(${UNIT_ALTERNATION})\\b[^?]*?\\b(?:ke|menjadi|dalam)\\s+(?:satuan\\s+)?(${UNIT_ALTERNATION})\\b`,
        "i"
      )
    ) ||
    clean.match(
      new RegExp(
        `${WORD_NUM}\\s*(${UNIT_ALTERNATION})\\b[^?]*?\\b(?:dinyatakan|diubah|dikonversi)\\s+(?:ke\\s+)?dalam\\s+(?:satuan\\s+)?(${UNIT_ALTERNATION})\\b`,
        "i"
      )
    );

  let value: number;
  let from: UnitDef | undefined;
  let to: UnitDef | undefined;
  if (inPattern) {
    to = UNITS[inPattern[1].toLowerCase()];
    value = parseWordOrDigit(inPattern[2]);
    from = UNITS[inPattern[3].toLowerCase()];
  } else if (directPattern) {
    value = parseWordOrDigit(directPattern[1]);
    from = UNITS[directPattern[2].toLowerCase()];
    to = UNITS[directPattern[3].toLowerCase()];
  } else {
    return null;
  }
  if (!from || !to || from.dimension !== to.dimension || from === to) return null;
  // Speed units (km/jam) contain a unit token but are not conversions.
  if (/\/\s*(?:jam|detik|menit)\b/.test(clean) && !/\b(?:sama\s+dengan|konversi|ubah)\b/.test(clean)) return null;

  const out = convertValue(value, from, to);
  const formatted = formatIdNumber(out);
  return result(
    `${formatted} ${to.display}`,
    `${formatIdNumber(value)} ${from.display} = ${formatted} ${to.display}.`
  );
}

// ============================================================================
// 2. DEBIT & VOLUME (Q = V / t)
// ============================================================================

const TIME_TO_SECONDS: Record<string, number> = { detik: 1, sekon: 1, menit: 60, jam: 3600 };

export function solveDebitVolume(text: string): MathResult | null {
  const clean = text.toLowerCase();
  if (!/\b(debit|mengalir|dialirkan|diisi|mengisi)\b/.test(clean)) return null;
  // Reject problems with leak/outflow/multi-tap/multi-stage clauses or multiple rates;
  // solveNetRate (browserWordMath) handles clean inflow-vs-outflow cases and complex ones escalate.
  if (/\b(bocor|kebocoran|keluar|terbuang|dibuang|tumpah|dikuras|pembuangan|berkurang|menyusut|lubang|keran\s+lain|keran\s+kedua|dua\s+keran|bersama-sama|setelah\s+\d|kemudian|ditutup|awalnya\s+berisi|sudah\s+terisi)\b/i.test(clean)) {
    return null;
  }
  const allRates = clean.match(new RegExp(`${NUM}\\s*(liter|mililiter|ml|meter\\s+kubik|m3|m³|dm3|dm³|l)\\s*(?:per|/)\\s*(detik|sekon|menit|jam)\\b`, "gi"));
  if (allRates && allRates.length >= 2) return null;

  const debitMatch = clean.match(
    new RegExp(`debit(?:nya)?\\s+(?:air\\s+)?(?:sebesar\\s+)?${NUM}\\s*(liter|ml|mililiter|m3|meter kubik)\\s*(?:per|/)\\s*(detik|menit|jam)`, "i")
  ) ||
    clean.match(
      new RegExp(`${NUM}\\s*(liter|ml|mililiter)\\s*(?:per|/)\\s*(detik|menit|jam)`, "i")
    );

  const toLiters = (v: number, unit: string) =>
    unit === "ml" || unit === "mililiter" ? v / 1000 : unit === "m3" || unit === "meter kubik" ? v * 1000 : v;

  if (debitMatch) {
    const debitPerSec = toLiters(parseIdNumber(debitMatch[1]), debitMatch[2]) / TIME_TO_SECONDS[debitMatch[3]];
    // Asked volume over a duration: "berapa liter ... dalam 2 menit?"
    const volAsk = clean.match(new RegExp(`berapa\\s+(liter|ml|mililiter)\\b[^?]*?\\bdalam\\s+(?:waktu\\s+)?${NUM}\\s*(detik|menit|jam)`, "i"));
    if (volAsk) {
      const seconds = parseIdNumber(volAsk[2]) * TIME_TO_SECONDS[volAsk[3]];
      const liters = debitPerSec * seconds;
      const out = volAsk[1] === "liter" ? liters : liters * 1000;
      const unitLabel = volAsk[1] === "liter" ? "liter" : "mililiter";
      return result(
        `${formatIdNumber(out)} ${unitLabel}`,
        `Volume = debit x waktu = ${formatIdNumber(debitPerSec)} liter/detik x ${formatIdNumber(seconds)} detik = ${formatIdNumber(out)} ${unitLabel}.`,
        "FISIKA"
      );
    }
    // Asked duration to fill a known volume: "bak 600 liter ... berapa menit sampai penuh?"
    const volumeMatch = clean.match(new RegExp(`(?:berisi|bervolume|volume(?:nya)?|sebanyak|kapasitas(?:nya)?)\\s+${NUM}\\s*(liter|ml|mililiter|m3|meter kubik)`, "i")) ||
      clean.match(new RegExp(`${NUM}\\s*(liter|ml|mililiter)\\b[^?]*?\\bberapa\\s+(detik|menit|jam)\\b`, "i"));
    const timeAsk = clean.match(/berapa\s+(detik|menit|jam)\b/);
    if (volumeMatch && timeAsk) {
      const liters = toLiters(parseIdNumber(volumeMatch[1]), volumeMatch[2]);
      const seconds = liters / debitPerSec;
      const out = seconds / TIME_TO_SECONDS[timeAsk[1]];
      return result(
        `${formatIdNumber(out)} ${timeAsk[1]}`,
        `Waktu = volume / debit = ${formatIdNumber(liters)} liter / ${formatIdNumber(debitPerSec)} liter/detik = ${formatIdNumber(out)} ${timeAsk[1]}.`,
        "FISIKA"
      );
    }
    return null;
  }

  // Asked debit from volume + time: "600 liter dalam 10 menit, berapa debitnya (liter per menit)?"
  const askDebit = clean.match(new RegExp(`${NUM}\\s*(liter|ml|mililiter)\\b[^?]*?\\bdalam\\s+(?:waktu\\s+)?${NUM}\\s*(detik|menit|jam)\\b[^?]*?berapa\\s+debit`, "i"));
  if (askDebit) {
    const liters = toLiters(parseIdNumber(askDebit[1]), askDebit[2]);
    const seconds = parseIdNumber(askDebit[3]) * TIME_TO_SECONDS[askDebit[4]];
    const perUnit = clean.match(/liter\s*(?:per|\/)\s*(detik|menit|jam)/);
    const unit = perUnit ? perUnit[1] : askDebit[4];
    const out = (liters / seconds) * TIME_TO_SECONDS[unit];
    return result(
      `${formatIdNumber(out)} liter per ${unit}`,
      `Debit = volume / waktu = ${formatIdNumber(liters)} liter / ${formatIdNumber(parseIdNumber(askDebit[3]))} ${askDebit[4]} = ${formatIdNumber(out)} liter per ${unit}.`,
      "FISIKA"
    );
  }
  return null;
}

// ============================================================================
// 3. TRAVEL TIME (t = s / v)
// ============================================================================

export function solveTravelTime(text: string): MathResult | null {
  const clean = text.toLowerCase();
  if (!/\bkecepatan\b/.test(clean)) return null;
  const speedMatch = clean.match(new RegExp(`kecepatan(?:\\s+rata-rata)?\\s+(?:sebesar\\s+)?${NUM}\\s*(km\\/jam|km per jam|m\\/detik|meter per detik)`, "i"));
  if (!speedMatch) return null;
  const statedDist = clean.match(new RegExp(`(?:menempuh|jarak(?:nya)?|sejauh)\\s+(?:jarak\\s+)?${NUM}\\s*(km|kilometer|m|meter)\\b`, "i"));
  const lengths = statedDist
    ? []
    : [...clean.matchAll(new RegExp(`${NUM}\\s*(km|kilometer|m|meter)\\b(?!\\s*(?:\\/|per\\b))`, "gi"))].map((m) =>
        m[2] === "m" || m[2] === "meter" ? parseIdNumber(m[1]) / 1000 : parseIdNumber(m[1])
      );
  // Two or more lengths without a stated distance: only a body fully crossing a
  // structure has a known answer (own length + structure length). Otherwise abstain.
  const crossesFully =
    lengths.length === 2 &&
    /\b(?:melintasi|melewati|melalui|menyeberangi)\b/.test(clean) &&
    /\b(?:jembatan|terowongan|peron)\b/.test(clean) &&
    /\b(?:sepanjang|panjang(?:nya)?)\b/.test(clean) &&
    !/\b(?:di\s+dalam|berpapasan|menyusul|menyalip|berlawanan)\b/.test(clean);
  if (lengths.length > 1 && !crossesFully) return null;
  const distMatch =
    statedDist ||
    clean.match(new RegExp(`${NUM}\\s*(km|kilometer|m|meter)\\b[^?]*?kecepatan`, "i"));
  if (!distMatch) return null;
  // Must actually ask for time.
  const timeAsk = clean.match(/berapa\s+(?:lama\s+)?(?:waktu|jam|menit|detik)\b/) ||
    clean.match(/\bwaktu\s+yang\s+(?:dibutuhkan|diperlukan|ditempuh)\b/);
  if (!timeAsk) return null;

  let distKm = parseIdNumber(distMatch[1]);
  if (distMatch[2] === "m" || distMatch[2] === "meter") distKm /= 1000;
  if (crossesFully) distKm = lengths[0] + lengths[1];
  let speedKmh = parseIdNumber(speedMatch[1]);
  if (speedMatch[2].startsWith("m/") || speedMatch[2].startsWith("meter")) speedKmh *= 3.6;
  if (speedKmh <= 0) return null;
  const hours = distKm / speedKmh;

  const askedUnit = /berapa\s+(?:lama\s+)?menit\b/.test(clean)
    ? "menit"
    : /berapa\s+(?:lama\s+)?detik\b/.test(clean)
      ? "detik"
      : "jam";
  const out = askedUnit === "menit" ? hours * 60 : askedUnit === "detik" ? hours * 3600 : hours;
  return result(
    `${formatIdNumber(out)} ${askedUnit}`,
    `Waktu = jarak / kecepatan = ${formatIdNumber(distKm)} km / ${formatIdNumber(speedKmh)} km/jam = ${formatIdNumber(out)} ${askedUnit}.`,
    "FISIKA"
  );
}

// ============================================================================
// 4. REVERSE PERCENTAGE (harga awal)
// ============================================================================

export function solveReversePercentage(text: string): MathResult | null {
  const clean = text.toLowerCase();
  if (!/%/.test(clean)) return null;
  if (!/\b(awal(?:nya)?|semula|sebelum(?:nya)?|harga\s+beli(?:nya)?|modal(?:nya)?)\b/.test(clean)) return null;

  const money = String.raw`rp\.?\s*${NUM}`;
  // "naik 20% menjadi Rp360.000. Berapa harga awalnya?"
  // "setelah didiskon 25% harganya menjadi Rp150.000, berapa harga semula?"
  const m = clean.match(
    new RegExp(
      `\\b(naik|dinaikkan|bertambah|meningkat|turun|diturunkan|berkurang|didiskon|diskon|dipotong|keuntungan|untung|kerugian|rugi)\\b[^?%]*?${NUM}\\s*%[^?]*?(?:menjadi|sebesar|seharga|dijual(?:\\s+dengan\\s+harga)?|harga(?:nya)?)\\s*${money}`,
      "i"
    )
  ) || clean.match(
    new RegExp(
      `\\b(keuntungan|untung|kerugian|rugi)\\s+(?:sebesar\\s+)?${NUM}\\s*%[^?]*?${money}`,
      "i"
    )
  );
  if (!m) return null;
  const direction = m[1].toLowerCase();
  const pct = parseIdNumber(m[2]);
  const finalPrice = parseIdNumber(m[3]);
  const isUp = /^(naik|dinaikkan|bertambah|meningkat|keuntungan|untung)$/.test(direction);
  const factor = isUp ? 1 + pct / 100 : 1 - pct / 100;
  if (factor <= 0) return null;
  const initial = finalPrice / factor;
  const label = /\bharga\s+beli\b/.test(clean) ? "Harga beli" : /\bmodal\b/.test(clean) ? "Modal awal" : "Harga awal";
  return result(
    formatRupiah(initial),
    `${label} = ${formatRupiah(finalPrice)} / ${formatIdNumber(factor, 4)} = ${formatRupiah(initial)} (setelah ${isUp ? "naik" : "turun"} ${formatIdNumber(pct)}%).`
  );
}

// ============================================================================
// 5. RATIO WITH KNOWN SUM / DIFFERENCE
// ============================================================================

export function solveRatioSumDifference(text: string): MathResult | null {
  const clean = text.toLowerCase();
  if (!/\bperbandingan\b/.test(clean)) return null;
  const ratioMatch = clean.match(/perbandingan\s+(?:[a-z]+\s+)?([a-z]+)\s+dan\s+([a-z]+)\s+(?:adalah\s+)?(\d+)\s*:\s*(\d+)/i) ||
    clean.match(/perbandingan[^?]*?(\d+)\s*:\s*(\d+)/i);
  if (!ratioMatch) return null;

  let nameA: string | null = null;
  let nameB: string | null = null;
  let r1: number;
  let r2: number;
  if (ratioMatch.length === 5 && ratioMatch[3] !== undefined && /[a-z]/.test(ratioMatch[1])) {
    nameA = ratioMatch[1];
    nameB = ratioMatch[2];
    r1 = parseInt(ratioMatch[3], 10);
    r2 = parseInt(ratioMatch[4], 10);
  } else {
    r1 = parseInt(ratioMatch[1], 10);
    r2 = parseInt(ratioMatch[2], 10);
  }
  if (!r1 || !r2 || r1 === r2) return null;

  const kindMatch = clean.match(/\b(jumlah|total|selisih|beda)\b[^?]*?(rp\.?\s*)?(\d+(?:[.,]\d+)*)/i);
  if (!kindMatch) return null;
  const isSum = kindMatch[1] === "jumlah" || kindMatch[1] === "total";
  const isMoney = Boolean(kindMatch[2]) || /\brp\.?\b/.test(clean) || /\buang\b/.test(clean);
  const total = parseIdNumber(kindMatch[3]);
  const parts = isSum ? r1 + r2 : Math.abs(r1 - r2);
  if (parts === 0) return null;
  const unitValue = total / parts;
  const valA = unitValue * r1;
  const valB = unitValue * r2;
  const fmt = (v: number) => (isMoney ? formatRupiah(v) : formatIdNumber(v));

  // Who is asked? Look for either name in the final "berapa ...?" clause
  // (handles "berapa uang Budi?" and "berapa kelereng Dodi?" alike).
  const askClause = clean.slice(clean.lastIndexOf("berapa"));
  const asked =
    nameA && new RegExp(`\\b${nameA}\\b`).test(askClause)
      ? nameA
      : nameB && new RegExp(`\\b${nameB}\\b`).test(askClause)
        ? nameB
        : undefined;
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (nameA && asked === nameA) {
    return result(fmt(valA), `Jumlah bagian ${isSum ? `${r1}+${r2}` : `|${r1}-${r2}|`} = ${parts}; 1 bagian = ${fmt(unitValue)}; bagian ${cap(nameA)} = ${r1} x ${fmt(unitValue)} = ${fmt(valA)}.`);
  }
  if (nameB && asked === nameB) {
    return result(fmt(valB), `Jumlah bagian ${isSum ? `${r1}+${r2}` : `|${r1}-${r2}|`} = ${parts}; 1 bagian = ${fmt(unitValue)}; bagian ${cap(nameB)} = ${r2} x ${fmt(unitValue)} = ${fmt(valB)}.`);
  }
  if (/\byang\s+lebih\s+besar\b/.test(clean)) {
    const bigger = valA > valB ? valA : valB;
    return result(fmt(bigger), `1 bagian = ${fmt(unitValue)}; bagian yang lebih besar = ${Math.max(r1, r2)} x ${fmt(unitValue)} = ${fmt(bigger)}.`);
  }
  if (/\byang\s+lebih\s+(?:kecil|sedikit)\b/.test(clean)) {
    const smaller = valA < valB ? valA : valB;
    return result(fmt(smaller), `1 bagian = ${fmt(unitValue)}; bagian yang lebih kecil = ${Math.min(r1, r2)} x ${fmt(unitValue)} = ${fmt(smaller)}.`);
  }
  if (nameA && nameB && /\bmasing-masing\b/.test(clean)) {
    return result(
      `${cap(nameA)} ${fmt(valA)}, ${cap(nameB)} ${fmt(valB)}`,
      `1 bagian = ${fmt(unitValue)}; ${cap(nameA)} = ${r1} bagian = ${fmt(valA)}, ${cap(nameB)} = ${r2} bagian = ${fmt(valB)}.`
    );
  }
  return null; // asked party unclear -> escalate rather than guess
}

// ============================================================================
// 6. MAP SCALE, ALL DIRECTIONS
// ============================================================================

export function solveMapScale(text: string): MathResult | null {
  const clean = text.toLowerCase();
  if (!/\bskala\b/.test(clean)) return null;
  const scaleMatch = clean.match(/skala(?:\s+peta)?\s*(?:adalah\s*)?1\s*:\s*(\d+(?:[.,]\d+)*)/i);
  const realMatch = clean.match(new RegExp(`jarak\\s+sebenarnya\\s+(?:adalah\\s+)?${NUM}\\s*(km|kilometer|m|meter|cm)\\b`, "i"));
  const mapMatch = clean.match(new RegExp(`jarak\\s+(?:pada\\s+)?peta\\s+(?:adalah\\s+)?${NUM}\\s*(cm|mm|m|meter)\\b`, "i"));
  const toCm = (v: number, unit: string) =>
    unit === "km" || unit === "kilometer" ? v * 100000 : unit === "m" || unit === "meter" ? v * 100 : unit === "mm" ? v / 10 : v;

  // Asked map distance: "jarak sebenarnya 30 km, skala 1:500.000, berapa jarak pada peta dalam cm?"
  if (scaleMatch && realMatch && /berapa\s+jarak\s+(?:pada\s+)?peta/.test(clean)) {
    const scale = parseIdNumber(scaleMatch[1]);
    const realCm = toCm(parseIdNumber(realMatch[1]), realMatch[2]);
    const mapCm = realCm / scale;
    const askedMm = /dalam\s+mm\b/.test(clean);
    const out = askedMm ? mapCm * 10 : mapCm;
    const unit = askedMm ? "mm" : "cm";
    return result(
      `${formatIdNumber(out)} ${unit}`,
      `Jarak pada peta = jarak sebenarnya / skala = ${formatIdNumber(realCm)} cm / ${formatIdNumber(scale)} = ${formatIdNumber(out)} ${unit}.`
    );
  }
  // Asked real distance with explicit requested unit.
  if (scaleMatch && mapMatch && /berapa\s+jarak\s+sebenarnya/.test(clean)) {
    const scale = parseIdNumber(scaleMatch[1]);
    const realCm = toCm(parseIdNumber(mapMatch[1]), mapMatch[2]) * scale;
    const asked = clean.match(/dalam\s+(km|kilometer|m|meter|cm)\b/);
    const unit = asked ? asked[1] : realCm >= 100000 ? "km" : "m";
    const out = unit === "km" || unit === "kilometer" ? realCm / 100000 : unit === "cm" ? realCm : realCm / 100;
    const display = unit === "kilometer" ? "km" : unit === "meter" ? "m" : unit;
    return result(
      `${formatIdNumber(out)} ${display}`,
      `Jarak sebenarnya = jarak pada peta x skala = ${formatIdNumber(toCm(parseIdNumber(mapMatch[1]), mapMatch[2]))} cm x ${formatIdNumber(scale)} = ${formatIdNumber(out)} ${display}.`
    );
  }
  // Asked scale from both distances (either order).
  if (!scaleMatch && realMatch && mapMatch && /berapa\s+skala|skala(?:nya)?\s+(?:peta\s+)?(?:adalah|berapa)/.test(clean)) {
    const realCm = toCm(parseIdNumber(realMatch[1]), realMatch[2]);
    const mapCm = toCm(parseIdNumber(mapMatch[1]), mapMatch[2]);
    if (mapCm <= 0) return null;
    const scale = realCm / mapCm;
    return result(
      `1 : ${formatIdNumber(scale)}`,
      `Skala = jarak pada peta : jarak sebenarnya = ${formatIdNumber(mapCm)} cm : ${formatIdNumber(realCm)} cm = 1 : ${formatIdNumber(scale)}.`
    );
  }
  return null;
}

// ============================================================================
// 7. UNIT-PRICE PROPORTION (perbandingan senilai harga)
// ============================================================================

export function solveUnitPriceProportion(text: string): MathResult | null {
  const clean = text.toLowerCase();
  // "3 kg beras harganya Rp45.000. Berapa harga 7 kg beras?"
  const m = clean.match(
    new RegExp(
      `${NUM}\\s*(kg|kilogram|gram|liter|buah|lusin|meter|m)\\b[^?]*?(?:harganya|seharga|dengan\\s+harga|dijual)\\s+rp\\.?\\s*${NUM}[^?]*?berapa\\s+(?:harga|rupiah)[^?]*?${NUM}\\s*(kg|kilogram|gram|liter|buah|lusin|meter|m)\\b`,
      "i"
    )
  );
  if (m) {
    const qty1 = parseIdNumber(m[1]);
    const price1 = parseIdNumber(m[3]);
    const qty2 = parseIdNumber(m[4]);
    // Same unit family only (kg vs gram converted).
    const norm = (q: number, u: string) => (u === "gram" ? q / 1000 : u === "kilogram" ? q : q);
    const family = (u: string) => (u === "kg" || u === "kilogram" || u === "gram" ? "massa" : u === "m" || u === "meter" ? "panjang" : u);
    if (family(m[2]) !== family(m[5]) || qty1 <= 0) return null;
    const price2 = (price1 / norm(qty1, m[2])) * norm(qty2, m[5]);
    return result(
      formatRupiah(price2),
      `Harga per ${m[2]} = ${formatRupiah(price1)} / ${formatIdNumber(qty1)} = ${formatRupiah(price1 / norm(qty1, m[2]))}; harga ${formatIdNumber(qty2)} ${m[5]} = ${formatRupiah(price2)}.`
    );
  }
  // Reverse: "harga 1 kg beras Rp15.000, dengan Rp60.000 dapat berapa kg?"
  const rev = clean.match(
    new RegExp(
      `harga\\s+(?:per\\s+)?${NUM}?\\s*(kg|kilogram|liter|buah)\\b[^?]*?rp\\.?\\s*${NUM}[^?]*?(?:dengan|uang)\\s+rp\\.?\\s*${NUM}[^?]*?berapa\\s+(kg|kilogram|liter|buah)`,
      "i"
    )
  );
  if (rev) {
    const perQty = rev[1] ? parseIdNumber(rev[1]) : 1;
    const unitPrice = parseIdNumber(rev[3]) / perQty;
    const money = parseIdNumber(rev[4]);
    if (unitPrice <= 0) return null;
    const qty = money / unitPrice;
    return result(
      `${formatIdNumber(qty)} ${rev[5]}`,
      `Harga per ${rev[2]} = ${formatRupiah(unitPrice)}; ${formatRupiah(money)} / ${formatRupiah(unitPrice)} = ${formatIdNumber(qty)} ${rev[5]}.`
    );
  }
  return null;
}

// ============================================================================
// 8. FACTORS / PRIME FACTORS / BOUNDED MULTIPLES
// ============================================================================

export function solveFactors(text: string): MathResult | null {
  const clean = text.toLowerCase();
  const primeFactorMatch = clean.match(/faktor(?:isasi)?\s+prima\s+(?:dari\s+)?(\d{1,7})\b/);
  if (primeFactorMatch) {
    let n = parseInt(primeFactorMatch[1], 10);
    if (n < 2) return null;
    const parts: string[] = [];
    for (let p = 2; p * p <= n; p++) {
      let count = 0;
      while (n % p === 0) { n /= p; count++; }
      if (count === 1) parts.push(String(p));
      else if (count > 1) parts.push(`${p}^${count}`);
    }
    if (n > 1) parts.push(String(n));
    return result(parts.join(" x "), `Faktorisasi prima dari ${primeFactorMatch[1]} adalah ${parts.join(" x ")}.`);
  }
  const factorMatch = clean.match(/\bfaktor\s+(?:dari\s+)?(\d{1,7})\b(?!\s*(?:prima|persekutuan))/);
  if (factorMatch && /\b(apa\s+saja|adalah|sebutkan|tentukan|berapa)\b/.test(clean) && !/\bfpb\b|\bfaktor\s+persekutuan/.test(clean)) {
    const n = parseInt(factorMatch[1], 10);
    if (n < 1) return null;
    const factors: number[] = [];
    for (let i = 1; i * i <= n; i++) {
      if (n % i === 0) {
        factors.push(i);
        if (i * i !== n) factors.push(n / i);
      }
    }
    factors.sort((a, b) => a - b);
    if (/\bberapa\s+(?:banyak\s+)?faktor\b/.test(clean) || /\bbanyaknya\s+faktor\b/.test(clean)) {
      return result(`${factors.length}`, `Faktor dari ${n} adalah ${factors.join(", ")}, sebanyak ${factors.length} faktor.`);
    }
    return result(factors.join(", "), `Faktor dari ${n} adalah ${factors.join(", ")}.`);
  }
  const multipleMatch = clean.match(/kelipatan\s+(\d{1,4})\s+(?:yang\s+)?(?:kurang\s+dari|di\s+bawah)\s+(\d{1,6})/);
  if (multipleMatch) {
    const base = parseInt(multipleMatch[1], 10);
    const limit = parseInt(multipleMatch[2], 10);
    if (base <= 0 || limit / base > 200) return null;
    const multiples: number[] = [];
    for (let v = base; v < limit; v += base) multiples.push(v);
    return result(multiples.join(", "), `Kelipatan ${base} yang kurang dari ${limit} adalah ${multiples.join(", ")}.`);
  }
  return null;
}

// ============================================================================
// 9. DAY-OF-WEEK OFFSETS
// ============================================================================

const DAYS = ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu", "minggu"];
const DAY_DISPLAY: Record<string, string> = {
  senin: "Senin", selasa: "Selasa", rabu: "Rabu", kamis: "Kamis",
  jumat: "Jumat", sabtu: "Sabtu", minggu: "Minggu",
};

export function solveDayOffset(text: string): MathResult | null {
  const clean = text.toLowerCase();
  const dayAlt = DAYS.join("|");
  const shift = (day: string, offset: number) => {
    const idx = DAYS.indexOf(day);
    return DAY_DISPLAY[DAYS[(((idx + offset) % 7) + 7) % 7]];
  };
  // "Jika hari ini hari Rabu, 10 hari lagi hari apa?" / "... 3 hari yang lalu hari apa?"
  let m = clean.match(new RegExp(`hari\\s+ini\\s+(?:adalah\\s+)?(?:hari\\s+)?(${dayAlt})\\b[^?]*?(\\d{1,6})\\s+hari\\s+(lagi|kemudian|setelahnya|yang\\s+lalu|sebelumnya|lalu)`, "i"));
  if (m) {
    const offset = parseInt(m[2], 10) * (/lalu|sebelum/.test(m[3]) ? -1 : 1);
    const answer = shift(m[1], offset);
    return result(answer, `${formatIdNumber(Math.abs(offset))} hari ${offset >= 0 ? "setelah" : "sebelum"} hari ${DAY_DISPLAY[m[1]]}: ${formatIdNumber(Math.abs(offset))} mod 7 = ${Math.abs(offset) % 7}, jadi hari ${answer}.`);
  }
  // "100 hari setelah hari Senin adalah hari apa?" / "5 hari sebelum hari Jumat..."
  m = clean.match(new RegExp(`(\\d{1,6})\\s+hari\\s+(setelah|sebelum)\\s+(?:hari\\s+)?(${dayAlt})\\b`, "i"));
  if (m) {
    const offset = parseInt(m[1], 10) * (m[2] === "sebelum" ? -1 : 1);
    const answer = shift(m[3], offset);
    return result(answer, `${formatIdNumber(Math.abs(offset))} hari ${offset >= 0 ? "setelah" : "sebelum"} hari ${DAY_DISPLAY[m[3]]} adalah hari ${answer} (${formatIdNumber(Math.abs(offset))} mod 7 = ${Math.abs(offset) % 7}).`);
  }
  // "Jika hari ini Senin, besok/lusa/kemarin hari apa?"
  m = clean.match(new RegExp(`hari\\s+ini\\s+(?:adalah\\s+)?(?:hari\\s+)?(${dayAlt})\\b[^?]*?\\b(besok|lusa|kemarin)\\b`, "i"));
  if (m) {
    const offset = m[2] === "besok" ? 1 : m[2] === "lusa" ? 2 : -1;
    const answer = shift(m[1], offset);
    return result(answer, `Hari ini ${DAY_DISPLAY[m[1]]}, maka ${m[2]} adalah hari ${answer}.`);
  }
  return null;
}

// ============================================================================
// 10. NEXT-TERM SEQUENCES
// ============================================================================

export function solveNextTermSequence(text: string): MathResult | null {
  const clean = text.toLowerCase();
  const continuation = /\b(berikutnya|selanjutnya|berikut|lanjutannya|dilanjutkan|dilanjut|lanjutkan|lanjutan|diteruskan|teruskan)\b/.test(clean);
  if (!continuation) return null;
  // Structural gate: either an explicit sequence noun, or a bare number list
  // plus a continuation verb ("2, 5, 11, 23 dilanjutkan ..."). A list alone
  // (prices, years, scores) never triggers this solver.
  if (!/\b(pola|barisan|deret|suku|bilangan|angka)\b/.test(clean) && !/(-?\d+(?:\s*,\s*-?\d+){3,})/.test(clean)) return null;
  const listMatch = clean.match(/(-?\d+(?:\s*,\s*-?\d+){3,})/);
  if (!listMatch) return null;
  const terms = listMatch[1].split(",").map((s) => parseInt(s.trim(), 10));
  if (terms.length < 4 || terms.some((t) => Number.isNaN(t))) return null;

  const diffs = terms.slice(1).map((t, i) => t - terms[i]);
  // Arithmetic
  if (diffs.every((d) => d === diffs[0])) {
    const next = terms[terms.length - 1] + diffs[0];
    return result(formatIdNumber(next), `Barisan aritmetika dengan beda ${diffs[0]}; suku berikutnya = ${terms[terms.length - 1]} + ${diffs[0]} = ${next}.`);
  }
  // Geometric (integer ratio)
  if (terms.every((t) => t !== 0) && terms[1] % terms[0] === 0) {
    const ratio = terms[1] / terms[0];
    if (ratio !== 1 && terms.every((t, i) => i === 0 || t === terms[i - 1] * ratio)) {
      const next = terms[terms.length - 1] * ratio;
      return result(formatIdNumber(next), `Barisan geometri dengan rasio ${ratio}; suku berikutnya = ${terms[terms.length - 1]} x ${ratio} = ${next}.`);
    }
  }
  // Multiply-add pattern (x*a + b, differences multiply by a each step):
  // derive a,b from the first two transitions, then require EVERY term to
  // fit exactly. Integer a in [2..9] and integer b only; anything else
  // escalates instead of guessing a pattern from partial resemblance.
  if (terms.length >= 4 && terms[1] !== terms[0]) {
    const numerator = terms[2] - terms[1];
    const denominator = terms[1] - terms[0];
    if (denominator !== 0 && numerator % denominator === 0) {
      const a = numerator / denominator;
      const b = terms[1] - a * terms[0];
      if (Number.isInteger(a) && a >= 2 && a <= 9 && Number.isInteger(b) &&
          terms.every((t, i) => i === 0 || t === a * terms[i - 1] + b)) {
        const next = a * terms[terms.length - 1] + b;
        return result(
          formatIdNumber(next),
          `Pola bilangan dikali ${a} lalu ${b >= 0 ? `ditambah ${b}` : `dikurangi ${Math.abs(b)}`} setiap langkah; suku berikutnya = ${terms[terms.length - 1]} x ${a} ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = ${next}.`
        );
      }
    }
  }
  // Constant second difference (quadratic pattern)
  const secondDiffs = diffs.slice(1).map((d, i) => d - diffs[i]);
  if (secondDiffs.length >= 2 && secondDiffs.every((d) => d === secondDiffs[0]) && secondDiffs[0] !== 0) {
    const nextDiff = diffs[diffs.length - 1] + secondDiffs[0];
    const next = terms[terms.length - 1] + nextDiff;
    return result(
      formatIdNumber(next),
      `Selisih antar suku bertambah ${secondDiffs[0]} setiap langkah (${diffs.join(", ")}), selisih berikutnya ${nextDiff}; suku berikutnya = ${terms[terms.length - 1]} + ${nextDiff} = ${next}.`
    );
  }
  return null;
}

// ============================================================================
// 11. STABLE GENERAL KNOWLEDGE PATTERNS
// ============================================================================

const ORGAN_FUNCTIONS: Array<{ pattern: RegExp; answer: string; explanation: string }> = [
  { pattern: /\borgan\b[^?]*\bmemompa\s+darah\b/i, answer: "Jantung", explanation: "Organ yang memompa darah ke seluruh tubuh adalah jantung." },
  { pattern: /\borgan\b[^?]*\b(?:menyaring|memfiltrasi)\s+darah\b/i, answer: "Ginjal", explanation: "Organ yang menyaring darah dan menghasilkan urine adalah ginjal." },
  { pattern: /\borgan\s+pernapasan\b/i, answer: "Paru-paru", explanation: "Organ pernapasan utama manusia adalah paru-paru." },
  { pattern: /\borgan\s+(?:tubuh\s+)?terbesar\b/i, answer: "Kulit", explanation: "Organ terbesar pada tubuh manusia adalah kulit." },
  { pattern: /\b(?:bagian\s+otak|otak)\b[^?]*\bkeseimbangan\b/i, answer: "Otak kecil (serebelum)", explanation: "Bagian otak yang mengatur keseimbangan tubuh adalah otak kecil (serebelum)." },
  { pattern: /\b(?:sel|komponen|bagian)\s+darah\b[^?]*\b(?:mengangkut|membawa|mengedarkan)\s+oksigen\b/i, answer: "Sel darah merah (eritrosit)", explanation: "Sel darah yang mengangkut oksigen adalah sel darah merah (eritrosit), dibantu hemoglobin." },
  { pattern: /\bvitamin\b[^?]*\bsinar\s+matahari\b/i, answer: "Vitamin D", explanation: "Vitamin yang dihasilkan kulit dengan bantuan sinar matahari adalah vitamin D." },
  { pattern: /\borgan\b[^?]*\b(?:menghasilkan|memproduksi|membuat)\s+(?:hormon\s+)?insulin\b/i, answer: "Pankreas", explanation: "Organ yang menghasilkan hormon insulin adalah pankreas." },
  { pattern: /\borgan\b[^?]*\bmenyerap\s+(?:sari(?:-sari)?\s+makanan|nutrisi|zat\s+makanan)\b/i, answer: "Usus halus", explanation: "Organ yang menyerap sari-sari makanan adalah usus halus." },
  { pattern: /\borgan\b[^?]*\b(?:memproduksi|menghasilkan|membuat)\s+(?:cairan\s+)?empedu\b/i, answer: "Hati", explanation: "Organ yang memproduksi cairan empedu adalah hati." },
  { pattern: /\borgan\b[^?]*\b(?:pertukaran\s+(?:gas|oksigen)|bernapas|pernapasan)\b/i, answer: "Paru-paru", explanation: "Organ pernapasan tempat pertukaran oksigen dan karbon dioksida adalah paru-paru." },
  { pattern: /\borgan\b[^?]*\b(?:menetralkan|menetralisir|detoksifikasi)\s+racun\b/i, answer: "Hati", explanation: "Organ yang menetralkan racun dalam tubuh adalah hati." },
  { pattern: /\borgan\b[^?]*\b(?:mencerna|pencernaan)\s+makanan\b/i, answer: "Lambung", explanation: "Organ pencernaan yang mencerna makanan dengan asam dan enzim adalah lambung." },
  { pattern: /\bzat\b[^?]*\b(?:membuat|memberi(?:kan)?|menyebabkan)\b[^?]*\bdaun\b[^?]*\bhijau\b|\bzat\s+hijau\s+daun\b|\bpigmen\s+hijau\b[^?]*\bdaun\b/i, answer: "Klorofil", explanation: "Zat hijau daun yang berperan dalam fotosintesis adalah klorofil." },
  { pattern: /\bwayang\s+kulit\b[^?]*\b(?:berasal|asli|dari\s+daerah|daerah\s+mana)\b/i, answer: "Jawa", explanation: "Wayang kulit berasal dari Jawa." },
  { pattern: /\bwayang\s+golek\b[^?]*\b(?:berasal|asli|dari\s+daerah|daerah\s+mana)\b/i, answer: "Sunda (Jawa Barat)", explanation: "Wayang golek berasal dari Sunda, Jawa Barat." },
  { pattern: /\bwayang\s+orang\b[^?]*\b(?:berasal|asli|dari\s+daerah|daerah\s+mana)\b/i, answer: "Jawa", explanation: "Wayang orang berasal dari Jawa." },
  { pattern: /\bangklung\b[^?]*\b(?:berasal|asli|dari\s+daerah|daerah\s+mana)\b/i, answer: "Sunda (Jawa Barat)", explanation: "Angklung berasal dari Sunda, Jawa Barat." },
  { pattern: /\brendang\b[^?]*\b(?:berasal|asli|dari\s+daerah|daerah\s+mana)\b/i, answer: "Minangkabau (Sumatera Barat)", explanation: "Rendang berasal dari Minangkabau, Sumatera Barat." },
];

const RANKED_SUPERLATIVES: Array<{ pattern: RegExp; answer: string; explanation: string }> = [
  { pattern: /\bgunung\s+tertinggi\s+kedua\b/i, answer: "Gunung K2", explanation: "Gunung tertinggi kedua di dunia setelah Everest adalah K2 (8.611 mdpl)." },
  { pattern: /\bplanet\s+terbesar\s+kedua\b/i, answer: "Saturnus", explanation: "Planet terbesar kedua di tata surya setelah Jupiter adalah Saturnus." },
  { pattern: /\bnegara\s+terluas\s+kedua\b/i, answer: "Kanada", explanation: "Negara terluas kedua di dunia setelah Rusia adalah Kanada." },
  { pattern: /\bsamudra\s+terluas\s+kedua\b/i, answer: "Samudra Atlantik", explanation: "Samudra terluas kedua di dunia setelah Pasifik adalah Samudra Atlantik." },
  { pattern: /\bpulau\s+terbesar\s+kedua\b/i, answer: "Pulau Nugini", explanation: "Pulau terbesar kedua di dunia setelah Greenland adalah Pulau Nugini." },
  { pattern: /\bsamudra\s+terkecil\b/i, answer: "Samudra Arktik", explanation: "Samudra terkecil di dunia adalah Samudra Arktik." },
  { pattern: /\bsungai\s+terpanjang\s+kedua\b/i, answer: "Sungai Amazon", explanation: "Sungai terpanjang kedua di dunia setelah Nil adalah Sungai Amazon (terbesar berdasarkan volume air)." },
  { pattern: /\bnegara\b[^?]*\bpenduduk\s+terbanyak\b/i, answer: "India", explanation: "Negara dengan jumlah penduduk terbanyak di dunia saat ini adalah India (melewati Tiongkok sejak 2023)." },
  { pattern: /\bpenemu\s+teleskop\b/i, answer: "Hans Lippershey", explanation: "Penemu teleskop adalah Hans Lippershey (1608); Galileo Galilei kemudian mengembangkannya untuk astronomi." },
];

export function solveEngineBoostKnowledge(text: string): MathResult | null {
  const clean = text.toLowerCase();
  if (asksForOrganelle(clean)) return null;
  // Negation questions must not be answered by a positive fact pattern.
  if (/\b(bukan|kecuali|tidak\s+termasuk|selain)\b/.test(clean)) return null;
  for (const entry of [...ORGAN_FUNCTIONS, ...RANKED_SUPERLATIVES]) {
    if (entry.pattern.test(clean)) {
      return result(entry.answer, entry.explanation, "PENGETAHUAN UMUM");
    }
  }
  return null;
}

// ============================================================================
// 12. ANSWER-TARGET VALIDATOR
// ============================================================================

/**
 * Reject local answers whose type cannot answer the question word.
 * Returns false only for clear mismatches; anything uncertain passes so
 * existing correct behaviour is preserved. A rejected answer escalates
 * to AI instead of being shown confidently wrong.
 */
export function validateAnswerTarget(question: string, answer: string): boolean {
  const q = question.toLowerCase();
  const a = answer.trim();
  if (!a || /tidak\s+(?:dapat\s+)?dipastikan|tidak\s+pasti/i.test(a)) return true;

  const isBareRatioOrFraction = /^-?\d+\s*[:/]\s*\d+$/.test(a);

  // Asked a map distance, got a scale/ratio ("1/500000").
  if (/berapa\s+jarak\s+(?:pada\s+)?peta/.test(q) && isBareRatioOrFraction) return false;
  // Asked a real distance, got a ratio.
  if (/berapa\s+jarak\s+sebenarnya/.test(q) && isBareRatioOrFraction) return false;
  // Asked money (uang/harga with Rp context), got a bare fraction ("3/5").
  if (/\bberapa\s+(?:uang|harga)\b/.test(q) && isBareRatioOrFraction) return false;
  // Asked an explicit physical unit, got a bare fraction with no unit.
  if (
    /berapa\b[^?]*\bdalam\s+(?:cm|mm|km|meter|gram|kg|liter|mililiter|menit|jam|detik)\b/.test(q) &&
    isBareRatioOrFraction
  ) {
    return false;
  }
  // Asked "tahun berapa", answer carries no 4-digit year.
  if (/\btahun\s+berapa\b/.test(q) && !/\b(1\d{3}|20\d{2})\b/.test(a)) return false;

  // Asked pH / pOH value (not concentration/molarity/ratio), got a bare fraction or scientific power.
  const asksPhValue =
    /\b(?:nilai\s+)?p(?:h|oh)\b/i.test(q) &&
    !/\b(?:konsentrasi|molaritas|molar|rasio|perbandingan)\s+(?:ion|h\+|oh[-–−]|larutan|asam|basa)\b/i.test(q) &&
    !/\b(?:berapa|berapakah|tentukan|hitung)\s+(?:konsentrasi|molaritas)\b/i.test(q);
  if (asksPhValue && (isBareRatioOrFraction || /^10\s*\^\s*-?\d+$/i.test(a) || /\b\d+(?:[.,]\d+)?\s*[x×*]\s*10\s*\^/i.test(a))) {
    return false;
  }

  // Asked for a gas/molecule/compound (not an atmospheric layer), got a layer name.
  const asksGasNotLayer =
    /\b(?:gas|molekul|senyawa|zat)\s+(?:apa|apakah|mana|manakah|yang|utama|pembentuk|penyerap)\b/i.test(q) &&
    !/\b(?:lapisan\s+(?:atmosfer\s+)?(?:apa|apakah|mana|manakah)|(?:pada|di)\s+lapisan\s+(?:apa|apakah|mana|manakah))\b/i.test(q);
  if (asksGasNotLayer && /\b(?:troposfer|stratosfer|mesosfer|termosfer|ionosfer|eksosfer|atmosfer)\b/i.test(a)) {
    return false;
  }

  return true;
}


// ============================================================================
// 13. WORD-PROBLEM MATH (diskon, jarak, persegi panjang, pekerja, berurutan)
// Common cerdas-cermat word problems that used to escalate to DeepSeek
// (1.3-4.5 s + tokens). Strict trigger phrasing only.
// ============================================================================


/** "seharga Rp180.000 didiskon 25 persen. Berapa yang harus dibayar?" */
export function solveDiscountPrice(text: string): MathResult | null {
  // Persen bertingkat milik solveSharedDiscount; di sini hanya satu persen.
  if ((text.match(/\d\s*(?:%|persen\b)/gi) || []).length > 1) return null;
  const clean = text.toLowerCase();
  if (!/\b(?:didiskon|diskon|potongan(?:\s+harga)?|rabat)\b/.test(clean)) return null;
  // Reverse questions (harga awal/semula) belong to solveReversePercentage.
  if (/\b(?:awal(?:nya)?|semula|sebelum(?:nya)?)\b/.test(clean)) return null;
  if (/\b(?:pajak|ppn|bunga|cicilan|kredit)\b/.test(clean)) return null;
  // Chained discounts ("didiskon 25% lalu didiskon lagi 10%") belong to the
  // sequential-percentage solver, not this single-discount pattern.
  if ((clean.match(/\b(?:didiskon|diskon|dipotong)\b/g) || []).length > 1) return null;
  const priceMatch =
    clean.match(new RegExp(String.raw`(?:seharga|harga(?:nya)?(?:\s+awal)?|senilai)\s+rp\.?\s*${NUM}`, "i")) ||
    clean.match(new RegExp(String.raw`rp\.?\s*${NUM}[^?]*?\b(?:diskon|potongan|rabat)\b`, "i"));
  const pctMatch = clean.match(new RegExp(String.raw`\b(?:didiskon|diskon|dipotong|potongan(?:\s+harga)?|rabat)(?:\s+sebesar)?\s+${NUM}\s*(?:%|persen)`, "i"));
  if (!priceMatch || !pctMatch) return null;
  const price = parseIdNumber(priceMatch[1]);
  const pct = parseIdNumber(pctMatch[1]);
  if (!(price > 0) || !(pct > 0 && pct < 100)) return null;
  const asksDiscountAmount = /\bberapa\s+(?:rupiah\s+)?(?:besar\s+)?(?:diskon|potongan)(?:nya)?\b/.test(clean) ||
    /\b(?:besar|jumlah)\s+(?:diskon|potongan)(?:nya)?\s+(?:adalah|sebesar|berapa)\b/.test(clean);
  const discount = (price * pct) / 100;
  if (asksDiscountAmount) {
    return result(
      formatRupiah(discount),
      `Diskon = ${formatIdNumber(pct)}% x ${formatRupiah(price)} = ${formatRupiah(discount)}.`
    );
  }
  const pay = price - discount;
  return result(
    formatRupiah(pay),
    `Diskon = ${formatIdNumber(pct)}% x ${formatRupiah(price)} = ${formatRupiah(discount)}. Yang dibayar = ${formatRupiah(price)} - ${formatRupiah(discount)} = ${formatRupiah(pay)}.`
  );
}

/** "melaju 60 km per jam selama 2,5 jam. Berapa km jarak yang ditempuh?" */
export function solveDistanceSpeedTime(text: string): MathResult | null {
  const clean = text.toLowerCase();
  if (!/\bjarak(?:nya)?\b/.test(clean)) return null;
  if (/\b(?:peta|skala|sebenarnya)\b/.test(clean)) return null;
  const speedMatch = clean.match(
    new RegExp(String.raw`(?:kecepatan(?:\s+rata-rata)?\s+(?:sebesar\s+)?|melaju\s+(?:dengan\s+kecepatan\s+)?|berjalan\s+(?:dengan\s+kecepatan\s+)?|bergerak\s+(?:dengan\s+kecepatan\s+)?|berlari\s+(?:dengan\s+kecepatan\s+)?|berkendara\s+(?:dengan\s+kecepatan\s+)?)${WORD_NUM}\s*(km\/jam|km per jam|m\/detik|meter per detik)`, "i")
  );
  const timeMatch = clean.match(
    new RegExp(String.raw`\bselama\s+${WORD_NUM}\s*(jam|menit|detik)\b`, "i")
  );
  if (!speedMatch || !timeMatch) return null;
  if (!/\bberapa\b[^?]*\bjarak(?:nya)?\b|\bjarak(?:nya)?\s+(?:yang\s+ditempuh(?:nya)?\s+)?(?:adalah|berapa)\b|\bjarak\s+tempuh(?:nya)?\s+(?:adalah|berapa)\b/.test(clean)) return null;
  let speedKmh = parseWordOrDigit(speedMatch[1]);
  if (speedMatch[2].startsWith("m/") || speedMatch[2].startsWith("meter")) speedKmh *= 3.6;
  let hours = parseWordOrDigit(timeMatch[1]);
  if (timeMatch[2] === "menit") hours /= 60;
  if (timeMatch[2] === "detik") hours /= 3600;
  if (!(speedKmh > 0) || !(hours > 0)) return null;
  const distKm = speedKmh * hours;
  const asksMeter = /\bberapa\s+(?:meter|m)\b/.test(clean) && !/\bberapa\s+(?:kilometer|km)\b/.test(clean);
  const out = asksMeter ? distKm * 1000 : distKm;
  const unit = asksMeter ? "meter" : "km";
  return result(
    `${formatIdNumber(out)} ${unit}`,
    `Jarak = kecepatan x waktu = ${formatIdNumber(speedKmh)} km/jam x ${formatIdNumber(hours)} jam = ${formatIdNumber(distKm)} km.`,
    "FISIKA"
  );
}

/** "persegi panjang berukuran 12 cm kali 7 cm. Berapa kelilingnya?" (+ luas) */
export function solveRectangle(text: string): MathResult | null {
  const clean = text.toLowerCase();
  if (!/\bpersegi\s+panjang\b/.test(clean)) return null;
  const asksKeliling = /\bkeliling(?:nya)?\b/.test(clean);
  const asksLuas = /\bluas(?:nya)?\b/.test(clean);
  if (asksKeliling === asksLuas) return null; // both or neither: escalate
  if (/\b(?:biaya|harga|rp\.?|pagar|dipagari|ubin|keramik|ditanami|pohon|tiang)\b/.test(clean)) return null;
  const unitAlt = String.raw`(cm|sentimeter|m|meter|mm|milimeter|dm|desimeter|km|kilometer)`;
  const dims =
    clean.match(new RegExp(String.raw`berukuran\s+${NUM}\s*${unitAlt}\s*(?:kali|x|×)\s*${NUM}\s*${unitAlt}`, "i")) ||
    clean.match(new RegExp(String.raw`panjang(?:nya)?\s+${NUM}\s*${unitAlt}[^?]*?lebar(?:nya)?\s+${NUM}\s*${unitAlt}`, "i")) ||
    clean.match(new RegExp(String.raw`lebar(?:nya)?\s+${NUM}\s*${unitAlt}[^?]*?panjang(?:nya)?\s+${NUM}\s*${unitAlt}`, "i"));
  if (!dims) return null;
  const toCm = (v: number, u: string) =>
    u.startsWith("km") || u === "kilometer" ? v * 100000
    : u === "m" || u === "meter" ? v * 100
    : u === "dm" || u === "desimeter" ? v * 10
    : u === "mm" || u === "milimeter" ? v / 10
    : v;
  const pCm = toCm(parseIdNumber(dims[1]), dims[2]);
  const lCm = toCm(parseIdNumber(dims[3]), dims[4]);
  if (!(pCm > 0) || !(lCm > 0)) return null;
  // Answer in the unit the question asks about ("berapa sentimeter..."),
  // else the unit of the given dimensions when both agree.
  const askedUnit = /\bberapa\s+(?:sentimeter|cm)\b/.test(clean) ? "cm"
    : /\bberapa\s+(?:meter|m)\b/.test(clean) ? "meter"
    : dims[2] === dims[4] ? (dims[2] === "sentimeter" ? "cm" : dims[2])
    : "cm";
  const fromCm = (cm: number) =>
    askedUnit === "meter" || askedUnit === "m" ? cm / 100
    : askedUnit === "km" || askedUnit === "kilometer" ? cm / 100000
    : askedUnit === "dm" || askedUnit === "desimeter" ? cm / 10
    : askedUnit === "mm" || askedUnit === "milimeter" ? cm * 10
    : cm;
  if (asksKeliling) {
    const keliling = fromCm(2 * (pCm + lCm));
    return result(
      `${formatIdNumber(keliling)} ${askedUnit}`,
      `Keliling persegi panjang = 2 x (${formatIdNumber(fromCm(pCm))} + ${formatIdNumber(fromCm(lCm))}) = ${formatIdNumber(keliling)} ${askedUnit}.`
    );
  }
  const luas = fromCm(pCm) * fromCm(lCm);
  return result(
    `${formatIdNumber(luas)} ${askedUnit} persegi`,
    `Luas persegi panjang = ${formatIdNumber(fromCm(pCm))} x ${formatIdNumber(fromCm(lCm))} = ${formatIdNumber(luas)} ${askedUnit} persegi.`
  );
}

/** "Tiga pekerja ... 12 hari. Jika pekerja ditambah menjadi enam orang, berapa hari?" */
export function solveWorkersInverse(text: string): MathResult | null {
  const clean = text.toLowerCase();
  if (!/\b(?:pekerja|buruh|tukang|kuli)\b/.test(clean)) return null;
  if (/\b(?:tambahan\s+pekerja|pekerja\s+tambahan|ditambah\s+(?:\d+|satu|dua|tiga|empat|lima|enam)\s+(?:orang\s+)?pekerja|berhenti|keluar|sakit)\b/.test(clean)) return null;
  const worker = String.raw`(?:orang\s+)?(?:pekerja|buruh|tukang|kuli|karyawan|pegawai|orang)`;
  const m = clean.match(
    new RegExp(String.raw`${WORD_NUM}\s+${worker}\b[^?]*?\b(?:dalam|selama)\s+${WORD_NUM}\s+(hari|jam|menit|minggu)\b[^?]*?\b(?:menjadi|dikerjakan\s+oleh|oleh|dengan)\s+${WORD_NUM}\s+${worker}\b`, "i")
  );
  if (!m) return null;
  const p1 = parseWordOrDigit(m[1]);
  const t1 = parseWordOrDigit(m[2]);
  const unit = m[3];
  const p2 = parseWordOrDigit(m[4]);
  if (!(p1 > 0) || !(t1 > 0) || !(p2 > 0) || p1 === p2) return null;
  const t2 = (p1 * t1) / p2;
  return result(
    `${formatIdNumber(t2)} ${unit}`,
    `Perbandingan berbalik nilai: (${formatIdNumber(p1)} pekerja x ${formatIdNumber(t1)} ${unit}) / ${formatIdNumber(p2)} pekerja = ${formatIdNumber(t2)} ${unit}.`
  );
}

/** "Jumlah tiga bilangan ganjil berurutan adalah 57. Bilangan terbesarnya?" */
export function solveConsecutiveNumbers(text: string): MathResult | null {
  const clean = text.toLowerCase();
  const m = clean.match(
    new RegExp(String.raw`\bjumlah\s+${WORD_NUM}\s+bilangan\s+(ganjil|genap)?\s*berurutan\s+(?:adalah|=|sebesar)\s+${NUM}`, "i")
  );
  if (!m) return null;
  const n = parseWordOrDigit(m[1]);
  const parity = m[2] || "";
  const total = parseIdNumber(m[3]);
  if (!Number.isInteger(n) || n < 2 || n > 10 || !(total > 0)) return null;
  const step = parity ? 2 : 1;
  // total = n*first + step * n(n-1)/2
  const first = (total - (step * n * (n - 1)) / 2) / n;
  if (!Number.isInteger(first)) return null;
  if (parity === "ganjil" && Math.abs(first % 2) !== 1) return null;
  if (parity === "genap" && first % 2 !== 0) return null;
  const nums = Array.from({ length: n }, (_, i) => first + i * step);
  const label = parity ? `bilangan ${parity} berurutan` : "bilangan berurutan";
  if (/\bterbesar(?:nya)?\b/.test(clean)) {
    return result(formatIdNumber(nums[n - 1]), `${n} ${label} berjumlah ${formatIdNumber(total)} adalah ${nums.join(", ")}. Bilangan terbesarnya ${formatIdNumber(nums[n - 1])}.`);
  }
  if (/\bterkecil(?:nya)?\b/.test(clean)) {
    return result(formatIdNumber(nums[0]), `${n} ${label} berjumlah ${formatIdNumber(total)} adalah ${nums.join(", ")}. Bilangan terkecilnya ${formatIdNumber(nums[0])}.`);
  }
  if (/\b(?:tengah|kedua|ketiga)(?:nya)?\b/.test(clean) && n >= 3) {
    const idx = /\bkedua\b/.test(clean) ? 1 : /\bketiga\b/.test(clean) ? 2 : Math.floor(n / 2);
    if (idx >= n) return null;
    return result(formatIdNumber(nums[idx]), `${n} ${label} berjumlah ${formatIdNumber(total)} adalah ${nums.join(", ")}.`);
  }
  return null;
}

// ============================================================================
// ENTRY POINT (deterministic patterns, strictest first)
// ============================================================================

export function solveEngineBoostDeterministic(text: string): MathResult | null {
  if (!text || typeof text !== "string") return null;
  return (
    solveDiscountPrice(text) ||
    solveDistanceSpeedTime(text) ||
    solveRectangle(text) ||
    solveWorkersInverse(text) ||
    solveConsecutiveNumbers(text) ||
    solveRatioSumDifference(text) ||
    solveMapScale(text) ||
    solveDebitVolume(text) ||
    solveTravelTime(text) ||
    solveReversePercentage(text) ||
    solveUnitPriceProportion(text) ||
    solveDayOffset(text) ||
    solveFactors(text) ||
    solveNextTermSequence(text) ||
    solveUnitConversion(text)
  );
}
