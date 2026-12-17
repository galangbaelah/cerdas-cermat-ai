/**
 * Deterministic 0ms Anti-Fail Solvers (#13–#17)
 * Location: src/utils/smartLocalSolvers.ts
 *
 * Pure TypeScript, zero external dependencies — shared by Browser (0 ms) & Server.
 * Solves exact quiz categories where LLMs frequently miscalculate by 1 or hallucinate letters:
 *  #13 Konversi Satuan (ton/kuintal/ons/kg, lusin/kodi/gross/rim, windu/dasawarsa/abad, hektar) & Angka Romawi
 *  #14 Hitung Hari & Kalender (N hari setelah/sebelum, hari dari tanggal spesifik, selisih tanggal, kabisat)
 *  #15 Pola & Deret Bilangan (aritmatika, geometri, bertingkat orde 2/3, Fibonacci, loncat 2)
 *  #16 Decoder Sandi (Morse, Sandi Angka A=1..Z=26, Sandi AZ/AN) & Konversi Biner/Desimal/Oktal/Heksadesimal
 *  #17 Penyusun Kata Acak / Anagram (kamus kata kuis Indonesia terindeks signature huruf)
 */

export interface SmartSolverHit {
  answer: string;
  explanation: string;
  category: string;
}

const UNSAFE_SOLVER_PATTERN =
  /\b(bukan|kecuali|selain|tidak\s+termasuk|pilih\s+tepat|sebutkan\s+semua|pernyataan\s+yang)\b/i;

function fmtNum(val: number): string {
  if (!Number.isFinite(val)) return '';
  const rounded = Math.round(val * 10000) / 10000;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
    return String(Math.round(rounded));
  }
  return String(parseFloat(rounded.toFixed(4)));
}

function parseNum(s: string): number {
  const c = s.trim();
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(c)) {
    return parseFloat(c.replace(/\./g, '').replace(',', '.'));
  }
  if (/^\d+,\d+$/.test(c)) {
    return parseFloat(c.replace(',', '.'));
  }
  return parseFloat(c);
}

// ============================================================================
// #13 KONVERSI SATUAN & ANGKA ROMAWI
// ============================================================================

const ROMAN_VALUES: Array<[number, string]> = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
  [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
  [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];

function intToRoman(num: number): string | null {
  if (!Number.isInteger(num) || num <= 0 || num > 3999) return null;
  let n = num;
  let out = '';
  for (const [v, sym] of ROMAN_VALUES) {
    while (n >= v) {
      out += sym;
      n -= v;
    }
  }
  return out;
}

function romanToInt(raw: string): number | null {
  const s = raw.trim().toUpperCase();
  if (!/^[IVXLCDM]+$/.test(s)) return null;
  const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const curr = map[s[i]];
    const next = map[s[i + 1]] || 0;
    total += curr < next ? -curr : curr;
  }
  // Canonical check to reject malformed strings like "IIII" or "VX"
  if (total <= 0 || total > 3999 || intToRoman(total) !== s) return null;
  return total;
}

interface UnitTable {
  baseLabel: string;
  units: Record<string, { factor: number; display: string }>;
}

const UNIT_TABLES: UnitTable[] = [
  // Massa (base: gram)
  {
    baseLabel: 'gram',
    units: {
      ton: { factor: 1_000_000, display: 'ton' },
      kuintal: { factor: 100_000, display: 'kuintal' },
      kwintal: { factor: 100_000, display: 'kuintal' },
      kg: { factor: 1000, display: 'kg' },
      kilogram: { factor: 1000, display: 'kg' },
      pon: { factor: 500, display: 'pon' },
      ons: { factor: 100, display: 'ons' },
      hg: { factor: 100, display: 'hg' },
      hektogram: { factor: 100, display: 'hg' },
      dag: { factor: 10, display: 'dag' },
      gram: { factor: 1, display: 'gram' },
      gr: { factor: 1, display: 'gram' },
      g: { factor: 1, display: 'gram' },
      mg: { factor: 0.001, display: 'mg' },
      miligram: { factor: 0.001, display: 'mg' },
    },
  },
  // Kuantitas (base: buah)
  {
    baseLabel: 'buah',
    units: {
      rim: { factor: 500, display: 'rim' },
      gross: { factor: 144, display: 'gross' },
      gros: { factor: 144, display: 'gross' },
      kodi: { factor: 20, display: 'kodi' },
      lusin: { factor: 12, display: 'lusin' },
      buah: { factor: 1, display: 'buah' },
      lembar: { factor: 1, display: 'lembar' },
      biji: { factor: 1, display: 'buah' },
      helai: { factor: 1, display: 'helai' },
    },
  },
  // Waktu Kalender (base: tahun)
  {
    baseLabel: 'tahun',
    units: {
      milenium: { factor: 1000, display: 'milenium' },
      abad: { factor: 100, display: 'abad' },
      dasawarsa: { factor: 10, display: 'dasawarsa' },
      dekade: { factor: 10, display: 'dekade' },
      windu: { factor: 8, display: 'windu' },
      lustrum: { factor: 5, display: 'lustrum' },
      tahun: { factor: 1, display: 'tahun' },
      semester: { factor: 0.5, display: 'semester' },
      caturwulan: { factor: 1 / 3, display: 'caturwulan' },
      triwulan: { factor: 0.25, display: 'triwulan' },
      bulan: { factor: 1 / 12, display: 'bulan' },
    },
  },
  // Luas (base: m²)
  {
    baseLabel: 'm²',
    units: {
      'km²': { factor: 1_000_000, display: 'km²' },
      km2: { factor: 1_000_000, display: 'km²' },
      hektar: { factor: 10_000, display: 'hektar' },
      hektare: { factor: 10_000, display: 'hektar' },
      ha: { factor: 10_000, display: 'ha' },
      are: { factor: 100, display: 'are' },
      'm²': { factor: 1, display: 'm²' },
      m2: { factor: 1, display: 'm²' },
      'meter persegi': { factor: 1, display: 'm²' },
      'cm²': { factor: 0.0001, display: 'cm²' },
      cm2: { factor: 0.0001, display: 'cm²' },
    },
  },
  // Panjang (base: meter)
  {
    baseLabel: 'm',
    units: {
      km: { factor: 1000, display: 'km' },
      kilometer: { factor: 1000, display: 'km' },
      hm: { factor: 100, display: 'hm' },
      dam: { factor: 10, display: 'dam' },
      meter: { factor: 1, display: 'm' },
      m: { factor: 1, display: 'm' },
      dm: { factor: 0.1, display: 'dm' },
      cm: { factor: 0.01, display: 'cm' },
      sentimeter: { factor: 0.01, display: 'cm' },
      centimeter: { factor: 0.01, display: 'cm' },
      mm: { factor: 0.001, display: 'mm' },
      milimeter: { factor: 0.001, display: 'mm' },
    },
  },
  // Durasi Waktu Pendek (base: detik)
  {
    baseLabel: 'detik',
    units: {
      minggu: { factor: 604800, display: 'minggu' },
      pekan: { factor: 604800, display: 'minggu' },
      hari: { factor: 86400, display: 'hari' },
      jam: { factor: 3600, display: 'jam' },
      menit: { factor: 60, display: 'menit' },
      detik: { factor: 1, display: 'detik' },
      sekon: { factor: 1, display: 'detik' },
    },
  },
  // Volume (base: ml = cm³)
  {
    baseLabel: 'ml',
    units: {
      'm³': { factor: 1_000_000, display: 'm³' },
      m3: { factor: 1_000_000, display: 'm³' },
      'meter kubik': { factor: 1_000_000, display: 'm³' },
      liter: { factor: 1000, display: 'liter' },
      'dm³': { factor: 1000, display: 'dm³' },
      dm3: { factor: 1000, display: 'dm³' },
      ml: { factor: 1, display: 'ml' },
      mililiter: { factor: 1, display: 'ml' },
      cc: { factor: 1, display: 'cc' },
      'cm³': { factor: 1, display: 'cm³' },
      cm3: { factor: 1, display: 'cm³' },
    },
  },
];

