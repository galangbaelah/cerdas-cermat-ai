/**
 * Shared question-target parser (architecture stage 1, shadow mode).
 *
 * Pure and dependency-free so the same contract can run on the server today
 * and in the browser later without duplicating target regexes. It only
 * describes what a question asks for; it never answers the question.
 */

export type QuestionTargetKind = "fact" | "calculation" | "choice" | "follow_up" | "unknown";
export type RelationOwner = "entity" | "container_country" | "donor" | "recipient" | "unknown";
export type TemporalFreshness = "static" | "dated" | "live" | "unknown";

export interface QuestionTarget {
  rawKind: QuestionTargetKind;
  entityText?: string;
  entityId?: string;
  entityType?: string;
  relation?: string;
  relationOwner?: RelationOwner;
  answerType?: string;
  answerUnit?: string;
  negated: boolean;
  /** Kuantor soal (v1.4.36): semua / tidak semua-sebagian / tepat N / tak terbaca. */
  quantifier?: "all" | "partial" | "exact" | "none" | "unknown";
  /** Polaritas predikat yang ditanyakan (v1.4.36). */
  polarity?: "positive" | "negated";
  temporal?: {
    asOf?: string;
    freshness: TemporalFreshness;
  };
  choices?: string[];
  knowns: Array<{ name: string; value: string; unit?: string }>;
  confidence: number;
  ambiguities: string[];
}

export interface QuestionTargetContext {
  previousEntityText?: string;
  previousRelation?: string;
}

const QUESTION_WORDS = new Set([
  "apa", "apakah", "siapa", "siapakah", "mana", "manakah", "berapa", "berapakah",
  "kapan", "mengapa", "kenapa", "bagaimana", "berikut", "berikutnya",
]);

function normalizeSpaces(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function stripChoices(question: string): { stem: string; choices?: string[] } {
  const marker = question.search(/(?:^|\s)A\.\s+/);
  if (marker < 0) return { stem: question.trim() };
  const stem = question.slice(0, marker).trim();
  const tail = question.slice(marker).trim();
  const parts = tail.split(/\s+(?=[A-H]\.\s+)/).map((part) => part.replace(/^[A-H]\.\s+/, "").trim());
  return parts.length >= 2 ? { stem, choices: parts } : { stem: question.trim() };
}

function cleanEntity(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  let text = normalizeSpaces(raw)
    .replace(/[?.!,;:]+$/g, "")
    .replace(/^(?:yang|adalah|merupakan|ialah)\s+/i, "")
    .replace(/^(?:negara|resmi)\s+/i, "")
    .replace(/^(?:negara|resmi)\s+/i, "")
    .replace(/\s+(?:adalah|merupakan|ialah|disebut|dinamakan)$/i, "")
    .trim();
  // Drop trailing temporal/container qualifiers that identify rather than name.
  text = text.replace(/\s+(?:dulu|sekarang|saat ini)$/i, "").trim();
  if (!text || QUESTION_WORDS.has(text.toLowerCase())) return undefined;
  if (/^(?:negara|kota|bahasa|mata uang|ibu kota)(?:\s+(?:apa|mana|manakah))?$/i.test(text)) return undefined;
  return text;
}

function capitalizedEntity(stem: string): string | undefined {
  const matches = stem.match(/\b(?:[A-Z][\p{L}'-]+)(?:\s+(?:[A-Z][\p{L}'-]+|Kuno|Baru|Utara|Selatan|Timur|Barat))*/gu) ?? [];
  const candidates = matches
    .map((match) => cleanEntity(match))
    .filter((match): match is string => Boolean(match))
    .filter((match) => !/^(?:Apa|Siapa|Berapa|Berikut|Kecuali|Jika|Diketahui|Turunan|Organel|Organ|Dinasti|Ibu|Bahasa|Mata|Negara|Konsentrasi|Nilai|Lalu)$/.test(match));
  return candidates.sort((a, b) => b.length - a.length)[0];
}

function entityAfter(stem: string, pattern: RegExp): string | undefined {
  const match = stem.match(pattern);
  return cleanEntity(match?.[1]);
}

function entityBefore(stem: string, pattern: RegExp): string | undefined {
  const match = stem.match(pattern);
  return cleanEntity(match?.[1]);
}

function extractFirstOfficeEntity(stem: string): string | undefined {
  const cleaned = normalizeSpaces(stem).replace(/[?.!,;:]+$/g, "").trim();
  if (!cleaned) return undefined;
  // Restrictive relative clauses ("presiden pertama yang bergigi") and IKN
  // milestone queries must not collapse to the plain inaugural officeholder.
  if (/\bpertama\s+yang\b/i.test(cleaned)) return undefined;
  if (/\b(?:ikn|ibu\s*kota\s+nusantara|ibu\s*kota\s+baru)\b/i.test(cleaned)) return undefined;

  const officeAlternation = "(wakil\\s+presiden|wapres|perdana\\s+menteri|presiden|kapolri|menteri|gubernur|raja|sultan)";
  const canonicalRole = (rawRole: string): string => {
    const lower = normalizeSpaces(rawRole).toLowerCase();
    if (lower === "wakil presiden" || lower === "wapres") return "Wakil Presiden";
    if (lower === "perdana menteri") return "Perdana Menteri";
    return lower.replace(/\b\p{L}/gu, (ch) => ch.toUpperCase());
  };
  const cleanPolity = (rawPolity: string | undefined): string | undefined => {
    if (!rawPolity) return undefined;
    let polity = normalizeSpaces(rawPolity)
      .replace(/^(?:di|dari|untuk|pada|oleh)\s+/i, "")
      .replace(/\s+(?:pertama|adalah|merupakan|ialah|dulu|sekarang|saat ini|itu|tersebut|siapa|siapakah)$/i, "")
      .replace(/\s+(?:yang\s+)?pertama$/i, "")
      .trim();
    if (/^negara\s+(?!kesatuan\b)/i.test(polity)) {
      polity = polity.replace(/^negara\s+/i, "").trim();
    }
    if (!polity || QUESTION_WORDS.has(polity.toLowerCase())) return undefined;
    return polity;
  };

  // Pattern A: "<office> pertama [di/dari] <polity>"
  const pA = cleaned.match(new RegExp(`\\b${officeAlternation}\\s+pertama\\s+(?:di\\s+|dari\\s+)?(.+?)(?:\\s+(?:adalah|merupakan|ialah|siapa|siapakah))?$`, "i"));
  if (pA) {
    const polity = cleanPolity(pA[2]);
    if (polity) return `${canonicalRole(pA[1])} ${polity}`;
  }

  // Pattern B: "<office> [di/dari] <polity> [yang] pertama"
  const pB = cleaned.match(new RegExp(`\\b${officeAlternation}\\s+(?:di\\s+|dari\\s+)?(.+?)\\s+(?:yang\\s+)?pertama\\b`, "i"));
  if (pB) {
    const polity = cleanPolity(pB[2]);
    if (polity) return `${canonicalRole(pB[1])} ${polity}`;
  }

  return undefined;
}

