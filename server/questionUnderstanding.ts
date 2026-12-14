/**
 * CERDAS CERMAT AI — HUMAN QUESTION UNDERSTANDING ENGINE v1
 * Location: server/questionUnderstanding.ts
 *
 * Implements lightweight, deterministic, zero-external-dependency
 * intermediate question understanding for raw human Discord input:
 * - Safe normalization without destroying raw input
 * - Flexible option extraction (A. B. C. D., A) B), A - B -, A: B:, A B, 1. 2., inline)
 * - Single Choice vs Multiple Choice classification
 * - Negation detection
 * - Cardinality extraction
 * - Challenge detection integration
 * - Conservative language identification
 * - Temporal scope classification integration
 * - Preserves raw text exactly (never alters target strings or math equations)
 */

import { detectChatChallenge } from "./chatChallengeDetector";
import { parseOptionsFromQuestion, extractRequestedCardinality, deteksi_multiple_question } from "./quizUtils";
import { classifyTemporal, TemporalCategory } from "./temporalEngine";
import { isMathQuestion } from "./localMath";
import { isBooleanLiteral } from "./autoRouter";
import { isWhApakahQuery } from "./knowledgeEngine";
import { analyzeTranslationQuery, resolveTranslationSense } from "./semanticTranslation";
import { detectRiddle } from "./riddleEngine";

export type QuestionIntent =
  | "KNOWLEDGE"
  | "TRANSLATION"
  | "RIDDLE"
  | "WORDPLAY"
  | "MATH"
  | "BOOLEAN"
  | "SINGLE_CHOICE"
  | "MULTIPLE_CHOICE"
  | "CHALLENGE"
  | "NORMAL"
  | "AMBIGUOUS";

export interface ParsedQuestionTranslation {
  isTranslation: boolean;
  sourceLanguage?: string;
  targetLanguage?: string;
  term?: string;
  context?: string;
  ambiguous?: boolean;
}

export interface ParsedQuestionSemantic {
  confidence: number;
  ambiguity: boolean;
  ambiguityReason?: string;
  candidateInterpretations?: string[];
}

export interface QuestionFrame {
  rawQuestion: string;
  normalizedQuestion: string;

  intent:
    | "FACTUAL"
    | "DEFINITION"
    | "TRANSLATION"
    | "COMPARISON"
    | "CALCULATION"
    | "LOGICAL"
    | "TEMPORAL"
    | "RELATIONAL"
    | "RIDDLE"
    | "VERIFICATION"
    | "MULTI_SELECT"
    | "UNKNOWN";

  answerType:
    | "ENTITY"
    | "PERSON"
    | "PLACE"
    | "COUNTRY"
    | "NUMBER"
    | "DATE"
    | "DAY"
    | "BOOLEAN"
    | "LIST"
    | "TEXT"
    | "UNKNOWN";

  targetClass?: string;
  targetEntity?: string;

  scope?: {
    country?: string;
    continent?: string;
    region?: string;
    planet?: string;
    time?: string;
    historicalEra?: string;
    office?: string;
    president?: string;
    year?: string;
  };

  relation?: {
    predicate?: string;
    direction?: "ENTITY_TO_PARENT" | "PARENT_TO_ENTITY";
    multiHop?: boolean;
    hops?: Array<{
      subject?: string;
      predicate: string;
      targetClass: string;
    }>;
  };

  constraints: {
    negated: boolean;
    cardinality?: number;
    comparative?: string;
    superlative?: string;
    temporal?: string;
  };

  candidates?: string[];
  reasoningPlan?: string[];
}

export interface ParsedQuestion {
  raw: string;

  normalized: string;

  questionText: string;

  options: Array<{
    key: string;
    text: string;
  }>;

  hasOptions: boolean;

  questionType:
    | "NORMAL"
    | "SINGLE_CHOICE"
    | "MULTIPLE_CHOICE"
    | "BOOLEAN"
    | "MATH"
    | "CHALLENGE";

  negated: boolean;

  requestedCount: number | null;

  temporalScope:
    | "STATIC"
    | "HISTORICAL"
    | "CURRENT"
    | "LATEST"
    | "FUTURE_ESTABLISHED"
    | "FUTURE_UNRESOLVED"
    | "UNKNOWN";

  language:
    | "id"
    | "en"
    | "es"
    | "fr"
    | "de"
    | "pt"
    | "it"
    | "ja"
    | "ko"
    | "zh"
    | "other"
    | "unknown";

  challenge: boolean;

  confidence: number;

  intent?: QuestionIntent;

  translation?: ParsedQuestionTranslation;

  semantic?: ParsedQuestionSemantic;

  frame?: QuestionFrame;
}

/**
 * Normalizes question text safely for analysis:
 * - Trims leading/trailing whitespace
 * - Collapses redundant whitespace
 * - Replaces non-breaking or full-width whitespace
 * Does NOT translate, strip words, alter numbers, or alter challenge targets.
 */
export function safeNormalizeQuestion(raw: string): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .replace(/[\u00A0\u1680\u180E\u2000-\u200B\u202F\u205F\u3000\uFEFF]/g, " ")
    .replace(/[ \t\r\f\v]+/g, " ")
    .trim();
}

/**
 * Detects whether the question contains negation keywords.
 */
