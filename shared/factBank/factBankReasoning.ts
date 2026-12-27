/**
 * Shared FactBank reasoning helpers (v1.4.46).
 *
 * Pure, dependency-free functions used identically by the browser instant
 * solver and the server KnowledgeGraphStore fast path:
 * 1. `solveFactBankNegatedMcq` — general negated MCQ elimination against any
 *    sourced FactBank relation (e.g. "Siapa yang bukan penemu bola lampu?
 *    A. Thomas Edison B. Albert Einstein" -> "B. Albert Einstein").
 *    Never hardcodes entity/name pairs and abstains unless exactly one option
 *    fails to match the verified fact and at least one option matches.
 * 2. `verifyFactBankBooleanStatement` — general declarative boolean verifier
 *    against any sourced FactBank / KnowledgeGraph fact (e.g. "Ibu kota
 *    Jepang adalah Tokyo. Benar atau Salah?" -> "Benar", "...Osaka..." ->
 *    "Salah"). Abstains (escalates to AI) when the entity/relation is absent
 *    from FactBank, ambiguous, negated, or mentioned in caveat notes.
 */

import { isMetaOption } from "../metaOption";
import { parseQuestionTarget, type QuestionTarget } from "../questionTargetParser";
import type { SolverContract } from "../solverContract";
import type { FactRecord } from "./factBank";

export interface FactBankDerivedHit {
  answer: string;
  explanation: string;
  category: string;
  detectedType: string;
  fact: FactRecord;
  contract: SolverContract;
}

export function inferFactBankCategory(fact: FactRecord): string {
  if (
    fact.entityType === "ORGANELLE" ||
    fact.entityType === "ORGAN" ||
    fact.entityType === "CELL_FUNCTION" ||
    fact.entityType === "BODY_FUNCTION" ||
    fact.entityType === "ANIMAL"
  ) {
    return "BIOLOGI";
  }
  if (
    fact.entityType === "ELEMENT" ||
    fact.entityType === "ELEMENT_SYMBOL" ||
    fact.entityType === "QUANTITY" ||
    fact.entityType === "SUBSTANCE" ||
    fact.entityType === "ATMOSPHERE_LAYER" ||
    fact.entityType === "PLANET" ||
    fact.entityType === "CELESTIAL_BODY"
  ) {
    return "IPA";
  }
  if (
    fact.entityType === "COUNTRY" ||
    fact.entityType === "PROVINCE" ||
    fact.entityType === "RIVER" ||
    fact.entityType === "MOUNTAIN" ||
    fact.entityType === "LAKE" ||
    fact.entityType === "REGION" ||
    fact.entityType === "MUSICAL_INSTRUMENT" ||
    fact.entityType === "DISH"
  ) {
    return "GEOGRAFI";
  }
  if (fact.entityType === "PAINTING") {
    return "SENI";
  }
  if (fact.entityType === "INVENTION") {
    return "TEKNOLOGI";
  }
  return "SEJARAH";
}

