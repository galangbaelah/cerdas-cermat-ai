/**
 * Personal Study Guide (Kisi-Kisi) & Self-Learning Correction Store (#18 & #19)
 * Location: src/utils/customKnowledgeStore.ts
 *
 * Persisted in browser localStorage with 0ms exact + fuzzy token matching:
 *  - #18 Self-Learning Corrections: whenever user saves expectedAnswer in ErrorReviewPanel,
 *        it's locked as Priority #0 so the app NEVER gets the same question wrong twice.
 *  - #19 Personal Study Guide (Kisi-Kisi): bulk paste `Pertanyaan | Jawaban` (or `=` / Tab),
 *        searched in 0ms before calling AI!
 */

import Fuse from 'fuse.js';
import { FACT_BANK_FACTS } from '../../shared/factBank/factBank';
import { CATEGORY_BANKS } from '../../shared/knowledge/categoryMembership';

const CORRECTIONS_KEY = 'cerdas_cermat_learned_corrections_v1';
const CUSTOM_BANK_KEY = 'cerdas_cermat_custom_kisikisi_v1';

export interface CustomQAEntry {
  id: string;
  question: string;
  answer: string;
  normalizedKey: string;
  tokens: string[];
  source: 'correction' | 'kisikisi';
  createdAt: string;
}

const STOPWORDS = new Set([
  'apa', 'apakah', 'siapa', 'siapakah', 'berapa', 'berapakah', 'kapan', 'dimana', 'di',
  'mana', 'manakah', 'yang', 'adalah', 'merupakan', 'dari', 'pada', 'dalam', 'untuk',
  'dengan', 'dan', 'atau', 'itu', 'ini', 'sebutkan', 'jelaskan', 'tentang', 'oleh', 'ke',
]);

const NEGATION_WORDS = /\b(bukan|kecuali|selain|tidak|jangan|tanpa|salah)\b/i;

/** Kata yang menentukan arah hubungan, walaupun diabaikan saat menghitung kemiripan token. */
const DIRECTION_WORDS = new Set(['dari', 'ke', 'oleh']);

/** Di bawah panjang ini beda satu huruf hampir selalu kata lain: A/C, Fe/Co, Iran/Irak. */
const MIN_TYPO_WORD_LENGTH = 5;

/** Jenis pertanyaan yang jawabannya pasti berbeda untuk subjek yang sama. */
const QUESTION_KINDS: [string, RegExp][] = [
  ['mengapa', /\b(?:mengapa|kenapa)(?:kah)?\b/],
  ['bagaimana', /\bbagaimana(?:kah)?\b/],
  ['kapan', /\bkapan(?:kah)?\b/],
  ['dimana', /\bdi ?mana(?:kah)?\b/],
];

/**
 * Samakan penulisan tanda hitung dan pisahkan dengan spasi. Tanda yang juga dipakai sebagai
 * tanda baca (- : / x) hanya dihitung bila mengapit angka, jadi "ke-4" dan "kupu-kupu" aman.
 */
function spaceOutMath(text: string): string {
  return text
    .replace(/[–—−]/g, '-')
    .replace(/(?<=[\d)]\s*)[x×*·](?=\s*[\d(√-])/g, ' × ')
    .replace(/(?<=[\d)]\s*)[:/÷](?=\s*[\d(√-])/g, ' ÷ ')
    .replace(/(?<=[\d)%]\s*|(?<!\p{L})\p{L}\s+)-(?=\s*[\d(√]|\s+\p{L}(?!\p{L}))/gu, ' − ')
    .replace(/(?<=^|[\s(])-(?=\d)/g, ' − ')
    .replace(/(?<=\d)!/g, ' ! ')
    .replace(/=(?=[\s?.…_]*$)/, ' ')
    .replace(/[+^√%=<>≤≥]/g, ' $& ')
    .replace(/\(([^()]*[+−×÷^][^()]*)\)/g, ' ( $1 ) ');
}

export function normalizeCustomKey(text: string): string {
  return spaceOutMath((text || '').trim().toLowerCase())
    .replace(/\((?! )|(?<! )\)|[^\p{L}\p{N}\s+−×÷^√%=<>≤≥!()]|(?<!\d\s*)!/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractSignificantTokens(text: string): string[] {
  const norm = normalizeCustomKey(text);
  return Array.from(
    new Set(
      norm
        .split(' ')
        .filter((t) => t.length >= 2 && !STOPWORDS.has(t))
    )
  );
}

function readList(key: string): CustomQAEntry[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Kunci dihitung ulang supaya data lama mengikuti aturan normalisasi terbaru.
    return parsed.map((entry) => ({ ...entry, normalizedKey: normalizeCustomKey(entry?.question) }));
  } catch {
    return [];
  }
}

function writeList(key: string, items: CustomQAEntry[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items.slice(0, 500)));
  } catch {
    // Ignore quota errors
  }
}

