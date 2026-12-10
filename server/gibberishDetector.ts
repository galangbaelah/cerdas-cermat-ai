/**
 * GIBBERISH & RANDOM TEXT DETECTOR (CHECKPOINT #46)
 * Location: server/gibberishDetector.ts
 *
 * Detects meaningless random text, keyboard smashes, and non-sensical queries:
 * - "asdfghjkl qwerty zxcvbnm???"
 * - "qweqwe zxczxc 123asd"
 *
 * Safe-guards:
 * - Does NOT reject valid short math ("2 + 2", "5!", "sin(90)")
 * - Does NOT reject known proper nouns, acronyms ("WHO", "PBB", "Hg", "Jokowi", "Soekarno")
 * - Does NOT reject short valid Indonesian questions ("Ibu kota RI?", "Siapa kamu?", "2 lusin berapa?")
 */

// Recognizable common abbreviations and valid short entities
const KNOWN_VALID_TERMS = new Set([
  "who", "pbb", "imf", "unesco", "asean", "nato", "fao", "ilo",
  "dpr", "mpr", "bpk", "ma", "mk", "kpk", "polri", "tni",
  "ri", "nkri", "dna", "rna", "atp", "hcl", "h2o", "co2", "nacl", "hg", "fe", "au", "ag",
  "wib", "wita", "wit", "gmt", "utc", "km", "kg", "cm", "mm", "ml", "mg",
  "jokowi", "soekarno", "hatta", "habibie", "monas", "borobudur",
]);

// Typical keyboard row sequences
const KEYBOARD_PATTERNS = [
  /asdfghjkl/i,
  /qwerty/i,
  /zxcvbnm/i,
  /1234567/i,
  /qazwsx/i,
  /wsxedc/i,
];

import { detectChatChallenge } from "./chatChallengeDetector";

/**
 * Returns true if the query is an uninterpretable keyboard smash or random gibberish
 */
export function isGibberishInput(text: string): boolean {
  if (!text || typeof text !== "string") return false;

  // 0. Chat challenges (fast typing / copy-paste / reverse text) are NEVER gibberish
  if (detectChatChallenge(text)?.isChallenge) {
    return false;
  }

  // Strip Discord mentions, channels, roles, emojis, and URLs before gibberish analysis
  const strippedDiscord = text
    .replace(/<@!?\d+>|<@&\d+>|<#\d+>|@everyone|@here|@(?:all|quizbot|user\d*|\w+)/gi, " ")
    .replace(/<a?:\w+:\d+>/gi, " ")
    .replace(/https?:\/\/\S+/gi, " ");

  const clean = strippedDiscord.toLowerCase().trim().replace(/[?!.,;:_\-"']/g, "");
  if (clean.length === 0) return false;

  // 1. Math expressions are NEVER gibberish
  if (/^[\d\s\+\-\*\/x÷%=^!()\.,]+$/.test(clean)) {
    return false;
  }

  // 2. Contains standard question or Discord shorthand indicator words -> NOT gibberish
  const questionWords = /\b(?:apa|apn|apkh|siapa|syp|sypa|syapa|kapan|kpn|kapn|dimana|di mana|dmn|dmna|dimn|kemana|ke mana|dari mana|darimana|bagaimana|gmn|gmna|mengapa|kenapa|knp|knpa|berapa|brp|brpa|apakah|siapakah|kapankah|bagaimanakah|berapakah|manakah|sebutkan|jelaskan|hitung|hitunglah|tentukan|carilah|bukan|bkn|kecuali|kcli|adalah|merupakan|termasuk|ibukota|tatasurya)\b/i;
  if (questionWords.test(text)) {
    return false;
  }

  // 3. Contains MCQ structure (A., B., C., D.) -> NOT gibberish
  if (/[A-Ea-e]\s*[\.\:\)]/i.test(text)) {
    return false;
  }

  // 4. Matches known entities / abbreviations
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.some((w) => KNOWN_VALID_TERMS.has(w))) {
    return false;
  }

  // 5. Check for explicit keyboard smash patterns (e.g. "asdfghjkl", "qwerty", "zxcvbnm")
  for (const kp of KEYBOARD_PATTERNS) {
    if (kp.test(clean)) {
      // If it contains keyboard sequence and no valid question words, it's gibberish
      return true;
    }
  }

  // 6. Check for repetitive non-word syllables like "qweqwe", "zxczxc", "asdasd" (excluding Indonesian laughter "wkwk...")
  const isLaughterToken = (w: string) => /^(?:wk)+[wk]*$|^(?:ha)+h?a?$|^lol+$/i.test(w);
  const repetitiveSyllable = /\b([a-z]{3,})\1+\b/i;
  const contentWords = words.filter((w) => !isLaughterToken(w));
  if (contentWords.length > 0 && contentWords.every((w) => repetitiveSyllable.test(w) || /^[0-9]+[a-z]+|[a-z]+[0-9]+$/i.test(w))) {
    return true;
  }

  // 7. Check consonant-vowel ratio for unpronounceable random strings
  // If a pure alphabetic word has length >= 6 and has no vowels (a, e, i, o, u, y) and isn't Discord laughter
  for (const w of contentWords) {
    if (/^[a-z]{6,}$/i.test(w) && !/[aeiouy]/i.test(w)) {
      return true;
    }
  }

  // 8. Long single alphabetic word without spaces containing keyboard mash clusters (e.g. "qpowieurytlaksjdhfg")
  for (const w of words) {
    if (/^[a-z]{12,}$/i.test(w)) {
      if (/qpo|wieu|rytl|aksj|dhfg|sdfg|dfgh|fghj|ghjk|hjkl|wert|erty|rtyu|tyui|yuio|uiop|xcvb|cvbn|vbnm|lkjh|kjhg|jhgf|hgas|mnbv|nbvc|bvcx/i.test(w)) {
        return true;
      }
    }
  }

  return false;
}
