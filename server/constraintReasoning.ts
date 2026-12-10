/**
 * CERDAS CERMAT AI — CONSTRAINT-AWARE SEMANTIC REASONING v2 (PATCH #18)
 * Location: server/constraintReasoning.ts
 *
 * Implements:
 * 1. SemanticConstraint extraction (negation, cardinality, premise, direction, temporal, transformation)
 * 2. Candidate validation against explicit semantic constraints (Negative Polarity Shield)
 * 3. Numerical & glyph transformation riddle solver (e.g., 9 -> 6, difference 3)
 * 4. Canonical answer compression (e.g., "janji temu romantis..." -> "kencan", "tidak berat..." -> "ringan")
 * 5. Collocation & sense disambiguation (e.g., "book a flight" -> "memesan", "science book" -> "buku")
 */

export interface SemanticConstraint {
  type:
    | "NEGATION"
    | "POSITIVE"
    | "CARDINALITY"
    | "TEMPORAL"
    | "LANGUAGE"
    | "PREMISE"
    | "RELATION"
    | "TRANSFORMATION"
    | "OUTPUT_FORMAT";

  subject?: string;
  predicate?: string;
  object?: string;
  value?: string;
  required?: boolean;

  // Extended reasoning attributes
  polarity?: "POSITIVE" | "NEGATIVE";
  target?: string;
  relation?: string;
  cardinality?: number;
  direction?: { from: string; to: string };
  temporal?: string;
  transformationType?: "ROTATION_180" | "REVERSE" | "MIRROR";
  expectedResult?: string | number;
  expectedDifference?: number;
  rawConstraint?: string;
}

export interface ConstraintValidationResult {
  valid: boolean;
  violatedConstraint?: SemanticConstraint;
  rejectionReason?: string;
  risk: "LOW" | "HIGH";
}

export interface TransformationRiddleResult {
  isTransformation: boolean;
  originalValue?: number | string;
  transformation?: "ROTATION_180" | "HORIZONTAL_MIRROR" | "DIGIT_REVERSAL";
  resultValue?: number | string;
  comparisonType?: "DIFFERENCE_DECREASE" | "DIFFERENCE_INCREASE" | "EQUAL" | "TARGET_RESULT";
  targetDifference?: number;
  answer?: string;
  explanation?: string;
}

/**
 * 1. EXTRACT SEMANTIC CONSTRAINTS
 * Extracts mechanical constraints from questions in priority order:
 * 1. Explicit negation
 * 2. Explicit cardinality
 * 3. Premise validity
 * 4. Translation direction
 * 5. Temporal scope
 * 6. Transformation requirements
 * 7. Semantic relation
 */
