/**
 * CERDAS CERMAT AI — RIDDLE & TRICK QUESTION ENGINE
 * Location: server/riddleEngine.ts
 *
 * Classifies and resolves questions where surface wording differs from semantic intent:
 * - Paradoxical properties ("has keys but cannot open doors", "gets wetter as it dries")
 * - Inanimate object personification ("has a face and two hands but no arms", "punya kaki tapi tidak bisa berjalan")
 * - Wordplay and pun detection
 * - Distinguishes riddles from literal factual questions (anti-overclassification)
 */

import { solveTransformationRiddle } from "./constraintReasoning";
import { solveInstantRiddleBank } from "../src/utils/knowledge/riddleAndTrickBank";

export type RiddleClassification =
  | "RIDDLE"
  | "WORDPLAY"
  | "TRICK_QUESTION"
  | "LITERAL"
  | "AMBIGUOUS";

export interface RiddleAnalysis {
  isRiddle: boolean;
  classification: RiddleClassification;
  confidence: number;
  reason?: string;
  identifiedArchetype?: string;
}

export interface RiddleResult {
  answer: string;
  explanation: string;
  category: "TEBAK-TEBAKAN";
}

interface KnownRiddleEntry {
  patterns: RegExp[];
  answer: string;
  explanation: string;
  classification: RiddleClassification;
}

