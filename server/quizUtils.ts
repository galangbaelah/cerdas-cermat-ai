/**
 * QUIZ UTILS & NORMALIZATION ENGINE
 * 
 * Implements:
 * - Robust Option Parser (Multiline & Inline A-E)
 * - Multiple Choice & Multi-Select Normalization
 * - Cardinality Enforcement (TEPAT DUA, TEPAT TIGA, etc.)
 * - Fail-Safe & Uncertainty Sanitation (Never exposes fake answers or "AI TIDAK MEMBERIKAN JAWABAN")
 * - Protection for legitimate answers containing "/" or "atau" (e.g. 5/8, A/B, Indonesia atau Malaysia)
 */

import { splitListedOptions } from "../shared/listedOptions";
import { solveLetteredCategoryNegation } from "../shared/knowledge/categoryMembership";
import { isMetaOption } from "../shared/metaOption";
import { extractMultipleChoice } from "../shared/math/mathPrimitives";

export function asksForDynasty(question: string): boolean {
  return /\b(?:dinasti|wangsa)\s+(?:apa(?:kah)?|mana(?:kah)?)\b/i.test(question) ||
    /\b(?:nama|sebutkan|tuliskan)\s+(?:dinasti|wangsa)\b/i.test(question) ||
    /(?:^|[.!?])\s*(?:dinasti|wangsa)\s+(?:yang|pembangun|pendiri)\b/i.test(question) ||
    /\b(?:dinasti|wangsa)\s*(?:\.{2,}|…|_+)/i.test(question) ||
    /\b(?:peninggalan|oleh|masa|era|zaman)\s+(?:dinasti|wangsa)\s*\??\s*$/i.test(question);
}
export function asksForOrganelle(question: string): boolean {
  if (/\b(?:organ|kelenjar|hormon)\s+(?:apa(?:kah)?|mana(?:kah)?)\b/i.test(question)) return false;
  return /\b(?:organel|bagian\s+(?:dari\s+)?sel)\b/i.test(question);
}
export function asksForDonor(question: string): boolean {
  const q = question.toLowerCase();
  // Target first: an explicitly asked recipient wins over donor wording
  // elsewhere in the sentence ("hadiah dari Prancis untuk negara apa?").
  if (
    /\b(?:dihadiahkan|diberikan|disumbangkan|dihibahkan)\s+(?:kepada|untuk|bagi)\s+(?:negara\s+)?(?:mana|manakah|apa|siapa)\b/.test(q) ||
    /\bnegara\s+(?:mana|manakah|apa)\s+yang\s+menerima\b/.test(q) ||
    /\bpenerima\s+(?:hadiah|hibah|sumbangan)\b[^?]{0,40}\b(?:siapa|negara\s+(?:mana|apa))\b/.test(q) ||
    /\b(?:hadiah|hibah|sumbangan|pemberian)\s+dari\s+[^?]{1,50}?\s+(?:untuk|bagi|kepada)\s+(?:negara\s+)?(?:mana|manakah|apa|siapa)\b/.test(q)
  ) {
    return false;
  }
  // Plain negation is not a donor target ("bukan hadiah dari negara apa?").
  if (/\b(?:bukan|bukanlah)\s+(?:merupakan\s+)?(?:hadiah|hibah|sumbangan|pemberian)\s+dari\b/.test(q)) {
    return false;
  }
  return (
    /\b(?:hadiah\s+dari|dihadiahkan\s+oleh|menghadiahkan|pemberi\s+hadiah|negara\s+pemberi|siapa\s+pemberi|pemberi(?:nya)?|memberikan\s+(?:hadiah|patung|monumen|hibah|sumbangan)|diberikan\s+oleh|disumbangkan\s+oleh|menyumbangkan|donatur|hibah\s+dari|dihibahkan\s+oleh)\b/.test(q) ||
    // Bounded-distance forms: recipient phrase sits between gift and source
    // ("hadiah untuk Amerika Serikat dari negara apa?").
    /\b(?:hadiah|hibah|sumbangan|pemberian)\b[^?]{0,80}?\b(?:berasal\s+)?dari\s+(?:negara\s+)?(?:apa|mana|manakah|siapa)\b/.test(q) ||
    /\b(?:dihadiahkan|diberikan|disumbangkan|dihibahkan)\b[^?]{0,80}?\boleh\s+(?:negara\s+)?(?:apa|mana|manakah|siapa)\b/.test(q) ||
    /\bmenerima\b[^?]{0,80}?\b(?:hadiah|hibah|sumbangan)\b[^?]{0,80}?\bdari\s+(?:negara\s+)?(?:apa|mana|manakah|siapa)\b/.test(q)
  );
}
export interface ParsedOption {
  letter: string;
  text: string;
}

/**
 * Parses options A through H from question text safely without character-class bugs.
 */
export interface OptionStructureAnalysis {
  hasOptions: boolean;
  options: Map<string, string>;
  choiceType: "SINGLE_CHOICE" | "MULTIPLE_CHOICE";
  requestedCardinality: number | null;
  confidence: number;
}

/**
 * Extracts multiple choice options from question text.
 * Robustly parses:
 * - Line-by-line with punctuation: "A. Soekarno\nB. Mohammad Hatta"
 * - Line-by-line without punctuation: "A Soekarno\nB Mohammad Hatta\nC Diponegoro\nD Kartini"
 * - Inline with punctuation: "A. 90 derajat B. 180 derajat C. 270 derajat D. 360 derajat"
 * - Inline without punctuation: "A Soekarno B Mohammad Hatta C Diponegoro D Kartini"
 * - Parentheses / Brackets: "(A) Soekarno (B) Mohammad Hatta"
 */