function temporalFor(q: string): QuestionTarget["temporal"] {
  const year = q.match(/\b(?:tahun|pada)\s+((?:1[0-9]{3}|20[0-9]{2}))\b/);
  if (year) return { asOf: year[1], freshness: "dated" };
  if (/\b(?:saat ini|sekarang|hari ini|terkini|terbaru)\b/.test(q)) return { freshness: "live" };
  if (/\bterakhir\b/.test(q)) return { freshness: "dated" };
  if (/\bpertama\b/.test(q)) return { freshness: "static" };
  return { freshness: "unknown" };
}

function knownsFor(stem: string, q: string): QuestionTarget["knowns"] {
  const knowns: QuestionTarget["knowns"] = [];
  const concentration = stem.match(
    /konsentrasi\s+(?:ion\s+)?(H\+|OH-|hidrogen|hidroksida)(?=[\s=])[^?]{0,40}?(10\^-?\d+|10[⁻-]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+|0[.,]\d+)\s*(M|mol\/L)?/i,
  ) ?? stem.match(/\[(H\+|OH-)\]\s*=\s*(10\^-?\d+|0[.,]\d+)\s*(M|mol\/L)?/i);
  if (concentration) {
    const species = concentration[1].toLowerCase();
    knowns.push({
      name: species === "oh-" || species === "hidroksida" ? "CONCENTRATION_OH" : "CONCENTRATION_H",
      value: concentration[2],
      ...(concentration[3] ? { unit: concentration[3] } : {}),
    });
  }
  const ph = q.match(/\bph(?:-nya|\s+larutan(?:\s+itu|\s+tersebut)?)?\s*(?:adalah|=|sebesar)?\s*(\d+(?:[.,]\d+)?)/);
  if (ph && !/\bberapa[^?]{0,30}\bph\b|\bph[^?]{0,30}\bberapa\b/.test(q)) {
    knowns.push({ name: "PH", value: ph[1] });
  }
  const poh = q.match(/\bpoh(?:-nya|\s+larutan(?:\s+itu|\s+tersebut)?)?\s*(?:adalah|=|sebesar)?\s*(\d+(?:[.,]\d+)?)/);
  if (poh && !/\bberapa[^?]{0,30}\bpoh\b|\bpoh[^?]{0,30}\bberapa\b/.test(q)) {
    knowns.push({ name: "POH", value: poh[1] });
  }
  return knowns;
}

