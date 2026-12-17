import { isMathQuestion } from "./localMath";
import { isGroqAvailable } from "./groqEngine";
import { hasLocalKnowledgeAnswer } from "./knowledgeEngine";
import { parseOptionsFromQuestion, detectOptionStructure, solveLocalOptions } from "./quizUtils";
import { solveLocalGeneralKnowledge } from "./localGeneralKnowledge";
import { solveIndonesianTimezone } from "./temporalEngine";
import { extractQuestionFrame } from "./questionUnderstanding";
import { solveMultiHopRelational } from "./relationalTargetClassifier";
import { processDeepReasoningGraph } from "./deepReasoningGraph";
import { isProviderHealthy } from "./providerHealth";
import { isFreshnessQuery } from "./tavilySearch";
import { detectRequestedEntityType } from "./entityValidator";

export type EngineType = "LOCAL" | "GROQ" | "GEMINI" | "DEEPSEEK";

export type InternalClassification =
  | "MATEMATIKA"
  | "TEBAK-TEBAKAN"
  | "FAKTUAL"
  | "PILIHAN_GANDA"
  | "IMAGE";

export type ExplicitIntentCategory =
  | "NEGATION"
  | "FRESH_FACT"
  | "ENTITY_TARGET"
  | "MATH"
  | "RIDDLE"
  | "IMAGE"
  | "GENERAL";

export interface RouteDecision {
  engine: EngineType;
  intentCategory: ExplicitIntentCategory;
  classification: InternalClassification;
  isNegation: boolean;
  isFreshFact: boolean;
  requestedEntityType?: string;
}

export interface RouteQuestionInput {
  question?: string;
  mode?: string;
  image?: { mimeType: string; data: string } | null;
  groqAvailable?: boolean;
  /** DeepSeek (BangunWeb) reachable & healthy; when true it outranks Groq in AUTO. */
  deepseekAvailable?: boolean;
  skipLocalChecks?: boolean;
}

/**
 * Checks if question is a riddle / tebak-tebakan based on structural and contextual analysis.
 * Adheres strictly to anti-overclassification guidelines (does not treat standard 'apa'/'siapa'/'berapa' as riddles).
 */
export function isRiddleQuestion(rawText: string): boolean {
  if (!rawText || typeof rawText !== "string") return false;
  const text = rawText.trim().toLowerCase();

  // 1. Explicit teka-teki keywords
  if (/\b(tebak-?tebakan|teka-?teki|riddle)\b/i.test(text)) {
    return true;
  }

  // 2. Personification / First-person riddle patterns
  // Clues: "aku punya...", "aku adalah...", "aku memiliki...", "aku selalu...", "aku bisa...", "tubuhku...", "badanku..."
  const hasFirstPersonClue =
    /\b(aku|diriku|tubuhku|badanku|kulitku|mataku|gigiku|leherku|warnaku|bentukku)\b/i.test(text);

  // Riddle ending questions: "apakah aku?", "siapakah aku?", "benda apakah aku?", "hewan apakah aku?", "buah apakah aku?"
  const hasRiddleEnding =
    /\b(apakah aku|siapakah aku|siapa aku|aku ini apa|benda apakah aku|benda apa aku|hewan apakah aku|binatang apakah aku|buah apakah aku|siapakah gerangan aku|tebak(?:lah)? aku|siapakah dia|apakah itu|apa jawabannya)\b/i.test(text);

  if (hasFirstPersonClue && hasRiddleEnding) {
    return true;
  }

  // Starts with "Aku adalah...", "Aku punya...", "Aku memiliki...", "Aku selalu...", "Aku bisa..."
  if (/^aku\s+(?:adalah|punya|memiliki|selalu|bisa|dapat|tidak\s+bisa|tidak\s+punya|ada\s+di|terbuat\s+dari|lahir|hidup|berwarna)\b/i.test(text)) {
    if (text.includes("?") || text.includes("apakah") || text.includes("siapakah") || text.includes("tebak")) {
      return true;
    }
  }

  // Paradox / Metaphor clues typical of Indonesian riddles (e.g. leher tanpa kepala, gigi tak bisa gigit, halaman bukan buku, datang tak pernah tiba)
  const hasParadox =
    /(?:leher.*(?:tidak|bukan).*kepala|gigi.*(?:tidak|bukan).*menggigit|halaman.*(?:tidak|bukan).*buku|datang.*(?:tidak|bukan).*tiba|dipotong.*(?:makin|malah|tambah).*panjang|makin.*diisi.*makin.*ringan|basah.*(?:saat|ketika).*mengeringkan)/i.test(text);
  if (hasParadox) {
    return true;
  }

  // 3. Classic Indonesian riddle formulas: absurd inanimate puns ("Pintu apa yang...", "Kue apa yang...")
  // or playful/pun predicates ("Hewan apa yang paling kaya?", "Buah apa kalau...").
  // Avoid matching plain factual quiz questions like "Hewan apa yang menyusui?" or "Burung apa yang tidak bisa terbang?".
  if (/^(?:kue|mobil|kereta|motor|sepeda|pintu|lemari|celana|baju|sepatu|sandal|topi|kursi|meja|lampu|kaca|jam)\s+apa\s+(?:yang|kalau|kalo|bisa|jika)\b/i.test(text)) {
    return true;
  }
  if (
    /^(?:benda|hewan|binatang|buah|pohon|ikan|burung|sayur|orang)\s+apa\s+(?:(?:kalau|kalo|jika)\b|(?:yang\s+)?(?:suka|selalu|takut|malu|rajin|kaya(?!\s+(?:akan|dengan|vitamin|protein|serat|zat|kalsium|kalium|karbohidrat|lemak|mineral|gizi|nutrisi|oksigen|energi|antioksidan|air|omega|klorofil|natrium|fosfor|sumber|budaya|flora|fauna|rempah|sejarah|kandungan))|miskin|jago|bodoh|sering|gampang|hobi|nggak\s+pernah|gak\s+pernah|namanya\s+sama|cuma\s+satu\s+huruf|paling\s+(?:suka|takut|malu|rajin|kaya|miskin|sabar|ramah|nakal|pelit|sombong|sopan|setia|santuy|hebat|galak|cengeng|romantis))\b)/i.test(text)
  ) {
    return true;
  }

  return false;
}

