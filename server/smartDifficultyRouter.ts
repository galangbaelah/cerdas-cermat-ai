/**
 * Smart Difficulty Router & Answer Equivalence Verifier
 * Location: server/smartDifficultyRouter.ts
 *
 * Routes text questions intelligently between:
 * - FAST_SIMPLE: ultra-fast Groq (~0.25s) + silent background DeepSeek V4.1 Flash verification
 * - SMART_COMPLEX: direct DeepSeek V4.1 Flash (~1.4s, 97-100% accuracy) for riddles, traps,
 *   negations, multi-step word problems, complex MCQs, and nuanced Indonesian questions
 */

export type DifficultyTier = "FAST_SIMPLE" | "SMART_COMPLEX";

export interface DifficultyDecision {
  tier: DifficultyTier;
  reason: string;
}

const COMPLEX_NEGATION_REGEX =
  /\b(bukan|bukanlah|kecuali|selain|tidak\s+termasuk|bukan\s+merupakan|yang\s+salah|tidak\s+benar|tidak\s+tergolong)\b/i;

const COMPLEX_LOGIC_OR_STORY_REGEX =
  /\b(menyalip|posisi\s+kedua|bahtera|musa|anak\s+kelima|berlipat\s+ganda|sebuah\s+(?:mobil|kereta|kolam|toko|persegi|segitiga|balok|kubus|tabung|kaleng|bak|akuarium|taman)|kecepatan\s+rata-rata|berapa\s+menit\s+waktu|perbandingan|selisih\s+umur|umur\s+ayah|jika\s+.{4,}(?:maka|berapa|tentukan|nilai)|mengapa|bagaimana\s+proses|jelaskan\s+perbedaan|urutkan\s+dari|presiden\s+kerajaan|manakah\s+pernyataan\s+yang\s+benar|luas|keliling|volume|diskon|bunga|kembalian|rata-rata|median|modus|peluang|persamaan|aljabar)\b|[a-z]\s*[\+\-\*\/]\s*\d+\s*=/i;

const COMPLEX_TRAP_OR_RIDDLE_REGEX =
  /\b(lebih\s+berat|1\s*kg\s+kapas|28\s+hari|tebak|jebakan|logika|teka-teki|berapa\s+sisa\s+lilin|ikan\s+tenggelam|ayam\s+bertelur\s+di\s+perbatasan)\b/i;

const COMPLEX_INDONESIAN_NUANCE_REGEX =
  /\b(perjanjian|konferensi|majas|peribahasa|kalimat\s+efektif|imbuhan|pasal\s+\d+|amandemen|kerajaan\s+(?:majapahit|sriwijaya|mataram|kutai|tarumanegara|singasari|demak)|novel|puisi|sastrawan|juluk\w*|dijuluki|berjuluk|pulau\s+seribu|serambi\s+mek+ah)\b/i;