function solveRomanAndUnits(raw: string, lower: string): SmartSolverHit | null {
  // Roman numeral conversion
  if (/\bromawi\b/.test(lower)) {
    // Arabic -> Roman (e.g. "Angka romawi dari 1945")
    const numMatch = raw.match(/\b(\d{1,4})\b/);
    if (numMatch && !/\b[IVXLCDM]{2,}\b/.test(raw)) {
      const n = parseInt(numMatch[1], 10);
      const rom = intToRoman(n);
      if (rom) {
        return {
          answer: rom,
          explanation: `Angka Romawi dari ${n} adalah ${rom}.`,
          category: 'MATEMATIKA',
        };
      }
    }
    // Roman -> Arabic (e.g. "Berapa nilai angka romawi MCMXLV?")
    const romTokens = raw.match(/\b[IVXLCDM]{1,15}\b/g) || [];
    for (const tok of romTokens) {
      if (tok === 'I' && !/\b(?:angka\s+romawi|romawi)\s+i\b/i.test(lower)) continue;
      const val = romanToInt(tok);
      if (val !== null) {
        return {
          answer: String(val),
          explanation: `Angka Romawi ${tok} bernilai ${val}.`,
          category: 'MATEMATIKA',
        };
      }
    }
  }

  // Never intercept shopping/price, proportion, speed/distance, or cycle word problems as simple unit conversions
  if (
    /\b(rp\.?|rupiah|harga|beli|membeli|jual|menjual|bayar|uang|kembalian|diskon|seharga|pekerja|buruh|tukang|kuli|karyawan|pegawai|orang|sapi|kambing|ayam|itik|bebek|ternak|kecepatan|jarak|debit|setiap|tiap|bersama|menyelesaikan|menghabiskan|selisih|pukul|tanggal)\b/.test(
      lower
    )
  ) {
    return null;
  }

  // Unit conversions: single AND compound N-term ("2 jam 30 menit berapa detik?", "1 ton + 2 kuintal + 50 kg = ... kg")
  const unitNames = UNIT_TABLES.flatMap((t) => Object.keys(t.units))
    .sort((a, b) => b.length - a.length)
    .map((u) => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  const totalNumCount = (lower.match(/\d+(?:[.,]\d+)?/g) || []).length;

  // Compound N-term unit addition/subtraction or juxtaposed multi-unit (e.g. "2 jam 30 menit berapa detik?")
  const targetMatch = lower.match(
    new RegExp(`(?:=|sama\\s+dengan|adalah|berapa(?:kah)?|ke|dalam(?:\\s+satuan)?|menjadi)\\s*(?:berapa\\s+|\\.\\.\\.\\s*)?(${unitNames})(?:\\s|\\?|$)`, 'i')
  );
  if (targetMatch && totalNumCount >= 2 && !/[*/×÷]|\b(?:dikali|kali|dibagi|bagi)\b/i.test(lower)) {
    const beforeTarget = lower.slice(0, targetMatch.index ?? lower.length);
    const toKey = targetMatch[1].toLowerCase();
    const termRe = new RegExp(
      `(?:^|\\s|(\\+|ditambah|tambah|plus|dan|,|-|−|dikurangi|kurang))\\s*(\\d+(?:[.,]\\d+)?)\\s*(${unitNames})(?=\\s|\\+|,|-|−|=|$)`,
      'gi'
    );
    const terms: Array<{ sign: 1 | -1; val: number; unitKey: string }> = [];
    let tm: RegExpExecArray | null;
    while ((tm = termRe.exec(beforeTarget)) !== null) {
      const op = (tm[1] || '').toLowerCase();
      const isSub = op === '-' || op === '−' || op.startsWith('kurang') || op.startsWith('dikurang');
      terms.push({
        sign: isSub ? -1 : 1,
        val: parseNum(tm[2]),
        unitKey: tm[3].toLowerCase(),
      });
    }

    if (terms.length === totalNumCount && terms.length >= 2) {
      for (const table of UNIT_TABLES) {
        const uTarget = table.units[toKey];
        if (!uTarget) continue;
        if (terms.every((t) => Boolean(table.units[t.unitKey]))) {
          let totalBase = 0;
          const parts: string[] = [];
          for (let idx = 0; idx < terms.length; idx++) {
            const t = terms[idx];
            const u = table.units[t.unitKey];
            const contrib = t.val * u.factor;
            totalBase += t.sign * contrib;
            const convStr = `${fmtNum(contrib / uTarget.factor)} ${uTarget.display}`;
            const prefix = idx === 0 ? (t.sign < 0 ? '−' : '') : t.sign < 0 ? ' − ' : ' + ';
            parts.push(`${prefix}${fmtNum(t.val)} ${u.display} (${convStr})`);
          }
          const res = totalBase / uTarget.factor;
          return {
            answer: `${fmtNum(res)} ${uTarget.display}`,
            explanation: `${parts.join('')} = ${fmtNum(res)} ${uTarget.display}.`,
            category: 'MATEMATIKA',
          };
        }
      }
      return null;
    }
  }

  // Single unit conversion: "3 windu berapa tahun?" / "2,5 ton = ... kg" / "5 lusin berapa buah"
  const convRe = new RegExp(
    `(?:^|\\s)(\\d+(?:[.,]\\d+)?)\\s*(${unitNames})\\s*(?:=|sama\\s+dengan|adalah|berapa|ke|dalam(?:\\s+satuan)?)\\s*(?:berapa\\s+|\\.\\.\\.\\s*)?(${unitNames})(?:\\s|\\?|$)`,
    'i'
  );
  // Reverse Indonesian conversion: "Berapa jumlah jam dalam 3 hari?" / "Ada berapa buah dalam 1 gross?"
  const reverseConvRe = new RegExp(
    `\\bberapa(?:kah)?\\s+(?:jumlah\\s+|banyak(?:nya)?\\s+)?(${unitNames})\\s+(?:dalam|di|dari|pada)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${unitNames})(?:\\s|\\?|$)`,
    'i'
  );
  const m = totalNumCount === 1 ? lower.match(convRe) : null;
  const rm = totalNumCount === 1 && !m ? lower.match(reverseConvRe) : null;
  if (m || rm) {
    // Strictly reject any multi-term expressions ("ditambah", "dikurangi", "dan", "+", "-", "*", "/")
    if (/[+\-*/×÷]|\b(?:ditambah|tambah|plus|dikurangi|kurang|dikali|kali|dibagi|bagi|dan)\b/i.test(lower)) {
      return null;
    }
    const val = parseNum(m ? m[1] : rm![2]);
    const fromKey = (m ? m[2] : rm![3]).toLowerCase();
    const toKey = (m ? m[3] : rm![1]).toLowerCase();
    if (fromKey === toKey) return null;
    for (const table of UNIT_TABLES) {
      const fromU = table.units[fromKey];
      const toU = table.units[toKey];
      if (fromU && toU) {
        const res = (val * fromU.factor) / toU.factor;
        return {
          answer: `${fmtNum(res)} ${toU.display}`,
          explanation: `${fmtNum(val)} ${fromU.display} = ${fmtNum(res)} ${toU.display}.`,
          category: 'MATEMATIKA',
        };
      }
    }
  }

  return null;
}

// ============================================================================
// #14 HITUNG HARI & KALENDER OTOMATIS (0 ms, Anti-Off-By-One)
// ============================================================================

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DAY_INDEX: Record<string, number> = {
  minggu: 0, ahad: 0,
  senin: 1,
  selasa: 2,
  rabu: 3,
  kamis: 4,
  jumat: 5, "jum'at": 5,
  sabtu: 6,
};
const MONTHS_ID: Record<string, number> = {
  januari: 0, jan: 0,
  februari: 1, feb: 1, pebruari: 1,
  maret: 2, mar: 2,
  april: 3, apr: 3,
  mei: 4,
  juni: 5, jun: 5,
  juli: 6, jul: 6,
  agustus: 7, agu: 7, agt: 7,
  september: 8, sep: 8,
  oktober: 9, okt: 9,
  november: 10, nov: 10,
  desember: 11, des: 11,
};

function solveCalendarAndDays(lower: string): SmartSolverHit | null {
  // 1. "100 hari setelah/lagi dari hari Selasa adalah hari apa?" or "Jika hari ini Selasa, 100 hari lagi hari apa?"
  const offsetMatch =
    lower.match(/(\d+)\s+hari\s+(setelah|sesudah|lagi\s+dari|dari|sebelum)\s+(?:hari\s+)?(minggu|ahad|senin|selasa|rabu|kamis|jum'?at|sabtu)\b/i) ||
    lower.match(/(?:jika\s+)?hari\s+ini\s+(?:hari\s+)?(minggu|ahad|senin|selasa|rabu|kamis|jum'?at|sabtu)[^0-9]{1,30}(\d+)\s+hari\s+(lagi|kemudian|berikutnya|ke\s+depan|mendatang|yang\s+lalu|sebelumnya)\b/i);

  if (offsetMatch) {
    let daysOffset: number;
    let baseDayStr: string;
    let isBefore = false;

    if (/^\d+$/.test(offsetMatch[1])) {
      daysOffset = parseInt(offsetMatch[1], 10);
      isBefore = /sebelum/i.test(offsetMatch[2]);
      baseDayStr = offsetMatch[3].toLowerCase();
    } else {
      baseDayStr = offsetMatch[1].toLowerCase();
      daysOffset = parseInt(offsetMatch[2], 10);
      isBefore = /lalu|sebelum/i.test(offsetMatch[3]);
    }

    const baseIdx = DAY_INDEX[baseDayStr];
    if (baseIdx !== undefined && Number.isFinite(daysOffset)) {
      const rem = daysOffset % 7;
      const targetIdx = isBefore ? (baseIdx - rem + 7) % 7 : (baseIdx + rem) % 7;
      const ans = DAYS_ID[targetIdx];
      return {
        answer: ans,
        explanation: `${daysOffset} mod 7 = ${rem}; ${rem} hari ${isBefore ? 'sebelum' : 'setelah'} ${DAYS_ID[baseIdx]} adalah ${ans}.`,
        category: 'LOGIKA',
      };
    }
  }

  // 2. Day of specific Gregorian date ("17 Agustus 1945 jatuh pada hari apa?")
  const monthPattern = Object.keys(MONTHS_ID).join('|');
  const dateMatches = [...lower.matchAll(new RegExp(`\\b(\\d{1,2})\\s+(${monthPattern})\\s+(\\d{4})\\b`, 'gi'))];

  if (dateMatches.length === 1 && /\b(hari\s+apa|jatuh\s+pada\s+hari)\b/i.test(lower)) {
    const day = parseInt(dateMatches[0][1], 10);
    const month = MONTHS_ID[dateMatches[0][2].toLowerCase()];
    const year = parseInt(dateMatches[0][3], 10);
    if (day >= 1 && day <= 31 && month !== undefined && year >= 1600 && year <= 3000) {
      const d = new Date(Date.UTC(year, month, day));
      if (d.getUTCFullYear() === year && d.getUTCMonth() === month && d.getUTCDate() === day) {
        const dayName = DAYS_ID[d.getUTCDay()];
        return {
          answer: dayName,
          explanation: `Tanggal ${day} ${dateMatches[0][2]} ${year} jatuh pada hari ${dayName}.`,
          category: 'LOGIKA',
        };
      }
    }
  }

  // 3. Difference in days between two dates
  if (dateMatches.length === 2 && /\b(selisih|berapa\s+hari)\b/i.test(lower)) {
    const d1 = new Date(Date.UTC(parseInt(dateMatches[0][3], 10), MONTHS_ID[dateMatches[0][2].toLowerCase()], parseInt(dateMatches[0][1], 10)));
    const d2 = new Date(Date.UTC(parseInt(dateMatches[1][3], 10), MONTHS_ID[dateMatches[1][2].toLowerCase()], parseInt(dateMatches[1][1], 10)));
    const diffDays = Math.round(Math.abs(d2.getTime() - d1.getTime()) / 86_400_000);
    if (Number.isFinite(diffDays)) {
      return {
        answer: `${diffDays} hari`,
        explanation: `Selisih kalender antara kedua tanggal adalah ${diffDays} hari.`,
        category: 'MATEMATIKA',
      };
    }
  }

  // 4. Leap year check ("Apakah tahun 2024 tahun kabisat?")
  const leapMatch = lower.match(/\b(?:apakah\s+)?tahun\s+(\d{4})\s+(?:termasuk\s+|merupakan\s+|adalah\s+)?tahun\s+kabisat\b/i);
  if (leapMatch) {
    const y = parseInt(leapMatch[1], 10);
    const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    return {
      answer: isLeap ? 'Ya' : 'Tidak',
      explanation: isLeap
        ? `Tahun ${y} adalah tahun kabisat (366 hari).`
        : `Tahun ${y} bukan tahun kabisat (365 hari).`,
      category: 'LOGIKA',
    };
  }

  return null;
}

// ============================================================================
// #15 SOLVER POLA & DERET BILANGAN (0 ms)
// ============================================================================

function solveNextInArray(nums: number[]): { next: number; rule: string } | null {
  const n = nums.length;
  if (n < 4) return null;

  // 1. Constant 1st difference (Arithmetic)
  const d1: number[] = [];
  for (let i = 1; i < n; i++) d1.push(nums[i] - nums[i - 1]);
  if (d1.every((v) => Math.abs(v - d1[0]) < 1e-9)) {
    return { next: nums[n - 1] + d1[0], rule: `Deret aritmatika (beda ${fmtNum(d1[0])})` };
  }

  // 2. Constant ratio (Geometric)
  if (nums.every((v) => v !== 0)) {
    const r0 = nums[1] / nums[0];
    if (nums.slice(1).every((v, idx) => Math.abs(v / nums[idx] - r0) < 1e-9)) {
      return { next: nums[n - 1] * r0, rule: `Deret geometri (rasio ×${fmtNum(r0)})` };
    }
  }

  // 3. Fibonacci-like (a[i] = a[i-1] + a[i-2])
  if (n >= 5) {
    let isFib = true;
    for (let i = 2; i < n; i++) {
      if (Math.abs(nums[i] - (nums[i - 1] + nums[i - 2])) > 1e-9) {
        isFib = false;
        break;
      }
    }
    if (isFib) {
      return { next: nums[n - 1] + nums[n - 2], rule: 'Pola Fibonacci (jumlah 2 suku sebelumnya)' };
    }
  }

  // 4. Constant 2nd difference (Deret bertingkat tingkat 2, e.g. 2, 6, 12, 20, 30 -> 42)
  const d2: number[] = [];
  for (let i = 1; i < d1.length; i++) d2.push(d1[i] - d1[i - 1]);
  if (d2.length >= 2 && d2.every((v) => Math.abs(v - d2[0]) < 1e-9)) {
    const nextDiff = d1[d1.length - 1] + d2[0];
    return { next: nums[n - 1] + nextDiff, rule: `Deret bertingkat (selisih tingkat-2 konstan +${fmtNum(d2[0])})` };
  }

  // 5. Constant 3rd difference (needs >= 5 terms)
  if (n >= 5) {
    const d3: number[] = [];
    for (let i = 1; i < d2.length; i++) d3.push(d2[i] - d2[i - 1]);
    if (d3.length >= 2 && d3.every((v) => Math.abs(v - d3[0]) < 1e-9)) {
      const nextD2 = d2[d2.length - 1] + d3[0];
      const nextD1 = d1[d1.length - 1] + nextD2;
      return { next: nums[n - 1] + nextD1, rule: `Deret bertingkat orde-3` };
    }
  }

  // 6. Geometric differences (e.g., 1, 2, 4, 8 -> +1, +2, +4, +8 or 3, 5, 9, 17, 33 -> +2, +4, +8, +16)
  if (d1.length >= 3 && d1.every((v) => v !== 0)) {
    const dr0 = d1[1] / d1[0];
    if (d1.slice(1).every((v, idx) => Math.abs(v / d1[idx] - dr0) < 1e-9)) {
      const nextDiff = d1[d1.length - 1] * dr0;
      return { next: nums[n - 1] + nextDiff, rule: `Selisih bertingkat geometri (×${fmtNum(dr0)})` };
    }
  }

  // 7. Two interleaved arithmetic sub-series (pola loncat 2, needs >= 6 terms)
  if (n >= 6) {
    const evens = nums.filter((_, idx) => idx % 2 === 0);
    const odds = nums.filter((_, idx) => idx % 2 === 1);
    const evenD = evens.slice(1).map((v, i) => v - evens[i]);
    const oddD = odds.slice(1).map((v, i) => v - odds[i]);
    if (evenD.every((v) => Math.abs(v - evenD[0]) < 1e-9) && oddD.every((v) => Math.abs(v - oddD[0]) < 1e-9)) {
      const nextIsEven = n % 2 === 0;
      const nextVal = nextIsEven ? evens[evens.length - 1] + evenD[0] : odds[odds.length - 1] + oddD[0];
      return { next: nextVal, rule: 'Pola loncat 2 (dua sub-deret aritmatika berselang-seling)' };
    }
  }

  return null;
}

function solveNumberSequence(raw: string, lower: string): SmartSolverHit | null {
  const isSeqPrompt =
    /\b(pola\s+bilangan|deret|angka\s+(?:selanjutnya|berikutnya)|bilangan\s+(?:selanjutnya|berikutnya)|suku\s+(?:selanjutnya|berikutnya)|lanjutkan\s+(?:pola|deret))\b/i.test(lower) ||
    /(?:-?\d+\s*,\s*){3,}-?\d+\s*(?:,\s*(?:\.\.\.|…|\?))/.test(raw);
  if (!isSeqPrompt) return null;
  // Don't intercept questions asking for sum Sn or specific distant Un ("suku ke-20")
  if (/\b(jumlah\s+\d+|suku\s+ke-?\s*\d+|u\d+|s\d+)\b/i.test(lower)) return null;

  const seqMatch = raw.match(/(-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?){3,})/);
  if (!seqMatch) return null;
  const nums = seqMatch[1].split(',').map((s) => parseFloat(s.trim())).filter(Number.isFinite);
  const solved = solveNextInArray(nums);
  if (!solved) return null;

  return {
    answer: fmtNum(solved.next),
    explanation: `${solved.rule}: angka berikutnya setelah ${nums.join(', ')} adalah ${fmtNum(solved.next)}.`,
    category: 'MATEMATIKA',
  };
}

// ============================================================================
// #16 DECODER SANDI (MORSE, ANGKA, AZ, AN) & KONVERSI BINER/OKTAL/HEKSA
// ============================================================================

const MORSE_TO_CHAR: Record<string, string> = {
  '.-': 'A', '-...': 'B', '-.-.': 'C', '-..': 'D', '.': 'E',
  '..-.': 'F', '--.': 'G', '....': 'H', '..': 'I', '.---': 'J',
  '-.-': 'K', '.-..': 'L', '--': 'M', '-.': 'N', '---': 'O',
  '.--.': 'P', '--.-': 'Q', '.-.': 'R', '...': 'S', '-': 'T',
  '..-': 'U', '...-': 'V', '.--': 'W', '-..-': 'X', '-.--': 'Y',
  '--..': 'Z',
  '-----': '0', '.----': '1', '..---': '2', '...--': '3', '....-': '4',
  '.....': '5', '-....': '6', '--...': '7', '---..': '8', '----.': '9',
};
const CHAR_TO_MORSE: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_TO_CHAR).map(([m, c]) => [c, m])
);

function decodeAtbash(text: string): string {
  return text.toUpperCase().replace(/[A-Z]/g, (ch) => String.fromCharCode(90 - (ch.charCodeAt(0) - 65)));
}

function decodeRot13(text: string): string {
  return text.toUpperCase().replace(/[A-Z]/g, (ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + 13) % 26) + 65));
}