export function getLearnedCorrections(): CustomQAEntry[] {
  return readList(CORRECTIONS_KEY);
}

export function getCustomKisiKisi(): CustomQAEntry[] {
  return readList(CUSTOM_BANK_KEY);
}

export function saveLearnedCorrection(question: string, answer: string): CustomQAEntry | null {
  const cleanQ = (question || '').trim();
  const cleanA = (answer || '').trim();
  if (!cleanQ || !cleanA) return null;

  const normKey = normalizeCustomKey(cleanQ);
  const existing = getLearnedCorrections().filter((e) => e.normalizedKey !== normKey);
  const entry: CustomQAEntry = {
    id: `corr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    question: cleanQ,
    answer: cleanA,
    normalizedKey: normKey,
    tokens: extractSignificantTokens(cleanQ),
    source: 'correction',
    createdAt: new Date().toISOString(),
  };
  writeList(CORRECTIONS_KEY, [entry, ...existing]);
  return entry;
}

export function deleteLearnedCorrection(id: string): void {
  writeList(CORRECTIONS_KEY, getLearnedCorrections().filter((e) => e.id !== id));
}

export function clearLearnedCorrections(): void {
  writeList(CORRECTIONS_KEY, []);
}

export function addCustomKisiKisiItems(
  pairs: Array<{ question: string; answer: string }>
): { added: number; total: number } {
  const existing = getCustomKisiKisi();
  const byKey = new Map<string, CustomQAEntry>(existing.map((e) => [e.normalizedKey, e]));
  let added = 0;

  for (const pair of pairs) {
    const cleanQ = (pair.question || '').trim();
    const cleanA = (pair.answer || '').trim();
    if (!cleanQ || !cleanA) continue;
    const normKey = normalizeCustomKey(cleanQ);
    if (!normKey) continue;
    byKey.set(normKey, {
      id: `kk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      question: cleanQ,
      answer: cleanA,
      normalizedKey: normKey,
      tokens: extractSignificantTokens(cleanQ),
      source: 'kisikisi',
      createdAt: new Date().toISOString(),
    });
    added++;
  }

  const next = Array.from(byKey.values());
  writeList(CUSTOM_BANK_KEY, next);
  return { added, total: next.length };
}

/**
 * Parses bulk pasted text lines like:
 *   "Ibu kota Jepang | Tokyo"
 *   "Rumus air = H2O"
 *   "Siapa pendiri Budi Utomo?\tDr. Sutomo"
 */
export function parseBulkKisiKisiText(rawText: string): Array<{ question: string; answer: string }> {
  const lines = (rawText || '').split(/\r?\n/);
  const pairs: Array<{ question: string; answer: string }> = [];

  for (const rawLine of lines) {
    const line = rawLine.trim().replace(/^\d+[\.\)]\s*/, '');
    if (!line || line.startsWith('#')) continue;

    let q = '';
    let a = '';
    if (line.includes('|')) {
      const idx = line.indexOf('|');
      q = line.slice(0, idx).trim();
      a = line.slice(idx + 1).trim();
    } else if (line.includes('\t')) {
      const idx = line.indexOf('\t');
      q = line.slice(0, idx).trim();
      a = line.slice(idx + 1).trim();
    } else if (line.includes('=>')) {
      const idx = line.indexOf('=>');
      q = line.slice(0, idx).trim();
      a = line.slice(idx + 2).trim();
    } else if (line.includes(' = ')) {
      const idx = line.indexOf(' = ');
      q = line.slice(0, idx).trim();
      a = line.slice(idx + 3).trim();
    } else if (line.includes(' : ')) {
      const idx = line.indexOf(' : ');
      q = line.slice(0, idx).trim();
      a = line.slice(idx + 3).trim();
    }

    if (q.length >= 3 && a.length >= 1) {
      pairs.push({ question: q, answer: a });
    }
  }

  return pairs;
}