export function detectNegation(text: string): boolean {
  if (!text || typeof text !== "string") return false;
  const lower = text.toLowerCase();

  const isPleonasticSingleNegationMcq =
    /\b(?:yang|manakah\s+yang)\s+(?:bukan|tidak|tak)\s+(?:termasuk|merupakan|golongan|bagian)\b[^:\n]*\bkecuali\s*:/i.test(lower);

  // Double negation check: e.g. "bukan ... kecuali" -> positive
  const isDoubleNegated = !isPleonasticSingleNegationMcq && (
    /\b(?:bukan|tidak|tak|bukanlah)\b.*\b(?:kecuali|selain)\b/i.test(lower) ||
    /\b(?:kecuali|selain)\b.*\b(?:termasuk|merupakan|ialah|adalah|yang\s+benar)\b/i.test(lower)
  );

  if (isDoubleNegated) return false;

  const negationRegex =
    /\b(?:bukan|tidak|tak|bukanlah|kecuali|selain|tidak\s+termasuk|bukan\s+termasuk|tidak\s+benar|bukan\s+merupakan|not|except|isn't|aren't|which\s+is\s+not|except\s+for|without)\b/i;

  return negationRegex.test(lower);
}

/**
 * Conservative language detector for the 10 specified languages.
 * Defaults to "unknown" if uncertain. Never translates.
 */
export function detectLanguage(text: string): ParsedQuestion["language"] {
  if (!text || typeof text !== "string") return "unknown";

  // CJK scripts
  if (/[\u3040-\u309F\u30A0-\u30FF]/.test(text)) return "ja";
  if (/[\uAC00-\uD7AF\u1100-\u11FF]/.test(text)) return "ko";
  if (/[\u4E00-\u9FFF]/.test(text)) return "zh";

  const lower = text.toLowerCase();

  // Spanish (inverted punctuation or key markers)
  if (
    /[¿¡]/.test(text) ||
    /\b(cuál|cual|cuantos|cuantas|cuanto|dónde|donde|quién|quien|por\s+qué|es\s+la\s+capital|capital\s+de)\b/i.test(lower)
  ) {
    return "es";
  }

  // French
  if (/\b(quelle|quel|est\s+la|capitale\s+de|l'|d'|pourquoi|comment|combien)\b/i.test(lower)) {
    return "fr";
  }

  // German
  if (/\b(was\s+ist|wer\s+ist|hauptstadt\s+von|welche|welcher|welches|warum|wieviel)\b/i.test(lower)) {
    return "de";
  }

  // Italian
  if (/\b(qual\s+è|qual\s+e'|chi\s+è|capitale\s+dell'|capitale\s+della|perché|quanto|quanti)\b/i.test(lower)) {
    return "it";
  }

  // Portuguese
  if (/\b(qual\s+é|qual\s+e'|quem\s+é|capital\s+do|capital\s+da|por\s+que|quantos|quantas)\b/i.test(lower)) {
    return "pt";
  }

  // English
  if (
    /\b(what|who|which|where|when|why|how|is|are|was|were|capital\s+of|president\s+of|won|latest|current|choose|select|mammal|following|except)\b/i.test(lower)
  ) {
    // Make sure it doesn't match Indonesian words that might have English overlap
    if (!/\b(apa|siapa|di\s+mana|kapan|ibukota|ibu\s+kota|presiden|pilihan|jawaban|adalah|yang)\b/i.test(lower)) {
      return "en";
    }
  }

  // Indonesian / Melayu
  if (
    /\b(apa|siapa|dimana|di\s+mana|kapan|mengapa|kenapa|bagaimana|berapa|ibukota|ibu\s+kota|presiden|adalah|yang|merupakan|pilih|pilihan|sebutkan|tentukan|hitunglah|manakah|bukan|tidak|termasuk|indo|australi)\b/i.test(lower)
  ) {
    return "id";
  }

  return "unknown";
}

/**
 * Maps temporalCategory from temporalEngine to the ParsedQuestion temporalScope enum
 */
export function mapTemporalScope(cat: TemporalCategory): ParsedQuestion["temporalScope"] {
  switch (cat) {
    case "TEMPORAL_STATIC":
      return "STATIC";
    case "TEMPORAL_HISTORICAL":
      return "HISTORICAL";
    case "TEMPORAL_CURRENT":
      return "CURRENT";
    case "TEMPORAL_LATEST":
      return "LATEST";
    case "TEMPORAL_FUTURE_ESTABLISHED":
      return "FUTURE_ESTABLISHED";
    case "TEMPORAL_FUTURE_UNRESOLVED":
      return "FUTURE_UNRESOLVED";
    case "TEMPORAL_UNKNOWN":
    default:
      return "UNKNOWN";
  }
}

/**
 * Extracts options array and cleans questionText
 */
export function extractOptionsAndCleanQuestion(
  rawText: string
): { options: Array<{ key: string; text: string }>; questionText: string; hasOptions: boolean } {
  if (!rawText || typeof rawText !== "string") {
    return { options: [], questionText: "", hasOptions: false };
  }

  // Step 1: Extract options using quizUtils robust parser
  const map = parseOptionsFromQuestion(rawText);
  if (map.size < 2) {
    return { options: [], questionText: rawText.trim(), hasOptions: false };
  }

  const options: Array<{ key: string; text: string }> = [];
  const keys = Array.from(map.keys()).sort();
  for (const k of keys) {
    options.push({ key: k, text: map.get(k) || "" });
  }

  // Step 2: Separate question text from options block
  // Find where option block starts (line-by-line or inline)
  const lines = rawText.split(/\r?\n+/);
  const qLines: string[] = [];
  let foundFirstOption = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Check if line starts an option
    const isOptLine = /^(?:\(?([A-H])\)|\[([A-H])\]|([A-H])\s*[\.\):\-]\s*|[A-H]\s+[^A-H\n].*)$/i.test(trimmed);
    if (isOptLine && !foundFirstOption) {
      // Guard against normal words like "Di mana", "Dan juga", "Bisa jadi"
      const isWord = /^[A-H]\s+(mana|adalah|dan|atau|merupakan|karena|pada|juga)\b/i.test(trimmed);
      if (!isWord) {
        foundFirstOption = true;
      }
    }

    if (foundFirstOption) {
      // Stopped collecting question lines
      continue;
    } else {
      qLines.push(line);
    }
  }

  let questionText = qLines.join("\n").trim();

  // If question was all on one line with inline options (e.g. "ibukota indo apa ya? A Jakarta B Bandung")
  if (!questionText || questionText === rawText.trim()) {
    // Cut before the first option marker (e.g. "A." or "A ")
    const firstKey = options[0].key;
    const inlineMatch = rawText.match(new RegExp(`^(.*?)(?:[\\s\\n;,]+(?:\\[?${firstKey}[\\]\\.\\):\\-]\\s*|${firstKey}\\s+))`, "i"));
    if (inlineMatch && inlineMatch[1].trim()) {
      questionText = inlineMatch[1].trim();
    }
  }

  return {
    options,
    questionText: questionText || rawText.trim(),
    hasOptions: options.length >= 2,
  };
}

