/**
 * CERDAS CERMAT AI — CONVERSATIONAL INTENT & HUMAN PHRASING NORMALIZER
 * Location: server/conversationalIntent.ts
 *
 * Recognizes equivalent human phrasings and conversational particles without modifying
 * the raw input. Categorizes queries into:
 * - DEFINITION_QUERY: "X itu apa sih?", "X apa ya?", "apa arti kata X?"
 * - CONTEXT_TRANSLATION_QUERY: "apa arti 'X' dalam kalimat 'Y'?"
 * - TRANSLATION_QUERY: "bahasa Jepangnya dua?", "jepang nya dua apa sih", "cat bahasa inggrisnya apa?"
 * - RIDDLE_QUERY: "apa yang semakin dipotong semakin panjang?"
 * - NORMAL: Standard question
 */

export type ConversationalIntentType =
  | "DEFINITION_QUERY"
  | "TRANSLATION_QUERY"
  | "CONTEXT_TRANSLATION_QUERY"
  | "RIDDLE_QUERY"
  | "NORMAL";

export type TranslationOutputMode = "NATIVE" | "ROMANIZED" | "BOTH";

export interface ConversationalIntentAnalysis {
  intent: ConversationalIntentType;
  term?: string;
  sourceLanguage?: string;
  targetLanguage?: string;
  context?: string;
  conversationalParticle?: string;
  confidence: number;
  outputMode?: TranslationOutputMode;
  explicitScript?: string;
  rawInput: string;
}

/**
 * Common conversational particles in Indonesian / informal Discord input.
 * These particles convey nuance/politeness but do NOT alter core semantic intent.
 */
export const CONVERSATIONAL_PARTICLES = [
  "sih",
  "ya",
  "tuh",
  "itu",
  "dong",
  "nih",
  "deh",
  "kah",
  "apaan",
  "maksudnya apa",
  "artinya apa",
  "ya kan",
  "dong ya",
  "sih ya",
] as const;

/**
 * Strips outer formatting quotes, backticks, and trailing punctuation without mutating internal words
 */