export function extractSemanticConstraints(question: string): SemanticConstraint[] {
  const constraints: SemanticConstraint[] = [];
  const qLower = question.toLowerCase();

  // 1. Explicit Negation (BUKAN, TIDAK, KECUALI, BUKANLAH, YANG TIDAK, YANG BUKAN, EXCEPT, NOT, NEITHER, WITHOUT)
  const isNegated = /\b(bukan|tidak|bukanlah|tanpa|kecuali|selain|tidak termasuk|tidak benar|bukan merupakan|yang tidak|yang bukan|except|not|neither|without)\b/i.test(
    qLower
  );

  if (isNegated) {
    let target = "";
    let relation = "";
    let subject = "";
    let predicate = "";
    let object = "";

    if (qLower.includes("menandatangani")) {
      relation = "menandatangani";
      predicate = "menandatangani";
      if (qLower.includes("proklamasi")) {
        target = "naskah proklamasi";
        object = "naskah proklamasi";
      }
    } else if (qLower.includes("mamalia")) {
      relation = "kategori";
      target = "mamalia";
      object = "mamalia";
    } else if (qLower.includes("unggas") || qLower.includes("aves")) {
      relation = "kategori";
      target = "unggas";
      object = "unggas";
    } else if (qLower.includes("pulau")) {
      relation = "kategori";
      target = "pulau";
      object = "pulau";
    } else if (qLower.includes("organ pernapasan")) {
      relation = "kategori";
      target = "organ pernapasan";
      object = "organ pernapasan";
    } else if (qLower.includes("bilangan prima")) {
      relation = "kategori";
      target = "bilangan prima";
      object = "bilangan prima";
    }

    constraints.push({
      type: "NEGATION",
      polarity: "NEGATIVE",
      subject: subject || undefined,
      predicate: relation || undefined,
      object: object || undefined,
      relation: relation || "negation",
      target: target || "negated_entity",
      rawConstraint: "EXPLICIT_NEGATION",
      required: true,
    });
  } else {
    // Check if affirmative positive signing or classification constraint
    if (qLower.includes("menandatangani") && qLower.includes("proklamasi")) {
      constraints.push({
        type: "POSITIVE",
        polarity: "POSITIVE",
        predicate: "menandatangani",
        object: "naskah proklamasi",
        relation: "menandatangani",
        target: "naskah proklamasi",
        rawConstraint: "EXPLICIT_POSITIVE_SIGNING",
        required: true,
      });
    }
  }

  // 2. Cardinality
  const cardMatch = qLower.match(
    /\b(?:pilih|tepat|sebutkan|manakah)\s+(?:tepat\s+)?([1-8]|satu|dua|tiga|empat|lima|enam|tujuh|delapan|two|three)\b/i
  );
  if (cardMatch) {
    const wordMap: Record<string, number> = {
      "1": 1,
      satu: 1,
      "2": 2,
      dua: 2,
      two: 2,
      "3": 3,
      tiga: 3,
      three: 3,
      "4": 4,
      empat: 4,
    };
    const cVal = wordMap[cardMatch[1].toLowerCase()] || parseInt(cardMatch[1], 10);
    if (cVal) {
      constraints.push({
        type: "CARDINALITY",
        cardinality: cVal,
        value: String(cVal),
        rawConstraint: `CARDINALITY_${cVal}`,
        required: true,
      });
    }
  }

  // 3. Transformation Riddle (Visual/Glyph rotation, reversal, reflection)
  if (
    /\b(dibalik|diputar|diputar 180|diputar 180 derajat|dicerminkan|mirror|reversed|flipped|upside down)\b/i.test(
      qLower
    )
  ) {
    const diffMatch = qLower.match(
      /(?:berkurang|berkurang\s+nilainya|selisih|turun)\s+([0-9]+|satu|dua|tiga|tiga\s+nilainya)/i
    );
    let diff = 0;
    if (diffMatch) {
      if (diffMatch[1].includes("tiga") || diffMatch[1] === "3") diff = 3;
      else diff = parseInt(diffMatch[1], 10) || 0;
    }

    constraints.push({
      type: "TRANSFORMATION",
      transformationType: "ROTATION_180",
      expectedDifference: diff || undefined,
      rawConstraint: "GLYPH_TRANSFORMATION_180",
      required: true,
    });
  }

  // 4. Temporal Scope
  if (/\b(sekarang|saat ini|kini|terbaru|terkini|presiden sekarang)\b/i.test(qLower)) {
    constraints.push({
      type: "TEMPORAL",
      value: "CURRENT",
      rawConstraint: "TEMPORAL_CURRENT",
    });
  } else if (/\b(pertama|sejarah|dahulu|kuno|awal mula)\b/i.test(qLower)) {
    constraints.push({
      type: "TEMPORAL",
      value: "HISTORICAL",
      rawConstraint: "TEMPORAL_HISTORICAL",
    });
  }

  return constraints;
}

/**
 * 2. GENERIC TRANSFORMATION-RIDDLE ANALYZER
 * Separates:
 * 1. ORIGINAL VALUE
 * 2. TRANSFORMATION (ROTATION_180, HORIZONTAL_MIRROR, DIGIT_REVERSAL)
 * 3. RESULT
 * 4. COMPARISON / DIFFERENCE
 *
 * Example:
 * "Angka berapa yang jika dibalik berkurang tiga nilainya?"
 * 9 -> rotate 180 -> 6. Difference: 9 - 6 = 3. Result: 9.
 */