export function classifyQuestionDifficulty(
  question: string,
  mode: string,
  hasMultipleChoiceOptions: boolean,
  hasImage = false
): DifficultyDecision {
  const clean = (question || "").trim();
  const upperMode = (mode || "AUTO").toUpperCase();

  // 1. Explicit riddle or specialized AI modes -> always route to strongest AI tier
  if (upperMode === "TEBAK-TEBAKAN") {
    return { tier: "SMART_COMPLEX", reason: "Mode TEBAK-TEBAKAN membutuhkan penalaran akurat." };
  }
  if (upperMode === "TEBAK LIRIK") {
    return { tier: "SMART_COMPLEX", reason: "Mode TEBAK LIRIK diarahkan ke AI identifikasi lagu terbaik." };
  }
  if (upperMode === "TEBAK LOGO" || (upperMode === "SOAL GAMBAR" && hasImage)) {
    return { tier: "SMART_COMPLEX", reason: `Mode ${upperMode} diarahkan ke AI dengan prompt khusus.` };
  }

  // 2. Negations ("kecuali", "bukan", "tidak termasuk") -> small models frequently invert these
  if (COMPLEX_NEGATION_REGEX.test(clean)) {
    return { tier: "SMART_COMPLEX", reason: "Soal negasi/pengecualian rawan salah di model kecil." };
  }

  // 3. Riddles, traps, or multi-step word problems -> DeepSeek excels (97-100% vs Groq 72%)
  if (COMPLEX_TRAP_OR_RIDDLE_REGEX.test(clean)) {
    return { tier: "SMART_COMPLEX", reason: "Soal jebakan/logika klasik diarahkan ke DeepSeek." };
  }
  if (
    COMPLEX_LOGIC_OR_STORY_REGEX.test(clean) ||
    /(?:[+\-*×÷/^]|\b(?:ditambah|tambah|dikurangi|kurang|dikali|kali|dibagi|bagi)\b).*(?:[+\-*×÷/^]|\b(?:ditambah|tambah|dikurangi|kurang|dikali|kali|dibagi|bagi)\b)/i.test(clean) ||
    (/\b(?:diberi|dimakan|dibeli|membeli|terjual|diberikan|diambil|disumbangkan|ditabung)\b/i.test(clean) && /\b(?:sisa(?:nya)?|total|jumlah(?:nya)?|berapa)\b/i.test(clean))
  ) {
    return { tier: "SMART_COMPLEX", reason: "Soal cerita/penalaran atau operasi hitung berantai diarahkan ke DeepSeek." };
  }

  // 4. Multiple-choice questions -> DeepSeek handles option matching and traps much better
  if (hasMultipleChoiceOptions || upperMode === "PILIHAN GANDA") {
    return { tier: "SMART_COMPLEX", reason: "Soal pilihan ganda diarahkan ke DeepSeek untuk presisi opsi." };
  }

  // 5. Indonesian-specific cultural/historical/linguistic nuance, constrained superlatives, or year/entity presupposition traps
  if (
    COMPLEX_INDONESIAN_NUANCE_REGEX.test(clean) ||
    (/\b(?:pada\s+tahun\s+berapa|tahun\s+berapa|kapan)\b/i.test(clean) &&
      /\b(?:tahun\s+\d{4}|yang\s+(?:dipatenkan|ditemukan|diciptakan|dibangun|terjadi))\b/i.test(clean)) ||
    /\b(?:terbesar|terkecil|terluas|terpanjang|tertinggi|terdalam|terbanyak|paling\s+(?:besar|kecil|luas|panjang|tinggi))\s+(?:ke-?[2-9]|kedua|ketiga|keempat|kelima|di\s+(?:benua|asia|eropa|afrika|amerika|australia|oseania))\b/i.test(
      clean
    )
  ) {
    return { tier: "SMART_COMPLEX", reason: "Materi khas Indonesia, peringkat bersyarat, atau uji premis tahun/entitas diarahkan ke DeepSeek." };
  }

  // 5b. Explicit multi-item cardinality constraint ("sebutkan 3...", "2 contoh...") -> DeepSeek adheres more reliably to exact item counts
  if (
    !/\bke-?[1-8]\b/i.test(clean) &&
    (/\b(?:sebutkan(?:lah)?|berikan(?:lah)?|tuliskan(?:lah)?|pilih(?:lah)?\s+tepat)\s+(?:nama\s+)?([2-8]|dua|tiga|empat|lima|enam|tujuh|delapan|two|three|four|five)\b/i.test(clean) ||
      /\b([2-8]|dua|tiga|empat|lima)\s+(?:contoh|jenis|macam|hal|bagian|ciri|sifat|manfaat|fungsi|penyebab|dampak|faktor|unsur|komponen|negara|kota|pulau|provinsi|planet|organ|hewan|tumbuhan|tokoh|warna|sila|pilihan|jawaban)\b/i.test(clean))
  ) {
    return { tier: "SMART_COMPLEX", reason: "Pertanyaan dengan batasan jumlah item diarahkan ke DeepSeek untuk presisi kardinalitas." };
  }

  // 5c. Relational multi-hop: the asked attribute belongs to an intermediate entity
  // ("ibu kota provinsi tempat Danau Singkarak berada", "mata uang resmi negara tempat
  // kota Marrakech berada", "di benua mana negara yang beribu kota di Lima").
  // Small fast models frequently answer the intermediate entity or a near-miss
  // ("Padang Panjang" instead of "Padang"), so route these to DeepSeek. Local
  // solvers still run before this router, so graph-covered cases stay instant.
  if (
    /\b(?:ibu\s*kota|ibukota|mata\s+uang|benua|bahasa\s+resmi|presiden|gubernur|wali\s*kota)\b[^?]*\b(?:tempat|berada|terletak|beribu\s*kota)\b/i.test(clean) ||
    /\bdi\s+benua\s+(?:mana|apa)\b/i.test(clean) ||
    /\bbenua\s+(?:mana|apa)\b[^?]*\b(?:negara|kota)\b/i.test(clean)
  ) {
    return { tier: "SMART_COMPLEX", reason: "Soal relasional multi-hop (atribut entitas perantara) diarahkan ke DeepSeek." };
  }

  // 5d. Ranked superlatives ("gunung tertinggi kedua", "negara terluas
  // ketiga", "paling besar kedua"): small models often answer the #1 item
  // and ignore the ordinal. Local solvers still run first, so covered
  // rankings stay instant; only uncovered ones pay for DeepSeek.
  if (
    /\b(?:ter[a-z]+|paling\s+[a-z]+)\s+(?:kedua|ketiga|keempat|kelima|keenam|ketujuh|kedelapan|kesembilan|kesepuluh|ke-?\d+)\b/i.test(clean)
  ) {
    return { tier: "SMART_COMPLEX", reason: "Superlatif berperingkat (kedua/ketiga/...) diarahkan ke DeepSeek agar ordinal tidak terabaikan." };
  }

  // 6. Long prompts (> 165 chars) or dense multi-sentence questions (>= 3 sentences) -> usually nuanced
  const sentenceCount = clean.split(/[.!?]+/).filter((s) => s.trim().length > 3).length;
  if (clean.length > 165 || sentenceCount >= 3) {
    return { tier: "SMART_COMPLEX", reason: "Pertanyaan panjang/multi-kalimat diarahkan ke DeepSeek." };
  }

  // Short direct factual trivia -> Groq ultra-fast (~0.25s) + silent background DeepSeek verify
  return { tier: "FAST_SIMPLE", reason: "Pertanyaan faktual ringkas — jalur kilat Groq + verifikasi latar DeepSeek." };
}

