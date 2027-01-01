import { normalizeIndonesianNumbers, replaceLatexFractions, Fraction, computeBigIntFactorial } from "../shared/math";
import { convertIndonesianWordNumbersInArithmetic } from "../src/utils/mathSolver";

// ============================================================================
// 1. INDONESIAN NUMBER & MULTIPLE CHOICE NORMALIZATION (via shared/math)
// ============================================================================

export function normalizeLatexAndSymbols(text: string): string {
  if (!text) return "";
  let s = text.trim();

  s = normalizeIndonesianNumbers(s);
  s = s.replace(/```(?:math|latex)?\s*([\s\S]*?)```/gi, "$1");
  s = s.replace(/`([^`]+)`/g, "$1");
  s = replaceLatexFractions(s);
  s = convertIndonesianWordNumbersInArithmetic(s);

  s = s.replace(/\\sqrt\[3\]\{([^}]+)\}/g, "cbrt($1)");
  s = s.replace(/\\sqrt\{([^}]+)\}/g, "sqrt($1)");
  s = s.replace(/∛\s*\(?(\d+(?:\.\d+)?)\)?/g, "cbrt($1)");
  s = s.replace(/√\s*\(?(\d+(?:\.\d+)?)\)?/g, "sqrt($1)");

  s = s.replace(/\\times\b/g, "*");
  s = s.replace(/\\cdot\b/g, "*");
  s = s.replace(/\\div\b/g, "/");
  s = s.replace(/\\minus\b/g, "-");
  s = s.replace(/\\left\s*([([{\\])/g, "$1");
  s = s.replace(/\\right\s*([)\]}\\])/g, "$1");
  s = s.replace(/\\left/g, "");
  s = s.replace(/\\right/g, "");

  s = s.replace(/×/g, "*");
  s = s.replace(/÷/g, "/");
  s = s.replace(/[−–—]/g, "-");
  s = s.replace(/(\d|\))\s*:\s*(\d|\()/g, "$1 / $2");

  // Unicode superscripts: ⁰¹²³⁴⁵⁶⁷⁸⁹
  const supMap: Record<string, string> = {
    "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
    "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
  };
  s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m) => "^" + m.split("").map((c) => supMap[c] || c).join(""));

  // Convert multiplication 'x'/'X' to '*' using lookahead so chained multiplications
  // (e.g. "250 x 9 - 228 + 4", "2 x 3 x 4", "-1x8!") work without touching algebra like "2x - 5" or "2x-5"
  s = s.replace(/(\d|\))\s*[xX]\s*(?=\d|\()/g, "$1 * ");
  s = s.replace(/(\d|\))\s+[xX]\s+(?=-\d)/g, "$1 * ");
  s = s.replace(/\*\*/g, "^");
  s = s.replace(/\b(?:persen|percent)\b/gi, "%");

  s = s.replace(/(\d+(?:\.\d+)?)\s*%\s*(?:dari|of)\s*(\d+(?:\.\d+)?)/gi, "(($1 / 100) * $2)");
  s = s.replace(/(\d+(?:\.\d+)?)\s*%\s*\*\s*(\d+(?:\.\d+)?)/g, "(($1 / 100) * $2)");

  s = s
    .replace(/\b(?:hasil\s+)?perkalian\s+(\d+(?:\.\d+)?)\s+(?:dan|dengan)\s+(\d+(?:\.\d+)?)\b/gi, "$1 * $2")
    .replace(/\b(?:hasil\s+)?penjumlahan\s+(\d+(?:\.\d+)?)\s+(?:dan|dengan)\s+(\d+(?:\.\d+)?)\b/gi, "$1 + $2")
    .replace(/\b(?:hasil\s+)?pengurangan\s+(\d+(?:\.\d+)?)\s+(?:dan|dengan|oleh)\s+(\d+(?:\.\d+)?)\b/gi, "$1 - $2")
    .replace(/\b(?:hasil\s+)?pembagian\s+(\d+(?:\.\d+)?)\s+(?:dan|dengan|oleh)\s+(\d+(?:\.\d+)?)\b/gi, "$1 / $2")
    .replace(/\b(?:hasil\s+)?selisih\s+(?:antara\s+)?(\d+(?:\.\d+)?)\s+dan\s+(\d+(?:\.\d+)?)\b/gi, "$1 - $2")
    .replace(/\s+dikali\s+/gi, " * ")
    .replace(/\s+kali\s+/gi, " * ")
    .replace(/\s+dibagi\s+/gi, " / ")
    .replace(/\s+bagi\s+/gi, " / ")
    .replace(/\s+ditambah\s+/gi, " + ")
    .replace(/\s+tambah\s+/gi, " + ")
    .replace(/\s+plus\s+/gi, " + ")
    .replace(/\s+dikurangi\s+/gi, " - ")
    .replace(/\s+kurang(?!\s+(?:dari|lebih)\b)\s+/gi, " - ")
    .replace(/\s+minus\s+/gi, " - ");
  // Roots BEFORE 'pangkat' -> '^' so "akar pangkat 3 dari 27" is not mangled
  // (parity with src/utils/mathSolver.ts). Only when a number follows.
  s = s.replace(/\bakar\s+pangkat\s+(?:3|tiga)\s+(?:dari\s+)?(?:\(\s*(\d+(?:\.\d+)?)\s*\)|(\d+(?:\.\d+)?))/gi, (_, p1, p2) => `cbrt(${p1 || p2})`);
  s = s.replace(/\bakar\s+kubik\s+(?:dari\s+)?(?:\(\s*(\d+(?:\.\d+)?)\s*\)|(\d+(?:\.\d+)?))/gi, (_, p1, p2) => `cbrt(${p1 || p2})`);
  s = s.replace(/\bakar\s+(?!pangkat\s+(?:[4-9]|\d{2,}|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\b)(?:pangkat\s+(?:2|dua)\s+|kuadrat\s+)?(?:dari\s+)?(?:\(\s*(\d+(?:\.\d+)?)\s*\)|(\d+(?:\.\d+)?))/gi, (_, p1, p2) => `sqrt(${p1 || p2})`);
  s = s.replace(/\s+pangkat\s+/gi, " ^ ");

  s = s.replace(/(\d+)\s*!\s*\(\s*\1\s+faktorial\s*\)/gi, "$1!");
  s = s.replace(/\b(\d+)\s+faktorial\b/gi, "$1!");
  s = s.replace(/\bfaktorial\s+(?:dari\s+)?(\d+)\b/gi, "$1!");
  s = s.replace(/\\binom\s*\{\s*(\d+)\s*\}\s*\{\s*(\d+)\s*\}/g, "comb($1, $2)");
  s = s.replace(/\^(\d+(?:\.\d+)?)\s*\\?log\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/gi, "logbase($1, $2)");
  s = s.replace(/\\?log_\{?(\d+(?:\.\d+)?)\}?\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/gi, "logbase($1, $2)");
  s = s.replace(/\blog(\d+(?:\.\d+)?)\s*\(\s*(\d+(?:\.\d+)?)\s*\)/gi, "logbase($1, $2)");
  s = s.replace(/\b(?:logaritma|log)\s+(?:dengan\s+)?basis\s+(\d+(?:\.\d+)?)\s+(?:dari\s+)?(\d+(?:\.\d+)?)/gi, "logbase($1, $2)");
  s = s.replace(/\blog\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/gi, "logten($1)");
  s = s.replace(/\bln\s*\(\s*1\s*\)/gi, "0");
  s = s.replace(/\bakar\s+pangkat\s+(\d+)\s+(?:dari\s+)?(\d+(?:\.\d+)?)/gi, "nroot($1, $2)");
  s = s.replace(/\\sqrt\[(\d+)\]\{([^}]+)\}/g, "nroot($1, $2)");
  s = s.replace(/\bC\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, "comb($1, $2)");
  s = s.replace(/\bP\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, "perm($1, $2)");
  s = s.replace(/(\d+)\s*[pP]\s*(\d+)/g, "perm($1, $2)");
  s = s.replace(/(\d+)\s*[cC]\s*(\d+)/g, "comb($1, $2)");
  if (!/\b(?:berurutan|urut(?:an)?|ketua|wakil|sekretaris|bendahara|juara|peringkat|posisi|jabatan|susunan|berbeda)\b/i.test(s)) {
    s = s.replace(
      /(?:ada\s+)?(?:berapa(?:kah)?\s+)?(?:banyak(?:nya)?\s+cara\s+)?(?:untuk\s+)?memilih\s+(\d+)\s+(?:[a-z]+\s+){0,2}?dari\s+(\d+)(?:\s+[a-z]+)*(?:\s+(?:adalah|itu|berapa|\?))*/gi,
      "comb($2, $1)"
    );
  }

  // Normalize LaTeX trig commands and degree markers before compound trig wrapping
  s = s.replace(/\\(sin|cos|tan|csc|sec|cot)\b/gi, "$1");
  s = s.replace(/\^\s*\{\s*\\?(?:circ|degree)\s*\}|\^\s*\\(?:circ|degree)\b|\\(?:circ|degree)\b/gi, "°");
  s = s.replace(/(\d|\))\s*(?=(?:sin|cos|tan|sqrt|cbrt|abs|logbase|logten|nroot)\b)/gi, "$1 * ");

  // Wrap trig function calls in expressions (e.g. "sin 30° + cos 60°" -> "sin(30) + cos(60)")
  // ONLY when compound arithmetic operators are present AND all trig angles yield exact rationals
  if (/[+\-*/^]/.test(s) && /\b(?:sin|cos|tan)\b/i.test(s)) {
    const exactRatAngles: Record<string, Set<number>> = {
      sin: new Set([0, 30, 90, 150, 180, 210, 270, 330, 360]),
      cos: new Set([0, 60, 90, 120, 180, 240, 270, 300, 360]),
      tan: new Set([0, 45, 135, 180, 225, 315, 360]),
    };
    const trigCalls = Array.from(s.matchAll(/\b(sin|cos|tan)\s*\(?\s*(-?\d+)\s*(?:°|derajat|deg)?\s*\)?/gi));
    const allExactRational =
      trigCalls.length > 0 &&
      trigCalls.every((m) => {
        const fn = m[1].toLowerCase();
        const deg = ((parseInt(m[2], 10) % 360) + 360) % 360;
        return exactRatAngles[fn]?.has(deg);
      });
    if (allExactRational) {
      s = s.replace(/\b(sin|cos|tan)\s*\(?\s*(-?\d+)\s*(?:°|derajat|deg)?\s*\)?/gi, (_, fn, deg) => `${fn.toLowerCase()}(${deg})`);
    }
  }

  return s;
}

function cleanExpressionEnds(expr: string): string {
  let s = expr.trim();
  s = s.replace(/\s*=\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilainya|\?+|\.{2,}|_+)?\s*\?*\s*$/i, "");
  s = s.replace(/\s*=\s*$/i, "");
  s = s.replace(/\s*\?+\s*$/i, "");
  s = s.replace(/^[:;,.\s]+/, "");
  s = s.replace(/[:;,.\s]+$/, "");

  let openCount = (s.match(/\(/g) || []).length;
  let closeCount = (s.match(/\)/g) || []).length;
  while (openCount > closeCount && s.startsWith("(")) {
    s = s.slice(1).trim();
    openCount--;
  }
  while (closeCount > openCount && s.endsWith(")")) {
    s = s.slice(0, -1).trim();
    closeCount--;
  }

  return s;
}

function isValidArithmeticString(expr: string): boolean {
  if (!expr || expr.length === 0) return false;
  if (!/^[\d\s\+\-\*\/\^\!\%\(\)\,\.a-zA-Z]+$/.test(expr)) return false;
  if (!/[\+\-\*\/\^\!\%]|sqrt|cbrt|abs|sin|cos|tan|perm|comb|logbase|logten|nroot/.test(expr)) return false;
  if (!/\d/.test(expr)) return false;
  return true;
}

export function extractMathExpression(raw: string): string | null {
  if (!raw || typeof raw !== "string") return null;

  // Target guard: geometry/option-list questions must be answered by their
  // target solvers, never by evaluating a fraction lifted from the question
  // text ("π=22/7" -> "22/7", "bukan kelipatan 3: 12, ..." -> "3/12").
  if (/\b(?:keliling|luas|volume|lingkaran|segitiga|persegi|balok|kubus|tabung|kerucut|manakah|kelipatan|bilangan\s+prima|genap|ganjil)\b/i.test(raw)
      && !/^\s*[\d\s\+\-\*\/×÷\(\)\.\,=\?]+$/.test(raw)) {
    return null;
  }
  // Chemistry concentration/pH/pOH questions must NEVER lift raw powers like
  // "10^-4" and return "1/10000" instead of the target pH/pOH value.
  if (/\b(?:pH|pOH)\b/i.test(raw) || /\bkonsentrasi\s+ion\b/i.test(raw) || /\[\s*(?:H\+|OH[-–−])\s*\]/i.test(raw)) {
    return null;
  }

  // Pre-convert multiplication 'x'/'X' and strip trailing empty "=" / "= ?" / "= berapa?"
  // so pure arithmetic like "250 x 9 - 228 + 4 =" is never mistaken for an algebraic equation
  const algebraicProbe = raw
    .replace(/(\d|\))\s*[xX]\s*(?=\d|\()/g, "$1 * ")
    .replace(/(\d|\))\s+[xX]\s+(?=-\d)/g, "$1 * ")
    .replace(/\s*=\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilainya|\?+|\.{2,}|_+)?\s*\?*\s*$/i, "");

  // Delegate only if an actual equality (LHS = RHS) involves a single-letter algebraic variable
  if (algebraicProbe.includes("=")) {
    const hasAlgebraicVar = /(?:^|[^a-zA-Z])(?:\d+\s*)?[a-zA-Z](?=[^a-zA-Z]|$)/.test(algebraicProbe);
    if (hasAlgebraicVar) {
      return null;
    }
  }

  const latexBlockRegex = /\\(?:\(|\[)([\s\S]+?)\\(?:\)|\])|\$\$([\s\S]+?)\$\$|\$([^\$\n]+?)\$/g;
  let blockMatch: RegExpExecArray | null;

  while ((blockMatch = latexBlockRegex.exec(raw)) !== null) {
    const candidateInner = blockMatch[1] || blockMatch[2] || blockMatch[3];
    if (candidateInner) {
      let cleaned = normalizeLatexAndSymbols(candidateInner);
      cleaned = cleanExpressionEnds(cleaned);
      if (isValidArithmeticString(cleaned)) return cleaned;
    }
  }

  let normalized = raw
    .replace(/\\\(|\\\)|\\\[|\\\]/g, " ")
    .replace(/^(?:no\.?\s*)?\d{1,3}\s*[\.\)]\s+(?=[a-zA-Z√∛\\(])/i, "")
    .trim();
  normalized = normalizeLatexAndSymbols(normalized);

  let directCandidate = normalized
    .replace(/^(?:(?:dia|ia)\s+jawab|pertanyaan(?:nya)?|soal(?:nya)?|jawab(?:annya)?|tanya)\s*[:\-]?\s+/i, "")
    .replace(/\s*=\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilainya|\?+|\.{2,}|_+)?(?:\s+(?:ya|sih|dong|nih))?\s*\?*\s*$/i, "")
    .replace(/\s*=\s*$/i, "")
    .replace(/(?:\s+\.{2,}|\s*\?+)+\s*$/i, "")
    .replace(/\s+(?:itu\s+)?(?:adalah|yaitu|merupakan|sama\s+dengan|ada|menjadi|jadi)?\s*(?:berapa(?:kah)?|hasil(?:nya)?|nilainya)(?:\s+(?:ya|sih|dong|nih))?\s*(?:\.{2,}|\?*)*$/i, "")
    .replace(/\s+(?:itu|adalah|yaitu|merupakan)(?:\s+\.{2,}|\s*\?*)*$/i, "")
    .replace(/^(?:jika\s+diketahui|diketahui)\s+/i, "")
    .replace(/^(?:berapakah|berapa)\s+hasil\s+(?:dari\s+)?(?:operasi\s+(?:hitung\s+|berikut\s*:)?)?\s*/i, "")
    .replace(/^(?:tentukan\s+)?(?:hasil|nilai)\s+(?:dari\s+)?(?:operasi\s+(?:hitung\s+|berikut\s*:)?)?\s*/i, "")
    .replace(/^(?:penjumlahan|pengurangan|perkalian|pembagian)\s+(?:dari\s+)?/i, "")
    .replace(/^(?:tolong\s+)?(?:hitung(?:lah|kan)?|coba\s+hitung)\s+/i, "")
    .replace(/^(?:berapa(?:kah)?(?:\s+hasil(?:nya)?)?(?:\s+dari)?)\s+/i, "")
    .replace(/^(?:hasil(?:nya)?(?:\s+dari)?)\s+/i, "")
    .replace(/^(?:nilai(?:\s+dari)?)\s+/i, "");

  directCandidate = cleanExpressionEnds(directCandidate);
  if (isValidArithmeticString(directCandidate)) {
    try {
      if (evaluateArithmeticToFraction(directCandidate) !== null) {
        return directCandidate;
      }
    } catch {
      // Fall through to balanced/sub-expression/standalone extractors
    }
  }

  const isYearRangeArtifact = (cand: string): boolean => {
    const stripped = cand.replace(/^\(|\)$/g, "").trim();
    if (!/^(?:1\d{3}|20\d{2})\s*-\s*(?:1\d{3}|20\d{2})$/.test(stripped)) return false;
    if (/\b(?:hitung|hasil|selisih|kurang|dikurangi|berapa\s+lama|berapa\s+tahun)\b/i.test(raw) || /=/.test(raw)) {
      return false;
    }
    return !/\s-\s/.test(stripped) || /\b(?:tahun|periode|masa|era|perang|siapa(?:kah)?|di\s+mana|kapan|apa\s+nama|pahlawan|tokoh|raja|sultan|presiden)\b/i.test(raw);
  };

  // Balanced-parenthesis arithmetic extractor (handles nested expressions like "((25 / 100) * 800)" inside sentences)
  let bestBalanced: string | null = null;
  for (let i = 0; i < normalized.length; i++) {
    if (normalized[i] === "(") {
      let depth = 0;
      for (let j = i; j < normalized.length; j++) {
        if (normalized[j] === "(") depth++;
        else if (normalized[j] === ")") {
          depth--;
          if (depth === 0) {
            const slice = cleanExpressionEnds(normalized.slice(i, j + 1));
            if (isValidArithmeticString(slice) && !isYearRangeArtifact(slice) && (!bestBalanced || slice.length > bestBalanced.length)) {
              try {
                if (evaluateArithmeticToFraction(slice) !== null) {
                  bestBalanced = slice;
                }
              } catch {
                // Ignore non-evaluable prose parentheticals
              }
            }
            break;
          }
        }
      }
    }
  }
  if (bestBalanced) return bestBalanced;

  const atom = "(?:\\(*\\s*(?:[a-zA-Z]+\\s*\\([^()]+\\)|-?\\d+(?:\\.\\d+)?!?)\\s*\\)*)";
  const subExprRegex = new RegExp(`(?:${atom}(?:\\s*[+\\-*/^]\\s*${atom})+|[a-zA-Z]+\\s*\\([^()]+\\))`, "g");
  let match: RegExpExecArray | null;
  let bestCandidate: string | null = null;

  while ((match = subExprRegex.exec(normalized)) !== null) {
    const candidate = cleanExpressionEnds(match[0]);
    if (isValidArithmeticString(candidate) && !isYearRangeArtifact(candidate)) {
      if (!bestCandidate || candidate.length > bestCandidate.length) {
        bestCandidate = candidate;
      }
    }
  }

  const standaloneFact = normalized.match(/(-?\d+)\s*!/);
  if (standaloneFact && (!bestCandidate || bestCandidate.length < standaloneFact[0].length)) {
    return standaloneFact[0];
  }

  return bestCandidate;
}

// ============================================================================
// 2. RECURSIVE-DESCENT EVALUATOR (No eval)
// ============================================================================
export function evaluateArithmeticToFraction(expr: string): Fraction | null {
  const tokens = expr.match(/\d+(?:\.\d+)?|[a-zA-Z]+|[+\-*/^()!%,]/g);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;

  function parsePrimary(): Fraction {
    if (pos >= tokens!.length) throw new Error("Unexpected end of expression");
    let token = tokens![pos++];

    if (token === "(") {
      let val = parseAddSub();
      if (pos >= tokens!.length || tokens![pos++] !== ")") throw new Error("Mismatched parenthesis");
      while (pos < tokens!.length && tokens![pos] === "!") {
        pos++;
        val = val.factorial();
      }
      return val;
    }

    if (token === "-") return parsePrimary().negate();
    if (token === "+") return parsePrimary();

    const lowerToken = token.toLowerCase();
    if (lowerToken === "sqrt" || lowerToken === "cbrt" || lowerToken === "abs" || lowerToken === "sin" || lowerToken === "cos" || lowerToken === "tan" || lowerToken === "perm" || lowerToken === "comb" || lowerToken === "logbase" || lowerToken === "logten" || lowerToken === "nroot") {
      if (pos < tokens!.length && tokens![pos] === "(") {
        pos++;
        let arg1 = parseAddSub();
        let arg2: Fraction | null = null;
        if (pos < tokens!.length && tokens![pos] === ",") {
          pos++;
          arg2 = parseAddSub();
        }
        if (pos >= tokens!.length || tokens![pos++] !== ")") throw new Error("Mismatched parenthesis in function");

        let val: Fraction;
        if (lowerToken === "sqrt") {
          const num = arg1.toNumber();
          if (num < 0) throw new Error("Square root of negative number");
          val = Fraction.fromNumber(Math.sqrt(num));
        } else if (lowerToken === "cbrt") {
          val = Fraction.fromNumber(Math.cbrt(arg1.toNumber()));
        } else if (lowerToken === "nroot") {
          if (!arg2) throw new Error("nroot requires two arguments");
          const deg = arg1.toNumber();
          const rad = arg2.toNumber();
          if (deg <= 0 || (rad < 0 && deg % 2 === 0)) throw new Error("Invalid nroot arguments");
          const rootVal = Math.pow(Math.abs(rad), 1 / deg) * (rad < 0 ? -1 : 1);
          const rounded = Math.round(rootVal);
          val = Math.abs(rootVal - rounded) < 1e-9 ? new Fraction(BigInt(rounded), 1n) : Fraction.fromNumber(Math.round(rootVal * 1e6) / 1e6);
        } else if (lowerToken === "logbase" || lowerToken === "logten") {
          const base = lowerToken === "logten" ? 10 : arg1.toNumber();
          const targetNum = lowerToken === "logten" ? arg1.toNumber() : (arg2 ? arg2.toNumber() : NaN);
          if (!(base > 0 && base !== 1 && targetNum > 0)) throw new Error("Invalid logarithm arguments");
          const rawLog = Math.log(targetNum) / Math.log(base);
          let exactFrac: Fraction | null = null;
          for (let q = 1; q <= 6; q++) {
            const pFloat = rawLog * q;
            const pInt = Math.round(pFloat);
            if (Math.abs(pFloat - pInt) < 1e-9) {
              exactFrac = new Fraction(BigInt(pInt), BigInt(q));
              break;
            }
          }
          val = exactFrac ?? Fraction.fromNumber(Math.round(rawLog * 1e6) / 1e6);
        } else if (lowerToken === "abs") {
          val = arg1.num < 0n ? arg1.negate() : arg1;
        } else if (lowerToken === "sin") {
          const rawDeg = arg1.toNumber();
          if (Math.abs(rawDeg - Math.round(rawDeg)) > 1e-9) throw new Error("Non-integer trig angle");
          const deg = ((Math.round(rawDeg) % 360) + 360) % 360;
          if (deg === 30 || deg === 150) val = new Fraction(1n, 2n);
          else if (deg === 210 || deg === 330) val = new Fraction(-1n, 2n);
          else if (deg === 90) val = new Fraction(1n, 1n);
          else if (deg === 0 || deg === 180) val = new Fraction(0n, 1n);
          else if (deg === 270) val = new Fraction(-1n, 1n);
          else throw new Error("Irrational sin angle");
        } else if (lowerToken === "cos") {
          const rawDeg = arg1.toNumber();
          if (Math.abs(rawDeg - Math.round(rawDeg)) > 1e-9) throw new Error("Non-integer trig angle");
          const deg = ((Math.round(rawDeg) % 360) + 360) % 360;
          if (deg === 60 || deg === 300) val = new Fraction(1n, 2n);
          else if (deg === 120 || deg === 240) val = new Fraction(-1n, 2n);
          else if (deg === 0) val = new Fraction(1n, 1n);
          else if (deg === 90 || deg === 270) val = new Fraction(0n, 1n);
          else if (deg === 180) val = new Fraction(-1n, 1n);
          else throw new Error("Irrational cos angle");
        } else if (lowerToken === "tan") {
          const rawDeg = arg1.toNumber();
          if (Math.abs(rawDeg - Math.round(rawDeg)) > 1e-9) throw new Error("Non-integer trig angle");
          const deg = ((Math.round(rawDeg) % 360) + 360) % 360;
          if (deg === 45 || deg === 225) val = new Fraction(1n, 1n);
          else if (deg === 135 || deg === 315) val = new Fraction(-1n, 1n);
          else if (deg === 0 || deg === 180) val = new Fraction(0n, 1n);
          else throw new Error("Undefined or irrational tan angle");
        } else if (lowerToken === "perm") {
          if (!arg2) throw new Error("perm requires two arguments");
          const n = arg1.num;
          const r = arg2.num;
          if (n < r || n < 0n || r < 0n) throw new Error("Invalid permutation arguments");
          let p = 1n;
          for (let i = 0n; i < r; i++) p *= (n - i);
          val = new Fraction(p, 1n);
        } else if (lowerToken === "comb") {
          if (!arg2) throw new Error("comb requires two arguments");
          const n = arg1.num;
          const r = arg2.num;
          if (n < r || n < 0n || r < 0n) throw new Error("Invalid combination arguments");
          let p = 1n;
          for (let i = 0n; i < r; i++) p *= (n - i);
          const rFact = computeBigIntFactorial(r);
          val = new Fraction(p / rFact, 1n);
        } else {
          throw new Error("Unknown function " + lowerToken);
        }

        while (pos < tokens!.length && tokens![pos] === "!") {
          pos++;
          val = val.factorial();
        }
        return val;
      }
    }

    if (lowerToken === "pi") return Fraction.fromNumber(Math.PI);
    if (lowerToken === "e") return Fraction.fromNumber(Math.E);

    const num = parseFloat(token);
    if (isNaN(num)) throw new Error("Invalid number: " + token);
    let val = Fraction.fromNumber(num);

    while (pos < tokens!.length && tokens![pos] === "!") {
      pos++;
      val = val.factorial();
    }

    return val;
  }

  function parsePower(): Fraction {
    let left = parsePrimary();
    if (pos < tokens!.length && tokens![pos] === "^") {
      pos++;
      const right = parsePower();
      if (right.den !== 1n) throw new Error("Non-integer power");
      const expNum = Number(right.num);
      return left.pow(expNum);
    }
    return left;
  }

  function parseMulDiv(): Fraction {
    let left = parsePower();
    while (pos < tokens!.length) {
      const op = tokens![pos];
      if (op === "*" || op === "/" || op === "%") {
        pos++;
        const right = parsePower();
        if (op === "*") left = left.mul(right);
        else if (op === "/") left = left.div(right);
        else {
          if (left.den === 1n && right.den === 1n) {
            left = new Fraction(left.num % right.num, 1n);
          } else {
            left = Fraction.fromNumber(left.toNumber() % right.toNumber());
          }
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parseAddSub(): Fraction {
    let left = parseMulDiv();
    while (pos < tokens!.length) {
      const op = tokens![pos];
      if (op === "+" || op === "-") {
        pos++;
        const right = parseMulDiv();
        if (op === "+") left = left.add(right);
        else left = left.sub(right);
      } else {
        break;
      }
    }
    return left;
  }

  const res = parseAddSub();
  if (pos !== tokens.length) return null;
  return res;
}
