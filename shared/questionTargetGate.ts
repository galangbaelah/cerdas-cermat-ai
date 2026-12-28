import type { QuestionTarget } from "./questionTargetParser";
import { lookupEngine, type SolverContract } from "./solverContract";
import { isUnprovenancedTemporalClaim } from "./legacyProvenance";

/**
 * Tahap 3 — gerbang wajib jawaban lokal.
 *
 * Satu-satunya jalan jawaban lokal/cache ditampilkan: lolos gerbang ini.
 * Gerbang menolak hanya dengan bukti target salah atau kelas berisiko yang
 * tidak terverifikasi (ambigu/negasi/temporal/follow-up tanpa jangkar),
 * supaya jawaban lokal benar tidak ikut terbuang (false-reject rendah).
 * Rollback: CERDAS_TARGET_GATE=0 mematikan gerbang; kelas berisiko tetap
 * bisa dilonggarkan per relasi lewat CERDAS_TARGET_GATE_ALLOW=CAPITAL,...
 */
export interface LocalAnswerGateInput {
  question: string;
  target: QuestionTarget;
  answer: string;
  modelUsed?: string;
  cached?: boolean;
  /** Jawaban fact bank terverifikasi untuk entity+relation yang sama. */
  expectedAnswer?: string;
  /** Kontrak solver v1.4.36: bukti target/polaritas/kuantor terbaca. */
  contract?: SolverContract;
  confidence?: number;
}

export interface LocalAnswerGateDecision {
  allowed: boolean;
  reason: string;
}

const RISKY_RELATIONS = new Set([
  "CAPITAL", "CURRENCY", "OFFICIAL_LANGUAGE", "CONTINENT", "GIFTED_BY",
  "GIFT_RECIPIENT", "LOCATED_IN", "LOCATED_IN_PROVINCE", "DYNASTY",
  "PH", "POH", "CONCENTRATION_H", "CONCENTRATION_OH",
  "PERFORMED_BY_ORGANELLE", "PERFORMED_BY_ORGAN", "ORGANELLE", "ORGAN", "FUNCTION",
  "CURRENT_OFFICE_HOLDER", "FIRST_OFFICE_HOLDER", "OFFICE_HOLDER_AT", "PRICE", "LATEST_WINNER",
  // v1.4.39: parser mengeluarkan CONTINENT_OF (bukan CONTINENT); tanpa ini
  // negara transkontinental factBank-skip dijawab satu benua oleh legacy.
  "CONTINENT_OF",
]);

const RISKY_KEYWORDS =
  /\b(ibu\s*kota\w*|mata\s*uang\w*|bahasa\s+resmi|hadiah\s+dari|dinasti|organel|mitokondria|kloroplas|ribosom|ph|poh|menteri|presiden|harga|juara)\b/i;

const USER_OWNED_MODEL = /(learned-correction|personal-kisikisi|user-correction)/i;

function env(name: string): string | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.[name];
}

export function isTargetGateEnabled(): boolean {
  return env("CERDAS_TARGET_GATE") !== "0";
}

function relationAllowedByRollback(relation: string | null): boolean {
  if (!relation) return false;
  const allow = env("CERDAS_TARGET_GATE_ALLOW") || "";
  return allow.split(",").map((s) => s.trim().toUpperCase()).includes(relation);
}

function normalizeAnswer(value: string): string {
  return (value || "")
    .toLowerCase()
    .replace(/^[a-e][.)]\s*/i, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .replace(/hongaria/g, "hungaria")
    .trim();
}

function answersMatch(answer: string, expected: string): boolean {
  const a = normalizeAnswer(answer);
  const e = normalizeAnswer(expected);
  if (!a || !e) return false;
  if (a === e) return true;
  const expectedParts = e.split(/\s+atau\s+|\s*\/\s*/).filter(Boolean);
  return expectedParts.some((part) => a === part || a.includes(part) || part.includes(a));
}

const allow = (reason = "allowed"): LocalAnswerGateDecision => ({ allowed: true, reason });
const reject = (reason: string): LocalAnswerGateDecision => ({ allowed: false, reason });

/**
 * Fast pre-check before running expensive legacy substring/graph banks
 * (`localGeneralKnowledge`, `deepReasoningGraph`, `instantKnowledgeBank`):
 * returns `false` when `evaluateLocalAnswerGate` is guaranteed to reject any
 * uncontracted non-abstain factual answer with `unverified_risky_relation`.
 */