/**
 * Checks if question contains multiple choice options (A, B, C, D...)
 */
export function hasMultipleChoiceOptions(rawText: string): boolean {
  if (!rawText) return false;
  return parseOptionsFromQuestion(rawText).size >= 2;
}

/**
 * Checks if question requires deep Indonesian regional language or cultural knowledge
 * (Bahasa Jawa, Sunda, Aksara, Paribasan, Geguritan, Macapat) which Gemini handles with
 * significantly higher nuance and vocabulary than standard English-centric LLMs.
 */
function isRegionalLanguageQuestion(text: string): boolean {
  if (!text) return false;
  return /\b(basa\s+jawa|bahasa\s+jawa|aksara\s+jawa|hanacaraka|paribasan|tembung|geguritan|macapat|sinom|dhandhanggula|kinanthi|pocung|pangkur|undha\s+usuk|krama\s+inggil|krama\s+alus|ngoko|basa\s+sunda|bahasa\s+sunda|aksara\s+sunda|sisindiran|tatakrama\s+basa|pupuh)\b/i.test(text);
}

/**
 * Classifies input into one of the 5 internal classifications:
 * - IMAGE
 * - MATEMATIKA
 * - TEBAK-TEBAKAN
 * - PILIHAN_GANDA
 * - FAKTUAL
 */
export function classifyQuestion(input: RouteQuestionInput): InternalClassification {
  if (input.image) {
    return "IMAGE";
  }

  const cleanQuestion = (input.question || "").trim();
  if (!cleanQuestion) return "FAKTUAL";

  if (isMathQuestion(cleanQuestion)) {
    return "MATEMATIKA";
  }

  if (isRiddleQuestion(cleanQuestion)) {
    return "TEBAK-TEBAKAN";
  }

  if (hasMultipleChoiceOptions(cleanQuestion)) {
    return "PILIHAN_GANDA";
  }

  return "FAKTUAL";
}

const NEGATION_INTENT_REGEX =
  /\b(?:bukan|bukanlah|kecuali|tidak\s+termasuk|bukan\s+termasuk|bukan\s+merupakan|tidak\s+tergolong|selain\s+yang|yang\s+tidak\s+(?:merupakan|termasuk|tergolong|berasal|dimiliki|terdapat|berada|terletak|menjadi))\b/i;

