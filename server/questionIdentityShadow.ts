/**
 * Pencatat bayangan identitas soal (v1.4.60). Membandingkan identitas baru dengan kunci cache
 * lama pada soal nyata, tanpa memengaruhi jawaban.
 *
 * Hanya angka dan hash di memori; teks soal dan jawaban tidak pernah disimpan atau dicatat.
 */
import crypto from "node:crypto";
import { buildQuestionIdentity } from "../shared/questionIdentity";
import { buildSemanticCacheKey } from "./semanticCache";

export interface QuestionIdentityShadowMetrics {
  total: number;
  /** Soal yang merujuk ke soal sebelumnya, jadi tidak punya identitas sendiri. */
  withoutIdentity: number;
  /** Soal berulang yang hanya dikenali identitas baru. */
  newlyMatched: number;
  /** Identitas sama tetapi jawabannya berbeda; harus diperiksa sebelum identitas dipakai. */
  answerConflicts: number;
  /** Kunci cache lama sama padahal identitasnya berbeda. */
  legacyMixups: number;
}

const MAX_TRACKED = 2000;
const seenByIdentity = new Map<string, { legacyKeys: Set<string>; answer: string }>();
const identityByLegacyKey = new Map<string, string>();
const emptyMetrics = (): QuestionIdentityShadowMetrics => ({ total: 0, withoutIdentity: 0, newlyMatched: 0, answerConflicts: 0, legacyMixups: 0 });
let metrics = emptyMetrics();

const hash = (text: string): string => crypto.createHash("sha256").update(text).digest("base64url").slice(0, 16);

function dropOldest(map: Map<string, unknown>): void {
  if (map.size > MAX_TRACKED) map.delete(map.keys().next().value as string);
}

export function recordQuestionIdentityShadow(question: string, answer: string): void {
  metrics.total++;
  const identity = buildQuestionIdentity(question);
  if (!identity) {
    metrics.withoutIdentity++;
    return;
  }
  const id = hash(identity.key);
  const legacyKey = hash(buildSemanticCacheKey({ mode: "AUTO", question }));
  const isAnswered = Boolean(answer) && !/^tidak\s+pasti\b/i.test(answer);
  const answerHash = isAnswered ? hash(answer.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()) : "";

  const seen = seenByIdentity.get(id);
  if (seen) {
    if (!seen.legacyKeys.has(legacyKey)) metrics.newlyMatched++;
    if (seen.answer && answerHash && seen.answer !== answerHash) metrics.answerConflicts++;
    seen.legacyKeys.add(legacyKey);
    seen.answer ||= answerHash;
  } else {
    seenByIdentity.set(id, { legacyKeys: new Set([legacyKey]), answer: answerHash });
    dropOldest(seenByIdentity);
  }

  const previousId = identityByLegacyKey.get(legacyKey);
  if (previousId && previousId !== id) metrics.legacyMixups++;
  identityByLegacyKey.set(legacyKey, id);
  dropOldest(identityByLegacyKey);
}

export const getQuestionIdentityShadowMetrics = (): QuestionIdentityShadowMetrics => ({ ...metrics });

export function clearQuestionIdentityShadow(): void {
  metrics = emptyMetrics();
  seenByIdentity.clear();
  identityByLegacyKey.clear();
}