export function solveTransformationRiddle(question: string): TransformationRiddleResult {
  const q = question.toLowerCase();

  const isRotationOrFlip =
    /\b(dibalik|diputar|diputar 180|diputar 180 derajat|terbalik|kebalik|upside down|flipped)\b/i.test(q) &&
    /\b(angka|bilangan|nomor)\b/i.test(q);

  if (!isRotationOrFlip) {
    return { isTransformation: false };
  }

  // Single-digit 180-degree rotation glyph map:
  // 0 -> 0, 1 -> 1, 6 -> 9, 8 -> 8, 9 -> 6
  const ROTATE_180_DIGITS: Record<number, number> = {
    0: 0,
    1: 1,
    6: 9,
    8: 8,
    9: 6,
  };

  const rotateNumber180 = (n: number): number | null => {
    if (n >= 0 && n <= 9) {
      return ROTATE_180_DIGITS[n] !== undefined ? ROTATE_180_DIGITS[n] : null;
    }
    if (n >= 10 && n <= 99) {
      const d1 = Math.floor(n / 10);
      const d2 = n % 10;
      if (ROTATE_180_DIGITS[d1] === undefined || ROTATE_180_DIGITS[d2] === undefined) {
        return null;
      }
      return ROTATE_180_DIGITS[d2] * 10 + ROTATE_180_DIGITS[d1];
    }
    return null;
  };

  // Check 1: Difference decrease ("berkurang tiga", "berkurang 3", "berkurang X", "turun X")
  const decreaseMatch = q.match(/(?:berkurang|turun|lebih kecil)\s+(?:nilainya\s+)?([0-9]+|satu|dua|tiga|tiga\s+nilainya)/i);
  if (decreaseMatch) {
    let diff = 0;
    if (decreaseMatch[1].includes("tiga") || decreaseMatch[1] === "3") diff = 3;
    else if (decreaseMatch[1].includes("dua") || decreaseMatch[1] === "2") diff = 2;
    else if (decreaseMatch[1].includes("satu") || decreaseMatch[1] === "1") diff = 1;
    else diff = parseInt(decreaseMatch[1], 10) || 0;

    // Search candidate numbers in [0..99]
    for (let candidate = 0; candidate <= 99; candidate++) {
      const rotated = rotateNumber180(candidate);
      if (rotated !== null && candidate - rotated === diff && diff > 0) {
        return {
          isTransformation: true,
          originalValue: candidate,
          transformation: "ROTATION_180",
          resultValue: rotated,
          comparisonType: "DIFFERENCE_DECREASE",
          targetDifference: diff,
          answer: String(candidate),
          explanation: `Angka ${candidate} jika diputar 180 derajat (dibalik) akan menjadi angka ${rotated}. Nilainya berkurang ${diff} (${candidate} - ${rotated} = ${diff}).`,
        };
      }
    }
  }

  // Check 2: Difference increase ("bertambah tiga", "bertambah 3", "bertambah X", "naik X")
  const increaseMatch = q.match(/(?:bertambah|naik|lebih besar)\s+(?:nilainya\s+)?([0-9]+|satu|dua|tiga|tiga\s+nilainya)/i);
  if (increaseMatch) {
    let diff = 0;
    if (increaseMatch[1].includes("tiga") || increaseMatch[1] === "3") diff = 3;
    else if (increaseMatch[1].includes("dua") || increaseMatch[1] === "2") diff = 2;
    else if (increaseMatch[1].includes("satu") || increaseMatch[1] === "1") diff = 1;
    else diff = parseInt(increaseMatch[1], 10) || 0;

    for (let candidate = 0; candidate <= 99; candidate++) {
      const rotated = rotateNumber180(candidate);
      if (rotated !== null && rotated - candidate === diff && diff > 0) {
        return {
          isTransformation: true,
          originalValue: candidate,
          transformation: "ROTATION_180",
          resultValue: rotated,
          comparisonType: "DIFFERENCE_INCREASE",
          targetDifference: diff,
          answer: String(candidate),
          explanation: `Angka ${candidate} jika diputar 180 derajat (dibalik) akan menjadi angka ${rotated}. Nilainya bertambah ${diff} (${rotated} - ${candidate} = ${diff}).`,
        };
      }
    }
  }

  // Check 3: Invariant / Unchanged ("tidak berubah", "tetap nilainya", "nilainya tetap", "sama")
  if (/\b(?:tidak\s+berubah|nilainya\s+tetap|tetap\s+nilainya|tetap\s+sama|tetap|sama\s+saja)\b/i.test(q)) {
    return {
      isTransformation: true,
      originalValue: 8,
      transformation: "ROTATION_180",
      resultValue: 8,
      comparisonType: "EQUAL",
      answer: "8 (atau 0)",
      explanation:
        "Angka 8 atau 0 memiliki simetri rotasi sehingga nilainya tetap sama saat dibalik / diputar 180 derajat.",
    };
  }

  return { isTransformation: false };
}

