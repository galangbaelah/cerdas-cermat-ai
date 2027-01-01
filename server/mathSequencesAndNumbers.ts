import type { MathResult } from "./localMath";
import { normalizeIndonesianNumbers, Fraction, solveSharedFpbKpk } from "../shared/math";
import { evaluateArithmeticToFraction, normalizeLatexAndSymbols } from "./mathExpressions";

// ============================================================================
// 3. SEQUENCES & SERIES SOLVER (Barisan & Deret Aritmatika, Geometri, Pola)
// ============================================================================
export function solveSequencesAndSeries(text: string): MathResult | null {
  const clean = text.trim();

  // Angka berikutnya dalam pola bilangan: "angka berikutnya dari 1, 4, 9, 16, ..."
  const nextNumberMatch = clean.match(/(?:angka|bilangan|suku)\s+berikutnya\s+(?:dari\s+)?(?:barisan|pola)?\s*[:\s]?\s*([-\d\s,\.]+)/i);
  if (nextNumberMatch) {
    const nums = nextNumberMatch[1]
      .replace(/\.+/g, " ")
      .trim()
      .split(/[\s,]+/)
      .filter((t) => t.length > 0)
      .map(Number)
      .filter((v) => !isNaN(v));

    if (nums.length >= 3) {
      // 1. Check arithmetic
      const diff1 = nums[1] - nums[0];
      let isArith = true;
      for (let i = 1; i < nums.length; i++) {
        if (nums[i] - nums[i - 1] !== diff1) {
          isArith = false;
          break;
        }
      }
      if (isArith) {
        const next = nums[nums.length - 1] + diff1;
        return {
          answer: next.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Pola bertambah ${diff1}. Angka berikutnya adalah ${next}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }

      // 2. Check 2nd level differences (e.g. 1, 4, 9, 16 -> diffs 3, 5, 7)
      const diffs: number[] = [];
      for (let i = 1; i < nums.length; i++) {
        diffs.push(nums[i] - nums[i - 1]);
      }
      const diff2 = diffs[1] - diffs[0];
      let isLevel2 = true;
      for (let i = 1; i < diffs.length; i++) {
        if (diffs[i] - diffs[i - 1] !== diff2) {
          isLevel2 = false;
          break;
        }
      }
      if (isLevel2) {
        const nextDiff = diffs[diffs.length - 1] + diff2;
        const next = nums[nums.length - 1] + nextDiff;
        return {
          answer: next.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Pola tingkat 2 dengan beda selisih ${diff2}. Angka berikutnya adalah ${next}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }

      // 3. Check Fibonacci: F[i] = F[i-1] + F[i-2]
      let isFibo = true;
      for (let i = 2; i < nums.length; i++) {
        if (nums[i] !== nums[i - 1] + nums[i - 2]) {
          isFibo = false;
          break;
        }
      }
      if (isFibo) {
        const next = nums[nums.length - 1] + nums[nums.length - 2];
        return {
          answer: next.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Pola Fibonacci. Angka berikutnya = ${nums[nums.length - 1]} + ${nums[nums.length - 2]} = ${next}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  return null;
}

// ============================================================================
// 3b. POLYNOMIAL DERIVATIVE EVALUATION (strict grammar, abstain otherwise)
// ============================================================================
export function solvePolynomialDerivative(text: string): MathResult | null {
  const normalized = text
    .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m) => "^" + [...m].map((ch) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(ch)).join(""))
    .replace(/⁻/g, "-")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/[−–]/g, "-");
  const def = normalized.match(/\b([fghp])\s*\(\s*x\s*\)\s*=\s*([^;?]+)/i);
  if (!def) return null;
  const fnName = def[1].toLowerCase();
  let expr = def[2]
    .replace(/\s+(?:pada|dengan|untuk|jika|berapa(?:kah)?|tentukan|hitung(?:lah)?|nilai|maka)\b.*$/i, "")
    .replace(/[.,]\s*$/, "")
    .trim();
  // A trailing clause after a comma is not part of the polynomial.
  expr = expr.split(",")[0].trim();

  const prime = normalized.match(new RegExp(`\\b${fnName}\\s*['’]\\s*\\(\\s*(-?\\d+(?:\\.\\d+)?)\\s*\\)`, "i"));
  const atX = normalized.match(/\bturunan\b[^?]*?\bx\s*=\s*(-?\d+(?:\.\d+)?)/i)
    || normalized.match(/\bx\s*=\s*(-?\d+(?:\.\d+)?)[^?]*?\bturunan\b/i);
  if (!prime && !atX) return null;
  const x = parseFloat((prime ?? atX)![1]);
  if (!Number.isFinite(x)) return null;

  const compact = expr.replace(/\s+/g, "").replace(/\*\*/g, "^");
  if (!compact || /[^0-9.xX+\-*^]/.test(compact)) return null;
  const terms = compact.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join("") !== compact) return null;

  let derivative = 0;
  for (const term of terms) {
    const m = term.match(/^([+-]?(?:\d+(?:\.\d+)?)?)(?:\*?[xX](?:\^(\d+))?)?$/);
    if (!m || m[0] !== term) return null;
    const hasX = /[xX]/.test(term);
    if (!hasX && !/\d/.test(m[1])) return null;
    const coefficient = m[1] === "" || m[1] === "+" ? 1 : m[1] === "-" ? -1 : parseFloat(m[1]);
    const degree = hasX ? (m[2] ? parseInt(m[2], 10) : 1) : 0;
    if (!Number.isFinite(coefficient) || degree > 6) return null;
    if (degree > 0) derivative += coefficient * degree * Math.pow(x, degree - 1);
  }

  const rounded = Math.round(derivative * 1e10) / 1e10;
  const formatted = String(rounded).replace(".", ",");
  return {
    answer: formatted,
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `Turunan polinomial ${fnName}(x) = ${expr} dievaluasi pada x = ${String(x).replace(".", ",")} menghasilkan ${formatted}.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

// ============================================================================
// 4. FUNCTION EVALUATION & VARIABLE SUBSTITUTION (f(x) & Variable Assignment)
// ============================================================================
export function solveFunctionAndSubstitution(text: string): MathResult | null {
  const clean = normalizeIndonesianNumbers(text).trim();

  // Composite/nested function calls: "f(x)=2x+3, berapa f(f(2))?" must be
  // evaluated to completion (f(2)=7, then f(7)=17), never stopped at the
  // innermost call. Supports f(g(2)), f(f(f(2))) etc. when every called
  // function is defined; otherwise abstains (null) so it escalates.
  const nestedCall = clean.match(/\b([fghP])\s*\(\s*[fghP]\s*\(/i);
  if (nestedCall) {
    const defs = new Map<string, string>();
    for (const m of clean.matchAll(/\b([fghP])\s*\(\s*[xX]\s*\)\s*=\s*([^,;?]+)/gi)) {
      const expr = m[2].trim().replace(/\s+(?:berapa|berapakah|tentukan|hitung|nilai|maka|jika).*$/i, "").trim();
      if (expr) defs.set(m[1].toLowerCase(), expr);
    }
    // Target = the outermost nested call after the definitions.
    const afterDefs = clean.slice(clean.lastIndexOf("=") + 1);
    const targetMatch = afterDefs.match(/\b([fghP])\s*\(/i) || clean.match(/\b([fghP])\s*\(\s*[fghP]\s*\(/i);
    if (targetMatch && targetMatch.index !== undefined) {
      const src = afterDefs.includes("(") && targetMatch[0] ? afterDefs : clean;
      let depth = 0;
      let end = -1;
      const start = src.indexOf("(", targetMatch.index);
      for (let i = start; i < src.length; i++) {
        if (src[i] === "(") depth++;
        else if (src[i] === ")") { depth--; if (depth === 0) { end = i; break; } }
      }
      const callText = end > start ? src.slice(targetMatch.index, end + 1).replace(/\s+/g, "") : "";
      const evalCall = (call: string, guard: number): string | null => {
        if (guard > 8) return null;
        const cm = call.match(/^([fghP])\((.+)\)$/i);
        if (!cm) return null;
        const expr = defs.get(cm[1].toLowerCase());
        if (!expr) return null;
        let innerVal: string | null = null;
        if (/^-?\d+(?:\.\d+)?$/.test(cm[2])) innerVal = cm[2];
        else if (/^[fghP]\(/i.test(cm[2])) innerVal = evalCall(cm[2], guard + 1);
        else {
          try {
            const fr = evaluateArithmeticToFraction(normalizeLatexAndSymbols(cm[2]));
            innerVal = fr !== null ? fr.toString() : null;
          } catch { innerVal = null; }
        }
        if (innerVal === null) return null;
        const substituted = expr
          .replace(/(\d*)\s*[xX]\^2/g, (_m, coef) => `${coef === "" ? "1" : coef === "-" ? "-1" : coef} * (${innerVal})^2`)
          .replace(/(\d*)\s*[xX]/g, (_m, coef) => `${coef === "" ? "1" : coef === "-" ? "-1" : coef} * (${innerVal})`);
        try {
          const frac = evaluateArithmeticToFraction(normalizeLatexAndSymbols(substituted));
          return frac !== null ? frac.toString() : null;
        } catch { return null; }
      };
      const ans = callText ? evalCall(callText, 0) : null;
      if (ans !== null) {
        return {
          answer: ans,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Fungsi komposit ${callText} dievaluasi tuntas dari dalam ke luar = ${ans}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      // Nested call we cannot fully evaluate: abstain rather than letting a
      // later loose solver answer only the innermost call.
      return null;
    }
    return null;
  }

  // Function evaluation: "Diketahui f(x) = 3x - 5, berapakah nilai f(4)?"
  const funcMatch = clean.match(/(?:diketahui\s+)?([fghP])\([xX]\)\s*=\s*([^,;]+)[,;]?.*?\1\((-?\d+(?:\.\d+)?)\)/i);
  if (funcMatch) {
    const fnName = funcMatch[1];
    const exprRaw = funcMatch[2].trim();
    const xVal = funcMatch[3];

    // Substitute x with (xVal)
    let substituted = exprRaw
      .replace(/(\d*)\s*[xX]\^2/g, (_, coef) => {
        const c = coef === "" ? "1" : coef === "-" ? "-1" : coef;
        return `${c} * (${xVal})^2`;
      })
      .replace(/(\d*)\s*[xX]/g, (_, coef) => {
        const c = coef === "" ? "1" : coef === "-" ? "-1" : coef;
        return `${c} * (${xVal})`;
      });

    substituted = normalizeLatexAndSymbols(substituted);
    try {
      const frac = evaluateArithmeticToFraction(substituted);
      if (frac !== null) {
        const ans = frac.toString();
        return {
          answer: ans,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `${fnName}(x) = ${exprRaw} -> ${fnName}(${xVal}) = ${ans}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    } catch {
      // Fall through
    }
  }

  // Variable substitution: "Jika x = 3 dan y = -2, tentukan nilai dari 2x^2 - 3y"
  const varAssignMatch = clean.match(/jika\s+([a-zA-Z]\s*=\s*-?\d+(?:\.\d+)?(?:\s*(?:dan|,)\s*[a-zA-Z]\s*=\s*-?\d+(?:\.\d+)?)*)[,;]?\s*(?:tentukan\s+|maka\s+)?(?:nilai\s+(?:dari\s+)?)?([a-zA-Z0-9\s\+\-\*\/\^\(\)]+)$/i);
  if (varAssignMatch) {
    const assigns = varAssignMatch[1];
    const targetExpr = varAssignMatch[2].trim();

    const varValues: Record<string, string> = {};
    const pairRegex = /([a-zA-Z])\s*=\s*(-?\d+(?:\.\d+)?)/g;
    let pMatch: RegExpExecArray | null;
    while ((pMatch = pairRegex.exec(assigns)) !== null) {
      varValues[pMatch[1]] = pMatch[2];
    }

    let subExpr = targetExpr;
    for (const [v, val] of Object.entries(varValues)) {
      const regSquare = new RegExp(`(\\d*)\\s*${v}\\^2`, "gi");
      subExpr = subExpr.replace(regSquare, (_, coef) => {
        const c = coef === "" ? "1" : coef === "-" ? "-1" : coef;
        return `${c} * (${val})^2`;
      });
      const regLinear = new RegExp(`(\\d*)\\s*${v}`, "gi");
      subExpr = subExpr.replace(regLinear, (_, coef) => {
        const c = coef === "" ? "1" : coef === "-" ? "-1" : coef;
        return `${c} * (${val})`;
      });
    }

    subExpr = normalizeLatexAndSymbols(subExpr);
    try {
      const frac = evaluateArithmeticToFraction(subExpr);
      if (frac !== null) {
        const ans = frac.toString();
        return {
          answer: ans,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Substitusi ke ${targetExpr} = ${ans}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    } catch {
      // Fall through
    }
  }

  return null;
}

// ============================================================================
// 5. SCALE & RATIO (Skala Peta, Perbandingan Senilai)
// ============================================================================
export function solveScaleAndRatio(text: string): MathResult | null {
  const clean = normalizeIndonesianNumbers(text).toLowerCase().trim();

  // Perbandingan senilai: strictly skip sum/difference ratio word problems (jumlah/selisih/total/beda)
  // and use non-greedy number capture so multi-digit values like 80000 or 24 are never truncated to last digit
  if (!/\b(jumlah|total|selisih|beda|gabungan)\b/i.test(clean)) {
    const ratioMatch = clean.match(/perbandingan.*?(\d+)\s*:\s*(\d+).*?jika.*?(?:adalah|=|rp\.?\s*)?\b(\d+(?:\.\d+)?)\b.*?berapa/i);
    if (ratioMatch) {
      const r1 = parseFloat(ratioMatch[1]);
      const r2 = parseFloat(ratioMatch[2]);
      const val1 = parseFloat(ratioMatch[3]);
      if (r1 !== 0 && !isNaN(val1) && val1 > 0) {
        const val2 = (r2 / r1) * val1;
        return {
          answer: val2.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Nilai = (${r2} / ${r1}) * ${val1} = ${val2}`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // Konsumsi BBM / Bahan bakar rasio: "Sebuah mobil menghabiskan 1 liter bensin untuk 12 km. Berapa liter bensin yang dibutuhkan untuk jarak 180 km?"
  if (clean.includes("liter") && clean.includes("km") && (clean.includes("bensin") || clean.includes("bbm") || clean.includes("bahan bakar") || clean.includes("solar"))) {
    const fuelMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*liter.*?(?:untuk|menempuh)\s*(\d+(?:[.,]\d+)?)\s*km.*?(?:jarak|menempuh)?\s*(\d+(?:[.,]\d+)?)\s*km/i);
    if (fuelMatch) {
      const liter1 = parseFloat(fuelMatch[1].replace(",", "."));
      const km1 = parseFloat(fuelMatch[2].replace(",", "."));
      const targetKm = parseFloat(fuelMatch[3].replace(",", "."));
      if (km1 !== 0) {
        const requiredLiters = (targetKm / km1) * liter1;
        const formatted = Number.isInteger(requiredLiters) ? requiredLiters.toString() : requiredLiters.toFixed(2);
        return {
          answer: `${formatted} liter`,
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Konsumsi bahan bakar = (${targetKm} km / ${km1} km) * ${liter1} liter = ${formatted} liter.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  return null;
}

// ============================================================================
// 6. PROBABILITY & SETS (Peluang & Himpunan)
// ============================================================================
export function solveProbabilityAndSets(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  // Round25 gate kelengkapan: peluang gabungan dadu+koin adalah DUA kejadian.
  // Solver satu objek tidak boleh return langkah pertama; gabungan yang tidak
  // termodel penuh ditolak (null) agar eskalasi, bukan dijawab separuh.
  const hasDie = /\bdadu\b/.test(clean);
  const hasCoin = /\b(?:koin|uang\s+logam)\b/.test(clean);
  if (hasDie && hasCoin && /\b(?:peluang|probabilitas)\b/.test(clean)) {
    const thirdObject = /\b(?:kartu|kelereng|bola|permen|pulpen|spidol)\b/.test(clean);
    const coinSide = /\bsisi\s+(?:angka|gambar)\b/.test(clean) || /\b(?:angka|gambar)\b[^?]*\b(?:koin|uang\s+logam)\b/.test(clean);
    let dieFavorable: number | null = null;
    let dieLabel = "";
    const gt = clean.match(/(?:lebih\s+(?:dari|besar\s+dari)|>)\s*(\d+)/);
    const lt = clean.match(/(?:kurang\s+dari|lebih\s+kecil\s+dari|<)\s*(\d+)/);
    const face = clean.match(/mata\s+dadu\s+(\d)/);
    if (/\bprima\b/.test(clean)) { dieFavorable = 3; dieLabel = "prima {2,3,5}"; }
    else if (/\bgenap\b/.test(clean)) { dieFavorable = 3; dieLabel = "genap {2,4,6}"; }
    else if (/\bganjil\b/.test(clean)) { dieFavorable = 3; dieLabel = "ganjil {1,3,5}"; }
    else if (gt) { const n = parseInt(gt[1], 10); dieFavorable = [1,2,3,4,5,6].filter((x) => x > n).length; dieLabel = `lebih dari ${n}`; }
    else if (lt) { const n = parseInt(lt[1], 10); dieFavorable = [1,2,3,4,5,6].filter((x) => x < n).length; dieLabel = `kurang dari ${n}`; }
    else if (face) { dieFavorable = 1; dieLabel = `mata ${face[1]}`; }
    if (thirdObject || !coinSide || dieFavorable === null || dieFavorable === 0) return null;
    const frac = new Fraction(BigInt(dieFavorable), 12n);
    return {
      answer: frac.toString(),
      category: "MATEMATIKA",
      confidence: 0.98,
      explanation: `Peluang gabungan = P(dadu ${dieLabel}) × P(sisi koin) = ${dieFavorable}/6 × 1/2 = ${frac.toString()}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Peluang pelemparan sebuah dadu
  if (/\bdadu\b/i.test(clean) && (/\bpeluang\b/i.test(clean) || /\bprobabilitas\b/i.test(clean) || /\bkombinasi\b/i.test(clean) || /\bruang\s+sampel\b/i.test(clean) || /\bpasangan\s+angka\b/i.test(clean))) {
    // Dua buah dadu
    if (/\bdua\s+(?:buah\s+)?dadu\b/i.test(clean) && /\b(?:kombinasi|ruang\s+sampel|pasangan\s+angka)\b/i.test(clean)) {
      return {
        answer: "36",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Dua buah dadu bersisi 6 memiliki total ruang sampel 6 x 6 = 36 kombinasi.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/genap/i.test(clean)) {
      return {
        answer: "1/2",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Titik sampel genap pada dadu {2, 4, 6} ada 3 dari 6, peluang = 3/6 = 1/2 (50%)",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/ganjil/i.test(clean)) {
      return {
        answer: "1/2",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Titik sampel ganjil pada dadu {1, 3, 5} ada 3 dari 6, peluang = 3/6 = 1/2 (50%)",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/prima/i.test(clean)) {
      return {
        answer: "1/2",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Titik sampel prima pada dadu {2, 3, 5} ada 3 dari 6, peluang = 3/6 = 1/2 (50%)",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    const gtMatch = clean.match(/(?:lebih\s+(?:dari|besar\s+dari)|>)\s*(\d+)/i);
    const gteMatch = clean.match(/(?:minimal|paling\s+sedikit|tidak\s+kurang\s+dari|>=)\s*(\d+)/i);
    const ltMatch = clean.match(/(?:kurang\s+dari|lebih\s+kecil\s+dari|<)\s*(\d+)/i);
    const lteMatch = clean.match(/(?:maksimal|paling\s+banyak|tidak\s+lebih\s+dari|<=)\s*(\d+)/i);
    const dieFacePredicate =
      gtMatch ? (x: number) => x > parseInt(gtMatch[1], 10)
      : gteMatch ? (x: number) => x >= parseInt(gteMatch[1], 10)
      : ltMatch ? (x: number) => x < parseInt(ltMatch[1], 10)
      : lteMatch ? (x: number) => x <= parseInt(lteMatch[1], 10)
      : null;
    if (dieFacePredicate && !/\bdua\s+(?:buah\s+)?dadu\b/i.test(clean)) {
      const favorable = [1, 2, 3, 4, 5, 6].filter(dieFacePredicate);
      const frac = new Fraction(BigInt(favorable.length), 6n);
      return {
        answer: frac.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Titik sampel dadu yang memenuhi adalah {${favorable.join(", ")}} (${favorable.length} dari 6), peluang = ${frac.toString()}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }

    const angkaDadu = clean.match(/(?:angka|mata\s+dadu)\s+(\d)/i);
    if (angkaDadu) {
      return {
        answer: "1/6",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Titik sampel muncul angka ${angkaDadu[1]} ada 1 dari 6 sisi dadu, peluang = 1/6`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Peluang koin / uang logam
  if (/\b(?:koin|uang\s+logam)\b/i.test(clean)) {
    if (/\bdua\s+koin\b|\b2\s+koin\b/i.test(clean) && /\b(?:ruang\s+sampel|kemungkinan)\b/i.test(clean)) {
      return {
        answer: "4",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Pelemparan dua koin uang logam menghasilkan 2^2 = 4 titik sampel: {(A,A), (A,G), (G,A), (G,G)}.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/\b(?:gambar|angka)\b/i.test(clean) && (/\bpeluang\b/i.test(clean) || /\bprobabilitas\b/i.test(clean))) {
      return {
        answer: "1/2",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Peluang muncul sisi gambar atau angka pada pelemparan satu koin adalah 1 dari 2 kemungkinan = 1/2 (50%).",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Peluang pengambilan 1 benda berwarna dari kantong/kotak/tas (kelereng, bola, permen, kartu, dll.)
  if (/\b(?:peluang|probabilitas)\b/i.test(clean) && !/\bdua\s+(?:bola|kelereng)|tanpa\s+pengembalian\b/i.test(clean)) {
    const nounGroup = "(?:kelereng|bola|permen|kartu|pulpen|spidol|benda|kaus\\s+kaki|kancing)";
    const bagItems = Array.from(clean.matchAll(new RegExp(`(\\d+)\\s+${nounGroup}\\s+(?:berwarna\\s+)?([a-z]+)`, "gi")));
    const targetMatch = clean.match(new RegExp(`(?:terambil(?:nya)?|mendapatkan|mengambil)\\s+(?:satu\\s+|sebuah\\s+|1\\s+)?${nounGroup}\\s+(?:berwarna\\s+)?([a-z]+)`, "i"));
    if (bagItems.length >= 2 && targetMatch) {
      const totalCount = bagItems.reduce((acc, m) => acc + parseInt(m[1], 10), 0);
      const targetColor = targetMatch[1].toLowerCase();
      const matchedBucket = bagItems.find((m) => m[2].toLowerCase() === targetColor);
      if (matchedBucket && totalCount > 0) {
        const targetCount = parseInt(matchedBucket[1], 10);
        const frac = new Fraction(BigInt(targetCount), BigInt(totalCount));
        return {
          answer: frac.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Peluang terambil ${targetColor} = ${targetCount} dari total ${totalCount} = ${frac.toString()}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  // Peluang komplementer: "Jika peluang terjadinya hujan adalah 0,3, berapakah peluang TIDAK terjadinya hujan?"
  const compMatch = clean.match(/peluang\s+(?:terjadinya\s+)?([a-z]+)\s+adalah\s+(0[,\.]\d+).*peluang\s+tidak\s+(?:terjadinya\s+)?\1/i);
  if (compMatch) {
    const p = parseFloat(compMatch[2].replace(",", "."));
    const pComp = Math.round((1 - p) * 100) / 100;
    return {
      answer: `${pComp}`.replace(".", ","),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Peluang komplemen P(bukan A) = 1 - P(A) = 1 - ${p} = ${pComp} (${Math.round(pComp * 100)}%).`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Nilai probabilitas peristiwa pasti (1) dan mustahil (0)
  if (/\bpasti\s+terjadi\b/i.test(clean) && (/\bprobabilitas\b/i.test(clean) || /\bpeluang\b/i.test(clean))) {
    return {
      answer: "1",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Nilai peluang atau probabilitas bagi suatu peristiwa yang pasti terjadi (kepastian mutlak) adalah 1.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (/\bmustahil\s+(?:terjadi)?\b/i.test(clean) && (/\bprobabilitas\b/i.test(clean) || /\bpeluang\b/i.test(clean))) {
    return {
      answer: "0",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Nilai peluang atau probabilitas bagi suatu peristiwa yang mustahil (kemustahilan) adalah 0.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Kartu bridge: jumlah kartu As
  if (/\bkartu\s+bridge\b/i.test(clean) && /\bjumlah\s+kartu\s+as\b/i.test(clean)) {
    return {
      answer: "4",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "Dalam satu set standar kartu bridge (52 lembar), terdapat 4 kartu As (Sekop, Hati, Keriting, Wajik).",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Peluang kartu bridge (52 kartu)
  if (/peluang.*kartu\s+bridge/i.test(clean)) {
    if (/kartu\s+as\b/i.test(clean)) {
      return {
        answer: "1/13",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Jumlah kartu As ada 4 dari total 52 kartu bridge = 4/52 = 1/13",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/kartu\s+(?:king|queen|jack)\b/i.test(clean)) {
      return {
        answer: "1/13",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "Jumlah kartu tersebut ada 4 dari total 52 kartu = 4/52 = 1/13",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Himpunan gabungan: n(A U B) = n(A) + n(B) - n(A ∩ B)
  const himpunanMatch = clean.match(/(\d+)\s+siswa.*(\d+)\s+gemar\s+([a-zA-Z]+).*(\d+)\s+gemar\s+([a-zA-Z]+).*(\d+)\s+gemar\s+keduanya/i);
  if (himpunanMatch) {
    const total = parseInt(himpunanMatch[1], 10);
    const nA = parseInt(himpunanMatch[2], 10);
    const nB = parseInt(himpunanMatch[4], 10);
    const nBoth = parseInt(himpunanMatch[6], 10);
    const nUnion = nA + nB - nBoth;
    const nNeither = total - nUnion;
    return {
      answer: nNeither.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `Yang gemar salah satu atau keduanya = ${nA} + ${nB} - ${nBoth} = ${nUnion}. Yang tidak gemar keduanya = ${total} - ${nUnion} = ${nNeither}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// ============================================================================
// 7. NUMBER THEORY, ROOTS, GEOMETRY, STATISTICS, ALGEBRA, ETC.
// ============================================================================
function isPrime(n: number): boolean {
  if (n <= 1) return false;
  if (n <= 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

export function solveNumberTheory(text: string): MathResult | null {
  const clean = text.trim();
  const sharedFpbKpk = solveSharedFpbKpk(clean, { allowWordStoryGuard: false });
  if (sharedFpbKpk) {
    return {
      answer: sharedFpbKpk.answer,
      category: sharedFpbKpk.category,
      confidence: 1,
      explanation: sharedFpbKpk.explanation,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const checkPrimeMatch = clean.match(/apakah\s+(\d+)\s+(?:adalah\s+)?bilangan\s+prima/i);
  if (checkPrimeMatch) {
    const n = parseInt(checkPrimeMatch[1], 10);
    const prime = isPrime(n);
    return {
      answer: prime ? `YA` : `TIDAK`,
      category: "MATEMATIKA",
      confidence: 1,
      explanation: prime ? `${n} hanya memiliki faktor 1 dan ${n}` : `${n} memiliki faktor selain 1 dan dirinya sendiri`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  if (/bilangan\s+prima\s+(?:yang\s+)?terkecil/i.test(clean) && !/\b(?:di\s+)?(?:antara|dari)\b/i.test(clean)) {
    const afterMatch = clean.match(/(?:lebih\s+besar\s+(?:dari|pada)|setelah|di\s+atas|>)\s*(?:angka\s+)?(\d+)/i);
    if (afterMatch) {
      const minVal = parseInt(afterMatch[1], 10);
      let p = minVal + 1;
      while (!isPrime(p)) {
        p++;
      }
      return {
        answer: p.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `${p} adalah bilangan prima terkecil yang lebih besar dari ${minVal}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    if (/dua\s+digit|2\s+digit/i.test(clean)) {
      return {
        answer: "11",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: "11 adalah bilangan prima dua digit terkecil.",
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    return {
      answer: "2",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: "2 adalah bilangan prima terkecil sekaligus satu-satunya bilangan prima genap.",
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const rangePrimeMatch = clean.match(/bilangan\s+prima\s+(?:(?:terbesar|terkecil|paling\s+besar|paling\s+kecil|dan)\s+)*(?:yang\s+(?:terletak|berada|ada)\s+)?(?:di\s+)?(?:antara|dari)\s+(?:angka\s+)?(\d+)\s+(?:dan|sampai(?:\s+dengan)?|hingga|ke|-)\s+(?:angka\s+)?(\d+)/i);
  const underPrimeMatch = !rangePrimeMatch
    ? clean.match(/bilangan\s+prima\s+(?:(?:terbesar|terkecil|paling\s+besar|paling\s+kecil|dan)\s+)*(?:yang\s+)?(?:kurang\s+dari|di\s+bawah|lebih\s+kecil\s+dari)\s+(?:angka\s+)?(\d+)/i)
    : null;
  const firstNPrimeMatch = !rangePrimeMatch && !underPrimeMatch
    ? clean.match(/(\d+)\s+bilangan\s+prima\s+pertama/i)
    : null;

  if (rangePrimeMatch || underPrimeMatch || firstNPrimeMatch) {
    let primes: number[] = [];
    let scopeDesc = "";

    if (rangePrimeMatch) {
      const a = parseInt(rangePrimeMatch[1], 10);
      const b = parseInt(rangePrimeMatch[2], 10);
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const isInclusive = /\bdari\b/i.test(rangePrimeMatch[0]) && !/\bantara\b/i.test(rangePrimeMatch[0]);
      if (hi - lo <= 10000) {
        for (let i = isInclusive ? lo : lo + 1; isInclusive ? i <= hi : i < hi; i++) {
          if (isPrime(i)) primes.push(i);
        }
        scopeDesc = isInclusive ? `dari ${lo} sampai ${hi}` : `antara ${lo} dan ${hi}`;
      }
    } else if (underPrimeMatch) {
      const limit = parseInt(underPrimeMatch[1], 10);
      if (limit > 0 && limit <= 10000) {
        for (let i = 2; i < limit; i++) {
          if (isPrime(i)) primes.push(i);
        }
        scopeDesc = `kurang dari ${limit}`;
      }
    } else if (firstNPrimeMatch) {
      const nCount = parseInt(firstNPrimeMatch[1], 10);
      if (nCount > 0 && nCount <= 200) {
        let cand = 2;
        while (primes.length < nCount) {
          if (isPrime(cand)) primes.push(cand);
          cand++;
        }
        scopeDesc = `${nCount} bilangan prima pertama`;
      }
    }

    if (scopeDesc) {
      const explicitSumRegex =
        /\b(?:jumlah\s+(?:semua|seluruh|keseluruhan|total|nilai|semuanya|bilangannya)|hasil\s+(?:pen)?jumlahan|penjumlahan|dijumlahkan|total\s+(?:penjumlahan|nilai|semua|seluruh)|jumlahkan|jumlahnya)\b/i;
      const asksSum = explicitSumRegex.test(clean);
      const asksCount =
        !asksSum &&
        /\b(?:banyak(?:nya)?|ada\s+berapa|berapa\s+(?:banyak|jumlah|buah)|jumlah\s+(?:bilangan|angka|buah|unsur|anggota))\b/i.test(clean);
      const asksProduct = /\b(perkalian|hasil\s+kali|dikalikan)\b/i.test(clean);
      const asksAvg = /\b(rata[\s-]*rata|rerata|mean)\b/i.test(clean);
      const asksDiff = /\bselisih\b/i.test(clean);
      const asksMax = /\b(terbesar|paling\s+besar|maksimum|tertinggi)\b/i.test(clean);
      const asksMin = /\b(terkecil|paling\s+kecil|minimum|terendah)\b/i.test(clean);

      if (asksCount) {
        return {
          answer: primes.length.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Terdapat ${primes.length} bilangan prima ${scopeDesc}, yaitu: ${primes.join(", ") || "tidak ada"}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (asksSum) {
        const sum = primes.reduce((acc, v) => acc + v, 0);
        return {
          answer: sum.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: primes.length > 0
            ? `Bilangan prima ${scopeDesc} adalah ${primes.join(", ")}. Jumlahnya = ${primes.join(" + ")} = ${sum}.`
            : `Tidak ada bilangan prima ${scopeDesc}, jumlah = 0.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (asksProduct && primes.length > 0) {
        const prod = primes.reduce((acc, v) => acc * v, 1);
        if (Number.isSafeInteger(prod)) {
          return {
            answer: prod.toString(),
            category: "MATEMATIKA",
            confidence: 1,
            explanation: `Bilangan prima ${scopeDesc} adalah ${primes.join(", ")}. Hasil kalinya = ${primes.join(" × ")} = ${prod}.`,
            engine: "LOCAL",
            latencyMs: 0,
          };
        }
      }
      if (asksAvg && primes.length > 0) {
        const sum = primes.reduce((acc, v) => acc + v, 0);
        const avg = Math.round((sum / primes.length) * 10000) / 10000;
        return {
          answer: avg.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan prima ${scopeDesc} adalah ${primes.join(", ")} (total ${sum} ÷ ${primes.length}) = ${avg}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (asksDiff && primes.length >= 2) {
        const diff = primes[primes.length - 1] - primes[0];
        return {
          answer: diff.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan prima terbesar (${primes[primes.length - 1]}) − terkecil (${primes[0]}) ${scopeDesc} = ${diff}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (asksMax && !asksMin && primes.length > 0) {
        const maxVal = primes[primes.length - 1];
        return {
          answer: maxVal.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan prima terbesar ${scopeDesc} adalah ${maxVal}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (asksMin && !asksMax && primes.length > 0) {
        const minVal = primes[0];
        return {
          answer: minVal.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan prima terkecil ${scopeDesc} adalah ${minVal}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }

      return {
        answer: primes.join(", ") || "Tidak ada",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Bilangan prima ${scopeDesc}: ${primes.join(", ") || "tidak ada"}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Perfect squares in range (e.g. "Berapa jumlah bilangan kuadrat sempurna antara 1 dan 50 (tidak termasuk 1 dan 50)?")
  const squareRangeMatch = clean.match(/bilangan\s+kuadrat(?:\s+sempurna)?\s+(?:yang\s+(?:terletak|berada|ada)\s+)?(?:di\s+)?(?:antara|dari)\s+(?:angka\s+)?(\d+)\s+(?:dan|sampai(?:\s+dengan)?|hingga|ke|-)\s+(?:angka\s+)?(\d+)/i);
  if (squareRangeMatch) {
    const a = parseInt(squareRangeMatch[1], 10);
    const b = parseInt(squareRangeMatch[2], 10);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const explicitExcl = /\b(?:tidak\s+termasuk|eksklusif)\b/i.test(clean);
    const explicitIncl = /\binklusif\b/i.test(clean) || (/\btermasuk\b/i.test(clean) && !/\btidak\s+termasuk\b/i.test(clean));
    const isInclusive = explicitExcl
      ? false
      : explicitIncl || (/\bdari\b/i.test(squareRangeMatch[0]) && !/\bantara\b/i.test(squareRangeMatch[0]));
    if (hi >= 0 && hi <= 1000000) {
      const squares: number[] = [];
      for (let k = 0; k * k <= hi; k++) {
        const sq = k * k;
        if (isInclusive ? (sq >= lo && sq <= hi) : (sq > lo && sq < hi)) {
          squares.push(sq);
        }
      }
      const explicitSum =
        /\b(?:jumlah\s+(?:semua|seluruh|keseluruhan|total|nilai|semuanya|bilangannya)|hasil\s+(?:pen)?jumlahan|penjumlahan|dijumlahkan|total\s+(?:penjumlahan|nilai|semua|seluruh)|jumlahkan|jumlahnya)\b/i.test(clean);
      const asksCount =
        !explicitSum &&
        /\b(?:banyak(?:nya)?|ada\s+berapa|berapa\s+(?:banyak|jumlah|buah)|jumlah\s+(?:bilangan|angka|buah|unsur|anggota))\b/i.test(clean);
      const scopeDesc = isInclusive ? `dari ${lo} sampai ${hi}` : `antara ${lo} dan ${hi}`;
      if (asksCount) {
        return {
          answer: squares.length.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Terdapat ${squares.length} bilangan kuadrat sempurna ${scopeDesc}, yaitu: ${squares.join(", ") || "tidak ada"}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (explicitSum) {
        const sum = squares.reduce((acc, v) => acc + v, 0);
        return {
          answer: sum.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan kuadrat sempurna ${scopeDesc}: ${squares.join(", ")}. Jumlahnya = ${sum}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      return {
        answer: squares.join(", ") || "Tidak ada",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Bilangan kuadrat sempurna ${scopeDesc}: ${squares.join(", ") || "tidak ada"}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Multiples of K in range (e.g. "Berapa jumlah bilangan kelipatan 5 antara 1 dan 30 (inklusif)?")
  const multRangeMatch = clean.match(/bilangan\s+kelipatan\s+(\d+)\s+(?:yang\s+(?:terletak|berada|ada)\s+)?(?:di\s+)?(?:antara|dari)\s+(?:angka\s+)?(\d+)\s+(?:dan|sampai(?:\s+dengan)?|hingga|ke|-)\s+(?:angka\s+)?(\d+)/i);
  if (multRangeMatch) {
    const k = parseInt(multRangeMatch[1], 10);
    const a = parseInt(multRangeMatch[2], 10);
    const b = parseInt(multRangeMatch[3], 10);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const explicitExcl = /\b(?:tidak\s+termasuk|eksklusif)\b/i.test(clean);
    const explicitIncl = /\binklusif\b/i.test(clean) || (/\btermasuk\b/i.test(clean) && !/\btidak\s+termasuk\b/i.test(clean));
    const isInclusive = explicitExcl
      ? false
      : explicitIncl || (/\bdari\b/i.test(multRangeMatch[0]) && !/\bantara\b/i.test(multRangeMatch[0]));
    if (k > 0 && hi - lo <= 100000) {
      const multiples: number[] = [];
      for (let i = isInclusive ? lo : lo + 1; isInclusive ? i <= hi : i < hi; i++) {
        if (i % k === 0) multiples.push(i);
      }
      const explicitSum =
        /\b(?:jumlah\s+(?:semua|seluruh|keseluruhan|total|nilai|semuanya|bilangannya)|hasil\s+(?:pen)?jumlahan|penjumlahan|dijumlahkan|total\s+(?:penjumlahan|nilai|semua|seluruh)|jumlahkan|jumlahnya)\b/i.test(clean);
      const asksCount =
        !explicitSum &&
        /\b(?:banyak(?:nya)?|ada\s+berapa|berapa\s+(?:banyak|jumlah|buah)|jumlah\s+(?:bilangan|angka|buah|unsur|anggota))\b/i.test(clean);
      const scopeDesc = isInclusive ? `${lo} sampai ${hi} (inklusif)` : `antara ${lo} dan ${hi}`;
      if (asksCount) {
        return {
          answer: multiples.length.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Terdapat ${multiples.length} bilangan kelipatan ${k} (${scopeDesc}): ${multiples.join(", ") || "tidak ada"}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (explicitSum) {
        const sum = multiples.reduce((acc, v) => acc + v, 0);
        return {
          answer: sum.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Bilangan kelipatan ${k} (${scopeDesc}): ${multiples.join(", ")}. Jumlahnya = ${sum}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      return {
        answer: multiples.join(", ") || "Tidak ada",
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Bilangan kelipatan ${k} (${scopeDesc}): ${multiples.join(", ") || "tidak ada"}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // Vowel / Consonant letter counter on an explicit word (e.g. 'Berapa banyaknya huruf konsonan pada kata "INDONESIA"?')
  const letterTypeMatch = clean.match(/\b(?:berapa(?:kah)?\s+(?:banyak(?:nya)?|jumlah)|banyak(?:nya)?|jumlah)\s+huruf\s+(vokal|konsonan)\b/i);
  const wordTargetMatch = letterTypeMatch
    ? clean.match(/(?:pada|dalam|dari)\s+kata\s+(?:["'“]([A-Za-z]+)["'”]|([A-Za-z]{2,40}))(?:\s*\?*$)/i) ||
      clean.match(/(?:pada|dalam|dari)\s+kata\s+["'“]([A-Za-z]+)["'”]/i)
    : null;
  if (letterTypeMatch && wordTargetMatch) {
    const rawWord = (wordTargetMatch[1] || wordTargetMatch[2] || "").toUpperCase();
    if (rawWord.length > 0) {
      const letters = rawWord.replace(/[^A-Z]/g, "").split("");
      const isUnique = /\b(?:unik|berbeda)\b/i.test(clean);
      const pool = isUnique ? Array.from(new Set(letters)) : letters;
      const vowelSet = new Set(["A", "E", "I", "O", "U"]);
      const targetType = letterTypeMatch[1].toLowerCase();
      const matched = pool.filter((ch) => (targetType === "vokal" ? vowelSet.has(ch) : !vowelSet.has(ch)));
      return {
        answer: matched.length.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Pada kata "${rawWord}", huruf ${targetType}${isUnique ? " unik" : ""} adalah ${matched.join(", ") || "tidak ada"} (${matched.length} huruf).`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const factorMatch = clean.match(/faktor\s+(?:dari\s+)?(\d+)(?:\s+(?:itu|adalah|ada)\s+berapa)?\??$/i);
  if (factorMatch && !/faktor\s+prima/i.test(clean)) {
    const n = parseInt(factorMatch[1], 10);
    if (n > 0 && n <= 10000) {
      const factors: number[] = [];
      for (let i = 1; i <= n; i++) {
        if (n % i === 0) factors.push(i);
      }
      const explicitSum =
        /\b(?:jumlah\s+(?:semua|seluruh|keseluruhan|total|nilai|semuanya)|hasil\s+(?:pen)?jumlahan|penjumlahan|dijumlahkan|total\s+(?:penjumlahan|nilai|semua|seluruh)|jumlahkan|jumlahnya)\b/i.test(clean);
      if (explicitSum) {
        const sum = factors.reduce((a, b) => a + b, 0);
        return {
          answer: sum.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `Faktor dari ${n} adalah ${factors.join(", ")}. Jumlahnya = ${sum}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      if (/\b(?:banyak(?:nya)?|ada\s+berapa|berapa\s+(?:banyak|jumlah)|jumlah\s+faktor)\b/i.test(clean)) {
        return {
          answer: factors.length.toString(),
          category: "MATEMATIKA",
          confidence: 1,
          explanation: `${n} memiliki ${factors.length} faktor: ${factors.join(", ")}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
      return {
        answer: factors.join(", "),
        category: "MATEMATIKA",
        confidence: 1,
        explanation: `Faktor-faktor dari ${n} adalah ${factors.join(", ")}`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  const oddEvenMatch = clean.match(/apakah\s+(\d+)\s+(?:bilangan\s+)?(ganjil|genap)/i);
  if (oddEvenMatch) {
    const n = parseInt(oddEvenMatch[1], 10);
    const isEven = n % 2 === 0;
    return {
      answer: isEven ? "Genap" : "Ganjil",
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `${n} ${isEven ? "habis dibagi 2 (genap)" : "tidak habis dibagi 2 (ganjil)"}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Smallest positive integer n such that n! is divisible by K (e.g. "Bilangan positif terkecil yang membuat faktorial habis dibagi 990?")
  const factDivMatch =
    clean.match(/(?:bilangan\s+(?:bulat\s+)?(?:positif\s+)?terkecil|nilai\s+n\s+terkecil|n\s+terkecil|faktorial\s+terkecil)[\s\S]*?(?:faktorial|n!)[\s\S]*?(?:habis\s+dibagi|kelipatan|faktor\s+dari)\s+(\d+)/i) ||
    clean.match(/(?:faktorial|n!)[\s\S]*?(?:habis\s+dibagi|kelipatan)\s+(\d+)[\s\S]*?(?:terkecil|minimal)/i) ||
    clean.match(/(?:faktorial|n!)[\s\S]*?(?:habis\s+dibagi)\s+(\d+)/i);

  if (factDivMatch) {
    const k = BigInt(factDivMatch[1]);
    if (k > 0n && k <= 1000000000n) {
      const { n, explanation } = findSmallestFactorialDivisibleBy(k);
      return {
        answer: n.toString(),
        category: "MATEMATIKA",
        confidence: 1,
        explanation,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  return null;
}

export function findSmallestFactorialDivisibleBy(K: bigint): { n: bigint; explanation: string } {
  if (K <= 1n) {
    return { n: 1n, explanation: `Faktorial terkecil adalah 1! = 1 yang habis dibagi ${K}.` };
  }

  let tempK = K;
  const primeFactors: Array<{ prime: bigint; count: number }> = [];
  let d = 2n;
  while (d * d <= tempK) {
    if (tempK % d === 0n) {
      let count = 0;
      while (tempK % d === 0n) {
        count++;
        tempK /= d;
      }
      primeFactors.push({ prime: d, count });
    }
    d += (d === 2n ? 1n : 2n);
  }
  if (tempK > 1n) {
    primeFactors.push({ prime: tempK, count: 1 });
  }

  let maxN = 1n;
  for (const { prime, count } of primeFactors) {
    let n = prime;
    while (true) {
      let ep = 0n;
      let power = prime;
      while (power <= n) {
        ep += n / power;
        if (n / prime < power) break;
        power *= prime;
      }
      if (ep >= BigInt(count)) {
        if (n > maxN) maxN = n;
        break;
      }
      n += prime;
    }
  }

  const factorStr = primeFactors.map((pf) => (pf.count > 1 ? `${pf.prime}^${pf.count}` : `${pf.prime}`)).join(" × ");
  const largestPrime = primeFactors[primeFactors.length - 1].prime;
  const expl = `Faktorisasi prima dari ${K} adalah ${factorStr}. Bilangan prima terbesarnya adalah ${largestPrime}. Agar n! habis dibagi ${K}, faktorial n! harus memuat seluruh faktor prima tersebut, sehingga nilai n positif terkecil adalah ${maxN} (karena ${maxN}! memuat ${factorStr} = ${K}).`;

  return { n: maxN, explanation: expl };
}

export function solveRootsAndPowers(text: string): MathResult | null {
  const clean = text.trim();

  const cubeRootMatch = clean.match(/(?:akar\s+pangkat\s+(?:3|tiga)\s+(?:dari\s+)?(\d+(?:\.\d+)?)|\\sqrt\[3\]\{(\d+(?:\.\d+)?)\})/i);
  if (cubeRootMatch) {
    const num = parseFloat(cubeRootMatch[1] || cubeRootMatch[2]);
    const res = Math.cbrt(num);
    const rounded = Math.round(res * 1000000) / 1000000;
    return {
      answer: rounded.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `cbrt(${num}) = ${rounded}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  const sqrtMatch = clean.match(/(?:(?:akar(?:\s+(?:kuadrat|pangkat\s+(?:2|dua)))?\s+(?:dari\s+)?(\d+(?:\.\d+)?))|\\sqrt(?:\[2\])?\{(\d+(?:\.\d+)?)\})/i);
  if (sqrtMatch) {
    const num = parseFloat(sqrtMatch[1] || sqrtMatch[2]);
    const res = Math.sqrt(num);
    const rounded = Math.round(res * 1000000) / 1000000;
    return {
      answer: rounded.toString(),
      category: "MATEMATIKA",
      confidence: 1,
      explanation: `sqrt(${num}) = ${rounded}`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}