function normalizeText(raw: string | undefined): string {
  return (raw || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function stripHonorifics(norm: string): string {
  return norm
    .replace(/^(?:(?:dr|ir|drs|prof|sir|kh|h|hj|ra|r|pangeran|sultan|raja|jenderal)\s+)+/i, "")
    .trim();
}

function isOrderedTokenSubsequence(needle: string[], haystack: string[]): boolean {
  if (needle.length === 0 || needle.length > haystack.length) return false;
  let j = 0;
  for (let i = 0; i < haystack.length && j < needle.length; i++) {
    if (haystack[i] === needle[j]) j++;
  }
  return j === needle.length;
}

function matchesSingleCandidate(candidateRaw: string, answerPartRaw: string, fact: FactRecord): boolean {
  const candNorm = stripHonorifics(normalizeText(candidateRaw));
  const ansNorm = stripHonorifics(normalizeText(answerPartRaw));
  if (!candNorm || !ansNorm) return false;
  if (candNorm === ansNorm) return true;

  // Handle common Indonesian/English spelling variation on Soekarno/Sukarno
  if (candNorm.replace(/oe/g, "u") === ansNorm.replace(/oe/g, "u")) return true;

  if (fact.relation === "CURRENCY") {
    const entityNorm = normalizeText(fact.entityName);
    if (entityNorm) {
      const strippedAns = ansNorm.replace(new RegExp(`\\s+${entityNorm}$`), "").trim();
      const strippedCand = candNorm.replace(new RegExp(`\\s+${entityNorm}$`), "").trim();
      if (strippedAns && (candNorm === strippedAns || strippedCand === strippedAns)) {
        return true;
      }
    }
  }

  if (fact.relation === "OFFICIAL_LANGUAGE") {
    const strippedAns = ansNorm.replace(/^bahasa\s+/, "").trim();
    const strippedCand = candNorm.replace(/^bahasa\s+/, "").trim();
    if (strippedAns && strippedCand === strippedAns) return true;
  }

  if (fact.answerType === "PERSON") {
    const candTokens = candNorm.split(" ").filter(Boolean);
    const ansTokens = ansNorm.split(" ").filter(Boolean);

    // Ordered token subsequence (e.g. "Thomas Edison" matches "Thomas Alva Edison")
    if (candTokens.length >= 2 && isOrderedTokenSubsequence(candTokens, ansTokens)) {
      return true;
    }
    if (ansTokens.length >= 2 && isOrderedTokenSubsequence(ansTokens, candTokens)) {
      return true;
    }

    // Unambiguous single surname match (>= 5 chars) against final surname token
    if (candTokens.length === 1 && candTokens[0].length >= 5) {
      const surname = ansTokens[ansTokens.length - 1];
      if (candTokens[0] === surname) return true;
      // "Wright" matching "Wright Bersaudara"
      if (ansTokens.length === 2 && ansTokens[1] === "bersaudara" && candTokens[0] === ansTokens[0]) {
        return true;
      }
    }
  }

  return false;
}

export function doesTextMatchFactAnswer(candidateText: string, fact: FactRecord): boolean {
  const cleanedCand = (candidateText || "").replace(/\s*\([^)]*\)\s*/g, " ").trim();
  if (!cleanedCand) return false;
  const answerParts = fact.answer
    .split(/\s*\/\s*|\s+atau\s+/i)
    .map((part) => part.replace(/\s*\([^)]*\)\s*/g, " ").trim())
    .filter(Boolean);
  if (answerParts.length === 0) return false;
  return answerParts.some((part) => matchesSingleCandidate(cleanedCand, part, fact));
}

/**
 * Indeks semua opsi yang menyebut jawaban fakta (persis atau varian nama sah).
 * Pemanggil wajib abstain bila hasilnya bukan tepat satu.
 */
export function findFactChoiceIndexes(choices: readonly string[], fact: FactRecord): number[] {
  const answerNorm = normalizeText(fact.answer);
  return choices.flatMap((choice, index) =>
    normalizeText(choice) === answerNorm || doesTextMatchFactAnswer(choice, fact) ? [index] : [],
  );
}

/**
 * Jawaban pembanding Target Gate. Untuk PG, opsi tunggal yang terbukti cocok
 * ("Thomas Edison") sah di samping nama kanonik; opsi lain tetap ditolak.
 */
export function expectedAnswerForGate(fact: FactRecord, choices: readonly string[] = []): string {
  const indexes = findFactChoiceIndexes(choices, fact);
  if (indexes.length !== 1) return fact.answer;
  const choice = choices[indexes[0]];
  return normalizeText(choice) === normalizeText(fact.answer) ? fact.answer : `${fact.answer} atau ${choice}`;
}

export function isMentionedInFactNotes(candidateText: string, fact: FactRecord): boolean {
  if (!fact.notes) return false;
  const candNorm = stripHonorifics(normalizeText(candidateText));
  const tokens = candNorm.split(" ").filter(Boolean);
  // Require at least 2 tokens so common single words never suppress valid elimination.
  if (tokens.length < 2) return false;
  const notesNorm = ` ${normalizeText(fact.notes)} `;
  return notesNorm.includes(` ${candNorm} `);
}

interface ParsedOption {
  key: string;
  text: string;
}

/**
 * Extracts stem and sequential A..H options without splitting middle initials
 * like "W. R. Supratman" or "B. J. Habibie".
 */