/**
 * Primary human question parser.
 * Analyzes structure, options, intent, and semantics without mutating the raw input.
 */
export function parseHumanQuestion(input: string): ParsedQuestion {
  const raw = typeof input === "string" ? input : String(input || "");
  const normalized = safeNormalizeQuestion(raw);

  // 1. ABSOLUTE PRIORITY: CHALLENGE DETECTION
  // Check challenge directly on raw text so casing, emojis, quotes, and punctuation are 100% preserved
  const challengeCheck = detectChatChallenge(raw);
  const isChallenge = Boolean(challengeCheck && challengeCheck.isChallenge);

  if (isChallenge) {
    return {
      raw,
      normalized,
      questionText: raw.trim(),
      options: [],
      hasOptions: false,
      questionType: "CHALLENGE",
      negated: false,
      requestedCount: null,
      temporalScope: "STATIC",
      language: detectLanguage(raw),
      challenge: true,
      confidence: 1.0,
      intent: "CHALLENGE",
      translation: { isTranslation: false },
      semantic: { confidence: 1.0, ambiguity: false },
    };
  }

  // 2. BOOLEAN LITERAL DETECTION
  const boolLit = isBooleanLiteral(raw);
  if (boolLit) {
    return {
      raw,
      normalized,
      questionText: raw.trim(),
      options: [],
      hasOptions: false,
      questionType: "BOOLEAN",
      negated: false,
      requestedCount: null,
      temporalScope: "STATIC",
      language: "en",
      challenge: false,
      confidence: 1.0,
      intent: "BOOLEAN",
      translation: { isTranslation: false },
      semantic: { confidence: 1.0, ambiguity: false },
    };
  }

  // 3. OPTION EXTRACTION
  const { options, questionText, hasOptions } = extractOptionsAndCleanQuestion(raw);

  // 4. NEGATION DETECTION
  const negated = detectNegation(raw);

  // 5. CARDINALITY DETECTION
  const requestedCount = extractRequestedCardinality(raw);

  // 6. QUESTION TYPE & INTENT CLASSIFICATION
  let questionType: ParsedQuestion["questionType"] = "NORMAL";
  let intent: QuestionIntent = "NORMAL";

  // Check Translation Intent
  const translationAnalysis = analyzeTranslationQuery(raw);
  let translationInfo: ParsedQuestionTranslation = { isTranslation: false };
  let semanticInfo: ParsedQuestionSemantic = { confidence: 1.0, ambiguity: false };

  if (translationAnalysis && translationAnalysis.isTranslation) {
    const sense = resolveTranslationSense({
      term: translationAnalysis.term,
      sourceLanguage: translationAnalysis.sourceLanguage,
      targetLanguage: translationAnalysis.targetLanguage,
      context: translationAnalysis.context || raw,
    });

    translationInfo = {
      isTranslation: true,
      sourceLanguage: translationAnalysis.sourceLanguage,
      targetLanguage: translationAnalysis.targetLanguage,
      term: translationAnalysis.term,
      context: translationAnalysis.context,
      ambiguous: sense.ambiguous,
    };

    if (sense.ambiguous) {
      semanticInfo = {
        confidence: 0.5,
        ambiguity: true,
        ambiguityReason: sense.reason,
        candidateInterpretations: sense.candidates,
      };
      intent = "AMBIGUOUS";
    } else {
      intent = "TRANSLATION";
    }
  }

  // Check Riddle Intent (only if not explicit translation)
  const riddleAnalysis = detectRiddle(raw);
  if (riddleAnalysis.isRiddle && !translationInfo.isTranslation) {
    intent = riddleAnalysis.classification === "WORDPLAY" ? "WORDPLAY" : "RIDDLE";
  }

  if (hasOptions) {
    // Check if multiple choice or single choice
    const isMulti = deteksi_multiple_question(raw, new Map(options.map((o) => [o.key, o.text])));
    questionType = isMulti ? "MULTIPLE_CHOICE" : "SINGLE_CHOICE";
    // If structured options exist, option structure takes intent priority unless it was already classified
    if (intent === "NORMAL") {
      intent = isMulti ? "MULTIPLE_CHOICE" : "SINGLE_CHOICE";
    }
  } else if (isMathQuestion(raw)) {
    questionType = "MATH";
    intent = "MATH";
  } else {
    // Check if question is boolean/true-false interrogative (e.g. "Benar atau Salah", "True or False")
    const lower = raw.toLowerCase();
    if (
      /\b(benar\s*(?:\/|\s+atau\s+)\s*salah|true\s*(?:\/|\s+or\s+)\s*false|\(benar\/salah\)|\(true\/false\))\b/i.test(lower)
    ) {
      questionType = "BOOLEAN";
      intent = "BOOLEAN";
    } else if (intent === "NORMAL") {
      intent = "KNOWLEDGE";
    }
  }

  // 7. TEMPORAL SCOPE
  const tempAnalysis = classifyTemporal(raw);
  let temporalScope = mapTemporalScope(tempAnalysis.category);

  // Fallback explicit temporal signals if temporalEngine classified as STATIC or UNKNOWN
  const lowerRaw = raw.toLowerCase();
  if (temporalScope === "STATIC" || temporalScope === "UNKNOWN") {
    if (/\b(current|saat ini|sekarang|currently|today)\b/i.test(lowerRaw)) {
      temporalScope = "CURRENT";
    } else if (/\b(terbaru|latest|most recent|juara terbaru|pemenang terbaru)\b/i.test(lowerRaw)) {
      temporalScope = "LATEST";
    } else if (/\b(in\s+20\d\d|tahun\s+20\d\d|pada\s+19\d\d|pada\s+20\d\d|who\s+was\s+the\s+first|siapa\s+yang\s+pertama|sejarah)\b/i.test(lowerRaw)) {
      temporalScope = "HISTORICAL";
    }
  }

  // 8. LANGUAGE DETECTION (Translation direction takes precedence over generic detection)
  let language = detectLanguage(raw);
  if (translationInfo.isTranslation && translationInfo.sourceLanguage) {
    language = translationInfo.sourceLanguage as any;
  }

  const frame = extractQuestionFrame(raw, {
    raw,
    normalized,
    questionText,
    options,
    hasOptions,
    questionType,
    negated,
    requestedCount,
    temporalScope,
    language,
    challenge: false,
    confidence: semanticInfo.ambiguity ? 0.6 : 1.0,
    intent,
    translation: translationInfo,
    semantic: semanticInfo,
  });

  return {
    raw,
    normalized,
    questionText,
    options,
    hasOptions,
    questionType,
    negated,
    requestedCount,
    temporalScope,
    language,
    challenge: false,
    confidence: semanticInfo.ambiguity ? 0.6 : 1.0,
    intent,
    translation: translationInfo,
    semantic: semanticInfo,
    frame,
  };
}