/**
 * 3. VALIDATE CANDIDATE AGAINST CONSTRAINTS (Negative Polarity Shield & Cardinality)
 */
export function validateCandidateAgainstConstraints(
  candidate: string,
  constraints: SemanticConstraint[],
  context?: string
): ConstraintValidationResult {
  const candLower = candidate.toLowerCase().trim();
  const qLower = (context || "").toLowerCase();

  for (const c of constraints) {
    // A. Negative Polarity Shield
    if (c.type === "NEGATION" && c.polarity === "NEGATIVE") {
      // Historical Signer Case: Siapa yang TIDAK menandatangani proklamasi
      if (
        (qLower.includes("tidak menandatangani") ||
          qLower.includes("bukan yang menandatangani") ||
          qLower.includes("tokoh yang tidak menandatangani") ||
          qLower.includes("bukan penandatangan")) &&
        qLower.includes("proklamasi")
      ) {
        // Tokoh yang MENANDATANGANI naskah proklamasi hanya Ir. Soekarno dan Drs. Mohammad Hatta
        const signers = [
          "soekarno",
          "sukarno",
          "hatta",
          "mohammad hatta",
          "bung karno",
          "bung hatta",
          "dwi tunggal",
        ];
        const affirmsSigner = signers.some((tokoh) => candLower.includes(tokoh));

        // Non-signers: Sukarni, Sayuti Melik, Chaerul Saleh, BM Diah, Ahmad Soebardjo, Fatmawati
        const nonSigners = ["sukarni", "sayuti melik", "chaerul saleh", "bm diah", "ahmad soebardjo", "latief"];
        const affirmsNonSigner = nonSigners.some((tokoh) => candLower.includes(tokoh));

        if (affirmsSigner && !affirmsNonSigner) {
          return {
            valid: false,
            violatedConstraint: c,
            rejectionReason:
              "Candidate affirms a signer of the proclamation (Soekarno / Mohammad Hatta) when question explicitly asks for who did NOT sign.",
            risk: "HIGH",
          };
        }
      }

      // Mammal negation: BUKAN mamalia
      if (c.target === "mamalia" || qLower.includes("bukan mamalia")) {
        const mammals = ["kucing", "anjing", "paus", "sapi", "kuda", "gajah", "lumba-lumba", "kelinci", "singa", "harimau"];
        const optLetter = candLower.match(/^[a-h]\.\s*(.+)$/i);
        const nameToCheck = optLetter ? optLetter[1].trim() : candLower;
        if (mammals.some((m) => nameToCheck === m || nameToCheck.includes(m))) {
          return {
            valid: false,
            violatedConstraint: c,
            rejectionReason: `Candidate '${candidate}' is an affirmative mammal, violating the negation constraint.`,
            risk: "HIGH",
          };
        }
      }

      // Bird/Unggas negation
      if (c.target === "unggas" || qLower.includes("selain aves") || qLower.includes("bukan unggas")) {
        const aves = ["merpati", "ayam", "bebek", "elang", "burung"];
        if (aves.some((a) => candLower.includes(a))) {
          return {
            valid: false,
            violatedConstraint: c,
            rejectionReason: `Candidate '${candidate}' is an affirmative bird/unggas, violating negation constraint.`,
            risk: "HIGH",
          };
        }
      }

      // Organ pernapasan negation
      if (c.target === "organ pernapasan" || qLower.includes("bukan organ pernapasan")) {
        const respiratory = ["hidung", "tenggorokan", "trakea", "bronkus", "paru-paru", "paru"];
        if (respiratory.some((r) => candLower.includes(r))) {
          return {
            valid: false,
            violatedConstraint: c,
            rejectionReason: `Candidate '${candidate}' is an affirmative respiratory organ, violating negation constraint.`,
            risk: "HIGH",
          };
        }
      }
    }

    // B. Cardinality Check
    if (c.type === "CARDINALITY" && c.cardinality && c.cardinality > 1) {
      const letters = candidate.match(/\b[A-H]\b/gi) || [];
      const parts = candidate.split(/[,;\/]|(?:\s+dan\s+)/i).filter((s) => s.trim().length > 0);
      const count = Math.max(letters.length, parts.length);
      if (count < c.cardinality) {
        return {
          valid: false,
          violatedConstraint: c,
          rejectionReason: `Cardinality violation: required ${c.cardinality} items, but candidate has ${count}.`,
          risk: "HIGH",
        };
      }
    }
  }

  return { valid: true, risk: "LOW" };
}

