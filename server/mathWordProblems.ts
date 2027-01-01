import type { MathResult } from "./localMath";
import { solvePolygonAnglesAndDiagonals } from "../src/utils/mathSolver";
import { normalizeIndonesianNumbers, solveSharedAgeRatioAndLinear } from "../shared/math";

// Menghitung sudut jarum jam (sudut terkecil antara jarum pendek dan jarum panjang)
export function solveClockAngle(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  if (!clean.includes("sudut") || (!clean.includes("jam") && !clean.includes("pukul"))) {
    return null;
  }

  // Pola: "pukul 03.30", "jam 04:20", "jarum jam pada pukul 07.15"
  const clockMatch = clean.match(/(?:pukul|jam)\s+(\d{1,2})[.:](\d{2})/i) ||
                     clean.match(/(\d{1,2})[.:](\d{2})\s*(?:wib|wita|wit)?/i);
  if (!clockMatch) return null;

  const rawH = parseInt(clockMatch[1], 10);
  const m = parseInt(clockMatch[2], 10);
  if (rawH < 0 || rawH > 24 || m < 0 || m >= 60) return null;

  const h = rawH % 12;
  // Jarum jam: 30° per jam + 0.5° per menit
  // Jarum menit: 6° per menit
  // Sudut = |30*H - 5.5*M|
  const angle = Math.abs(30 * h - 5.5 * m);
  const smallestAngle = Math.min(angle, 360 - angle);
  const formattedAngle = smallestAngle % 1 === 0 ? smallestAngle.toString() : smallestAngle.toFixed(1);

  const timeStr = `${rawH.toString().padStart(2, "0")}.${m.toString().padStart(2, "0")}`;
  return {
    answer: `${formattedAngle}°`,
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `Besar sudut terkecil jarum jam pada pukul ${timeStr} adalah |30(${h}) - 5.5(${m})| = ${formattedAngle}°.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

export function solveMathUnitsAndQuantities(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  // Never intercept shopping/price/rate/cost word problems as pure unit conversions
  if (/\b(?:rp\.?|rupiah|harga|beli|membeli|jual|menjual|bayar|uang|kembalian|diskon|seharga|masing-masing|per\s+(?:buah|biji|pensil|buku|lembar|kg|gram))\b/i.test(clean)) {
    return null;
  }

  const hasCompoundOp = /[+\-*/×÷]|\b(?:ditambah|tambah|plus|dikurangi|kurang|dikali|kali|dibagi|bagi|dan)\b/i.test(clean);
  const totalDigitCount = (clean.match(/\d+(?:[.,]\d+)?/g) || []).length;

  // Compound quantity arithmetic: e.g. "5 lusin dikurangi 1 kodi sama dengan berapa buah?"
  const wordNums: Record<string, number> = {
    satu: 1, se: 1, dua: 2, tiga: 3, empat: 4, lima: 5,
    enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10,
  };
  const qtyMap: Record<string, number> = { lusin: 12, kodi: 20, gros: 144, gross: 144, rim: 500, buah: 1, lembar: 1, biji: 1 };
  const compoundQtyMatch = clean.match(
    /(\d+(?:\.\d+)?|satu|se|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*(lusin|kodi|gros|gross|rim|buah|lembar|biji)\s*(ditambah|tambah|plus|\+|dikurangi|kurang|-)\s*(\d+(?:\.\d+)?|satu|se|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*(lusin|kodi|gros|gross|rim|buah|lembar|biji)\s*(?:sama\s+dengan\s+|adalah\s+)?(?:ada\s+)?(?:berapa\s+)?(buah|lembar|biji)/i
  );
  if (compoundQtyMatch && !/[*/×÷]|\b(?:dikali|kali|dibagi|bagi)\b/i.test(clean) && totalDigitCount <= 2) {
    const q1 = wordNums[compoundQtyMatch[1]] ?? parseFloat(compoundQtyMatch[1]);
    const u1 = compoundQtyMatch[2];
    const opRaw = compoundQtyMatch[3];
    const isSub = opRaw === "-" || opRaw.startsWith("kurang") || opRaw.startsWith("dikurang");
    const q2 = wordNums[compoundQtyMatch[4]] ?? parseFloat(compoundQtyMatch[4]);
    const u2 = compoundQtyMatch[5];
    const targetUnit = compoundQtyMatch[6];
    const v1 = q1 * qtyMap[u1];
    const v2 = q2 * qtyMap[u2];
    const total = isSub ? v1 - v2 : v1 + v2;
    return {
      answer: `${total} ${targetUnit}`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${q1} ${u1} (${v1} ${targetUnit}) ${isSub ? "−" : "+"} ${q2} ${u2} (${v2} ${targetUnit}) = ${total} ${targetUnit}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const qtyMatch = !hasCompoundOp && totalDigitCount === 1
    ? clean.match(/(\d+(?:\.\d+)?)\s*(lusin|kodi|gros|gross|rim)\s*(?:itu\s+)?(?:ada\s+)?(?:berapa\s+)?(?:buah|lembar|biji)?/i)
    : null;
  if (qtyMatch) {
    const amount = parseFloat(qtyMatch[1]);
    const unit = qtyMatch[2];
    let multiplier = 1;
    let unitName = "buah";

    if (unit === "lusin") {
      multiplier = 12;
      unitName = "buah";
    } else if (unit === "kodi") {
      multiplier = 20;
      unitName = "lembar/buah";
    } else if (unit === "gros" || unit === "gross") {
      if (clean.includes("lusin")) {
        multiplier = 12;
        unitName = "lusin";
      } else {
        multiplier = 144;
        unitName = "buah";
      }
    } else if (unit === "rim") {
      multiplier = 500;
      unitName = "lembar";
    }

    const ans = amount * multiplier;
    const answerStr = unitName === "lusin" ? `${ans} lusin` : `${ans}`;
    return {
      answer: answerStr,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${amount} ${unit} = ${ans} ${unitName}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Compound time addition/subtraction: e.g. "3 windu ditambah 2 lustrum sama dengan berapa tahun?"
  const unitMultipliers: Record<string, number> = {
    windu: 8,
    lustrum: 5,
    dasawarsa: 10,
    dekade: 10,
    abad: 100,
    milenium: 1000,
    tahun: 1,
  };
  const compoundMatch = clean.match(
    /(\d+|satu|se|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*(windu|lustrum|dasawarsa|dekade|abad|milenium|tahun)\s*(ditambah|tambah|plus|\+|dikurangi|kurang|\-)\s*(\d+|satu|se|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*(windu|lustrum|dasawarsa|dekade|abad|milenium|tahun)\s*(?:sama\s+dengan\s+)?(?:ada\s+)?(?:berapa\s+)?tahun/i
  );
  if (compoundMatch && totalDigitCount <= 2) {
    const q1 = wordNums[compoundMatch[1].toLowerCase()] !== undefined ? wordNums[compoundMatch[1].toLowerCase()] : parseFloat(compoundMatch[1]);
    const u1 = compoundMatch[2].toLowerCase();
    const op = compoundMatch[3];
    const isSub = op === "-" || op.startsWith("kurang") || op.startsWith("dikurang");
    const q2 = wordNums[compoundMatch[4].toLowerCase()] !== undefined ? wordNums[compoundMatch[4].toLowerCase()] : parseFloat(compoundMatch[4]);
    const u2 = compoundMatch[5].toLowerCase();

    const y1 = q1 * (unitMultipliers[u1] || 1);
    const y2 = q2 * (unitMultipliers[u2] || 1);
    const total = isSub ? y1 - y2 : y1 + y2;

    return {
      answer: `${total} tahun`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${q1} ${u1} (${y1} tahun) ${isSub ? "−" : "+"} ${q2} ${u2} (${y2} tahun) = ${total} tahun`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const timeMatch = !hasCompoundOp && totalDigitCount === 1
    ? clean.match(/(\d+(?:\.\d+)?)\s*(windu|lustrum|dasawarsa|dekade|abad|milenium)\s*(?:itu\s+)?(?:ada\s+)?(?:berapa\s+)?tahun/i)
    : null;
  if (timeMatch) {
    const amount = parseFloat(timeMatch[1]);
    const unit = timeMatch[2];
    const multiplier = unitMultipliers[unit] || 1;
    const ans = amount * multiplier;
    return {
      answer: `${ans} tahun`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${amount} ${unit} = ${ans} tahun`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 1. Cardinality / Jumlah sudut siku-siku
  if (clean.includes("sudut siku-siku") || clean.includes("sudut siku")) {
    const isCountQuery = /\b(?:berapa\s+jumlah|jumlah|ada\s+berapa|hitung\s+jumlah)\b/i.test(clean);
    if (isCountQuery) {
      if (/\b(?:persegi\s+panjang|persegi|bujur\s+sangkar|segi\s+empat)\b/i.test(clean)) {
        return {
          answer: "4",
          category: "MATEMATIKA",
          confidence: 1,
          explanation: "Sebuah persegi memiliki tepat 4 sudut siku-siku (masing-masing 90 derajat).",
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (/\b(?:segitiga\s+siku-siku|segitiga)\b/i.test(clean)) {
        return {
          answer: "1",
          category: "MATEMATIKA",
          confidence: 1,
          explanation: "Sebuah segitiga siku-siku memiliki tepat 1 sudut siku-siku (90 derajat).",
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (/\b(?:lingkaran|oval|elips)\b/i.test(clean)) {
        return {
          answer: "0",
          category: "MATEMATIKA",
          confidence: 1,
          explanation: "Lingkaran tidak memiliki titik sudut sehingga jumlah sudut siku-sikunya adalah 0.",
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }

    // Boolean feasibility check for triangle with 2 right angles
    if (/\bsegitiga\b/i.test(clean) && /\b(?:dua|2)\s+sudut\s+siku-siku\b/i.test(clean)) {
      if (/^(?:apakah|mungkinkah|apakah\s+mungkin|bisa)\b/i.test(clean) || /\b(?:mungkin|bisa)\b/i.test(clean)) {
        return {
          answer: "TIDAK",
          category: "MATEMATIKA",
          confidence: 1,
          explanation: "Tidak mungkin sebuah segitiga bidang datar memiliki dua sudut siku-siku (90° + 90° = 180°), karena total ketiga sudut segitiga tepat 180° sehingga tidak menyisakan derajat untuk sudut ketiga.",
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }

    if (/\b(?:besar|berapa\s+derajat|nilai|ukuran)\b/i.test(clean) || clean === "sudut siku-siku" || clean === "sudut siku") {
      return {
        answer: "90 derajat",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Besar sudut siku-siku adalah tepat 90 derajat (90°).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    return null;
  }

  // 2. General Polygon Interior/Exterior Angle Sums & Diagonals (segitiga, persegi, segi lima .. segi-N)
  const polyRes = solvePolygonAnglesAndDiagonals(text);
  if (polyRes) return polyRes;

  // Sudut lurus, putaran penuh
  if (clean.includes("sudut lurus")) {
    return {
      answer: "180 derajat",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Besar sudut lurus adalah tepat 180 derajat (180°).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Sudut berpenyiku (komplemen) -> 90 derajat
  if (clean.includes("berpenyiku") || clean.includes("penyiku") || clean.includes("sudut komplemen")) {
    return {
      answer: "90 derajat",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Dua sudut saling berpenyiku (komplemen) jika jumlah kedua sudutnya adalah 90 derajat (90°).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Sudut berpelurus (suplemen) -> 180 derajat
  if (clean.includes("berpelurus") || clean.includes("pelurus") || clean.includes("sudut suplemen")) {
    return {
      answer: "180 derajat",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Dua sudut saling berpelurus (suplemen) jika jumlah kedua sudutnya adalah 180 derajat (180°).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  if (clean.includes("sudut satu putaran") || clean.includes("sudut penuh") || clean.includes("putaran penuh")) {
    return {
      answer: "360 derajat",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Besar sudut satu putaran penuh adalah 360 derajat (360°).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// ============================================================================
// 12b. ARITHMETIC WORD PROBLEMS (Soal Cerita Matematika)
// ============================================================================

export function solveMathWordProblem(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  // 1. Subtraction: "Jika ada 3 apel lalu dimakan 1, tersisa berapa?"
  const subMatch = clean.match(/(?:jika\s+)?(?:ada|punya|memiliki)\s+(\d+(?:\.\d+)?)\s+([a-zA-Z\s]+?)(?:,\s*|\s+)(?:lalu|kemudian|terus)?\s*(?:dimakan|diambil|diberikan|dikasih|hilang|dijual|rusak|pecah|jatuh|mati|ditembak|terbang)\s+(\d+(?:\.\d+)?).*?(?:tersisa|sisa|tinggal)\s*berapa/i) ||
                   clean.match(/(?:jika\s+)?(?:ada|punya|memiliki)\s+(\d+(?:\.\d+)?)\s+([a-zA-Z\s]+?).*?(?:tersisa|sisa|tinggal)\s*berapa.*?(?:dimakan|diambil|diberikan|hilang|dijual)\s+(\d+(?:\.\d+)?)/i);
  if (subMatch) {
    const a = parseFloat(subMatch[1]);
    const benda = subMatch[2].trim();
    const b = parseFloat(subMatch[3]);
    const ans = a - b;
    return {
      answer: `${ans}`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${a} - ${b} = ${ans} (${benda})`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2. Addition: "Ada 3 apel lalu ditambah/diberi 2, berapa totalnya?"
  const addMatch = clean.match(/(?:jika\s+)?(?:ada|punya|memiliki)\s+(\d+(?:\.\d+)?)\s+([a-zA-Z\s]+?)(?:,\s*|\s+)(?:lalu|kemudian|terus)?\s*(?:diberi|ditambah|beli lagi|membeli|dapat lagi)\s+(\d+(?:\.\d+)?).*?(?:berapa\s+(?:jumlahnya|totalnya|semuanya)|menjadi\s+berapa)/i);
  if (addMatch) {
    const a = parseFloat(addMatch[1]);
    const benda = addMatch[2].trim();
    const b = parseFloat(addMatch[3]);
    const ans = a + b;
    return {
      answer: `${ans}`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${a} + ${b} = ${ans} (${benda})`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 3. Division: "Ada 12 kue dibagi rata ke 3 anak, masing-masing dapat berapa?"
  const divMatch = clean.match(/(?:ada|punya)\s+(\d+(?:\.\d+)?)\s+([a-zA-Z\s]+?)\s+dibagi(?:kan)?\s+(?:rata\s+)?(?:ke|kepada|untuk)\s+(\d+(?:\.\d+)?)\s*(?:orang|anak|bagian|kotak).*?(?:masing-masing|tiap)/i);
  if (divMatch) {
    const a = parseFloat(divMatch[1]);
    const b = parseFloat(divMatch[3]);
    if (b > 0) {
      const ans = a / b;
      return {
        answer: `${ans}`,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `${a} / ${b} = ${ans}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 4. Chained percentage calculation: "40% dari 750 lalu ditambah 15%" or "40% × 750 + 15%" or "20% dari 500 lalu dikurangi 10%"
  const pctChainMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:dari|[×x*])\s*(\d+(?:[.,]\d+)?)\s*(?:,\s*)?(?:lalu|kemudian|terus)?\s*(ditambah|dikurangi|dijumlahkan|[+\-])\s*(\d+(?:[.,]\d+)?)\s*%/i);
  if (pctChainMatch) {
    const p1 = parseFloat(pctChainMatch[1].replace(",", "."));
    const base = parseFloat(pctChainMatch[2].replace(",", "."));
    const op = pctChainMatch[3].toLowerCase();
    const p2 = parseFloat(pctChainMatch[4].replace(",", "."));
    const val1 = (p1 / 100) * base;
    const delta = (p2 / 100) * val1;
    const isMinus = op.includes("kurang") || op === "-";
    const ans = isMinus ? val1 - delta : val1 + delta;
    const formatted = Number.isInteger(ans) ? `${ans}` : `${parseFloat(ans.toFixed(4))}`;
    return {
      answer: formatted,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${p1}% × ${base} = ${val1}. ${isMinus ? "-" : "+"} ${p2}% (${delta}) = ${formatted}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 5. Simple percentage of number: "40% dari 750" or "Berapa 15% dari 200?"
  const pctSimpleMatch = clean.match(/(?:berapa\s+)?(\d+(?:[.,]\d+)?)\s*%\s*dari\s*(\d+(?:[.,]\d+)?)(?:\s*\?)?$/i);
  if (pctSimpleMatch) {
    const p = parseFloat(pctSimpleMatch[1].replace(",", "."));
    const base = parseFloat(pctSimpleMatch[2].replace(",", "."));
    const ans = (p / 100) * base;
    const formatted = Number.isInteger(ans) ? `${ans}` : `${parseFloat(ans.toFixed(4))}`;
    return {
      answer: formatted,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${p}% dari ${base} = ${formatted}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}


export function parseIndonesianWordNumber(text: string): number | null {
  const clean = text.toLowerCase().trim().replace(/[?!.,]/g, "");
  if (/^\d+(?:\.\d+)?$/.test(clean)) return parseFloat(clean);

  const units: Record<string, number> = {
    nol: 0, kosong: 0,
    satu: 1, se: 1, dua: 2, tiga: 3, empat: 4,
    lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9,
    sepuluh: 10, sebelas: 11,
    seratus: 100, seribu: 1000,
  };

  const tokens = clean.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;

  let total = 0;
  let currentGroup = 0;
  let tempNumber = 0;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === "puluh") {
      tempNumber = (tempNumber || 1) * 10;
      currentGroup += tempNumber;
      tempNumber = 0;
    } else if (t === "belas") {
      tempNumber = (tempNumber || 1) + 10;
      currentGroup += tempNumber;
      tempNumber = 0;
    } else if (t === "ratus") {
      tempNumber = (tempNumber || 1) * 100;
      currentGroup += tempNumber;
      tempNumber = 0;
    } else if (t === "ribu") {
      currentGroup += tempNumber;
      total += (currentGroup || 1) * 1000;
      currentGroup = 0;
      tempNumber = 0;
    } else if (t === "juta") {
      currentGroup += tempNumber;
      total += (currentGroup || 1) * 1000000;
      currentGroup = 0;
      tempNumber = 0;
    } else if (t === "sepuluh") {
      currentGroup += 10;
    } else if (t === "sebelas") {
      currentGroup += 11;
    } else if (t === "seratus") {
      currentGroup += 100;
    } else if (t === "seribu") {
      currentGroup += 1000;
    } else if (units[t] !== undefined) {
      tempNumber += units[t];
    } else {
      return null;
    }
  }

  total += currentGroup + tempNumber;
  return total;
}

export function solveIndonesianWordArithmetic(text: string): MathResult | null {
  const clean = text.toLowerCase().trim().replace(/[?]/g, "");

  // Anchor with '^' so multi-operator expressions never silently evaluate only the last two operands
  const opMatch = clean.match(/^(?:berapa(?:kah)?\s+)?(?:hasil\s+(?:dari\s+)?)?(?:penjumlahan|pengurangan|perkalian|pembagian)?\s*(?:dari\s+)?([a-z\s0-9]+?)\s+(ditambah|dikurangi|dikali|dibagi|\+|\-|\*|\/)\s+([a-z\s0-9]+?)(?:\s*(?:adalah|sama\s+dengan|\=))?$/i);
  if (!opMatch) return null;

  const rawLeft = opMatch[1].replace(/^(?:berapa\s+|hasil\s+(?:dari\s+)?|penjumlahan\s+(?:dari\s+)?|pengurangan\s+(?:dari\s+)?|perkalian\s+(?:dari\s+)?|pembagian\s+(?:dari\s+)?)/i, "").trim();
  const rawOp = opMatch[2].toLowerCase();
  const rawRight = opMatch[3].trim();

  const num1 = parseIndonesianWordNumber(rawLeft);
  const num2 = parseIndonesianWordNumber(rawRight);

  if (num1 === null || num2 === null) return null;

  let ans: number;
  let opSymbol = "+";

  if (rawOp === "ditambah" || rawOp === "+") {
    ans = num1 + num2;
    opSymbol = "+";
  } else if (rawOp === "dikurangi" || rawOp === "-") {
    ans = num1 - num2;
    opSymbol = "-";
  } else if (rawOp === "dikali" || rawOp === "*") {
    ans = num1 * num2;
    opSymbol = "×";
  } else if (rawOp === "dibagi" || rawOp === "/") {
    if (num2 === 0) return null;
    ans = num1 / num2;
    opSymbol = "÷";
  } else {
    return null;
  }

  const formatted = Number.isInteger(ans) ? `${ans}` : `${parseFloat(ans.toFixed(4))}`;
  return {
    answer: formatted,
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `${num1} ${opSymbol} ${num2} = ${formatted}`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

export function solveSocialArithmetic(text: string): MathResult | null {
  const clean = normalizeIndonesianNumbers(text).toLowerCase().trim();

  // 1. Perbandingan Berbalik Nilai (Pekerja & Hari / Proyek)
  // Contoh: "5 pekerja menyelesaikan pekerjaan dalam 12 hari, berapa hari jika dikerjakan 10 pekerja?"
  const socialNumCount = (clean.match(/\d+(?:\.\d+)?/g) || []).length;
  const isMultiRateProduction =
    /\b(?:menghasilkan|membuat|memproduksi|mencetak|mengisi|barang|produk|unit|kue|roti|halaman|soal|baju|sepatu|potong)\b/i.test(clean);
  if (
    socialNumCount === 3 &&
    !isMultiRateProduction &&
    !/\b(tambahan\s+pekerja|pekerja\s+tambahan|ditambah\s+\d+\s+(?:orang\s+)?pekerja)\b/.test(clean)
  ) {
    const workerNoun = "(?:orang\\s+)?(?:pekerja|buruh|tukang|kuli|karyawan|pegawai|orang)";
    const workerMatch =
      clean.match(
        new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${workerNoun}[\\s\\S]{0,85}?(\\d+(?:\\.\\d+)?)\\s*(hari|jam|menit|minggu)[\\s\\S]{0,95}?(\\d+(?:\\.\\d+)?)\\s*${workerNoun}`, "i")
      ) ||
      clean.match(
        new RegExp(`(?:suatu\\s+)?pekerjaan[\\s\\S]{0,40}?(?:selesai|dalam)\\s*(\\d+(?:\\.\\d+)?)\\s*(hari|jam|menit|minggu)[\\s\\S]{0,30}?(?:oleh|dengan)\\s*(\\d+(?:\\.\\d+)?)\\s*${workerNoun}[\\s\\S]{0,95}?(\\d+(?:\\.\\d+)?)\\s*${workerNoun}`, "i")
      );
    if (workerMatch) {
      const isTimeFirst = /^(?:suatu\s+)?pekerjaan/i.test(workerMatch[0]);
      const p1 = parseFloat(isTimeFirst ? workerMatch[3] : workerMatch[1]);
      const h1 = parseFloat(isTimeFirst ? workerMatch[1] : workerMatch[2]);
      const unit = (isTimeFirst ? workerMatch[2] : workerMatch[3]).toLowerCase();
      const p2 = parseFloat(workerMatch[4]);
      if (p1 > 0 && h1 > 0 && p2 > 0) {
        const h2 = (p1 * h1) / p2;
        const formattedH2 = Number.isInteger(h2) ? `${h2}` : String(parseFloat(h2.toFixed(2)));
        return {
          answer: `${formattedH2} ${unit}`,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Perbandingan berbalik nilai: (${p1} pekerja × ${h1} ${unit}) ÷ ${p2} pekerja = ${formattedH2} ${unit}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // 2. Bruto, Netto, dan Tara
  // Contoh: "Bruto 50 kg dan tara 2%, berapa netto?"
  const brutoNettoMatch = clean.match(/bruto\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(?:kg|gram).*?tara\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%/i) ||
                          clean.match(/tara\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%.*?bruto\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(?:kg|gram)/i);
  if (brutoNettoMatch && (clean.includes("netto") || clean.includes("bersih"))) {
    let bruto: number, taraPct: number;
    if (clean.indexOf("bruto") < clean.indexOf("tara")) {
      bruto = parseFloat(brutoNettoMatch[1]);
      taraPct = parseFloat(brutoNettoMatch[2]);
    } else {
      taraPct = parseFloat(brutoNettoMatch[1]);
      bruto = parseFloat(brutoNettoMatch[2]);
    }
    const taraBerat = (taraPct / 100) * bruto;
    const netto = bruto - taraBerat;
    return {
      answer: `${netto} kg`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Tara = ${taraPct}% × ${bruto} kg = ${taraBerat} kg. Netto = Bruto - Tara = ${bruto} - ${taraBerat} = ${netto} kg.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// 14b. Shopping & Change Arithmetic (Kembalian Belanja)
export function solveShoppingChange(text: string): MathResult | null {
  const norm = text.toLowerCase().trim();
  if (!norm.includes("kembalian") && !norm.includes("uang kembali") && !norm.includes("sisa uang")) return null;

  // Pay amount (supports "membayar dengan 50.000", "membayar uang 100.000", "bayar Rp 50.000")
  const payMatch = norm.match(/(?:membayar|bayar)\s+(?:dengan\s+(?:uang\s+)?|uang\s+)?(?:rp\.?\s*)?([0-9\.]+)/);
  if (!payMatch) return null;
  const pay = parseInt(payMatch[1].replace(/[^0-9]/g, ""), 10);
  if (isNaN(pay) || pay <= 0) return null;

  // Find item purchases: '<qty> <unit>? <item> [seharga|@|dengan harga] <price>'
  const itemRegex = /(\d+)\s*(?:kg|kilo|gram|gr|liter|ltr|buah|biji|bungkus|botol|kaleng|pack|pcs|item|kotak|lembar|porsi|pasang)?\s+([a-zA-Z]+(?:\s+[a-zA-Z]+)*?)\s*(?:seharga|@|dengan\s+harga)\s*(?:rp\.?\s*)?([0-9\.]+)(?:\s+per\s*(?:kg|kilo|gram|liter|buah|biji|bungkus|botol|kaleng|pack|pcs|item|kotak|satuan))?/g;
  const items = [...norm.matchAll(itemRegex)];
  if (items.length === 0) return null;

  let totalCost = 0;
  const details: string[] = [];
  for (const it of items) {
    const qty = parseInt(it[1], 10);
    const name = it[2];
    const unitPrice = parseInt(it[3].replace(/[^0-9]/g, ""), 10);
    const subtotal = qty * unitPrice;
    totalCost += subtotal;
    details.push(`${qty} ${name} @ Rp ${unitPrice.toLocaleString("id-ID")} = Rp ${subtotal.toLocaleString("id-ID")}`);
  }

  const change = pay - totalCost;
  if (change < 0) return null;

  return {
    answer: change.toLocaleString("id-ID"),
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `Total belanja: ${details.join(", ")} (Total Rp ${totalCost.toLocaleString("id-ID")}). Pembayaran Rp ${pay.toLocaleString("id-ID")}, kembalian = Rp ${change.toLocaleString("id-ID")}.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

// 14c. Age Ratio & Future Year Equations (Soal Persamaan Umur)
export function solveAgeProblem(text: string): MathResult | null {
  const norm = text.toLowerCase().trim();
  if (!norm.includes("umur") && !norm.includes("usia")) return null;

  // Supports "umur ayah 40 tahun, anak 10 tahun", "usia kakak 24 tahun, usia
  // adik 6 tahun", and "Ibu berusia 40 tahun dan anaknya 10 tahun" (subject
  // before berusia/berumur; possessive "-nya" is not part of the name).
  const ageRegex = /(?:(?:umur|usia)\s+([a-zA-Z]+)|([a-zA-Z]+)\s+(?:berusia|berumur)|([a-zA-Z]+))\s*(?:sekarang|saat\s+ini)?\s*(?:adalah\s+)?(\d+)\s*tahun/g;
  const cleanAgeName = (raw: string) => raw.replace(/nya$/i, "");
  const matches = [...norm.matchAll(ageRegex)].filter(
    (m) => !["berusia", "berumur", "umur", "usia", "tahun", "dan", "sekarang"].includes(cleanAgeName(m[1] || m[2] || m[3] || ""))
  );
  if (matches.length >= 2) {
    const p1 = cleanAgeName(matches[0][1] || matches[0][2] || matches[0][3]);
    const a1 = parseInt(matches[0][4], 10);
    const p2 = cleanAgeName(matches[1][1] || matches[1][2] || matches[1][3]);
    const a2 = parseInt(matches[1][4], 10);

    // "menjadi" is optional: "...berapa tahun lagi usia ayah tepat dua kali usia anaknya?"
    const multMatch = norm.match(/(?:berapa\s+tahun\s+lagi(?:kah)?|kapan|dalam\s+berapa\s+tahun)\s+(?:umur|usia)?\s*[a-zA-Z]*\s*(?:akan\s+)?(?:menjadi\s*)?(?:tepat\s+)?([a-zA-Z0-9]+)\s+kali/);
    if (multMatch) {
      const multWord = multMatch[1];
      const wordMap: Record<string, number> = { dua: 2, "2": 2, tiga: 3, "3": 3, empat: 4, "4": 4, lima: 5, "5": 5 };
      const m = wordMap[multWord] || parseInt(multWord, 10);
      if (m && m > 1) {
        // a1 + x = m * (a2 + x) => a1 - m*a2 = (m - 1)*x => x = (a1 - m*a2)/(m - 1)
        const x = (a1 - m * a2) / (m - 1);
        if (x >= 0 && Number.isInteger(x)) {
          return {
            answer: `${x} tahun`,
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Umur ${p1} sekarang ${a1} tahun, umur ${p2} ${a2} tahun. Dalam ${x} tahun lagi: umur ${p1} menjadi ${a1 + x} tahun dan ${p2} menjadi ${a2 + x} tahun (${a1 + x} = ${m} × ${a2 + x}).`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
    }
  }

  // Ratio-sum / ratio-diff pattern (delegated to shared/math)
  const sharedAge = solveSharedAgeRatioAndLinear(text);
  if (sharedAge) {
    return {
      answer: sharedAge.answer,
      category: sharedAge.category,
      confidence: 1,
      explanation: sharedAge.explanation,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  return null;
}

// 14d. Animal Legs Arithmetic (Perhitungan Jumlah Kaki Hewan)
export function solveAnimalLegs(text: string): MathResult | null {
  const norm = text.toLowerCase().trim();
  if (!norm.includes("kaki")) return null;

  const LEG_MAP: Record<string, number> = {
    ayam: 2, bebek: 2, burung: 2, angsa: 2, unggas: 2, pinguin: 2, manusia: 2,
    sapi: 4, kambing: 4, kerbau: 4, kuda: 4, kucing: 4, anjing: 4, domba: 4,
    gajah: 4, harimau: 4, singa: 4, rusa: 4, kelinci: 4, banteng: 4, unta: 4,
    katak: 4, kodok: 4, komodo: 4, jerapah: 4, buaya: 4, zebra: 4, babi: 4,
    laba: 8, "laba-laba": 8, kalajengking: 8, kepiting: 10,
    semut: 6, serangga: 6, lebah: 6, nyamuk: 6, lalat: 6, belalang: 6, "kupu-kupu": 6,
    ikan: 0, ular: 0, belut: 0,
  };

  const itemRegex = /(\d+)\s*(?:ekor)?\s+([a-zA-Z\-]+)/g;
  const matches = [...norm.matchAll(itemRegex)];
  const found: Array<{ qty: number; animal: string; legsPerAnimal: number; totalLegs: number }> = [];
  for (const m of matches) {
    const qty = parseInt(m[1], 10);
    const animal = m[2];
    if (LEG_MAP[animal] !== undefined) {
      found.push({ qty, animal, legsPerAnimal: LEG_MAP[animal], totalLegs: qty * LEG_MAP[animal] });
    }
  }

  if (found.length >= 2 && (norm.includes("jumlah") || norm.includes("total") || norm.includes("seluruh") || norm.includes("banyak kaki") || norm.includes("berapa kaki"))) {
    const total = found.reduce((acc, curr) => acc + curr.totalLegs, 0);
    const details = found.map((f) => `${f.qty} ${f.animal} (${f.qty}×${f.legsPerAnimal}=${f.totalLegs})`).join(" + ");
    return {
      answer: `${total} kaki`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Perhitungan jumlah kaki: ${details} = ${total} kaki.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  return null;
}

export function solveMathConstants(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  if (/(?:nilai|angka)\s+(?:dari\s+)?(?:pi|\u03c0)\b/i.test(clean) || clean === "pi" || clean === "π") {
    return {
      answer: "3.14159 atau 22/7",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Pi (π) adalah konstanta rasio keliling lingkaran terhadap diameternya.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  if (/(?:nilai|angka)\s+(?:dari\s+)?(?:bilangan\s+)?euler\b/i.test(clean)) {
    return {
      answer: "2.71828",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Bilangan Euler (e) adalah basis logaritma natural bernilai sekitar 2.71828.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// ============================================================================
// 16. PHYSICS & UNIT CONVERSIONS (Kecepatan, Massa Jenis, Gaya, Energi, Ohm, Suhu)
// ============================================================================

export function solvePhysicsAndUnits(text: string): MathResult | null {
  const clean = normalizeIndonesianNumbers(text).toLowerCase().trim();

  // 1. Kecepatan: km/jam ke m/s
  const kmhToMs = clean.match(/(\d+(?:[\.,]\d+)?)\s*(?:km\/jam|km\/h).*?(?:m\/s|meter\/detik)/i);
  if (kmhToMs) {
    const vKmh = parseFloat(kmhToMs[1].replace(",", "."));
    const vMs = Math.round((vKmh / 3.6) * 100) / 100;
    return {
      answer: `${vMs} m/s`,
      category: "FISIKA",
      confidence: 1,
      explanation: `${vKmh} km/jam = ${vKmh} / 3.6 = ${vMs} m/s`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2. Kecepatan: m/s ke km/jam
  const msToKmh = clean.match(/(\d+(?:[\.,]\d+)?)\s*(?:m\/s|meter\/detik).*?(?:km\/jam|km\/h)/i);
  if (msToKmh) {
    const vMs = parseFloat(msToKmh[1].replace(",", "."));
    const vKmh = Math.round((vMs * 3.6) * 100) / 100;
    return {
      answer: `${vKmh} km/jam`,
      category: "FISIKA",
      confidence: 1,
      explanation: `${vMs} m/s = ${vMs} * 3.6 = ${vKmh} km/jam`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 3. Massa Jenis (rho = m / V)
  const rhoMatch = clean.match(/massa\s+(\d+(?:\.\d+)?)\s*(gram|g|kg).*volume\s+(\d+(?:\.\d+)?)\s*(cm3|cm\^3|m3|m\^3|ml|liter).*massa\s+jenis/i) ||
                   clean.match(/massa\s+jenis.*massa\s+(\d+(?:\.\d+)?)\s*(gram|g|kg).*volume\s+(\d+(?:\.\d+)?)\s*(cm3|cm\^3|m3|m\^3|ml|liter)/i);
  if (rhoMatch) {
    const m = parseFloat(rhoMatch[1]);
    const mUnit = rhoMatch[2];
    const v = parseFloat(rhoMatch[3]);
    const vUnit = rhoMatch[4];
    if (v > 0) {
      const rho = Math.round((m / v) * 100) / 100;
      const unitOut = (mUnit.startsWith("k") && vUnit.includes("m3")) ? "kg/m³" : "g/cm³";
      return {
        answer: `${rho} ${unitOut}`,
        category: "FISIKA",
        confidence: 1,
        explanation: `ρ = m / V = ${m} / ${v} = ${rho} ${unitOut}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 3a. Konversi Satuan Massa Jenis (g/cm³ ke kg/m³ atau Satuan Internasional)
  // Contoh: "Massa jenis suatu zat cair adalah 0,8 g/cm³. Jika dinyatakan dalam satuan Internasional (kg/m³), berapakah..."
  const rhoConvToSI = clean.match(/(\d+(?:[\.,]\d+)?)\s*(?:g\/cm3|g\/cm\^3|g\/cm³).*?(?:kg\/m3|kg\/m\^3|kg\/m³|satuan\s+internasional|si\b)/i);
  if (rhoConvToSI) {
    const val = parseFloat(rhoConvToSI[1].replace(",", "."));
    const ans = Math.round(val * 1000 * 100) / 100;
    return {
      answer: `${ans} kg/m³`,
      category: "FISIKA",
      confidence: 1,
      explanation: `${val} g/cm³ = ${val} × 1.000 = ${ans} kg/m³`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 3b. Konversi Satuan Massa Jenis (kg/m³ ke g/cm³ atau CGS)
  const rhoConvToCGS = clean.match(/(\d+(?:[\.,]\d+)?)\s*(?:kg\/m3|kg\/m\^3|kg\/m³).*?(?:g\/cm3|g\/cm\^3|g\/cm³|cgs\b)/i);
  if (rhoConvToCGS) {
    const val = parseFloat(rhoConvToCGS[1].replace(",", "."));
    const ans = Math.round((val / 1000) * 10000) / 10000;
    return {
      answer: `${ans} g/cm³`,
      category: "FISIKA",
      confidence: 1,
      explanation: `${val} kg/m³ = ${val} / 1.000 = ${ans} g/cm³`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 4. Hukum II Newton (F = m * a)
  const gayaMatch = clean.match(/(?:gaya|f\s*=).*massa\s+(\d+(?:\.\d+)?)\s*kg.*percepatan\s+(\d+(?:\.\d+)?)\s*(?:m\/s2|m\/s\^2)/i) ||
                    clean.match(/massa\s+(\d+(?:\.\d+)?)\s*kg.*percepatan\s+(\d+(?:\.\d+)?)\s*(?:m\/s2|m\/s\^2).*(?:berapa\s+)?gaya/i);
  if (gayaMatch) {
    const m = parseFloat(gayaMatch[1]);
    const a = parseFloat(gayaMatch[2]);
    const f = Math.round(m * a * 100) / 100;
    return {
      answer: `${f} N`,
      category: "FISIKA",
      confidence: 1,
      explanation: `F = m * a = ${m} * ${a} = ${f} Newton (N)`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 5. Energi Kinetik (Ek = 1/2 * m * v^2)
  const ekMatch = clean.match(/energi\s+kinetik.*massa\s+(\d+(?:\.\d+)?)\s*kg.*kecepatan\s+(\d+(?:\.\d+)?)\s*m\/s/i) ||
                  clean.match(/massa\s+(\d+(?:\.\d+)?)\s*kg.*kecepatan\s+(\d+(?:\.\d+)?)\s*m\/s.*energi\s+kinetik/i);
  if (ekMatch) {
    const m = parseFloat(ekMatch[1]);
    const v = parseFloat(ekMatch[2]);
    const ek = 0.5 * m * v * v;
    return {
      answer: `${ek} J`,
      category: "FISIKA",
      confidence: 1,
      explanation: `Ek = 1/2 * m * v² = 0.5 * ${m} * ${v}² = ${ek} Joule (J)`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 6. Energi Potensial (Ep = m * g * h)
  const epMatch = clean.match(/energi\s+potensial.*massa\s+(\d+(?:\.\d+)?)\s*kg.*ketinggian\s+(\d+(?:\.\d+)?)\s*m/i) ||
                  clean.match(/massa\s+(\d+(?:\.\d+)?)\s*kg.*ketinggian\s+(\d+(?:\.\d+)?)\s*m.*energi\s+potensial/i);
  if (epMatch) {
    const m = parseFloat(epMatch[1]);
    const h = parseFloat(epMatch[2]);
    const gExplicit = clean.match(/\b(?:g|gravitasi)\s*(?:=|:)?\s*(\d+(?:\.\d+)?)\s*(?:m\/s|$|\s|,|\))/i);
    const g = gExplicit ? parseFloat(gExplicit[1]) : 10;
    const ep = Math.round(m * g * h * 1000) / 1000;
    return {
      answer: `${ep} J`,
      category: "FISIKA",
      confidence: 1,
      explanation: `Ep = m * g * h = ${m} * ${g} * ${h} = ${ep} Joule (J)`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 7. Hukum Ohm (V = I * R, I = V / R, R = V / I)
  const teganganMatch = clean.match(/(?:tegangan|beda\s+potensial|voltase).*arus\s+(\d+(?:\.\d+)?)\s*a(?:mpere)?.*hambatan\s+(\d+(?:\.\d+)?)\s*ohm/i);
  if (teganganMatch) {
    const i = parseFloat(teganganMatch[1]);
    const r = parseFloat(teganganMatch[2]);
    const v = Math.round(i * r * 100) / 100;
    return {
      answer: `${v} V`,
      category: "FISIKA",
      confidence: 1,
      explanation: `V = I * R = ${i} * ${r} = ${v} Volt (V)`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const arusMatch = clean.match(/(?:kuat\s+arus|arus).*tegangan\s+(\d+(?:\.\d+)?)\s*v(?:olt)?.*hambatan\s+(\d+(?:\.\d+)?)\s*ohm/i);
  if (arusMatch) {
    const v = parseFloat(arusMatch[1]);
    const r = parseFloat(arusMatch[2]);
    if (r > 0) {
      const i = Math.round((v / r) * 100) / 100;
      return {
        answer: `${i} A`,
        category: "FISIKA",
        confidence: 1,
        explanation: `I = V / R = ${v} / ${r} = ${i} Ampere (A)`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const hambatanMatch = clean.match(/hambatan.*tegangan\s+(\d+(?:\.\d+)?)\s*v(?:olt)?.*(?:arus|kuat\s+arus)\s+(\d+(?:\.\d+)?)\s*a(?:mpere)?/i);
  if (hambatanMatch) {
    const v = parseFloat(hambatanMatch[1]);
    const i = parseFloat(hambatanMatch[2]);
    if (i > 0) {
      const r = Math.round((v / i) * 100) / 100;
      return {
        answer: `${r} Ohm`,
        category: "FISIKA",
        confidence: 1,
        explanation: `R = V / I = ${v} / ${i} = ${r} Ohm (Ω)`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 8. Konversi Suhu (hanya untuk konversi 1 nilai suhu, dukung tanda negatif)
  const isTempDelta = /\b(?:selisih|kenaikan|penurunan|perubahan|menjadi|ditambah|dikurangi|kalor|kalori|kkal|kcal|joule|kj|energi\s+panas|dipanaskan|didinginkan|memanaskan|mendinginkan|massa|gram|kilogram|\bkg\b|kalor\s+jenis|lebur|uap|mendidih|mencair|membeku|menguap|dari\s+-?\d)\b|kal\/|kcal\/|j\/(?:kg|g)/i.test(clean);
  const tempNumTokens = clean.match(/-?\d+(?:\.\d+)?/g);
  if (!isTempDelta && tempNumTokens && tempNumTokens.length === 1) {
    const conn = "(?:ke|dalam(?:\\s+skala)?|berapa(?:\\s+derajat)?|sama\\s+dengan|setara\\s+dengan|=|adalah|diubah\\s+ke|dikonversi\\s+ke)";
    const cToF = clean.match(new RegExp(`(?:^|\\s)(-?\\d+(?:\\.\\d+)?)\\s*(?:°|derajat\\s+)?c(?:el[sc]ius)?(?![a-z/])\\s*${conn}\\s*(?:berapa\\s+)?(?:°|derajat\\s+)?f(?:ahrenheit)?\\b`, "i"));
    if (cToF) {
      const c = parseFloat(cToF[1]);
      const f = Math.round(((9 / 5) * c + 32) * 100) / 100;
      return {
        answer: `${f}°F`,
        category: "FISIKA",
        confidence: 1,
        explanation: `${c}°C = (9/5 * ${c}) + 32 = ${f}°F`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    const cToR = clean.match(new RegExp(`(?:^|\\s)(-?\\d+(?:\\.\\d+)?)\\s*(?:°|derajat\\s+)?c(?:el[sc]ius)?(?![a-z/])\\s*${conn}\\s*(?:berapa\\s+)?(?:°|derajat\\s+)?r(?:eamur)?\\b`, "i"));
    if (cToR) {
      const c = parseFloat(cToR[1]);
      const r = Math.round(((4 / 5) * c) * 100) / 100;
      return {
        answer: `${r}°R`,
        category: "FISIKA",
        confidence: 1,
        explanation: `${c}°C = 4/5 * ${c} = ${r}°R`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    const cToK = clean.match(new RegExp(`(?:^|\\s)(-?\\d+(?:\\.\\d+)?)\\s*(?:°|derajat\\s+)?c(?:el[sc]ius)?(?![a-z/])\\s*${conn}\\s*(?:berapa\\s+)?(?:°|derajat\\s+)?k(?:elvin)?\\b`, "i"));
    if (cToK) {
      const c = parseFloat(cToK[1]);
      const k = Math.round((c + 273) * 100) / 100;
      return {
        answer: `${k} K`,
        category: "FISIKA",
        confidence: 1,
        explanation: `${c}°C = ${c} + 273 = ${k} K`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    const fToC = clean.match(new RegExp(`(?:^|\\s)(-?\\d+(?:\\.\\d+)?)\\s*(?:°|derajat\\s+)?f(?:ahrenheit)?(?![a-z/])\\s*${conn}\\s*(?:berapa\\s+)?(?:°|derajat\\s+)?c(?:el[sc]ius)?\\b`, "i"));
    if (fToC) {
      const f = parseFloat(fToC[1]);
      const c = Math.round(((5 / 9) * (f - 32)) * 100) / 100;
      return {
        answer: `${c}°C`,
        category: "FISIKA",
        confidence: 1,
        explanation: `${f}°F = 5/9 * (${f} - 32) = ${c}°C`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 9. Usaha (W = F * s)
  const usahaMatch = clean.match(/(?:usaha|w\s*=).*gaya\s+(\d+(?:\.\d+)?)\s*n(?:ewton)?.*(?:jarak|perpindahan|sejauh)\s+(\d+(?:\.\d+)?)\s*m/i) ||
                     clean.match(/gaya\s+(\d+(?:\.\d+)?)\s*n(?:ewton)?.*(?:jarak|perpindahan|sejauh)\s+(\d+(?:\.\d+)?)\s*m.*(?:usaha|w\b)/i);
  if (usahaMatch) {
    const f = parseFloat(usahaMatch[1]);
    const s = parseFloat(usahaMatch[2]);
    const w = Math.round(f * s * 100) / 100;
    return {
      answer: `${w} J`,
      category: "FISIKA",
      confidence: 1,
      explanation: `W = F * s = ${f} N * ${s} m = ${w} Joule (J)`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 10. Tekanan (P = F / A)
  const tekananMatch = clean.match(/(?:tekanan|p\s*=).*gaya\s+(\d+(?:\.\d+)?)\s*n(?:ewton)?.*(?:luas|penampang)\s+(\d+(?:\.\d+)?)\s*(?:m2|m\^2|m²)/i) ||
                       clean.match(/gaya\s+(\d+(?:\.\d+)?)\s*n(?:ewton)?.*(?:luas|penampang)\s+(\d+(?:\.\d+)?)\s*(?:m2|m\^2|m²).*(?:berapa\s+)?tekanan/i);
  if (tekananMatch) {
    const f = parseFloat(tekananMatch[1]);
    const a = parseFloat(tekananMatch[2]);
    if (a > 0) {
      const p = Math.round((f / a) * 100) / 100;
      return {
        answer: `${p} Pa`,
        category: "FISIKA",
        confidence: 1,
        explanation: `P = F / A = ${f} N / ${a} m² = ${p} Pascal (N/m²)`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 11. Daya (P = W / t)
  const dayaMatch = clean.match(/(?:daya|p\s*=).*usaha\s+(\d+(?:\.\d+)?)\s*j(?:oule)?.*waktu\s+(\d+(?:\.\d+)?)\s*(?:s|sekon|detik)/i) ||
                    clean.match(/usaha\s+(\d+(?:\.\d+)?)\s*j(?:oule)?.*waktu\s+(\d+(?:\.\d+)?)\s*(?:s|sekon|detik).*(?:berapa\s+)?daya/i);
  if (dayaMatch) {
    const w = parseFloat(dayaMatch[1]);
    const t = parseFloat(dayaMatch[2]);
    if (t > 0) {
      const p = Math.round((w / t) * 100) / 100;
      return {
        answer: `${p} Watt`,
        category: "FISIKA",
        confidence: 1,
        explanation: `P = W / t = ${w} J / ${t} s = ${p} Watt (W)`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  return null;
}

// ============================================================================
// 17. TIME ARITHMETIC & INDONESIAN TIME ZONES (Selisih Jam, Kedatangan, WIB/WITA/WIT)
// ============================================================================

export function solveTimeAndDuration(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  // 1. Durasi Perjalanan / Selisih Waktu
  const durasiMatch = clean.match(/(?:berangkat|mulai|start)\s+(?:pukul|jam)\s*(\d{1,2})[:.](\d{2}).*(?:tiba|sampai|selesai|finish)\s+(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})/i) ||
                      clean.match(/(?:lama\s+perjalanan|selisih\s+waktu|durasi).*(?:pukul|jam)\s*(\d{1,2})[:.](\d{2}).*(?:sampai|hingga|tiba|dan)\s*(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})/i);
  if (durasiMatch) {
    const h1 = parseInt(durasiMatch[1], 10);
    const m1 = parseInt(durasiMatch[2], 10);
    const h2 = parseInt(durasiMatch[3], 10);
    const m2 = parseInt(durasiMatch[4], 10);

    const min1 = h1 * 60 + m1;
    let min2 = h2 * 60 + m2;
    if (min2 < min1) {
      min2 += 24 * 60;
    }

    const diff = min2 - min1;
    const durH = Math.floor(diff / 60);
    const durM = diff % 60;

    let ans = "";
    if (durH > 0 && durM > 0) ans = `${durH} jam ${durM} menit`;
    else if (durH > 0) ans = `${durH} jam`;
    else ans = `${durM} menit`;

    return {
      answer: ans,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Dari ${String(h1).padStart(2, "0")}.${String(m1).padStart(2, "0")} sampai ${String(h2).padStart(2, "0")}.${String(m2).padStart(2, "0")} adalah ${ans} (${diff} menit).`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2. Waktu Tiba dari Waktu Berangkat + Durasi
  const tibaMatch = clean.match(/(?:berangkat|mulai)\s+(?:pukul|jam)\s*(\d{1,2})[:.](\d{2}).*lama\s+(?:perjalanan|waktu)?\s*(\d+)\s*jam(?:\s*(\d+)\s*menit)?.*tiba/i);
  if (tibaMatch) {
    const h1 = parseInt(tibaMatch[1], 10);
    const m1 = parseInt(tibaMatch[2], 10);
    const addH = parseInt(tibaMatch[3], 10);
    const addM = tibaMatch[4] ? parseInt(tibaMatch[4], 10) : 0;

    const totalMin = (h1 * 60 + m1 + addH * 60 + addM) % 1440;
    const endH = Math.floor(totalMin / 60);
    const endM = totalMin % 60;
    const ans = `${String(endH).padStart(2, "0")}.${String(endM).padStart(2, "0")}`;

    return {
      answer: ans,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${String(h1).padStart(2, "0")}.${String(m1).padStart(2, "0")} + ${addH} jam ${addM} menit = ${ans}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2b. Waktu Selesai dari Waktu Mulai + Durasi ("mulai pukul 09.47 dan berlangsung 95 menit, selesai pukul berapa?")
  const selesaiMatch =
    clean.match(
      /(?:mulai|berangkat|dimulai)\s+(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})\b[^?]*?\b(?:berlangsung|selama|durasi(?:nya)?|lama(?:nya)?)\s+(?:selama\s+)?(?:(\d+)\s*jam(?:\s*(\d+)\s*menit)?|(\d+)\s*menit)\b/i
    ) ||
    clean.match(
      /(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})\b[^?]*?\b(?:berlangsung|selama)\s+(?:(\d+)\s*jam(?:\s*(\d+)\s*menit)?|(\d+)\s*menit)\b[^?]*?\b(?:selesai|berakhir|pukul\s+berapa)\b/i
    );
  if (selesaiMatch) {
    const h1 = parseInt(selesaiMatch[1], 10);
    const m1 = parseInt(selesaiMatch[2], 10);
    const durMin = selesaiMatch[5]
      ? parseInt(selesaiMatch[5], 10)
      : parseInt(selesaiMatch[3], 10) * 60 + (selesaiMatch[4] ? parseInt(selesaiMatch[4], 10) : 0);
    if (h1 <= 23 && m1 <= 59 && durMin > 0 && durMin <= 24 * 60) {
      const totalMin = (h1 * 60 + m1 + durMin) % 1440;
      const ans = `${String(Math.floor(totalMin / 60)).padStart(2, "0")}.${String(totalMin % 60).padStart(2, "0")}`;
      return {
        answer: ans,
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `${String(h1).padStart(2, "0")}.${String(m1).padStart(2, "0")} + ${durMin} menit = ${ans}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 3. Selisih Antar Zona Waktu Indonesia
  if (/selisih\s+waktu.*wib.*wit\b/i.test(clean) || /selisih\s+waktu.*wit.*wib\b/i.test(clean)) {
    return {
      answer: "2 jam",
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: "Selisih waktu antara WIB (UTC+7) dan WIT (UTC+9) adalah 2 jam. WIT lebih cepat 2 jam dari WIB.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (/selisih\s+waktu.*wib.*wita\b/i.test(clean) || /selisih\s+waktu.*wita.*wib\b/i.test(clean)) {
    return {
      answer: "1 jam",
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: "Selisih waktu antara WIB (UTC+7) dan WITA (UTC+8) adalah 1 jam. WITA lebih cepat 1 jam dari WIB.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (/selisih\s+waktu.*wita.*wit\b/i.test(clean) || /selisih\s+waktu.*wit.*wita\b/i.test(clean)) {
    return {
      answer: "1 jam",
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: "Selisih waktu antara WITA (UTC+8) dan WIT (UTC+9) adalah 1 jam. WIT lebih cepat 1 jam dari WITA.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 4. Konversi Jam Antara Zona Waktu
  const zonaConvertMatch = clean.match(/(?:pukul|jam)\s*(\d{1,2})[:.](\d{2})\s*(wib|wita|wit).*pukul\s+berapa\s+(?:di\s+)?(wib|wita|wit|jayapura|papua|bali|makassar|jakarta|jawa)/i);
  if (zonaConvertMatch) {
    const h = parseInt(zonaConvertMatch[1], 10);
    const m = parseInt(zonaConvertMatch[2], 10);
    const fromZone = zonaConvertMatch[3].toUpperCase();
    const toTarget = zonaConvertMatch[4].toLowerCase();

    const zoneOffsets: Record<string, number> = { WIB: 7, WITA: 8, WIT: 9 };
    let toZone = "WIB";
    if (toTarget.includes("wit") && !toTarget.includes("wita")) toZone = "WIT";
    else if (toTarget.includes("wita") || toTarget.includes("bali") || toTarget.includes("makassar")) toZone = "WITA";
    else if (toTarget.includes("jayapura") || toTarget.includes("papua")) toZone = "WIT";
    else toZone = "WIB";

    const diffH = zoneOffsets[toZone] - zoneOffsets[fromZone];
    const targetH = (h + diffH + 24) % 24;
    const ans = `${String(targetH).padStart(2, "0")}.${String(m).padStart(2, "0")} ${toZone}`;

    return {
      answer: ans,
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: `${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")} ${fromZone} setara dengan ${ans} (selisih ${Math.abs(diffH)} jam).`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 5. Daerah / Provinsi Zona Waktu
  const zonaDaerahMatch = clean.match(/(?:provinsi\s+)?(bali|jakarta|jayapura|papua|maluku|aceh|jawa\s+barat|jawa\s+timur|jawa\s+tengah|sulawesi\s+selatan|sulawesi\s+utara|ntb|ntt|kalimantan\s+barat|kalimantan\s+timur)\s+(?:termasuk\s+)?zona\s+waktu/i);
  if (zonaDaerahMatch) {
    const d = zonaDaerahMatch[1];
    let zone = "WIB";
    let desc = "Waktu Indonesia Barat (UTC+7)";
    if (["bali", "sulawesi selatan", "sulawesi utara", "ntb", "ntt", "kalimantan timur"].includes(d)) {
      zone = "WITA";
      desc = "Waktu Indonesia Tengah (UTC+8)";
    } else if (["jayapura", "papua", "maluku"].includes(d)) {
      zone = "WIT";
      desc = "Waktu Indonesia Timur (UTC+9)";
    }

    return {
      answer: `${zone} (${desc})`,
      category: "PENGETAHUAN UMUM",
      confidence: 1,
      explanation: `Wilayah ${d.toUpperCase()} termasuk dalam pembagian zona waktu ${zone}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}