function parseSequentialMcq(question: string): { stem: string; options: ParsedOption[] } {
  const raw = (question || "").trim();
  const startMatch = raw.match(/(?:^|[\s\n:?])(A[.)])\s+/);
  if (!startMatch || startMatch.index === undefined) {
    return { stem: raw, options: [] };
  }
  const offsetInMatch = startMatch[0].indexOf(startMatch[1]);
  const aStart = startMatch.index + offsetInMatch;
  const stem = raw.slice(0, aStart).trim();
  const tail = raw.slice(aStart).trim();

  const optionStarts: Array<{ key: string; index: number; len: number }> = [];
  let expectedCode = "A".charCodeAt(0);
  const markerRe = /(?:^|[\s\n,;])([A-H])[.)]\s+/g;
  let m: RegExpExecArray | null;
  while ((m = markerRe.exec(tail)) !== null) {
    const letter = m[1].toUpperCase();
    if (letter.charCodeAt(0) === expectedCode) {
      const markerOffset = m[0].indexOf(m[1]);
      optionStarts.push({
        key: letter,
        index: m.index + markerOffset,
        len: m[0].length - markerOffset,
      });
      expectedCode += 1;
    }
  }

  if (optionStarts.length < 2) return { stem: raw, options: [] };

  const options: ParsedOption[] = [];
  for (let i = 0; i < optionStarts.length; i++) {
    const curr = optionStarts[i];
    const nextStart = i + 1 < optionStarts.length ? optionStarts[i + 1].index : tail.length;
    const text = tail
      .slice(curr.index + curr.len, nextStart)
      .replace(/[;,\s]+$/, "")
      .trim();
    if (text) options.push({ key: curr.key, text });
  }
  return options.length >= 2 ? { stem, options } : { stem: raw, options: [] };
}

function getOrderedOptions(
  question: string,
  rawOptions?: Record<string, string>,
): { stem: string; options: ParsedOption[] } {
  const parsed = parseSequentialMcq(question);
  if (rawOptions && Object.keys(rawOptions).length >= 2) {
    const entries = Object.entries(rawOptions)
      .map(([key, text]) => ({
        key: key.toUpperCase().replace(/[.)]/g, "").trim(),
        text: (text || "").trim(),
      }))
      .filter((o) => /^[A-H]$/.test(o.key) && o.text.length > 0)
      .sort((a, b) => a.key.localeCompare(b.key));
    if (entries.length >= 2) {
      return { stem: parsed.stem, options: entries };
    }
  }
  return parsed;
}

const NEGATION_MARKER_RE = /\b(?:bukan(?:lah)?|kecuali|tidak\s+termasuk|selain|pengecualian)\b/i;
const PLURAL_SELECT_RE = /\b(?:pilih\s+(?:dua|tiga|empat|semua|\d+)|sebutkan\s+(?:dua|tiga|empat|\d+)|apa\s+saja|siapa\s+saja)\b/i;