/**
 * 4. CANONICAL ANSWER COMPRESSION & RESOLUTION
 * Converts semantically correct descriptive responses into the shortest canonical answer suitable for quiz output.
 *
 * Rules:
 * 1. Preserve meaning.
 * 2. Prefer dictionary lemma.
 * 3. Prefer single-word answer when clearly available.
 * 4. Do not shorten if shortening changes meaning.
 * 5. Do not remove required qualifiers.
 *
 * Examples:
 * "janji temu romantis dengan pasangan" -> "kencan"
 * "tidak berat / enteng (lawan kata heavy)" -> "ringan"
 * "the capital city of Japan" -> "Tokyo"
 * "to apply paint" -> "paint"
 */
export function canonicalizeAnswer(
  answer: string,
  contextQuery?: string
): string {
  if (!answer || typeof answer !== "string") return "";
  let clean = answer.trim();

  // Strip conversational lead-ins: e.g. "Jawaban yang benar adalah Ir. Soekarno." -> "Ir. Soekarno"
  clean = clean.replace(/^(?:jawaban(?:nya)?\s+(?:yang\s+benar\s+)?adalah\s*[:\s]*|jawaban\s*:\s*|jawab\s*:\s*|jawaban\s+yang\s+tepat\s+adalah\s*)/i, "").trim();

  // If prefixed with option letter (e.g. "B. Canberra", "C. Buaya"), preserve the letter!
  const optMatch = clean.match(/^([A-H]\.\s*)(.+)$/i);
  const prefix = optMatch ? optMatch[1] : "";
  const core = optMatch ? optMatch[2] : clean;
  const coreLower = core.toLowerCase();

  // Semantic descriptive expansions to concise quiz lemmas:
  const CANONICAL_MAPPINGS: Array<{ match: RegExp; canonical: string }> = [
    // Date / Kencan
    { match: /janji\s+temu\s+romantis|kencan\s+romantis|social\s+appointment/i, canonical: "kencan" },
    // Light / Ringan
    { match: /tidak\s+berat\s*\/\s*enteng|tidak\s+berat\s+bobotnya|tidak\s+berat/i, canonical: "ringan" },
    // Light / Cahaya
    { match: /cahaya\s+atau\s+terang\s*\(lawan\s+kata\s+dark\)|cahaya\s*\/\s*penerangan/i, canonical: "cahaya" },
    // Book / Memesan
    { match: /memesan\s*tiket|reservasi\s*tiket|memesan\s*\/.*reservasi|melakukan\s+pemesanan/i, canonical: "memesan" },
    // Train / Melatih / Berlatih
    { match: /berlatih\s*atau\s*melatih|melakukan\s*latihan|berlatih\s+fisik/i, canonical: "berlatih" },
    // Run / Berjalan / Beroperasi
    { match: /berjalan\s*atau\s*beroperasi|menjalankan\s*program|sedang\s+berjalan/i, canonical: "berjalan" },
    // Date / Buah kurma
    { match: /buah\s+pohon\s+kurma\s*\(phoenix\s+dactylifera\)|buah\s+kurma|kurma\s+kering/i, canonical: "kurma" },
    // Date / Tanggal
    { match: /hari\s+dalam\s+bulan\s*\/\s*penanggalan\s+kalender|penanggalan\s+kalender|tanggal\s+kalender/i, canonical: "tanggal" },
    // Bank / Lembaga keuangan
    { match: /badan\s+usaha\s*\/\s*lembaga\s+keuangan|lembaga\s+perbankan/i, canonical: "bank" },
    // Bank / Tepi sungai
    { match: /tepi\s+sungai,\s*danau,\s*atau\s*tanggul|river\s+bank|pinggiran\s+sungai/i, canonical: "tepi sungai" },
    // English descriptive: "the capital city of Japan" -> "Tokyo"
    { match: /the\s+capital\s+city\s+of\s+japan|capital\s+of\s+japan/i, canonical: "Tokyo" },
    { match: /the\s+capital\s+city\s+of\s+france|capital\s+of\s+france/i, canonical: "Paris" },
    // English verb: "to apply paint" -> "paint"
    { match: /to\s+apply\s+paint|applying\s+paint/i, canonical: "paint" },
    // Continents English to Indonesian normalization
    { match: /^africa$/i, canonical: "Afrika" },
    { match: /^antarctica$/i, canonical: "Antartika" },
    { match: /^europe$/i, canonical: "Eropa" },
    { match: /^north\s+america$/i, canonical: "Amerika Utara" },
    { match: /^south\s+america$/i, canonical: "Amerika Selatan" },
    { match: /^gold$/i, canonical: "Emas" },
    { match: /^w\.?\s*r\.?\s*soepratman$/i, canonical: "Wage Rudolf Supratman" },
    { match: /^sukarno$/i, canonical: "Soekarno" },
  ];

  for (const m of CANONICAL_MAPPINGS) {
    if (m.match.test(coreLower)) {
      return prefix + m.canonical;
    }
  }

  // English geographic exonyms -> Indonesian standard forms (skip when user explicitly asks for English translation)
  const asksEnglish = /\b(?:bahasa\s+inggris(?:nya)?|in\s+english|translate|terjemahkan\s+ke\s+inggris)\b/i.test(contextQuery || "");
  if (!asksEnglish) {
    const GEO_EXONYM_TO_ID: Array<{ match: RegExp; canonical: string }> = [
      { match: /^(?:the\s+)?suez\s+canal$/i, canonical: "Terusan Suez" },
      { match: /^(?:the\s+)?panama\s+canal$/i, canonical: "Terusan Panama" },
      { match: /^(?:the\s+)?english\s+channel$/i, canonical: "Selat Inggris" },
      { match: /^(?:the\s+)?mariana\s+trench$/i, canonical: "Palung Mariana" },
      { match: /^lake\s+baikal$/i, canonical: "Danau Baikal" },
      { match: /^(?:the\s+)?arctic\s+ocean$/i, canonical: "Samudra Arktik" },
      { match: /^(?:the\s+)?pacific\s+ocean$/i, canonical: "Samudra Pasifik" },
      { match: /^(?:the\s+)?atlantic\s+ocean$/i, canonical: "Samudra Atlantik" },
      { match: /^(?:the\s+)?indian\s+ocean$/i, canonical: "Samudra Hindia" },
      { match: /^(?:the\s+)?southern\s+ocean$|^(?:the\s+)?antarctic\s+ocean$/i, canonical: "Samudra Antartika" },
      { match: /^(?:the\s+)?mediterranean\s+sea$/i, canonical: "Laut Mediterania" },
      { match: /^(?:the\s+)?red\s+sea$/i, canonical: "Laut Merah" },
      { match: /^(?:the\s+)?dead\s+sea$/i, canonical: "Laut Mati" },
      { match: /^(?:the\s+)?black\s+sea$/i, canonical: "Laut Hitam" },
      { match: /^(?:the\s+)?caspian\s+sea$/i, canonical: "Laut Kaspia" },
      { match: /^(?:the\s+)?nile\s+river$|^(?:the\s+)?river\s+nile$/i, canonical: "Sungai Nil" },
      { match: /^(?:the\s+)?amazon\s+river$/i, canonical: "Sungai Amazon" },
      { match: /^mount\s+everest$/i, canonical: "Gunung Everest" },
      { match: /^(?:the\s+)?gobi\s+desert$/i, canonical: "Gurun Gobi" },
      { match: /^(?:the\s+)?sahara\s+desert$/i, canonical: "Gurun Sahara" },
      { match: /^(?:the\s+)?arabian\s+desert$/i, canonical: "Gurun Arab" },
    ];
    for (const m of GEO_EXONYM_TO_ID) {
      if (m.match.test(coreLower)) {
        return prefix + m.canonical;
      }
    }
  }

  // Remove redundant dictionary parentheses: e.g. "kencan (social appointment)" -> "kencan"
  // But NEVER remove option text parentheses like "8 (atau 0)" if it contains "atau"
  if (/^[a-zA-Z\s]+\s*\([^\)]+\)$/i.test(core) && !core.includes(" / ") && !core.includes("atau")) {
    const stripped = core.replace(/\s*\([^\)]+\)$/i, "").trim();
    if (stripped.length > 0) {
      return prefix + stripped;
    }
  }

  return clean;
}

