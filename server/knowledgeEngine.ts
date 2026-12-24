/**
 * UNIFIED KNOWLEDGE ENGINE 5-STAR
 * Server-side deterministic knowledge engine for Cerdas Cermat AI.
 * 
 * Harmonizes:
 * - Knowledge Graph (Food & Culinary, Music, Culture, Nicknames, Tech, Timeline)
 * - Local General Knowledge (38 Provinces, World Capitals, World Currencies, TPA Antonyms/Synonyms, National Acronyms, Periodic Table, Physics)
 * - Temporal Awareness Check (Bypasses hardcoded answers for real-time/latest facts)
 * - Multiple Choice A/B/C/D/E matching
 */

import {
  isTemporalQuestion,
  normalizeQuery,
  solveChronologicalComparison,
  solveCulinaryQuery,
  solveMusicQuery,
  solveCultureQuery,
  solveGeographyQuery,
  solveTechnologyQuery,
  solveScienceQuery,
  KnowledgeQueryResult,
} from "./knowledgeGraph";

import {
  solveLocalGeneralKnowledge,
} from "./localGeneralKnowledge";

import { extractMultipleChoice, solveNationalAndWorldAcronyms } from "./localMath";
import { normalizeQuizLinguisticNoise, detectOptionStructure, solveLocalOptions, isWhApakahQuery } from "./quizUtils";
export { isWhApakahQuery };
import { safeReverseGraphemes } from "./chatChallengeDetector";

export interface UnifiedKnowledgeResult {
  answer: string;
  category: string;
  confidence: number;
  explanation: string;
  engine: "LOCAL";
  matchedVia: string;
}

/**
 * Checks if a question has a high-confidence local knowledge answer.
 * If temporal words are present ("terbaru", "sekarang", "ranking", dll.), returns false so it goes to GROQ/GEMINI.
 */
export function hasLocalKnowledgeAnswer(rawQuestion: string): boolean {
  if (!rawQuestion || typeof rawQuestion !== "string") return false;
  if (isTemporalQuestion(rawQuestion)) return false;

  // Option-First: If question has structured options, direct fact lookup is forbidden
  const optionAnalysis = detectOptionStructure(rawQuestion);
  if (optionAnalysis.hasOptions) {
    // Only resolve locally if solveLocalOptions matches
    return solveLocalOptions(rawQuestion, optionAnalysis.options, optionAnalysis.choiceType, optionAnalysis.requestedCardinality) !== null;
  }

  const result = solveUnifiedKnowledge(rawQuestion);
  if (!result || result.confidence < 0.85) return false;
  return isIntentCompatible(rawQuestion, result.answer, result.category);
}

/**
 * Intent Compatibility Validator
 * Ensures that a local deterministic answer truly matches the interrogative intent
 * of the user's question, preventing "keyword hijacking" (e.g., answering "PBB" when asked
 * "Di kota mana markas PBB", or answering "Ayam Betutu" when asked about human digestion,
 * or answering "17 Agustus" when asked about constitutional articles).
 */