export function solveFactBankNegatedMcq(
  question: string,
  lookupFact: (target: QuestionTarget) => FactRecord | null,
  rawOptions?: Record<string, string>,
): FactBankDerivedHit | null {
  if (!question || !NEGATION_MARKER_RE.test(question)) return null;
  if (PLURAL_SELECT_RE.test(question)) return null;

  const { stem, options } = getOrderedOptions(question, rawOptions);
  if (options.length < 2) return null;

  if (options.some((o) => isMetaOption(o.text))) return null;

  // Reject boolean option sets (handled by verifyFactBankBooleanStatement)
  const isBooleanChoiceSet =
    options.length === 2 &&
    options.every((o) => /^(?:benar|salah|betul|ya|tidak|true|false)$/i.test(o.text));
  if (isBooleanChoiceSet) return null;

  const stemTarget = parseQuestionTarget(stem);
  let positiveTarget: QuestionTarget = {
    ...stemTarget,
    negated: false,
    choices: undefined,
    ambiguities: stemTarget.ambiguities.filter((a) => a !== "relation_unknown"),
  };

  let fact = positiveTarget.relation && positiveTarget.relation !== "MEMBER_OF"
    ? lookupFact(positiveTarget)
    : null;

  if (!fact) {
    const positiveStem = stem
      .replace(
        /\b(?:yang\s+)?(?:bukan(?:lah)?(?:\s+merupakan)?|tidak\s+termasuk|kecuali|selain)\s+/i,
        "",
      )
      .replace(/\s+/g, " ")
      .trim();
    const reparsed = parseQuestionTarget(positiveStem);
    positiveTarget = {
      ...reparsed,
      negated: false,
      choices: undefined,
    };
    if (!positiveTarget.relation || positiveTarget.relation === "MEMBER_OF") {
      return null;
    }
    fact = lookupFact(positiveTarget);
  }

  if (!fact) return null;

  const matching: ParsedOption[] = [];
  const nonMatching: ParsedOption[] = [];
  for (const opt of options) {
    if (doesTextMatchFactAnswer(opt.text, fact)) {
      matching.push(opt);
    } else {
      nonMatching.push(opt);
    }
  }

  // Strict unique elimination: >= 1 option matches the verified fact,
  // and EXACTLY 1 option does not match (and isn't a documented co-contributor).
  if (matching.length < 1 || nonMatching.length !== 1) return null;
  const winner = nonMatching[0];
  if (isMentionedInFactNotes(winner.text, fact)) return null;

  const matchedLabel = matching.map((m) => `${m.key}. ${m.text}`).join(", ");
  return {
    answer: `${winner.key}. ${winner.text}`,
    explanation: `Berdasarkan fakta terstruktur ${fact.entityName} (${fact.relation}: ${fact.answer}), opsi yang cocok adalah ${matchedLabel}, sehingga pengecualian yang tepat adalah ${winner.key}. ${winner.text}.`,
    category: inferFactBankCategory(fact),
    detectedType: "PILIHAN GANDA",
    fact,
    contract: {
      target: fact.relation,
      answerType: "CHOICE",
      polarityRead: true,
      quantifierRead: true,
      targetExact: true,
      evidence: `${fact.entityId}::${fact.relation}`,
    },
  };
}

interface BooleanPromptStyle {
  statement: string;
  positiveLabel: "Benar" | "True" | "Ya";
  negativeLabel: "Salah" | "False" | "Tidak";
  options: ParsedOption[];
}

