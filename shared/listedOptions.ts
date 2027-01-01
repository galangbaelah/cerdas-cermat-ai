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

const MARKER = /(?:^|\s)\(?([A-H])[.):](?=\s*\S)/gi;
const LABEL_CONTEXT = /\b(?:vitamin|golongan|tipe|huruf|kelas|genotipe|kategori|grup|kelompok)[ \t]+$/i;

/** Deret A, B, C, ... terakhir yang berurutan; null bila kurang dari dua. */
export function splitListedOptions(question: string): ListedOptions | null {
  const text = question || "";
  if (!/[Aa][.):]/.test(text)) return null;
  // "Vitamin B." di dalam pilihan bukan penanda awal pilihan B.
  const marks = [...text.matchAll(MARKER)]
    .filter(m => !/^[ \t]+[a-h]\./i.test(m[0]) ||
      !LABEL_CONTEXT.test(text.slice(Math.max(0, m.index! - 32), m.index! + 1)))
    .map(m => ({ letter: m[1].toUpperCase(), at: m.index!, end: m.index! + m[0].length }));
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

const cleanText = (s: string) => s.trim().toLowerCase().replace(/−/g, "-").replace(/\s+/g, " ");
function norm(s: string): string {
  const text = cleanText(s);
  // Pertahankan tanda, pecahan, persen, dan pangkat pada jawaban numerik.
  return /\p{N}/u.test(text) ? text.replace(/[.!?;]+$/, "").trim()
    : text.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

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
  if (letter && own !== undefined) return !letter[2] || norm(letter[2]) === norm(own);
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

// Satuan boleh tersirat hanya untuk bilangan tunggal. Persen, pecahan,
// dan ekspresi harus cocok seluruhnya, bukan hanya angka pertamanya.
const SCALAR = /^([+-]?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:[.,]\d+)?)\s*((?:[khdcmµ]?m(?:[²³23])?|[mk]?g|[mk]?l|meter|liter|detik|menit|jam|hari|tahun|orang|buah|derajat|°c?|km\/jam|m\/s|m\/detik))?$/;
function quantity(text: string) {
  const match = SCALAR.exec(text);
  if (!match) return null;
  const value = /^[+-]?[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?$/.test(match[1])
    ? match[1].replace(/\./g, "") : match[1];
  return { value, unit: match[2] };
}

export function findOptionForAnswer(answer: string, options: Record<string, string>): string | null {
  const ans = cleanText(answer);
  if (!ans) return null;
  const entries = Object.entries(options).map(([k, v]) => [k, cleanText(v)] as const);
  const exact = entries.filter(([, o]) => o === ans);
  if (exact.length) return exact.length === 1 ? exact[0][0] : null;

  const target = quantity(ans);
  if (!target) return null;
  const matches = entries.filter(([, o]) => {
    const candidate = quantity(o);
    return candidate && candidate.value === target.value &&
      (!target.unit || !candidate.unit || target.unit === candidate.unit);
  });
  return matches.length === 1 ? matches[0][0] : null;
}