const ENTITY_TARGET_ROLE_REGEX =
  /\b(?:pengawas|penyelenggara|pemeriksa|penegak|pelaksana|lembaga|badan|komisi|kementerian|bahasa\s+resmi|mata\s+uang|ibu\s*kota|penemu|pencipta|pengarang|presiden|menteri|gubernur|perdana\s+menteri)\b/i;

export function isNegationQuery(rawText: string): boolean {
  if (!rawText || typeof rawText !== "string") return false;
  return NEGATION_INTENT_REGEX.test(rawText);
}

/**
 * Classifies a query into an explicit routing intent category so downstream
 * solvers, guards, and telemetry can distinguish negation, fresh facts, and
 * target-entity/role questions without relying on ad-hoc keyword chains.
 */
export function classifyExplicitIntent(input: {
  question?: string;
  image?: unknown;
  isFreshFact?: boolean;
  isRiddle?: boolean;
  isMath?: boolean;
}): ExplicitIntentCategory {
  if (input.image) return "IMAGE";
  const q = (input.question || "").trim();
  if (!q) return "GENERAL";
  if (isNegationQuery(q)) return "NEGATION";
  const fresh = input.isFreshFact !== undefined ? input.isFreshFact : isFreshnessQuery(q);
  if (fresh) return "FRESH_FACT";
  const riddle = input.isRiddle !== undefined ? input.isRiddle : isRiddleQuestion(q);
  if (riddle) return "RIDDLE";
  const math = input.isMath !== undefined ? input.isMath : isMathQuestion(q);
  if (math) return "MATH";
  const entType = detectRequestedEntityType(q);
  if (entType && entType !== "UNKNOWN" && entType !== "NUMBER" && entType !== "BOOLEAN") {
    return "ENTITY_TARGET";
  }
  if (ENTITY_TARGET_ROLE_REGEX.test(q)) {
    return "ENTITY_TARGET";
  }
  return "GENERAL";
}

/**
 * Detects if the entire input is strictly the boolean literal "TRUE" or "FALSE" (case-insensitive).
 * X9 Boolean Literal Preservation: returns "TRUE" or "FALSE", or null if not a boolean literal.
 */
export function isBooleanLiteral(input: string | null | undefined): "TRUE" | "FALSE" | null {
  if (!input || typeof input !== "string") return null;
  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();
  if (lower === "true") return "TRUE";
  if (lower === "false") return "FALSE";
  return null;
}

/**
 * AUTO ROUTER (OPTION-FIRST PRECEDENCE):
 * 
 * 1. Image exists -> GEMINI
 * 2. Boolean literal (TRUE/FALSE) -> LOCAL (0ms deterministic preservation)
 * 3. Option Structure Detected (A, B, C, D...) ->
 *      - If local deterministic option solver matches -> LOCAL
 *      - If valid math expression with options -> LOCAL
 *      - Else -> GROQ (with GEMINI fallback) - NEVER allow direct-fact knowledge base to hijack options!
 * 4. Valid math expression -> LOCAL
 * 5. Direct Fact (verified local knowledge answer) -> LOCAL
 * 6. Riddle detected -> DEEPSEEK (Groq fallback)
 * 7. Cultural / Regional Indonesian Languages -> GEMINI
 * 8. Default Faktual -> DEEPSEEK (Groq fallback, GEMINI terakhir)
 */