function solveCiphersAndRadix(raw: string, lower: string): SmartSolverHit | null {
  // 1. Sandi Morse Decode (contains dots & dashes)
  const morseSequence = raw.match(/(?:[.-]{1,5}(?:\s+|\/+)){2,}[.-]{1,5}/);
  if (morseSequence && (/\bmorse\b/i.test(lower) || /^[\s./-]+$/.test(raw))) {
    const words = morseSequence[0].trim().split(/\s*\/\s*|\s{3,}/);
    const decodedWords: string[] = [];
    let allValid = true;
    for (const w of words) {
      const letters = w.trim().split(/\s+/).filter(Boolean);
      let wordOut = '';
      for (const l of letters) {
        if (!MORSE_TO_CHAR[l]) {
          allValid = false;
          break;
        }
        wordOut += MORSE_TO_CHAR[l];
      }
      if (!allValid) break;
      decodedWords.push(wordOut);
    }
    if (allValid && decodedWords.length > 0) {
      const ans = decodedWords.join(' ');
      return {
        answer: ans,
        explanation: `Terjemahan Sandi Morse "${morseSequence[0].trim()}" adalah ${ans}.`,
        category: 'LOGIKA',
      };
    }
  }

  // 2. Encode to Sandi Morse ("Ubah kata HALO ke sandi morse")
  const morseEncMatch = raw.match(/(?:sandi\s+morse\s+(?:dari\s+|untuk\s+)?(?:kata\s+)?|ubah\s+(?:kata\s+)?)["']?([A-Za-z0-9\s]{2,20})["']?(?:\s+(?:ke|menjadi)\s+(?:sandi\s+)?morse)?/i);
  if (/\bmorse\b/i.test(lower) && !morseSequence && morseEncMatch) {
    const phrase = morseEncMatch[1].replace(/\b(ke|menjadi|sandi|morse|adalah|apa|dari|kata)\b/gi, '').trim().toUpperCase();
    if (phrase.length >= 2 && /^[A-Z0-9\s]+$/.test(phrase)) {
      const encoded = phrase
        .split(/\s+/)
        .map((w) => w.split('').map((c) => CHAR_TO_MORSE[c] || '').filter(Boolean).join(' '))
        .join(' / ');
      if (encoded) {
        return {
          answer: encoded,
          explanation: `Sandi Morse untuk "${phrase}" adalah ${encoded}.`,
          category: 'LOGIKA',
        };
      }
    }
  }

  // 3. Sandi Angka (A=1..Z=26): "Sandi angka 8-1-12-15"
  if (/\bsandi\s+angka\b/i.test(lower)) {
    const cleaned = raw
      .replace(/\(?\s*a\s*=\s*1[\s.,\-–—~]*(?:s\.?d\.?|sampai|\.\.)?\s*z\s*=\s*26\s*\)?/gi, ' ')
      .replace(/\b[a-z]\s*=\s*\d{1,2}\b/gi, ' ');
    const nums = (cleaned.match(/\b\d{1,2}\b/g) || []).map((n) => parseInt(n, 10));
    if (nums.length >= 2 && nums.every((n) => n >= 1 && n <= 26)) {
      const word = nums.map((n) => String.fromCharCode(64 + n)).join('');
      return {
        answer: word,
        explanation: `Sandi Angka (A=1..Z=26) dari ${nums.join('-')} adalah ${word}.`,
        category: 'LOGIKA',
      };
    }
  }

  // 4. Sandi AZ (Atbash) & Sandi AN (ROT13)
  const sandiAzMatch = raw.match(/sandi\s+az\s+(?:dari\s+|kata\s+)?["']?([A-Za-z\s]{2,24})["']?/i);
  if (sandiAzMatch) {
    const target = sandiAzMatch[1].replace(/\b(adalah|apa|artinya)\b/gi, '').trim();
    if (target.length >= 2) {
      const out = decodeAtbash(target);
      return {
        answer: out,
        explanation: `Sandi AZ (A↔Z) dari "${target.toUpperCase()}" adalah ${out}.`,
        category: 'LOGIKA',
      };
    }
  }
  const sandiAnMatch = raw.match(/sandi\s+an\s+(?:dari\s+|kata\s+)?["']?([A-Za-z\s]{2,24})["']?/i);
  if (sandiAnMatch) {
    const target = sandiAnMatch[1].replace(/\b(adalah|apa|artinya)\b/gi, '').trim();
    if (target.length >= 2) {
      const out = decodeRot13(target);
      return {
        answer: out,
        explanation: `Sandi AN (A↔N / ROT13) dari "${target.toUpperCase()}" adalah ${out}.`,
        category: 'LOGIKA',
      };
    }
  }

  // 5. Konversi Biner / Desimal / Oktal / Heksadesimal
  const baseAliases: Record<string, { radix: number; label: string }> = {
    biner: { radix: 2, label: 'biner' },
    binary: { radix: 2, label: 'biner' },
    oktal: { radix: 8, label: 'oktal' },
    octal: { radix: 8, label: 'oktal' },
    desimal: { radix: 10, label: 'desimal' },
    decimal: { radix: 10, label: 'desimal' },
    heksadesimal: { radix: 16, label: 'heksadesimal' },
    hexadesimal: { radix: 16, label: 'heksadesimal' },
    heksa: { radix: 16, label: 'heksadesimal' },
    hex: { radix: 16, label: 'heksadesimal' },
  };
  const baseWords = Object.keys(baseAliases).join('|');

  // Pattern A: "<val> <fromBase> ke <toBase>" (e.g. "10110 biner ke desimal" or "FF heksadesimal ke desimal")
  const explicitBaseRe = new RegExp(
    `\\b([0-9A-Fa-f]+)\\s*(?:\\(?\\s*(?:${baseWords})\\s*\\)?)?\\s*(${baseWords})\\s*(?:ke|menjadi|dalam|adalah|=)\\s*(?:bilangan\\s+)?(${baseWords})\\b`,
    'i'
  );
  const expMatch = raw.match(explicitBaseRe);
  if (expMatch) {
    const valStr = expMatch[1].toUpperCase();
    const fromInfo = baseAliases[expMatch[2].toLowerCase()];
    const toInfo = baseAliases[expMatch[3].toLowerCase()];
    if (fromInfo && toInfo && fromInfo.radix !== toInfo.radix) {
      const validRe = fromInfo.radix === 2 ? /^[01]+$/ : fromInfo.radix === 8 ? /^[0-7]+$/ : fromInfo.radix === 10 ? /^[0-9]+$/ : /^[0-9A-F]+$/;
      if (validRe.test(valStr)) {
        const dec = parseInt(valStr, fromInfo.radix);
        if (Number.isSafeInteger(dec)) {
          const out = dec.toString(toInfo.radix).toUpperCase();
          return {
            answer: out,
            explanation: `Konversi ${valStr} (${fromInfo.label}) ke ${toInfo.label} = ${out}.`,
            category: 'TEKNOLOGI',
          };
        }
      }
    }
  }

  // Pattern B: "Bilangan biner dari 25" / "Ubah 255 ke heksadesimal" (assumes decimal source)
  const decToOther =
    raw.match(new RegExp(`(?:bilangan\\s+)?(${baseWords})\\s+dari\\s+(?:bilangan\\s+desimal\\s+|desimal\\s+)?(\\d+)\\b`, 'i')) ||
    raw.match(new RegExp(`(?:ubah|konversi)\\s+(?:bilangan\\s+desimal\\s+)?(\\d+)\\s+(?:ke|menjadi|dalam)\\s+(?:bilangan\\s+)?(${baseWords})\\b`, 'i'));
  if (decToOther) {
    const isFirstBase = Boolean(baseAliases[decToOther[1].toLowerCase()]);
    const targetKey = (isFirstBase ? decToOther[1] : decToOther[2]).toLowerCase();
    const decStr = isFirstBase ? decToOther[2] : decToOther[1];
    const toInfo = baseAliases[targetKey];
    if (toInfo && toInfo.radix !== 10) {
      const dec = parseInt(decStr, 10);
      if (Number.isSafeInteger(dec) && dec >= 0) {
        const out = dec.toString(toInfo.radix).toUpperCase();
        return {
          answer: out,
          explanation: `Desimal ${dec} dalam ${toInfo.label} adalah ${out}.`,
          category: 'TEKNOLOGI',
        };
      }
    }
  }

  return null;
}

// ============================================================================
// #17 PENYUSUN KATA ACAK / ANAGRAM INDONESIA (0 ms)
// ============================================================================

const INDO_QUIZ_VOCAB: string[] = [
  // Kota & Provinsi Indonesia
  'JAKARTA', 'BANDUNG', 'SURABAYA', 'SEMARANG', 'YOGYAKARTA', 'MEDAN', 'PALEMBANG', 'MAKASSAR',
  'DENPASAR', 'PONTIANAK', 'BANJARMASIN', 'SAMARINDA', 'MANADO', 'PADANG', 'PEKANBARU', 'JAMBI',
  'BENGKULU', 'LAMPUNG', 'SERANG', 'MATARAM', 'KUPANG', 'PALANGKARAYA', 'PALU', 'KENDARI',
  'GORONTALO', 'MAMUJU', 'AMBON', 'SOFIFI', 'JAYAPURA', 'MANOKWARI', 'SORONG', 'MERAUKE',
  'BOGOR', 'MALANG', 'SOLO', 'CIREBON', 'ACEH', 'BALI', 'PAPUA', 'MALUKU', 'BANTEN', 'RIAU',
  'KALIMANTAN', 'SULAWESI', 'SUMATERA', 'JAWA', 'LOMBOK', 'FLORES', 'MADURA', 'BOROBUDUR', 'PRAMBANAN',
  // Negara & Ibu Kota Dunia
  'INDONESIA', 'MALAYSIA', 'SINGAPURA', 'THAILAND', 'FILIPINA', 'VIETNAM', 'KAMBOJA', 'MYANMAR',
  'BRUNEI', 'JEPANG', 'KOREA', 'TIONGKOK', 'INDIA', 'AUSTRALIA', 'BELANDA', 'INGGRIS', 'PRANCIS',
  'JERMAN', 'ITALIA', 'SPANYOL', 'PORTUGAL', 'RUSIA', 'MESIR', 'BRASIL', 'ARGENTINA', 'KANADA',
  'MEKSIKO', 'TURKI', 'SWISS', 'SWEDIA', 'NORWEGIA', 'YUNANI', 'TOKYO', 'SEOUL', 'BEIJING',
  'BANGKOK', 'MANILA', 'HANOI', 'LONDON', 'PARIS', 'BERLIN', 'ROMA', 'MADRID', 'MOSKOW', 'KAIRO',
  // Hewan & Tumbuhan
  'KOMODO', 'HARIMAU', 'GAJAH', 'BADAK', 'ORANGUTAN', 'CENDERAWASIH', 'ANOA', 'BABIRUSA', 'MALE',
  'ELANG', 'GARUDA', 'KUCING', 'ANJING', 'KUDA', 'SAPI', 'KAMBING', 'KELINCI', 'JERAPAH', 'ZEBRA',
  'SINGA', 'SERIGALA', 'BERUANG', 'PANDA', 'KOALA', 'KANGURU', 'LUMBA', 'PAUS', 'HIU', 'PENYU',
  'BUAYA', 'ULAR', 'KATAK', 'KUPUKUPU', 'LEBAH', 'SEMUT', 'NYAMUK', 'BURUNG', 'MERPATI', 'MERAK',
  'MELATI', 'MAWAR', 'ANGGREK', 'TERATAI', 'BAMBU', 'KELAPA', 'MANGGA', 'DURIAN', 'RAMBUTAN',
  'PISANG', 'APEL', 'JERUK', 'ANGGUR', 'SEMANGKA', 'PEPAYA', 'NANAS', 'ALPUKAT', 'STRAWBERRY',
  // Sains, Tata Surya, Sekolah & Budaya
  'MATAHARI', 'BULAN', 'BUMI', 'MERKURIUS', 'VENUS', 'MARS', 'JUPITER', 'SATURNUS', 'URANUS', 'NEPTUNUS',
  'GALAKSI', 'BINTANG', 'METEOR', 'KOMET', 'ASTEROID', 'GRAVITASI', 'ATMOSFER', 'OKSIGEN', 'NITROGEN',
  'HIDROGEN', 'KARBON', 'KLOROFIL', 'FOTOSINTESIS', 'MITOKONDRIA', 'RIBOSOM', 'JANTUNG', 'GINJAL',
  'LAMBUNG', 'PARUPARU', 'HATI', 'OTAK', 'TULANG', 'DARAH', 'VITAMIN', 'PROTEIN', 'KARBOHIDRAT',
  'PANCASILA', 'PROKLAMASI', 'MERDEKA', 'SOEKARNO', 'HATTA', 'KARTINI', 'DIPONEGORO', 'PATTIMURA',
  'MAJAPAHIT', 'SRIWIJAYA', 'NUSANTARA', 'BHINNEKA', 'ANGKLUNG', 'GAMELAN', 'SASANDO', 'KOLINTANG',
  'WAYANG', 'BATIK', 'RENDANG', 'PEMPEK', 'GUDEG', 'RAWON', 'SOTO', 'SATE', 'NASI', 'TEMPE', 'TAHU',
  'KOMPUTER', 'INTERNET', 'PROGRAM', 'ALGORITMA', 'KEYBOARD', 'MONITOR', 'PRINTER', 'BROWSER',
  'SEKOLAH', 'BELAJAR', 'MEMBACA', 'MENULIS', 'MATEMATIKA', 'FISIKA', 'KIMIA', 'BIOLOGI', 'SEJARAH',
  'GEOGRAFI', 'EKONOMI', 'BAHASA', 'SASTRA', 'OLAHRAGA', 'SEPAKBOLA', 'BASKET', 'BADMINTON', 'RENANG',
  'PELANGI', 'GUNUNG', 'SUNGAI', 'DANAU', 'LAUTAN', 'SAMUDRA', 'PANTAI', 'HUTAN', 'SAWAH', 'HUJAN',
  'ANGIN', 'PETIR', 'GEMPA', 'TSUNAMI', 'VOLKANO', 'KELUARGA', 'SAHABAT', 'GURU', 'DOKTER', 'PILOT',
  'POLISI', 'TENTARA', 'PETANI', 'NELAYAN', 'ARSITEK', 'ILMUWAN', 'PRESIDEN', 'MENTERI', 'PAHLAWAN',
];

let anagramIndex: Map<string, string[]> | null = null;

function getAnagramIndex(): Map<string, string[]> {
  if (anagramIndex) return anagramIndex;
  anagramIndex = new Map();
  for (const w of INDO_QUIZ_VOCAB) {
    const sig = w.split('').sort().join('');
    const list = anagramIndex.get(sig) || [];
    if (!list.includes(w)) list.push(w);
    anagramIndex.set(sig, list);
  }
  return anagramIndex;
}

function solveAnagram(raw: string, lower: string): SmartSolverHit | null {
  if (!/\b(susun\s+kata|kata\s+acak|acak\s+kata|anagram|tebak\s+kata\s+acak|huruf\s+acak)\b/i.test(lower)) {
    return null;
  }
  // Extract scrambled letters either hyphenated ("A-K-J-A-R-T-A") or standalone word after colon/trigger
  const hyphenMatch = raw.match(/\b([A-Za-z](?:[\s-]+[A-Za-z]){3,18})\b/);
  const wordMatch = raw.match(/(?:susun\s+kata|kata\s+acak|acak\s+kata|anagram|huruf\s+acak)\s*(?:dari|berikut|ini)?\s*[:=]?\s*["']?([A-Za-z]{4,18})["']?/i);

  let letters = '';
  if (hyphenMatch && /[- ]/.test(hyphenMatch[1])) {
    letters = hyphenMatch[1].replace(/[\s-]+/g, '').toUpperCase();
  } else if (wordMatch) {
    letters = wordMatch[1].toUpperCase();
  }

  if (letters.length < 4 || letters.length > 18) return null;
  const sig = letters.split('').sort().join('');
  const matches = getAnagramIndex().get(sig);
  if (!matches || matches.length === 0) return null;

  // Confidence gate: an anagram answer must differ from the source word.
  // If the only dictionary match is the input itself (e.g. "melati" whose
  // intended anagram is a word outside this vocab), abstain so the question
  // escalates instead of confidently repeating the question word. When a
  // meaning clue is present ("yang berarti ...") and several different
  // candidates exist, we cannot verify which one fits the clue -> abstain.
  const different = matches.filter((w) => w !== letters);
  if (different.length === 0) return null;
  if (different.length > 1 && /\b(berarti|artinya|adalah|merupakan|yaitu|yakni)\b/i.test(lower)) return null;
  const best = different[0];
  return {
    answer: best,
    explanation: `Susunan huruf acak "${letters}" membentuk kata "${best}".`,
    category: 'BAHASA',
  };
}

function isPrimeNum(n: number): boolean {
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false;
  }
  return true;
}

function solvePrimesAndAggregates(lower: string): SmartSolverHit | null {
  if (!/bilangan\s+prima/i.test(lower)) return null;

  const rangeMatch = lower.match(
    /bilangan\s+prima\s+(?:(?:terbesar|terkecil|paling\s+besar|paling\s+kecil|dan)\s+)*(?:yang\s+(?:terletak|berada|ada)\s+)?(?:di\s+)?(?:antara|dari)\s+(?:angka\s+)?(\d+)\s+(?:dan|sampai(?:\s+dengan)?|hingga|ke|-)\s+(?:angka\s+)?(\d+)/i
  );
  const underMatch = !rangeMatch
    ? lower.match(/bilangan\s+prima\s+(?:(?:terbesar|terkecil|paling\s+besar|paling\s+kecil|dan)\s+)*(?:yang\s+)?(?:kurang\s+dari|di\s+bawah|lebih\s+kecil\s+dari)\s+(?:angka\s+)?(\d+)/i)
    : null;
  const firstNMatch = !rangeMatch && !underMatch
    ? lower.match(/(\d+)\s+bilangan\s+prima\s+pertama/i)
    : null;

  if (!rangeMatch && !underMatch && !firstNMatch) return null;

  const primes: number[] = [];
  let scopeDesc = '';

  if (rangeMatch) {
    const a = parseInt(rangeMatch[1], 10);
    const b = parseInt(rangeMatch[2], 10);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (hi - lo > 10000) return null;
    const isInclusive = /\bdari\b/i.test(rangeMatch[0]) && !/\bantara\b/i.test(rangeMatch[0]);
    for (let i = isInclusive ? lo : lo + 1; isInclusive ? i <= hi : i < hi; i++) {
      if (isPrimeNum(i)) primes.push(i);
    }
    scopeDesc = isInclusive ? `dari ${lo} sampai ${hi}` : `antara ${lo} dan ${hi}`;
  } else if (underMatch) {
    const limit = parseInt(underMatch[1], 10);
    if (limit <= 0 || limit > 10000) return null;
    for (let i = 2; i < limit; i++) {
      if (isPrimeNum(i)) primes.push(i);
    }
    scopeDesc = `kurang dari ${limit}`;
  } else if (firstNMatch) {
    const nCount = parseInt(firstNMatch[1], 10);
    if (nCount <= 0 || nCount > 200) return null;
    let cand = 2;
    while (primes.length < nCount) {
      if (isPrimeNum(cand)) primes.push(cand);
      cand++;
    }
    scopeDesc = `${nCount} bilangan prima pertama`;
  }

  const explicitSumRegex =
    /\b(?:jumlah\s+(?:semua|seluruh|keseluruhan|total|nilai|semuanya|bilangannya)|hasil\s+(?:pen)?jumlahan|penjumlahan|dijumlahkan|total\s+(?:penjumlahan|nilai|semua|seluruh)|jumlahkan|jumlahnya)\b/i;
  const asksSum = explicitSumRegex.test(lower);
  const asksCount =
    !asksSum &&
    /\b(?:banyak(?:nya)?|ada\s+berapa|berapa\s+(?:banyak|jumlah|buah)|jumlah\s+(?:bilangan|angka|buah|unsur|anggota))\b/i.test(lower);
  const asksProduct = /\b(perkalian|hasil\s+kali|dikalikan)\b/i.test(lower);
  const asksAvg = /\b(rata[\s-]*rata|rerata|mean)\b/i.test(lower);
  const asksDiff = /\bselisih\b/i.test(lower);
  const asksMax = /\b(terbesar|paling\s+besar|maksimum|tertinggi)\b/i.test(lower);
  const asksMin = /\b(terkecil|paling\s+kecil|minimum|terendah)\b/i.test(lower);

  if (asksCount) {
    return {
      answer: String(primes.length),
      explanation: `Terdapat ${primes.length} bilangan prima ${scopeDesc}: ${primes.join(', ') || 'tidak ada'}.`,
      category: 'MATEMATIKA',
    };
  }
  if (asksSum) {
    const sum = primes.reduce((acc, v) => acc + v, 0);
    return {
      answer: String(sum),
      explanation: primes.length > 0
        ? `Bilangan prima ${scopeDesc} adalah ${primes.join(', ')}. Jumlahnya = ${primes.join(' + ')} = ${sum}.`
        : `Tidak ada bilangan prima ${scopeDesc}, jumlah = 0.`,
      category: 'MATEMATIKA',
    };
  }
  if (asksProduct && primes.length > 0) {
    const prod = primes.reduce((acc, v) => acc * v, 1);
    if (Number.isSafeInteger(prod)) {
      return {
        answer: String(prod),
        explanation: `Bilangan prima ${scopeDesc} adalah ${primes.join(', ')}. Hasil kalinya = ${primes.join(' × ')} = ${prod}.`,
        category: 'MATEMATIKA',
      };
    }
  }
  if (asksAvg && primes.length > 0) {
    const sum = primes.reduce((acc, v) => acc + v, 0);
    const avg = Math.round((sum / primes.length) * 10000) / 10000;
    return {
      answer: String(avg),
      explanation: `Bilangan prima ${scopeDesc} adalah ${primes.join(', ')} (${sum} ÷ ${primes.length}) = ${avg}.`,
      category: 'MATEMATIKA',
    };
  }
  if (asksDiff && primes.length >= 2) {
    const diff = primes[primes.length - 1] - primes[0];
    return {
      answer: String(diff),
      explanation: `Bilangan prima terbesar (${primes[primes.length - 1]}) − terkecil (${primes[0]}) ${scopeDesc} = ${diff}.`,
      category: 'MATEMATIKA',
    };
  }
  if (asksMax && !asksMin && primes.length > 0) {
    return {
      answer: String(primes[primes.length - 1]),
      explanation: `Bilangan prima terbesar ${scopeDesc} adalah ${primes[primes.length - 1]}.`,
      category: 'MATEMATIKA',
    };
  }
  if (asksMin && !asksMax && primes.length > 0) {
    return {
      answer: String(primes[0]),
      explanation: `Bilangan prima terkecil ${scopeDesc} adalah ${primes[0]}.`,
      category: 'MATEMATIKA',
    };
  }

  return {
    answer: primes.join(', ') || 'Tidak ada',
    explanation: `Bilangan prima ${scopeDesc}: ${primes.join(', ') || 'tidak ada'}.`,
    category: 'MATEMATIKA',
  };
}

function solveFactorCountOrSum(lower: string): SmartSolverHit | null {
  if (/faktor\s+prima/i.test(lower)) return null;
  const factorMatch = lower.match(/faktor\s+(?:dari\s+)?(\d+)(?:\s+(?:itu|adalah|ada)\s+berapa)?\s*\??$/i);
  if (!factorMatch) return null;
  const n = parseInt(factorMatch[1], 10);
  if (isNaN(n) || n <= 0 || n > 10000) return null;
  const factors: number[] = [];
  for (let i = 1; i <= n; i++) {
    if (n % i === 0) factors.push(i);
  }
  const explicitSum =
    /\b(?:jumlah\s+(?:semua|seluruh|keseluruhan|total|nilai|semuanya)|hasil\s+(?:pen)?jumlahan|penjumlahan|dijumlahkan|total\s+(?:penjumlahan|nilai|semua|seluruh)|jumlahkan|jumlahnya)\b/i.test(lower);
  if (explicitSum) {
    const sum = factors.reduce((a, b) => a + b, 0);
    return {
      answer: String(sum),
      explanation: `Faktor dari ${n} adalah ${factors.join(', ')}. Jumlah semua faktornya = ${sum}.`,
      category: 'MATEMATIKA',
    };
  }
  if (/\b(?:banyak(?:nya)?|ada\s+berapa|berapa\s+(?:banyak|jumlah)|jumlah\s+faktor)\b/i.test(lower)) {
    return {
      answer: String(factors.length),
      explanation: `${n} memiliki ${factors.length} faktor: ${factors.join(', ')}.`,
      category: 'MATEMATIKA',
    };
  }
  return {
    answer: factors.join(', '),
    explanation: `Faktor dari ${n} adalah ${factors.join(', ')}.`,
    category: 'MATEMATIKA',
  };
}

// ============================================================================
// #18 PERBANDINGAN TRANSITIF (A lebih tinggi dari B, B lebih tinggi dari C)
// ============================================================================

// Attribute dimensions: [positive pole, negative pole]. Relations stated
// with the negative pole are flipped so every edge points greater -> lesser
// on the positive pole.
const COMPARISON_DIMENSIONS: Array<[string, string[]]> = [
  ['tinggi', ['rendah', 'pendek']],
  ['cepat', ['lambat']],
  ['tua', ['muda']],
  ['besar', ['kecil']],
  ['berat', ['ringan']],
  ['panjang', ['pendek']],
  ['kuat', ['lemah']],
  ['kaya', ['miskin']],
  ['mahal', ['murah']],
  ['jauh', ['dekat']],
  ['banyak', ['sedikit']],
  ['pintar', ['bodoh']],
  ['rajin', ['malas']],
  ['luas', ['sempit']],
];

const COMPARISON_NAME_STOPWORDS = new Set([
  'siapa', 'yang', 'lebih', 'paling', 'dalam', 'sebuah', 'kelas', 'antara',
  'di', 'dari', 'dan', 'atau', 'jika', 'ketika', 'maka', 'adalah', 'itu',
  'ini', 'tersebut', 'mereka', 'dia', 'ia', 'orang', 'anak', 'siswa',
]);

function solveTransitiveComparison(raw: string, lower: string): SmartSolverHit | null {
  // Target: "siapa yang paling pendek", "yang paling tidak tinggi", ...
  const targetMatch = lower.match(
    /paling\s+(tidak\s+)?(tinggi|rendah|pendek|cepat|lambat|tua|muda|besar|kecil|berat|ringan|panjang|kuat|lemah|kaya|miskin|mahal|murah|jauh|dekat|banyak|sedikit|pintar|bodoh|rajin|malas|luas|sempit)\b/
  );
  if (!targetMatch) return null;
  const targetNegated = Boolean(targetMatch[1]);
  const targetAttr = targetMatch[2];

  const dimension = COMPARISON_DIMENSIONS.find(
    ([pos, negs]) => pos === targetAttr || negs.includes(targetAttr)
  );
  if (!dimension) return null;
  const [positivePole, negativePoles] = dimension;
  // Asking for the positive extreme ("paling tinggi", "paling tidak pendek")
  // vs the negative extreme ("paling pendek", "paling tidak tinggi").
  const wantsPositiveExtreme =
    (targetAttr === positivePole) !== targetNegated;

  // Relations: "Ani lebih tinggi dari Budi", "Budi lebih tinggi daripada Cici"
  const allAttrs = [positivePole, ...negativePoles].join('|');
  const relationRe = new RegExp(
    `([A-Za-z]+(?:\\s[A-Z][a-z]+)?)\\s+lebih\\s+(${allAttrs})\\s+(?:dari|daripada|dibandingkan(?:\\s+dengan)?)\\s+([A-Za-z]+(?:\\s[A-Z][a-z]+)?)`,
    'gi'
  );
  const edges: Array<[string, string]> = []; // greater -> lesser (positive pole)
  const names = new Map<string, string>(); // lowercase -> display
  let m: RegExpExecArray | null;
  const cleanName = (n: string) =>
    n
      .trim()
      .replace(/[?.!,]+$/g, '')
      .replace(/^(?:dan|serta|lalu|kemudian)\s+/i, '')
      .trim();
  while ((m = relationRe.exec(raw)) !== null) {
    const left = cleanName(m[1]);
    const attr = m[2].toLowerCase();
    const right = cleanName(m[3]);
    if (
      COMPARISON_NAME_STOPWORDS.has(left.toLowerCase()) ||
      COMPARISON_NAME_STOPWORDS.has(right.toLowerCase()) ||
      left.toLowerCase() === right.toLowerCase()
    ) {
      continue;
    }
    names.set(left.toLowerCase(), left);
    names.set(right.toLowerCase(), right);
    if (attr === positivePole) edges.push([left.toLowerCase(), right.toLowerCase()]);
    else edges.push([right.toLowerCase(), left.toLowerCase()]);
  }
  if (edges.length === 0 || names.size < 2) return null;

  // If the question lists the group ("di antara Tono, Umar, dan Vina") every
  // listed person must appear in the relations; otherwise the extreme is
  // unknowable and the solver must stay silent.
  const groupMatch = raw.match(/di\s+antara\s+([^?.]+)/i);
  if (groupMatch && !/ketiganya|keempatnya|keduanya|mereka/i.test(groupMatch[1])) {
    const listed = groupMatch[1]
      .split(/,|\s+dan\s+/i)
      .map((s) => s.trim().replace(/[?.!,]+$/g, ''))
      .filter((s) => /^[A-Z][a-z]+(?:\s[A-Z][a-z]+)?$/.test(s));
    if (listed.some((n) => !names.has(n.toLowerCase()))) return null;
  }

  // Every named person must participate, and the extreme must be unique:
  // the positive extreme is greater than someone and lesser than nobody;
  // the negative extreme is lesser than someone and greater than nobody.
  const greaterThan = new Map<string, Set<string>>();
  const lesserThan = new Map<string, Set<string>>();
  for (const n of names.keys()) {
    greaterThan.set(n, new Set());
    lesserThan.set(n, new Set());
  }
  // Transitive closure (small graphs: at most a handful of names).
  for (const [g, l] of edges) greaterThan.get(g)!.add(l);
  let changed = true;
  while (changed) {
    changed = false;
    for (const [g, lessers] of greaterThan) {
      for (const l of [...lessers]) {
        for (const ll of greaterThan.get(l)!) {
          if (!lessers.has(ll)) {
            lessers.add(ll);
            changed = true;
          }
        }
      }
    }
  }
  for (const [g, lessers] of greaterThan) {
    if (lessers.has(g)) return null; // contradictory cycle
    for (const l of lessers) lesserThan.get(l)!.add(g);
  }
  const extremes = [...names.keys()].filter((n) =>
    wantsPositiveExtreme
      ? lesserThan.get(n)!.size === 0 && greaterThan.get(n)!.size === names.size - 1
      : greaterThan.get(n)!.size === 0 && lesserThan.get(n)!.size === names.size - 1
  );
  if (extremes.length !== 1) return null;

  const winner = names.get(extremes[0])!;
  const chain = [...names.keys()]
    .sort((a, b) => greaterThan.get(b)!.size - greaterThan.get(a)!.size)
    .map((n) => names.get(n)!)
    .join(' > ');
  return {
    answer: winner,
    explanation: `Urutan ${positivePole}: ${chain}. Jadi yang paling ${targetNegated ? 'tidak ' : ''}${targetAttr} adalah ${winner}.`,
    category: 'LOGIKA',
  };
}


// ============================================================================
// #18 SILOGISME SEDERHANA (premis universal + premis khusus -> kesimpulan)
// "Semua burung bisa terbang. Penguin adalah burung. Kesimpulan?" must not
// ride a 6s DeepSeek call; it is pure deduction from the stated premises,
// even when a premise is false in the real world.
// ============================================================================

function solveSyllogism(raw: string, lower: string): SmartSolverHit | null {
  if (!/\b(?:kesimpulan(?:nya)?|simpulan(?:nya)?|ditarik|disimpulkan)\b/.test(lower)) return null;
  // Partial quantifiers do not license a certain conclusion.
  if (/\b(?:sebagian|beberapa|ada\s+yang|kebanyakan|biasanya|umumnya)\b/.test(lower)) return null;

  const sentences = raw
    .split(/(?<=[.!?])\s+/)
    .map((x) => x.replace(/[.!?]+$/, '').trim())
    .filter(Boolean);
  if (sentences.length < 2) return null;

  interface Universal { subject: string; predicate: string; negative: boolean }
  const universals: Universal[] = [];
  const particulars: Array<{ subject: string; group: string }> = [];

  for (const sentence of sentences) {
    const s = sentence.trim();
    // "Semua/Setiap <A> adalah <B>" | "Semua <A> <predikat frasa>"
    let m = s.match(/^(?:semua|setiap|seluruh)\s+(.+?)\s+adalah\s+(.+)$/i);
    if (m) {
      universals.push({ subject: m[1].trim(), predicate: `adalah ${m[2].trim()}`, negative: false });
      continue;
    }
    m =
      s.match(/^(?:semua|setiap|seluruh)\s+(\S+)\s+((?:bisa|dapat|mampu|memiliki|mempunyai|ber\w+|ter\w+|hidup|tinggal|makan|minum)\b.*)$/i) ||
      s.match(/^(?:semua|setiap|seluruh)\s+(\S+\s+\S+)\s+((?:bisa|dapat|mampu|memiliki|mempunyai|ber\w+|ter\w+|hidup|tinggal|makan|minum)\b.*)$/i);
    if (m) {
      universals.push({ subject: m[1].trim(), predicate: m[2].trim(), negative: false });
      continue;
    }
    // "Tidak ada <A> yang <B>"
    m = s.match(/^tidak\s+ada\s+(.+?)\s+yang\s+(.+)$/i);
    if (m) {
      universals.push({ subject: m[1].trim(), predicate: m[2].trim(), negative: true });
      continue;
    }
    // "<X> adalah <A>" (particular premise; skip the question sentence)
    if (!/\b(?:kesimpulan(?:nya)?|simpulan(?:nya)?|apa|apakah|siapa)\b/i.test(s)) {
      m = s.match(/^(.+?)\s+adalah\s+(?:seekor\s+|seorang\s+|sebuah\s+)?(.+)$/i);
      if (m) particulars.push({ subject: m[1].trim(), group: m[2].trim() });
    }
  }
  if (universals.length === 0) return null;

  const norm = (x: string) => x.toLowerCase().replace(/\s+/g, ' ').trim();
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

  // Chain: Semua A adalah B. Semua B adalah C. -> Semua A adalah C.
  if (universals.length >= 2 && particulars.length === 0) {
    for (const u1 of universals) {
      const mid = u1.predicate.replace(/^adalah\s+/i, '');
      const u2 = universals.find((u) => norm(u.subject) === norm(mid) && u !== u1);
      if (u2 && !u1.negative && !u2.negative) {
        const answer = `Semua ${u1.subject} ${u2.predicate}`;
        return {
          answer,
          explanation: `Dari premis: semua ${u1.subject} ${u1.predicate}, dan semua ${u2.subject} ${u2.predicate}. Jadi kesimpulannya: ${answer.charAt(0).toLowerCase() + answer.slice(1)}.`,
          category: 'LOGIKA',
        };
      }
    }
    return null;
  }

  // Particular: X adalah A + Semua A <P> -> X <P>; Tidak ada A yang B -> X tidak B.
  for (const part of particulars) {
    const u = universals.find((x) => norm(x.subject) === norm(part.group));
    if (!u) continue;
    const answer = u.negative
      ? `${cap(part.subject)} tidak ${u.predicate}`
      : `${cap(part.subject)} ${u.predicate}`;
    return {
      answer,
      explanation: `Dari premis: ${u.negative ? `tidak ada ${u.subject} yang ${u.predicate}` : `semua ${u.subject} ${u.predicate}`}, dan ${part.subject} adalah ${part.group}. Jadi kesimpulannya: ${answer.charAt(0).toLowerCase() + answer.slice(1)}.`,
      category: 'LOGIKA',
    };
  }
  return null;
}

// ============================================================================
// GEOMETRI LINGKARAN & PILIHAN GANDA NUMERIK
// Soal berisi pecahan/π ("π=22/7") atau daftar opsi ("bukan kelipatan 3:
// 12, 18, 25, atau 30") tidak boleh dijawab parser ekspresi mentah yang
// mengambil pecahan dari soal ("22/7", "3/12=1/4"). Solver ini menjawab
// targetnya langsung; guard di mathSolver/localMath menolak sisanya.
// ============================================================================

export function parseExplicitPi(lower: string): number | 'unparsed' | null {
  const m = lower.match(/(?:π|\bpi\b)\s*(?:=|≈|~|sama\s+dengan|adalah|sebesar|bernilai|:)?\s*(\d+)\s*\/\s*(\d+)/)
    || lower.match(/(?:π|\bpi\b)\s*(?:=|≈|~|sama\s+dengan|adalah|sebesar|bernilai|:)\s*(\d+(?:[.,]\d+)?)/);
  if (m) return m[2] ? Number(m[1]) / Number(m[2]) : parseNum(m[1]);
  // π mentioned together with a fraction/decimal nearby but not parseable above
  if (/(?:π|\bpi\b)/.test(lower) && /\d+\s*\/\s*\d+|\d+[.,]\d+/.test(lower)) return 'unparsed';
  return null;
}

export function solveFractionComparison(raw: string, lower: string): SmartSolverHit | null {
  if (!/\b(?:lebih\s+(?:besar|kecil|banyak|sedikit)|paling\s+(?:besar|kecil)|mana(?:kah)?\s+yang|bandingkan|terbesar|terkecil)\b/.test(lower)) return null;
  const fracs = [...lower.matchAll(/(\d+)\s*\/\s*(\d+)/g)].map((m) => ({ n: Number(m[1]), d: Number(m[2]), label: `${m[1]}/${m[2]}` }));
  if (fracs.length !== 2 || fracs.some((f) => f.d === 0)) return null;
  // Guard: a π value (22/7) in a geometry question is not a comparison operand.
  if (/\b(?:lingkaran|keliling|luas|tabung|kerucut|bola|jari-jari|diameter)\b/.test(lower)) return null;
  const [a, b] = fracs;
  const left = a.n * b.d, right = b.n * a.d;
  if (left === right) return { answer: 'Sama besar', explanation: `${a.label} = ${b.label} karena kali silang ${a.n}×${b.d} = ${b.n}×${a.d} = ${left}.`, category: 'MATEMATIKA' };
  const smaller = /\b(?:lebih\s+(?:kecil|sedikit)|paling\s+kecil|terkecil)\b/.test(lower);
  const winner = smaller ? (left < right ? a : b) : (left > right ? a : b);
  return {
    answer: winner.label,
    explanation: `Kali silang: ${a.n}×${b.d}=${left} dan ${b.n}×${a.d}=${right}, jadi yang lebih ${smaller ? 'kecil' : 'besar'} adalah ${winner.label}.`,
    category: 'MATEMATIKA',
  };
}

function solveCircleGeometry(raw: string, lower: string): SmartSolverHit | null {
  if (!/\blingkaran\b/.test(lower)) return null;
  const asksCircumference = /\bkeliling(?:nya)?\b/.test(lower);
  const asksArea = /\bluas(?:nya)?\b/.test(lower);
  if (!asksCircumference && !asksArea) return null;
  const radiusMatch = lower.match(/jari[-\s]?jari(?:nya)?\s*(?:=|adalah|sebesar)?\s*(\d+(?:[.,]\d+)?)/);
  const diameterMatch = lower.match(/diameter(?:nya)?\s*(?:=|adalah|sebesar)?\s*(\d+(?:[.,]\d+)?)/);
  let r: number | null = null;
  if (radiusMatch) r = parseNum(radiusMatch[1]);
  else if (diameterMatch) r = parseNum(diameterMatch[1]) / 2;
  if (r === null || !(r > 0)) return null;
  // Round17 single π parser: explicit π value in ANY phrasing ("π=22/7",
  // "pi sama dengan 22/7", "gunakan π 22/7", "π ≈ 3,14") must be honored;
  // if π is mentioned with a value we cannot parse, refuse instead of
  // silently falling back to Math.PI.
  const piParsed = parseExplicitPi(lower);
  if (piParsed === 'unparsed') return null;
  const pi = piParsed ?? (r % 7 === 0 ? 22 / 7 : Math.PI); // konvensi sekolah, konsisten solver lain
  const unitMatch = lower.match(/\b(cm|mm|m|km|dm)\b/);
  const unit = unitMatch ? unitMatch[1] : '';
  if (asksCircumference) {
    const value = 2 * pi * r;
    return {
      answer: `${fmtNum(value)}${unit ? ` ${unit}` : ''}`,
      explanation: `Keliling lingkaran = 2 × π × r = 2 × ${fmtNum(pi)} × ${fmtNum(r)} = ${fmtNum(value)}${unit ? ` ${unit}` : ''}.`,
      category: 'MATEMATIKA',
    };
  }
  const value = pi * r * r;
  return {
    answer: `${fmtNum(value)}${unit ? ` ${unit}²` : ''}`,
    explanation: `Luas lingkaran = π × r² = ${fmtNum(pi)} × ${fmtNum(r)}² = ${fmtNum(value)}${unit ? ` ${unit}²` : ''}.`,
    category: 'MATEMATIKA',
  };
}

function isPrimeOption(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

function solveNumericOptions(raw: string, lower: string): SmartSolverHit | null {
  // Daftar opsi numerik: "...: 12, 18, 25, atau 30" / "... 2, 3, 5, 9, atau 11"
  const listMatch = lower.match(/:\s*([\d\s,\.]+?)(?:\s+atau\s+|\s*,\s*atau\s+)(\d+(?:[.,]\d+)?)\s*\??$/)
    || lower.match(/\b(?:adalah|yaitu)\s+([\d\s,\.]+?)(?:\s+atau\s+)(\d+(?:[.,]\d+)?)\s*\??$/);
  if (!listMatch) return null;
  const options = `${listMatch[1]}, ${listMatch[2]}`
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => parseNum(x.replace(/\.$/, '')));
  if (options.length < 3 || options.some((n) => !Number.isFinite(n))) return null;

  const negated = /\b(?:bukan|kecuali|tidak\s+termasuk|selain)\b/.test(lower);
  let predicate: ((n: number) => boolean) | null = null;
  let label = '';
  const multipleMatch = lower.match(/kelipatan\s+(\d+)/);
  const factorMatch = lower.match(/faktor\s+(?:dari\s+)?(\d+)/);
  if (multipleMatch) {
    const k = Number(multipleMatch[1]);
    predicate = (n) => Number.isInteger(n) && n % k === 0;
    label = `kelipatan ${k}`;
  } else if (factorMatch) {
    const k = Number(factorMatch[1]);
    predicate = (n) => Number.isInteger(n) && n !== 0 && k % n === 0;
    label = `faktor dari ${k}`;
  } else if (/\bprima\b/.test(lower)) {
    predicate = isPrimeOption;
    label = 'bilangan prima';
  } else if (/\bgenap\b/.test(lower)) {
    predicate = (n) => Number.isInteger(n) && n % 2 === 0;
    label = 'bilangan genap';
  } else if (/\bganjil\b/.test(lower)) {
    predicate = (n) => Number.isInteger(n) && Math.abs(n % 2) === 1;
    label = 'bilangan ganjil';
  } else if (/\bkuadrat\b/.test(lower)) {
    predicate = (n) => n >= 0 && Number.isInteger(Math.sqrt(n));
    label = 'bilangan kuadrat';
  }
  if (!predicate) return null;
  const matches = options.filter((n) => (negated ? !predicate!(n) : predicate!(n)));
  if (matches.length !== 1) return null;
  return {
    answer: fmtNum(matches[0]),
    explanation: negated
      ? `Dari opsi ${options.map(fmtNum).join(', ')}, yang bukan ${label} adalah ${fmtNum(matches[0])}.`
      : `Dari opsi ${options.map(fmtNum).join(', ')}, yang merupakan ${label} adalah ${fmtNum(matches[0])}.`,
    category: 'MATEMATIKA',
  };
}

// ============================================================================
// UNIFIED ENTRY POINT
// ============================================================================

export function solveSmartLocalSolvers(question: string): SmartSolverHit | null {
  const raw = (question || '').trim();
  if (!raw || raw.length < 4 || raw.length > 260) return null;
  if (/(?:^|\s)[a-e][\.\:\)]\s+/i.test(raw)) return null;

  const lower = raw.toLowerCase().replace(/\s+/g, ' ');

  // Target-aware solvers run before the negation guard: numeric-option
  // questions legitimately contain "bukan" and must not fall through to
  // the raw expression parser.
  const targeted = solveFractionComparison(raw, lower) || solveCircleGeometry(raw, lower) || solveNumericOptions(raw, lower);
  if (targeted) return targeted;

  if (UNSAFE_SOLVER_PATTERN.test(raw)) return null;

  return (
    solveSyllogism(raw, lower) ||
    solveTransitiveComparison(raw, lower) ||
    solveRomanAndUnits(raw, lower) ||
    solveCalendarAndDays(lower) ||
    solveNumberSequence(raw, lower) ||
    solvePrimesAndAggregates(lower) ||
    solveFactorCountOrSum(lower) ||
    solveCiphersAndRadix(raw, lower) ||
    solveAnagram(raw, lower)
  );
}