export function deleteCustomKisiKisiItem(id: string): void {
  writeList(CUSTOM_BANK_KEY, getCustomKisiKisi().filter((e) => e.id !== id));
}

export function clearCustomKisiKisi(): void {
  writeList(CUSTOM_BANK_KEY, []);
}

function extractNumericSignature(text: string): string {
  const nums = text.match(/\d+/g);
  return nums ? nums.join('|') : '';
}

/** "Siapa" dan "berapa" boleh dihilangkan, tetapi tidak boleh saling menggantikan. */
function asksDifferentThing(a: string, b: string): boolean {
  const asked = (norm: string) => (norm.match(/\b(?:siapa|berapa)(?=(?:kah)?\b)/g) || []).sort().join('|');
  const [askedA, askedB] = [asked(a), asked(b)];
  return Boolean(askedA && askedB && askedA !== askedB);
}

const questionKinds = (norm: string): string =>
  QUESTION_KINDS.filter(([, pattern]) => pattern.test(norm)).map(([kind]) => kind).join('|');

/** Tanpa kata tanya: "Mengapa X runtuh?" dan "X runtuh mengapa?" adalah soal yang sama. */
const orderedWords = (norm: string): string[] =>
  QUESTION_KINDS.reduce((text, [, pattern]) => text.replace(pattern, ' '), norm)
    .split(' ')
    .filter((word) => word && (DIRECTION_WORDS.has(word) || !STOPWORDS.has(word)));

let knownWords: Set<string> | null = null;

/** Kata yang ada di FactBank dan bank kategori; dibangun saat pertama kali dibutuhkan. */
function isKnownWord(word: string): boolean {
  if (!knownWords) {
    const texts = [
      ...FACT_BANK_FACTS.flatMap((f) => [f.entityName, f.answer, f.notes ?? '', ...f.aliases]),
      ...Object.entries(CATEGORY_BANKS).flat(2),
    ];
    knownWords = new Set(texts.flatMap((text) => normalizeCustomKey(text).split(' ')));
  }
  return knownWords.has(word);
}

/**
 * True bila dua kata berbeda hanya karena salah ketik: satu huruf kurang, lebih, atau tertukar
 * dengan sebelahnya. Huruf yang diganti (Iran/Irak, sulfat/sulfit), huruf awal (etanol/metanol),
 * kata pendek, dan dua kata yang sama-sama dikenal (darah/daerah) dianggap kata berbeda.
 */
function isTypoOf(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length < MIN_TYPO_WORD_LENGTH || /\d/.test(a + b)) return false;
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  if (i === 0) return false;
  const missingLetter = long.length === short.length + 1 && short.slice(i) === long.slice(i + 1);
  const swappedLetters =
    long.length === short.length &&
    short[i] === long[i + 1] &&
    short[i + 1] === long[i] &&
    short.slice(i + 2) === long.slice(i + 2);
  return (missingLetter || swappedLetters) && !(isKnownWord(a) && isKnownWord(b));
}

/**
 * Koreksi menimpa FactBank dan AI, jadi ragu berarti tidak cocok. Jenis pertanyaan harus sama,
 * dan setiap kata penting harus sama atau salah ketik murni, di urutan yang sama.
 */
function isSameQuestion(a: string, b: string): boolean {
  if (questionKinds(a) !== questionKinds(b) || asksDifferentThing(a, b)) return false;
  const wordsA = orderedWords(a);
  const wordsB = orderedWords(b);
  return wordsA.length === wordsB.length && wordsA.every((word, i) => word === wordsB[i] || isTypoOf(word, wordsB[i]));
}

function normalizedLevenshteinSimilarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const chA = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = chA === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return 1 - prev[b.length] / maxLen;
}