function normalizeForComparison(text: string): string {
  return (text || "")
    .toLowerCase()
    .replace(/\b(posisi|ke-|ke|adalah|yaitu|sebesar|sekitar|dki|provinsi|negara|gunung|sungai|danau|planet|kota|kabupaten|ir\.|drs\.|dr\.|prof\.|h\.|hj\.)\b/gi, " ")
    .replace(/[()[\]{}"'.,:;!?°]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const ORDINAL_EQUIV: Record<string, string> = {
  pertama: "1",
  kesatu: "1",
  kedua: "2",
  ketiga: "3",
  keempat: "4",
  kelima: "5",
  keenam: "6",
  ketujuh: "7",
  kedelapan: "8",
  kesembilan: "9",
  kesepuluh: "10",
  ya: "ya",
  benar: "ya",
  tidak: "tidak",
  salah: "tidak",
};

import { verifyAnswer, checkSafeEntitySynonym } from "./semanticVerifier";

/**
 * Checks whether two short quiz answers are semantically equivalent so background
 * verification does not needlessly flicker the UI when both models agree,
 * while recognizing transliterations/synonyms and rejecting distinct confusable terms.
 */
export function areQuizAnswersEquivalent(
  fastAnswer: string,
  deepSeekAnswer: string,
  question = ""
): boolean {
  const aRaw = (fastAnswer || "").trim();
  const bRaw = (deepSeekAnswer || "").trim();
  if (!aRaw || !bRaw) return false;

  if (aRaw.toLowerCase() === bRaw.toLowerCase()) return true;

  // Guard 1: Distinct confusable pairs must NEVER be treated as equivalent
  const synCheck = checkSafeEntitySynonym(aRaw, bRaw, question);
  if (!synCheck.matches && synCheck.reason?.startsWith("Distinct")) {
    return false;
  }

  // Guard 2: Numeric with unit check: if DeepSeek adds a missing unit ("150" vs "150 km"), prefer DeepSeek (not equivalent)
  const aNumOnly = /^\d+(?:[.,]\d+)?$/.test(aRaw);
  const bHasUnit = /^\d+(?:[.,]\d+)?\s*[a-zA-Z°%²³]+/.test(bRaw);
  if (aNumOnly && bHasUnit) {
    return false;
  }

  const aNorm = normalizeForComparison(aRaw);
  const bNorm = normalizeForComparison(bRaw);
  if (!aNorm || !bNorm) return false;
  if (aNorm === bNorm) return true;

  // Ordinal / boolean canonical match (e.g., "2" vs "Kedua")
  const aCanon = ORDINAL_EQUIV[aNorm] || aNorm;
  const bCanon = ORDINAL_EQUIV[bNorm] || bNorm;
  if (aCanon === bCanon) return true;

  // Multiple-choice letter prefix match ("B. Merkurius" vs "B")
  const aMcq = aRaw.match(/^([A-E])(?:[\.\)\:\-\s]|$)/i);
  const bMcq = bRaw.match(/^([A-E])(?:[\.\)\:\-\s]|$)/i);
  if (aMcq && bMcq) {
    return aMcq[1].toUpperCase() === bMcq[1].toUpperCase();
  }

  // Smart semantic/transliteration/synonym check via semanticVerifier
  if (synCheck.matches) {
    return true;
  }
  const semCheck = verifyAnswer({ question, answer: aRaw, expected: bRaw });
  if (semCheck.equivalent) {
    return true;
  }
  if (semCheck.status === "CONFLICT") {
    return false;
  }

  // Direct substring inclusion ONLY for multi-char identical root expansions when not numeric or distinct
  if (aNorm.length >= 4 && bNorm.length >= 4) {
    if (aNorm.includes(bNorm) || bNorm.includes(aNorm)) {
      const lengthRatio = Math.max(aNorm.length, bNorm.length) / Math.min(aNorm.length, bNorm.length);
      if (lengthRatio <= 2.2) return true;
    }
  }

  return false;
}
