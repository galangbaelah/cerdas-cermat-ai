/**
 * INPUT NORMALIZER, DISCORD NOISE STRIPPER & FUZZY TYPO UNDERSTANDING
 * Location: server/inputNormalizer.ts
 *
 * Implements conservative, semantic-preserving normalization for noisy Discord quiz inputs:
 * 1. Fast-path O(1) bypass for clean standard questions (zero latency overhead)
 * 2. Strips Discord paste headers, markdown, mentions (<@...>, @everyone, @here), emojis
 * 3. Removes Discord chatter prefixes/suffixes, collapses whitespace & excessive punctuation
 * 4. Expands non-standard Discord abbreviations & slang conservatively
 * 5. Handles mixed Indonesian-English code-switching without breaking lexical/translation targets
 * 6. Resolves unseen typos (dropped letters, transpositions, stretched letters, joined words)
 *    via server/fuzzyQuizLexicon.ts while strictly preserving question intent & anti-conflation
 */

import {
  CLEAN_PASS_THROUGH_SET,
  fuzzyMatchSingleToken,
  trySplitJoinedQuizToken,
} from "./fuzzyQuizLexicon";

export interface NormalizationCorrection {
  from: string;
  to: string;
  method: "SLANG" | "MIXED_EN_ID" | "COMPOUND_SPLIT" | "COLLAPSED" | "SKELETON" | "DAMERAU";
}

export interface NormalizedInputResult {
  originalQuery: string;
  normalizedQuery: string;
  hasDiscordNoise: boolean;
  noiseTypes: string[];
  corrections?: NormalizationCorrection[];
}

// Negation & critical constraint terms that MUST NEVER be removed or mutated
const PROTECTED_TOKENS = new Set([
  "BUKAN",
  "TIDAK",
  "KECUALI",
  "BUKANLAH",
  "JANGAN",
  "TANPA",
  "TIDAK ADA",
  "BELUM",
]);

