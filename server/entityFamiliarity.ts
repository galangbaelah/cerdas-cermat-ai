/**
 * Pengenal entitas asing berbasis kosakata lokal (FactBank + bank kategori).
 * Nama yang tidak pernah muncul di pengetahuan lokal dicari dulu di web, karena model
 * paling rawan mengarang di sana. Nama yang dikenal langsung ke model tanpa pencarian.
 */
import { FACT_BANK_FACTS } from "../shared/factBank/factBank";
import { CATEGORY_BANKS } from "../shared/knowledge/categoryMembership";
import { buildWikiSearchTerms } from "./wikiSearch";

const WORD_RE = /\p{L}[\p{L}'’-]*/gu;
/** Kata berkapital yang bukan awal kalimat: didahului huruf/angka/koma, bukan tanda akhir kalimat. */
const MID_SENTENCE_NAME_RE = /(?<=[\p{L}\d,)]\s+['"“(]?)\p{Lu}[\p{L}'’-]{2,}/gu;
const OPTION_BLOCK_RE = /\s+A\s*[.):]\s[\s\S]*$/;

/** Kata jenis/relasi umum dalam soal; bukan nama entitas. */
const QUESTION_ROLE_RE =
  /^(?:ibukota|mata|uang|bahasa|resmi|penemu|pencipta|penulis|pengarang|pendiri|pemenang|juara|piala|peraih|presiden|wakil|menteri|raja|provinsi|benua|dinasti|candi|terbesar|terkecil|tertinggi|terluas|terpanjang|terdalam|terbanyak|tertua|pertama|disebut|dibangun|berada|dunia)$/i;

let vocabulary: Set<string> | null = null;

function addWords(target: Set<string>, text: string | undefined): void {
  for (const m of (text || "").toLowerCase().matchAll(WORD_RE)) target.add(m[0]);
}

function getVocabulary(): Set<string> {
  if (vocabulary) return vocabulary;
  const words = new Set<string>();
  for (const f of FACT_BANK_FACTS) {
    addWords(words, f.entityName);
    addWords(words, f.answer);
    addWords(words, f.notes);
    for (const alias of f.aliases) addWords(words, alias);
  }
  for (const [category, items] of Object.entries(CATEGORY_BANKS)) {
    addWords(words, category);
    for (const item of items) addWords(words, item);
  }
  return (vocabulary = words);
}

const isKnown = (word: string): boolean => QUESTION_ROLE_RE.test(word) || getVocabulary().has(word.toLowerCase());

/** Nama berkapital di batang soal yang tidak ada di pengetahuan lokal. */
export function findUnfamiliarNames(question: string): string[] {
  const stem = (question || "").replace(OPTION_BLOCK_RE, "");
  return [...stem.matchAll(MID_SENTENCE_NAME_RE)].map((m) => m[0]).filter((w) => !isKnown(w));
}

/**
 * True bila semua nama di soal dikenal. Soal tanpa nama berkapital (mis. diketik huruf
 * kecil semua) dinilai dari semua kata intinya; ragu berarti tidak dikenal, jadi dicari.
 */
export function hasOnlyFamiliarEntities(question: string): boolean {
  if (findUnfamiliarNames(question).length > 0) return false;
  const stem = (question || "").replace(OPTION_BLOCK_RE, "");
  const hasName = stem.search(MID_SENTENCE_NAME_RE) !== -1;
  const terms = [...buildWikiSearchTerms(stem).matchAll(WORD_RE)].map((m) => m[0]).filter((w) => w.length >= 4);
  // Dengan nama yang dikenal, hanya kata pembuka yang masih mungkin berupa nama asing.
  const firstWord = stem.match(/^\p{L}[\p{L}'’-]*/u)?.[0] ?? "";
  const suspects = hasName ? terms.filter((w) => w === firstWord) : terms;
  return suspects.every(isKnown);
}
