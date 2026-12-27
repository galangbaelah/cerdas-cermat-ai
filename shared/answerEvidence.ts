/**
 * Menentukan berapa lama sebuah jawaban boleh diingat. Dipakai cache server dan browser,
 * supaya keduanya memakai batas yang sama.
 */
export const UNSOURCED_ANSWER_TTL_MS = 30 * 60 * 1000;

interface AnswerWithEvidence {
  answer?: string;
  engine?: string;
  webSearchResults?: ReadonlyArray<{ url?: string; title?: string; content?: string }>;
}

const normalize = (text: string | undefined): string =>
  (text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Kata yang ada di hampir semua halaman, jadi kemunculannya bukan bukti. */
const NOT_EVIDENCE = /^(?:ya|tidak|benar|salah|betul|true|false)$/;

/**
 * True untuk jawaban lokal (deterministik/fakta bersumber), atau jawaban AI yang benar-benar
 * tertulis di salah satu sumber webnya. Punya sumber saja tidak cukup: hasil pencarian bisa
 * tidak menyebut jawabannya sama sekali. Confidence model bukan bukti.
 */
export function isAnswerBackedBySource(result: AnswerWithEvidence): boolean {
  if (result.engine === "LOCAL") return true;
  const answer = normalize((result.answer || "").replace(/^\s*[A-H]\s*[.):]\s+/i, ""));
  if (answer.length < 3 || NOT_EVIDENCE.test(answer)) return false;
  return (result.webSearchResults || []).some(
    (source) => Boolean(source.url) && ` ${normalize(`${source.title || ""} ${source.content || ""}`)} `.includes(` ${answer} `)
  );
}
