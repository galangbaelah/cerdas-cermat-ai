/**
 * Shared Core Word-Math & Number Theory Solvers (`shared/math/wordMathCore.ts`)
 * Single source of truth across `server/localMath.ts` and `src/utils/browserWordMath.ts` for:
 * - FPB/GCD & KPK/LCM (single and combined, BigInt-safe)
 * - Age ratio + sum/difference & 2-person sum+difference word problems
 * - Sequential unknown-number reverse-operation puzzles (exact Fraction arithmetic)
 * - Basic list statistics (mean, median, modus, range) with Indonesian ", dan" & decimal guards
 */
import {
  Fraction,
  formatMathNumber,
  gcd,
  lcm,
  normalizeIndonesianNumbers,
  parseIndoNumber,
} from "./mathPrimitives";
import type { SharedMathHit } from "./socialArithmeticCore";

export function solveSharedFpbKpk(
  rawQuestion: string,
  options?: { allowWordStoryGuard?: boolean }
): SharedMathHit | null {
  const clean = (rawQuestion || "").trim();
  if (!clean) return null;

  const asksFpb = /\b(?:fpb|gcd)\b/i.test(clean);
  const asksKpk = /\b(?:kpk|lcm)\b/i.test(clean);
  if (!asksFpb && !asksKpk) return null;

  // Reject compound arithmetic expressions or unknown variable equations
  if (/[+\-*/×÷^=]|\b(?:ditambah|dikurangi|dikali|dibagi|kuadrat|pangkat|selisih|jumlah)\b/i.test(clean)) {
    return null;
  }
  if (/\b[a-z]\b|\d+[a-z]\b/i.test(clean)) return null;
  if (options?.allowWordStoryGuard !== false) {
    if (/\b(hari|tanggal|pukul|bersama|lampu|menit|detik|paket|kantong)\b/i.test(clean)) {
      return null;
    }
  }

  if (asksFpb && asksKpk) {
    const bothMatch = clean.match(
      /(?:fpb|gcd)\s+dan\s+(?:kpk|lcm)\s+(?:dari\s+)?(\d+(?:\s*(?:dan|,|\s)\s*\d+)+)/i
    );
    const revBothMatch = !bothMatch
      ? clean.match(/(?:kpk|lcm)\s+dan\s+(?:fpb|gcd)\s+(?:dari\s+)?(\d+(?:\s*(?:dan|,|\s)\s*\d+)+)/i)
      : null;
    const numsRaw = bothMatch?.[1] || revBothMatch?.[1];
    if (!numsRaw) return null;
    const vals = (numsRaw.match(/\d+/g) || []).map((v) => BigInt(v));
    if (vals.length < 2 || vals.length > 6 || vals.some((v) => v <= 0n)) return null;
    const fpbVal = vals.reduce((acc, v) => gcd(acc, v));
    const kpkVal = vals.reduce((acc, v) => lcm(acc, v));
    return {
      answer: revBothMatch ? `KPK: ${kpkVal}, FPB: ${fpbVal}` : `FPB: ${fpbVal}, KPK: ${kpkVal}`,
      explanation: `FPB(${vals.join(", ")}) = ${fpbVal} dan KPK(${vals.join(", ")}) = ${kpkVal}.`,
      category: "MATEMATIKA",
    };
  }

  const singleMatch = clean.match(
    asksFpb
      ? /(?:fpb|gcd)\s+(?:dari\s+)?(\d+(?:\s*(?:dan|,|\s)\s*\d+)+)/i
      : /(?:kpk|lcm)\s+(?:dari\s+)?(\d+(?:\s*(?:dan|,|\s)\s*\d+)+)/i
  );
  if (!singleMatch) return null;
  const vals = (singleMatch[1].match(/\d+/g) || []).map((v) => BigInt(v));
  if (vals.length < 2 || vals.length > 6 || vals.some((v) => v <= 0n)) return null;

  if (asksFpb) {
    const res = vals.reduce((acc, v) => gcd(acc, v));
    return {
      answer: res.toString(),
      explanation: `FPB(${vals.join(", ")}) = ${res}.`,
      category: "MATEMATIKA",
      numericValue: Number(res),
    };
  }
  const res = vals.reduce((acc, v) => lcm(acc, v));
  return {
    answer: res.toString(),
    explanation: `KPK(${vals.join(", ")}) = ${res}.`,
    category: "MATEMATIKA",
    numericValue: Number(res),
  };
}