/**
 * Universal Question Understanding Frame Extractor (Patch #22)
 * Produces structured QuestionFrame: Target Class, Scope, Relation, Constraints, and Multi-Hop Intent.
 */
export function extractQuestionFrame(raw: string, parsed?: ParsedQuestion): QuestionFrame {
  const rawQuestion = typeof raw === "string" ? raw : String(raw || "");
  const normalizedQuestion = safeNormalizeQuestion(rawQuestion);
  const lower = normalizedQuestion.toLowerCase();

  // 1. Constraints
  const negated = parsed ? parsed.negated : detectNegation(rawQuestion);
  const cardinality = parsed ? (parsed.requestedCount ?? undefined) : (extractRequestedCardinality(rawQuestion) ?? undefined);

  // Focus resolution for contrastive or multi-clause sentences:
  // e.g. "Banyak yang mengira planet terdekat dari Matahari (Merkurius) adalah planet terpanas... Faktanya, planet terpanas..."
  let targetFocus = lower;
  const contrastMatch = lower.match(/\b(?:faktanya|sebenarnya|namun|tetapi|kenyataannya|fakta\s+membuktikan)\s*[,:]?\s*(.+)$/i);
  if (contrastMatch && contrastMatch[1]) {
    targetFocus = contrastMatch[1];
  }

  function extractSuperlativeFromText(text: string): string | undefined {
    if (/\b(terpanas|paling\s+panas|hottest)\b/i.test(text)) return "HOTTEST";
    if (/\b(terdingin|paling\s+dingin|coldest)\b/i.test(text)) return "COLDEST";
    if (/\b(terbesar|paling\s+besar|largest|biggest)\b/i.test(text)) return "LARGEST";
    if (/\b(terkecil|paling\s+kecil|smallest)\b/i.test(text)) return "SMALLEST";
    if (/\b(tertinggi|paling\s+tinggi|highest|tallest)\b/i.test(text)) return "HIGHEST";
    if (/\b(terpanjang|paling\s+panjang|longest)\b/i.test(text)) return "LONGEST";
    if (/\b(terluas|paling\s+luas|widest)\b/i.test(text)) return "WIDEST";
    if (/\b(pertama|ke-?1|ke\s+1|kesatu|first)\b/i.test(text)) return "FIRST";
    if (/\b(terakhir|last)\b/i.test(text)) return "LAST";
    if (/\b(terdekat|closest|nearest)\b/i.test(text)) return "CLOSEST";
    if (/\b(terjauh|farthest|furthest)\b/i.test(text)) return "FARTHEST";
    if (/\b(terdalam|paling\s+dalam|deepest)\b/i.test(text)) return "DEEPEST";
    return undefined;
  }

  let superlative: string | undefined = extractSuperlativeFromText(targetFocus) || extractSuperlativeFromText(lower);

  let comparative: string | undefined = undefined;
  if (/\b(lebih\s+(?:besar|kecil|tinggi|rendah|panjang|cepat|lambat)|mana\s+yang\s+lebih)\b/i.test(lower)) {
    comparative = "COMPARATIVE";
  }

  // 2. Scope extraction
  const scope: QuestionFrame["scope"] = {};

  // Planet scope
  if (/\b(jupiter)\b/i.test(lower)) scope.planet = "JUPITER";
  else if (/\b(saturnus|saturn)\b/i.test(lower)) scope.planet = "SATURNUS";
  else if (/\b(neptunus|neptune)\b/i.test(lower)) scope.planet = "NEPTUNUS";
  else if (/\b(uranus)\b/i.test(lower)) scope.planet = "URANUS";
  else if (/\b(mars)\b/i.test(lower)) scope.planet = "MARS";
  else if (/\b(bumi|earth)\b/i.test(lower)) scope.planet = "BUMI";
  else if (/\b(merkurius|mercury)\b/i.test(lower)) scope.planet = "MERKURIUS";
  else if (/\b(venus)\b/i.test(lower)) scope.planet = "VENUS";
  else if (/\b(pluto)\b/i.test(lower)) scope.planet = "PLUTO";
  else if (/\b(tata\s+surya|solar\s+system)\b/i.test(lower)) scope.planet = "SOLAR_SYSTEM";

  // Country scope
  const isExplicitIndonesianSubject =
    /\b(?:presiden|wakil\s+presiden|wapres|perdana\s+menteri)\s+(?:ri|republik\s+indonesia|indonesia|kita)\b/i.test(lower) ||
    /\bpresiden\s+indonesia\b/i.test(lower) ||
    /\bpresiden\s+ri\b/i.test(lower) ||
    /\b(?:soeharto|soekarno|jokowi|habibie|gus\s*dur|megawati|sby)\b/i.test(lower);

  // Strip former colonizer / origin phrases (e.g. "merdeka dari inggris", "jajahan belanda") so they aren't confused with primary country scope
  const countryQuery = lower.replace(/\b(?:merdeka|lepas|bebas)\s+dari\s+[a-z\s]+/gi, " ");

  if (isExplicitIndonesianSubject) scope.country = "INDONESIA";
  else if (/\b(?:perdana\s+menteri|presiden|wakil\s+presiden)\s+(?:pertama\s+|ke-?\d+\s+)?(?:dari\s+|di\s+)?india\b/i.test(lower) || /\bindia\b/i.test(countryQuery)) scope.country = "INDIA";
  else if (/\b(amerika\s+serikat|amerika|usa|united\s+states|us)\b/i.test(countryQuery)) scope.country = "UNITED_STATES";
  else if (/\b(indonesia|ri|nkri)\b/i.test(countryQuery)) scope.country = "INDONESIA";
  else if (/\b(prancis|perancis|france)\b/i.test(countryQuery)) scope.country = "FRANCE";
  else if (/\b(italia|italy)\b/i.test(countryQuery)) scope.country = "ITALY";
  else if (/\b(tanzania)\b/i.test(countryQuery)) scope.country = "TANZANIA";
  else if (/\b(inggris|britania\s+raya|uk|united\s+kingdom)\b/i.test(countryQuery)) scope.country = "UNITED_KINGDOM";
  else if (/\b(rusia|russia)\b/i.test(countryQuery)) scope.country = "RUSSIA";
  else if (/\b(mesir|egypt)\b/i.test(countryQuery)) scope.country = "EGYPT";
  else if (/\b(jepang|japan)\b/i.test(countryQuery)) scope.country = "JAPAN";
  else if (/\b(filipina|philippines)\b/i.test(countryQuery)) scope.country = "PHILIPPINES";
  else if (/\b(australia)\b/i.test(countryQuery)) scope.country = "AUSTRALIA";
  else if (/\b(jerman|germany)\b/i.test(countryQuery)) scope.country = "GERMANY";
  else if (/\b(spanyol|spain)\b/i.test(countryQuery)) scope.country = "SPAIN";
  else if (/\b(brazil|brasil)\b/i.test(countryQuery)) scope.country = "BRAZIL";
  else if (/\b(argentina)\b/i.test(countryQuery)) scope.country = "ARGENTINA";
  else if (/\b(tiongkok|china)\b/i.test(countryQuery)) scope.country = "CHINA";
  else if (/\b(afrika\s+selatan|south\s+africa)\b/i.test(countryQuery)) scope.country = "SOUTH_AFRICA";
  else if (/\b(kanada|canada)\b/i.test(countryQuery)) scope.country = "CANADA";
  else if (/\b(meksiko|mexico)\b/i.test(countryQuery)) scope.country = "MEXICO";
  else if (/\b(turki|turkey)\b/i.test(countryQuery)) scope.country = "TURKEY";
  else if (/\b(peru)\b/i.test(countryQuery)) scope.country = "PERU";

  // Continent scope
  if (/\b(afrika|africa)\b/i.test(lower)) scope.continent = "AFRICA";
  else if (/\b(asia)\b/i.test(lower)) scope.continent = "ASIA";
  else if (/\b(eropa|europe)\b/i.test(lower)) scope.continent = "EUROPE";
  else if (/\b(amerika\s+utara|north\s+america)\b/i.test(lower)) scope.continent = "NORTH_AMERICA";
  else if (/\b(amerika\s+selatan|south\s+america)\b/i.test(lower)) scope.continent = "SOUTH_AMERICA";
  else if (/\b(antartika|antarctica)\b/i.test(lower)) scope.continent = "ANTARCTICA";
  else if (/\b(oseania|oceania)\b/i.test(lower)) scope.continent = "OCEANIA";

  // President / Era scope
  if (/\bsoeharto\b/i.test(lower)) scope.president = "SOEHARTO";
  else if (/\bsoekarno\b/i.test(lower)) scope.president = "SOEKARNO";
  else if (/\bjokowi|joko\s+widodo\b/i.test(lower)) scope.president = "JOKOWI";
  else if (/\bhabibie\b/i.test(lower)) scope.president = "HABIBIE";
  else if (/\bgus\s*dur|abdurrahman\s+wahid\b/i.test(lower)) scope.president = "GUS_DUR";
  else if (/\bmegawati\b/i.test(lower)) scope.president = "MEGAWATI";
  else if (/\bsby|susilo\s+bambang\s+yudhoyono\b/i.test(lower)) scope.president = "SBY";

  const yearMatch = lower.match(/\b(18\d\d|19\d\d|20\d\d)\b/);
  if (yearMatch) scope.year = yearMatch[1];

  if (/\bwakil\s+presiden|wapres\b/i.test(lower)) scope.office = "VICE_PRESIDENT";
  else if (/\bperdana\s+menteri\b/i.test(lower)) scope.office = "PRIME_MINISTER";
  else if (/\bpresiden\b/i.test(lower)) scope.office = "PRESIDENT";
  else if (/\braja\b/i.test(lower)) scope.office = "KING";
  else if (/\bkaisar\b/i.test(lower)) scope.office = "EMPEROR";

  // 3. Target Class
  const asksCityExplicitly =
    /\b(?:di\s+)?kota(?:\s+atau\s+kabupaten)?\s+(?:apa|apakah|mana|manakah)\b/i.test(lower) ||
    /\b(?:nama\s+kota|kota\s+tempat|kota\s+lokasi|kota\s+asal|kota\s+kelahiran|kota\s+terbesar|kota\s+tertua|kota\s+terpadat|berlokasi\s+di\s+kota|terletak\s+di\s+kota|berada\s+di\s+kota|terdapat\s+di\s+kota|berkedudukan\s+di\s+kota)\b/i.test(
      lower
    ) ||
    /^(?:kota)\s+(?:yang\s+(?:terletak|berada|menjadi)|di\s+mana|dimana)\b/i.test(lower);

  const asksCountryExplicitly =
    /\b(?:di\s+negara\s+(?:mana|manakah|apa|apakah)|negara\s+(?:mana|manakah|apa|apakah|tempat|lokasi|asal|yang\s+memiliki))\b/i.test(
      lower
    );

  // Capital is the target only when no other head target (language/
  // currency/leader/continent) is asked: "ibu kota negara berbahasa
  // resmi apa" asks the language, the capital phrase identifies it.
  const asksCapitalExplicitly =
    /\b(ibu\s*kota|ibukota|capital)\b/i.test(lower) &&
    !/\b(?:berbahasa\s+(?:resmi|nasional)|bahasa\s+(?:resmi|nasional)(?:nya)?|bermata\s+uang|mata\s+uang(?:nya)?|benua\s+(?:apa|mana))\b/i.test(lower);

  const asksCivilizationOrDynasty =
    (/\b(?:peradaban|dinasti|wangsa|kekaisaran|kesultanan|bangsa|suku)\s+(?:yang|apa|apakah|mana|manakah)\b/i.test(lower) ||
      /^(?:peradaban|kerajaan|kekaisaran|kesultanan|dinasti|wangsa|bangsa|suku)\b(?!\s+(?:belanda|inggris|arab|spanyol|thailand|kamboja|maroko|yordania|swedia|norwegia|denmark|belgia)\b)/i.test(
        lower
      ) ||
      /\b(?:kerajaan)\s+(?:yang\s+(?:membangun|mendirikan|berdiri)|apa|apakah|mana|manakah)\b/i.test(lower)) &&
    !asksCityExplicitly &&
    !asksCountryExplicitly &&
    !asksCapitalExplicitly;

  const asksBuilderPerson =
    /\b(?:arsitek|perancang|pembangun|pendiri|pencipta|penemu|penulis|pengarang|pelukis|pemahat|wali\s+kota|bupati|gubernur)\b/i.test(
      lower
    ) &&
    !asksCityExplicitly &&
    !asksCountryExplicitly &&
    !asksCapitalExplicitly;

  let targetClass: string | undefined = undefined;
  if (asksCivilizationOrDynasty) targetClass = "CIVILIZATION";
  else if (asksBuilderPerson) targetClass = "PERSON";
  else if (/\b(satelit\s+alami|satelit|bulan)\b/i.test(lower)) targetClass = "SATELLITE";
  else if (/\b(pegunungan|barisan\s+gunung|deretan\s+pegunungan)\b/i.test(lower)) targetClass = "MOUNTAIN_RANGE";
  else if (/\b(gunung|puncak)\b/i.test(lower)) targetClass = "MOUNTAIN";
  else if (/\b(sungai)\b/i.test(lower)) targetClass = "RIVER";
  else if (/\b(danau)\b/i.test(lower)) targetClass = "LAKE";
  else if (/\b(laut|samudra)\b/i.test(lower)) targetClass = "SEA";
  else if (/\b(pulau)\b/i.test(lower)) targetClass = "ISLAND";
  else if (/\b(provinsi)\b/i.test(lower)) targetClass = "PROVINCE";
  else if (/\b(kabupaten)\b/i.test(lower)) targetClass = "REGENCY";
  else if (asksCapitalExplicitly) targetClass = "CAPITAL";
  else if (asksCityExplicitly) targetClass = "CITY";
  else if (
    /\b(negara)\b/i.test(lower) &&
    !/\b(?:lembaga|badan|instansi|organ|kepala|bendera|lambang|dasar|warga|pejabat|pahlawan|keuangan|anggaran|pendapatan|alat|bentuk|ideologi|wilayah|pertahanan|sistem|pemerintahan|hukum|konstitusi|kedaulatan|menteri|pegawai|aparatur|kekayaan|aset|utang|devisa|bank|sekretariat)\s+negara\b/i.test(
      lower
    )
  ) targetClass = "COUNTRY";
  else if (/\b(benua)\b/i.test(lower)) targetClass = "CONTINENT";
  else if (/\b(planet)\b/i.test(lower)) targetClass = "PLANET";
  else if (/\b(bintang)\b/i.test(lower)) targetClass = "STAR";
  else if (/\b(wakil\s+presiden|wapres)\b/i.test(lower)) targetClass = "VICE_PRESIDENT";
  else if (/\b(perdana\s+menteri)\b/i.test(lower)) targetClass = "PRIME_MINISTER";
  else if (/\b(presiden)\b/i.test(lower)) targetClass = "PRESIDENT";
  else if (/\b(kaisar)\b/i.test(lower)) targetClass = "EMPEROR";
  else if (/\b(raja)\b/i.test(lower)) targetClass = "KING";

  // 3b. Target Entity extraction
  let targetEntity: string | undefined = undefined;
  if (/\beiffel\b/i.test(lower)) targetEntity = "Menara Eiffel";
  else if (/\btaj\s+mahal\b/i.test(lower)) targetEntity = "Taj Mahal";
  else if (/\bcolosseum|koloseum\b/i.test(lower)) targetEntity = "Colosseum";
  else if (/\bkilimanjaro\b/i.test(lower)) targetEntity = "Gunung Kilimanjaro";
  else if (/\beverest\b/i.test(lower) || /\bgunung\s+tertinggi\s+di\s+(?:dunia|muka\s+bumi|bumi)\b/i.test(lower)) targetEntity = "Everest";
  else if (/\bborobudur\b/i.test(lower)) targetEntity = "Candi Borobudur";
  else if (/\bprambanan\b/i.test(lower)) targetEntity = "Candi Prambanan";
  else if (/\btoba\b/i.test(lower)) targetEntity = "Danau Toba";
  else if (/\btitanic\b/i.test(lower)) targetEntity = "Titanic";
  else if (/\bpatung\s+liberty|statue\s+of\s+liberty\b/i.test(lower)) targetEntity = "Patung Liberty";
  else if (/\bpiramida\s+giza|piramida\s+mesir\b/i.test(lower)) targetEntity = "Piramida Giza";
  else if (/\bbig\s+ben\b/i.test(lower)) targetEntity = "Big Ben";
  else if (/\bsydney\s+opera\s+house\b/i.test(lower)) targetEntity = "Sydney Opera House";
  else if (/\bmonas\b/i.test(lower)) targetEntity = "Monas";
  else if (/\bjupiter\b/i.test(lower)) targetEntity = "Jupiter";
  else if (/\bmars\b/i.test(lower)) targetEntity = "Mars";
  else if (/\bneptunus|neptune\b/i.test(lower)) targetEntity = "Neptunus";
  else if (/\bsaturnus|saturn\b/i.test(lower)) targetEntity = "Saturnus";
  else if (/\buranus\b/i.test(lower)) targetEntity = "Uranus";
  else if (/\bpluto\b/i.test(lower)) targetEntity = "Pluto";
  else if (/\btanzania\b/i.test(lower)) targetEntity = "Tanzania";
  else if (/\bsoeharto\b/i.test(lower)) targetEntity = "Soeharto";
  else if (/\bsoekarno\b/i.test(lower)) targetEntity = "Soekarno";
  else if (/\bjokowi\b/i.test(lower)) targetEntity = "Jokowi";
  else if (/\blondon\b/i.test(lower)) targetEntity = "London";
  else if (/\bparis\b/i.test(lower)) targetEntity = "Paris";
  else if (/\bkairo\b/i.test(lower)) targetEntity = "Kairo";

  // 4. AnswerType
  let answerType: QuestionFrame["answerType"] = "UNKNOWN";

  const hasExplicitBoolClaim =
    /\b(?:benarkah|apakah\s+benar|is\s+it\s+true\s+that|benar\s+atau\s+salah|betul\s+atau\s+salah|true\s+or\s+false)\b/i.test(lower) ||
    /\b(?:adalah\s+benar\s+bahwa|apakah\s+benar\s+bahwa)\b/i.test(lower);
  const isBooleanInterrogative =
    hasExplicitBoolClaim ||
    (!isWhApakahQuery(lower) &&
      (/\bapakah\b/i.test(lower) || /apakah\s+[a-zA-Z0-9'"`]+\??$/i.test(lower)));

  if (isBooleanInterrogative) {
    answerType = "BOOLEAN";
  } else if (
    targetClass &&
    ["PERSON", "PRESIDENT", "VICE_PRESIDENT", "PRIME_MINISTER", "KING", "EMPEROR"].includes(targetClass)
  ) {
    answerType = "PERSON";
  } else if (/\b(siapa|siapakah|tokoh|pahlawan|nama\s+presiden|nama\s+tokoh)\b/i.test(lower)) {
    answerType = "PERSON";
  } else if (targetClass === "COUNTRY" || /\b(negara\s+apa|negara\s+mana)\b/i.test(lower)) {
    answerType = "COUNTRY";
  } else if (
    targetClass &&
    ["CITY", "CAPITAL", "PROVINCE", "REGENCY", "ISLAND", "CONTINENT", "MOUNTAIN_RANGE", "MOUNTAIN", "RIVER", "SEA", "LAKE"].includes(targetClass)
  ) {
    answerType = "PLACE";
  } else if (/\b(di mana|dimana|di kota|kota mana|provinsi apa|kabupaten apa|pulau apa|benua apa)\b/i.test(lower)) {
    answerType = "PLACE";
  } else if (
    /\b(?:bilangan|angka)\b[^?]*\b(?:prima|genap|ganjil|bulat|asli|cacah|satu-satunya|terkecil|terbesar|pertama|terakhir)\b/i.test(lower)
  ) {
    answerType = "NUMBER";
  } else if (isMathQuestion(rawQuestion) || /\b(berapa|berapakah|hitunglah)\b/i.test(lower)) {
    answerType = "NUMBER";
  } else if (/\b(kapan|tanggal\s+berapa|pada\s+tanggal|tahun\s+berapa)\b/i.test(lower)) {
    answerType = "DATE";
  } else if (/\b(hari\s+apa|hari\s+apakah)\b/i.test(lower)) {
    answerType = "DAY";
  } else if (cardinality && cardinality > 1) {
    answerType = "LIST";
  } else {
    answerType = "ENTITY";
  }

  // 5. Intent
  let intent: QuestionFrame["intent"] = "FACTUAL";
  if (answerType === "BOOLEAN") {
    intent = "VERIFICATION";
  } else if (parsed?.hasOptions && parsed.questionType === "MULTIPLE_CHOICE") {
    intent = "MULTI_SELECT";
  } else if (isMathQuestion(rawQuestion)) {
    intent = "CALCULATION";
  } else if (parsed?.translation?.isTranslation) {
    intent = "TRANSLATION";
  } else if (parsed?.intent === "RIDDLE" || parsed?.intent === "WORDPLAY") {
    intent = "RIDDLE";
  } else if (
    /\b(terletak\s+di|berada\s+di|ada\s+di|ibu\s*kota\s+negara\s+tempat|benua\s+tempat|sungai\s+yang\s+mengalir\s+melalui|pulau\s+tempat|satelit\s+alami\s+(?:terbesar\s+)?milik)\b/i.test(lower)
  ) {
    intent = "RELATIONAL";
  } else if (parsed?.temporalScope && parsed.temporalScope !== "STATIC" && parsed.temporalScope !== "UNKNOWN") {
    intent = "TEMPORAL";
  } else if (comparative) {
    intent = "COMPARISON";
  } else if (/\b(apa\s+(?:arti|makna|definisi)|maksud\s+dari)\b/i.test(lower)) {
    intent = "DEFINITION";
  }

  // 6. Relational multi-hop structure
  let relation: QuestionFrame["relation"] = undefined;
  if (/\bibu\s*kota\s+negara\s+tempat\b/i.test(lower) || /\bibu\s*kota\s+dari\s+negara\s+lokasi\b/i.test(lower)) {
    relation = {
      predicate: "CAPITAL_OF_COUNTRY_OF",
      direction: "PARENT_TO_ENTITY",
      multiHop: true,
      hops: [
        { predicate: "LOCATED_IN", targetClass: "COUNTRY" },
        { predicate: "CAPITAL_OF", targetClass: "CAPITAL" },
      ],
    };
  } else if (/\bbenua\s+tempat\s+(?:negara\s+)?/i.test(lower) || /\bdi\s+benua\s+manakah\s+negara\s+yang\s+memiliki\b/i.test(lower)) {
    relation = {
      predicate: "CONTINENT_OF_COUNTRY_OF",
      direction: "PARENT_TO_ENTITY",
      multiHop: true,
      hops: [
        { predicate: "LOCATED_IN", targetClass: "COUNTRY" },
        { predicate: "LOCATED_IN", targetClass: "CONTINENT" },
      ],
    };
  } else if (/\bnegara\s+tempat\b/i.test(lower) || /\bnegara\s+apakah\s+(?:di\s+dunia\s+)?tempat\b/i.test(lower)) {
    relation = {
      predicate: "LOCATED_IN",
      direction: "ENTITY_TO_PARENT",
      multiHop: false,
      hops: [{ predicate: "LOCATED_IN", targetClass: "COUNTRY" }],
    };
  } else if (/\bpulau\s+tempat\b/i.test(lower) || /\bdi\s+pulau\s+apakah\b/i.test(lower)) {
    relation = {
      predicate: "LOCATED_IN",
      direction: "ENTITY_TO_PARENT",
      multiHop: false,
      hops: [{ predicate: "LOCATED_IN", targetClass: "ISLAND" }],
    };
  } else if (/\bsungai\s+yang\s+mengalir\s+melalui\b/i.test(lower) || /\bsungai\s+terkenal\s+bernama\s+.+?\s+mengalir\b/i.test(lower)) {
    relation = {
      predicate: "FLOWS_THROUGH",
      direction: "PARENT_TO_ENTITY",
      multiHop: false,
      hops: [{ predicate: "FLOWS_THROUGH", targetClass: "RIVER" }],
    };
  } else if (/\bsatelit\b/i.test(lower)) {
    relation = {
      predicate: "SATELLITE_OF",
      direction: "PARENT_TO_ENTITY",
      multiHop: false,
      hops: [{ predicate: "SATELLITE_OF", targetClass: "SATELLITE" }],
    };
  }

  return {
    rawQuestion,
    normalizedQuestion,
    intent,
    answerType,
    targetClass,
    targetEntity,
    scope,
    relation,
    constraints: {
      negated,
      cardinality,
      comparative,
      superlative,
    },
  };
}
