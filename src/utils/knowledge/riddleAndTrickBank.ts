/**
 * Large Shared Local Indonesian Riddle, Plesetan & Logic-Trick Bank (0 ms)
 * Location: src/utils/knowledge/riddleAndTrickBank.ts
 *
 * Pure TypeScript deterministic bank shared by:
 * - Browser 0 ms instant solver (`src/utils/instantClientSolver.ts`)
 * - Server deterministic riddle engine (`server/riddleEngine.ts`)
 *
 * Strictly protected against false positives on literal factual questions,
 * negations, and unrelated multi-sentence prompts.
 */

import { classicRiddles } from './classicRiddles';
import { logicRiddles } from './logicRiddles';
import { objectAndAnimalRiddles } from './objectAndAnimalRiddles';
import { wordRiddles } from './wordRiddles';
import { additionalRiddles } from './additionalRiddles';

export type SharedRiddleClassification = 'RIDDLE' | 'WORDPLAY' | 'TRICK_QUESTION';

export interface RiddleBankEntry {
  id: string;
  categoryGroup:
    | 'KLASIK_PARADOKS'
    | 'JEBAKAN_LOGIKA'
    | 'BENDA_ALAM_TUBUH'
    | 'HEWAN_PLESETAN'
    | 'MAKANAN_BUAH_PLESETAN'
    | 'KATA_HURUF_KREATIF';
  classification: SharedRiddleClassification;
  sampleQuestion: string;
  patterns: RegExp[];
  answer: string;
  explanation: string;
}

export interface SharedRiddleHit {
  id: string;
  answer: string;
  explanation: string;
  category: 'TEBAK-TEBAKAN';
  classification: SharedRiddleClassification;
  categoryGroup: RiddleBankEntry['categoryGroup'];
}

const LITERAL_EXCLUSIONS: RegExp[] = [
  /(?:apa|apakah|sebutkan)?\s*ibu\s*kota\b/i,
  /(?:siapa|apakah)?\s*penemu\b/i,
  /(?:siapa|apakah)?\s*presiden\b/i,
  /(?:siapa|apakah)?\s*pencipta\b/i,
  /(?:siapa|apakah)?\s*pahlawan\b/i,
  /(?:berapa|apakah)?\s*hasil\b/i,
  /(?:apa|apakah)?\s*rumus\b/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*candi\s+buddha\b/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*gunung\s+tertinggi\b/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*planet\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*hewan\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*samudra\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*benua\s+ter/i,
  /^(?:apa(?:kah)?|sebutkan|manakah)?\s*sungai\s+ter/i,
  /^apakah\s+[\w\s]+terjadi\s+pada\b/i,
  /^what\s+is\s+the\s+capital\b/i,
  /^who\s+invented\b/i,
  /^who\s+is\s+the\s+president\b/i,
  /^who\s+won\b/i,
];

/**
 * Strips leading chat labels, trailing multiple-choice option blocks, and expands
 * common Discord Indonesian chat slang so regex matching stays compact and resilient.
 */
