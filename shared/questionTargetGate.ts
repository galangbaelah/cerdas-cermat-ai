import type { QuestionTarget } from "./questionTargetParser";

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
  "CURRENT_OFFICE_HOLDER", "PRICE", "LATEST_WINNER",
]);

const RISKY_KEYWORDS =
  /\b(ibu\s*kota\w*|mata\s*uang\w*|bahasa\s+resmi|hadiah\s+dari|dinasti|organel|mitokondria|kloroplas|ribosom|ph|poh|menteri|presiden|harga|juara)\b/i;

const DETERMINISTIC_MODEL =
  /(math|derivative|turunan|deterministic|smart-solver|word-math|browser-local|advanced-math|timezone|calendar|roman|cipher|anagram|english|fast-typing|gibberish)/i;
const GUARD_MODEL = /(guard|trap|uncertainty|temporal|ambiguity|follow-?up|context|negation|membership)/i;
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

export function evaluateLocalAnswerGate(input: LocalAnswerGateInput): LocalAnswerGateDecision {
  if (!isTargetGateEnabled()) return allow("gate_disabled_rollback");
  const { question, target, answer } = input;
  const model = input.modelUsed || "";
  const relation = target.relation;

  if (!answer || !answer.trim()) return reject("empty_answer");
  // Abstain/guard dan koreksi milik pengguna sendiri bukan jawaban faktual lokal.
  if (/tidak\s+pasti|tidak\s+dapat\s+ditentukan|ambigu/i.test(answer)) return allow("abstain");
  if (USER_OWNED_MODEL.test(model)) return allow("user_owned");

  // Guard bentuk jawaban (v1.4.34): YA/TIDAK/BENAR/SALAH hanya sah untuk
  // pertanyaan boolean eksplisit. "Apakah nama..." dan "Kota apakah..."
  // adalah pertanyaan entitas, bukan boolean.
  const normalizedAnswer = normalizeAnswer(answer);
  if (["ya", "tidak", "benar", "salah", "betul"].includes(normalizedAnswer)) {
    const q = question.toLowerCase();
    const isBooleanQuestion =
      /\b(benar|betul)\s+atau\s+salah\b/.test(q) ||
      /\bya\s+atau\s+tidak\b/.test(q) ||
      /\btrue\s*(?:or|\/)\s*false\b/.test(q) ||
      /\bbenarkah\b/.test(q) ||
      /(?:^|[.,;:]\s*|\bmenurut\s+(?:premis|soal|teks|cerita),?\s+|\bberdasarkan\s+(?:premis|soal),?\s+)apakah\s+(?!nama\b|ibu\s*kota\b|kota\b|negara\b|hewan\b|organel\b)/.test(q) ||
      /\bapakah\s+benar\b/.test(q);
    if (!isBooleanQuestion) return reject("boolean_answer_non_boolean_question");
  }
  if (relationAllowedByRollback(relation)) return allow("rollback_allow_relation");

  // Bukti terkuat: fact bank terverifikasi untuk entity+relation sama berbeda.
  if (input.expectedAnswer && !answersMatch(answer, input.expectedAnswer)) {
    return reject("expected_answer_mismatch");
  }

  const risky = (relation !== null && RISKY_RELATIONS.has(relation)) || RISKY_KEYWORDS.test(question);
  const deterministic = DETERMINISTIC_MODEL.test(model);
  const guard = GUARD_MODEL.test(model);

  const multiTarget = /(ibu\s*kota|mata\s*uang|bahasa\s+resmi|dinasti)\b[^?]*\bdan\b[^?]*(ibu\s*kota|mata\s*uang|bahasa\s+resmi|dinasti)\b/i.test(question);
  if (multiTarget && !guard) {
    return reject("ambiguous_multi_target");
  }
  if (
    target.ambiguities.length > 0 &&
    !guard &&
    (risky || target.ambiguities.some((a) => a !== "relation_unknown"))
  ) {
    return reject(`ambiguous_target:${target.ambiguities[0]}`);
  }
  if (target.negated && risky && !guard && !deterministic) {
    return reject("negated_risky_target");
  }
  const freshness = target.temporal?.freshness;
  if (
    (freshness === "live" || freshness === "dated") &&
    relation &&
    ["CURRENT_OFFICE_HOLDER", "PRICE", "LATEST_WINNER"].includes(relation) &&
    !guard &&
    model !== "fact-bank"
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
    !deterministic &&
    !guard &&
    model !== "fact-bank"
  ) {
    return reject("unverified_risky_relation");
  }
  if (
    risky &&
    target.confidence < 0.5 &&
    !deterministic &&
    !guard &&
    model !== "fact-bank"
  ) {
    return reject("low_confidence_risky_target");
  }
  return allow();
}
