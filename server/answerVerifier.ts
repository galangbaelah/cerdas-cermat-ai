/**
 * UNIVERSAL ANSWER VERIFICATION & CONTRACT LAYER (PATCH #25)
 * Location: server/answerVerifier.ts
 *
 * Implements:
 * 1. Answer Type Contract enforcement (PERSON, COUNTRY, CITY, SATELLITE, PLANET, etc.)
 * 2. Non-existent institution / impossible premise detection
 * 3. Fictional entity & epistemic uncertainty guarding
 * 4. Unified confidence calculation model
 */

import { UniversalQuestionIR, UniversalAnswerType } from "./types/universalQuestionIR";
import { evaluateQuestionPremise } from "./premiseVerifier";
import { verifyAnswer, SemanticVerificationResult } from "./semanticVerifier";
import { parseOptionsFromQuestion } from "./quizUtils";

export interface AnswerContractVerification {
  isValid: boolean;
  contractStatus: "VALID" | "TYPE_MISMATCH" | "IMPOSSIBLE_PREMISE" | "UNCERTAIN" | "ACCEPTED";
  enforcedAnswer?: string;
  reason?: string;
  adjustedConfidence: number;
}

const KNOWN_PLANETS = new Set(["merkurius", "mercury", "venus", "bumi", "earth", "mars", "jupiter", "yupiter", "saturnus", "saturn", "uranus", "neptunus", "neptune"]);
const KNOWN_SATELLITES = new Set(["bulan", "moon", "titan", "ganymede", "ganimeda", "callisto", "io", "europa", "phobos", "deimos", "triton", "charon", "enceladus"]);
const NON_EXISTENT_INSTITUTIONS = [
  { match: /presiden\s+(?:pertama\s+)?(?:dari\s+)?(?:negara\s+)?malaysia/i, reason: "Malaysia adalah monarki konstitusional yang dipimpin Yang di-Pertuan Agong dan Perdana Menteri, tidak memiliki Presiden." },
  { match: /presiden\s+(?:pertama\s+)?(?:dari\s+)?(?:negara\s+)?inggris|presiden\s+(?:pertama\s+)?(?:dari\s+)?(?:negara\s+)?britania/i, reason: "Inggris adalah monarki parlementer, dipimpin Raja/Ratu dan Perdana Menteri, tidak memiliki Presiden." },
  { match: /presiden\s+(?:pertama\s+)?(?:dari\s+)?(?:benua\s+)?antartika/i, reason: "Antartika adalah benua tanpa pemerintahan atau presiden berdaulat." },
  { match: /raja\s+(?:pertama\s+)?(?:ke-\d+\s+)?(?:dari\s+)?(?:negara\s+)?amerika\s+serikat/i, reason: "Amerika Serikat berbentuk republik presidensial, tidak memiliki raja." },
  { match: /perdana\s+menteri\s+(?:pertama\s+)?(?:aktif\s+)?(?:di\s+)?(?:negara\s+)?indonesia/i, reason: "Indonesia menganut sistem presidensial murni dan tidak memiliki jabatan perdana menteri." },
];

/** Jawaban ini salah satu pilihan yang tertulis di soal ("D", "D. Gaya gravitasi", atau isinya saja). */
function isListedOption(candidate: string, question: string): boolean {
  const options = parseOptionsFromQuestion(question);
  if (options.size < 2) return false;
  const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const letter = candidate.trim().match(/^\(?([A-H])(?:[.):]\s*(.*))?$/is);
  const listed = letter ? options.get(letter[1].toUpperCase()) : undefined;
  if (letter && listed !== undefined && (!letter[2] || norm(letter[2]) === norm(listed))) return true;
  const plain = norm(candidate);
  return plain.length > 0 && [...options.values()].some((o) => norm(o) === plain);
}

/**
 * Validates candidate answer against IR Answer Type Contract
 */