export function canUncontractedLegacySolverPassGate(
  question: string,
  target: QuestionTarget,
  expectedAnswer?: string,
): boolean {
  if (!isTargetGateEnabled()) return true;
  const relation = target.relation;
  if (relation === null || !RISKY_RELATIONS.has(relation)) return true;
  if (relationAllowedByRollback(relation)) return true;
  if (expectedAnswer) return true;
  if (
    ["PH", "POH", "CONCENTRATION_H", "CONCENTRATION_OH", "DERIVATIVE_AT", "FUNCTION_VALUE", "ARITHMETIC_VALUE"].includes(relation) &&
    target.confidence >= 0.9 &&
    target.polarity !== "negated" &&
    target.quantifier !== "partial"
  ) {
    return true;
  }
  const q = (question || "").toLowerCase();
  const isBooleanQuestion =
    /\b(benar|betul)\s+atau\s+salah\b/.test(q) ||
    /\bya\s+atau\s+tidak\b/.test(q) ||
    /\btrue\s*(?:or|\/)\s*false\b/.test(q) ||
    /\bbenarkah\b/.test(q) ||
    /(?:^|[.,;:]\s*|\bmenurut\s+(?:premis|soal|teks|cerita),?\s+|\bberdasarkan\s+(?:premis|soal),?\s+)apakah\s+(?!nama\b|ibu\s*kota\b|kota\b|negara\b|hewan\b|organel\b)/.test(q) ||
    /\bapakah\s+benar\b/.test(q);
  if (isBooleanQuestion) return true;
  // Official "Belum ada" status milestone (IKN) is allowed as an abstain
  if (/\b(ikn|ibu\s*kota\s+nusantara|ibu\s*kota\s+baru)\b/i.test(q)) return true;
  return false;
}

const FIXED_DAN_PHRASES = /\b(?:trinidad\s+dan\s+tobago|bosnia\s+dan\s+herzegovina|antigua\s+dan\s+barbuda|saint\s+kitts\s+dan\s+nevis|saint\s+vincent\s+dan\s+grenadines|sao\s+tome\s+dan\s+principe|são\s+tomé\s+dan\s+príncipe)\b/gi;

const SINGULAR_DAN_FRAME =
  /\b(?:antara|perbedaan|beda|persamaan|hubungan|kaitan|perbandingan|bandingkan|jarak|selisih|jumlah|hasil|gabungan|pertemuan|konflik|perang|pertandingan|final|vs\.?|atau|yang\s+mengatur|yang\s+menghubungkan|yang\s+memiliki)\b/i;

const INTERROGATIVE_CLAUSE_RE =
  /\b(?:siapa(?:kah)?|apa(?:kah)?|di\s*mana(?:kah)?|ke\s*mana|kapan(?:kah)?|berapa(?:kah)?|mengapa|kenapa|bagaimana|(?:tahun|tanggal|negara|kota|provinsi|benua|hari|bulan)\s+(?:mana|manakah|berapa))\b/i;

const TARGET_ROLE_RE =
  /\b(ibu\s*kota|ibukota|mata\s*uang|bahasa\s+resmi|penemu|pencipta|penulis|simbol(?:\s+kimia)?|rumus|satuan|organel|organ|pigmen|zat|senyawa|unsur|planet|negara|kota|benua|dinasti|presiden|raja|hadiah|lokasi|fungsi|tahun|tanggal)\b/i;

const MULTI_SLOT_ANSWER_RE =
  /;|\bdan\b|\s\/\s|\s&\s|\s\+\s|,\s+(?!d\.?c\.?\b|jr\.?\b|sr\.?\b|s\.h\.?\b|m\.si\.?\b|ph\.d\.?\b)/i;

/**
 * Shared client+server count of required answer slots clearly asked by a
 * question (1 or 2). General structural rules only — no entity hardcoding.
 */