export function parseQuestionTarget(
  rawQuestion: string,
  context: QuestionTargetContext = {},
): QuestionTarget {
  const { stem, choices } = stripChoices(rawQuestion || "");
  const q = stem.toLowerCase();
  const negated = /\b(?:bukan|kecuali|pengecualian|tidak termasuk|yang salah|tidak benar)\b/.test(q);
  const quantifier: QuestionTarget["quantifier"] =
    /\b(?:tidak semua|sebagian|beberapa|ada yang)\b/.test(q) ? "partial"
    : /\btepat\s+(?:\d+|satu|dua|tiga|empat|lima)\b/.test(q) ? "exact"
    : /\b(?:semua|setiap|seluruh)\b/.test(q) ? "all"
    : /\b(?:tidak ada|tak ada|tiada)\b/.test(q) ? "none"
    : "unknown";
  const polarity: QuestionTarget["polarity"] =
    /\bapakah\b[^?]{0,80}\b(?:tidak|bukan|belum|gagal)\b/.test(q) ||
    /\bbenarkah\b[^?]{0,80}\b(?:tidak|bukan)\b/.test(q)
      ? "negated"
      : "positive";
  const temporal = temporalFor(q);
  const knowns = knownsFor(stem, q);
  const ambiguities: string[] = [];

  const hasFollowUpPronoun = /\b(?:itu|tersebut|nya|tadi)\b/.test(q) &&
    /\b(?:negara|kerajaan|kesultanan|kota|bahasa|mata uang|ibu kota|presiden|raja|gunung|sungai|danau|pulau|provinsi)(?:nya|\s+(?:itu|tersebut|tadi))\b/.test(q);
  const isFollowUp = hasFollowUpPronoun || /^lalu\b/.test(q);
  const baseKind: QuestionTargetKind = choices ? "choice" : isFollowUp ? "follow_up" : "fact";

  const make = (partial: Partial<QuestionTarget>): QuestionTarget => ({
    rawKind: baseKind,
    negated,
    quantifier,
    polarity,
    temporal,
    knowns,
    confidence: 0.2,
    ambiguities,
    ...(choices ? { choices } : {}),
    ...partial,
  });

  if (isFollowUp && !context.previousEntityText) {
    ambiguities.push("follow_up_unanchored");
  }
  const followUpEntity = isFollowUp ? cleanEntity(context.previousEntityText) : undefined;

  // --- Chemistry: asked target wins over known concentration/value. ---
  const asksPh = /\bph(?:-nya)?\b[^?,]{0,40}\bberapa\b/.test(q) ||
    /\bberapa(?:kah)?\b[^?,]{0,40}\bph\b/.test(q) ||
    /\bberapakah\s+(?:nilai\s+)?ph\b/.test(q);
  const asksPoh = /\bpoh(?:-nya)?\b[^?,]{0,40}\bberapa\b/.test(q) ||
    /\bberapa(?:kah)?\b[^?,]{0,40}\bpoh\b/.test(q) ||
    /\bberapakah\s+(?:nilai\s+)?poh\b/.test(q);
  const asksConcentration = /\bberapa(?:kah)?\s+konsentrasi\b/.test(q) ||
    (/\bkonsentrasi\b[^?,]{0,50}\bberapa\b/.test(q) && !asksPh && !asksPoh);
  if ((asksPh && asksPoh) || (asksConcentration && (asksPh || asksPoh))) {
    ambiguities.push("multiple_targets");
    return make({ rawKind: "calculation", answerType: "NUMBER", confidence: 0.45 });
  }
  if (asksConcentration) {
    const species = /\boh-|hidroksida\b/.test(q) ? "CONCENTRATION_OH" : "CONCENTRATION_H";
    return make({ rawKind: "calculation", relation: species, relationOwner: "entity", answerType: "NUMBER", answerUnit: "M", confidence: 0.95 });
  }
  if (asksPh || asksPoh) {
    return make({
      rawKind: "calculation",
      relation: asksPh ? "PH" : "POH",
      relationOwner: "entity",
      answerType: "NUMBER",
      confidence: 0.95,
    });
  }
  if (/^\s*nilai\s+10\^-?\d+\s*(?:adalah)?\s*\??\s*$/.test(q)) {
    return make({ rawKind: "calculation", relation: "ARITHMETIC_VALUE", answerType: "NUMBER", confidence: 0.95 });
  }

  // --- Derivative vs plain function value. ---
  if (/\bturunan\b/.test(q) || /\b[a-z]'\s*\(/.test(q)) {
    return make({ rawKind: "calculation", relation: "DERIVATIVE_AT", answerType: "NUMBER", confidence: 0.95 });
  }
  if (/\bnilai\s+[a-z]\s*\(/.test(q) || /\b[a-z]\s*\(\s*-?\d+(?:[.,]\d+)?\s*\)\s*(?:adalah|berapa|=)/.test(q)) {
    return make({ rawKind: "calculation", relation: "FUNCTION_VALUE", answerType: "NUMBER", confidence: 0.95 });
  }

  // --- Gift donor / recipient / location. Recipient target wins first. ---
  const giftContext = /\b(?:hadiah|hibah|sumbangan|pemberian|dihadiahkan|menghadiahkan|diberikan|disumbangkan|dihibahkan|pemberi|donatur)\b/.test(q);
  if (giftContext) {
    const donorAttribute = q.match(
      /\b(ibu kota|bahasa resmi|mata uang|benua|presiden)\s+negara\s+pemberi\b/,
    );
    const entityText = entityBefore(stem, /^(.+?)\s+(?:merupakan|adalah|dihadiahkan|diberikan|disumbangkan|dihibahkan)\b/i)
      ?? entityAfter(stem, /\bmenghadiahkan\s+(.+?)\s+kepada\b/i)
      ?? entityAfter(stem, /\bhadiah\s+(.+?)\s+(?:dari|untuk|kepada)\b/i)
      ?? capitalizedEntity(stem);
    if (donorAttribute) {
      const relationByAttribute: Record<string, { relation: string; answerType: string }> = {
        "ibu kota": { relation: "CAPITAL", answerType: "CITY" },
        "bahasa resmi": { relation: "OFFICIAL_LANGUAGE", answerType: "LANGUAGE" },
        "mata uang": { relation: "CURRENCY", answerType: "CURRENCY" },
        benua: { relation: "CONTINENT", answerType: "CONTINENT" },
        presiden: { relation: "CURRENT_OFFICE_HOLDER", answerType: "PERSON" },
      };
      const mapped = relationByAttribute[donorAttribute[1]];
      return make({ entityText, relation: mapped.relation, relationOwner: "donor", answerType: mapped.answerType, confidence: 0.92 });
    }

    const asksRecipient =
      /\bnegara\s+(?:mana|manakah|apa)\s+yang\s+menerima\b/.test(q) ||
      /\b(?:dihadiahkan|diberikan|disumbangkan|dihibahkan)\s+(?:kepada|untuk|bagi)\s+(?:negara\s+)?(?:mana|manakah|apa|siapa)\b/.test(q) ||
      /\b(?:hadiah|hibah|sumbangan|pemberian)\s+dari\s+[^?]{1,60}?\s+(?:untuk|bagi|kepada)\s+(?:negara\s+)?(?:mana|manakah|apa|siapa)\b/.test(q) ||
      /\bpenerima\s+(?:hadiah|hibah|sumbangan)\b/.test(q);
    if (asksRecipient) {
      return make({ entityText, relation: "GIFT_RECIPIENT", relationOwner: "recipient", answerType: "COUNTRY", confidence: 0.95 });
    }
    if (/\bdi\s+negara\s+mana\b[^?]*\bberada\b/.test(q)) {
      return make({ entityText, relation: "LOCATED_IN", relationOwner: "entity", answerType: "COUNTRY", confidence: 0.95 });
    }
    const asksDonor =
      /\b(?:pemberi|donatur|menghadiahkan|menyumbangkan)\b/.test(q) ||
      /\b(?:hadiah|hibah|sumbangan|pemberian)\b[^?]{0,80}?\b(?:berasal\s+)?dari\s+(?:negara\s+)?(?:apa|mana|manakah|siapa)\b/.test(q) ||
      /\b(?:dihadiahkan|diberikan|disumbangkan|dihibahkan)\b[^?]{0,80}?\boleh\s+(?:negara\s+)?(?:apa|mana|manakah|siapa)\b/.test(q) ||
      /\bmenerima\b[^?]{0,80}?\b(?:hadiah|hibah|sumbangan)\b[^?]{0,80}?\bdari\s+(?:negara\s+)?(?:apa|mana|manakah|siapa)\b/.test(q);
    if (asksDonor && !/\bbukan\s+(?:merupakan\s+)?(?:hadiah|hibah|sumbangan)\s+dari\b/.test(q)) {
      return make({ entityText, relation: "GIFTED_BY", relationOwner: "donor", answerType: "COUNTRY", confidence: 0.95 });
    }
    ambiguities.push("donor_or_recipient");
    return make({ entityText, answerType: "COUNTRY", confidence: 0.45 });
  }

  // --- Dynasty before location: location may only identify the building. ---
  if (/\b(?:dinasti|wangsa)\s+(?:apa|manakah|mana)\b/.test(q) || /\bmasa\s+(?:dinasti|wangsa)\s+apa\b/.test(q)) {
    return make({
      entityText: capitalizedEntity(stem),
      entityType: "DYNASTY",
      relation: "DYNASTY",
      relationOwner: "entity",
      answerType: "DYNASTY",
      confidence: 0.95,
    });
  }

  // --- Organelle/organ function, both directions kept apart. ---
  // Reverse clue (function -> organelle/organ) is a different relation from
  // forward function (organelle/organ -> function); swapping them was a
  // proven false-positive class, so the parser names them distinctly and
  // only fires the reverse clue when the type word matches the clue.
  const organelleClues: Array<[RegExp, string]> = [
    [/\bfotosintesis\b/, "fotosintesis"],
    [/\b(?:pembentukan|penghasil|menghasilkan|produksi|sintesis)\s+atp\b|\brespirasi\s+sel(?:uler)?\b/, "pembentukan ATP"],
    [/\b(?:sintesis|pembentukan)\s+protein\b/, "sintesis protein"],
    [/\b(?:memodifikasi|menyortir|mengemas)\b[^?]{0,60}\b(?:protein|lipid)\b/, "memodifikasi menyortir mengemas protein lipid"],
    [/\bpencernaan\s+intrasel\b|\bmencerna\b[^?]{0,40}\bdalam\s+sel\b|\bdegradasi\s+makromolekul\b/, "pencernaan intrasel"],
    [/\bmenyimpan\s+informasi\s+genetik\b|\bpusat\s+kendali\s+sel\b/, "menyimpan informasi genetik"],
  ];
  const organClues: Array<[RegExp, string]> = [
    [/\bmemompa\s+darah\b/, "memompa darah"],
    [/\bpertukaran\s+(?:gas|oksigen)\b/, "pertukaran oksigen dan karbon dioksida"],
    [/\bmenyaring\s+darah\b[^?]{0,60}\burine\b|\bmembentuk\s+urine\b|\bfiltrasi\s+darah\b/, "menyaring darah dan membentuk urine"],
    [/\b(?:menghasilkan|memproduksi|membuat)\s+empedu\b/, "menghasilkan empedu"],
  ];
  const asksFunction =
    /^\s*(?:apa(?:kah)?\s+)?fungsi\b/.test(q) ||
    /\bberfungsi\s+(?:untuk|sebagai)\s+apa\b/.test(q) ||
    /\bfungsinya\s+(?:apa|adalah\s+apa)\b/.test(q);
  if (!asksFunction) {
    const hasOrganelleWord = /\borganel\b|\bbagian\s+sel\b|\bstruktur\s+sel\b/.test(q);
    const hasOrganWord = /\borgan\b/.test(q);
    let organelleHits = organelleClues.filter(([pattern]) => pattern.test(q)).map(([, name]) => name);
    // ATP made by photosynthesis belongs to the chloroplast clue, not mitochondria.
    if (organelleHits.includes("fotosintesis")) {
      organelleHits = organelleHits.filter((name) => name !== "pembentukan ATP");
    }
    const organHits = organClues.filter(([pattern]) => pattern.test(q)).map(([, name]) => name);
    if (organelleHits.length > 0 && hasOrganelleWord && !hasOrganWord) {
      if (organelleHits.length > 1) ambiguities.push("multiple_function_clues");
      return make({
        entityText: organelleHits[0],
        entityType: "CELL_FUNCTION",
        relation: "PERFORMED_BY_ORGANELLE",
        relationOwner: "entity",
        answerType: "ORGANELLE",
        confidence: organelleHits.length > 1 ? 0.45 : 0.95,
      });
    }
    if (organHits.length > 0 && hasOrganWord && !hasOrganelleWord) {
      if (organHits.length > 1) ambiguities.push("multiple_function_clues");
      return make({
        entityText: organHits[0],
        entityType: "BODY_FUNCTION",
        relation: "PERFORMED_BY_ORGAN",
        relationOwner: "entity",
        answerType: "ORGAN",
        confidence: organHits.length > 1 ? 0.45 : 0.95,
      });
    }
    // Photosynthesis also has an organ-level answer (daun); an organ word
    // with only that clue falls through to the generic organ target.
    const organelleMismatch =
      organelleHits.length > 0 && hasOrganWord &&
      !(organelleHits.length === 1 && organelleHits[0] === "fotosintesis");
    if (organelleMismatch || (organHits.length > 0 && hasOrganelleWord)) {
      // Type word contradicts the clue: abstain instead of swapping organ/organel.
      ambiguities.push("organelle_organ_mismatch");
      return make({ answerType: hasOrganWord ? "ORGAN" : "ORGANELLE", confidence: 0.45 });
    }
  } else {
    const forward =
      q.match(/^\s*(?:apa(?:kah)?\s+)?fungsi\s+(?:utama\s+)?(?:dari\s+)?(?:organel\s+|organ\s+)?(.+?)(?:\s+adalah|\s+ialah|\?|$)/) ??
      q.match(/^(.+?)\s+berfungsi\s+(?:untuk|sebagai)\s+apa\b/) ??
      q.match(/^(.+?)\s+fungsinya\s+(?:apa|adalah\s+apa)\b/);
    const entityText = cleanEntity(forward?.[1]?.replace(/^(?:organel|organ)\s+/, "").replace(/\s+pada\s+tumbuhan$/i, " tumbuhan"));
    if (entityText && !/^(?:troposfer|stratosfer|mesosfer|termosfer|eksosfer)$/i.test(entityText)) {
      return make({
        entityText,
        relation: "FUNCTION",
        relationOwner: "entity",
        answerType: "FUNCTION",
        confidence: 0.92,
      });
    }
  }

  // --- Organelle vs organ (word boundary keeps organel out of organ). ---
  if (/\borganel\b/.test(q)) {
    return make({ entityType: "ORGANELLE", relation: "ORGANELLE", relationOwner: "entity", answerType: "ORGANELLE", confidence: 0.95 });
  }
  if (/\borgan\b/.test(q)) {
    return make({ entityType: "ORGAN", relation: "ORGAN", relationOwner: "entity", answerType: "ORGAN", confidence: 0.95 });
  }

  // --- Fact-bank expansion relations (v1.4.27): each direction distinct. ---
  // Inventor: invention -> person. The reverse (person -> invention) is not
  // a fact-bank relation because one person may have many inventions.
  const inventorEntity =
    entityAfter(stem, /\bsiapa(?:kah)?\s+(?:yang\s+)?(?:(?:bukan|tidak)\s+)?(?:menemukan|menciptakan|menemu)\s+(.+?)(?:\?|$)/i) ??
    entityAfter(stem, /\bpenemu\s+(.+?)(?:\s+adalah|\s+ialah|\?|$)/i) ??
    entityBefore(stem, /^(.+?)\s+(?:ditemukan|diciptakan|ditemu)\s+oleh\s+siapa/i);
  if (inventorEntity && !/\blagu\b/.test(q) && /\b(?:penemu|menemukan|menciptakan|ditemukan|diciptakan)\b/.test(q)) {
    return make({ entityText: inventorEntity, entityType: "INVENTION", relation: "INVENTED_BY", relationOwner: "entity", answerType: "PERSON", confidence: 0.95 });
  }

  // Traditional instrument origin: instrument -> region/province. Asking for
  // a country abstains here (gamelan is not a country-origin fact).
  if ((/\balat\s+musik\b/.test(q) || /\bberasal\s+dari\s+(?:daerah|provinsi)\s+mana\b/.test(q)) && !/\b(?:rendang|pempek|gudeg|papeda|coto|betutu|rawon|kerak telor|bika ambon|sate|soto|mie aceh|makanan khas)\b/.test(q)) {
    const instrumentEntity =
      entityAfter(stem, /\balat\s+musik\s+(?:tradisional\s+)?(.+?)\s+berasal\s+dari\b/i) ??
      entityBefore(stem, /^(.+?)\s+(?:adalah\s+)?alat\s+musik\s+tradisional\s+dari\b/i) ??
      entityBefore(stem, /^(.+?)\s+berasal\s+dari\s+(?:daerah|provinsi)\s+mana\b/i);
    if (instrumentEntity && /\b(?:daerah|provinsi)\s+mana\b/.test(q)) {
      return make({ entityText: instrumentEntity, entityType: "MUSICAL_INSTRUMENT", relation: "INSTRUMENT_ORIGIN", relationOwner: "entity", answerType: "REGION", confidence: 0.95 });
    }
    if (instrumentEntity) {
      ambiguities.push("instrument_origin_scope");
      return make({ entityText: instrumentEntity, entityType: "MUSICAL_INSTRUMENT", answerType: "REGION", confidence: 0.45 });
    }
  }

  // Regional culture: region -> traditional house / dance / weapon.
  const cultureKind = q.match(/\b(rumah\s+adat|tarian\s+(?:tradisional|khas|daerah)|senjata\s+(?:tradisional|khas|daerah))\b/);
  if (cultureKind) {
    const regionEntity =
      entityAfter(stem, new RegExp(`\\b${cultureKind[1].replace(/\s+/g, "\\s+")}\\s+(?:dari\\s+|khas\\s+)?(.+?)(?:\\s+adalah|\\s+ialah|\\s+disebut|\\?|$)`, "i"));
    if (regionEntity) {
      const mapped = cultureKind[1].startsWith("rumah")
        ? { relation: "TRADITIONAL_HOUSE_OF", answerType: "HOUSE" }
        : cultureKind[1].startsWith("tarian")
          ? { relation: "DANCE_OF_REGION", answerType: "DANCE" }
          : { relation: "WEAPON_OF_REGION", answerType: "WEAPON" };
      return make({ entityText: regionEntity, entityType: "REGION", relation: mapped.relation, relationOwner: "entity", answerType: mapped.answerType, confidence: 0.92 });
    }
  }

  // Elements both directions; symbol case is significant (Fe vs fe).
  const symbolEntity =
    stem.match(/\bunsur\s+dengan\s+(?:simbol|lambang)\s+([A-Z][a-z]?)\b/i)?.[1] ??
    stem.match(/\b(?:simbol|lambang)\s+([A-Z][a-z]?)\s+(?:adalah\s+)?unsur\s+apa\b/i)?.[1];
  if (symbolEntity) {
    return make({ entityText: symbolEntity, entityType: "ELEMENT_SYMBOL", relation: "ELEMENT_NAME", relationOwner: "entity", answerType: "ELEMENT", confidence: 0.95 });
  }
  const elementEntity =
    entityAfter(stem, /\b(?:simbol|lambang)\s+(?:kimia\s+|unsur\s+)?(.+?)(?:\s+adalah|\s+ialah|\?|$)/i);
  if (elementEntity && /\b(?:simbol|lambang)\b/.test(q) && /\b(?:unsur|kimia)\b/.test(q)) {
    return make({ entityText: elementEntity, entityType: "ELEMENT", relation: "ELEMENT_SYMBOL", relationOwner: "entity", answerType: "SYMBOL", confidence: 0.95 });
  }

  // SI units: quantity -> unit.
  const siEntity =
    entityAfter(stem, /\bsatuan\s+(?:si|internasional)\s+(?:untuk\s+|dari\s+)?(.+?)(?:\s+adalah|\s+ialah|\?|$)/i);
  if (siEntity) {
    return make({ entityText: siEntity, entityType: "QUANTITY", relation: "SI_UNIT", relationOwner: "entity", answerType: "UNIT", confidence: 0.95 });
  }

  // Geography in a single province: river/mountain/lake -> province.
  // Country location stays LOCATED_IN below; cross-border features have no
  // fact-bank record, so they abstain there instead of guessing.
  if (/\bprovinsi\s+(?:mana|apa)\b/.test(q)) {
    const geoEntity =
      entityBefore(stem, /^(.+?)\s+(?:terletak|berada)\s+di\s+provinsi\s+(?:mana|apa)\b/i) ??
      entityAfter(stem, /\bdi\s+provinsi\s+(?:mana|apa)\s+(.+?)(?:\s+terletak|\s+berada|\?|$)/i);
    if (geoEntity) {
      return make({ entityText: geoEntity, relation: "LOCATED_IN_PROVINCE", relationOwner: "entity", answerType: "PROVINCE", confidence: 0.95 });
    }
  }

  // --- Fact-bank batch 2 relations. ---
  const composedEntity =
    entityAfter(stem, /\bpencipta\s+lagu\s+(.+?)(?:\?|$)/i) ??
    entityBefore(stem, /^lagu\s+(.+?)\s+diciptakan\s+oleh\s+siapa/i) ??
    entityAfter(stem, /\bsiapa\s+pencipta\s+(?:lagu\s+)?(.+?)(?:\?|$)/i);
  if (composedEntity && /\b(?:pencipta|diciptakan)\b/.test(q)) {
    return make({ entityText: composedEntity, entityType: "SONG", relation: "COMPOSED_BY", relationOwner: "entity", answerType: "PERSON", confidence: 0.95 });
  }
  const authorEntity =
    entityAfter(stem, /\bpenulis\s+(?:novel\s+|buku\s+)?(.+?)(?:\s+adalah|\?|$)/i) ??
    entityBefore(stem, /^(?:novel\s+)?(.+?)\s+(?:ditulis|dikarang)\s+oleh\s+siapa/i);
  if (authorEntity && /\b(?:penulis|ditulis|dikarang|pengarang)\b/.test(q)) {
    return make({ entityText: authorEntity, entityType: "NOVEL", relation: "AUTHOR_OF", relationOwner: "entity", answerType: "PERSON", confidence: 0.95 });
  }
  const sila = q.match(/\bsila\s+(pertama|kesatu|kedua|ketiga|keempat|kelima|satu|dua|tiga|empat|lima|[1-5])\b/);
  if (sila && /\bpancasila\b/.test(q)) {
    const entityText = `Sila ${sila[1]}`;
    if (/\b(?:lambang|simbol)\b/.test(q)) {
      return make({ entityText, entityType: "PANCASILA_PRINCIPLE", relation: "PRINCIPLE_SYMBOL", relationOwner: "entity", answerType: "SYMBOL", confidence: 0.95 });
    }
    if (/\b(?:bunyi|isi|teks)\b/.test(q)) {
      return make({ entityText, entityType: "PANCASILA_PRINCIPLE", relation: "PRINCIPLE_TEXT", relationOwner: "entity", answerType: "PRINCIPLE_TEXT", confidence: 0.95 });
    }
  }
  if (/\bdiperingati\b/.test(q) && /\btanggal\b/.test(q)) {
    const entityText = entityBefore(stem, /^(.+?)\s+diperingati\b/i);
    if (entityText) {
      return make({ entityText, entityType: "COMMEMORATION", relation: "COMMEMORATION_DATE", relationOwner: "entity", answerType: "DATE", confidence: 0.92 });
    }
  }
  const founderEntity =
    entityAfter(stem, /\bpendiri\s+(.+?)(?:\s+adalah|\?|$)/i) ??
    entityBefore(stem, /^(.+?)\s+didirikan\s+oleh\s+siapa/i);
  if (founderEntity && /\b(?:pendiri|didirikan)\b/.test(q)) {
    return make({ entityText: founderEntity, entityType: "HISTORICAL_POLITY", relation: "FOUNDER_OF", relationOwner: "entity", answerType: "PERSON", confidence: 0.95 });
  }
  if (/\btahun\s+berapa\b/.test(q) && !/\b(?:lahir|meninggal|wafat|berdiri|didirikan)\b/.test(q)) {
    const entityText = entityBefore(stem, /^(.+?)\s+(?:terjadi|dilaksanakan|diadakan|berlangsung)\b/i);
    if (entityText) {
      return make({ entityText, entityType: "HISTORICAL_EVENT", relation: "EVENT_YEAR", relationOwner: "entity", answerType: "YEAR", confidence: 0.92 });
    }
  }
  const formulaEntity = entityAfter(stem, /\brumus\s+kimia\s+(.+?)(?:\s+adalah|\?|$)/i);
  if (formulaEntity) {
    return make({ entityText: formulaEntity, entityType: "SUBSTANCE", relation: "CHEMICAL_FORMULA", relationOwner: "entity", answerType: "FORMULA", confidence: 0.95 });
  }
  const atmosphereEntity =
    entityAfter(stem, /\bfungsi\s+(?:lapisan\s+)?(troposfer|stratosfer|mesosfer|termosfer|eksosfer)\b/i) ??
    entityBefore(stem, /^(troposfer|stratosfer|mesosfer|termosfer|eksosfer)\s+berfungsi\b/i);
  if (atmosphereEntity) {
    return make({ entityText: atmosphereEntity, entityType: "ATMOSPHERE_LAYER", relation: "ATMOSPHERE_FUNCTION", relationOwner: "entity", answerType: "FUNCTION", confidence: 0.95 });
  }
  // Gas utama atmosfer: seluruh kalimat harus cocok, sehingga "gas rumah kaca
  // terbanyak" atau "terbanyak kedua" tidak ikut terbaca sebagai target ini.
  const mainGas = stem.match(
    /^(?:apa(?:kah)?\s+)?gas\s+(?:apa(?:kah)?\s+)?(?:yang\s+)?(?:paling\s+(?:banyak|melimpah|dominan)|terbanyak)\s+(?:terdapat\s+|terkandung\s+|ada\s+)?(?:di\s+dalam|di|dalam|pada)\s+atmosfer(?:\s+(?:planet\s+)?(?!adalah\b|ialah\b)([a-z]+))?(?:\s+(?:adalah|ialah))?\s*[?.:]*$/i,
  );
  if (mainGas) {
    return make({ entityText: mainGas[1] ?? "Bumi", entityType: "PLANET", relation: "ATMOSPHERE_MAIN_GAS", relationOwner: "entity", answerType: "GAS", confidence: 0.95 });
  }
  const paintingEntity =
    entityAfter(stem, /\bmelukis\s+(?:lukisan\s+)?(.+?)(?:\?|$)/i) ??
    entityBefore(stem, /^(?:lukisan\s+)?(.+?)\s+dilukis\s+oleh\s+siapa/i) ??
    entityAfter(stem, /\bpelukis\s+(?:dari\s+)?(?:lukisan\s+)?(.+?)(?:\s+adalah|\s+ialah|\?|$)/i);
  if (paintingEntity && (/\bsiapa(?:kah)?\b/.test(q) || /^pelukis\b/.test(q))) {
    return make({ entityText: paintingEntity, entityType: "PAINTING", relation: "PAINTED_BY", relationOwner: "entity", answerType: "PERSON", confidence: 0.95 });
  }
  const orbitEntity =
    entityAfter(stem, /\bplanet\s+(.+?)\s+mengelilingi\s+apa\b/i) ??
    entityBefore(stem, /^(.+?)\s+mengelilingi\s+apa\b/i);
  if (orbitEntity && /\bmengelilingi\b/.test(q)) {
    return make({ entityText: orbitEntity, relation: "ORBITS", relationOwner: "entity", confidence: 0.92 });
  }
  const satelliteEntity = entityAfter(stem, /\bsatelit\s+(?:alami\s+)?terbesar\s+(?:planet\s+)?(.+?)(?:\s+adalah|\?|$)/i);
  if (satelliteEntity) {
    return make({ entityText: satelliteEntity, entityType: "PLANET", relation: "LARGEST_SATELLITE", relationOwner: "entity", answerType: "SATELLITE", confidence: 0.95 });
  }
  const standardEntity =
    entityAfter(stem, /\bbentuk\s+baku\s+(?:kata\s+)?(.+?)(?:\s+adalah|\?|$)/i) ??
    entityAfter(stem, /\bkata\s+baku\s+(?:dari\s+)?(.+?)(?:\s+adalah|\?|$)/i);
  if (standardEntity) {
    return make({ entityText: standardEntity, entityType: "NONSTANDARD_WORD", relation: "STANDARD_FORM", relationOwner: "entity", answerType: "WORD", confidence: 0.95 });
  }
  const synonymEntity = entityAfter(stem, /\bsinonim\s+(?:kata\s+)?(.+?)(?:\s+adalah|\?|$)/i);
  if (synonymEntity) {
    return make({ entityText: synonymEntity, entityType: "WORD", relation: "SYNONYM_OF", relationOwner: "entity", answerType: "WORD", confidence: 0.92 });
  }
  const antonymEntity = entityAfter(stem, /\bantonim\s+(?:kata\s+)?(.+?)(?:\s+adalah|\?|$)/i);
  if (antonymEntity) {
    return make({ entityText: antonymEntity, entityType: "WORD", relation: "ANTONYM_OF", relationOwner: "entity", answerType: "WORD", confidence: 0.92 });
  }
  const proverbEntity = entityAfter(stem, /\bmakna\s+peribahasa\s+(.+?)(?:\s+adalah|\?|$)/i);
  if (proverbEntity) {
    return make({ entityText: proverbEntity, entityType: "PROVERB", relation: "PROVERB_MEANING", relationOwner: "entity", answerType: "MEANING", confidence: 0.95 });
  }
  if (/\bmakanan\s+khas\b/.test(q) || /\bberasal\s+dari\s+(?:daerah|provinsi)\s+mana\b/.test(q)) {
    const dishEntity =
      entityBefore(stem, /^(.+?)\s+(?:adalah\s+)?makanan\s+khas\b/i) ??
      entityBefore(stem, /^(.+?)\s+berasal\s+dari\s+(?:daerah|provinsi)\s+mana\b/i);
    if (dishEntity && /\b(?:daerah|provinsi)\s+mana\b/.test(q)) {
      return make({ entityText: dishEntity, entityType: "DISH", relation: "DISH_ORIGIN", relationOwner: "entity", answerType: "REGION", confidence: 0.95 });
    }
  }

  // --- Fact-bank batch 3 relations. ---
  if (/\bbenua\s+(?:apa|mana)\b/.test(q) || /\bdua\s+benua\b/.test(q)) {
    const entityText =
      entityAfter(stem, /\bnegara\s+(.+?)\s+(?:terletak|berada)\s+di\s+benua\b/i) ??
      entityAfter(stem, /\bdua\s+benua\s+tempat\s+(?:negara\s+)?(.+?)\s+berada\b/i) ??
      entityBefore(stem, /^(.+?)\s+(?:terletak|berada)\s+di\s+benua\b/i);
    if (entityText) {
      return make({ entityText, entityType: "COUNTRY", relation: "CONTINENT_OF", relationOwner: "entity", answerType: "CONTINENT", confidence: 0.95 });
    }
  }
  if (/\b(?:kelas\s+hewan|mamalia|burung|ikan|reptil|amfibi|serangga)\b/.test(q) && /\btermasuk\b/.test(q)) {
    const entityText = entityBefore(stem, /^(.+?)\s+termasuk\b/i);
    if (entityText) {
      return make({ entityText, entityType: "ANIMAL", relation: "ANIMAL_CLASS", relationOwner: "entity", answerType: "CLASS", confidence: 0.92 });
    }
  }
  if (/\b(?:herbivora|karnivora|omnivora|berdasarkan\s+makanannya|golongan\s+hewan)\b/.test(q) && /\btermasuk\b/.test(q)) {
    const entityText = entityBefore(stem, /^(.+?)\s+termasuk\b/i);
    if (entityText) {
      return make({ entityText, entityType: "ANIMAL", relation: "ANIMAL_DIET", relationOwner: "entity", answerType: "DIET_GROUP", confidence: 0.92 });
    }
  }

  // --- Fact-bank batch 4 relations. ---
  const planetOrderEntity = entityAfter(stem, /\burutan\s+planet\s+(.+?)\s+dari\s+matahari\b/i);
  if (planetOrderEntity) {
    return make({ entityText: planetOrderEntity, entityType: "PLANET", relation: "PLANET_ORDER", relationOwner: "entity", answerType: "NUMBER", confidence: 0.95 });
  }
  if (/\bjumlah\s+pemain\b/.test(q)) {
    const entityText =
      entityAfter(stem, /\bjumlah\s+pemain\s+(.+?)\s+dalam\s+satu\s+tim\b/i) ??
      entityAfter(stem, /\bjumlah\s+pemain\s+(?:dalam\s+)?(?:permainan\s+)?(.+?)(?:\s+adalah|\?|$)/i);
    if (entityText) {
      return make({ entityText, entityType: "SPORT", relation: "TEAM_SIZE", relationOwner: "entity", answerType: "NUMBER", confidence: 0.95 });
    }
  }
  const governingEntity = entityAfter(stem, /\binduk\s+organisasi\s+(.+?)\s+dunia\b/i);
  if (governingEntity) {
    return make({ entityText: governingEntity, entityType: "SPORT", relation: "GOVERNING_BODY", relationOwner: "entity", answerType: "ORGANIZATION", confidence: 0.95 });
  }
  if (/\barti\s+(?:kata|frasa)\b/.test(q)) {
    const entityText = entityAfter(stem, /\barti\s+(?:kata|frasa)\s+(.+?)(?:\s+adalah|\?|$)/i);
    if (entityText) {
      return make({ entityText, entityType: "PHRASE", relation: "PHRASE_MEANING", relationOwner: "entity", answerType: "MEANING", confidence: 0.92 });
    }
  }
  if (/\bnegara\s+mana\b/.test(q) && /\bterletak\b/.test(q)) {
    const entityText = entityBefore(stem, /^(.+?)\s+terletak\s+di\s+negara\s+mana\b/i);
    if (entityText) {
      return make({ entityText, relation: "LOCATED_IN", relationOwner: "entity", answerType: "COUNTRY", confidence: 0.95 });
    }
  }

  // --- Possessive attributes and explicit country container. ---
  const attribute = q.match(/\b(beribu\s*kota|ibu kota|ibukota|bermata\s*uang|mata uang|berbahasa\s+resmi|bahasa resmi|bahasa nasional)\b/);
  if (attribute) {
    const relationByAttribute: Record<string, { relation: string; answerType: string }> = {
      "ibu kota": { relation: "CAPITAL", answerType: "CITY" },
      ibukota: { relation: "CAPITAL", answerType: "CITY" },
      "mata uang": { relation: "CURRENCY", answerType: "CURRENCY" },
      "bahasa resmi": { relation: "OFFICIAL_LANGUAGE", answerType: "LANGUAGE" },
      "bahasa nasional": { relation: "OFFICIAL_LANGUAGE", answerType: "LANGUAGE" },
    };
    const attributeKey = attribute[1].replace(/^ber(?=ibu|mata|bahasa)/, "").replace(/\s+/g, " ");
    const mapped = relationByAttribute[attributeKey];
    const container = stem.match(/\bnegara\s+(?:tempat|asal)\s+(.+?)(?:\s+dulu)?\s+berada\b/i);
    if (container && mapped.relation === "CAPITAL") {
      return make({
        entityText: cleanEntity(container[1]),
        relation: "CAPITAL",
        relationOwner: "container_country",
        answerType: "CITY",
        confidence: 0.95,
      });
    }
    const identifierEntity =
      entityAfter(stem, /\bnegara\s+beribu\s*kota\s+(.+?)(?:\s+adalah|\?|$)/i) ??
      entityAfter(stem, /\bnegara\s+berbahasa\s+resmi\s+(.+?)(?:\s+adalah|\?|$)/i) ??
      entityAfter(stem, /\bnegara\s+bermata\s*uang\s+(.+?)(?:\s+adalah|\?|$)/i);
    const possessiveEntity =
      followUpEntity ??
      // "X beribu kota di mana?" — the entity precedes the ber- attribute;
      // the text after it is the question word, not the entity.
      (/^ber/.test(attribute[1])
        ? entityBefore(stem, /^(.+?)\s+(?:beribu\s*kota|bermata\s*uang|berbahasa\s+resmi)\b/i)
        : undefined) ??
      entityAfter(stem, new RegExp(`\\b${attribute[1].replace(" ", "\\s+")}(?:nya)?\\s+(.+?)(?:\\s+terletak\\b|\\s+adalah\\b|\\s+di\\s+mana\\b|\\?|$)`, "i")) ??
      entityBefore(stem, /^(.+?)\s+(?:beribu\s*kota|bermata\s*uang|berbahasa\s+resmi)\b/i);
    const entityText = identifierEntity ?? possessiveEntity ?? capitalizedEntity(stem);
    const confidence = ambiguities.includes("follow_up_unanchored") ? 0.45 : 0.92;
    return make({
      entityText,
      relation: mapped.relation,
      relationOwner: "entity",
      answerType: mapped.answerType,
      confidence,
    });
  }
  if (/\bmata\s*uangnya\b/.test(q)) {
    return make({
      entityText: followUpEntity,
      relation: "CURRENCY",
      relationOwner: "entity",
      answerType: "CURRENCY",
      confidence: ambiguities.length ? 0.45 : 0.92,
    });
  }
  if (/\bbahasa\s+resminya\b/.test(q)) {
    return make({
      entityText: followUpEntity,
      relation: "OFFICIAL_LANGUAGE",
      relationOwner: "entity",
      answerType: "LANGUAGE",
      confidence: ambiguities.length ? 0.45 : 0.92,
    });
  }

  // --- Temporal office / price / winner. ---
  const isMathPriceProblem =
    /\b(?:diskon|potongan|rabat|untung|rugi|pajak|ppn|bunga|cicilan|angsuran|kembalian|bruto|netto|tara)\b/i.test(q) ||
    /\d+\s*%/.test(q) ||
    /\brp\s*\d/i.test(q);
  if (!isMathPriceProblem && /\bharga\b/.test(q) && /\b(?:berapa|hari ini|sekarang|terkini)\b/.test(q)) {
    return make({
      entityText: capitalizedEntity(stem),
      relation: "PRICE",
      relationOwner: "entity",
      answerType: "NUMBER",
      temporal: { freshness: "live" },
      confidence: 0.9,
    });
  }
  if (/\bjuara\b/.test(q) && /\b(?:terakhir|terbaru|terkini)\b/.test(q)) {
    return make({ relation: "LATEST_WINNER", relationOwner: "entity", answerType: "UNKNOWN", confidence: 0.88 });
  }
  const office = /\b(?:presiden|wakil presiden|wapres|kapolri|menteri|perdana menteri|gubernur|raja|sultan)\b/.test(q);
  if (office && /\b(?:siapa|siapakah)\b/.test(q)) {
    if (/\bpertama\b/.test(q)) {
      return make({
        entityText: extractFirstOfficeEntity(stem),
        entityType: "OFFICE",
        relation: "FIRST_OFFICE_HOLDER",
        relationOwner: "entity",
        answerType: "PERSON",
        confidence: 0.92,
      });
    }
    if (temporal?.freshness === "dated") {
      return make({ relation: "OFFICE_HOLDER_AT", relationOwner: "entity", answerType: "PERSON", confidence: 0.92 });
    }
    if (temporal?.freshness === "live" || /\b(?:menjabat|sekarang|saat ini|kini|terbaru|terkini|dipegang|dijabat)\b/.test(q)) {
      return make({
        relation: "CURRENT_OFFICE_HOLDER",
        relationOwner: "entity",
        answerType: "PERSON",
        temporal: { freshness: "live" },
        confidence: 0.92,
      });
    }
  }

  // --- Negated membership / choice exclusion. ---
  if (negated && choices) {
    return make({ relation: "MEMBER_OF", relationOwner: "entity", answerType: "CHOICE", confidence: 0.9 });
  }

  // --- Generic location / country / person / number fallbacks. ---
  if (/\bdi\s+negara\s+mana\b|\bnegara\s+apa\b[^?]*\bberada\b|\bberada\s+di\s+negara\b/.test(q)) {
    return make({
      entityText: followUpEntity ?? capitalizedEntity(stem),
      relation: "LOCATED_IN",
      relationOwner: "entity",
      answerType: "COUNTRY",
      confidence: ambiguities.length ? 0.45 : 0.9,
    });
  }
  if (/\bsiapa(?:kah)?\b/.test(q)) {
    return make({ entityText: capitalizedEntity(stem), relation: "PERSON", relationOwner: "entity", answerType: "PERSON", confidence: 0.75 });
  }
  if (/\bberapa(?:kah)?\b/.test(q)) {
    return make({ rawKind: "calculation", relation: "NUMERIC_VALUE", answerType: "NUMBER", confidence: 0.7 });
  }

  ambiguities.push("relation_unknown");
  return make({ entityText: followUpEntity ?? capitalizedEntity(stem), confidence: 0.2 });
}