export function normalizeRiddleText(raw: string): string {
  let s = String(raw || '').trim();
  // Strip optional quiz tags like "[Tebak-tebakan]", "Soal:", "Tebak-tebakan:"
  s = s
    .replace(/^(?:\[(?:tebak-?tebakan|teka-?teki|quiz|soal)\]\s*)+/i, '')
    .replace(/^(?:tebak-?tebakan|teka-?teki|pertanyaan|soal)\s*[:\-]\s*/i, '')
    .trim();

  // Strip MCQ options block at end so riddle stems inside A/B/C/D still match cleanly
  s = s.replace(/\s+(?:A|a)[\.\)\:]\s+[\s\S]*$/, '').trim();

  // Normalize slang & shorthand while keeping words bounded
  return s
    .toLowerCase()
    .replace(/[’'`]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\byg\b/g, 'yang')
    .replace(/\btp\b/g, 'tapi')
    .replace(/\b(?:gk|gak|ga|nggak|ngga|kagak|tdk)\b/g, 'tidak')
    .replace(/\b(?:apaan)\b/g, 'apa')
    .replace(/\b(?:brp)\b/g, 'berapa')
    .replace(/\b(?:knp|knapa)\b/g, 'kenapa')
    .replace(/\b(?:gmn|gimana)\b/g, 'bagaimana')
    .replace(/\b(?:klo|kl|klu|kalo)\b/g, 'kalau')
    .replace(/\b(?:slalu|sll)\b/g, 'selalu')
    .replace(/\b(?:krn|karna)\b/g, 'karena')
    .replace(/\b(?:dgn)\b/g, 'dengan')
    .replace(/\b(?:utk)\b/g, 'untuk')
    .replace(/\b(?:bs|bsa)\b/g, 'bisa')
    .replace(/\b(?:dr|dri)\b/g, 'dari')
    .replace(/\b(?:dlm)\b/g, 'dalam')
    .replace(/\b(?:bbrp)\b/g, 'beberapa')
    .replace(/\b(?:org|orng)\b/g, 'orang')
    .replace(/\b(?:keliatan|kliatan)\b/g, 'kelihatan')
    .replace(/\b(?:nyalip)\b/g, 'menyalip')
    .replace(/\b(?:megang)\b/g, 'memegang')
    .replace(/\b(?:gigit)\b/g, 'menggigit')
    .replace(/\s+/g, ' ')
    .trim();
}

export const RIDDLE_AND_TRICK_BANK: RiddleBankEntry[] = [
  ...classicRiddles,
  ...logicRiddles,
  ...objectAndAnimalRiddles,
  ...wordRiddles,
  ...additionalRiddles,
];

/**
 * Dynamic orthographic & classic puzzle helpers handled cleanly without static bloat.
 */
function solveDynamicOrthographicRiddle(cleanRaw: string): SharedRiddleHit | null {
  // 1. "Ada N buah X, kamu ambil M buah X -> berapa yang kamu punya?"
  const takeFruitMatch = cleanRaw.match(
    /(?:ada|terdapat)\s+(\d+)\s+(?:buah|butir|biji)?\s*([a-zA-Z]+).*(?:kamu|anda)\s+(?:ambil|mengambil)\s+(\d+)\s*(?:buah|butir|biji)?/i
  );
  if (takeFruitMatch) {
    const taken = takeFruitMatch[3];
    const item = takeFruitMatch[2].toLowerCase();
    return {
      id: 'dyn_taken_items',
      answer: `${taken} ${item}`,
      explanation: `Yang kamu miliki saat ini adalah ${taken} ${item} yang baru saja kamu ambil.`,
      category: 'TEBAK-TEBAKAN',
      classification: 'TRICK_QUESTION',
      categoryGroup: 'JEBAKAN_LOGIKA',
    };
  }

  // 2. Generalized Mary's father trap: "Ayah/Ibu <Name> punya 4 anak: ..., ..., ..., siapa anak keempatnya?"
  const parentKidsMatch = cleanRaw.match(
    /(?:ayah|ibu)\s+([A-Z][a-zA-Z]+)\s+(?:memiliki|punya)\s+(?:empat|lima|tiga|4|5|3)\s+anak\s*:\s*([^.?]+)\.\s*(?:siapa(?:kah)?)\s+(?:nama\s+)?anak\s+(?:ketiga|keempat|kelima|terakhir)/i
  );
  if (parentKidsMatch) {
    const childName = parentKidsMatch[1].trim();
    return {
      id: 'dyn_parent_named_child',
      answer: childName,
      explanation: `Nama anak tersebut sudah disebutkan di awal pertanyaan pada frasa "Ayah/Ibu ${childName}".`,
      category: 'TEBAK-TEBAKAN',
      classification: 'TRICK_QUESTION',
      categoryGroup: 'JEBAKAN_LOGIKA',
    };
  }

  // 3. Generalized mass equality trap: "Mana yang lebih berat: X kg A atau X kg B?"
  const equalMassMatch = cleanRaw.match(
    /mana\s+(?:yang\s+)?lebih\s+berat\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(kg|gram|g|ton|kuintal|ons|pon|pound)\s+([a-zA-Z\s]+?)\s+(?:atau|dengan|vs)\s+(\d+(?:[.,]\d+)?)\s*(kg|gram|g|ton|kuintal|ons|pon|pound)\s+([a-zA-Z\s]+)/i
  );
  if (
    equalMassMatch &&
    equalMassMatch[1].replace(',', '.') === equalMassMatch[4].replace(',', '.') &&
    equalMassMatch[2].toLowerCase() === equalMassMatch[5].toLowerCase()
  ) {
    return {
      id: 'dyn_equal_mass',
      answer: `Sama berat (sama-sama ${equalMassMatch[1]} ${equalMassMatch[2]})`,
      explanation: `Keduanya memiliki massa yang persis sama yaitu ${equalMassMatch[1]} ${equalMassMatch[2]}.`,
      category: 'TEBAK-TEBAKAN',
      classification: 'TRICK_QUESTION',
      categoryGroup: 'JEBAKAN_LOGIKA',
    };
  }

  // 4. "Huruf apa yang ada di tengah-tengah air?" -> Huruf 'i'
  const midLetterMatch = cleanRaw.match(
    /huruf\s+(?:apa\s+)?(?:yang\s+)?(?:ada\s+)?di\s+tengah(?:-tengah)?\s+(?:kata\s+)?([a-zA-Z]+)/i
  );
  if (midLetterMatch) {
    const word = midLetterMatch[1].trim();
    if (word.length > 0 && !/^(?:kalimat|paragraf|halaman|baris|bait|soal|cerita)$/i.test(word)) {
      const midIdx = Math.floor(word.length / 2);
      const midChar = word[midIdx];
      return {
        id: 'dyn_mid_letter',
        answer: `Huruf '${midChar}'`,
        explanation: `Secara ortografis (ejaan kata), huruf di tengah-tengah kata "${word}" adalah huruf '${midChar}'.`,
        category: 'TEBAK-TEBAKAN',
        classification: 'WORDPLAY',
        categoryGroup: 'KATA_HURUF_KREATIF',
      };
    }
  }

  // 5. Dynamic boiling-eggs parallel time trap: "Jika butuh X menit untuk merebus 1 butir telur..."
  const boilEggMatch = cleanRaw.match(
    /(?:butuh|perlu|membutuhkan|memerlukan)\s+(\d+(?:[.,]\d+)?)\s*(menit|detik|jam)\s+(?:untuk\s+)?merebus\s+(?:1|satu|sebutir)\s+(?:butir\s+)?telur.*merebus\s+\d+\s+(?:butir\s+)?telur\s+(?:secara\s+)?(?:bersamaan|sekaligus|bersama)/i
  );
  if (boilEggMatch) {
    const timeVal = boilEggMatch[1];
    const unit = boilEggMatch[2].toLowerCase();
    return {
      id: 'j_rebus_telur',
      answer: `${timeVal} ${unit}`,
      explanation: `Semua telur direbus secara bersamaan di dalam satu panci sehingga waktunya tetap ${timeVal} ${unit}.`,
      category: 'TEBAK-TEBAKAN',
      classification: 'TRICK_QUESTION',
      categoryGroup: 'JEBAKAN_LOGIKA',
    };
  }

  return null;
}

/**
 * Resolves a question deterministically (0 ms) against the shared large riddle,
 * plesetan, and logic-trick bank. Returns null for literal factual questions or unknowns.
 */
export function solveInstantRiddleBank(question: string): SharedRiddleHit | null {
  if (!question || typeof question !== 'string') return null;
  const rawTrimmed = question.trim();
  if (!rawTrimmed) return null;

  for (const excl of LITERAL_EXCLUSIONS) {
    if (excl.test(rawTrimmed)) {
      return null;
    }
  }

  const normalized = normalizeRiddleText(rawTrimmed);

  for (const entry of RIDDLE_AND_TRICK_BANK) {
    for (const pat of entry.patterns) {
      if (pat.test(rawTrimmed) || pat.test(normalized)) {
        return {
          id: entry.id,
          answer: entry.answer,
          explanation: entry.explanation,
          category: 'TEBAK-TEBAKAN',
          classification: entry.classification,
          categoryGroup: entry.categoryGroup,
        };
      }
    }
  }

  return solveDynamicOrthographicRiddle(rawTrimmed);
}