function matchEntryList(
  query: string,
  entries: CustomQAEntry[],
  fuzzyThreshold: number,
  fuseMaxScore: number
): CustomQAEntry | null {
  if (entries.length === 0) return null;
  const queryNorm = normalizeCustomKey(query);
  if (!queryNorm) return null;

  // 1. Exact normalized match
  const exact = entries.find((e) => e.normalizedKey === queryNorm);
  if (exact) return exact;

  // 2. High-precision Jaccard token overlap (guarding negation & number parity)
  const queryNeg = NEGATION_WORDS.test(query);
  const queryNumSig = extractNumericSignature(queryNorm);
  const queryTokens = extractSignificantTokens(query);

  const safeCandidates = entries.filter((entry) => {
    if (NEGATION_WORDS.test(entry.question) !== queryNeg) return false;
    // Never match "presiden ke 7" with "presiden ke 6" or "1945" with "1946"
    if (extractNumericSignature(entry.normalizedKey) !== queryNumSig) return false;
    return isSameQuestion(entry.normalizedKey, queryNorm);
  });

  if (safeCandidates.length === 0) return null;

  if (queryTokens.length >= 2) {
    const querySet = new Set(queryTokens);
    let best: CustomQAEntry | null = null;
    let bestScore = 0;

    for (const entry of safeCandidates) {
      const entryTokens =
        entry.tokens && entry.tokens.length > 0
          ? entry.tokens
          : extractSignificantTokens(entry.question);
      if (entryTokens.length < 2) continue;

      let intersection = 0;
      for (const t of entryTokens) {
        if (querySet.has(t)) intersection++;
      }
      const union = querySet.size + entryTokens.length - intersection;
      const score = union > 0 ? intersection / union : 0;

      if (score >= fuzzyThreshold && score > bestScore) {
        bestScore = score;
        best = entry;
      }
    }

    if (best) return best;
  }

  // 3. Guarded Fuse.js recall + Levenshtein confirmation (e.g. "siapa penmu lampu pijarr")
  if (queryNorm.length < 8) return null;

  const lengthFiltered = safeCandidates.filter((entry) => {
    const maxLen = Math.max(queryNorm.length, entry.normalizedKey.length);
    const minLen = Math.min(queryNorm.length, entry.normalizedKey.length);
    return maxLen > 0 && minLen / maxLen >= 0.72;
  });

  if (lengthFiltered.length === 0) return null;

  const fuse = new Fuse(lengthFiltered, {
    keys: ['normalizedKey'],
    includeScore: true,
    ignoreLocation: true,
    threshold: 0.42,
    minMatchCharLength: 3,
  });

  const hits = fuse.search(queryNorm).slice(0, 5);
  if (hits.length === 0) return null;

  // fuseMaxScore acts as minimum edit similarity complement (1 - fuseMaxScore)
  const minSimilarity = 1 - fuseMaxScore;
  let bestHit: CustomQAEntry | null = null;
  let bestSim = 0;

  for (const hit of hits) {
    const sim = normalizedLevenshteinSimilarity(queryNorm, hit.item.normalizedKey);
    if (sim >= minSimilarity && sim > bestSim) {
      bestSim = sim;
      bestHit = hit.item;
    }
  }

  return bestHit;
}

export interface CustomLookupHit {
  answer: string;
  explanation: string;
  source: 'correction' | 'kisikisi';
  matchedQuestion: string;
}

/**
 * Priority #0 lookup: checks learned user corrections first, then personal Kisi-Kisi bank.
 */
export function lookupCustomKnowledge(question: string): CustomLookupHit | null {
  const clean = (question || '').trim();
  if (!clean) return null;

  const correctionHit = matchEntryList(clean, getLearnedCorrections(), 0.82, 0.16);
  if (correctionHit) {
    return {
      answer: correctionHit.answer,
      explanation: `Diambil otomatis dari koreksi tersimpan ("${correctionHit.question}").`,
      source: 'correction',
      matchedQuestion: correctionHit.question,
    };
  }

  const kisiHit = matchEntryList(clean, getCustomKisiKisi(), 0.72, 0.24);
  if (kisiHit) {
    return {
      answer: kisiHit.answer,
      explanation: `Cocok dengan Kisi-Kisi Pribadi ("${kisiHit.question}").`,
      source: 'kisikisi',
      matchedQuestion: kisiHit.question,
    };
  }

  return null;
}