export function routeQuestion(input: RouteQuestionInput): EngineType {
  // 1. IF image exists -> GEMINI
  if (input.image) {
    return "GEMINI";
  }

  const upperMode = (input.mode || "AUTO").toUpperCase();
  const isSpecializedAiMode =
    upperMode === "TEBAK LIRIK" ||
    upperMode === "TEBAK LOGO" ||
    (upperMode === "SOAL GAMBAR" && Boolean(input.image));

  if (isSpecializedAiMode) {
    const groqAvailable = input.groqAvailable !== undefined ? input.groqAvailable : isGroqAvailable();
    return groqAvailable ? "GROQ" : "GEMINI";
  }

  const cleanQuestion = (input.question || "").trim();

  const skipLocal = Boolean(input.skipLocalChecks);

  // 1b. Fast-path boolean literal -> LOCAL (0ms deterministic preservation)
  if (cleanQuestion && isBooleanLiteral(cleanQuestion)) {
    return "LOCAL";
  }

  if (!skipLocal) {
    // 1b.2 Fast-path Indonesian timezone calculation -> LOCAL
    if (cleanQuestion && solveIndonesianTimezone(cleanQuestion)) {
      return "LOCAL";
    }

    // 1b.3 Fast-path Universal Question Understanding & Multi-Hop Relational -> LOCAL
    if (cleanQuestion) {
      const frame = extractQuestionFrame(cleanQuestion);
      if (solveMultiHopRelational(frame)) {
        return "LOCAL";
      }
    }

    // 1b.4 Fast-path Deep Reasoning Graph & Knowledge Generalization (Patch #23) -> LOCAL
    if (cleanQuestion && processDeepReasoningGraph(cleanQuestion)) {
      return "LOCAL";
    }
  }

  // 1c. OPTION STRUCTURE DETECTOR (Option-First Routing)
  if (cleanQuestion) {
    const optStructure = detectOptionStructure(cleanQuestion);
    if (optStructure.hasOptions) {
      if (!skipLocal) {
        // 1c.1 Local deterministic option solver (0ms)
        if (solveLocalOptions(cleanQuestion, optStructure.options, optStructure.choiceType, optStructure.requestedCardinality)) {
          return "LOCAL";
        }
        // 1c.1b Check local general knowledge deterministic solver with options
        const optRecord = Object.fromEntries(optStructure.options);
        const gkAnswer = solveLocalGeneralKnowledge(cleanQuestion, optRecord);
        if (gkAnswer && gkAnswer.answer && !gkAnswer.answer.toLowerCase().includes("tidak pasti")) {
          return "LOCAL";
        }
        // 1c.2 Local math with options (0ms)
        if (isMathQuestion(cleanQuestion)) {
          return "LOCAL";
        }
      }
      // 1c.3 Option-aware LLM routing (never route options to direct-fact knowledge base)
      // DeepSeek-first (user decision 2026-12-15): Groq is fallback only.
      if (input.deepseekAvailable) return "DEEPSEEK";
      const groqAvailable = input.groqAvailable !== undefined ? input.groqAvailable : isGroqAvailable();
      return groqAvailable ? "GROQ" : "GEMINI";
    }
  }

  if (!skipLocal) {
    // 2. ELSE IF valid math expression -> LOCAL (0ms deterministic)
    if (cleanQuestion && isMathQuestion(cleanQuestion)) {
      return "LOCAL";
    }

    // 2b. ELSE IF verified local knowledge answer exists -> LOCAL (0ms deterministic Knowledge Graph / General Knowledge)
    if (cleanQuestion && hasLocalKnowledgeAnswer(cleanQuestion)) {
      return "LOCAL";
    }
  }

  const groqAvailable = input.groqAvailable !== undefined ? input.groqAvailable : isGroqAvailable();
  const groqHealthy = input.groqAvailable !== undefined ? groqAvailable : groqAvailable && isProviderHealthy("GROQ");

  // 3. ELSE IF riddle detected -> DeepSeek first, Groq fallback
  if (cleanQuestion && isRiddleQuestion(cleanQuestion)) {
    if (input.deepseekAvailable) return "DEEPSEEK";
    return groqHealthy ? "GROQ" : "GEMINI";
  }

  // 4. Cultural / Regional Indonesian Languages -> GEMINI
  if (cleanQuestion && isRegionalLanguageQuestion(cleanQuestion)) {
    return "GEMINI";
  }

  // 5. ELSE (Faktual / Pilihan Ganda non-math) -> DeepSeek first (2026-12-15),
  // Groq fallback bila DeepSeek gagal/timeout, Gemini terakhir.
  if (input.deepseekAvailable) {
    return "DEEPSEEK";
  }
  if (groqHealthy) {
    return "GROQ";
  }

  return "GEMINI";
}

export function routeQuestionWithIntent(input: RouteQuestionInput): RouteDecision {
  const q = (input.question || "").trim();
  const isNegation = Boolean(!input.image && q && isNegationQuery(q));
  const isFreshFact = Boolean(!input.image && q && isFreshnessQuery(q));
  const requestedEntityType = !input.image && q ? detectRequestedEntityType(q) : undefined;
  const intentCategory = classifyExplicitIntent({
    question: q,
    image: input.image,
    isFreshFact,
  });
  const classification = classifyQuestion(input);
  const engine = routeQuestion(input);
  return {
    engine,
    intentCategory,
    classification,
    isNegation,
    isFreshFact,
    ...(requestedEntityType && requestedEntityType !== "UNKNOWN" ? { requestedEntityType } : {}),
  };
}