const KNOWN_RIDDLES: KnownRiddleEntry[] = [
  {
    patterns: [
      /(?:apa\s+yang|benda\s+apa\s+yang)?\s*(?:punya|memiliki)\s+(?:banyak\s+)?gigi\s+(?:tapi|tetapi|namun)\s+(?:tidak|nggak|tak)\s+bisa\s+(?:menggigit|gigit)/i,
      /what\s+has\s+(?:many\s+)?teeth\s+but\s+(?:cannot|can't)\s+bite/i,
    ],
    answer: "Sisir (Comb)",
    explanation: "Sisir memiliki gerigi (teeth) untuk merapikan rambut tetapi tidak bisa menggigit.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /what\s+has\s+keys\s+(?:but|and)\s+(?:no\s+locks?|cannot\s+open\s+doors?)/i,
      /(?:punya|memiliki)\s+(?:banyak\s+)?kunci.*(?:tidak|nggak|tanpa).*(?:bisa\s+buka|buka\s+(?:satu\s+)?pintu|gembok)/i,
    ],
    answer: "Piano",
    explanation: "Piano memiliki tuts (keys) musik tetapi tidak memiliki gembok atau lubang kunci untuk membuka pintu.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /(?:semakin|makin)\s+(?:banyak\s+)?(?:kamu\s+)?(?:ambil|diambil).*semakin\s+besar/i,
      /the\s+more\s+you\s+take[,\s]+the\s+(?:larger|bigger)\s+it\s+becomes/i,
    ],
    answer: "Lubang (Hole)",
    explanation: "Semakin banyak tanah atau materi diambil dari lubang, ukuran lubang tersebut akan semakin besar.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /(?:apa\s+yang\s+|benda\s+apa\s+yang\s+)?(?:semakin|makin|jika|kalau)\s+dipotong[,\s]+(?:malah\s+|justru\s+|makin\s+|bertambah\s+)?(?:semakin\s+|bertambah\s+)?panjang/i,
      /the\s+more\s+you\s+cut\s+it[,\s]+the\s+longer\s+it\s+gets/i,
    ],
    answer: "Celana panjang / Tali / Parit / Rambut",
    explanation: "Celana panjang bila dipotong menjadi celana pendek, tetapi hasil potongannya bertambah panjang; teka-teki klasik ini juga merujuk pada parit atau jalanan yang diperpanjang saat digali/dipotong.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /what\s+has\s+a\s+face\s+and\s+two\s+hands\s+(?:but|and)\s+no\s+arms/i,
      /punya\s+wajah\s+dan\s+dua\s+tangan\s+(?:tetapi|tapi)\s+(?:tidak|tanpa)\s+punya\s+lengan/i,
      /(?:(?:apa\s+)?(?:yang|yg)|benda\s+apa\s+(?:yang|yg))?\s*(?:punya\s+)?tangan\s+(?:tetapi|tapi)\s+(?:tidak|nggak|tak|ga|gak)\s+bisa\s+(?:memegang|megang)/i,
      /what\s+has\s+hands\s+but\s+(?:cannot|can't)\s+hold/i,
      /(?:terus\s+)?berjalan\s+siang\s+dan\s+malam\s+tetapi\s+tidak\s+pernah\s+meninggalkan\s+tempatnya/i,
    ],
    answer: "Jam (Clock)",
    explanation: "Jarum jam terus bergerak siang dan malam tanpa pernah berpindah tempat.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /(?:apa\s+yang|sesuatu\s+yang)\s+selalu\s+naik\s+(?:tetapi|tapi)\s+(?:tidak|tak|nggak)\s+(?:pernah\s+)?turun/i,
      /what\s+(?:goes\s+up|always\s+increases|always\s+rises)\s+(?:but|and)\s+(?:never\s+comes\s+down|never\s+goes\s+down)/i,
    ],
    answer: "Umur (Usia)",
    explanation: "Umur atau usia seseorang akan selalu bertambah (naik) dan tidak pernah berkurang (turun).",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /what\s+gets\s+wetter\s+as\s+it\s+dries/i,
      /(?:menjadi\s+)?(?:makin|semakin)\s+basah\s+(?:saat|ketika)\s+(?:ia\s+)?(?:sedang\s+)?(?:mengeringkan|dikeringkan)/i,
      /(?:apa\s+yang|benda\s+apa\s+yang)?\s*(?:makin|semakin)\s+dikeringkan[,\s]+(?:malah\s+|justru\s+)?(?:makin\s+|semakin\s+)?basah/i,
    ],
    answer: "Handuk (Towel)",
    explanation: "Handuk (towel) menjadi semakin basah ketika digunakan untuk mengeringkan badan.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /what\s+can\s+travel\s+(?:around\s+)?the\s+world\s+(?:while\s+staying|staying)\s+in\s+a\s+corner/i,
      /(?:apa\s+yang|benda\s+apa\s+yang)?\s*(?:bisa\s+)?keliling\s+dunia\s+(?:sambil|tetapi|tapi)\s+(?:tetap\s+)?(?:berada\s+)?di\s+(?:satu\s+)?(?:pojok|sudut)/i,
    ],
    answer: "Perangko / Prangko (Stamp)",
    explanation: "Perangko ditempel di pojok amplop surat, namun surat tersebut bisa berkeliling ke seluruh dunia.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /what\s+has\s+a\s+neck\s+but\s+no\s+head/i,
      /(?:punya|memiliki)\s+leher\s+(?:tetapi|tapi)\s+(?:tidak|nggak)\s+(?:punya|memiliki)\s+kepala/i,
    ],
    answer: "Botol (atau Baju)",
    explanation: "Botol atau baju memiliki leher (neck/kerah) tetapi tidak memiliki kepala.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /what\s+has\s+an\s+eye\s+but\s+cannot\s+see/i,
      /(?:punya|memiliki)\s+(?:satu\s+)?mata\s+(?:tetapi|tapi)\s+(?:sama\s+sekali\s+)?(?:tidak|nggak)\s+bisa\s+melihat/i,
    ],
    answer: "Jarum (Needle)",
    explanation: "Jarum memiliki lubang benang yang disebut mata jarum (eye), namun tidak dapat melihat.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /(?:bisa\s+dipecahkan\s+atau\s+diingkari|bisa\s+diingkari\s+atau\s+dipecahkan).*(?:tanpa|disentuh)/i,
      /what\s+can\s+be\s+broken.*(?:never\s+held|without\s+(?:ever\s+)?being\s+touched)/i,
    ],
    answer: "Janji (Promise)",
    explanation: "Janji dapat diingkari atau dirusak (broken promise) tanpa pernah disentuh secara fisik.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /(?:dinaikkan|dibuka)\s+ketika\s+hujan\s+turun/i,
      /what\s+goes\s+up\s+when\s+rain\s+comes\s+down/i,
    ],
    answer: "Payung (Umbrella)",
    explanation: "Payung dibuka dan dinaikkan saat hujan turun untuk melindungi diri dari air hujan.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /berkaki\s+empat\s+saat\s+pagi.*berkaki\s+dua\s+saat\s+siang.*berkaki\s+tiga\s+saat\s+malam/i,
      /riddle\s+of\s+the\s+sphinx/i,
    ],
    answer: "Manusia (Human)",
    explanation: "Teka-teki Sphinx klasik: Manusia merangkak dengan 4 kaki saat bayi (pagi), berjalan dengan 2 kaki saat dewasa (siang), dan memakai tongkat menjadi 3 kaki saat tua (malam).",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /(?:(?:benda\s+)?(?:apa|apaan)\s+(?:yang|yg)\s+|yang\s+|yg\s+)?(?:selalu\s+|senantiasa\s+|ada\s+)?di\s+depan\s+mata\s+(?:tapi|tp)\s+(?:tidak|nggak|gak|ga|tak)\s+(?:bisa\s+|dapat\s+)?(?:kelihatan|terlihat|dilihat|kliatan|keliatan)/i,
    ],
    answer: "Bulu mata",
    explanation: "Bulu mata (atau hidung) berada tepat di depan mata namun tidak terlihat secara langsung oleh mata itu sendiri.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /(?:makin|semakin)\s+diisi\s+(?:makin|semakin|malah)\s+ringan/i,
    ],
    answer: "Balon gas",
    explanation: "Balon gas (diisi gas helium yang lebih ringan dari udara) akan semakin ringan dan terangkat ke atas ketika diisi.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /(?:(?:benda\s+)?apa\s+(?:yang|yg)\s+)?(?:makin|semakin)\s+dicabut\s+(?:makin|semakin|malah)\s+panjang/i,
    ],
    answer: "Celana / Kaos kaki / Tali / Benang",
    explanation: "Tebak-tebakan: celana, kaos kaki, atau benang rajutan yang jika dicabut benangnya akan menjadi semakin panjang.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /(?:benda\s+apa\s+yang|apa\s+yang)\s+punya\s+daun\s+tapi\s+(?:tidak|tanpa|bukan)\s+punya\s+(?:batang|akar)/i,
    ],
    answer: "Buku",
    explanation: "Buku (atau pintu/jendela) memiliki daun (daun buku/daun pintu) tetapi bukan tumbuhan sehingga tidak berakar atau berbatang.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /hewan\s+apa\s+yang\s+bersaudara\??/i,
      /hewan\s+(?:yang\s+)?punya\s+saudara\??/i,
    ],
    answer: "Katak beradik",
    explanation: "Plesetan tebak-tebakan: 'Katak beradik' (plesetan dari kata beradik/katak beradik).",
    classification: "WORDPLAY",
  },
  {
    patterns: [
      /(?:dokter|tabib).*(?:3|tiga)\s+pil.*(?:30|tiga\s+puluh)\s+menit/i,
      /(?:3|tiga)\s+pil.*(?:diminum|meminumnya).*30\s+menit/i,
      /a\s+doctor\s+gives\s+you\s+3\s+pills/i,
    ],
    answer: "60 menit (1 jam)",
    explanation: "Pil pertama diminum di awal (menit 0), pil kedua di menit ke-30, dan pil ketiga di menit ke-60, sehingga pil habis dalam waktu 60 menit atau 1 jam.",
    classification: "TRICK_QUESTION",
  },
  {
    patterns: [
      /(?:makin|semakin)\s+banyak\s+(?:kamu\s+)?mengambil.*(?:makin|semakin)\s+besar/i,
      /makin\s+banyak\s+kamu\s+mengambil\s+darinya.*menjadi\s+makin\s+besar/i,
    ],
    answer: "Lubang (Hole)",
    explanation: "Semakin banyak materi atau tanah yang diambil, lubang tersebut akan menjadi semakin besar.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /selalu\s+berada\s+di\s+depan\s+mata.*tidak\s+pernah\s+bisa\s+dilihat\s+secara\s+langsung/i,
      /di\s+depan\s+matamu\s+tetapi\s+tidak\s+pernah\s+bisa\s+dilihat/i,
    ],
    answer: "Masa depan (The future) / Hidung / Bulu mata",
    explanation: "Masa depan selalu ada di depan kita tetapi tidak dapat dilihat secara langsung.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /jika\s+kamu\s+memilikiku.*ingin\s+membagiku.*tidak\s+memilikiku\s+lagi/i,
      /if\s+you\s+have\s+me.*want\s+to\s+share\s+me/i,
    ],
    answer: "Rahasia (Secret)",
    explanation: "Jika kamu membagikan suatu rahasia kepada orang lain, maka hal tersebut bukan lagi rahasia milikmu sendiri.",
    classification: "RIDDLE",
  },
  {
    patterns: [
      /memiliki\s+ibu\s+jari\s+dan\s+empat\s+jari.*bukan\s+makhluk\s+hidup/i,
      /what\s+has\s+a\s+thumb\s+and\s+four\s+fingers.*not\s+(?:alive|a\s+living\s+being)/i,
    ],
    answer: "Sarung tangan (Glove)",
    explanation: "Sarung tangan memiliki bentuk satu ibu jari dan empat jari, tetapi terbuat dari kain/karet dan bukan makhluk hidup.",
    classification: "RIDDLE",
  },
];

