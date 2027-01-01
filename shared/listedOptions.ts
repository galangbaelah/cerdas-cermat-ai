/**
 * Pilihan jawaban yang tertulis di soal.
 *
 * Soal pilihan ganda membawa jawabannya sendiri, jadi aturan untuk soal isian
 * (wajib angka, wajib dua jawaban, konteks belum cukup) tidak berlaku bila
 * jawabannya memang salah satu pilihan.
 */

export interface ListedOptions {
  /** Soal tanpa pilihannya. */
  stem: string;
  /** Bagian pilihan apa adanya, dari "A." sampai akhir. */
  tail: string;
  options: Map<string, string>;
}

const MARKER = /(?:^|[\s])\(?([A-H])[.):]\s*(?=\S)/g;

/** Deret A, B, C, ... terakhir yang berurutan; null bila kurang dari dua. */
export function splitListedOptions(question: string): ListedOptions | null {
  const text = question || "";
  const marks = [...text.matchAll(MARKER)].map((m) => ({ letter: m[1], at: m.index!, end: m.index! + m[0].length }));
  let best: typeof marks = [];
  for (let i = 0; i < marks.length; i++) {
    if (marks[i].letter !== "A") continue;
    const run = [marks[i]];
    for (let j = i + 1; j < marks.length && marks[j].letter !== "A"; j++) {
      if (marks[j].letter.charCodeAt(0) === run[run.length - 1].letter.charCodeAt(0) + 1) run.push(marks[j]);
    }
    if (run.length >= 2 && run.length >= best.length) best = run;
  }
  if (best.length < 2) return null;
  const options = new Map<string, string>();
  best.forEach((m, i) => options.set(m.letter, text.slice(m.end, best[i + 1]?.at ?? text.length).trim()));
  return { stem: text.slice(0, best[0].at).trim(), tail: text.slice(best[0].at).trim(), options };
}

const norm = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Jawaban ini salah satu pilihan ("D", "D. Gaya gravitasi", "A, C", atau isinya saja). */
export function isListedOption(candidate: string, question: string): boolean {
  const listed = splitListedOptions(question);
  const answer = (candidate || "").trim();
  if (!listed || !answer) return false;
  const { options } = listed;
  if (/^[A-H](?:\s*(?:,|&|dan)\s*[A-H])+$/i.test(answer)) {
    return answer.toUpperCase().replace(/DAN/g, ",").split(/[\s,&]+/).filter(Boolean).every((l) => options.has(l));
  }
  const letter = answer.match(/^\(?([A-H])(?:[.):]\s*(.*))?$/is);
  const own = letter ? options.get(letter[1].toUpperCase()) : undefined;
  if (letter && own !== undefined && (!letter[2] || norm(letter[2]) === norm(own))) return true;
  const plain = norm(answer);
  return plain.length > 0 && [...options.values()].some((o) => norm(o) === plain);
}

const CATEGORY_PREFIX = /^(?:negara|kota|benua|pulau|gunung|sungai|danau|laut|samudr?a|samudera|planet|candi|provinsi|selat|suku|raja|sultan)\s+/;

/**
 * Pilihan yang berisi entitas ini dan tidak ada yang lain. "Asia" bukan
 * "Asia dan Afrika", dan "Bulan" bukan "rupa bulan yang tampak dari bumi".
 */
export function findOptionNaming(answer: string, options: Map<string, string>): [string, string] | null {
  const key = (s: string) => norm(s.replace(/\([^)]*\)/g, " ")).replace(CATEGORY_PREFIX, "");
  const want = key(answer);
  if (!want) return null;
  const hits = [...options.entries()].filter(([, v]) => key(v) === want);
  return hits.length === 1 ? hits[0] : null;
}

/** Awalan yang utuh: "54" cocok dengan "54 km/jam", tetapi "4" tidak cocok dengan "40". */
function startsWithWhole(text: string, prefix: string): boolean {
  if (!prefix || !text.startsWith(prefix)) return false;
  const rest = text.slice(prefix.length);
  return !/^(?:[\d/]|[.,]\d)/.test(rest) && !(/\p{L}$/u.test(prefix) && /^\p{L}/u.test(rest));
}

/** Huruf pilihan yang isinya sama dengan jawaban hitungan; yang persis sama didahulukan. */
export function findOptionForAnswer(answer: string, options: Record<string, string>): string | null {
  const ans = answer.trim().toLowerCase();
  const entries = Object.entries(options).map(([k, v]) => [k, v.trim().toLowerCase()] as const);
  const dropThousands = (s: string) => s.replace(/(?<=\d)\.(?=\d{3}(?!\d))/g, "");
  const hit =
    entries.find(([, o]) => o === ans) ||
    entries.find(([, o]) => dropThousands(o) === ans) ||
    entries.find(([, o]) => startsWithWhole(o, ans) || startsWithWhole(ans, o)) ||
    entries.find(([, o]) => startsWithWhole(dropThousands(o), ans) || startsWithWhole(ans, dropThousands(o)));
  return hit ? hit[0] : null;
}