export function isIntentCompatible(rawQuestion: string, answer: string, category: string): boolean {
  if (!rawQuestion || !answer) return false;
  const q = rawQuestion.toLowerCase();
  const a = answer.toLowerCase();

  // Rule 0: Boolean Interrogative Guard (Rule 4: Boolean Target)
  // If user asks "apakah", "benarkah", "apakah benar", "betul atau salah", "benar atau salah", an entity answer like "Jakarta" or "Soekarno" is incompatible.
  // EXCEPTIONS:
  // 1) Alternative choice questions ("Apakah ... mitosis atau meiosis?") expect one of the named choices, NOT ya/tidak.
  // 2) Indonesian WH-interrogatives with "apakah" ("Pada bidang apakah...", "Disebut apakah...", "Apakah nama/arti/lambang/ibu kota...").
  const isAlternativeChoice = /\b\w+\s+atau\s+\w+/i.test(q) && !/\b(?:ya\s+atau\s+tidak|benar\s+atau\s+salah|betul\s+atau\s+salah|true\s+or\s+false)\b/i.test(q);
  const isWhApakah = isWhApakahQuery(q);
  const isBooleanInquiry =
    !isAlternativeChoice &&
    !isWhApakah &&
    /\b(?:apakah|benarkah|apakah\s+benar|betul\s+atau\s+salah|benar\s+atau\s+salah|ya\s+atau\s+tidak)\b/i.test(q);
  if (isBooleanInquiry && !rawQuestion.match(/^[A-E]\.\s+[^\n]+/gim)) {
    const isBoolAns = /^(?:ya|tidak|benar|salah|true|false)\b/i.test(a.trim());
    if (!isBoolAns) {
      return false;
    }
  }

  // Rule 1: Question asks for LOCATION / CITY / PLACE
  // "di kota mana", "di mana", "kota manakah", "letak", "berada di kota apa", "markas", "kantor pusat"
  const isLocationQuery = /\b(di mana|di kota|kota mana|kota manakah|letak|kantor pusat|markas besar|berada di)\b/i.test(q);
  if (isLocationQuery && !q.includes("apa singkatan") && !q.includes("apa kepanjangan")) {
    // If answer is purely an acronym or date or number or food, it's incompatible
    if (a.match(/^(pbb|who|unesco|asean|wto|fao|imf|dpr|mpr|bpk|kpk|tni|polri)$/i)) {
      return false;
    }
    if (a.match(/\b(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\b/i)) {
      return false;
    }
    if (a.match(/\b(soekarno|hatta|soeharto|habibie|abdurrahman wahid|megawati|yudhoyono|jokowi|prabowo|gibran|mandela|washington|lincoln|einstein|newton|edison)\b/i)) {
      return false;
    }
  }

  // Rule 1b: Question asks for WHEN / YEAR / DATE ("kapan", "tahun berapa", "tanggal berapa")
  const isTemporalInquiry = /\b(?:kapan|kapankah|tahun\s+berapa|pada\s+tahun\s+berapa|tanggal\s+berapa)\b/i.test(q);
  if (isTemporalInquiry && !/\b(?:di\s+mana|kota\s+mana)\b/i.test(q)) {
    const hasTemporalMarker =
      /\d/.test(a) ||
      /\b(?:januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|abad|masehi|sm|zaman|era|masa|tidak\s+pasti|belum)\b/i.test(a);
    if (!hasTemporalMarker) {
      return false;
    }
  }

  // Rule 2: Question asks for CONSTITUTION / LAW / PASAL
  const isLawQuery = /\b(pasal|ayat|uud|undang-undang dasar|konstitusi)\b/i.test(q);
  if (isLawQuery) {
    if (category === "KULINER" || category === "FAUNA" || a.match(/\b(agustus|kartini|pahlawan|sumpah pemuda)\b/i)) {
      return false;
    }
  }

  // Rule 3: Question asks for BIOLOGY / ANATOMY / HUMAN DIGESTION
  const isBiologyQuery = /\b(organ|pencernaan|penyerapan|usus|lambung|ginjal|enzim|sel darah|reabsorpsi|filtrasi)\b/i.test(q);
  if (isBiologyQuery) {
    if (category === "KULINER" || a.includes("ayam") || a.includes("soto") || a.includes("rendang")) {
      return false;
    }
  }

  // Rule 4: Question asks for ORDER / RACE / COMPARATIVE LOGIC with multiple character names
  const isMultiCharacterLogic = (q.includes("andi") && q.includes("budi")) ||
    /\b(urutan|posisi ke-|peringkat|siapa yang paling (lambat|cepat|tinggi|pendek))\b/i.test(q);
  if (isMultiCharacterLogic && (q.includes("daripada") || q.includes("sedangkan") || q.includes("tetapi"))) {
    if (category === "FAUNA" && (a.includes("cheetah") || a.includes("elang"))) {
      return false;
    }
  }

  // Rule 5: Question asks for ACRONYM EXPANSION ("apa kepanjangan dari X" or "singkatan dari WHO/BPOM")
  // vs asking FOR an acronym ("Apa singkatan dari Badan Pengawas Obat dan Makanan?" -> expects "BPOM")
  const singkatanTargetMatch = q.match(/\bsingkatan\s+(?:resmi\s+)?dari\s+([^?.!]+)/i);
  const singkatanTargetWords = singkatanTargetMatch
    ? singkatanTargetMatch[1].trim().split(/\s+/).filter(Boolean)
    : [];
  const asksForExpansionViaSingkatan =
    singkatanTargetWords.length === 1 && singkatanTargetWords[0].length <= 8;
  const asksForAbbreviation =
    /\bsingkatan\s+(?:resmi\s+)?dari\b/i.test(q) && singkatanTargetWords.length >= 2;

  if ((q.includes("apa kepanjangan") || q.includes("kepanjangan dari") || asksForExpansionViaSingkatan) && !asksForAbbreviation) {
    if (a.trim().length <= 5 && !a.includes(" ")) {
      return false;
    }
  }

  // Rule 5b: Question asks for ANIMAL / FAUNA ("hewan apa", "binatang apa", "fauna apa")
  if (/\b(?:hewan\s+apa|binatang\s+apa|fauna\s+apa)\b/i.test(q)) {
    if (category === "GEOGRAFI" || category === "KOTA" || category === "SEJARAH" || category === "KULINER" || a.startsWith("kota ")) {
      return false;
    }
  }

  // Rule 5c: Question asks for MUSICAL INSTRUMENT / WEAPON / DANCE
  if (/\b(?:alat\s+musik|instrumen|senjata|tari|tarian)\b/i.test(q)) {
    if (category === "KULINER" || a.match(/\b(karedok|rendang|gudeg|rawon|pempek|soto|sate|ayam)\b/i)) {
      return false;
    }
    const asksSingleInstrumentNotEnsemble =
      /\b(?:alat\s+musik|instrumen)\b/i.test(q) &&
      !/\b(?:ansambel|sekumpulan|seperangkat|gabungan|kumpulan)\b/i.test(q) &&
      /\b(?:berbentuk|berupa|terdiri\s+dari|bilah|pencon|pencu|dawai|senar|tabung|membran)\b/i.test(q) &&
      !/\b(?:bonang.*saron|saron.*bonang)\b/i.test(q);
    if (asksSingleInstrumentNotEnsemble && /^gamelan$/i.test(a.trim())) {
      return false;
    }
    const describesBilah = /\b(?:bilah(?:-bilah)?|lempeng(?:an)?)\b/i.test(q) && !/\b(?:pencon|pencu|periuk|mangkuk|ceret|dua\s+baris)\b/i.test(q);
    if (describesBilah && /\b(?:bonang|kenong|kempul|gong|kendang|gendang|rebab|suling)\b/i.test(a)) {
      return false;
    }
    const describesPencon = /\b(?:pencon|pencu|periuk|mangkuk\s+logam|ceret|berderet\s+dua\s+baris)\b/i.test(q) && !/\bbilah\b/i.test(q);
    if (describesPencon && /\b(?:saron|demung|peking|gender|slenthem|gambang|kendang|gendang|rebab|suling)\b/i.test(a)) {
      return false;
    }
    const describesWoodBars = /\bbilah(?:-bilah)?\s+kayu\b/i.test(q) && !/\b(?:logam|perunggu|kuningan|besi)\b/i.test(q);
    if (describesWoodBars && /\b(?:saron|demung|peking|gender|slenthem|bonang|kenong|gong)\b/i.test(a)) {
      return false;
    }
  }

  // Rule 5d: Question asks for RELIGION / CORAK ("hindu apa budha", "bercorak apa", "agama apa")
  if (/\b(?:hindu\s+apa\s+(?:buddha|budha)|agama\s+apa|bercorak\s+apa|aliran\s+apa)\b/i.test(q)) {
    if (a.match(/\b(?:jawa|klaten|sleman|magelang|yogyakarta|indonesia|jakarta|kabupaten)\b/i)) {
      return false;
    }
  }

  // Rule 5d: Question asks for CHEMICAL FORMULA / MOLECULE / GAS (not atmospheric layer)
  const asksLayerTarget =
    /\b(?:lapisan\s+(?:atmosfer\s+)?(?:apa|apakah|mana|manakah|tempat|berikut)|(?:pada|di)\s+lapisan\s+(?:apa|apakah|mana|manakah))\b/i.test(q) ||
    /\b(?:berada|terdapat|terletak)\s+(?:pada|di)\s+lapisan\s+(?:apa|apakah|mana|manakah)\b/i.test(q);
  const asksGasSubstance =
    /\b(?:gas|molekul|senyawa|zat|unsur)\s+(?:apa|apakah|mana|manakah|yang|di\s+(?:lapisan\s+)?(?:stratosfer|atmosfer))\b/i.test(q) ||
    /\b(?:tersusun|terdiri)\s+(?:dari|atas)\s+(?:gas|molekul|senyawa|zat|unsur)\b/i.test(q) ||
    /\bgas\s+(?:ozon|rumah\s+kaca)\b/i.test(q);
  if (/\b(?:rumus\s+kimia|rumus|molekul|senyawa|unsur)\b/i.test(q) || (asksGasSubstance && !asksLayerTarget)) {
    if (a.match(/\b(troposfer|stratosfer|mesosfer|termosfer|ionosfer|eksosfer|atmosfer)\b/i)) {
      return false;
    }
  }

  // Rule 5d.0: Question asks for pH / pOH value (not concentration)
  const asksPhValue =
    /\b(?:nilai\s+)?p(?:h|oh)\b/i.test(q) &&
    !/\b(?:berapa|berapakah|tentukan|hitung)\s+(?:konsentrasi|molaritas)\b/i.test(q) &&
    !/\bkonsentrasi\s+(?:ion|h\+|oh[-–−])\s+(?:adalah|sebesar)?\s*(?:berapa|\?)/i.test(q);
  if (asksPhValue && (/^-?\d+\s*[:/]\s*\d+$/.test(a.trim()) || /^10\s*\^\s*-?\d+$/i.test(a.trim()) || /\b\d+(?:[.,]\d+)?\s*[x×*]\s*10\s*\^/i.test(a.trim()))) {
    return false;
  }

  // Rule 5d.0b: Question asks for gift giver/donor, must NOT answer the recipient explicitly named after "kepada"
  const asksDonorNotRecipient =
    /\b(?:hadiah\s+dari|dihadiahkan\s+oleh|menghadiahkan|pemberi\s+hadiah|negara\s+pemberi|memberikan\s+hadiah|diberikan\s+oleh|disumbangkan\s+oleh|menyumbangkan|donatur|hibah\s+dari|dihibahkan\s+oleh)\b/i.test(q) &&
    !/\b(?:menerima\s+hadiah|penerima\s+hadiah|dihadiahkan\s+kepada\s+(?:negara\s+)?(?:mana|manakah|apa|siapa))\b/i.test(q);
  if (asksDonorNotRecipient) {
    const recipientMatch = q.match(/\bkepada\s+(?:negara\s+)?([a-z][a-z\s]{1,30}?)(?=[?.!,]|$|\s+(?:pada|sebagai|untuk|tahun|di|dalam|saat))/i);
    if (recipientMatch) {
      const rec = recipientMatch[1].trim().toLowerCase();
      const recAliases = rec === "as" || rec === "usa" ? ["amerika serikat", "amerika", "as", "usa"] : [rec];
      if (recAliases.some((alias) => alias.length >= 2 && a.toLowerCase().includes(alias))) {
        return false;
      }
    }
  }

  // Rule 5d.1: Question asks for PLANET / SATELLITE
  if (/\b(?:planet|satelit\s+alami)\b/i.test(q) && !/\b(?:lapisan|atmosfer)\b/i.test(q)) {
    if (a.match(/\b(troposfer|stratosfer|mesosfer|termosfer|eksosfer|atmosfer)\b/i)) {
      return false;
    }
  }

  // Rule 5e: Question asks for OPERATING SYSTEM / SOFTWARE
  if (/\b(?:sistem\s+operasi|operating\s+system)\b/i.test(q)) {
    if (category === "TOKOH" || category === "SEJARAH" || a.match(/\b(babbage|newton|einstein|torvalds)\b/i)) {
      return false;
    }
  }

  // Rule 6: Multiple-Choice Option Compatibility Guard
  // If the question contains options (A. ..., B. ..., C. ..., D. ...),
  // the answer MUST match one of the options (either by letter "A." or text matching).
  const mcOptionMatches = rawQuestion.match(/^[A-E]\.\s+[^\n]+/gim);
  if (mcOptionMatches && mcOptionMatches.length >= 2) {
    const cleanAnswer = a.trim().toLowerCase();
    const matchesLetter = /^[a-e]\b/i.test(cleanAnswer);
    const matchesAnyOptionText = mcOptionMatches.some(opt => {
      const optText = opt.replace(/^[A-E]\.\s*/i, "").trim().toLowerCase();
      return optText.includes(cleanAnswer) || cleanAnswer.includes(optText);
    });
    if (!matchesLetter && !matchesAnyOptionText) {
      // Local answer is not in the options provided by the user!
      return false;
    }
  }

  // Rule 7: Question asks for PERSON ("siapa / siapakah / tokoh / sultan / ilmuwan / penemu / raja / kaisar / arsitek / perancang")
  const isPersonQuery = /\b(siapa|siapakah|tokoh|sultan|ilmuwan|penemu|raja|kaisar|komponis|penulis|pengarang|pelari|atlet|pemain|arsitek|perancang|navigator|pelaut|penjelajah)\b/i.test(q);
  if (isPersonQuery) {
    // Cannot be date, year, city/country nickname, atmospheric layer, animal, inanimate device, or pure location
    if (a.match(/^\d{1,2}\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+\d{4}$/i)) {
      return false;
    }
    if (a.match(/\b(negeri\s+kincir|kota\s+kembang|negeri\s+gajah|negeri\s+tirai|zamrud\s+khatulistiwa)\b/i)) {
      return false;
    }
    if (a.match(/\b(troposfer|stratosfer|mesosfer|termosfer|eksosfer|atmosfer)\b/i)) {
      return false;
    }
    if (category === "FAUNA" || category === "BIOLOGI" || a.match(/\b(paus|gajah|burung|ikan|buaya|kucing|anjing|komodo)\b/i)) {
      return false;
    }
    const isRoleDescription = /^(?:penemu|pencipta|perancang|pembuat|ilmuwan|tokoh|pelopor|bapak|ibu|penulis|pengarang|presiden|raja|kaisar|sultan)\b/i.test(a.trim());
    if (!isRoleDescription && a.match(/\b(telepon|lampu|radio|pesawat|televisi|komputer|mobil|sepeda|mesin)\b/i)) {
      return false;
    }
    if (a.match(/\b(dki|jakarta|provinsi|kabupaten|kota|kecamatan|jalan|kelurahan|indonesia)\b/i) && !a.match(/\b(soekarno|hatta|kartini|sudirman|habibie|wahid|megawati|yudhoyono|jokowi|prabowo|silaban|soedarsono)\b/i)) {
      return false;
    }
  }

  // Rule 8: Question asks for COUNTRY ("negara manakah / negara apa / nama negara")
  const isCountryQuery = /\b(negara\s+(?:manakah|mana|apa|tersebut)|nama\s+negara)\b/i.test(q);
  if (isCountryQuery) {
    if (a.match(/\b(troposfer|stratosfer|mesosfer|termosfer|eksosfer|atmosfer)\b/i)) {
      return false;
    }
    if (a.match(/\b(perjanjian|konferensi|deklarasi|perang)\b/i)) {
      return false;
    }
  }

  // Rule 8b: Question asks for ENZYME ("enzim apa / enzim yang / nama enzim")
  const isEnzymeQuery = /\b(?:enzim\s+(?:yang|apa|manakah)|nama\s+enzim)\b/i.test(q);
  if (isEnzymeQuery) {
    if (a.match(/\b(?:karbohidrat|amilum|protein|lemak|vitamin|mineral)\b/i) && !a.match(/\b(?:ptialin|pepsin|tripsin|lipase|amilase|renin)\b/i)) {
      return false;
    }
  }

  // Rule 9: Question asks for CAPITAL / CITY ("ibukota / ibu kota / kota manakah / kota apa")
  const isCapitalQuery = /\b(ibu\s*kota|ibukota|kota\s+manakah|kota\s+apa)\b/i.test(q);
  if (isCapitalQuery) {
    if (a.match(/\b(soekarno|hatta|soeharto|habibie|megawati|jokowi|prabowo|mandela|washington)\b/i)) {
      return false;
    }
  }

  // Rule 10: Question asks for KINGDOM / EMPIRE / SEJARAH ("kerajaan / kesultanan / dinasti")
  const isKingdomQuery = /\b(kerajaan|kesultanan|dinasti|kekaisaran)\b/i.test(q);
  if (isKingdomQuery) {
    if (a.match(/\b(paus\s+biru|gajah\s+afrika|burung\s+unta|hiu\s+paus)\b/i)) {
      return false;
    }
  }

  // Rule 11: Foreign Polity Scope Guard
  if (
    /\b(mandela|nelson\s+mandela|george\s+washington|abraham\s+lincoln|filipina|amerika\s+serikat|united\s+states|thailand|siam|jepang|inggris|britania|malaysia|singapura|prancis|perancis|jerman|rusia|tiongkok|china|india|korea|brasil|brazil|australia|belanda|spanyol|italia|turki|mesir|vietnam|brunei|arab\s+saudi|swedia|norwegia|denmark|belgia|swiss|kanada|kamboja|maroko|yordania)\b/i.test(
      q
    )
  ) {
    if (!q.includes("kunjungan") && !q.includes("berkunjung ke") && !q.includes("presiden indonesia") && !q.includes("presiden ri")) {
      if (a.includes("soekarno") || a.includes("soeharto") || a.includes("jokowi") || a.includes("prabowo") || a.includes("mohammad hatta")) {
        return false;
      }
    }
  }

  // Rule 12: Event / Conference / Perjanjian Guard (Patch #27)
  const isEventQuery = /\b(konferensi|perjanjian|gerakan\s+non-blok|deklarasi|perang|peristiwa)\b/i.test(q);
  if (isEventQuery) {
    if (a.match(/\b(kota\s+kembang|paris\s+van\s+java|negeri\s+kincir|zamrud\s+khatulistiwa)\b/i)) {
      return false;
    }
  }

  // Rule 13: Financial Institution / International Organization Guard (Patch #27)
  const isOrgQuery = /\b(lembaga\s+keuangan|organisasi\s+internasional|badan\s+keuangan|stabilitas\s+moneter)\b/i.test(q);
  if (isOrgQuery) {
    if (a.match(/^(new york|washington|geneva|jenewa|paris|london|jakarta)$/i)) {
      return false;
    }
  }

  // Rule 14: Adversarial Exclusion Guard (e.g. Sydney bukan ibukota Australia -> Canberra)
  if (q.includes("sydney") && q.includes("australia") && (q.includes("ibukota") || q.includes("ibu kota"))) {
    if (a.toLowerCase().includes("sydney") || a.toLowerCase() === "tidak") {
      return false;
    }
  }

  // Rule 15: Negation Polarity Guard (Patch #27)
  if (/\b(bukan|tidak\s+termasuk|kecuali)\b/i.test(q) && /\bmarsupialia|hewan\s+berkantong\b/i.test(q)) {
    if (/\b(kanguru|koala|wombat|possum)\b/i.test(a)) {
      return false;
    }
  }

  // Rule 16: Question asks for YEAR / TEMPORAL ("pada tahun berapa / tahun berapa")
  const isYearQuery = /\b(?:pada\s+tahun\s+berapa|tahun\s+berapa)\b/i.test(q);
  if (isYearQuery) {
    const hasYear = /\b(?:1\d{3}|20\d{2}|\d+\s*sm)\b/.test(a);
    if (!hasYear) {
      return false;
    }
  }

  return true;
}

function isSpecificLocationQuery(norm: string): boolean {
  if (norm.includes("berasal dari") || norm.includes("asal dari")) {
    const parts = norm.split(/berasal dari|asal dari/);
    if (parts.length > 1) {
      const after = parts[1].trim().replace(/[?.!]/g, "").trim();
      if (after && !after.match(/^(mana|apa|daerah\s+mana|provinsi\s+mana|kota\s+mana|wilayah\s+mana|negara\s+mana|pulau\s+mana)/i)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Resolves a question using the 5-Star Local Knowledge Engine.
 * Returns null if no high-confidence deterministic fact exists.
 */
export function solveUnifiedKnowledge(rawQuestion: string): UnifiedKnowledgeResult | null {
  if (!rawQuestion || typeof rawQuestion !== "string") return null;

  // 1. Guard: Temporal questions (facts that change rapidly must NOT use static local knowledge)
  if (isTemporalQuestion(rawQuestion)) {
    return null;
  }

  // Special exception: President negation query or Proclamation negation query
  if (
    (/\b(bukan|tidak|tidak\s+menjadi|tidak\s+termasuk|selain|bukanlah|tak)\b/i.test(rawQuestion) &&
      /presiden/i.test(rawQuestion) && !/wakil/i.test(rawQuestion) &&
      /\b(pertama|ke-1|ke 1|kedua|ke-2|ke 2)\b/i.test(rawQuestion)) ||
    (/\b(bukan|tidak|selain|kecuali)\b/i.test(rawQuestion) &&
      /proklamasi/i.test(rawQuestion) &&
      /(?:menandatangani|penandatangan|tanda\s+tangan)/i.test(rawQuestion))
  ) {
    const gkRes = solveLocalGeneralKnowledge(rawQuestion);
    if (gkRes) {
      return {
        answer: gkRes.answer,
        category: gkRes.category || "SEJARAH & TWK",
        confidence: 1,
        explanation: gkRes.explanation,
        engine: "LOCAL",
        matchedVia: "local_general_knowledge_negation",
      };
    }
  }

  // 1b. Guard: Negation questions (BUKAN, TIDAK, TIDAK MENJADI, BUKANLAH, SELAIN, KECUALI) must not use static positive fact lookups
  if (/\b(bukan|tidak|tidak\s+menjadi|tidak\s+termasuk|selain|bukanlah|tidak\s+benar|bukan\s+merupakan|kecuali|tak)\b/i.test(rawQuestion)) {
    return null;
  }

  // 1c. Guard: Option Structure Detector (Option-First rule)
  // When an option structure is present (A, B, C, D...), DIRECT FACT knowledge
  // must NOT override option selection!
  const optionAnalysis = detectOptionStructure(rawQuestion);
  if (optionAnalysis.hasOptions) {
    return null;
  }

  // 2. Extract multiple choice options (A, B, C, D, E) if present
  const { cleanQuestion, options } = extractMultipleChoice(rawQuestion);
  const targetQuestion = cleanQuestion || rawQuestion;
  const norm = normalizeQuery(targetQuestion);

  // 2b. Guard: Verification questions specifying a non-wh candidate location (e.g. "Pempek berasal dari Bandung?")
  // Must not return DB origin as if question were open-ended; route to Groq for factual correction.
  if (isSpecificLocationQuery(norm)) {
    return null;
  }

  // 2c. Reversed Question Check (e.g. "?aisenodnI amatrep nediserp apaiS")
  if (
    (targetQuestion.trim().startsWith("?") && targetQuestion.length > 5) ||
    /\b(apais|apa|napuk|amane|naman)\b/i.test(targetQuestion)
  ) {
    const reversed = safeReverseGraphemes(targetQuestion.trim());
    if (/^(siapa|apa|kapan|dimana|di mana|bagaimana|berapa|mengapa|kenapa)\b/i.test(reversed)) {
      const reversedRes = solveUnifiedKnowledge(reversed);
      if (reversedRes) {
        return {
          ...reversedRes,
          explanation: `[Tantangan Kalimat Terbalik: "${reversed}"] ${reversedRes.explanation}`,
          matchedVia: "reversed_question_knowledge",
        };
      }
    }
  }

  // 3. Chronological reasoning ("Mana yang terjadi lebih dahulu: X atau Y?")
  const chronoRes = solveChronologicalComparison(targetQuestion, options);
  if (chronoRes && chronoRes.confidence >= 0.85) {
    return {
      answer: chronoRes.answer,
      category: chronoRes.category,
      confidence: chronoRes.confidence,
      explanation: chronoRes.explanation,
      engine: "LOCAL",
      matchedVia: chronoRes.matchedVia || "chronological_engine",
    };
  }

  // 4. Food & Culinary Engine ("Makanan khas Palembang?", "Bahan utama pempek?", dsb.)
  const culinaryRes = solveCulinaryQuery(norm, targetQuestion, options);
  if (culinaryRes && culinaryRes.confidence >= 0.85) {
    return {
      answer: culinaryRes.answer,
      category: culinaryRes.category,
      confidence: culinaryRes.confidence,
      explanation: culinaryRes.explanation,
      engine: "LOCAL",
      matchedVia: culinaryRes.matchedVia || "culinary_graph",
    };
  }

  // 5. Music, Instruments & Regional Songs ("Alat musik Jawa Barat yang digoyangkan?", dsb.)
  const musicRes = solveMusicQuery(norm, targetQuestion, options);
  if (musicRes && musicRes.confidence >= 0.85) {
    return {
      answer: musicRes.answer,
      category: musicRes.category,
      confidence: musicRes.confidence,
      explanation: musicRes.explanation,
      engine: "LOCAL",
      matchedVia: musicRes.matchedVia || "music_graph",
    };
  }

  // 6. Culture, Dance, Traditional House, Weapons ("Rumah adat Minangkabau?", "Tari Saman?")
  const cultureRes = solveCultureQuery(norm, targetQuestion, options);
  if (cultureRes && cultureRes.confidence >= 0.85) {
    return {
      answer: cultureRes.answer,
      category: cultureRes.category,
      confidence: cultureRes.confidence,
      explanation: cultureRes.explanation,
      engine: "LOCAL",
      matchedVia: cultureRes.matchedVia || "culture_graph",
    };
  }

  // 7. Geography, City Nicknames & Extreme Points ("Kota Kembang?", "Bandung?", "Ibu kota Australia?")
  const geoRes = solveGeographyQuery(norm, targetQuestion, options);
  if (geoRes && geoRes.confidence >= 0.85) {
    return {
      answer: geoRes.answer,
      category: geoRes.category,
      confidence: geoRes.confidence,
      explanation: geoRes.explanation,
      engine: "LOCAL",
      matchedVia: geoRes.matchedVia || "geography_graph",
    };
  }

  // 8. Technology & Internet ("Penemu WWW?", "Pencipta Linux?", dsb.)
  const techRes = solveTechnologyQuery(norm, targetQuestion, options);
  if (techRes && techRes.confidence >= 0.85) {
    return {
      answer: techRes.answer,
      category: techRes.category,
      confidence: techRes.confidence,
      explanation: techRes.explanation,
      engine: "LOCAL",
      matchedVia: techRes.matchedVia || "technology_graph",
    };
  }

  // 9. Science & Astronomy ("Planet terbesar?", "Planet terkecil?", dsb.)
  const scienceRes = solveScienceQuery(norm, targetQuestion, options);
  if (scienceRes && scienceRes.confidence >= 0.85) {
    return {
      answer: scienceRes.answer,
      category: scienceRes.category,
      confidence: scienceRes.confidence,
      explanation: scienceRes.explanation,
      engine: "LOCAL",
      matchedVia: scienceRes.matchedVia || "science_graph",
    };
  }

  // 10. National & World Acronyms (UNESCO, BMKG, KPK, ASEAN, PBB, BPK, WHO, NATO, IMF, FIFA)
  const acronymRes = solveNationalAndWorldAcronyms(targetQuestion);
  if (acronymRes) {
    const rawConf = typeof acronymRes.confidence === "number" ? acronymRes.confidence : 1;
    const conf = rawConf > 1 ? rawConf / 100 : rawConf;
    if (conf >= 0.85) {
      return {
        answer: acronymRes.answer,
        category: "ORGANISASI",
        confidence: conf,
        explanation: acronymRes.explanation,
        engine: "LOCAL",
        matchedVia: "acronym_solver",
      };
    }
  }

  // 11. Comprehensive Local General Knowledge (38 Provinces, World Capitals, Currencies, TPA Synonyms/Antonyms, Periodic Table)
  const gkRes = solveLocalGeneralKnowledge(targetQuestion, options);
  if (gkRes) {
    const rawConf = typeof gkRes.confidence === "number" ? gkRes.confidence : 1;
    const conf = rawConf > 1 ? rawConf / 100 : rawConf;
    if (conf >= 0.85) {
      return {
        answer: gkRes.answer,
        category: gkRes.category || "PENGETAHUAN UMUM",
        confidence: conf,
        explanation: gkRes.explanation,
        engine: "LOCAL",
        matchedVia: "local_general_knowledge",
      };
    }
  }

  // 12. Try raw question if cleanQuestion differed
  if (cleanQuestion && cleanQuestion !== rawQuestion) {
    const rawGkRes = solveLocalGeneralKnowledge(rawQuestion, options);
    if (rawGkRes) {
      const rawConf = typeof rawGkRes.confidence === "number" ? rawGkRes.confidence : 1;
      const conf = rawConf > 1 ? rawConf / 100 : rawConf;
      if (conf >= 0.85) {
        return {
          answer: rawGkRes.answer,
          category: rawGkRes.category || "PENGETAHUAN UMUM",
          confidence: conf,
          explanation: rawGkRes.explanation,
          engine: "LOCAL",
          matchedVia: "local_general_knowledge_raw",
        };
      }
    }
  }

  // 13. Typo and conversational shorthand fallback (e.g. "ibukota jepang ap?", "brp planet di tata surya")
  const noiseCleaned = normalizeQuizLinguisticNoise(targetQuestion);
  if (noiseCleaned && noiseCleaned.toLowerCase().trim() !== targetQuestion.toLowerCase().trim()) {
    const normCleaned = normalizeQuery(noiseCleaned);
    const cleanedGk = solveLocalGeneralKnowledge(noiseCleaned, options);
    if (cleanedGk && (typeof cleanedGk.confidence !== "number" || cleanedGk.confidence >= 0.85)) {
      return {
        answer: cleanedGk.answer,
        category: cleanedGk.category || "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: cleanedGk.explanation,
        engine: "LOCAL",
        matchedVia: "local_general_knowledge_noise_normalized",
      };
    }
    const cleanedGeo = solveGeographyQuery(normCleaned, noiseCleaned, options);
    if (cleanedGeo && cleanedGeo.confidence >= 0.85) {
      return {
        answer: cleanedGeo.answer,
        category: cleanedGeo.category,
        confidence: cleanedGeo.confidence,
        explanation: cleanedGeo.explanation,
        engine: "LOCAL",
        matchedVia: "geography_graph_noise_normalized",
      };
    }
    const cleanedTech = solveTechnologyQuery(normCleaned, noiseCleaned, options);
    if (cleanedTech && cleanedTech.confidence >= 0.85) {
      return {
        answer: cleanedTech.answer,
        category: cleanedTech.category,
        confidence: cleanedTech.confidence,
        explanation: cleanedTech.explanation,
        engine: "LOCAL",
        matchedVia: "technology_graph_noise_normalized",
      };
    }
  }

  return null;
}