export function verifyAnswerContract(
  candidate: string,
  ir: UniversalQuestionIR,
  rawConfidence: number = 80
): AnswerContractVerification {
  if (!candidate || candidate.trim().length === 0) {
    return {
      isValid: false,
      contractStatus: "UNCERTAIN",
      enforcedAnswer: "TIDAK PASTI",
      reason: "Empty candidate answer",
      adjustedConfidence: 0,
    };
  }

  const cleanAns = candidate.trim().toLowerCase();
  const qLower = ir.rawQuestion.toLowerCase();

  // 1. Impossible premise / Non-existent institution & factual relation mismatch check
  for (const inst of NON_EXISTENT_INSTITUTIONS) {
    const isMatch = inst.match.test(qLower);
    if (isMatch) {
      return {
        isValid: true,
        contractStatus: "IMPOSSIBLE_PREMISE",
        enforcedAnswer: "TIDAK PASTI (Institusi tidak ada)",
        reason: typeof inst.reason === "string" ? inst.reason : "Institusi tidak ada dalam sistem tata negara tersebut.",
        adjustedConfidence: 100,
      };
    }
  }

  const premiseEval = evaluateQuestionPremise(ir.rawQuestion);
  const isPremiseCorrectionAnswer = /^(?:tidak\s+pasti|bukan\b|premis\b|tidak\s+ada\b|tidak\s+pernah\b|tidak\s+memiliki\b|0\s*[—-])\b/i.test(cleanAns);
  if (premiseEval.isFalsePremise && premiseEval.enforcedAnswer) {
    // Reject if candidate merely parrots a bare year/number/entity without rejecting the false premise
    if (!isPremiseCorrectionAnswer) {
      return {
        isValid: true,
        contractStatus: "IMPOSSIBLE_PREMISE",
        enforcedAnswer: premiseEval.enforcedAnswer,
        reason: premiseEval.reason || "Premis pertanyaan keliru; kandidat jawaban mengabaikan ketidaksesuaian fakta.",
        adjustedConfidence: 100,
      };
    }
    return {
      isValid: true,
      contractStatus: "VALID",
      reason: "Kandidat jawaban secara akurat menolak atau mengoreksi premis keliru.",
      adjustedConfidence: rawConfidence,
    };
  }

  // 2. Fictional / Unknown trivia check
  if (
    /\b(vibranium|kryptonite|tatooine|narnia|atlantis|harry\s+potter|miki\s+tikus|donald\s+bebek)\b/i.test(qLower) &&
    !/\b(komik|film|novel|cerita|fiksi|karangan|karya)\b/i.test(qLower)
  ) {
    // If asking for physical constants / real properties of fictional entities
    if (/\b(massa\s+atom|koordinat|garis\s+lintang|berat\s+rambut|mata\s+uang|presiden|terletak\s+di\s+galaksi)\b/i.test(qLower)) {
      return {
        isValid: true,
        contractStatus: "UNCERTAIN",
        enforcedAnswer: "TIDAK PASTI (Entitas fiksi / tidak ada data faktual)",
        reason: "Pertanyaan menanyakan properti faktual riil pada entitas fiksi.",
        adjustedConfidence: 95,
      };
    }
  }

  // 3. Answer Type Contract Enforcement
  if (ir.answerType === "SATELLITE") {
    // If candidate is a planet, reject it!
    if (KNOWN_PLANETS.has(cleanAns)) {
      return {
        isValid: false,
        contractStatus: "TYPE_MISMATCH",
        reason: `Jawaban "${candidate}" adalah nama PLANET, sedangkan pertanyaan meminta SATELLITE.`,
        adjustedConfidence: 20,
      };
    }
  }

  if (ir.answerType === "PLANET") {
    // If candidate is a moon/satellite or star, reject it!
    if (KNOWN_SATELLITES.has(cleanAns) || cleanAns === "matahari" || cleanAns === "sun") {
      return {
        isValid: false,
        contractStatus: "TYPE_MISMATCH",
        reason: `Jawaban "${candidate}" bukan PLANET.`,
        adjustedConfidence: 20,
      };
    }
  }

  if (ir.answerType === "BOOLEAN") {
    const isBool = /^(benar|salah|true|false|ya|tidak|betul)$/i.test(cleanAns.replace(/[?!.]/g, ""));
    if (!isBool) {
      return {
        isValid: true,
        contractStatus: "ACCEPTED",
        adjustedConfidence: rawConfidence,
      };
    }
  }

  // Bentuk jawaban pilihan ganda ditentukan pilihannya. Kata "kuadrat" atau
  // "jumlah" di dalam soal tidak membuat jawabannya wajib berupa angka.
  const listedOption = isListedOption(candidate, ir.rawQuestion);

  if (
    !listedOption &&
    (ir.answerType === "NUMBER" || ir.expectedAnswerType === "HOW_MANY" || ir.expectedAnswerType === "MATH") &&
    ir.answerType !== "BOOLEAN" &&
    ir.expectedAnswerType !== "YES_NO"
  ) {
    const isUncertainOrInfinity = /^(?:tidak\s+pasti|tidak\s+ada|tidak\s+memiliki|bukan\b|premis\b|tak\s+hingga|tak\s+terhingga|tidak\s+terhingga|infinity|belum\s+dapat\s+ditentukan|tidak\s+dapat\s+dihitung|nihil|kosong)\b/i.test(cleanAns);
    const hasNum = /[0-9]|nol|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|belas|puluh|ratus|ribu|juta|miliar|setengah|separuh|seperempat|sepertiga|seperdua/i.test(cleanAns);
    if (!hasNum && !isUncertainOrInfinity && cleanAns.length > 0) {
      return {
        isValid: false,
        contractStatus: "TYPE_MISMATCH",
        reason: `Jawaban "${candidate}" tidak memuat besaran angka/numerik untuk tipe ${ir.expectedAnswerType || ir.answerType}.`,
        adjustedConfidence: 30,
      };
    }
  }

  if (!listedOption && (ir.answerType === "PERSON" || ir.expectedAnswerType === "WHO")) {
    if ((/^\d+$/.test(cleanAns) || /^(?:benar|salah|true|false|ya|tidak)$/i.test(cleanAns) || KNOWN_PLANETS.has(cleanAns)) && !isPremiseCorrectionAnswer) {
      return {
        isValid: false,
        contractStatus: "TYPE_MISMATCH",
        reason: `Jawaban "${candidate}" bukan nama tokoh/orang yang valid untuk pertanyaan person.`,
        adjustedConfidence: 20,
      };
    }
  }

  if (!listedOption && ir.answerType === "YEAR") {
    const isUncertainOrCorrection =
      /^(?:tidak\s+pasti|belum\s+diketahui|tidak\s+ada|tidak\s+pernah|bukan\b|premis\b)\b/i.test(cleanAns);
    const hasYear = /\b(?:1\d{3}|20\d{2}|\d+\s*sm|abad\s+(?:ke-)?\d+|tahun\s+\d+|\d+\s*(?:m|masehi|sm|sebelum\s+masehi))\b/i.test(cleanAns);
    if (!hasYear && !isUncertainOrCorrection && cleanAns.length > 0 && !/\b(?:masehi|sebelum\s+masehi)\b/i.test(cleanAns)) {
      return {
        isValid: false,
        contractStatus: "TYPE_MISMATCH",
        reason: `Jawaban "${candidate}" tidak memuat tahun yang valid.`,
        adjustedConfidence: 30,
      };
    }
  }

  if (!listedOption && (ir.expectedAnswerType === "WHEN" || ir.answerType === "DATE")) {
    const isUncertainOrCorrection =
      /^(?:tidak\s+pasti|belum\s+ditentukan|belum\s+diketahui|tidak\s+ada|tidak\s+pernah|bukan\b|premis\b)\b/i.test(cleanAns);
    const hasTemporal =
      /[0-9]|\b(?:januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\b/i.test(cleanAns) ||
      /\b(?:senin|selasa|rabu|kamis|jumat|sabtu|minggu)\b/i.test(cleanAns) ||
      /\b(?:tahun|abad|tanggal|masehi|sm|zaman|era|masa|periode|waktu|sebelum|sesudah|saat|ketika)\b/i.test(cleanAns);
    if (!hasTemporal && !isUncertainOrCorrection && cleanAns.length > 0) {
      return {
        isValid: false,
        contractStatus: "TYPE_MISMATCH",
        reason: `Jawaban "${candidate}" tidak memuat penanda waktu atau tanggal yang valid untuk pertanyaan WHEN.`,
        adjustedConfidence: 30,
      };
    }
  }

  // 4. Speculation / Conjecture Guard (Section 4: Bedakan fakta dari dugaan model)
  if (
    /\b(?:kemungkinan\s+besar|belum\s+diketahui\s+secara\s+pasti|tidak\s+ada\s+catatan\s+resmi|masih\s+menjadi\s+misteri|sulit\s+dipastikan|tidak\s+dapat\s+diketahui\s+secara\s+pasti|belum\s+ada\s+konsensus|hanya\s+spekulasi)\b/i.test(
      cleanAns
    )
  ) {
    return {
      isValid: true,
      contractStatus: "UNCERTAIN",
      enforcedAnswer: "TIDAK PASTI",
      reason: "Jawaban model bersifat dugaan atau spekulasi tanpa konsensus faktual.",
      adjustedConfidence: 95,
    };
  }

  // 5. ExpectedAnswerType Consistency Check
  if (!listedOption && ir.expectedAnswerType === "YES_NO") {
    const isUncertain = /^(?:tidak\s+pasti|belum\s+dapat\s+dipastikan)\b/i.test(cleanAns);
    const hasBool = /\b(?:ya|tidak|bukan|benar|salah|betul|belum|tentu|tepat|pasti|mustahil|true|false)\b/i.test(cleanAns);
    if (!hasBool && !isUncertain && cleanAns.length > 0) {
      return {
        isValid: false,
        contractStatus: "TYPE_MISMATCH",
        reason: `Pertanyaan yes/no memerlukan penegasan ya/tidak/benar/salah.`,
        adjustedConfidence: 40,
      };
    }
  }

  return {
    isValid: true,
    contractStatus: "VALID",
    adjustedConfidence: rawConfidence,
  };
}

/**
 * Calculates a robust unified confidence score combining parser, solver, and verifier signals
 */
export function calculateUnifiedConfidence(params: {
  parsingConfidence: number;
  engineConfidence: number;
  engineType: "LOCAL" | "GROQ" | "GEMINI";
  verificationStatus: "VALID" | "TYPE_MISMATCH" | "IMPOSSIBLE_PREMISE" | "UNCERTAIN" | "ACCEPTED";
  hasOptions?: boolean;
}): number {
  const { parsingConfidence, engineConfidence, engineType, verificationStatus, hasOptions } = params;

  if (verificationStatus === "TYPE_MISMATCH") {
    return Math.min(30, engineConfidence);
  }

  if (verificationStatus === "IMPOSSIBLE_PREMISE") {
    return 100;
  }

  let base = engineConfidence;

  // Local deterministic engines carry near 100% confidence
  if (engineType === "LOCAL") {
    return Math.max(90, Math.min(100, Math.round(0.7 * base + 0.3 * parsingConfidence)));
  }

  // LLM fallback confidence
  const weighted = 0.5 * base + 0.3 * parsingConfidence + (hasOptions ? 15 : 10);
  return Math.max(60, Math.min(98, Math.round(weighted)));
}

/**
 * Evaluates a candidate answer against an expected reference answer using semantic
 * synonym/specificity validation AND anti-conflation guards, optionally paired with
 * answer-type contract checking when UniversalQuestionIR is available.
 */
export function verifyAnswerWithSemanticsAndContract(params: {
  question: string;
  candidate: string;
  expected: string;
  ir?: UniversalQuestionIR;
  rawConfidence?: number;
}): {
  semantic: SemanticVerificationResult;
  contract?: AnswerContractVerification;
  accepted: boolean;
} {
  const semantic = verifyAnswer({
    question: params.question,
    answer: params.candidate,
    expected: params.expected,
  });

  if (params.ir) {
    const contract = verifyAnswerContract(params.candidate, params.ir, params.rawConfidence ?? semantic.confidence);
    const accepted = semantic.equivalent && contract.isValid && contract.contractStatus !== "TYPE_MISMATCH";
    return { semantic, contract, accepted };
  }

  return {
    semantic,
    accepted: semantic.equivalent,
  };
}