/**
 * Structural markers indicative of riddles or trick questions.
 */
const RIDDLE_STRUCTURAL_SIGNALS = [
  /what\s+has\s+[\w\s]+(?:but|yet)\s+(?:cannot|can't|no)\b/i,
  /what\s+(?:gets|becomes)\s+[\w\s]+as\s+it\s+[\w\s]+/i,
  /apa\s+yang\s+punya\s+[\w\s]+tapi\s+(?:tidak|nggak|bukan)\b/i,
  /semakin\s+[\w\s]+(?:semakin|malah)\s+[\w\s]+/i,
  /\btebak-tebakan\b/i,
  /\btebak\s+siapakah\s+aku\b/i,
  /\bsiapakah\s+aku\b/i,
  /\briddle\s+me\s+this\b/i,
];

/**
 * High-confidence literal factual markers that disqualify a question from being a riddle.
 */
const LITERAL_EXCLUSIONS = [
  /(?:apa|apakah|sebutkan)?\s*ibukota\b/i,
  /(?:siapa|apakah)?\s*penemu\b/i,
  /(?:siapa|apakah)?\s*presiden\b/i,
  /(?:siapa|apakah)?\s*pencipta\b/i,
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
 * Detects whether a question is a riddle, wordplay, trick question, or literal.
 */
export function detectRiddle(question: string): RiddleAnalysis {
  if (!question || typeof question !== "string") {
    return { isRiddle: false, classification: "LITERAL", confidence: 1.0 };
  }

  const clean = question.trim();

  // 1. Literal factual check (Anti-Overclassification Guard)
  for (const exclusion of LITERAL_EXCLUSIONS) {
    if (exclusion.test(clean)) {
      return {
        isRiddle: false,
        classification: "LITERAL",
        confidence: 0.99,
        reason: "Matches explicit literal factual question structure",
      };
    }
  }

  // 2. Known riddles direct match
  for (const item of KNOWN_RIDDLES) {
    for (const pat of item.patterns) {
      if (pat.test(clean)) {
        return {
          isRiddle: true,
          classification: item.classification,
          confidence: 0.98,
          reason: "Matches classic riddle archetype",
          identifiedArchetype: item.answer,
        };
      }
    }
  }

  // 2a. Large shared local riddle, plesetan & logic-trick bank
  const sharedRiddleDetect = solveInstantRiddleBank(clean);
  if (sharedRiddleDetect) {
    return {
      isRiddle: true,
      classification: sharedRiddleDetect.classification,
      confidence: 0.98,
      reason: "Matches shared local riddle & trick bank",
      identifiedArchetype: sharedRiddleDetect.answer,
    };
  }

  // 2b. Transformation riddle check (rotations, glyphs, flips)
  const transRiddle = solveTransformationRiddle(clean);
  if (transRiddle.isTransformation) {
    return {
      isRiddle: true,
      classification: "RIDDLE",
      confidence: 0.99,
      reason: "Transformation / visual glyph riddle detected",
      identifiedArchetype: transRiddle.answer,
    };
  }

  // 3. Structural riddle signals
  for (const sig of RIDDLE_STRUCTURAL_SIGNALS) {
    if (sig.test(clean)) {
      return {
        isRiddle: true,
        classification: "RIDDLE",
        confidence: 0.9,
        reason: "Contains paradoxical or personified riddle structure",
      };
    }
  }

  // 4. Default: Literal
  return {
    isRiddle: false,
    classification: "LITERAL",
    confidence: 0.95,
  };
}

/**
 * Solves known riddles deterministically without LLM roundtrip.
 */
export function solveRiddle(question: string): RiddleResult | null {
  if (!question || typeof question !== "string") return null;
  const clean = question.trim();

  for (const item of KNOWN_RIDDLES) {
    for (const pat of item.patterns) {
      if (pat.test(clean)) {
        return {
          answer: item.answer,
          explanation: item.explanation,
          category: "TEBAK-TEBAKAN",
        };
      }
    }
  }

  // Large shared local riddle, plesetan & logic-trick bank
  const sharedHit = solveInstantRiddleBank(clean);
  if (sharedHit) {
    return {
      answer: sharedHit.answer,
      explanation: sharedHit.explanation,
      category: "TEBAK-TEBAKAN",
    };
  }

  // Transformation riddle solver
  const transRiddle = solveTransformationRiddle(clean);
  if (transRiddle.isTransformation && transRiddle.answer) {
    return {
      answer: transRiddle.answer,
      explanation: transRiddle.explanation || "Teka-teki transformasi visual / angka.",
      category: "TEBAK-TEBAKAN",
    };
  }

  // Orthographic letter riddle solver ("Huruf apa yang ada di tengah-tengah air?", "huruf di tengah kata ...")
  const midLetterMatch = clean.match(/huruf\s+(?:apa\s+)?(?:yang\s+)?(?:ada\s+)?di\s+tengah(?:-tengah)?\s+(?:kata\s+)?([a-zA-Z]+)/i);
  if (midLetterMatch) {
    const word = midLetterMatch[1].trim();
    if (word.length > 0 && !/^(?:kalimat|paragraf|halaman|baris|bait|soal|cerita)$/i.test(word)) {
      const midIdx = Math.floor(word.length / 2);
      const midChar = word[midIdx];
      return {
        answer: `Huruf '${midChar}'`,
        explanation: `Secara ortografis (ejaan kata), huruf di tengah-tengah kata "${word}" adalah huruf '${midChar}'.`,
        category: "TEBAK-TEBAKAN",
      };
    }
  }

  return null;
}