export function requiredAnswerSlots(question: string): number {
  const raw = (question || "").trim();
  if (!raw) return 1;
  const cleaned = raw.replace(FIXED_DAN_PHRASES, " entitas_tunggal ");
  const q = ` ${cleaned.toLowerCase()} `;

  if (/\bdua\s+(hewan|negara|kota|bahasa|benua|contoh|nama|jenis|organ|organel|planet|tokoh|sungai|gunung|pulau|provinsi|mata uang|ibu kota)\b/.test(q)) return 2;
  if (/\bapa saja\b/.test(q)) return 2;
  if (/\bmasing-masing\b/.test(q)) return 2;
  if (/\bsebutkan\s+(?:2|dua)\b/.test(q)) return 2;

  // Singular questions naming two parties with "antara X dan Y"
  // (e.g. "Siapa pemenang final Piala Dunia 2022 antara Argentina dan Prancis?"
  // or "Kapan perang antara Pangeran Diponegoro dan Belanda dimulai?").
  const isSingularBetweenQuery =
    /\bantara\b[^?]*\bdan\b/.test(q) &&
    !/\b(?:ibu\s*kota|mata\s*uang|bahasa\s+resmi|penemu|pencipta)\b/.test(q);
  if (isSingularBetweenQuery) return 1;

  const sentences = cleaned
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const interrogativeSentences = sentences.filter((s) => INTERROGATIVE_CLAUSE_RE.test(s));
  if (interrogativeSentences.length >= 2) return 2;

  // Evaluate dan/;-coordinated slots on the active question sentence (avoids
  // false-rejecting multi-sentence math/story premises like "Panjang 12 dan lebar 4. Berapa luasnya?").
  const activeSentence =
    interrogativeSentences.length === 1
      ? interrogativeSentences[0]
      : sentences[sentences.length - 1] || cleaned;

  if (!/\batau\b/i.test(activeSentence) && (/\bdan\b/i.test(activeSentence) || /;/.test(activeSentence))) {
    const clauses = activeSentence.split(/\bdan\b|;/i).map((part) => part.trim()).filter(Boolean);
    if (clauses.length >= 2) {
      // Rule 1: two distinct interrogative clauses ("... negara mana dan ... tahun berapa", "siapa ... dan kapan ...").
      const interrogativeClauses = clauses.filter((part) => INTERROGATIVE_CLAUSE_RE.test(part));
      if (interrogativeClauses.length >= 2) return 2;

      // Rule 2: two distinct target-role phrases joined by "dan" in lowercase text,
      // guarded against singular comparative/relational/aggregate framing.
      if (!SINGULAR_DAN_FRAME.test(activeSentence)) {
        const matchedRoles = clauses
          .map((part) => part.toLowerCase().match(TARGET_ROLE_RE)?.[1]?.replace(/\s+/g, " ") || "")
          .filter(Boolean);
        if (matchedRoles.length >= 2) {
          const uniqueRoles = new Set(matchedRoles);
          const hasExplicitSecondNounClause =
            clauses.every((part) => part.split(/\s+/).length >= 2);
          if (uniqueRoles.size >= 2 || hasExplicitSecondNounClause) return 2;
        }
      }
    }
  }

  // Capitalized proper-noun pair joined by "dan" in the active question sentence
  // (e.g. "Bahasa resmi Jepang dan Korea Selatan apa?"), skipping the sentence-initial word and "Rp".
  const proper = (activeSentence.match(/\b[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*/g) || [])
    .filter((tok) => tok !== "Rp");
  const properMidSentence =
    activeSentence.match(/(?<!^)\b[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*/g) || [];
  const properCount = properMidSentence.filter((tok) => tok !== "Rp").length;
  if (/\bdan\b/i.test(activeSentence) && !SINGULAR_DAN_FRAME.test(activeSentence) && (properCount >= 2 || (proper.length >= 2 && properCount >= 1))) {
    // Require at least two non-currency proper entities around "dan" (excluding sentence-initial label).
    if (properCount >= 2) return 2;
  }
  return 1;
}

export function evaluateLocalAnswerGate(input: LocalAnswerGateInput): LocalAnswerGateDecision {
  if (!isTargetGateEnabled()) return allow("gate_disabled_rollback");
  const { question, target, answer } = input;
  const model = input.modelUsed || "";
  const relation = target.relation;

  if (!answer || !answer.trim()) return reject("empty_answer");
  // Fondasi v1.4.36: false-abstain bingkai fiksi tidak boleh mengunci soal;
  // "dalam film/novel/anime" adalah target yang sah untuk dieskalasi.
  if (/\bdalam\s+(?:film|novel|anime|komik|cerita|serial)\b/i.test(question) && /fiktif|tidak ada di dunia nyata/i.test(answer)) {
    return reject("false_abstain_fictional_frame");
  }
  // Kualifikasi relatif sesudah target jabatan pertama ("presiden pertama
  // yang bergigi") tidak terbaca solver substring; abstain/eskalasi.
  if (target.relation === "FIRST_OFFICE_HOLDER" && /\bpertama\s+yang\s+(?!berkantor\b|berkedudukan\b|menjabat\b)/i.test(question) && !input.contract?.targetExact) {
    return reject("unread_relative_qualifier");
  }
  // Abstain/guard dan koreksi milik pengguna sendiri bukan jawaban faktual lokal.
  if (/tidak\s+pasti|tidak\s+dapat\s+ditentukan|ambigu/i.test(answer) || /^belum ada$/i.test(answer.trim())) return allow("abstain");
  if (USER_OWNED_MODEL.test(model)) return allow("user_owned");

  // Guard bentuk jawaban (v1.4.34): YA/TIDAK/BENAR/SALAH hanya sah untuk
  // pertanyaan boolean eksplisit. "Apakah nama..." dan "Kota apakah..."
  // adalah pertanyaan entitas, bukan boolean.
  const normalizedAnswer = normalizeAnswer(answer);
  let booleanAnswerVerified = false;
  const isBooleanWord = ["ya", "tidak", "benar", "salah", "betul", "true", "false"].includes(normalizedAnswer);
  if (isBooleanWord) {
    const q = question.toLowerCase();
    const isBooleanQuestion =
      /\b(benar|betul)\s+atau\s+salah\b/.test(q) ||
      /\bya\s+atau\s+tidak\b/.test(q) ||
      /\btrue\s*(?:or|\/)\s*false\b/.test(q) ||
      /\bbenarkah\b/.test(q) ||
      /\bbetulkah\b/.test(q) ||
      /(?:^|[.,;:]\s*|\bmenurut\s+(?:premis|soal|teks|cerita),?\s+|\bberdasarkan\s+(?:premis|soal),?\s+)apakah\s+(?!nama\b|ibu\s*kota\b|kota\b|negara\b|hewan\b|organel\b)/.test(q) ||
      /\bapakah\s+benar\b/.test(q);
    if (!isBooleanQuestion) return reject("boolean_answer_non_boolean_question");
    // Fondasi v1.4.36: boolean lokal wajib membuktikan kuantor/polaritas
    // terbaca. Tanpa kontrak, kuantor partikular, polaritas ternegasi,
    // dan konjungsi dua klausa diabstain/eskalasi.
    const contract = input.contract;
    if (target.quantifier === "partial" && !contract?.quantifierRead) {
      return reject("boolean_partial_quantifier_unread");
    }
    if (target.polarity === "negated" && !contract?.polarityRead) {
      return reject("boolean_negated_polarity_unread");
    }
    if (/\bapakah\b[^?]*\bdan\b[^?]*\b(?:ibu\s*kota|mata\s*uang|bahasa\s+resmi|adalah|merupakan)\b/i.test(question) && !contract?.targetExact) {
      return reject("boolean_conjunction_unread");
    }
    booleanAnswerVerified = true;
  } else if (/\b(?:benar|betul)\s+atau\s+salah\b|\btrue\s*(?:or|\/)\s*false\b/i.test(question)) {
    return reject("non_boolean_answer_for_true_false_question");
  }
  if (relationAllowedByRollback(relation)) return allow("rollback_allow_relation");

  // Bukti terkuat: fact bank terverifikasi untuk entity+relation sama berbeda.
  const expectedIsBoolean = Boolean(
    input.expectedAnswer &&
      ["ya", "tidak", "benar", "salah", "betul", "true", "false"].includes(normalizeAnswer(input.expectedAnswer)),
  );
  if (input.expectedAnswer && (!booleanAnswerVerified || expectedIsBoolean) && !answersMatch(answer, input.expectedAnswer)) {
    return reject("expected_answer_mismatch");
  }

  const risky = (relation !== null && RISKY_RELATIONS.has(relation)) || RISKY_KEYWORDS.test(question);
  // Fondasi v1.4.36: tidak ada bypass berdasarkan nama model. Bukti yang
  // sah hanya kontrak solver target-persis atau fact bank terverifikasi.
  const engine = lookupEngine(model);
  const contractVerified = Boolean(
    input.contract?.targetExact && input.contract?.polarityRead && input.contract?.quantifierRead,
  );
  const factBankVerified = engine?.risk === "fact_bank" && Boolean(input.expectedAnswer);
  const verified = contractVerified || factBankVerified;
  // Solver deterministik berelasi persis (pH/pOH/turunan) terbukti dari
  // parser berkeyakinan tinggi + tipe jawaban, bukan dari nama model.
  const deterministicRelation =
    relation !== null &&
    ["PH", "POH", "CONCENTRATION_H", "CONCENTRATION_OH", "DERIVATIVE_AT", "FUNCTION_VALUE", "ARITHMETIC_VALUE"].includes(relation) &&
    target.confidence >= 0.9 &&
    target.polarity !== "negated" &&
    target.quantifier !== "partial";

  const multiTarget = /(ibu\s*kota|mata\s*uang|bahasa\s+resmi|dinasti)\b[^?]*\bdan\b[^?]*(ibu\s*kota|mata\s*uang|bahasa\s+resmi|dinasti)\b/i.test(question);
  if (multiTarget && !verified) {
    return reject("ambiguous_multi_target");
  }
  // v1.4.41 / v1.4.59: kuantor dua entitas / soal dua slot tidak boleh dijawab
  // satu entitas first-match. Jawaban sah wajib mendaftar keduanya; fact bank
  // satu entitas tidak membuktikan slot kedua, jadi verified tunggal tidak cukup.
  const answerListsMultiple = MULTI_SLOT_ANSWER_RE.test(answer);
  const pluralRequest =
    /\b(?:sebutkan|tuliskan|sebut)\b[^?]*\b(?:dua|tiga|empat|lima|[2-9])\b/i.test(question) ||
    /\b(?:dua|tiga|empat|lima)\s+(?:hewan|bahasa|negara|kota|unsur|planet|yang|contoh|nama|tokoh|provinsi|pulau|organ|organel|alat|lagu|benda|benua|sungai|gunung)\b/i.test(question) ||
    /\b(?:siapa|apa|mana|hewan apa|negara apa|kota apa)\s+saja\b/i.test(question);
  if (pluralRequest && !answerListsMultiple && !booleanAnswerVerified) {
    return reject("plural_request_single_answer");
  }
  const twoEntityRelation =
    /\b(?:ibu\s*kota|mata\s*uang|bahasa\s+resmi|penemu|pencipta|simbol\s+kimia|benua|dinasti)\b[^?]*\bdan\b/i.test(question) &&
    !/\batau\b/i.test(question);
  const requiresMultipleSlots = requiredAnswerSlots(question) >= 2;
  if ((twoEntityRelation || requiresMultipleSlots) && !answerListsMultiple && !booleanAnswerVerified && !deterministicRelation) {
    return reject("two_entity_single_answer");
  }
  // v1.4.41: blok negasi spesifik substring mengasumsikan opsi MCQ yang
  // tidak terbaca. Tanpa penanda opsi (atau/kecuali/selain/di antara/
  // berikut) jawaban negasi tunggal adalah tebakan entitas; abstain.
  const negationOptionMarker =
    /\b(?:atau|kecuali|selain|di\s+antara|berikut|pilihan)\b/i.test(question) ||
    /\b[A-E][.)]\s+\S/.test(question);
  if (
    target.negated &&
    !negationOptionMarker &&
    !contractVerified &&
    !booleanAnswerVerified &&
    !deterministicRelation
  ) {
    return reject("negation_options_unread");
  }
  if (
    target.ambiguities.length > 0 &&
    !verified &&
    (risky || target.ambiguities.some((a) => a !== "relation_unknown"))
  ) {
    return reject(`ambiguous_target:${target.ambiguities[0]}`);
  }
  if (target.negated && risky && !verified && !deterministicRelation) {
    return reject("negated_risky_target");
  }
  // v1.4.41: klaim temporal volatile ("saat ini/terbaru/masih hidup")
  // dari bank legacy tanpa provenance/expiry tidak sah confidence
  // penuh selamanya (pohon tertinggi saat ini -> Hyperion 100).
  // Fact bank bersumber (expectedAnswer) / kontrak persis tetap sah;
  // pola trap/riddle bukan fakta dunia, dikecualikan di registry.
  if (
    isUnprovenancedTemporalClaim(question, model) &&
    !input.expectedAnswer &&
    !contractVerified &&
    !booleanAnswerVerified
  ) {
    return reject("legacy_temporal_without_provenance");
  }
  const freshness = target.temporal?.freshness;
  if (
    (freshness === "live" || freshness === "dated") &&
    relation &&
    ["CURRENT_OFFICE_HOLDER", "PRICE", "LATEST_WINNER"].includes(relation) &&
    !verified
  ) {
    return reject("temporal_unverified");
  }
  if (relation === "PH" || relation === "POH") {
    const numeric = Number(answer.replace(",", ".").replace(/[^0-9.\-]/g, ""));
    if (/^\s*\d+\s*\/\s*\d+\s*$/.test(answer) || !Number.isFinite(numeric) || numeric < 0 || numeric > 14) {
      return reject("ph_type_mismatch");
    }
  }
  if (
    relation !== null &&
    RISKY_RELATIONS.has(relation) &&
    !input.expectedAnswer &&
    !verified &&
    !deterministicRelation &&
    !booleanAnswerVerified
  ) {
    return reject("unverified_risky_relation");
  }
  if (
    risky &&
    target.confidence < 0.5 &&
    !verified &&
    !deterministicRelation &&
    !booleanAnswerVerified
  ) {
    return reject("low_confidence_risky_target");
  }
  if (risky && !engine && !verified) return reject("unregistered_engine_risky");
  return allow();
}
