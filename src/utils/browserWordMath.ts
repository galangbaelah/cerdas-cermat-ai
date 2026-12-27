/**
 * Zero-Roundtrip Browser Word-Problem Math Solver (0 ms)
 * Location: src/utils/browserWordMath.ts
 *
 * Pure TypeScript deterministic solver for high-frequency Indonesian Cerdas Cermat
 * math & physics word problems. Runs directly in the browser (0 ms live preview & submit)
 * with strict safety guards so complex multi-step or ambiguous problems delegate to AI.
 */

import { solveAdvancedLocalMath } from './advancedLocalMath';
import {
  formatGroupedIndoNumber as formatGroupedNum,
  formatMathNumber as formatNum,
  parseIndoNumber,
  solveSharedAgeRatioAndLinear,
  solveSharedBasicStatistics,
  solveSharedDiscount,
  solveSharedFpbKpk,
  solveSharedGeometry,
  solveSharedScaleRatio,
  solveSharedSpeedDistanceTime,
  solveSharedProfitLossAndTax,
  solveSharedSequentialNumberPuzzle,
} from '../../shared/math';

export interface BrowserWordMathHit {
  answer: string;
  explanation: string;
  category: 'MATEMATIKA' | 'FISIKA';
}

const UNSAFE_WORD_MATH_PATTERN =
  /\b(bukan|kecuali|selain|tidak\s+termasuk|tebak|jebakan|pilih\s+tepat|sebutkan\s+semua|pernyataan\s+yang)\b/i;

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
  return solveSharedFpbKpk(lower);
}

function solveSequentialNumberPuzzle(lower: string): BrowserWordMathHit | null {
  return solveSharedSequentialNumberPuzzle(lower);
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

function solveStatistics(lower: string): BrowserWordMathHit | null {
  return solveSharedBasicStatistics(lower);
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
    solveSharedGeometry(lower) ||
    solveStatistics(lower) ||
    solveSharedSpeedDistanceTime(lower) ||
    solveSharedDiscount(raw) ||
    solveSharedProfitLossAndTax(raw) ||
    solveSharedScaleRatio(raw) ||
    solveTemperature(lower) ||
    solveFpbKpk(lower) ||
    solveSharedAgeRatioAndLinear(lower) ||
    solveSequentialNumberPuzzle(lower) ||
    solveSimpleLinearAlgebra(raw, lower)
  );
}