// Map of common informal Indonesian & Discord contractions to standard forms
const INFORMAL_EXPANSIONS: Array<[RegExp, string]> = [
  // Question interrogatives & pronouns (Intent-locked)
  [/\b(?:syp|sypa|syapa|siapkh)\b/gi, "siapa"],
  [/\bsypkh\b/gi, "siapakah"],
  // Contextual 'ap' -> 'apa' (only lowercase/mixed non-acronym or start-of-clause Indonesian phrasing)
  [/\b(?:apn|apkh)\b/gi, "apa"],
  [/\bap(?=\s+(?:itu|nama|arti|artinya|yg|yang|ibukota|ibu|mata|bahasa|lambang|unsur|organ|planet|hewan|negara|penyebab|fungsi|rumus|satuan|gunung|sungai|ibukotanya|namanya|jawabannya))/gi, "apa"],
  [/\bap(?=\s*\?$)/g, "apa"],
  [/\b(?:brp|brpa|brapa)\b/gi, "berapa"],
  [/\bbrpkh\b/gi, "berapakah"],
  [/\b(?:dmn|dmna|dimn|dimna)\b/gi, "di mana"],
  [/\bdmnkh\b/gi, "di manakah"],
  [/\b(?:kpn|kapn)\b/gi, "kapan"],
  [/\b(?:knp|knpa|mngp|mngpa|mgp)\b/gi, "kenapa"],
  [/\b(?:gmn|gmna|bgmn|bgmna)\b/gi, "bagaimana"],
  [/\bmna\b(?=\s*\?|$)/gi, "mana"],

  // High-frequency Discord function & negation shorthand
  [/\byg\b/gi, "yang"],
  [/\b(?:dr|dri)\b/gi, "dari"],
  [/\b(?:dgn|dngn|dg)\b/gi, "dengan"],
  [/\b(?:utk|untk|utuk|bt)\b/gi, "untuk"],
  [/\b(?:pd|pda)\b/gi, "pada"],
  [/\bkpd\b/gi, "kepada"],
  [/\bdlm\b/gi, "dalam"],
  [/\b(?:adlh|adl)\b/gi, "adalah"],
  [/\b(?:mrpkn|mrupkn|mrpkan)\b/gi, "merupakan"],
  [/\btsb\b/gi, "tersebut"],
  [/\b(?:bkn|bknlh)\b/gi, "bukan"],
  [/\b(?:kcuali|kcli)\b/gi, "kecuali"],
  [/\b(?:gk|gak|gakk|enggak|kagak)\b/gi, "tidak"],
  [/\bga(?=\s+(?:ada|termasuk|benar|bisa|punya|boleh|sama))/gi, "tidak"],
  [/\bg(?=\s+(?:ada|termasuk|benar|bisa|punya|boleh|sama))/gi, "tidak"],
  [/\btp\b/gi, "tapi"],
  [/\bkrn\b/gi, "karena"],
  [/\b(?:klo|kalo)\b/gi, "kalau"],
  [/\bhrs\b/gi, "harus"],
  [/\bsblm\b/gi, "sebelum"],
  [/\b(?:sdh|udh|uda)\b/gi, "sudah"],
  [/\bblm\b/gi, "belum"],
  [/\bjg\b/gi, "juga"],
  [/\b(?:gw|gua|gue)\b/gi, "saya"],
  [/\b(?:plg|plng)\b/gi, "paling"],
  [/\b(?:slh|slah)\b/gi, "salah"],
  [/\b(?:bnr|bner)\b/gi, "benar"],
  [/\b(?:bgt|bngt)\b/gi, "sangat"],
  [/\b(?:bnyk|bnyak)\b/gi, "banyak"],
  [/\b(?:skrg|skrng)\b/gi, "sekarang"],
  [/\b(?:thn|th)\b(?=\s+(?:\d{3,4}|berapa|brp|pertama|kedua))/gi, "tahun"],
  [/\bthn\b/gi, "tahun"],
  [/\btgl\b/gi, "tanggal"],
  [/\b(?:bhs|bhsa)\b/gi, "bahasa"],
  [/\bmksd\b/gi, "maksud"],
  [/\bjwb\b/gi, "jawab"],

  // Math & quantitative contractions (strictly keeping jumlah != penjumlahan)
  [/\b(?:jml|jmlh)\b/gi, "jumlah"],
  [/\b(?:hsl|hsil)\b/gi, "hasil"],
  [/\b(?:pnjmlahan|pnjmlhn|penjmlhn)\b/gi, "penjumlahan"],
  [/\b(?:pngurangan|pngrngn)\b/gi, "pengurangan"],
  [/\b(?:prkalian|prkln)\b/gi, "perkalian"],
  [/\b(?:prmbagian|pembgian|pmbgian)\b/gi, "pembagian"],
  [/\b(?:dtmba|ditmbh|dtmbh)\b/gi, "ditambah"],
  [/\b(?:dkurgi|dikurgi|dkrgi)\b/gi, "dikurangi"],
  [/\b(?:dkli|dikli)\b/gi, "dikali"],
  [/\b(?:dbgi|dibgi)\b/gi, "dibagi"],
  [/\bpluh\b/gi, "puluh"],
  [/\bdlapn\b/gi, "delapan"],
  [/\bsmbilan\b/gi, "sembilan"],
  [/\btjuh\b/gi, "tujuh"],
  [/\bemprt\b/gi, "empat"],
  [/\b(?:sgtg|segi3)\b/gi, "segitiga"],
  [/\bprsg\b/gi, "persegi"],
  [/\blngkrn\b/gi, "lingkaran"],
  [/\bpnjng\b/gi, "panjang"],
  [/\bkcl\b/gi, "kecil"],
  [/\bbsr\b/gi, "besar"],

  // Geography, countries, capitals & science shorthand
  [/\bibukota\b/gi, "ibu kota"],
  [/\b(?:tatasurya)\b/gi, "tata surya"],
  [/\b(?:matauang)\b/gi, "mata uang"],
  [/\b(?:telpon|tlpn|tlp|telp|telepn)\b/gi, "telepon"],
  [/\b(?:indo|indnsia)\b/gi, "Indonesia"],
  [/\b(?:jepng|jpng|jepng)\b/gi, "Jepang"],
  [/\b(?:grvitasi|grvtasi)\b/gi, "gravitasi"],
  [/\b(?:trbsar|trbsr)\b/gi, "terbesar"],
  [/\b(?:trluas|trls)\b/gi, "terluas"],
  [/\b(?:trtinggi|trtggi|trtnggi)\b/gi, "tertinggi"],
  [/\b(?:trpnjng|trpanjang)\b/gi, "terpanjang"],
  [/\b(?:trcpt|trcepat)\b/gi, "tercepat"],
  [/\b(?:trkcl|trkecil)\b/gi, "terkecil"],
  [/\b(?:trdkt|trdekat)\b/gi, "terdekat"],
  [/\b(?:trmasuk|trmsuk|trmsk)\b/gi, "termasuk"],
  [/\bbrkt\b/gi, "berikut"],
  [/\b(?:hewn|hwan|hwn)\b/gi, "hewan"],
  [/\bmmlia\b/gi, "mamalia"],
  [/\bplnet\b/gi, "planet"],
  [/\btkooh\b/gi, "tokoh"],
  [/\bpnggagas\b/gi, "penggagas"],
  [/\btory\b/gi, "teori"],
  [/\breltivtas\b/gi, "relativitas"],
  [/\bkhsus\b/gi, "khusus"],
  [/\bumm\b/gi, "umum"],
  [/\borgn\b/gi, "organ"],
  [/\btbuh\b/gi, "tubuh"],
  [/\bmnsia\b/gi, "manusia"],
  [/\bmmompa\b/gi, "memompa"],
  [/\bdrah\b/gi, "darah"],
  [/\bsluruh\b/gi, "seluruh"],
  [/\bnegri\b/gi, "negeri"],
  [/\b(?:prncis|prncs)\b/gi, "Prancis"],
  [/\binggrs\b/gi, "Inggris"],
  [/\bjrmn\b/gi, "Jerman"],
  [/\bamrika\b/gi, "Amerika"],
  [/\bmnara\b/gi, "menara"],
  [/\beifelny\b/gi, "eiffelnya"],
  [/\bpmbuatn\b/gi, "pembuatan"],
  [/\bmknan\b/gi, "makanan"],
  [/\bthun\b(?=\s+mnggunkn|\s+menggunakan)/gi, "tumbuhan"],
  [/\bmnggunkn\b/gi, "menggunakan"],
  [/\bchya\b/gi, "cahaya"],
  [/\bdsbbut\b/gi, "disebut"],
  [/\bpahlwn\b/gi, "pahlawan"],
  [/\bbrperng\b/gi, "berperang"],
  [/\blwn\b/gi, "lawan"],
  [/\b(?:blnda|blnd)\b/gi, "Belanda"],
  [/\bnmanya\b/gi, "namanya"],
  [/\bpatimra\b/gi, "Pattimura"],
  [/\bpnulis\b/gi, "penulis"],
  [/\bkots\b/gi, "kota"],
  [/\bkima\b/gi, "kimia"],
  [/\blambng\b(?=\s+(?:unsur|unsr|kimia|kima|kimiany|negara|pancasila|satuan|atom))/gi, "lambang"],
  [/\bsemalem\b/gi, "semalam"],
  [/\blgu\b/gi, "lagu"],
  [/\brya\b/gi, "raya"],
  [/\b(?:pncipta|pnciptany|pncpta)\b/gi, "pencipta"],
  [/\bpnemu\b/gi, "penemu"],
  [/\blmpu\b/gi, "lampu"],
  [/\bpjr\b/gi, "pijar"],
  [/\b(?:prtma|prtm)\b/gi, "pertama"],
  [/\b(?:presdn|prsdn|prsiden)\b/gi, "presiden"],
  [/\bdnya\b/gi, "dunia"],
  [/\bkbinet\b/gi, "kabinet"],
  [/\b(?:pmerinthn|pemerinthn)\b/gi, "pemerintahan"],
  [/\bbrwrna\b/gi, "berwarna"],
];