export function parseOptionsFromQuestion(question: string): Map<string, string> {
  const map = new Map<string, string>();
  if (!question || typeof question !== "string") return map;

  const qTrim = question.trim();

  // 1. REASONING STRUCTURE > FALSE OPTION MATCH (Structural Logic Pre-Check)
  // Check if the question is formal logic / syllogism with variable letters (A, B, C):
  // e.g. "Tidak ada A yang merupakan B. Semua C adalah A. Apakah ada C yang merupakan B?"
  // e.g. "Semua A adalah B. Sebagian B adalah C. Apakah semua A pasti C?"
  // e.g. "Semua A adalah B. Semua C adalah A."
  const hasFormalLogicPatterns =
    /\b(?:tidak\s+ada|semua|sebagian|setiap)\s+[A-Za-z]\s+(?:adalah|merupakan|bukan|pasti)\b/i.test(qTrim) &&
    /\b(?:[A-Za-z]\s+(?:adalah|merupakan|bukan|pasti)\s+[A-Za-z]|[A-Za-z]\s*\.\s*(?:semua|sebagian|tidak\s+ada|apakah)\b)/i.test(qTrim);

  if (hasFormalLogicPatterns) {
    return map;
  }

  // Preceding words that indicate [A-H]. is a grammatical argument / noun, NOT an option label!
  const NON_OPTION_PRECEDING_REGEX =
    /\b(?:merupakan|adalah|bukan|seperti|dan|atau|pada|di|ke|dari|tentang|yaitu|sebagian|semua|tiap|setiap|ada|tidak|tak|vitamin|golongan|tipe|huruf|kelas)\s+$/i;

  const rawLines = question.split(/\r?\n+/);

  // Helper to validate whether extracted map forms a genuine answer option block
  const validateOptionMap = (candidateMap: Map<string, string>): boolean => {
    if (candidateMap.size < 2) return false;

    // Must start with option A
    if (!candidateMap.has("A")) return false;

    // Must have sequential letters (A, B...)
    if (!candidateMap.has("B")) return false;

    // Check option content: answer options must NOT be question sentences
    for (const [letter, text] of candidateMap.entries()) {
      const tLower = text.toLowerCase().trim();
      // If text contains question interrogatives or ends with question mark, it's a question, not an option!
      if (
        /\b(?:apakah|siapakah|berapakah|bagaimanakah|dimanakah|kenapakah|mengapakah)\b/i.test(tLower) ||
        /\b(?:semua|sebagian)\s+[A-Z]\s+(?:adalah|merupakan)\b/i.test(text)
      ) {
        return false;
      }
      // If option text contains question mark at end, reject
      if (tLower.endsWith("?")) {
        return false;
      }
    }

    return true;
  };

  const listed = splitListedOptions(question);
  if (listed && validateOptionMap(listed.options)) return listed.options;

  // 1. Line-by-line matching with punctuation: e.g. "A. Soekarno", "A) Soekarno", "A: Soekarno", "(A) Soekarno", "a. kucing"
  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const m = trimmed.match(/^(?:\(?([A-Ha-h])\)|\[([A-Ha-h])\]|([A-Ha-h])\s*[\.\):\-]\s*)(.+)$/);
    if (m) {
      const letter = (m[1] || m[2] || m[3]).toUpperCase();
      const text = m[4].trim();
      if (text) {
        map.set(letter, text);
      }
    }
  }

  if (validateOptionMap(map)) {
    return map;
  }
  map.clear();

  // 2. Line-by-line matching without punctuation: e.g. "A Soekarno", "B Mohammad Hatta"
  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const m = trimmed.match(/^([A-H])\s+(.+)$/);
    if (m) {
      const letter = m[1].toUpperCase();
      const text = m[2].trim();
      if (text && !text.match(/^(mana|adalah|dan|atau|merupakan|karena|pada|juga)\b/i)) {
        map.set(letter, text);
      }
    }
  }

  if (validateOptionMap(map)) {
    return map;
  }
  map.clear();

  // 3. Inline matching with punctuation: e.g. "A. 90 derajat B. 180 derajat C. 270 derajat" or "a. kucing b. anjing c. buaya"
  // Ensures [A-H]. is NOT preceded by verbs/prepositions (e.g. "merupakan B. Semua C...")
  const inlinePunctRegex = /(?:^|[\s\n;,])(?:\(?([A-Ha-h])\)|\[([A-Ha-h])\]|([A-Ha-h])[\.\:\-])\s*([^A-Ha-h\n\(\[\.,:][^\n]*?)(?=(?:[\s\n;,](?:\(?[A-Ha-h]\)|\[[A-Ha-h]\]|[A-Ha-h][\.\:\-]))|$)/g;
  let m: RegExpExecArray | null;
  while ((m = inlinePunctRegex.exec(question)) !== null) {
    const matchIndex = m.index;
    const precedingSlice = question.slice(0, matchIndex);
    if (NON_OPTION_PRECEDING_REGEX.test(precedingSlice)) {
      // False match: e.g. "merupakan B. Semua..."
      continue;
    }

    const letter = (m[1] || m[2] || m[3]).toUpperCase();
    const val = m[4].trim();
    if (letter && val) {
      map.set(letter, val);
    }
  }

  if (validateOptionMap(map)) {
    return map;
  }
  map.clear();

  // 4. Inline matching without punctuation: e.g. "A Soekarno B Mohammad Hatta C Diponegoro D Kartini"
  const inlinePlainRegex = /(?:^|\s+)([A-H])\s+([a-zA-Z0-9\-\(\)\.,]+(?:\s+[a-zA-Z0-9\-\(\)\.,]+)*?)(?=(?:\s+[A-H]\s+)|$)/gi;
  let m2: RegExpExecArray | null;
  const candidates: Array<{ letter: string; text: string }> = [];
  while ((m2 = inlinePlainRegex.exec(question)) !== null) {
    const letter = m2[1].toUpperCase();
    const text = m2[2].trim();
    if (letter && text) {
      candidates.push({ letter, text });
    }
  }

  if (candidates.length >= 2 && candidates[0].letter === "A" && candidates[1].letter === "B") {
    for (const c of candidates) {
      map.set(c.letter, c.text);
    }
  }

  if (validateOptionMap(map)) {
    return map;
  }
  map.clear();

  return map;
}

/**
 * Detects if the question explicitly requests a specific cardinality of options.
 * Example: "TEPAT DUA" -> 2, "TEPAT 2" -> 2, "TEPAT TIGA" -> 3, "PILIH DUA" -> 2, "PILIH TEPAT 2" -> 2.
 */
export function extractRequestedCardinality(question: string): number | null {
  if (!question) return null;
  const qLower = question.toLowerCase();

  const numMap: Record<string, number> = {
    "1": 1, "satu": 1,
    "2": 2, "dua": 2,
    "3": 3, "tiga": 3,
    "4": 4, "empat": 4,
    "5": 5, "lima": 5,
    "6": 6, "enam": 6,
    "7": 7, "tujuh": 7,
    "8": 8, "delapan": 8,
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8,
  };

  // Explicit patterns like "pilih tepat 2", "pilihlah dua", "tepat 2", "pilih 2", "sebutkan 3", "tepat dua", "choose 2", "select two", "exactly 2"
  const match = qLower.match(/\b(?:pilih(?:lah)?\s+tepat|tepat|pilih(?:lah)?|sebutkan|manakah|choose|select|pick|exactly)\s+(?:tepat\s+)?([1-8]|satu|dua|tiga|empat|lima|enam|tujuh|delapan|one|two|three|four|five|six|seven|eight)\b/i);
  if (match && numMap[match[1]]) {
    return numMap[match[1]];
  }

  // Pattern with suffix: "2 pilihan", "dua opsi", "3 jawaban", "two answers", "3 options", "dua benua", "dua tokoh", "dua warna", etc.
  const matchSuffix = qLower.match(/\b([1-8]|satu|dua|tiga|empat|lima|enam|tujuh|delapan|one|two|three|four|five|six|seven|eight)\s+(?:pilihan|jawaban|opsi|butir|answers|options|choices|benua|tokoh|negara|unsur|organ|planet|hewan|tumbuhan|pulau|provinsi|warna)\b/i);
  if (matchSuffix && numMap[matchSuffix[1]]) {
    return numMap[matchSuffix[1]];
  }

  return null;
}

export const jumlah_jawaban_diminta = extractRequestedCardinality;

/**
 * Soal tegas meminta lebih dari satu pilihan. "Pernyataan yang benar adalah"
 * biasanya berjawaban satu, jadi satu pilihan dari AI tidak boleh ditolak.
 */
export function demandsSeveralOptions(question: string, answer: string, options: Map<string, string>): boolean {
  const stem = (splitListedOptions(question)?.stem ?? question).toLowerCase();
  const asks =
    /\b(?:pilih(?:lah)?|sebutkan|tentukan|choose|select|pick)\s+(?:tepat\s+)?(?:semua|[2-8]|dua|tiga|empat|lima|all|two|three|four|five)\b|\b(?:jawaban|pilihan|opsi)(?:nya)?\s+(?:(?:bisa|boleh|dapat)\s+)?lebih|\blebih\s+dari\s+satu\s+(?:jawaban|pilihan|opsi)|\b(?:dua|tiga|empat|[2-5])\s+(?:jawaban|pilihan|opsi)\s+(?:yang\s+)?(?:benar|tepat|jawaban|sesuai)\b|\bmultiple\s+answers\b/.test(stem) ||
    /\b(?:manakah|mana|apa|siapa)\s+saja\b/.test(stem.split(/[.!?]\s+/).pop() || "");
  if (!asks) return false;
  const letters = ekstrak_huruf_multiple(answer, options);
  const text = letters.length === 1 ? options.get(letters[0]) || "" : "";
  return !/\bdan\b|,|&/i.test(text);
}

/**
 * Detects whether a question is a multiple-answer question.
 */
export function deteksi_multiple_question(question: string, optionsMap?: Map<string, string>): boolean {
  if (!question) return false;
  const qLower = question.toLowerCase();

  // Cardinality requested
  const card = extractRequestedCardinality(question);
  if (card !== null) {
    if (card > 1) return true;
    if (card === 1) return false;
  }

  // Singular definition or function queries ("... yang menyaring darah adalah:", "... adalah:")
  const isSingularAdalah =
    /\b(?:adalah|ialah)\s*:\s*$/i.test(question.trim()) ||
    /\b(?:yang\s+(?:menyaring|memompa|menghasilkan|mengatur|berfungsi))\b/i.test(qLower);
  if (isSingularAdalah && !/\b(?:pilih\s+semua|semua\s+yang|lebih\s+dari\s+satu)\b/i.test(qLower)) {
    return false;
  }

  // Explicit single choice constraints: "pilih satu", "hanya satu", "satu jawaban", "manakah yang paling tepat"
  if (
    /\b(?:pilih\s+satu|hanya\s+satu|satu\s+jawaban|paling\s+tepat|paling\s+benar|satu-satunya)\b/i.test(qLower)
  ) {
    return false;
  }

  // Explicit multiple answer keywords
  if (
    /\b(?:pilih\s+semua|semua\s+yang\s+(?:benar|tepat|merupakan|termasuk)|semua\s+jawaban\s+yang\s+benar|semua\s+yang|lebih\s+dari\s+satu|dapat\s+lebih|sebutkan\s+semua|jawaban\s+lebih|manakah\s+saja|beberapa\s+jawaban|multiple\s+answers|select\s+all|choose\s+all|choose\s+two|choose\s+2|select\s+two|select\s+2|multiple\s+answers\s+may\s+be\s+correct)\b/i.test(qLower)
  ) {
    return true;
  }

  // Negation Questions (SINGLE-ANSWER DEFAULT):
  // "Yang BUKAN...", "Yang TIDAK...", "Manakah yang BUKAN...", "Siapa yang BUKAN...", "kecuali", "selain", "tidak termasuk"
  // Negation questions identify the single exception among choices, so they are SINGLE-CHOICE PG
  // unless explicit multiple cardinality / selection instructions were already detected above.
  const hasNegationPattern =
    /\b(?:yang\s+(?:bukan|tidak|tak|bukanlah)|yg\s+(?:bukan|tidak|tak|bukanlah)|manakah\s+(?:yang\s+|yg\s+)?(?:bukan|tidak|tak)|siapa\s+(?:yang\s+|yg\s+)?(?:bukan|tidak|tak)|tidak\s+termasuk|bukan\s+termasuk|bukan\s+mrupkn|bukan\s+merupakan|kecuali|selain|bukanlah)\b/i.test(qLower) ||
    /^(?:bukan|tidak|tak)\b/i.test(qLower) ||
    /\b(?:bukan|tidak|tak)\s+mrupkn\b/i.test(qLower);
  if (hasNegationPattern) {
    return false;
  }

  // Plural / categorical subject patterns that inherently support multiple valid options:
  // - "Tokoh proklamator kemerdekaan Indonesia:" (Soekarno dan Hatta)
  // - "Organ pernapasan manusia:"
  // - "Manakah yang merupakan bilangan genap?"
  // - "Manakah pernyataan yang benar tentang fotosintesis?"
  // - "Manakah yang BUKAN organ pernapasan manusia?"
  if (
    qLower.includes("tokoh proklamator") ||
    qLower.includes("organ pernapasan") ||
    qLower.includes("organ pencernaan") ||
    qLower.includes("organ ekskresi") ||
    qLower.includes("organ peredaran") ||
    qLower.includes("bilangan genap") ||
    qLower.includes("bilangan ganjil") ||
    qLower.includes("bilangan prima") ||
    qLower.includes("pernyataan yang benar") ||
    qLower.includes("pernyataan berikut yang benar") ||
    (qLower.includes("hewan mamalia") && !qLower.includes("bertelur") && !qLower.includes("monotremata") && !qLower.includes("terbang")) ||
    qLower.includes("unsur kimia")
  ) {
    return true;
  }

  // Warna primer: Cardinality Safety Rule (FACT CARDINALITY != ANSWER CARDINALITY)
  // Derive answer cardinality from supplied options
  if (qLower.includes("warna primer")) {
    if (optionsMap && optionsMap.size > 0) {
      let matchCount = 0;
      for (const optText of optionsMap.values()) {
        const t = optText.toLowerCase();
        if (t.includes("merah") || t.includes("biru") || t.includes("kuning")) {
          matchCount++;
        }
      }
      return matchCount > 1;
    }
    return true;
  }

  // General categorical question indicator
  if (
    /\b(?:pilih|manakah|sebutkan)\s+(?:semua\s+)?(?:yang\s+(?:termasuk|merupakan|tergolong|benar)|organ|hewan|negara|benda|bilangan|unsur|warna|kota|tokoh|tumbuhan|senyawa|zat|planet|pulau)\b/i.test(qLower)
  ) {
    // If it has multiple options and options themselves contain multiple matches
    return true;
  }

  return false;
}

/**
 * Structural Option Detector.
 * Determines if question has structured options and classifies into SINGLE or MULTIPLE.
 */
export function detectOptionStructure(question: string): OptionStructureAnalysis {
  if (!question) {
    return {
      hasOptions: false,
      options: new Map(),
      choiceType: "SINGLE_CHOICE",
      requestedCardinality: null,
      confidence: 0,
    };
  }

  const options = parseOptionsFromQuestion(question);
  if (options.size < 2) {
    return {
      hasOptions: false,
      options: new Map(),
      choiceType: "SINGLE_CHOICE",
      requestedCardinality: null,
      confidence: 0,
    };
  }

  const cardinality = extractRequestedCardinality(question);
  const isMultiple = deteksi_multiple_question(question, options);

  return {
    hasOptions: true,
    options,
    choiceType: isMultiple ? "MULTIPLE_CHOICE" : "SINGLE_CHOICE",
    requestedCardinality: cardinality,
    confidence: 1.0,
  };
}

/** "Yang termasuk unggas adalah" ya; "burung terbang di atas" tidak. */
function asksMembership(stem: string, category: string): boolean {
  return new RegExp(
    `\\b(?:termasuk|tergolong|merupakan|bukan|adalah|jenis|kelompok|golongan|nama)\\s+(?:(?:ke|dalam|dari|kelompok|golongan|jenis|hewan|nama|anggota|bangsa)\\s+)*${category}(?:\\s+(?:adalah|ialah|yaitu|di\\s+tata\\s+surya|dalam\\s+tata\\s+surya|di\\s+bawah\\s+ini|berikut(?:\\s+ini)?|kecuali))*\\s*[\\W_]*$`
  ).test(stem);
}

/**
 * 0ms Local Deterministic Option Solver.
 * Resolves standard curriculum options directly and prevents essay overrides.
 */
export function solveLocalOptions(
  question: string,
  options: Map<string, string>,
  choiceType: "SINGLE_CHOICE" | "MULTIPLE_CHOICE",
  requestedCardinality: number | null
): { answer: string; explanation: string; category: string } | null {
  if (!options || options.size < 2) return null;

  const qLower = question.toLowerCase();
  const stemLower = (splitListedOptions(question)?.stem ?? question).toLowerCase();

  const isPleonasticSingleNegationMcq =
    /\b(?:yang|manakah\s+yang)\s+(?:bukan|tidak|tak)\s+(?:termasuk|merupakan|golongan|bagian)\b[^:\n]*\bkecuali\s*:/i.test(qLower);

  const isDoubleNegated = !isPleonasticSingleNegationMcq && (
    /\b(?:bukan|tidak|tak|bukanlah)\b.*\b(?:kecuali|selain)\b/i.test(qLower) ||
    /\b(?:kecuali|selain)\b.*\b(?:termasuk|merupakan|ialah|adalah|yang\s+benar)\b/i.test(qLower)
  );

  const isNegated = !isDoubleNegated && (
    /\b(?:bukan|tidak|tak|bukanlah|kecuali|selain|tanpa)\b/i.test(qLower) ||
    /\b(?:yang\s+(?:bukan|tidak|tak)|manakah\s+yang\s+(?:bukan|tidak|tak)|siapa\s+yang\s+(?:bukan|tidak|tak))\b/i.test(qLower)
  );

  // "Semua benar"/"Tidak ada" bukan entitas: eliminasi lewat negasi tidak bisa menilainya.
  if ((isNegated || isDoubleNegated) && [...options.values()].some(isMetaOption)) return null;

  // Helper to test options text
  const matchOptionLetters = (predicate: (optText: string, letter: string) => boolean): string[] => {
    const letters: string[] = [];
    for (const [l, text] of options.entries()) {
      if (predicate(text.toLowerCase().trim(), l)) {
        letters.push(l);
      }
    }
    return letters.sort();
  };

  // 1. Tokoh proklamator kemerdekaan Indonesia
  if (qLower.includes("proklamator") && (qLower.includes("kemerdekaan") || qLower.includes("indonesia"))) {
    const selected = matchOptionLetters((t) =>
      t.includes("soekarno") || t.includes("sukarno") || t.includes("hatta")
    );
    if (selected.length >= 2) {
      return {
        answer: selected.join(", "),
        explanation: "Tokoh proklamator kemerdekaan Indonesia adalah Ir. Soekarno dan Drs. Mohammad Hatta (Dwi Tunggal).",
        category: "SEJARAH INDONESIA",
      };
    }
  }

  // 1b. Penguasa Kesultanan Demak berjuluk Pangeran Sabrang Lor
  if (qLower.includes("sabrang lor") || (qLower.includes("demak") && qLower.includes("pangeran") && qLower.includes("pati unus"))) {
    for (const [letter, text] of options.entries()) {
      if (text.toLowerCase().includes("pati unus") || text.toLowerCase().includes("adipati unus")) {
        return {
          answer: `${letter}. ${text}`,
          explanation: "Penguasa Kesultanan Demak yang berjuluk Pangeran Sabrang Lor adalah Pati Unus (Adipati Unus) karena memimpin penyerangan armada Demak ke Malaka menyeberangi Laut Jawa ke utara (sabrang lor).",
          category: "SEJARAH INDONESIA",
        };
      }
    }
  }

  // 2. Pernyataan fotosintesis
  if (qLower.includes("fotosintesis") && qLower.includes("pernyataan") && !isNegated) {
    const selected = matchOptionLetters(
      (t) =>
        (t.includes("oksigen") || t.includes("cahaya") || t.includes("klorofil") || t.includes("glukosa") || /\bair\b/i.test(t)) &&
        !/\b(?:tidak|bukan|tanpa|hanya\s+pada\s+malam|malam\s+hari|menghasilkan\s+(?:karbon\s+dioksida|co2)|menyerap\s+oksigen)\b/i.test(t)
    );
    if (selected.length >= 2) {
      return {
        answer: selected.join(", "),
        explanation: "Fotosintesis menghasilkan oksigen (O2) dan karbohidrat/glukosa, serta memerlukan cahaya matahari, air, dan karbon dioksida.",
        category: "BIOLOGI",
      };
    }
  }

  // 3. Organ pernapasan manusia
  if (
    qLower.includes("organ pernapasan") &&
    !isNegated &&
    !/\b(?:memproduksi|menghasilkan|fungsi|pertukaran\s+gas|pita\s+suara|menyaring|tempat\s+terjadinya)\b/i.test(qLower)
  ) {
    const selected = matchOptionLetters((t) =>
      t.includes("paru") || t.includes("hidung") || t.includes("trakea") || t.includes("tenggorokan") || t.includes("bronkus") || t.includes("alveolus")
    );
    if (selected.length >= 2) {
      return {
        answer: selected.join(", "),
        explanation: "Organ sistem pernapasan manusia mencakup hidung, faring, laring, trakea (tenggorokan), bronkus, dan paru-paru (alveolus).",
        category: "BIOLOGI",
      };
    } else if (selected.length === 1) {
      const key = selected[0];
      const optVal = (options.get(key) || "").trim();
      return {
        answer: `${key}. ${optVal}`,
        explanation: `${optVal} adalah organ pernapasan manusia.`,
        category: "BIOLOGI",
      };
    }
  }

  // 3b. Organ pencernaan manusia
  if (qLower.includes("organ pencernaan") && !isNegated) {
    if (qLower.includes("empedu")) {
      const selected = matchOptionLetters((t) => t.includes("hati") || t.includes("liver"));
      if (selected.length >= 1) {
        const key = selected[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: "Organ yang memproduksi cairan empedu untuk emulsi lemak adalah Hati.",
          category: "BIOLOGI",
        };
      }
    }
    // Only match multiple organs if the question asks to list/select organs in general (not a specific function inquiry)
    if (!/\b(?:memproduksi|menghasilkan|mengeluarkan|sekresi|enzim|getah|hormon|fungsi|penyerapan|menyerap|mekanis|kimiawi)\b/i.test(qLower)) {
      const selected = matchOptionLetters((t) =>
        t.includes("lambung") || t.includes("usus") || t.includes("mulut") || t.includes("kerongkongan") || t.includes("esofagus") || t.includes("anus")
      );
      if (selected.length >= 2) {
        return {
          answer: selected.join(", "),
          explanation: "Organ sistem pencernaan manusia meliputi mulut, kerongkongan, lambung, usus halus, usus besar, dan anus.",
          category: "BIOLOGI",
        };
      } else if (selected.length === 1) {
        const key = selected[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: `${optVal} adalah organ pencernaan manusia.`,
          category: "BIOLOGI",
        };
      }
    }
  }

  // 3c. Benua terbesar di dunia
  if (qLower.includes("benua") && (qLower.includes("terbesar") || qLower.includes("terluas")) && !isNegated) {
    if (/\b(?:kedua|ke-?2)\b/i.test(qLower) && !(requestedCardinality === 2 || choiceType === "MULTIPLE_CHOICE" || /\b(?:dua|2)\s+benua\b/i.test(qLower))) {
      const selected = matchOptionLetters((t) => t.includes("afrika"));
      if (selected.length === 1) {
        const optLetter = selected[0];
        const optText = options.get(optLetter);
        return {
          answer: optText ? `${optLetter}. ${optText}` : optLetter,
          explanation: "Benua terbesar kedua di dunia adalah Benua Afrika.",
          category: "GEOGRAFI",
        };
      }
    } else if (!/\b(?:ketiga|keempat|kelima|ke-[3-9])\b/i.test(qLower)) {
      if (requestedCardinality === 2 || choiceType === "MULTIPLE_CHOICE" || /\b(?:dua|2)\b/i.test(qLower)) {
        const selected = matchOptionLetters((t) => t.includes("asia") || t.includes("afrika"));
        if (selected.length === 2) {
          return {
            answer: selected.join(", "),
            explanation: "Dua benua terbesar di dunia secara berurutan adalah Benua Asia (terbesar pertama) dan Benua Afrika (terbesar kedua).",
            category: "GEOGRAFI",
          };
        }
      }
      const selected = matchOptionLetters((t) => t.includes("asia"));
      if (selected.length === 1) {
        const optLetter = selected[0];
        const optText = options.get(optLetter);
        return {
          answer: optText ? `${optLetter}. ${optText}` : optLetter,
          explanation: "Benua terbesar dan terpadat di dunia adalah Benua Asia.",
          category: "GEOGRAFI",
        };
      }
    }
  }

  const organelleTarget = asksForOrganelle(qLower);
  if (!organelleTarget && (qLower.includes("insulin") || qLower.includes("glukagon"))) {
    for (const [l, text] of options.entries()) {
      if (text.toLowerCase().includes("pankreas")) {
        return {
          answer: `${l}. ${text}`,
          explanation: "Hormon insulin dan glukagon diproduksi oleh sel-sel pulau Langerhans pada pankreas.",
          category: "BIOLOGI",
        };
      }
    }
  }

  // 3e. Penandatangan Teks Proklamasi Kemerdekaan Indonesia
  if (qLower.includes("proklamasi") && (qLower.includes("menandatangani") || qLower.includes("penandatangan") || qLower.includes("tanda tangan"))) {
    const selected = matchOptionLetters((t) => t.includes("soekarno") || t.includes("hatta"));
    if (selected.length === 2) {
      return {
        answer: selected.join(", "),
        explanation: "Teks proklamasi kemerdekaan Indonesia ditandatangani oleh Ir. Soekarno dan Drs. Mohammad Hatta atas nama bangsa Indonesia.",
        category: "SEJARAH INDONESIA",
      };
    }
  }

  // 4. BUKAN / Exception organ pernapasan manusia
  if (qLower.includes("organ pernapasan") && isNegated) {
    const selected = matchOptionLetters((t) =>
      t.includes("lambung") || t.includes("ginjal") || t.includes("jantung") || t.includes("hati") || t.includes("usus") || t.includes("pankreas")
    );
    if (selected.length >= 2) {
      return {
        answer: selected.join(", "),
        explanation: "Lambung dan ginjal bukan organ pernapasan (lambung adalah organ pencernaan, ginjal adalah organ ekskresi).",
        category: "BIOLOGI",
      };
    } else if (selected.length === 1) {
      const key = selected[0];
      const optVal = options.get(key) || "";
      return {
        answer: `${key}. ${optVal}`,
        explanation: `${optVal} bukan merupakan organ pernapasan, melainkan organ sistem pencernaan/ekskresi.`,
        category: "BIOLOGI",
      };
    }
  }

  // 4a. Mamalia bertelur (Monotremata / Ovipar)
  if (qLower.includes("mamalia") && (qLower.includes("bertelur") || qLower.includes("monotremata") || qLower.includes("ovipar"))) {
    const selected = matchOptionLetters((t) => t.includes("platipus") || t.includes("platypus") || t.includes("ekidna") || t.includes("echidna"));
    if (selected.length === 1) {
      const key = selected[0];
      const optVal = (options.get(key) || "").trim();
      return {
        answer: `${key}. ${optVal}`,
        explanation: `${optVal} adalah mamalia dari ordo Monotremata yang berkembang biak dengan cara bertelur (ovipar).`,
        category: "BIOLOGI",
      };
    }
  }

  // 4b. Mamalia (with Negation: Yang TIDAK termasuk mamalia / BUKAN mamalia)
  if (qLower.includes("mamalia")) {
    const isMammal = (t: string): boolean => {
      const lower = t.toLowerCase();
      return (
        lower.includes("kucing") ||
        lower.includes("anjing") ||
        lower.includes("paus") ||
        lower.includes("lumba") ||
        lower.includes("sapi") ||
        lower.includes("kambing") ||
        lower.includes("kuda") ||
        lower.includes("gajah") ||
        lower.includes("harimau") ||
        lower.includes("singa") ||
        lower.includes("monyet") ||
        lower.includes("kelinci") ||
        lower.includes("tikus") ||
        lower.includes("kelelawar") ||
        lower.includes("platipus") ||
        lower.includes("ekidna")
      );
    };

    if (isNegated) {
      const nonMammalTarget = (t: string) => {
        const lower = t.toLowerCase();
        return (
          lower.includes("hiu") ||
          lower.includes("ikan") ||
          lower.includes("burung") ||
          lower.includes("unggas") ||
          lower.includes("ayam") ||
          lower.includes("bebek") ||
          lower.includes("buaya") ||
          lower.includes("ular") ||
          lower.includes("reptil") ||
          lower.includes("katak") ||
          lower.includes("amfibi") ||
          lower.includes("serangga")
        );
      };

      const selected = matchOptionLetters((t) => !isMammal(t));
      if (selected.length === 1) {
        const key = selected[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: `${optVal} bukan termasuk hewan mamalia.`,
          category: "BIOLOGI",
        };
      } else if (selected.length >= 2) {
        // Enforce single-choice contract: NEVER return multiple letters if choiceType is SINGLE_CHOICE
        if (choiceType === "SINGLE_CHOICE" || requestedCardinality === 1) {
          const explicitNonMammals = matchOptionLetters(nonMammalTarget);
          if (explicitNonMammals.length === 1) {
            const key = explicitNonMammals[0];
            const optVal = (options.get(key) || "").trim();
            return {
              answer: `${key}. ${optVal}`,
              explanation: `${optVal} bukan merupakan hewan mamalia, sedangkan pilihan lainnya adalah mamalia.`,
              category: "BIOLOGI",
            };
          }
          return null; // Ambiguous under local rules, delegate to semantic engine
        }
        return {
          answer: selected.join(", "),
          explanation: "Pilihan tersebut bukan termasuk hewan mamalia.",
          category: "BIOLOGI",
        };
      }
    } else {
      const selected = matchOptionLetters((t) => isMammal(t));
      if (selected.length === 1) {
        const key = selected[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: `${optVal} adalah hewan mamalia.`,
          category: "BIOLOGI",
        };
      } else if (selected.length >= 2) {
        if (choiceType === "SINGLE_CHOICE" || requestedCardinality === 1) {
          return null; // Single-choice question cannot have multiple letters joined
        }
        return {
          answer: selected.join(", "),
          explanation: "Pilihan tersebut merupakan hewan mamalia.",
          category: "BIOLOGI",
        };
      }
    }
  }

  // 5. Bilangan genap
  if (qLower.includes("bilangan genap")) {
    const isEven = (val: number) => Math.abs(val) % 2 === 0;
    if (isNegated) {
      const selected = matchOptionLetters((t) => {
        const numMatch = t.match(/-?\d+/);
        if (!numMatch) return false;
        return !isEven(parseInt(numMatch[0], 10));
      });
      if (selected.length === 1) {
        const key = selected[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: `${optVal} bukan bilangan genap karena bernilai ganjil.`,
          category: "MATEMATIKA",
        };
      } else if (selected.length >= 2) {
        return {
          answer: selected.join(", "),
          explanation: "Pilihan tersebut bukan bilangan genap.",
          category: "MATEMATIKA",
        };
      }
    } else {
      const selected = matchOptionLetters((t) => {
        const numMatch = t.match(/-?\d+/);
        if (!numMatch) return false;
        return isEven(parseInt(numMatch[0], 10));
      });
      if (selected.length >= 2) {
        return {
          answer: selected.join(", "),
          explanation: "Bilangan genap adalah bilangan bulat yang habis dibagi 2 (sisa bagi 0).",
          category: "MATEMATIKA",
        };
      } else if (selected.length === 1) {
        const key = selected[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: `${optVal} adalah bilangan genap.`,
          category: "MATEMATIKA",
        };
      }
    }
  }

  // 6. Bilangan ganjil
  if (qLower.includes("bilangan ganjil")) {
    const isOdd = (val: number) => Math.abs(val) % 2 !== 0;
    if (isNegated) {
      const selected = matchOptionLetters((t) => {
        const numMatch = t.match(/-?\d+/);
        if (!numMatch) return false;
        return !isOdd(parseInt(numMatch[0], 10));
      });
      if (selected.length === 1) {
        const key = selected[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: `${optVal} bukan bilangan ganjil karena bernilai genap.`,
          category: "MATEMATIKA",
        };
      } else if (selected.length >= 2) {
        return {
          answer: selected.join(", "),
          explanation: "Pilihan tersebut bukan bilangan ganjil.",
          category: "MATEMATIKA",
        };
      }
    } else {
      const selected = matchOptionLetters((t) => {
        const numMatch = t.match(/-?\d+/);
        if (!numMatch) return false;
        return isOdd(parseInt(numMatch[0], 10));
      });
      if (selected.length >= 2) {
        return {
          answer: selected.join(", "),
          explanation: "Bilangan ganjil adalah bilangan bulat yang tidak habis dibagi 2.",
          category: "MATEMATIKA",
        };
      } else if (selected.length === 1) {
        const key = selected[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: `${optVal} adalah bilangan ganjil.`,
          category: "MATEMATIKA",
        };
      }
    }
  }

  // 7. Bilangan prima (with Negation Support: TIDAK / BUKAN / KECUALI / SELAIN)
  if (qLower.includes("bilangan prima")) {
    const isPrime = (n: number): boolean => {
      if (n < 2) return false;
      for (let i = 2; i * i <= n; i++) {
        if (n % i === 0) return false;
      }
      return true;
    };
    if (isNegated) {
      const nonPrimes = matchOptionLetters((t) => {
        const numMatch = t.match(/-?\d+/);
        if (!numMatch) return false;
        return !isPrime(parseInt(numMatch[0], 10));
      });
      if (nonPrimes.length === 1) {
        const key = nonPrimes[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: `${optVal} bukan bilangan prima karena memiliki faktor pembagi selain 1 dan dirinya sendiri.`,
          category: "MATEMATIKA",
        };
      } else if (nonPrimes.length >= 2) {
        return {
          answer: nonPrimes.join(", "),
          explanation: "Pilihan tersebut bukan merupakan bilangan prima.",
          category: "MATEMATIKA",
        };
      }
    } else {
      const selected = matchOptionLetters((t) => {
        const numMatch = t.match(/-?\d+/);
        if (!numMatch) return false;
        return isPrime(parseInt(numMatch[0], 10));
      });
      if (selected.length >= 2) {
        return {
          answer: selected.join(", "),
          explanation: "Bilangan prima adalah bilangan asli lebih besar dari 1 yang hanya memiliki dua faktor pembagi positif, yaitu 1 dan dirinya sendiri.",
          category: "MATEMATIKA",
        };
      } else if (selected.length === 1) {
        const key = selected[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: `${optVal} adalah bilangan prima.`,
          category: "MATEMATIKA",
        };
      }
    }
  }

  // 8. Sudut lurus besarnya (Single Choice PG)
  if (qLower.includes("sudut lurus")) {
    for (const [l, text] of options.entries()) {
      if (text.includes("180")) {
        return {
          answer: `${l}. ${text}`,
          explanation: "Besar sudut lurus adalah 180 derajat (180°).",
          category: "MATEMATIKA",
        };
      }
    }
  }

  // 9. Sudut siku-siku (Single Choice PG)
  if (qLower.includes("sudut siku")) {
    for (const [l, text] of options.entries()) {
      if (text.includes("90") && !text.includes("180") && !text.includes("270") && !text.includes("360")) {
        return {
          answer: `${l}. ${text}`,
          explanation: "Besar sudut siku-siku adalah 90 derajat (90°).",
          category: "MATEMATIKA",
        };
      }
    }
  }

  // 10. Sudut satu putaran penuh
  if (qLower.includes("putaran penuh") || qLower.includes("satu putaran")) {
    for (const [l, text] of options.entries()) {
      if (text.includes("360")) {
        return {
          answer: `${l}. ${text}`,
          explanation: "Besar sudut satu putaran penuh adalah 360 derajat (360°).",
          category: "MATEMATIKA",
        };
      }
    }
  }

  // 11. Warna primer (Merah, Kuning, Biru)
  if (qLower.includes("warna primer")) {
    const isPrimaryColor = (t: string) => t.includes("merah") || t.includes("biru") || t.includes("kuning");
    if (isNegated) {
      const nonPrimary = matchOptionLetters((t) => !isPrimaryColor(t));
      if (nonPrimary.length === 1) {
        const letter = nonPrimary[0];
        const optText = (options.get(letter) || "").trim();
        return {
          answer: `${letter}. ${optText}`,
          explanation: `${optText} bukan warna primer (warna primer adalah merah, kuning, dan biru).`,
          category: "SENI & PENGETAHUAN UMUM",
        };
      } else if (nonPrimary.length >= 2) {
        return {
          answer: nonPrimary.join(", "),
          explanation: "Pilihan tersebut bukan merupakan warna primer.",
          category: "SENI & PENGETAHUAN UMUM",
        };
      }
    } else {
      const selected = matchOptionLetters(isPrimaryColor);
      if (selected.length >= 2) {
        return {
          answer: selected.join(", "),
          explanation: "Warna primer adalah merah, biru, dan kuning.",
          category: "SENI & PENGETAHUAN UMUM",
        };
      } else if (selected.length === 1) {
        const letter = selected[0];
        const optText = (options.get(letter) || "").trim();
        return {
          answer: `${letter}. ${optText}`,
          explanation: `Warna primer dalam pilihan yang diberikan adalah ${optText} (warna primer terdiri dari merah, biru, dan kuning).`,
          category: "SENI & PENGETAHUAN UMUM",
        };
      }
    }
  }

  // 12. Unsur kimia berwujud gas pada suhu kamar (Oksigen, Nitrogen, Hidrogen, Helium, dll.)
  if (qLower.includes("berwujud gas") || (qLower.includes("gas") && qLower.includes("suhu kamar"))) {
    const selected = matchOptionLetters((t) =>
      t.includes("oksigen") || t.includes("nitrogen") || t.includes("hidrogen") || t.includes("helium") || t.includes("argon") || t.includes("klorin") || t.includes("fluorin")
    );
    if (selected.length >= 2) {
      return {
        answer: selected.join(", "),
        explanation: "Oksigen dan nitrogen berwujud gas pada suhu kamar (25°C), sedangkan besi dan emas berwujud padat.",
        category: "KIMIA",
      };
    }
  }

  // 13. Hewan mamalia (Fallback / Secondary)
  if (qLower.includes("mamalia")) {
    const isMammalText = (t: string) => {
      const lower = t.toLowerCase();
      return (
        lower.includes("paus") ||
        lower.includes("kucing") ||
        lower.includes("anjing") ||
        lower.includes("sapi") ||
        lower.includes("kambing") ||
        lower.includes("kuda") ||
        lower.includes("lumba") ||
        lower.includes("kelelawar") ||
        lower.includes("platipus")
      );
    };

    if (isNegated) {
      const nonMammals = matchOptionLetters((t) => !isMammalText(t));
      if (nonMammals.length === 1) {
        const key = nonMammals[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: `${optVal} bukan merupakan hewan mamalia (melainkan reptil/burung/ikan/amfibi), sedangkan pilihan lainnya adalah mamalia.`,
          category: "BIOLOGI",
        };
      } else if (nonMammals.length >= 2) {
        if (choiceType === "SINGLE_CHOICE" || requestedCardinality === 1) {
          const explicitNonMammals = matchOptionLetters((t) => {
            const l = t.toLowerCase();
            return l.includes("hiu") || l.includes("ikan") || l.includes("buaya") || l.includes("burung") || l.includes("ular");
          });
          if (explicitNonMammals.length === 1) {
            const key = explicitNonMammals[0];
            const optVal = (options.get(key) || "").trim();
            return {
              answer: `${key}. ${optVal}`,
              explanation: `${optVal} bukan merupakan hewan mamalia, sedangkan pilihan lainnya adalah mamalia.`,
              category: "BIOLOGI",
            };
          }
          return null;
        }
        return {
          answer: nonMammals.join(", "),
          explanation: "Pilihan tersebut bukan merupakan hewan mamalia.",
          category: "BIOLOGI",
        };
      }
    } else {
      const selected = matchOptionLetters(isMammalText);
      if (selected.length === 1) {
        const key = selected[0];
        const optVal = (options.get(key) || "").trim();
        return {
          answer: `${key}. ${optVal}`,
          explanation: `${optVal} adalah hewan mamalia.`,
          category: "BIOLOGI",
        };
      } else if (selected.length >= 2) {
        if (choiceType === "SINGLE_CHOICE" || requestedCardinality === 1) {
          return null;
        }
        return {
          answer: selected.join(", "),
          explanation: "Paus dan kucing adalah hewan mamalia, sedangkan buaya adalah reptil dan elang adalah burung.",
          category: "BIOLOGI",
        };
      }
    }
  }

  // 14. Organ ekskresi / menyaring darah
  if (!organelleTarget && (qLower.includes("ekskresi") || /\borgan\b/.test(qLower)) && (qLower.includes("saring") || qLower.includes("darah"))) {
    for (const [l, text] of options.entries()) {
      if (text.toLowerCase().includes("ginjal")) {
        return {
          answer: `${l}. ${text}`,
          explanation: "Organ ekskresi manusia yang berfungsi menyaring darah dan memproduksi urine adalah ginjal.",
          category: "BIOLOGI",
        };
      }
    }
  }

  // 15. Warna sekunder
  if (qLower.includes("warna sekunder")) {
    const isSec = (t: string) => t.includes("hijau") || t.includes("ungu") || t.includes("jingga") || t.includes("oranye");
    if (isNegated) {
      const selected = matchOptionLetters((t) => !isSec(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} bukan merupakan warna sekunder (melainkan warna primer).`,
          category: "SENI & PENGETAHUAN UMUM",
        };
      }
    }
  }

  // 16. Unsur kimia vs senyawa / campuran
  if (qLower.includes("unsur kimia") || (qLower.includes("unsur") && !qLower.includes("intrinsik"))) {
    if (isNegated) {
      const selected = matchOptionLetters((t) => /\b(?:air|garam|gula|udara)\b/i.test(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} adalah senyawa kimia (H2O), bukan unsur tunggal.`,
          category: "KIMIA",
        };
      }
    }
  }

  // 17. Planet dalam (terestrial) vs planet luar
  if (qLower.includes("planet dalam") || qLower.includes("terestrial")) {
    const isDalam = (t: string) => t.includes("merkurius") || t.includes("venus") || t.includes("bumi") || t.includes("mars");
    if (isNegated) {
      const selected = matchOptionLetters((t) => !isDalam(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} adalah planet luar (gas raksasa), bukan planet dalam.`,
          category: "ASTRONOMI",
        };
      } else if (selected.length >= 2 && choiceType === "MULTIPLE_CHOICE") {
        return {
          answer: selected.join(", "),
          explanation: "Pilihan tersebut adalah planet luar, bukan planet dalam/terestrial.",
          category: "ASTRONOMI",
        };
      }
    } else {
      const selected = matchOptionLetters((t) => isDalam(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} adalah planet dalam (terestrial).`,
          category: "ASTRONOMI",
        };
      } else if (selected.length >= 2 && choiceType === "MULTIPLE_CHOICE") {
        return {
          answer: selected.join(", "),
          explanation: "Planet dalam (terestrial) adalah Merkurius, Venus, Bumi, dan Mars.",
          category: "ASTRONOMI",
        };
      }
    }
  }

  // 18. Candi Buddha di Indonesia
  if (qLower.includes("candi buddha") || (qLower.includes("candi") && qLower.includes("buddha"))) {
    if (isNegated) {
      const selected = matchOptionLetters((t) => t.includes("prambanan") || t.includes("penataran") || t.includes("dieng") || t.includes("gedongsongo"));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} adalah candi bercorak Hindu, sedangkan Borobudur, Mendut, dan Sewu adalah candi Buddha.`,
          category: "SEJARAH INDONESIA",
        };
      }
    }
  }

  // 19. Anggota ASEAN
  if (qLower.includes("asean")) {
    const isAsean = (t: string) =>
      t.includes("indonesia") || t.includes("malaysia") || t.includes("singapura") ||
      t.includes("thailand") || t.includes("filipina") || t.includes("brunei") ||
      t.includes("vietnam") || t.includes("laos") || t.includes("myanmar") ||
      t.includes("kamboja") || t.includes("timor leste");
    if (isNegated) {
      const selected = matchOptionLetters((t) => !isAsean(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} bukan merupakan anggota ASEAN.`,
          category: "PENGETAHUAN UMUM",
        };
      }
    }
  }

  // 20. Gas paling melimpah di atmosfer bumi
  if ((qLower.includes("gas") || qLower.includes("atmosfer")) && (qLower.includes("melimpah") || qLower.includes("terbanyak"))) {
    for (const [l, text] of options.entries()) {
      if (text.toLowerCase().includes("nitrogen")) {
        return {
          answer: `${l}. ${text}`,
          explanation: "Gas yang paling melimpah di atmosfer bumi adalah Nitrogen (~78%).",
          category: "GEOGRAFI & SAINS",
        };
      }
    }
  }

  // 21. Negara kepulauan terbesar
  if (qLower.includes("kepulauan terbesar")) {
    for (const [l, text] of options.entries()) {
      if (text.toLowerCase().includes("indonesia")) {
        return {
          answer: `${l}. ${text}`,
          explanation: "Indonesia adalah negara kepulauan terbesar di dunia dengan lebih dari 17.000 pulau.",
          category: "GEOGRAFI",
        };
      }
    }
  }

  // 22. Ibukota Thailand
  if (qLower.includes("ibukota") && qLower.includes("thailand")) {
    for (const [l, text] of options.entries()) {
      if (text.toLowerCase().includes("bangkok")) {
        return {
          answer: `${l}. ${text}`,
          explanation: "Ibukota negara Thailand adalah Bangkok.",
          category: "PENGETAHUAN UMUM",
        };
      }
    }
  }

  // 23. Benua yang TIDAK dilalui garis khatulistiwa
  if (qLower.includes("khatulistiwa") || qLower.includes("ekuator")) {
    const isEquatorContinent = (t: string) => t.includes("asia") || t.includes("afrika") || t.includes("amerika selatan");
    if (isNegated) {
      const selected = matchOptionLetters((t) => !isEquatorContinent(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `Garis khatulistiwa melintasi benua Asia, Afrika, dan Amerika Selatan. Benua yang tidak dilalui khatulistiwa adalah ${val}.`,
          category: "GEOGRAFI",
        };
      }
    }
  }

  // 24. Negara di benua Eropa
  if (qLower.includes("benua eropa") || (qLower.includes("benua") && qLower.includes("eropa"))) {
    const isEuropeCountry = (t: string) =>
      t.includes("spanyol") || t.includes("jerman") || t.includes("italia") ||
      t.includes("prancis") || t.includes("inggris") || t.includes("belanda") ||
      t.includes("portugal") || t.includes("rusia") || t.includes("polandia");
    if (isNegated) {
      const selected = matchOptionLetters((t) => !isEuropeCountry(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} bukan merupakan negara di benua Eropa.`,
          category: "GEOGRAFI",
        };
      }
    }
  }

  // 23. Negara yang beribukota di Canberra
  if (qLower.includes("canberra") && (qLower.includes("negara") || qLower.includes("ibukota"))) {
    for (const [l, text] of options.entries()) {
      if (text.toLowerCase().includes("australia")) {
        return {
          answer: `${l}. ${text}`,
          explanation: "Canberra adalah ibukota negara Australia.",
          category: "PENGETAHUAN UMUM",
        };
      }
    }
  }

  // 24. Unggas / Burung
  if (asksMembership(stemLower, "(?:unggas|burung)")) {
    const isUnggas = (t: string) => {
      const lower = t.toLowerCase();
      return (
        lower.includes("ayam") ||
        lower.includes("bebek") ||
        lower.includes("angsa") ||
        lower.includes("burung") ||
        lower.includes("merpati") ||
        lower.includes("elang") ||
        lower.includes("kalkun")
      );
    };
    if (isNegated) {
      const selected = matchOptionLetters((t) => !isUnggas(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} bukan termasuk kelompok unggas.`,
          category: "BIOLOGI",
        };
      } else if (selected.length >= 2) {
        if (choiceType === "SINGLE_CHOICE" || requestedCardinality === 1) {
          return null;
        }
        return {
          answer: selected.join(", "),
          explanation: "Pilihan tersebut bukan termasuk kelompok unggas.",
          category: "BIOLOGI",
        };
      }
    } else {
      const selected = matchOptionLetters((t) => isUnggas(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} adalah kelompok unggas.`,
          category: "BIOLOGI",
        };
      } else if (selected.length >= 2) {
        if (choiceType === "SINGLE_CHOICE" || requestedCardinality === 1) {
          return null;
        }
        return {
          answer: selected.join(", "),
          explanation: "Pilihan tersebut merupakan kelompok unggas.",
          category: "BIOLOGI",
        };
      }
    }
  }

  // 25. Pulau di Indonesia
  if (qLower.includes("pulau") && qLower.includes("indonesia")) {
    const isIndoIsland = (t: string) => {
      const lower = t.toLowerCase();
      return (
        lower.includes("jawa") ||
        lower.includes("sumatra") ||
        lower.includes("sumatera") ||
        lower.includes("kalimantan") ||
        lower.includes("sulawesi") ||
        lower.includes("papua") ||
        lower.includes("bali") ||
        lower.includes("lombok") ||
        lower.includes("madura")
      );
    };
    if (isNegated) {
      const selected = matchOptionLetters((t) => !isIndoIsland(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} bukan merupakan pulau di wilayah Indonesia.`,
          category: "GEOGRAFI",
        };
      } else if (selected.length >= 2) {
        if (choiceType === "SINGLE_CHOICE" || requestedCardinality === 1) {
          return null;
        }
        return {
          answer: selected.join(", "),
          explanation: "Pilihan tersebut bukan merupakan pulau di wilayah Indonesia.",
          category: "GEOGRAFI",
        };
      }
    }
  }

  // 26. Planet di Tata Surya
  if (
    (asksMembership(stemLower, "planet") || qLower.includes("planet merah")) &&
    !qLower.includes("terbesar") &&
    !qLower.includes("terkecil") &&
    !qLower.includes("terdekat") &&
    !qLower.includes("terjauh") &&
    !qLower.includes("terpanas") &&
    !qLower.includes("terdingin") &&
    !qLower.includes("terestrial") &&
    !qLower.includes("planet dalam") &&
    !qLower.includes("planet luar") &&
    !qLower.includes("jovian") &&
    !qLower.includes("berbatu") &&
    !qLower.includes("raksasa gas") &&
    !qLower.includes("cincin")
  ) {
    if (qLower.includes("merah")) {
      for (const [k, v] of options.entries()) {
        if (v.trim().toLowerCase().replace(/^planet\s+/, "") === "mars") {
          return {
            answer: `${k}. ${v}`,
            explanation: "Planet Mars sering dijuluki Planet Merah karena kandungan besi(III) oksida di permukaannya.",
            category: "ASTRONOMI",
          };
        }
      }
    }

    const isPlanet = (t: string) => {
      const lower = t.toLowerCase();
      return (
        lower.includes("merkurius") ||
        lower.includes("mercury") ||
        lower.includes("venus") ||
        lower.includes("bumi") ||
        lower.includes("earth") ||
        lower.includes("mars") ||
        lower.includes("jupiter") ||
        lower.includes("saturnus") ||
        lower.includes("saturn") ||
        lower.includes("uranus") ||
        lower.includes("neptunus") ||
        lower.includes("neptune")
      );
    };
    if (isNegated) {
      const selected = matchOptionLetters((t) => !isPlanet(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} bukan merupakan planet di tata surya.`,
          category: "ASTRONOMI",
        };
      } else if (selected.length >= 2) {
        if (choiceType === "SINGLE_CHOICE" || requestedCardinality === 1) {
          return null;
        }
        return {
          answer: selected.join(", "),
          explanation: "Pilihan tersebut bukan merupakan planet di tata surya.",
          category: "ASTRONOMI",
        };
      }
    } else {
      const selected = matchOptionLetters((t) => isPlanet(t));
      if (selected.length === 1) {
        const k = selected[0];
        const val = (options.get(k) || "").trim();
        return {
          answer: `${k}. ${val}`,
          explanation: `${val} adalah planet di tata surya.`,
          category: "ASTRONOMI",
        };
      } else if (selected.length >= 2) {
        if (choiceType === "SINGLE_CHOICE" || requestedCardinality === 1) {
          return null;
        }
        return {
          answer: selected.join(", "),
          explanation: "Pilihan tersebut merupakan planet di tata surya.",
          category: "ASTRONOMI",
        };
      }
    }
  }

  // Kategori umum lain: bank yang sama dengan eliminasi negasi offline di browser.
  if (choiceType === "MULTIPLE_CHOICE") return null;
  return solveLetteredCategoryNegation(extractMultipleChoice(question).cleanQuestion, Object.fromEntries(options));
}

/**
 * Extracts multiple choice option letters (A through H) from an answer string.
 * Enforces strict boundaries so letters inside words (e.g. 'd' in 'Thailand') are NEVER treated as options.
 */
export function ekstrak_huruf_multiple(
  rawAnswer: string | null | undefined,
  options?: Map<string, string>
): string[] {
  if (!rawAnswer) return [];
  const cleanAns = rawAnswer.trim();
  if (cleanAns.length === 0) return [];

  const foundLetters: string[] = [];

  const addLetter = (letter: string) => {
    const upper = letter.toUpperCase();
    if (/^[A-H]$/.test(upper)) {
      if (!options || options.size === 0 || options.has(upper)) {
        if (!foundLetters.includes(upper)) {
          foundLetters.push(upper);
        }
      }
    }
  };

  // 0. Satu pilihan disalin utuh: "B. Kuat arus – ampere (A)" adalah B, bukan A.
  const whole = cleanAns.match(/^([A-H])[.):]\s*(.+)$/is);
  const wholeText = whole ? options?.get(whole[1].toUpperCase()) : undefined;
  if (whole && wholeText !== undefined && wholeText.trim().toLowerCase() === whole[2].trim().toLowerCase()) {
    return [whole[1].toUpperCase()];
  }

  // Dimulai dengan huruf pilihan dan tidak ada "X. teks" lain: satu jawaban,
  // walaupun isinya memuat "(c - a)", "(A)", atau "240 C.".
  if (whole && !/(?:^|[\s,;&/|])[A-H]\s*[.):]\s+\S/i.test(whole[2]) && !/(?:^|[,;&/|]|\bdan\b)\s*[A-H]\s*(?:[,;&/|]|$)/i.test(whole[2])) {
    const only = whole[1].toUpperCase();
    return !options || options.size === 0 || options.has(only) ? [only] : [];
  }

  // 1. Explicit option patterns: e.g. "A. Kucing, B. Paus" or "A) ... B) ..."
  // Boundary: Must be preceded by start of string, whitespace, or punctuation, NOT a word character.
  const explicitMatches = cleanAns.matchAll(/(?:^|[^a-zA-Z0-9])([A-H])\s*[\.\):\-]\s*([^\,\;\n]*)/gi);
  let hasExplicit = false;
  for (const m of explicitMatches) {
    addLetter(m[1]);
    hasExplicit = true;
  }
  if (hasExplicit && foundLetters.length > 0) {
    return foundLetters;
  }

  // 2. Pure letter lists: e.g. "A, C", "A, C, E", "A dan C", "A/C", "A & C"
  const tokens = cleanAns.split(/[\,\;\/\|\&\n]|\s+(?:dan|and)\s+/i);
  let allTokensAreLetters = true;
  const tokenLetters: string[] = [];

  for (const rawTok of tokens) {
    const tok = rawTok.trim();
    if (!tok) continue;
    // Strict letter token: exactly single letter A-H, optionally followed by dot or closing paren
    const m = tok.match(/^([A-H])(?:\.|\))?$/i);
    if (m) {
      tokenLetters.push(m[1].toUpperCase());
    } else {
      allTokensAreLetters = false;
      break;
    }
  }

  if (allTokensAreLetters && tokenLetters.length > 0) {
    for (const l of tokenLetters) {
      addLetter(l);
    }
    if (foundLetters.length > 0) {
      return foundLetters;
    }
  }

  // 3. Match against options text if options map is provided
  // E.g. answer is "Paru-paru dan Hidung" or "Indonesia, Thailand"
  if (options && options.size > 0) {
    for (const [letter, text] of options.entries()) {
      if (!text || text.trim().length === 0) continue;
      const optTextLower = text.trim().toLowerCase();
      const ansLower = cleanAns.toLowerCase();

      if (optTextLower.length >= 2) {
        const escaped = optTextLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(`(?:^|[^a-zA-Z0-9])${escaped}(?:[^a-zA-Z0-9]|$)`, "i");
        if (regex.test(ansLower)) {
          addLetter(letter);
        }
      }
    }
    if (foundLetters.length > 0) {
      return foundLetters;
    }
  }

  // 4. Fallback for single isolated letter: e.g. "A" or "B."
  const singleMatch = cleanAns.match(/^([A-H])(?:\.|\))?$/i);
  if (singleMatch) {
    addLetter(singleMatch[1]);
  }

  return foundLetters;
}

/**
 * Formats multiple choice letters into final output string.
 * OUTPUT FORMAT LOCK:
 * - Multiple options (>= 2): "A, C" or "A, C, E" (never "A. Paru-paru, C. Hidung", never "Jawaban: A, C")
 * - Single option: preserves option text if available, e.g. "C. Buaya"
 */
export function format_pg_multiple(letters: string[], options?: Map<string, string>): string {
  if (!letters || letters.length === 0) return "";
  const unique = Array.from(new Set(letters)).sort();
  if (unique.length >= 2) {
    return unique.join(", ");
  }
  const single = unique[0];
  if (options && options.has(single)) {
    return `${single}. ${options.get(single)}`;
  }
  return single;
}

/**
 * Validates whether multiple choice letters satisfy requested cardinality.
 */
export function validasi_pg_multiple(letters: string[], requestedCardinality?: number | null): boolean {
  if (!letters || letters.length === 0) return false;
  if (requestedCardinality !== undefined && requestedCardinality !== null) {
    return letters.length === requestedCardinality;
  }
  return true;
}

/**
 * Checks if an answer is potentially partial or incomplete for a multiple answer question.
 */
export function jawaban_kemungkinan_tidak_lengkap(
  question: string,
  currentAnswer: string,
  options: Map<string, string>
): boolean {
  if (!question || !currentAnswer || !options || options.size < 2) {
    return false;
  }

  const requested = extractRequestedCardinality(question);
  const currentLetters = ekstrak_huruf_multiple(currentAnswer, options);

  // If exact cardinality is requested and current answer doesn't match
  if (requested !== null) {
    return currentLetters.length !== requested;
  }

  // If question is multiple-answer and current answer only has 0 or 1 option
  if (deteksi_multiple_question(question)) {
    if (currentLetters.length <= 1) {
      return true;
    }
  }

  return false;
}

/**
 * Normalizes multiple choice answers into consistent, compliant formatting:
 * - Single: "B. Paus"
 * - Multi: "A, C" or "A, C, E" (OUTPUT FORMAT LOCK)
 * - Enforces cardinality if requested (e.g. TEPAT DUA, TEPAT 2)
 * - Resolves raw letters ("B" -> "B. Paus") or raw texts ("Paus" -> "B. Paus")
 */
export function normalizeMultipleChoiceAnswer(rawAnswer: string, question: string): string {
  if (!rawAnswer) return "";
  const cleanAns = rawAnswer.trim();
  const options = parseOptionsFromQuestion(question);

  // If no options exist in the question, strip any accidental spurious choice prefix (e.g. "H. Asam sulfat") unless it looks like person initials/honorific
  if (options.size < 2) {
    const spuriousPrefix = cleanAns.match(/^([A-H])\.\s+(.+)$/i);
    if (
      spuriousPrefix &&
      !/^[A-Z]\.\s*[A-Z]\./.test(cleanAns) &&
      !/\b(?:siapa|siapakah|tokoh|ilmuwan|penemu|penulis|pengarang|presiden|wapres|pahlawan|raja|sultan|komposer|pelukis|seniman)\b/i.test(
        question
      )
    ) {
      return spuriousPrefix[2].trim();
    }
    return cleanAns;
  }

  const requestedCardinality = extractRequestedCardinality(question);
  const isMulti = deteksi_multiple_question(question, options);
  let selectedLetters = ekstrak_huruf_multiple(cleanAns, options);

  // If options were successfully identified
  if (selectedLetters.length > 0) {
    // SINGLE-CHOICE CONTRACT GUARD:
    // If question does NOT request multiple answers and is not a multi-question category,
    // NEVER allow multiple options to be returned together!
    if (!isMulti && (!requestedCardinality || requestedCardinality === 1)) {
      if (selectedLetters.length > 1) {
        selectedLetters = [selectedLetters[0]];
      }
    } else if (requestedCardinality && selectedLetters.length > requestedCardinality) {
      selectedLetters = selectedLetters.slice(0, requestedCardinality);
    }
    return format_pg_multiple(selectedLetters, options);
  }

  // If answer already starts with letter, normalize prefix and ensure no duplicate letter/text
  const cleanMatch = cleanAns.match(/^([A-H])\s*[\.\):\-]\s*(.+)$/i);
  if (cleanMatch) {
    const letter = cleanMatch[1].toUpperCase();
    const optText = options.get(letter) || cleanMatch[2].trim();
    return `${letter}. ${optText}`;
  }

  return cleanAns;
}

/**
 * Checks if an answer indicates genuine uncertainty or missing response.
 * NEVER classifies legitimate answers such as "5/8", "A/B", "Indonesia atau Malaysia" as uncertain!
 */
export function isGenuineUncertainty(answer: string | null | undefined): boolean {
  if (!answer) return true;
  const s = answer.trim().toLowerCase();
  if (s.length === 0) return true;

  // Legitimate mathematical fractions or alternatives
  if (/^\d+\/\d+$/.test(s)) return false; // e.g. "5/8"
  if (/^[a-e]\/[a-e]$/i.test(s)) return false; // e.g. "A/B"
  if (s.includes(" atau ") && !s.includes("tidak pasti") && !s.includes("tidak dapat")) {
    // e.g. "Indonesia atau Malaysia"
    return false;
  }

  // Genuine uncertainty keywords
  if (
    s === "tidak pasti" ||
    s === "image tidak jelas" ||
    s.includes("tidak cukup informasi") ||
    s.includes("tidak dapat ditentukan") ||
    s.includes("tidak dapat dipastikan") ||
    s.includes("belum dapat dipastikan") ||
    s.includes("jawaban tidak ditemukan") ||
    s === "empty"
  ) {
    return true;
  }

  return false;
}

/**
 * Sanitizes final quiz answer.
 * If genuinely uncertain, returns empty string "" internally.
 * Never returns fake answers or "AI TIDAK MEMBERIKAN JAWABAN".
 */
export function sanitizeFinalAnswer(answer: string | null | undefined): string {
  if (isGenuineUncertainty(answer)) {
    return "";
  }
  return (answer || "").trim();
}

/**
 * Normalizes common Indonesian conversational abbreviations and linguistic noise
 * strictly outside of quotes, challenge targets, reverse text, or mathematical expressions.
 */
export function normalizeQuizLinguisticNoise(text: string): string {
  if (!text || typeof text !== "string") return "";

  // 1. Never alter text if it contains explicit math operators with digits
  if (/[\+\-\*\/×÷=\^]/.test(text) && /\d/.test(text)) {
    return text;
  }

  // 2. Protect quoted substrings (e.g. “selamat pagi”, "halo") so challenge targets are untouched
  const quotes: string[] = [];
  const placeholderText = text.replace(/([“"'][^“”"']*?[”"'])/g, (match) => {
    quotes.push(match);
    return `__QUOTE_PLACEHOLDER_${quotes.length - 1}__`;
  });

  let normalized = placeholderText;

  // 3. Normalizes common Indonesian quiz typos & abbreviations
  const substitutions: Array<[RegExp, string]> = [
    [/\bbrp\b/gi, "berapa"],
    [/\bap\b(?=[\s\?\.]|$)/gi, "apa"],
    [/\btelpon\b/gi, "telepon"],
    [/\bindonnesia\b/gi, "indonesia"],
    [/\btrbesar\b/gi, "terbesar"],
    [/\btrkecil\b/gi, "terkecil"],
    [/\bterbnyk\b/gi, "terbanyak"],
    [/\bgmn\b/gi, "bagaimana"],
    [/\bdmn\b/gi, "di mana"],
    [/\bkpn\b/gi, "kapan"],
    [/\bsyp\b/gi, "siapa"],
    [/\bthn\b/gi, "tahun"],
    [/\btgl\b/gi, "tanggal"],
    [/\bjml\b/gi, "jumlah"],
    [/\bjmlh\b/gi, "jumlah"],
    [/\bibukota\b/gi, "ibu kota"],
  ];

  for (const [regex, repl] of substitutions) {
    normalized = normalized.replace(regex, repl);
  }

  // Restore quotes
  normalized = normalized.replace(/__QUOTE_PLACEHOLDER_(\d+)__/g, (_, idxStr) => {
    return quotes[parseInt(idxStr, 10)] || "";
  });

  return normalized;
}

/**
 * Detects Indonesian WH-interrogative uses of "apakah" (e.g. "Unsur kimia apakah yang memiliki simbol W?",
 * "Disebut apakah tumbuhan berbiji satu?", "Apakah yang dimaksud dengan...", "Apakah ibu kota Australia?")
 * vs true Yes/No boolean inquiries ("Apakah paus adalah mamalia?", "Apakah matahari terbit dari timur?").
 */
export function isWhApakahQuery(rawQuestion: string): boolean {
  if (!rawQuestion || typeof rawQuestion !== "string") return false;
  const q = rawQuestion.toLowerCase().trim();
  if (!/\bapakah\b/.test(q)) return false;

  // Explicit true/false/yes-no instruction forces Boolean interpretation
  if (
    /\b(?:jawab\s+ya\s+atau\s+tidak|ya\s+atau\s+tidak|benar\s+atau\s+salah|betul\s+atau\s+salah|true\s+or\s+false)\b/i.test(
      q
    )
  ) {
    return false;
  }

  // Split into sentence/clause segments on punctuation
  const clauses = q
    .split(/[.!?;:,\-\n]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    const match = clause.match(/\bapakah\b/);
    if (!match || match.index === undefined) continue;

    const before = clause.slice(0, match.index).trim();
    const after = clause.slice(match.index + "apakah".length).trim();

    // 1. "... apakah?" or "apakah itu/ini/aku/namanya?" -> WH
    if (!after || /^(?:itu|ini|aku|kamu|dia|mereka|namanya|sebutannya|tersebut|ya)\s*$/i.test(after)) {
      return true;
    }

    // 2. "... apakah yang/yg ..." or "apakah yang/yg ..." -> WH
    if (/^(?:yang|yg)\b/i.test(after)) {
      const strippedRel = after.replace(/\byang\s+(?:adalah|merupakan|sama\s+dengan)\b/gi, "");
      const isRareCopulaClaim =
        !before && /\b(?:adalah|merupakan|sama\s+dengan)\s+[a-z0-9]/i.test(strippedRel);
      if (!isRareCopulaClaim) {
        return true;
      }
    }

    // 3. Verb, preposition, or category noun phrase directly before "apakah"
    if (before) {
      const isPureConnectorOrConditional =
        /^(?:dan|atau|tapi|tetapi|namun|melainkan|lalu|kemudian|lantas|terus|maka|jadi|nah|soalnya|sebab|karena|padahal|sedangkan|sementara|walau|walaupun|meski|meskipun|sebenarnya|sesungguhnya|memang|emangnya|kalau\s+begitu|kira-kira)$/i.test(
          before
        ) ||
        /^(?:jika|kalau|bila|apabila|misal|misalkan|andaikan|seandainya|menurut)\b/i.test(before);

      if (!isPureConnectorOrConditional) {
        if (
          /\b(?:disebut|dinamakan|dijuluki|bernama|dikenal(?:\s+sebagai)?|diistilahkan|termasuk(?:\s+(?:ke\s+dalam|dalam|golongan|kelompok|jenis|kategori|kelas))?|tergolong|berupa|merupakan|adalah|yaitu|yakni|berarti|mengandung|menghasilkan|memiliki|menggunakan|memerlukan|membutuhkan|berfungsi(?:\s+(?:sebagai|untuk))?|berasal\s+dari|terdiri\s+(?:atas|dari)|dari|untuk|dengan|oleh|pada|di|ke|sebagai|menurut|berdasarkan)\s*$/i.test(
            before
          )
        ) {
          return true;
        }

        if (/^(?:pada|di|ke|dari|oleh|untuk|dalam|tentang|mengenai|sebagai|antara)\s+/i.test(before)) {
          return true;
        }

        const classNounBeforeApakah =
          /\b(?:daerah|wilayah|kawasan|tempat|lokasi|kelurahan|bidang|kategori|zaman|periode|olahraga|permainan|masakan|makanan|minuman|bumbu|rempah|sumber|lapisan|kota|negara|provinsi|kabupaten|kecamatan|desa|pulau|benua|gunung|sungai|laut|samudra|samudera|selat|danau|teluk|gurun|lembah|hari|bulan|tahun|tanggal|zaman|era|abad|musim|jenis|macam|bagian|unsur(?:\s+kimia)?|senyawa(?:\s+kimia)?|zat(?:\s+kimia)?|gas(?:\s+mulia|\s+rumah\s+kaca)?|cairan|benda|organ(?:\s+tubuh|\s+pencernaan)?|sistem|alat(?:\s+musik|\s+ukur)?|mesin|bahan|warna|bentuk|hukum|teori|gaya|energi|satuan(?:\s+si|\s+baku)?|rumus(?:\s+kimia)?|bahasa(?:\s+daerah)?|agama|corak|aliran|cabang|ilmu|ilmuwan|mata\s+uang|lagu(?:\s+daerah|\s+kebangsaan|\s+wajib)?|tarian(?:\s+daerah|\s+tradisional)?|tari(?:\s+daerah|\s+tradisional)?|senjata(?:\s+tradisional)?|rumah(?:\s+adat)?|pakaian(?:\s+adat)?|suku(?:\s+bangsa)?|hewan|binatang|fauna|tumbuhan|tanaman|flora|buah|daun|bunga|akar|batang|biji|planet|bintang|peristiwa|kerajaan|kesultanan|dinasti|tokoh|pahlawan|pemimpin|penemu|penulis|pengarang|komponis|presiden|raja|sultan|kaisar|jabatan|organisasi|lembaga|penyakit|vitamin|hormon|enzim|golongan|kelompok|kelas|filum|ordo|famili|genus|spesies|istilah|sebutan|gelar|julukan|proses|reaksi|fenomena|mineral|batuan|logam(?:\s+cair|\s+mulia|\s+alkali)?|non[-\s]?logam|arah|nada|huruf|angka|bilangan|simbol(?:\s+kimia)?|lambang(?:\s+kimia)?|elemen(?:\s+kimia)?|ibu\s*kota|ibukota|[a-z]{3,}nya)(?:\s+(?:kimia|kimiawi|fisika|biologi|matematika|sejarah|geografi|ekonomi|alam|utama|primer|sekunder|dasar|pokok|cair|padat|gas|mulia|alkali|halogen|kuat|lemah|organik|anorganik|daerah|nasional|tradisional|internasional|terbesar|terkecil|terluas|terpanjang|tertinggi|terdalam|tertua|pertama|kedua|ketiga|keempat|kelima|bersejarah|menular|langka))*\s*$/i.test(
            before
          );
        if (classNounBeforeApakah) {
          return true;
        }
      }
    }

    // 4. Clause starts with "apakah <target noun> ..." without a top-level boolean predicate
    if (
      /^(?:nama|arti|makna|definisi|pengertian|kepanjangan|singkatan|akronim|fungsi|manfaat|kegunaan|tujuan|penyebab|faktor|akibat|dampak|perbedaan|persamaan|ciri|sifat|ibu\s*kota|ibukota|lambang|simbol|rumus|satuan|mata\s+uang|bahasa|warna|semboyan|istilah|sebutan|gelar|julukan|jenis|macam|bagian|unsur|senyawa|zat|elemen|materi|produk|komponen|struktur|proses|metode|cara|teknik|syarat|kriteria|tahap|urutan|posisi|peringkat|kecepatan|suhu|tekanan|massa|berat|tinggi|panjang|lebar|jarak|waktu|usia|umur|tanggal|bulan|tahun|hari|zaman|era|organ|sistem|alat|bahan|hukum|teori|gaya|energi|hasil|nilai|volume|luas|keliling|jawaban|kode|nomor|huruf|angka|bilangan|letak|lokasi|asal|penemu|pencipta|pendiri|penulis|pengarang|komponis|pemimpin|penjelajah|ilmuwan|tokoh|pahlawan|pejuang|raja|presiden|judul|lagu|tarian|senjata|rumah|pakaian|suku|agama|kitab|nabi|rasul|aksara|hewan|tumbuhan|penyakit|vitamin|hormon|enzim|mineral|batuan|logam|non[-\s]?logam|gas|cairan|benda|perangkat|planet|bintang|galaksi|negara|kota|pulau|benua|gunung|sungai|danau|selat|samudra|samudera|laut|teluk|lembah|gurun|kerajaan|kesultanan|dinasti|organisasi|lembaga|peristiwa)\b/i.test(
        after
      )
    ) {
      const withoutRelClause = after.replace(/\byang\s+[\s\S]*$/i, "");
      const hasTopLevelBooleanPredicate =
        /\b(?:adalah|merupakan|sama\s+dengan|termasuk|berarti|berupa|pasti|selalu|mungkin|wajib|harus|bisa|dapat|lebih\s+(?:besar|kecil|tinggi|rendah|banyak|sedikit|panjang|pendek)|kurang\s+dari|benar|salah|memiliki|mempunyai|punya|terdiri|terletak|berada|berasal|mengandung|menghasilkan|memerlukan|membutuhkan|menggunakan|bernapas|hidup|tumbuh|mengorbit|mengelilingi|berwarna|berbentuk|berjumlah|berwujud|berfungsi|menyebabkan|mengakibatkan|menunjukkan|mengalami|terjadi|berlangsung|menguap|mendidih|membeku|mencair|menghantarkan|ditemukan|diciptakan|dibuat|digunakan|disebut|dinamakan|dikenal)\b/i.test(
          withoutRelClause
        ) ||
        /\b(?:ini|itu|tersebut)\s+(?:adalah|merupakan|sama\s+dengan|termasuk|berarti|benar|salah)\b/i.test(after);
      if (!hasTopLevelBooleanPredicate) {
        return true;
      }
    }
  }

  return false;
}



// --- Round17: binary-comparison candidate gate ---
// "Antara Argentina dan Kazakhstan, mana yang lebih luas?" must be answered
// with one of the named candidates; a superlative bank default (Rusia) is a
// false positive. Returns the two candidate strings, or null when the
// question is not a binary comparison naming both candidates.
export function extractBinaryComparisonCandidates(question: string): string[] | null {
  const q = String(question || "").trim();
  if (!/\b(?:lebih|paling|ter(?:besar|kecil|luas|panjang|pendek|tinggi|rendah|cepat|lambat|banyak|sedikit|tua|muda|berat|ringan|jauh|dekat|kuat|lemah|panas|dingin|kaya|miskin|padat)|mana(?:kah)?\s+yang)\b/i.test(q)) return null;
  const cleanCand = (x: string) => x.replace(/^(?:negara|kota|gunung|sungai|danau|pulau|benua)\s+/i, "").replace(/[?.!,;:]+$/g, "").trim();
  let m = q.match(/\bantara\s+(.+?)\s+dan\s+(.+?)(?:,|\s+(?:negara|kota|gunung|sungai|danau|pulau|benua|mana|yang|siapa|apa)\b|[?.!]|$)/i);
  if (!m) m = q.match(/^(.+?)\s+atau\s+(.+?)(?:,|\s+(?:mana|yang|siapa|apa)\b|[?.!]|$)/i);
  if (!m) return null;
  const cands = [cleanCand(m[1]), cleanCand(m[2])].filter((c) => c.length >= 2 && c.split(/\s+/).length <= 5);
  return cands.length === 2 ? cands : null;
}
export function answerMatchesBinaryCandidate(answer: string, candidates: string[]): boolean {
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const a = norm(answer);
  return candidates.some((c) => { const n = norm(c); return n.length >= 2 && (a === n || a.startsWith(n + " ") || a.includes(" " + n)); });
}
export function binaryGateRejects(question: string, answer: string): boolean {
  const cands = extractBinaryComparisonCandidates(question);
  return Boolean(cands && !answerMatchesBinaryCandidate(answer, cands));
}