export function solveSharedAgeRatioAndLinear(rawQuestion: string): SharedMathHit | null {
  const norm = (rawQuestion || "").toLowerCase().trim();
  if (!norm || (!norm.includes("umur") && !norm.includes("usia"))) return null;

  const wordMap: Record<string, number> = { dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6 };
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  // 1. Multiplicative ratio + sum/difference:
  // "Umur Budi 2 kali umur Andi. Jika jumlah umur mereka 36 tahun, berapa umur Budi?"
  const ratioMatch = norm.match(
    /(?:umur|usia)\s+([a-z]+)\s+(\d+|dua|tiga|empat|lima|enam)\s+kali\s+(?:umur|usia)\s+([a-z]+)/i
  );
  const sumOrDiffMatch = norm.match(
    /(jumlah|selisih)\s+(?:umur|usia)\s+(?:mereka|keduanya)(?:\s+adalah|\s+sekarang)?\s+(\d+)\s*tahun/i
  );
  const askAgeMatch = norm.match(/berapa(?:kah)?\s+(?:umur|usia)\s+([a-z]+)/i);
  if (ratioMatch && sumOrDiffMatch && askAgeMatch) {
    const p1 = ratioMatch[1].toLowerCase();
    const mult = wordMap[ratioMatch[2].toLowerCase()] ?? parseInt(ratioMatch[2], 10);
    const p2 = ratioMatch[3].toLowerCase();
    const isDiff = sumOrDiffMatch[1].toLowerCase() === "selisih";
    const total = parseInt(sumOrDiffMatch[2], 10);
    const target = askAgeMatch[1].toLowerCase();
    const denom = isDiff ? mult - 1 : mult + 1;
    if (mult > 1 && denom > 0 && total > 0 && total % denom === 0) {
      const age2 = total / denom;
      const age1 = age2 * mult;
      const displayTarget = target === p1 ? p1 : target === p2 ? p2 : null;
      if (displayTarget) {
        const resultAge = displayTarget === p1 ? age1 : age2;
        return {
          answer: `${resultAge} tahun`,
          explanation: `Misalkan umur ${cap(p2)} = x, maka umur ${cap(p1)} = ${mult}x. ${isDiff ? `${mult}x - x` : `${mult}x + x`} = ${total} ⇒ x = ${age2}. Jadi umur ${cap(p1)} = ${age1} tahun dan umur ${cap(p2)} = ${age2} tahun.`,
          category: "MATEMATIKA",
          numericValue: resultAge,
        };
      }
    }
  }

  return null;
}

export function solveSharedSequentialNumberPuzzle(rawQuestion: string): SharedMathHit | null {
  const raw = normalizeIndonesianNumbers(rawQuestion || "").trim();
  const lower = raw.toLowerCase();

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
      /(?:menjadi|sama\s+dengan|bernilai|=|(?:dan\s+)?hasil(?:\s*nya)?(?:\s+(?:akhir(?:nya)?|adalah|menjadi|sama\s+dengan|=))?)\s*(?:adalah\s+)?(-?\d+(?:\.\d+)?)\b(?!\s*(?:%|persen|\*|\/|\+|ditambah|dikurang|dikali|dibagi))/gi
    )
  );
  if (resultMatches.length === 0) return null;

  const lastResult = resultMatches[resultMatches.length - 1];
  if (lastResult.index === undefined) return null;

  const targetNum = parseFloat(lastResult[1]);
  if (!Number.isFinite(targetNum)) return null;

  const afterResult = lower.slice(lastResult.index + lastResult[0].length);
  if (/\b(?:ditambah|dijumlah|dikurang|dikali|dibagi)\b|[+\-*/=]|\d/.test(afterResult)) {
    return null;
  }

  const opsSegment = lower.slice(0, lastResult.index);
  const opRegex =
    /\b(ditambah(?:kan)?(?:\s+dengan)?|dijumlah(?:kan)?(?:\s+dengan)?|dikurang(?:i)?(?:\s+dengan|\s+oleh)?|dikali(?:kan)?(?:\s+dengan)?|dibagi(?:kan)?(?:\s+dengan|\s+oleh)?)\s+(-?\d+(?:\.\d+)?)\b/gi;

  type StepOp = { op: "+" | "-" | "*" | "/"; val: number; rawVal: string };
  const steps: StepOp[] = [];
  let m: RegExpExecArray | null;
  while ((m = opRegex.exec(opsSegment)) !== null) {
    const verb = m[1].toLowerCase();
    const val = parseFloat(m[2]);
    if (!Number.isFinite(val)) return null;
    let op: StepOp["op"] = "+";
    if (verb.startsWith("ditambah") || verb.startsWith("dijumlah")) op = "+";
    else if (verb.startsWith("dikurang")) op = "-";
    else if (verb.startsWith("dikali")) op = "*";
    else if (verb.startsWith("dibagi")) op = "/";
    steps.push({ op, val, rawVal: m[2] });
  }

  if (steps.length === 0 || steps.length > 6) return null;
  const allNumbersInSegment = opsSegment.match(/-?\d+(?:\.\d+)?/g) || [];
  if (allNumbersInSegment.length !== steps.length) return null;

  try {
    const targetFrac = Fraction.fromNumber(targetNum);
    let cur = targetFrac;
    for (let i = steps.length - 1; i >= 0; i--) {
      const st = steps[i];
      const vFrac = Fraction.fromNumber(st.val);
      if (st.op === "+") cur = cur.sub(vFrac);
      else if (st.op === "-") cur = cur.add(vFrac);
      else if (st.op === "*") {
        if (vFrac.num === 0n) return null;
        cur = cur.div(vFrac);
      } else {
        if (vFrac.num === 0n) return null;
        cur = cur.mul(vFrac);
      }
    }

    // Forward verification with exact rationals
    let check = cur;
    for (const st of steps) {
      const vFrac = Fraction.fromNumber(st.val);
      if (st.op === "+") check = check.add(vFrac);
      else if (st.op === "-") check = check.sub(vFrac);
      else if (st.op === "*") check = check.mul(vFrac);
      else check = check.div(vFrac);
    }
    if (check.num !== targetFrac.num || check.den !== targetFrac.den) return null;

    const ans = cur.toString();
    const stepDesc = steps.map((s) => `${s.op} ${s.rawVal}`).join(", ");
    return {
      answer: ans,
      explanation: `Operasi berantai (${stepDesc}) = ${targetNum} -> dibalik dari hasil: angka awal = ${ans}.`,
      category: "MATEMATIKA",
      numericValue: cur.toNumber(),
    };
  } catch {
    return null;
  }
}