// Mixed ID-EN code-switching phrase rules (applied ONLY outside quotes and non-lexical-translation queries)
const MIXED_ID_EN_PHRASES: Array<[RegExp, string]> = [
  [/\bwho\s+(?:invented|discovered|created|found)\b/gi, "siapa penemu"],
  [/\bwho\s+wrote\b/gi, "siapa penulis"],
  [/\bwho\s+(?:is|was)\b/gi, "siapa"],
  [/\bwhat(?:'s|\s+is|\s+are)\b/gi, "apa"],
  [/\bwhere\s+(?:is|are)\b/gi, "di mana"],
  [/\bwhen\s+(?:was|did|is)\b/gi, "kapan"],
  [/\bhow\s+(?:many|much)\b/gi, "berapa"],
  [/\bcapital(?:\s+city)?\s+of\b/gi, "ibu kota"],
  [/\bcurrency\s+of\b/gi, "mata uang"],
  [/\bofficial\s+language\s+of\b/gi, "bahasa resmi"],
  [/\blargest\s+planet\b/gi, "planet terbesar"],
  [/\bbiggest\s+planet\b/gi, "planet terbesar"],
  [/\bsmallest\s+planet\b/gi, "planet terkecil"],
  [/\blargest\s+country\b/gi, "negara terluas"],
  [/\bfastest\s+animal\b/gi, "hewan tercepat"],
  [/\bhighest\s+mountain\b/gi, "gunung tertinggi"],
  [/\blongest\s+river\b/gi, "sungai terpanjang"],
  [/\bin\s+(?:the\s+)?solar\s+system\b/gi, "di tata surya"],
  [/\bsquare\s+root\s+of\b/gi, "akar kuadrat dari"],
  [/\b(\d+(?:[.,]\d+)?)\s+times\s+(\d+(?:[.,]\d+)?)\b/gi, "$1 * $2"],
  [/\b(\d+(?:[.,]\d+)?)\s+divided\s+by\s+(\d+(?:[.,]\d+)?)\b/gi, "$1 / $2"],
  [/\b(\d+(?:[.,]\d+)?)\s+plus\s+(\d+(?:[.,]\d+)?)\b/gi, "$1 + $2"],
  [/\b(\d+(?:[.,]\d+)?)\s+minus\s+(\d+(?:[.,]\d+)?)\b/gi, "$1 - $2"],
  [/\bNOT\b(?=\s+(?:a\s+|an\s+|termasuk|merupakan|mamalia|planet|negara|organ|unsur))/g, "BUKAN"],
  [/\bEXCEPT\b(?=\s*[:\?])/g, "KECUALI"],
  [/\b(?:first|1st)\s+president\s+of\b/gi, "presiden pertama"],
  [/\bchemical\s+symbol\s+(?:of|for)\b/gi, "lambang unsur kimia"],
];

/**
 * Ultra-fast clean check: returns true if text has zero Discord formatting noise
 * and all standalone alphabetic words already exist in CLEAN_PASS_THROUGH_SET or are capitalized entities.
 */
function isAlreadyCleanStandardQuery(raw: string): boolean {
  if (/\r|\s{2,}|\?{2,}|\!{2,}|\.{3,}|<[@#]|\*\*|__|~~|`/.test(raw)) return false;
  // Allow single \n ONLY when separating clean MCQ option lines (e.g., "\nA. ...")
  if (/\n/.test(raw)) {
    const lines = raw.split("\n");
    const isCleanMcq =
      lines.length >= 3 &&
      lines.length <= 7 &&
      lines.slice(1).every((ln) => /^[A-E][\.\)]\s+\S/.test(ln)) &&
      !/^.{1,48}[—–-]\s*(?:Today|Yesterday|Hari ini|Kemarin)/i.test(lines[0]);
    if (!isCleanMcq) return false;
  }
  if (/(?:^|\s)(?:@everyone|@here|@all|@quizbot|@user)/i.test(raw)) return false;
  if (/^(?:Pertanyaan|Soal|guys|halo|pliss|anjir|test\s+\d)/i.test(raw)) return false;
  if (/(?:(?:wk)+[wk]*|lol+|haha+|gaskeun|makasih|pliss?)\b/i.test(raw)) return false;
  if (/([a-zA-Z])\1{2,}/.test(raw)) return false;

  // Ensure mixed Indonesian-English code-switching queries don't falsely bypass MIXED_ID_EN normalization
  const hasEnglishQuizCue = /\b(?:what|who|where|when|how|capital|largest|biggest|fastest|highest|longest|smallest|currency|official\s+language|square\s+root|solar\s+system|times|divided|invented|discovered|NOT|EXCEPT)\b/.test(raw);
  if (hasEnglishQuizCue) {
    const hasIndoCue = /\b(?:apa|siapa|dimana|di\s+mana|berapa|kapan|kenapa|yang|dari|dalam|pada|di|adalah|merupakan|negara|kota|ibu\s*kota|planet|hewan|hasil|tata\s+surya|manakah|berikut|lampu|pijar|penisilin|darat|namanya|thailand|jepang|indonesia|australia|prancis|jerman|inggris)\b/i.test(raw);
    if (hasIndoCue) return false;
  }

  const tokens = raw.split(/[\s,?!.;:()]+/).filter(Boolean);
  for (const tok of tokens) {
    if (!/^[a-zA-Z]+$/.test(tok)) continue; // digits/symbols handled directly downstream
    const lower = tok.toLowerCase();
    if (lower.length <= 2) {
      // Check common 2-char abbreviations like yg, dr, pd, ap, etc.
      if (["yg", "dr", "dg", "pd", "ap"].includes(lower)) return false;
      continue;
    }
    if (!CLEAN_PASS_THROUGH_SET.has(lower)) {
      // Allow mid-sentence capitalized proper names (unless common abbreviations like Indo/Jepng)
      const isTitleCase = tok[0] >= "A" && tok[0] <= "Z" && tok.slice(1) === tok.slice(1).toLowerCase();
      if (!isTitleCase) return false;
    }
  }
  return true;
}

/**
 * Applies fuzzy token normalization safely on the pre-options question stem,
 * preserving quoted literals and protecting non-quiz tokens.
 */
function applyFuzzyStemNormalization(
  stem: string,
  corrections: NormalizationCorrection[],
  noiseTypes: string[]
): string {
  // Mask quoted strings ("...", '...') so challenge targets or lexical quotes are never mutated
  const maskedQuotes: string[] = [];
  const withMaskedQuotes = stem.replace(/(['"“”‘’])([^\n'"“”‘’]{1,120})\1/g, (full) => {
    const idx = maskedQuotes.length;
    maskedQuotes.push(full);
    return `__QUOTE_${idx}__`;
  });

  // Track sentence position & lowercase tokens cleanly
  let wordIndex = 0;
  const processed = withMaskedQuotes.replace(/\b([a-zA-Z]+)\b/g, (token, _g1, offset) => {
    const isSentenceStart = wordIndex === 0 || offset === 0;
    wordIndex++;

    if (token.startsWith("__QUOTE_")) return token;

    // Skip single/2-char or protected uppercase MCQ markers / chemical symbols
    if (token.length <= 2 || PROTECTED_TOKENS.has(token.toUpperCase())) {
      return token;
    }

    const lower = token.toLowerCase();
    if (CLEAN_PASS_THROUGH_SET.has(lower)) {
      return token;
    }

    // Check joined-word splits (e.g., "ibukotajepang" -> "ibu kota jepang", "penemulampu" -> "penemu lampu")
    const splitResult = trySplitJoinedQuizToken(token);
    if (splitResult) {
      corrections.push({ from: token, to: splitResult, method: "COMPOUND_SPLIT" });
      if (!noiseTypes.includes("COMPOUND_SPLIT")) noiseTypes.push("COMPOUND_SPLIT");
      return splitResult;
    }

    // Fuzzy token correction (Damerau-Levenshtein, vowel-drop skeleton, repeated-letter collapse)
    const fuzzy = fuzzyMatchSingleToken(token, { isSentenceStart });
    if (fuzzy && fuzzy.outputText.toLowerCase() !== lower) {
      corrections.push({ from: token, to: fuzzy.outputText, method: fuzzy.method });
      if (!noiseTypes.includes("TYPO_CORRECTED")) noiseTypes.push("TYPO_CORRECTED");
      return fuzzy.outputText;
    }

    return token;
  });

  // Restore masked quotes untouched
  return processed.replace(/__QUOTE_(\d+)__/g, (_m, idx) => maskedQuotes[Number(idx)] || "");
}

/**
 * Normalizes Discord noisy input conservatively with semantic-preserving fuzzy understanding.
 */
const MAX_NORM_MEMO = 512;
const normalizeInputMemo = new Map<string, NormalizedInputResult>();

function cacheNormalizedResult(key: string, value: NormalizedInputResult): NormalizedInputResult {
  if (key.length <= 600) {
    if (normalizeInputMemo.size >= MAX_NORM_MEMO) {
      const oldest = normalizeInputMemo.keys().next().value;
      if (oldest !== undefined) normalizeInputMemo.delete(oldest);
    }
    normalizeInputMemo.set(key, value);
  }
  return value;
}

export function normalizeDiscordInput(rawText: string): NormalizedInputResult {
  if (!rawText || typeof rawText !== "string") {
    return {
      originalQuery: "",
      normalizedQuery: "",
      hasDiscordNoise: false,
      noiseTypes: [],
    };
  }

  const cached = normalizeInputMemo.get(rawText);
  if (cached) return cached;

  const trimmedRaw = rawText.trim();
  // 00. Zero-overhead O(1) bypass for clean standard questions
  if (isAlreadyCleanStandardQuery(trimmedRaw)) {
    return {
      originalQuery: rawText,
      normalizedQuery: trimmedRaw,
      hasDiscordNoise: false,
      noiseTypes: [],
    };
  }

  const noiseTypes: string[] = [];
  const corrections: NormalizationCorrection[] = [];
  let s = rawText.replace(/\r\n/g, "\n");

  // Strip paired Discord markdown (**bold**, __underline__, ~~strike~~, `code`) BEFORE header-line stripping
  if (/\*\*(?:(?!\*\*|[\r\n]).)+\*\*|__(?:(?!__|[\r\n]).)+__|~~(?:(?!~~|[\r\n]).)+~~|`[^`\n]+`/.test(s)) {
    noiseTypes.push("DISCORD_MARKDOWN");
    s = s
      .replace(/\*\*((?:(?!\*\*|[\r\n]).)+)\*\*/g, "$1")
      .replace(/__((?:(?!__|[\r\n]).)+)__/g, "$1")
      .replace(/~~((?:(?!~~|[\r\n]).)+)~~/g, "$1")
      .replace(/`([^`\n]+)`/g, "$1");
  }

  // 0. Strip Discord copy-paste author/timestamp header lines & bot tags
  const headerLines = s.split("\n");
  const strippedHeaderLines: string[] = [];
  for (const line of headerLines) {
    const t = line.trim();
    if (
      /^.{1,48}?(?:\s+(?:APP|BOT))?\s*[—–-]\s*(?:Today at|Yesterday at|Hari ini pukul|Kemarin pukul|\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}(?:\s+pukul)?)\s*\d{1,2}[:.]\d{2}(?:\s*(?:AM|PM|WIB|WITA|WIT))?$/i.test(
        t
      ) ||
      /^(?:\[?\d{1,2}[:.]\d{2}(?:\s*(?:AM|PM|WIB|WITA|WIT))?\]?|APP|BOT|Today at \d{1,2}:\d{2}|Hari ini pukul \d{1,2}[.:]\d{2})$/i.test(
        t
      )
    ) {
      noiseTypes.push("DISCORD_PASTE_HEADER");
      continue;
    }
    let cleanedLine = line.replace(
      /^.{1,40}?(?:\s+(?:APP|BOT))?\s*[—–-]\s*(?:Today at|Yesterday at|Hari ini pukul|Kemarin pukul)\s*\d{1,2}[:.]\d{2}(?:\s*(?:AM|PM))?\s+/i,
      ""
    );
    cleanedLine = cleanedLine.replace(/^[\[\(]\d{1,2}[:.]\d{2}(?:\s*(?:AM|PM))?[\]\)]\s+/i, "");
    cleanedLine = cleanedLine.replace(/^\s*>\s?/, "");
    strippedHeaderLines.push(cleanedLine);
  }
  s = strippedHeaderLines.join("\n").trim();

  // Strip leading "Pertanyaan:" / "Soal:" copy prefix and numbered quiz item prefix ("26. ", "# 38. ")
  s = s.replace(/^(?:Pertanyaan|Soal(?:\s+Cerdas\s+Cermat)?(?:\s*#\d+|\s+No\.?\s*\d+)?)\s*[:\-]\s*(?=\S{6,})/i, "");
  s = s.replace(/^(?:#\s*)?(?:no\.?\s*)?\d{1,3}\s*[\.\)]\s+(?=[a-zA-Z√∛\\(])/i, "");

  // 1. Strip Discord Mentions (<@12345>, @everyone, @here, @user, @quizbot)
  const mentionRegex = /<@!?\d+>|<@&\d+>|<#\d+>|@everyone|@here|@(?:all|quizbot|user\d*|\w+)/gi;
  if (mentionRegex.test(s)) {
    noiseTypes.push("DISCORD_MENTION");
    s = s.replace(mentionRegex, " ").trim();
  }

  // 2. Strip Unicode Emojis (keeping numbers and math operators intact)
  const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{1F100}-\u{1F64F}\u{1F680}-\u{1F6FF}]/gu;
  if (emojiRegex.test(s)) {
    noiseTypes.push("EMOJI");
    s = s.replace(emojiRegex, " ").trim();
  }

  // 2b. Pre-collapse excessive punctuation & whitespace before chatter detection
  if (/\?{2,}|\!{2,}|\.{3,}/.test(s)) {
    noiseTypes.push("EXCESSIVE_PUNCTUATION");
    s = s.replace(/\?{2,}/g, "?").replace(/\!{2,}/g, "!").replace(/\.{3,}/g, "...");
  }
  if (/\n|\r/.test(s) || /\s{2,}/.test(s)) {
    noiseTypes.push("WHITESPACE_FORMAT");
    s = s.replace(/[\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim();
  }

  // 3. Remove leading chat fillers / announcements
  const leadingChatterRegex = /^(?:SOAL\s+NO\s+\d+\s+(?:GAES|GUYS|MIN)?[:\s-]*|kuis\s+discord\s+(?:server\s+)?(?:cerdas\s+cermat|quiz)?[:\s-]*|guys?\s+cepetan\s+jawab[!.,\s]*|pliss?\s+bantu\s+tugas\s+(?:adek|adik|gw|gua|gue)\s+dong\s*|halo\s+(?:min|guys|gaes)\s*(?:numpang\s+nanya\s+dong)?,?\s*|guys\s+|gaes\s+|min\s+|bro\s+|cuy\s+|test\s+\d+\s+|anjir\s+(?:susah\s+bgt|wkwk+)\s*)+/i;
  if (leadingChatterRegex.test(s)) {
    noiseTypes.push("CHAT_PREFIX");
    s = s.replace(leadingChatterRegex, " ").trim();
  }

  // 4. Remove trailing chat fillers (handles "wkwk", "wkwkwk", "lol", "haha", etc.)
  const trailingChatterRegex = /(?:\s+(?:(?:wk)+[wk]*|lol+|haha+|hayo+\?*|gaskeun(?:\s+jawab)?|makasih|pliss?|plis|dong(?:\s+ya)?\?*|sih\?*|lupa\s+(?:gw|gua|gue)|cepetan|jawab\s+dong))+[\s\?!]*$/i;
  if (trailingChatterRegex.test(s)) {
    noiseTypes.push("CHAT_SUFFIX");
    s = s.replace(trailingChatterRegex, "?").trim();
  }

  // 7. Strip leading decorative punctuation (...??? apa -> apa), preserving negative numbers (-40) and leading decimals (.5)
  s = s.replace(/^\s*(?:[\:\?\!\s]+|\.(?![0-9])|-(?![0-9]))+(?=[a-zA-Z0-9])/g, "");
  s = s.replace(/\s*[\.\:\-\s]+\s*$/g, "");

  // 7b. Collapse Discord stretched/elongated anti-cheat typos (>= 3 identical letters -> 1)
  const beforeElongated = s;
  s = s.replace(/\b([a-zA-Z]+)\b/g, (token, _w, offset, fullStr) => {
    if (/^[IVXLCDM]+$/.test(token)) return token;
    if (/^(?:i{3}|vi{2,3}|xi{3}|xvi{3}|xxi{3}|x{3}|c{3}|m{3})$/i.test(token)) {
      const prefixSlice = String(fullStr).slice(Math.max(0, Number(offset) - 24), Number(offset));
      if (/\b(?:abad|bab|pasal|ayat|jilid|kelas|sila|pd|perang\s+dunia|sultan|raja|paus|louis|henry|charles|edward|william|george|sisingamangaraja|ke-?)\s*$/i.test(prefixSlice)) {
        return token;
      }
    }
    // Nomor butir "I, II, III" bukan huruf yang dipanjang-panjangkan.
    if (/^i{3}$/i.test(token) && /\bii\b/i.test(String(fullStr))) return token;
    return token.replace(/([a-zA-Z])\1{2,}/g, "$1");
  });
  if (s !== beforeElongated) {
    noiseTypes.push("ELONGATED_TYPO");
  }

  // Separate MCQ options so option labels/entities remain clean & undamaged
  const optStartMatch = s.match(/(?:^|\s)(A\s*[\.\:\)]\s+\S)/);
  let stem = s;
  let optionsTail = "";
  if (optStartMatch && typeof optStartMatch.index === "number" && /[B-Eb-e]\s*[\.\:\)]\s+\S/.test(s.slice(optStartMatch.index))) {
    stem = s.slice(0, optStartMatch.index).trim();
    optionsTail = s.slice(optStartMatch.index).trim();
  }

  // 8. Conservative Informal Expansions (on stem, respecting quoted spans)
  const isLexicalTranslationQuery = /\b(?:apa\s+(?:arti|makna)\s+(?:kata\s+)?|arti\s+(?:kata|dari)\s+|terjemah(?:an|kan)|bahasa\s+(?:inggris|indonesia)(?:nya)?)\b/i.test(stem);

  // Mask quotes before slang & mixed-language rules
  const slangQuotes: string[] = [];
  let expandedStem = stem.replace(/(['"“”‘’])([^\n'"“”‘’]{1,120})\1/g, (full) => {
    const idx = slangQuotes.length;
    slangQuotes.push(full);
    return `__SLANGQ_${idx}__`;
  });

  for (const [regex, replacement] of INFORMAL_EXPANSIONS) {
    expandedStem = expandedStem.replace(regex, (match) => {
      // "KCl" rumus kimia, bukan singkatan "kecil".
      if (PROTECTED_TOKENS.has(match.toUpperCase()) || /[a-z][A-Z]|^[A-Z]{2,}[a-z]/.test(match)) return match;
      // Di pilihan ganda kata ini sering bermakna asli: gua batu, dr. Handini, Indo-Australia, lintang BT.
      if (optionsTail && /^(?:gua|dr|indo|bt)$/i.test(match)) return match;
      if (match.toLowerCase() !== replacement.toLowerCase()) {
        corrections.push({ from: match, to: replacement, method: "SLANG" });
        if (!noiseTypes.includes("DISCORD_SLANG")) noiseTypes.push("DISCORD_SLANG");
      }
      return replacement;
    });
  }

  // 8a. Context-gated shorthand for math root ("akr") and silver element ("prk")
  if (/\b(?:pangkat|kuadrat|kubik|\d+)\b/i.test(expandedStem) && /\bakr\b/i.test(expandedStem)) {
    expandedStem = expandedStem.replace(/\bakr\b/gi, (m) => {
      corrections.push({ from: m, to: "akar", method: "SLANG" });
      if (!noiseTypes.includes("DISCORD_SLANG")) noiseTypes.push("DISCORD_SLANG");
      return "akar";
    });
  }
  if (/\b(?:lambang|simbol|unsur|kimia|rumus|logam|nomor\s+atom)\b/i.test(expandedStem) && /\bprk\b/i.test(expandedStem)) {
    expandedStem = expandedStem.replace(/\bprk\b/gi, (m) => {
      corrections.push({ from: m, to: "perak", method: "SLANG" });
      if (!noiseTypes.includes("DISCORD_SLANG")) noiseTypes.push("DISCORD_SLANG");
      return "perak";
    });
  }

  // 8b. Mixed Indonesian-English code-switching normalization (skip when asking to translate/define English term)
  if (!isLexicalTranslationQuery) {
    const hasMixedSignals =
      /\b(?:what|who|where|when|how|capital|largest|biggest|fastest|highest|longest|smallest|currency|official\s+language|square\s+root|solar\s+system|times|divided|invented|discovered|NOT|EXCEPT)\b/.test(expandedStem) &&
      /\b(?:apa|siapa|dimana|di\s+mana|berapa|kapan|kenapa|yang|dari|dalam|pada|di|adalah|merupakan|negara|kota|ibu\s*kota|planet|hewan|hasil|tata\s+surya|manakah|berikut|lampu|pijar|penisilin|darat|namanya|thailand|jepang|indonesia|australia|prancis|jerman|inggris)\b/i.test(expandedStem);

    if (hasMixedSignals) {
      const beforeMixed = expandedStem;
      for (const [regex, replacement] of MIXED_ID_EN_PHRASES) {
        expandedStem = expandedStem.replace(regex, (...args) => {
          const match = String(args[0] ?? "");
          const resolved = replacement.replace(/\$(\d+)/g, (_m, n) => String(args[Number(n)] ?? ""));
          corrections.push({ from: match, to: resolved, method: "MIXED_EN_ID" });
          return resolved;
        });
      }
      if (expandedStem !== beforeMixed && !noiseTypes.includes("MIXED_ID_EN")) {
        noiseTypes.push("MIXED_ID_EN");
      }
    }
  }

  expandedStem = expandedStem.replace(/__SLANGQ_(\d+)__/g, (_m, idx) => slangQuotes[Number(idx)] || "");

  // 9. Dynamic Fuzzy Typo Resolution & Compound Splitting (skip lexical translation targets to protect foreign words)
  // Soal pilihan ganda dijawab AI dari teks aslinya; menebak salah ketik di sana bisa mengganti kata yang benar.
  if (!isLexicalTranslationQuery && !optionsTail) {
    expandedStem = applyFuzzyStemNormalization(expandedStem, corrections, noiseTypes);
  }

  // Final cleanup of stray extra spaces & trailing punctuation artifacts
  expandedStem = expandedStem.replace(/\s{2,}/g, " ").trim();
  const normalizedQuery = optionsTail ? `${expandedStem} ${optionsTail}`.replace(/\s{2,}/g, " ").trim() : expandedStem;
  const hasDiscordNoise = noiseTypes.length > 0 || normalizedQuery !== trimmedRaw;

  return cacheNormalizedResult(rawText, {
    originalQuery: rawText,
    normalizedQuery,
    hasDiscordNoise,
    noiseTypes,
    ...(corrections.length > 0 ? { corrections } : {}),
  });
}