function parseBooleanPrompt(question: string): BooleanPromptStyle | null {
  const raw = (question || "").trim();
  if (!raw) return null;

  const { stem, options } = parseSequentialMcq(raw);
  let activeText = raw;
  let validOptions: ParsedOption[] = [];
  if (options.length >= 2) {
    const allBoolean =
      options.length === 2 &&
      options.every((o) => /^(?:benar|salah|betul|ya|tidak|true|false)$/i.test(o.text));
    if (!allBoolean) return null;
    activeText = stem;
    validOptions = options;
  }

  const cleanStatement = (s: string) =>
    s.replace(/^[\s"'“‘:(.,;-]+|[\s"'”’):.,;?!-]+$/g, "").trim();

  // Pattern 1: "<statement>. Benar atau Salah?" / "Betul atau Salah?"
  let m = activeText.match(/^(.*?)[.,;:\s—–-]+(?:apakah\s+)?(?:pernyataan\s+(?:ini|tersebut)\s+)?(?:benar|betul)\s*(?:atau|\/)\s*salah\s*\??\s*$/i);
  if (m && m[1]?.trim()) {
    return { statement: cleanStatement(m[1]), positiveLabel: "Benar", negativeLabel: "Salah", options: validOptions };
  }

  // Pattern 2: "<statement>. True or False?"
  m = activeText.match(/^(.*?)[.,;:\s—–-]+true\s*(?:or|\/)\s*false\s*\??\s*$/i);
  if (m && m[1]?.trim()) {
    return { statement: cleanStatement(m[1]), positiveLabel: "True", negativeLabel: "False", options: validOptions };
  }

  // Pattern 3: "True or false: <statement>?"
  m = activeText.match(/^true\s*(?:or|\/)\s*false\s*[:.,;—–-]\s*(.+?)\??\s*$/i);
  if (m && m[1]?.trim()) {
    return { statement: cleanStatement(m[1]), positiveLabel: "True", negativeLabel: "False", options: validOptions };
  }

  // Pattern 4: "<statement>, ya atau tidak?" / "Jawab ya atau tidak: <statement>?"
  m = activeText.match(/^(.*?)[.,;:\s—–-]+ya\s*(?:atau|\/)\s*tidak\s*\??\s*$/i);
  if (m && m[1]?.trim()) {
    return { statement: cleanStatement(m[1]), positiveLabel: "Ya", negativeLabel: "Tidak", options: validOptions };
  }
  m = activeText.match(/^(?:jawab\s+)?ya\s*(?:atau|\/)\s*tidak\s*[:.,;—–-]\s*(.+?)\??\s*$/i);
  if (m && m[1]?.trim()) {
    return { statement: cleanStatement(m[1]), positiveLabel: "Ya", negativeLabel: "Tidak", options: validOptions };
  }

  // Pattern 5: "Benarkah <statement>?" / "Betulkah <statement>?" / "Apakah benar <statement>?"
  m = activeText.match(/^(?:benarkah|betulkah|apakah\s+(?:benar|betul)(?:\s+bahwa)?)\s+(.+?)\??\s*$/i);
  if (m && m[1]?.trim()) {
    return { statement: cleanStatement(m[1]), positiveLabel: "Benar", negativeLabel: "Salah", options: validOptions };
  }

  // Pattern 6: Statement with explicit A. Benar B. Salah options
  if (validOptions.length === 2) {
    const hasTrueFalse = validOptions.some((o) => /^(?:true|false)$/i.test(o.text));
    const hasYaTidak = validOptions.some((o) => /^(?:ya|tidak)$/i.test(o.text));
    return {
      statement: cleanStatement(activeText),
      positiveLabel: hasTrueFalse ? "True" : hasYaTidak ? "Ya" : "Benar",
      negativeLabel: hasTrueFalse ? "False" : hasYaTidak ? "Tidak" : "Salah",
      options: validOptions,
    };
  }

  return null;
}

const PERSON_SUBJECT_RE = /^(?:presiden|wakil\s+presiden|wapres|perdana\s+menteri|penemu|pencipta|penulis|pengarang|pendiri)\b/i;

function targetFromSubjectPhrase(phrase: string): QuestionTarget | null {
  const clean = phrase.replace(/[?.!,;:]+$/g, "").trim();
  if (!clean) return null;
  // Multi-entity conjunction on target side must abstain.
  if (/\bdan\b/i.test(clean)) return null;

  const probes = PERSON_SUBJECT_RE.test(clean)
    ? [`Siapa ${clean}?`, `${clean} adalah?`]
    : [`Apa ${clean}?`, `${clean} adalah?`];

  for (const probe of probes) {
    const target = parseQuestionTarget(probe);
    if (
      target.relation &&
      target.entityText &&
      target.confidence >= 0.9 &&
      !target.negated &&
      target.ambiguities.length === 0
    ) {
      return target;
    }
  }
  return null;
}

function extractDeclarativeClaim(
  statement: string,
  lookupFact: (target: QuestionTarget) => FactRecord | null,
): { fact: FactRecord; claimedValue: string } | null {
  const s = statement.trim();
  if (!s) return null;

  // Guard out negation, hypothetical/premise framing, quantifiers, and multi-clauses.
  if (/\b(?:bukan|tidak|tak|belum|kecuali|selain)\b/i.test(s)) return null;
  if (/\b(?:jika|kalau|bila|seandainya|menurut\s+premis|berdasarkan\s+premis|semua|sebagian|beberapa|tidak\s+semua)\b/i.test(s)) {
    return null;
  }
  if (/[,;].*\b(?:dan|atau|sedangkan|tetapi|namun)\b/i.test(s)) return null;
  if (/\b(?:sekarang|saat\s+ini|hari\s+ini|terkini|terbaru|kini)\b/i.test(s)) return null;

  // 1. Copula: "<LHS> adalah/ialah/merupakan <RHS>" (forward & inverted)
  const copulaMatch = s.match(/^(.+?)\s+(?:adalah|ialah|merupakan)\s+(.+)$/i);
  if (copulaMatch) {
    const lhs = copulaMatch[1].trim();
    const rhs = copulaMatch[2].trim();
    if (lhs && rhs) {
      const fwdTarget = targetFromSubjectPhrase(lhs);
      if (fwdTarget) {
        const fwdFact = lookupFact(fwdTarget);
        if (fwdFact) return { fact: fwdFact, claimedValue: rhs };
      }
      const invTarget = targetFromSubjectPhrase(rhs);
      if (invTarget) {
        const invFact = lookupFact(invTarget);
        if (invFact) return { fact: invFact, claimedValue: lhs };
      }
    }
  }

  // 2. Relational non-copula templates
  const relationalTemplates: Array<{ re: RegExp; makeProbe: (entity: string) => string }> = [
    {
      re: /^(.+?)\s+(?:terletak|berada)\s+di\s+provinsi\s+(.+)$/i,
      makeProbe: (entity) => `${entity} terletak di provinsi mana?`,
    },
    {
      re: /^(.+?)\s+(?:terletak|berada)\s+di\s+(?:negara\s+)?(.+)$/i,
      makeProbe: (entity) => `${entity} terletak di negara mana?`,
    },
    {
      re: /^(.+?)\s+(?:ditemukan|diciptakan)\s+oleh\s+(.+)$/i,
      makeProbe: (entity) => `${entity} ditemukan oleh siapa?`,
    },
    {
      re: /^(.+?)\s+(?:ditulis|dikarang)\s+oleh\s+(.+)$/i,
      makeProbe: (entity) => `${entity} ditulis oleh siapa?`,
    },
    {
      re: /^(.+?)\s+(?:terjadi|dilaksanakan|diadakan|berlangsung)\s+(?:pada\s+)?tahun\s+(\d{3,4})$/i,
      makeProbe: (entity) => `${entity} terjadi pada tahun berapa?`,
    },
  ];

  for (const tpl of relationalTemplates) {
    const rm = s.match(tpl.re);
    if (!rm) continue;
    const entity = rm[1].trim();
    const claimedValue = rm[2].trim();
    if (!entity || !claimedValue || /\bdan\b/i.test(entity)) continue;
    const target = parseQuestionTarget(tpl.makeProbe(entity));
    if (target.relation && target.entityText && target.confidence >= 0.9 && !target.negated) {
      const fact = lookupFact(target);
      if (fact) return { fact, claimedValue };
    }
  }

  return null;
}

export function verifyFactBankBooleanStatement(
  question: string,
  lookupFact: (target: QuestionTarget) => FactRecord | null,
): FactBankDerivedHit | null {
  const prompt = parseBooleanPrompt(question);
  if (!prompt) return null;

  const claim = extractDeclarativeClaim(prompt.statement, lookupFact);
  if (!claim) return null;

  const { fact, claimedValue } = claim;
  const matches = doesTextMatchFactAnswer(claimedValue, fact);
  if (!matches && isMentionedInFactNotes(claimedValue, fact)) {
    return null;
  }

  let verdict = matches ? prompt.positiveLabel : prompt.negativeLabel;
  if (prompt.options.length === 2) {
    const matchedOpt = prompt.options.find((opt) =>
      matches
        ? /^(?:benar|betul|ya|true)$/i.test(opt.text)
        : /^(?:salah|tidak|false)$/i.test(opt.text),
    );
    if (matchedOpt) {
      verdict = `${matchedOpt.key}. ${matchedOpt.text}` as typeof verdict;
    }
  }

  const relationNote = matches
    ? `sesuai dengan fakta terstruktur ${fact.entityName} (${fact.relation}: ${fact.answer})`
    : `bertentangan dengan fakta terstruktur ${fact.entityName} (${fact.relation}: ${fact.answer})`;

  return {
    answer: verdict,
    explanation: `Pernyataan tersebut ${relationNote}, terverifikasi ${fact.verifiedAt}.`,
    category: inferFactBankCategory(fact),
    detectedType: prompt.options.length === 2 ? "PILIHAN GANDA" : "BENAR_SALAH",
    fact,
    contract: {
      target: fact.relation,
      answerType: "BOOLEAN",
      polarityRead: true,
      quantifierRead: true,
      targetExact: true,
      evidence: `${fact.entityId}::${fact.relation}`,
    },
  };
}