export function solveSharedBasicStatistics(
  rawQuestion: string,
  options?: { decimalComma?: boolean }
): SharedMathHit | null {
  const lower = (rawQuestion || "").toLowerCase().trim();
  const asksMean = /\b(rata[\s-]*rata|mean)\b/.test(lower);
  const asksMedian = /\b(?:median|nilai\s+tengah)(?:nya)?\b/.test(lower);
  const asksModus = /\bmodus\b/.test(lower);
  const asksRange = /\b(jangkauan|range)\b/.test(lower);

  const countAsked = [asksMean, asksMedian, asksModus, asksRange].filter(Boolean).length;
  if (countAsked !== 1) return null;

  // Reject frequency tables, grouped intervals, or weighted/reverse average stories
  if (
    /\b(frekuensi|tabel|diagram|interval|kelompok|gabungan|ditambah|ditambahkan|keluar|dikeluarkan|pindah|mengikuti|susulan|siswa\s+adalah|anak\s+adalah)\b/.test(
      lower
    )
  ) {
    return null;
  }

  // Decimal-comma list ambiguity: "median dari 1,5, 2,5, 3,5" cannot be parsed unambiguously
  if (asksMedian && /\d,\d/.test(lower) && !lower.includes(";")) return null;

  const listAreaMatch = lower.match(
    /(?:data|nilai|bilangan|angka|berat(?:\s+badan)?|tinggi(?:\s+badan)?|skor|berikut|dari|:)\s*([0-9]+(?:[.,][0-9]+)?(?:(?:\s*,\s*(?:dan|serta)\s+|\s*[,;]\s*|\s+(?:dan|serta)\s+)[0-9]+(?:[.,][0-9]+)?){2,})/i
  );
  if (!listAreaMatch) return null;

  const rawList = listAreaMatch[1];
  if (!/[,;]/.test(rawList)) return null;

  const hasSemicolon = rawList.includes(";");
  if (!hasSemicolon && /\d,\d/.test(rawList)) return null;

  const parts = rawList
    .split(
      hasSemicolon
        ? /\s*;\s*(?:dan|serta)\s+|\s*;\s*|\s+(?:dan|serta)\s+/
        : /\s*,\s*(?:dan|serta)\s+|\s*,\s*|\s+(?:dan|serta)\s+/
    )
    .filter(Boolean);
  const nums = parts.map((p) => parseIndoNumber(p)).filter((n) => Number.isFinite(n));
  if (nums.length < 3 || nums.length !== parts.length) return null;

  const useDecimalComma = Boolean(options?.decimalComma || hasSemicolon);
  const fmt = (v: number) =>
    useDecimalComma ? formatMathNumber(v).replace(".", ",") : formatMathNumber(v);

  if (asksMean) {
    const sum = nums.reduce((acc, v) => acc + v, 0);
    const mean = sum / nums.length;
    return {
      answer: fmt(mean),
      explanation: `Rata-rata = (${nums.map(fmt).join(" + ")}) ÷ ${nums.length} = ${fmt(mean)}.`,
      category: "MATEMATIKA",
      numericValue: mean,
    };
  }

  const sorted = [...nums].sort((a, b) => a - b);
  if (asksMedian) {
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    return {
      answer: fmt(median),
      explanation: `Data terurut [${sorted.map(fmt).join(", ")}], median = ${fmt(median)}.`,
      category: "MATEMATIKA",
      numericValue: median,
    };
  }

  if (asksRange) {
    const range = sorted[sorted.length - 1] - sorted[0];
    return {
      answer: fmt(range),
      explanation: `Jangkauan = ${fmt(sorted[sorted.length - 1])} - ${fmt(sorted[0])} = ${fmt(range)}.`,
      category: "MATEMATIKA",
      numericValue: range,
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
    if (modes.length !== 1) return null;
    return {
      answer: fmt(modes[0]),
      explanation: `Modus (muncul ${maxFreq} kali) = ${fmt(modes[0])}.`,
      category: "MATEMATIKA",
      numericValue: modes[0],
    };
  }

  return null;
}