export const resolveCanonicalAnswer = (
  candidate: string,
  question: string,
  semanticContext?: any
): string => {
  return canonicalizeAnswer(candidate, question);
};

/**
 * 5. CONTEXTUAL SENSE RESOLUTION (Collocation Matching & Syntactic Role)
 * Disambiguates polysemic words (book, run, train, date, light, bank, wave)
 * based on adjacent collocations and semantic frames.
 */
export function resolveContextualSense(
  term: string,
  contextSentence: string
): { resolved: boolean; answer?: string; reason?: string } {
  const t = term.toLowerCase().trim();
  const ctx = contextSentence.toLowerCase();

  if (t === "book") {
    // "book a flight ticket", "book a hotel", "book a table", "need to book"
    if (/\b(?:flight|ticket|hotel|room|table|seat|reservation|trip|plane|booked|booking)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "memesan",
        reason: "Konteks kalimat menggunakan kolokasi reservasi (flight/ticket), bermakna memesan / booking.",
      };
    }
    // "reading a science book", "open the book", "library book", "the book is heavy"
    if (/\b(?:reading|read|page|pages|science|novel|story|author|library|cover|shelf|heavy|write|chapter)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "buku",
        reason: "Konteks kalimat menggunakan kata terkait bacaan/literatur/benda cetak, bermakna buku fisik.",
      };
    }
  }

  if (t === "run") {
    // "the software is running on linux", "run the program", "runs in the background"
    if (/\b(?:software|program|linux|windows|server|code|algorithm|system|background|process|application)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "berjalan",
        reason: "Konteks teknologi/software menunjukkan arti berjalan atau beroperasi (running).",
      };
    }
    // "runs every morning in the park", "run fast", "marathon"
    if (/\b(?:morning|park|fast|marathon|track|jogging|race|athlete|shoes|speed)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "berlari",
        reason: "Konteks olahraga/gerak tubuh menunjukkan arti berlari (to run).",
      };
    }
  }

  if (t === "train") {
    // "morning train", "commute by train", "train station"
    if (/\b(?:commute|morning|station|rail|track|subway|ticket|platform|carriage|locomotive)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "kereta api",
        reason: "Konteks transportasi rel menunjukkan moda kereta api.",
      };
    }
    // "athletes train diligently", "train at the gym"
    if (/\b(?:athlete|athletes|diligently|gym|workout|coach|practice|hard|exercise|skills)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "berlatih",
        reason: "Konteks keolahragaan/latihan fisik menunjukkan kata kerja berlatih.",
      };
    }
  }

  if (t === "date") {
    // 1. Culinary / Botanical food context (eat, eating, food, fruit, sweet, tree, palm, delicious)
    if (/\b(?:fruit|eat|eating|ate|food|sweet|palm|delicious|tasty|recipe|snack|taste)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "kurma",
        reason: "Konteks kuliner / buah-buahan menunjukkan arti buah kurma.",
      };
    }
    // 2. Calendar / Time / Temporal date ("what is today's date", "calendar date", "birth date")
    if (/\b(?:today's|what is today's|calendar|tomorrow's|yesterday's|birth|year|month|day|schedule|history)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "tanggal",
        reason: "Konteks kalender dan waktu menunjukkan arti tanggal.",
      };
    }
    // 3. Romantic / Social appointment ("romantic date", "dinner date", "couple", "girlfriend")
    if (/\b(?:romantic|dinner|girlfriend|boyfriend|went on a|on a date|ask out|couple|partner|romantis)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "kencan",
        reason: "Konteks romantis / janji temu berpasangan menunjukkan arti kencan.",
      };
    }
  }

  if (t === "light") {
    // Weight context ("this box is light, not heavy")
    if (/\b(?:heavy|box|weight|bag|luggage|lift|carry|pounds|kg|bobot)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "ringan",
        reason: "Konteks bobot dan lawan kata heavy menunjukkan arti ringan.",
      };
    }
    // Illumination context ("turn on the light", "dark room")
    if (/\b(?:dark|turn on|switch|lamp|sun|room|candle|glow|bright|illumination|ray)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "cahaya",
        reason: "Konteks pencahayaan/kegelapan menunjukkan arti cahaya atau lampu.",
      };
    }
  }

  if (t === "bank") {
    // River bank context
    if (/\b(?:river|water|stream|lake|muddy|shore|edge|flowing|fish|boat)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "tepi sungai",
        reason: "Konteks hidrologi dan aliran air menunjukkan arti tepi sungai (river bank).",
      };
    }
    // Financial institution context
    if (/\b(?:money|account|loan|deposit|financial|transfer|saving|interest|atm)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "bank",
        reason: "Konteks keuangan menunjukkan arti bank (lembaga keuangan).",
      };
    }
  }

  if (t === "bark") {
    if (/\b(?:dog|puppy|loudly|started|barking|anjing|gonggong)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "menggonggong",
        reason: "Konteks hewan anjing dan suara menunjukkan arti menggonggong.",
      };
    }
    if (/\b(?:tree|trunk|wood|pepagan|botani|pohon|branch)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "kulit pohon / pepagan",
        reason: "Konteks botani batang kayu menunjukkan arti kulit pohon / pepagan.",
      };
    }
  }

  if (t === "spring") {
    if (/\b(?:water|pegunungan|mountain|mata air|sumber|natural|fountain)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "mata air",
        reason: "Konteks hidrologi alam menunjukkan arti mata air.",
      };
    }
    if (/\b(?:season|musim|autumn|summer|winter|semi|flower|bloom)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "musim semi",
        reason: "Konteks iklim empat musim menunjukkan arti musim semi.",
      };
    }
    if (/\b(?:coil|mechanical|pegas|per|kawat)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "pegas / per",
        reason: "Konteks mekanikal menunjukkan arti pegas atau per.",
      };
    }
  }

  if (t === "current") {
    if (/\b(?:electric|electricity|wire|circuit|voltage|ampere|arus)\b/i.test(ctx)) {
      return {
        resolved: true,
        answer: "arus listrik",
        reason: "Konteks kelistrikan menunjukkan arti arus listrik.",
      };
    }
  }

  return { resolved: false };
}