function stripQuotes(str: string): string {
  return str
    .trim()
    .replace(/^["'“”‘’`]+|["'“”‘’`]+$/g, "")
    .replace(/[?!.]+$/, "")
    .replace(/^["'“”‘’`]+|["'“”‘’`]+$/g, "")
    .trim();
}

/**
 * Maps informal/conversational language names to ISO language codes
 */
const CONVERSATIONAL_LANG_MAP: Record<string, string> = {
  jepang: "ja",
  jepangnya: "ja",
  japanese: "ja",
  mandarin: "zh",
  mandarinnya: "zh",
  cina: "zh",
  cinanya: "zh",
  chinese: "zh",
  korea: "ko",
  koreanya: "ko",
  korean: "ko",
  rusia: "ru",
  rusianya: "ru",
  russian: "ru",
  arab: "ar",
  arabnya: "ar",
  arabic: "ar",
  hindi: "hi",
  hindinya: "hi",
  thai: "th",
  thainya: "th",
  thailand: "th",
  yunani: "el",
  yunaninya: "el",
  greek: "el",
  inggris: "en",
  inggrisnya: "en",
  english: "en",
  indonesia: "id",
  indonesian: "id",
  indonesianya: "id",
  indo: "id",
  spanyol: "es",
  spanyolnya: "es",
  spanish: "es",
  prancis: "fr",
  prancisnya: "fr",
  perancis: "fr",
  perancisnya: "fr",
  french: "fr",
  jerman: "de",
  jermannya: "de",
  german: "de",
  italia: "it",
  italianya: "it",
  italian: "it",
  portugis: "pt",
  portugisnya: "pt",
  portuguese: "pt",
};

/**
 * Detects whether the query explicitly asks for native script representation.
 * Examples:
 * - "dalam huruf Jepang"
 * - "pakai kanji"
 * - "tulis Hangul"
 * - "tuliskan huruf Mandarin"
 * - "pakai aksara Arab"
 */
export function detectExplicitScriptRequest(input: string): {
  isNativeRequested: boolean;
  scriptName?: string;
} {
  const norm = input.toLowerCase();

  const scriptTriggers: Array<{ pattern: RegExp; name: string }> = [
    { pattern: /(?:dalam|tulis(?:kan)?|pakai|huruf|aksara)\s+kanji\b/i, name: "kanji" },
    { pattern: /(?:dalam|tulis(?:kan)?|pakai)\s+(?:huruf|aksara)\s+jepang\b/i, name: "jepang" },
    { pattern: /(?:dalam|tulis(?:kan)?|pakai|huruf|aksara)\s+hangul\b/i, name: "hangul" },
    { pattern: /(?:dalam|tulis(?:kan)?|pakai)\s+(?:huruf|aksara)\s+korea\b/i, name: "korea" },
    { pattern: /(?:dalam|tulis(?:kan)?|pakai)\s+(?:huruf|aksara)\s+(?:mandarin|cina|china|hanzi)\b/i, name: "mandarin" },
    { pattern: /(?:dalam|tulis(?:kan)?|pakai)\s+(?:huruf|aksara)\s+arab\b/i, name: "arab" },
    { pattern: /(?:dalam|tulis(?:kan)?|pakai)\s+(?:huruf|aksara)\s+(?:rusia|cyrillic)\b/i, name: "rusia" },
    { pattern: /(?:dalam|tulis(?:kan)?|pakai)\s+(?:huruf|aksara)\s+(?:thai|thailand)\b/i, name: "thai" },
    { pattern: /(?:dalam|tulis(?:kan)?|pakai)\s+(?:huruf|aksara)\s+(?:hindi|devanagari)\b/i, name: "hindi" },
    { pattern: /(?:dalam|tulis(?:kan)?|pakai)\s+(?:huruf|aksara)\s+yunani\b/i, name: "yunani" },
  ];

  for (const { pattern, name } of scriptTriggers) {
    if (pattern.test(norm)) {
      return { isNativeRequested: true, scriptName: name };
    }
  }

  return { isNativeRequested: false };
}

/**
 * Detects any conversational particle at phrase boundaries
 */
function extractConversationalParticle(text: string): string | undefined {
  const norm = text.toLowerCase();
  for (const p of CONVERSATIONAL_PARTICLES) {
    // Check if particle ends the query or is isolated
    if (new RegExp(`(?:\\s+|^)${p}\\s*\\??$`, "i").test(norm)) {
      return p;
    }
  }
  return undefined;
}

/**
 * Main Conversational Intent Analyzer (0ms Deterministic Local Layer)
 */
export function analyzeConversationalIntent(input: string): ConversationalIntentAnalysis {
  const rawInput = input;
  const clean = input.trim();
  const lower = clean.toLowerCase();

  const particle = extractConversationalParticle(clean);
  const scriptCheck = detectExplicitScriptRequest(clean);

  // ==========================================================================
  // 1. CONTEXTUAL TRANSLATION QUERY
  // e.g.:
  // "Apa arti 'main' dalam kalimat 'the main problem'?"
  // "Apa arti 'date' dalam kalimat 'what is today's date'?"
  // "Apa bahasa Inggrisnya 'cat' dalam 'Saya sedang mengecat tembok'?"
  // "What does 'book' mean in: 'I need to book a flight ticket'?"
  // "What does 'date' mean in 'what is today's date'?"
  // ==========================================================================
  
  // English pattern: "What does 'X' mean in: 'Y'?" or "What is the meaning of 'X' in 'Y'?"
  const englishCtxMatch = clean.match(
    /(?:what\s+does\s+["'“”‘’`]?([a-zA-Z]+)["'“”‘’`]?\s+mean\s+in(?:\s+the\s+sentence|\s*:)?\s*["'“”‘’`]?(.+?)(?:["'“”‘’`]?\s*\??$)|what\s+is\s+the\s+meaning\s+of\s+["'“”‘’`]?([a-zA-Z]+)["'“”‘’`]?\s+in(?:\s+the\s+sentence|\s*:)?\s*["'“”‘’`]?(.+?)(?:["'“”‘’`]?\s*\??$))/i
  );
  if (englishCtxMatch) {
    const term = stripQuotes(englishCtxMatch[1] || englishCtxMatch[3]);
    let context = stripQuotes(englishCtxMatch[2] || englishCtxMatch[4]);
    return {
      intent: "CONTEXT_TRANSLATION_QUERY",
      term,
      targetLanguage: "id",
      context,
      conversationalParticle: particle,
      confidence: 100,
      outputMode: "NATIVE",
      rawInput,
    };
  }

  // Indonesian quote pattern
  const quotePattern =
    /(?:apa\s+(?:arti|makna)\s+(?:kata\s+)?["'“”‘’`]?([^"'“”‘’`\s]+)["'“”‘’`]?|apa\s+bahasa\s+([a-zA-Z]+)(?:nya| dari)?\s+["'“”‘’`]?([^"'“”‘’`\s]+)["'“”‘’`]?)\s+(?:dalam|pada|di)\s+(?:kalimat\s+)?(?:"([^"]+)"|'([^']*(?:'[a-zA-Z]+[^']*)*)'|“([^”]+)”|‘([^’]+)’|`([^`]+)`|["'“”‘’`]?([^"'“”‘’`?]+)["'“”‘’`]?)/i;
  
  const contextMatch = clean.match(quotePattern);
  if (contextMatch) {
    const term = stripQuotes(contextMatch[1] || contextMatch[3]);
    const langRaw = contextMatch[2]?.toLowerCase();
    const targetLanguage = langRaw ? CONVERSATIONAL_LANG_MAP[langRaw] : undefined;
    
    // Contraction-safe context extraction
    let context = contextMatch[4] || contextMatch[5] || contextMatch[6] || contextMatch[7] || contextMatch[8] || contextMatch[9];
    
    // If context was cut off before end of question because of internal apostrophe (e.g. 'what is today's date'?),
    // grab the full text after 'dalam kalimat':
    const fullKalimatMatch = clean.match(/(?:dalam|pada|di)\s+(?:kalimat\s+)?["'“”‘’`]?(.+?)(?:["'“”‘’`]?\s*\??$)/i);
    if (fullKalimatMatch && fullKalimatMatch[1]) {
      const candidateContext = stripQuotes(fullKalimatMatch[1]);
      if (candidateContext.length > (context?.length || 0)) {
        context = candidateContext;
      }
    }

    if (context) {
      context = stripQuotes(context);
    }

    return {
      intent: "CONTEXT_TRANSLATION_QUERY",
      term,
      targetLanguage,
      context,
      conversationalParticle: particle,
      confidence: 100,
      outputMode: scriptCheck.isNativeRequested ? "NATIVE" : "ROMANIZED",
      explicitScript: scriptCheck.scriptName,
      rawInput,
    };
  }

  // ==========================================================================
  // 2. DEFINITION QUERY PATTERNS (Expanded Human Conversational Phrasings)
  // Handles:
  // "main itu apa?", "main itu apa sih?", "main itu apa ya?", "main tuh apa?"
  // "main apaan?", "main maksudnya apa?", "main artinya apa?"
  // "apa arti main?", "apa arti kata main?", "apa arti kata 'main'?"
  // "yang dimaksud main apa?", "kalau main maksudnya apa?"
  // "apa arti kata 'date' sih?", "cat itu maksudnya apa?"
  // ==========================================================================

  // Pattern 2a: Prefix-based: "apa arti kata 'date' [sih/ya]?", "apa arti date?"
  const prefixDefMatch = clean.match(
    /^(?:apa\s+(?:arti|makna)(?:\s+dari)?(?:\s+kata)?|pengertian(?:\s+kata)?|yang\s+dimaksud(?:\s+dengan)?(?:\s+kata)?|apa\s+maksud(?:\s+dari)?(?:\s+kata)?)\s+["'“”‘’`]?([a-zA-Z]+)["'“”‘’`]?\s*(?:apa|sih|ya|tuh|dong|nih|deh|itu)?\??$/i
  );
  if (prefixDefMatch) {
    const term = stripQuotes(prefixDefMatch[1]);
    return {
      intent: "DEFINITION_QUERY",
      term,
      conversationalParticle: particle,
      confidence: 98,
      rawInput,
    };
  }

  // Pattern 2b: Suffix-based: "main itu apa sih?", "main apaan?", "main maksudnya apa?", "cat itu maksudnya apa?"
  const suffixDefMatch = clean.match(
    /^(?:kalau\s+)?["'“”‘’`]?([a-zA-Z]+)["'“”‘’`]?\s+(?:(?:itu|tuh)\s+)?(?:apa|apaan|maksudnya(?:\s+apa)?|artinya(?:\s+apa)?|maknanya(?:\s+apa)?)\s*(?:sih|ya|dong|tuh|nih|deh|kan)?\??$/i
  );
  if (suffixDefMatch) {
    const term = stripQuotes(suffixDefMatch[1]);
    return {
      intent: "DEFINITION_QUERY",
      term,
      conversationalParticle: particle,
      confidence: 98,
      rawInput,
    };
  }

  // Pattern 2c: Short suffix: "cat itu apa?", "cat tuh apa?"
  const shortSuffixMatch = clean.match(
    /^["'“”‘’`]?([a-zA-Z]+)["'“”‘’`]?\s+(?:itu|tuh)\s+apa\s*(?:sih|ya|dong|nih|deh)?\??$/i
  );
  if (shortSuffixMatch) {
    const term = stripQuotes(shortSuffixMatch[1]);
    return {
      intent: "DEFINITION_QUERY",
      term,
      conversationalParticle: particle,
      confidence: 98,
      rawInput,
    };
  }

  // ==========================================================================
  // 3. TRANSLATION QUERY PATTERNS (Multilingual & Conversational)
  // Handles:
  // "Bahasa Jepangnya dua?"
  // "Bahasa Jepangnya dua dalam huruf Jepang?"
  // "Jepang dua pakai kanji"
  // "dua orang bahasa jepangnya?"
  // "jepang nya dua apa sih"
  // "apa bahasa jepang dari 'dua'?"
  // "dua bahasa jepang apa?"
  // "Bahasa Mandarin dua?"
  // "Bahasa Rusia dua?"
  // ==========================================================================

  // Pattern 3a: "Bahasa [lang]nya [term]?" / "Bahasa [lang] [term]?" / "Bahasa [lang] dari [term]?"
  const standardTransMatch = clean.match(
    /^(?:apa\s+)?bahasa\s+([a-zA-Z]+)(?:nya|\s+dari)?\s+["'“”‘’`]?([^"'“”‘’`?]+?)["'“”‘’`]?\s*(?:\b(?:apa|sih|ya|tuh|dong)\b)?\??$/i
  );
  if (standardTransMatch) {
    const langRaw = standardTransMatch[1].toLowerCase();
    const targetLang = CONVERSATIONAL_LANG_MAP[langRaw];
    if (targetLang) {
      // Remove any explicit script clause from term
      let term = stripQuotes(standardTransMatch[2]);
      term = term.replace(/(?:dalam|tulis(?:kan)?|pakai)\s+(?:huruf|aksara)\s+[a-zA-Z]+/i, "").trim();
      term = term.replace(/pakai\s+kanji/i, "").trim();

      const outputMode: TranslationOutputMode = scriptCheck.isNativeRequested ? "NATIVE" : "ROMANIZED";

      return {
        intent: "TRANSLATION_QUERY",
        term,
        sourceLanguage: targetLang === "id" ? "en" : "id",
        targetLanguage: targetLang,
        conversationalParticle: particle,
        confidence: 98,
        outputMode,
        explicitScript: scriptCheck.scriptName,
        rawInput,
      };
    }
  }

  // Pattern 3a.1: "Translate [term] to [language]"
  const enTranslateMatch = clean.match(
    /^translate\s+["'“”‘’`]?([^"'“”‘’`?]+?)["'“”‘’`]?\s+to\s+([a-zA-Z]+)\??$/i
  );
  if (enTranslateMatch) {
    const term = stripQuotes(enTranslateMatch[1]);
    const langRaw = enTranslateMatch[2].toLowerCase();
    const targetLang = CONVERSATIONAL_LANG_MAP[langRaw];
    if (targetLang) {
      return {
        intent: "TRANSLATION_QUERY",
        term,
        sourceLanguage: targetLang === "id" ? "en" : "id",
        targetLanguage: targetLang,
        conversationalParticle: particle,
        confidence: 98,
        outputMode: scriptCheck.isNativeRequested ? "NATIVE" : "ROMANIZED",
        explicitScript: scriptCheck.scriptName,
        rawInput,
      };
    }
  }

  // Pattern 3b: Inverted: "[term] bahasa [lang]nya [apa]?" / "[term] bahasa [lang] apa sih?"
  const invertedTransMatch = clean.match(
    /^["'“”‘’`]?([^"'“”‘’`?]+?)["'“”‘’`]?\s+bahasa\s+([a-zA-Z]+)(?:nya)?\s*(?:apa(?:\s+(?:sih|ya|tuh|dong|deh))?|sih|ya|tuh|dong|deh)?\??$/i
  );
  if (invertedTransMatch) {
    const term = stripQuotes(invertedTransMatch[1]);
    const langRaw = invertedTransMatch[2].toLowerCase();
    const targetLang = CONVERSATIONAL_LANG_MAP[langRaw];
    if (targetLang) {
      const outputMode: TranslationOutputMode = scriptCheck.isNativeRequested ? "NATIVE" : "ROMANIZED";
      return {
        intent: "TRANSLATION_QUERY",
        term,
        sourceLanguage: targetLang === "id" ? "en" : "id",
        targetLanguage: targetLang,
        conversationalParticle: particle,
        confidence: 98,
        outputMode,
        explicitScript: scriptCheck.scriptName,
        rawInput,
      };
    }
  }

  // Pattern 3c: Colloquial: "[lang] nya [term] apa [sih]?" / "[lang] [term] [pakai kanji]?"
  const colloquialTransMatch = clean.match(
    /^([a-zA-Z]+)\s*(?:nya)?\s+["'“”‘’`]?([^"'“”‘’`?]+?)["'“”‘’`]?\s*(?:apa(?:\s+(?:sih|ya|tuh|dong|deh))?|sih|ya|tuh|dong|pakai\s+kanji)?\??$/i
  );
  if (colloquialTransMatch) {
    const langRaw = colloquialTransMatch[1].toLowerCase();
    const targetLang = CONVERSATIONAL_LANG_MAP[langRaw];
    if (targetLang) {
      let term = stripQuotes(colloquialTransMatch[2]);
      term = term.replace(/pakai\s+kanji/i, "").trim();
      term = term.replace(/(?:dalam|tulis(?:kan)?|pakai)\s+(?:huruf|aksara)\s+[a-zA-Z]+/i, "").trim();
      term = term.replace(/\s+(?:apa(?:\s+(?:sih|ya|tuh|dong|deh))?|sih|ya|tuh|dong)\b.*$/i, "").trim();

      const outputMode: TranslationOutputMode = scriptCheck.isNativeRequested ? "NATIVE" : "ROMANIZED";
      return {
        intent: "TRANSLATION_QUERY",
        term,
        sourceLanguage: targetLang === "id" ? "en" : "id",
        targetLanguage: targetLang,
        conversationalParticle: particle,
        confidence: 95,
        outputMode,
        explicitScript: scriptCheck.scriptName,
        rawInput,
      };
    }
  }

  // ==========================================================================
  // 4. RIDDLE QUERY
  // ==========================================================================
  if (/semakin\s+(?:banyak\s+diambil|dipotong)|punya\s+tangan\s+(?:tetapi|tapi)\s+tidak\s+bisa|selalu\s+naik\s+(?:tetapi|tapi)\s+tidak\s+pernah|punya\s+leher\s+(?:tetapi|tapi)\s+tidak\s+punya\s+kepala/i.test(lower)) {
    return {
      intent: "RIDDLE_QUERY",
      confidence: 95,
      conversationalParticle: particle,
      rawInput,
    };
  }

  // 5. Default: NORMAL
  return {
    intent: "NORMAL",
    conversationalParticle: particle,
    confidence: 100,
    rawInput,
  };
}
