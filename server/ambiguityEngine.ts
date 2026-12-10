/**
 * CERDAS CERMAT AI — AMBIGUITY & PREMISE GUARD v2
 * Location: server/ambiguityEngine.ts
 *
 * Deterministic semantic decision layer that:
 * 1. Analyzes queried term, source/target languages, and context
 * 2. Guard against premise mismatches (e.g. queried term missing from quoted sentence)
 * 3. Detects polysemous terms and homonyms lacking disambiguating context
 * 4. Resolves contextual meaning, translation direction, and grammatical role
 * 5. Guarantees 0ms - 5ms deterministic local execution with zero network overhead
 */

import { analyzeConversationalIntent } from "./conversationalIntent";
import { resolveContextualSense, canonicalizeAnswer } from "./constraintReasoning";

export type AmbiguityStatus =
  | "CLEAR"
  | "AMBIGUOUS"
  | "PREMISE_MISMATCH"
  | "INSUFFICIENT_CONTEXT";

export interface AmbiguityAnalysis {
  status: AmbiguityStatus;
  term: string;
  candidates: string[];
  reason: string;
  requiresContext: boolean;
  confidence: number;
  sourceLanguage?: string;
  targetLanguage?: string;
  context?: string;
  resolvedAnswer?: string;
  grammaticalRole?: string;
}

export interface AmbiguityInput {
  question: string;
  context?: string;
  conversationalContext?: string;
  term?: string;
  sourceLanguage?: string;
  targetLanguage?: string;
}

interface SenseDefinition {
  domain: string;
  language: "id" | "en" | "any";
  meaning: string;
  translations?: Record<string, string>;
  grammaticalRole?: string;
  triggers?: RegExp[];
  antonyms?: string[];
}

interface PolysemyEntry {
  term: string;
  languages: Array<"id" | "en">;
  ambiguousWithoutContext: boolean;
  senses: SenseDefinition[];
}

/**
 * Curated Polysemy & Semantic Senses Lexicon
 */
const POLYSEMY_LEXICON: Record<string, PolysemyEntry> = {
  cat: {
    term: "cat",
    languages: ["id", "en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "zat pelapis / pewarna",
        language: "id",
        meaning: "zat cair/kental pelapis dinding, kayu, atau besi untuk memberi warna dan perlindungan",
        translations: { en: "paint", id: "cat" },
        grammaticalRole: "NOUN",
        triggers: [/\b(tembok|dinding|kuas|oles|warna|mengecat|bangunan)\b/i],
      },
      {
        domain: "zoologi",
        language: "en",
        meaning: "hewan mamalia berkaki empat dari famili Felidae (kucing)",
        translations: { id: "kucing", en: "cat" },
        grammaticalRole: "NOUN",
        triggers: [/\b(meow|animal|fur|kitten|pet|feline)\b/i],
      },
    ],
  },
  main: {
    term: "main",
    languages: ["id", "en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "aktivitas permainan",
        language: "id",
        meaning: "bermain atau melakukan perbuatan menyenangkan hati / bersenang-senang",
        translations: { en: "play", id: "bermain" },
        grammaticalRole: "VERB",
        triggers: [/\b(game|bola|anak|lapangan|mainan|bermain)\b/i],
      },
      {
        domain: "primer / pokok",
        language: "en",
        meaning: "yang paling penting, utama, atau nomor satu (chief, principal)",
        translations: { id: "utama", en: "main" },
        grammaticalRole: "ADJECTIVE",
        triggers: [/\b(problem|character|road|idea|cause|reason|entrance|role|theme)\b/i],
      },
    ],
  },
  bisa: {
    term: "bisa",
    languages: ["id"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "kemampuan / izin",
        language: "id",
        meaning: "mampu, dapat, atau cakap melakukan sesuatu",
        translations: { en: "can", id: "mampu / dapat" },
        grammaticalRole: "VERB",
        triggers: [/\b(mampu|dapat|kesanggupan|bisa melakukan|bisa kerja|memainkan|alat\s+musik)\b/i],
      },
      {
        domain: "toksin biologis",
        language: "id",
        meaning: "zat racun yang dikeluarkan oleh binatang (seperti ular, kalajengking)",
        translations: { en: "venom", id: "racun ular" },
        grammaticalRole: "NOUN",
        triggers: [/\b(ular|kobra|racun|gigitan|kalajengking|toksin|venom|mematikan)\b/i],
      },
    ],
  },
  bank: {
    term: "bank",
    languages: ["id", "en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "keuangan",
        language: "id",
        meaning: "badan usaha / lembaga keuangan yang menghimpun dana dan menyalurkannya kepada masyarakat",
        translations: { en: "bank", id: "bank keuangan" },
        grammaticalRole: "NOUN",
        triggers: [/\b(uang|menabung|keuangan|rekening|kredit|finansial|financial|money)\b/i],
      },
      {
        domain: "geografi / perairan",
        language: "en",
        meaning: "tepi sungai, danau, atau tanggul tanah pembatas air (river bank)",
        translations: { id: "tepi sungai", en: "river bank" },
        grammaticalRole: "NOUN",
        triggers: [/\b(river|sungai|danau|air|water|tepian|tanggul|lake)\b/i],
      },
    ],
  },
  jaguar: {
    term: "jaguar",
    languages: ["id", "en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "zoologi",
        language: "any",
        meaning: "spesies kucing besar (Panthera onca) asli benua Amerika",
        translations: { id: "jaguar (hewan)", en: "jaguar (animal)" },
        grammaticalRole: "NOUN",
        triggers: [/\b(hewan|kucing besar|panthera|hutan|amazon|predator|animal)\b/i],
      },
      {
        domain: "otomotif / brand",
        language: "any",
        meaning: "merek mobil mewah asal Inggris (Jaguar Cars)",
        translations: { id: "Jaguar (merek mobil)", en: "Jaguar (car brand)" },
        grammaticalRole: "NOUN",
        triggers: [/\b(mobil|otomotif|kendaraan|brand|merek|car|vehicle)\b/i],
      },
    ],
  },
  light: {
    term: "light",
    languages: ["en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "bobot / berat",
        language: "en",
        meaning: "tidak berat / enteng (lawan kata heavy)",
        translations: { id: "ringan", en: "light" },
        grammaticalRole: "ADJECTIVE",
        antonyms: ["heavy", "berat"],
        triggers: [/\b(heavy|berat|weight|bobot)\b/i],
      },
      {
        domain: "optik / penerangan",
        language: "en",
        meaning: "cahaya atau terang (lawan kata dark)",
        translations: { id: "cahaya", en: "light" },
        grammaticalRole: "NOUN",
        antonyms: ["dark", "gelap"],
        triggers: [/\b(dark|lamp|sun|gelap|cahaya|terang)\b/i],
      },
    ],
  },
  ringan: {
    term: "ringan",
    languages: ["id"],
    ambiguousWithoutContext: false,
    senses: [
      {
        domain: "bobot",
        language: "id",
        meaning: "tidak berat bobotnya (antonym: berat)",
        translations: { en: "light", id: "ringan" },
        grammaticalRole: "ADJECTIVE",
        antonyms: ["berat", "heavy"],
        triggers: [/\b(berat|heavy|bobot|timbangan)\b/i],
      },
    ],
  },
  jam: {
    term: "jam",
    languages: ["id", "en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "penunjuk waktu",
        language: "id",
        meaning: "alat pengukur waktu (arloji, jam dinding)",
        translations: { en: "clock", id: "jam dinding / jam tangan" },
        grammaticalRole: "NOUN",
        triggers: [/\b(dinding|tangan|arloji|jarum|clock|watch)\b/i],
      },
      {
        domain: "durasi waktu",
        language: "id",
        meaning: "satuan waktu 60 menit (hour) atau saat tertentu (time)",
        translations: { en: "hour", id: "jam (durasi)" },
        grammaticalRole: "NOUN",
        triggers: [/\b(berapa|selama|menit|waktu|hour)\b/i],
      },
      {
        domain: "kuliner",
        language: "en",
        meaning: "selai buah kental untuk roti (fruit jam)",
        translations: { id: "selai", en: "jam" },
        grammaticalRole: "NOUN",
        triggers: [/\b(roti|selai|buah|strawberry|bread)\b/i],
      },
    ],
  },
  date: {
    term: "date",
    languages: ["en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "kalender",
        language: "en",
        meaning: "hari dalam bulan / penanggalan kalender",
        translations: { id: "tanggal", en: "date" },
        grammaticalRole: "NOUN",
        triggers: [/\b(calendar|hari|bulan|tahun|kalender)\b/i],
      },
      {
        domain: "botani",
        language: "en",
        meaning: "buah pohon kurma (Phoenix dactylifera)",
        translations: { id: "kurma", en: "date" },
        grammaticalRole: "NOUN",
        triggers: [/\b(fruit|palm|sweet|kurma|pohon)\b/i],
      },
      {
        domain: "kencan / janji temu",
        language: "en",
        meaning: "janji temu romantis dengan pasangan (social appointment)",
        translations: { id: "kencan", en: "date" },
        grammaticalRole: "NOUN",
        triggers: [/\b(kencan|pacar|dinner|romantic|appointment)\b/i],
      },
    ],
  },
  genting: {
    term: "genting",
    languages: ["id"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "bangunan / atap",
        language: "id",
        meaning: "penutup atap rumah dari tanah liat",
        translations: { id: "penutup atap rumah" },
        grammaticalRole: "NOUN",
        triggers: [/\b(atap|rumah|memasang|bocor|genteng|bangunan)\b/i],
      },
      {
        domain: "keadaan / situasi",
        language: "id",
        meaning: "keadaan gawat / kritis / tegang",
        translations: { id: "gawat / kritis / tegang" },
        grammaticalRole: "ADJECTIVE",
        triggers: [/\b(situasi|keamanan|perbatasan|keadaan|kritis|tegang|darurat)\b/i],
      },
    ],
  },
  buku: {
    term: "buku",
    languages: ["id"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "literatur / alat tulis",
        language: "id",
        meaning: "kitab / lembaran kertas yang dijilid untuk menulis atau dibaca",
        translations: { id: "kitab / lembaran kertas yang dijilid untuk menulis" },
        grammaticalRole: "NOUN",
        triggers: [/\b(tulis|menulis|baca|membaca|perpustakaan|membeli|toko|bacaan|halaman|catatan|pelajaran|sekolah|siswa)\b/i],
      },
      {
        domain: "botani / anatomi",
        language: "id",
        meaning: "ruas / tempat pertemuan sendi atau tunas (pada bambu, tebu, jari)",
        translations: { id: "ruas batang bambu" },
        grammaticalRole: "NOUN",
        triggers: [/\b(bambu|tebu|jari|ruas|tunas|batang)\b/i],
      },
    ],
  },
  bunga: {
    term: "bunga",
    languages: ["id"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "ekonomi / perbankan",
        language: "id",
        meaning: "imbalan jasa pinjaman uang / rente / keuntungan tabungan",
        translations: { id: "keuntungan bunga simpanan / imbalan modal" },
        grammaticalRole: "NOUN",
        triggers: [/\b(tabungan|bank|perbankan|uang|keuangan|finansial|rente|persen|%|per\s+tahun|deposito|pinjaman|kredit|rekening)\b/i],
      },
      {
        domain: "botani",
        language: "id",
        meaning: "kembang / bagian tumbuhan yang menjadi bakal buah",
        translations: { id: "kembang / bagian tumbuhan" },
        grammaticalRole: "NOUN",
        triggers: [/\b(kumbang|lebah|nektar|mawar|melati|tumbuhan|tanaman|taman)\b/i],
      },
    ],
  },
  apel: {
    term: "apel",
    languages: ["id"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "militer / kedisiplinan",
        language: "id",
        meaning: "upacara kumpul prajurit / apel pagi",
        translations: { id: "upacara barisan prajurit" },
        grammaticalRole: "NOUN",
        triggers: [/\b(prajurit|upacara|pagi|baris|kumpul|komandan|lapangan)\b/i],
      },
      {
        domain: "botani / buah",
        language: "id",
        meaning: "buah apel yang manis dan segar",
        translations: { id: "buah apel" },
        grammaticalRole: "NOUN",
        triggers: [/\b(memakan|buah|manis|makan|pohon|merah|hijau|segar)\b/i],
      },
    ],
  },
  book: {
    term: "book",
    languages: ["en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "penerbitan / literatur",
        language: "en",
        meaning: "buku bacaan / karya tulis berjilid",
        translations: { id: "buku", en: "book" },
        grammaticalRole: "NOUN",
        triggers: [/\b(read|reading|library|novel|page|pages|cover|author|shelf|heavy|write)\b/i],
      },
      {
        domain: "reservasi / pemesanan",
        language: "en",
        meaning: "memesan atau melakukan reservasi (tiket, kamar, meja)",
        translations: { id: "memesan", en: "book" },
        grammaticalRole: "VERB",
        triggers: [/\b(flight|ticket|hotel|room|table|seat|reservation|trip|plane|booked|booking)\b/i],
      },
    ],
  },
  run: {
    term: "run",
    languages: ["en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "olahraga / gerak tubuh",
        language: "en",
        meaning: "berlari dengan cepat",
        translations: { id: "berlari", en: "run" },
        grammaticalRole: "VERB",
        triggers: [/\b(fast|morning|park|marathon|track|jogging|race|athlete|shoes)\b/i],
      },
      {
        domain: "teknologi / komputasi",
        language: "en",
        meaning: "berjalan atau beroperasi (program, software, server)",
        translations: { id: "berjalan", en: "run" },
        grammaticalRole: "VERB",
        triggers: [/\b(software|program|linux|windows|server|code|system|background|process)\b/i],
      },
    ],
  },
  bark: {
    term: "bark",
    languages: ["en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "suara anjing",
        language: "en",
        meaning: "suara gonggongan anjing",
        translations: { id: "menggonggong", en: "bark" },
        grammaticalRole: "VERB",
        triggers: [/\b(dog|puppy|loudly|started|barking|anjing|gonggong)\b/i],
      },
      {
        domain: "botani / tumbuhan",
        language: "en",
        meaning: "kulit pohon / pepagan pada batang kayu",
        translations: { id: "kulit pohon / pepagan", en: "tree bark" },
        grammaticalRole: "NOUN",
        triggers: [/\b(tree|pohon|batang|biologi|kayu|pepagan|tanaman|botani)\b/i],
      },
    ],
  },
  spring: {
    term: "spring",
    languages: ["en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "musim",
        language: "en",
        meaning: "musim semi",
        translations: { id: "musim semi", en: "spring" },
        grammaticalRole: "NOUN",
        triggers: [/\b(musim|season|empat musim|semi|bunga|flower|bloom)\b/i],
      },
      {
        domain: "hidrologi / perairan",
        language: "en",
        meaning: "mata air / sumber air alami",
        translations: { id: "mata air / sumber air", en: "water spring" },
        grammaticalRole: "NOUN",
        triggers: [/\b(air|water|pegunungan|mountain|mata air|sumber|natural)\b/i],
      },
      {
        domain: "mekanik",
        language: "en",
        meaning: "pegas / per kawat lentur",
        translations: { id: "pegas / per", en: "spring" },
        grammaticalRole: "NOUN",
        triggers: [/\b(pegas|per|kawat|coil|mekanik|suspensi)\b/i],
      },
    ],
  },
  current: {
    term: "current",
    languages: ["en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "fisika / kelistrikan",
        language: "en",
        meaning: "arus listrik",
        translations: { id: "arus listrik", en: "electric current" },
        grammaticalRole: "NOUN",
        triggers: [/\b(electric|electricity|listrik|strong|ampere|volt|aliran)\b/i],
      },
      {
        domain: "waktu / temporal",
        language: "en",
        meaning: "saat ini / terkini",
        translations: { id: "saat ini / terkini", en: "current" },
        grammaticalRole: "ADJECTIVE",
        triggers: [/\b(time|present|now|sekarang|terkini|berita|event)\b/i],
      },
    ],
  },
  fly: {
    term: "fly",
    languages: ["en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "entomologi / serangga",
        language: "en",
        meaning: "lalat",
        translations: { id: "lalat", en: "fly" },
        grammaticalRole: "NOUN",
        triggers: [/\b(noun|kata benda|lalat|serangga|insect)\b/i],
      },
      {
        domain: "gerak / terbang",
        language: "en",
        meaning: "terbang di udara",
        translations: { id: "terbang", en: "fly" },
        grammaticalRole: "VERB",
        triggers: [/\b(verb|kata kerja|terbang|udara|sayap|bird|sky)\b/i],
      },
    ],
  },
  fall: {
    term: "fall",
    languages: ["en"],
    ambiguousWithoutContext: true,
    senses: [
      {
        domain: "musim",
        language: "en",
        meaning: "musim gugur (Autumn)",
        translations: { id: "musim gugur", en: "fall" },
        grammaticalRole: "NOUN",
        triggers: [/\b(musim|season|autumn|amerika|gugur)\b/i],
      },
      {
        domain: "gerak",
        language: "en",
        meaning: "jatuh ke bawah",
        translations: { id: "jatuh / gugur", en: "fall" },
        grammaticalRole: "VERB",
        triggers: [/\b(jatuh|down|drop|runtuh)\b/i],
      },
    ],
  },
};

/**
 * Normalizes text for comparison while preserving apostrophes inside words for contractions
 */
function cleanStr(s?: string): string {
  if (!s) return "";
  return s.trim().toLowerCase().replace(/["“”`]/g, "");
}

/**
 * Extracts context tokens supporting possessives and contractions:
 * e.g. "today's" -> ["today's", "today", "is"]
 * "don't" -> ["don't", "do", "not"]
 * "the software is running on linux" -> ["the", "software", "is", "running", "on", "linux"]
 */
function extractContextTokens(context: string): Set<string> {
  const tokenSet = new Set<string>();
  const norm = context.toLowerCase();

  // Match words with optional single internal apostrophe
  const words = norm.match(/[a-z0-9]+(?:'[a-z]+)?/gi) || [];
  for (const w of words) {
    const cleanW = w.toLowerCase();
    tokenSet.add(cleanW);

    if (cleanW.includes("'")) {
      const parts = cleanW.split("'");
      if (parts[0]) tokenSet.add(parts[0]);
      if (parts[1]) {
        if (parts[1] === "t") tokenSet.add("not");
        else if (parts[1] === "s") tokenSet.add("is");
        else if (parts[1] === "re") tokenSet.add("are");
        else if (parts[1] === "ve") tokenSet.add("have");
        else if (parts[1] === "ll") tokenSet.add("will");
        else if (parts[1] === "d") tokenSet.add("would");
        else if (parts[1] === "m") tokenSet.add("am");
      }
    }
  }

  return tokenSet;
}

/**
 * Check if queried term or its morphological variants exist in context
 * Implements conservative morphological normalization without false character substring matching:
 * - "run" matches "running", "runs", "ran"
 * - "play" matches "playing", "plays", "played"
 * - "paint" matches "painting", "paints", "painted"
 * - "write" matches "writing", "writes", "wrote", "written"
 * - "read" matches "reading", "reads"
 * - "go" matches "going", "goes", "gone"
 * - Indonesian: "cat" matches "mengecat", "dicat"; "main" matches "bermain"; "tulis" matches "menulis"; "baca" matches "membaca"
 * - REJECTS false substrings: "art" does NOT match "partial", "run" does NOT match "rung", "cat" does NOT match "catch"
 */
function termExistsInContext(term: string, context: string): boolean {
  const normTerm = cleanStr(term);
  if (!normTerm || !context) return false;

  const tokens = extractContextTokens(context);

  // 1. Direct exact token match
  if (tokens.has(normTerm)) return true;

  // 2. English token-level morphological check
  const IRREGULAR_LEMMAS: Record<string, string[]> = {
    run: ["running", "runs", "ran"],
    running: ["run", "runs", "ran"],
    write: ["writing", "writes", "wrote", "written"],
    writing: ["write", "writes", "wrote", "written"],
    go: ["going", "goes", "went", "gone"],
    going: ["go", "goes", "went", "gone"],
    read: ["reading", "reads"],
    reading: ["read", "reads"],
  };

  if (IRREGULAR_LEMMAS[normTerm]) {
    for (const form of IRREGULAR_LEMMAS[normTerm]) {
      if (tokens.has(form)) return true;
    }
  }

  for (const tok of tokens) {
    // English regular inflections:
    // tok is term + s/es/ed/ing/ly/er
    if (tok === `${normTerm}s` || tok === `${normTerm}es` || tok === `${normTerm}ed` || tok === `${normTerm}ing`) {
      return true;
    }
    // Doubled consonant + ing/ed (e.g. run -> running, stop -> stopping)
    if (normTerm.length >= 3 && tok === `${normTerm}${normTerm.slice(-1)}ing`) {
      return true;
    }
    if (normTerm.length >= 3 && tok === `${normTerm}${normTerm.slice(-1)}ed`) {
      return true;
    }
    // Trailing 'e' drop + ing (e.g. write -> writing, make -> making)
    if (normTerm.endsWith("e") && tok === `${normTerm.slice(0, -1)}ing`) {
      return true;
    }
    // Reverse lemma: tok is base, normTerm is inflected
    if (normTerm === `${tok}s` || normTerm === `${tok}es` || normTerm === `${tok}ing` || normTerm === `${tok}ed`) {
      return true;
    }

    // Indonesian morphology:
    // prefixes: menge, penge, nge, meng, men, mem, me, ber, di, pe, per, ter, se, ke
    // suffixes: kan, i, an, nya
    const indonesianPrefixes = [
      "menge",
      "penge",
      "nge",
      "meng",
      "men",
      "mem",
      "me",
      "ber",
      "di",
      "pe",
      "per",
      "ter",
      "se",
      "ke",
    ];

    for (const p of indonesianPrefixes) {
      if (
        tok === `${p}${normTerm}` ||
        tok === `${p}${normTerm}kan` ||
        tok === `${p}${normTerm}i` ||
        tok === `${p}${normTerm}an` ||
        tok === `${p}${normTerm}nya`
      ) {
        return true;
      }
    }

    // Indonesian nasal mutations:
    // tulis -> menulis
    if (normTerm.startsWith("t") && tok === `me${normTerm.replace(/^t/, "n")}`) return true;
    if (normTerm.startsWith("t") && tok === `men${normTerm.replace(/^t/, "n")}`) return true;
    // sapu -> menyapu
    if (normTerm.startsWith("s") && tok === `me${normTerm.replace(/^s/, "ny")}`) return true;
    // baca -> membaca
    if (normTerm.startsWith("b") && tok === `mem${normTerm}`) return true;

    // Suffix only: main -> mainan, cat -> catnya
    if (tok === `${normTerm}kan` || tok === `${normTerm}an` || tok === `${normTerm}nya`) {
      return true;
    }
  }

  return false;
}

function isDomainOrLanguageQualifier(rawCtx: string, fullClean: string): boolean {
  const hasExplicitKalimat = /\bkalimat\b/i.test(fullClean);
  return (
    /^(?:konteks|bidang|ilmu|bahasa|kamus|kbbi|pelajaran|studi|istilah|mata\s+pelajaran|dunia)\b/i.test(rawCtx) ||
    (!hasExplicitKalimat &&
      /^(?:indonesia|inggris|jepang|prancis|perancis|jerman|arab|mandarin|cina|korea|spanyol|belanda|rusia|italia|sunda|jawa|latin|yunani|sanskerta|biologi|fisika|kimia|matematika|ekonomi|hukum|sejarah|geografi|sosiologi|komputer|informatika|kedokteran|agama|islam|sains|politik|sastra|musik|seni|olahraga)$/i.test(rawCtx)) ||
    /\b(?:konteks|bidang|bahasa)\b/i.test(fullClean)
  );
}

/**
 * Extracts term, context, and explicit translation direction from human input
 */
function extractQueryComponents(raw: string): {
  term: string;
  context?: string;
  contextConstraint?: string;
  sourceLang?: string;
  targetLang?: string;
  isTranslationQuery: boolean;
  isOpenDefinitionQuery: boolean;
} {
  const clean = raw.trim();

  // 0. Use Conversational Intent first
  const intentAnalysis = analyzeConversationalIntent(clean);

  if (intentAnalysis.intent === "CONTEXT_TRANSLATION_QUERY" && intentAnalysis.term && intentAnalysis.context) {
    const rawCtx = intentAnalysis.context.trim();
    if (isDomainOrLanguageQualifier(rawCtx, clean)) {
      return {
        term: cleanStr(intentAnalysis.term),
        contextConstraint: rawCtx,
        sourceLang: intentAnalysis.sourceLanguage,
        targetLang: intentAnalysis.targetLanguage,
        isTranslationQuery: Boolean(intentAnalysis.targetLanguage),
        isOpenDefinitionQuery: false,
      };
    }
    return {
      term: cleanStr(intentAnalysis.term),
      context: rawCtx,
      sourceLang: intentAnalysis.sourceLanguage,
      targetLang: intentAnalysis.targetLanguage,
      isTranslationQuery: Boolean(intentAnalysis.targetLanguage),
      isOpenDefinitionQuery: false,
    };
  }

  if (intentAnalysis.intent === "DEFINITION_QUERY" && intentAnalysis.term) {
    return {
      term: cleanStr(intentAnalysis.term),
      isTranslationQuery: false,
      isOpenDefinitionQuery: true,
    };
  }

  // 1. Explicit sentence context: Apa/Apakah arti "X" dalam kalimat "Y"? / Apa arti "X" dalam "Y"? / Apa arti X di Y?
  const fullKalimatMatch = clean.match(
    /(?:(?:apa|apakah)\s+(?:arti|makna)\s+(?:kata\s+)?(?:dari\s+)?["'“”‘’`]?([^"'“”‘’`\s]+)["'“”‘’`]?|apa\s+bahasa\s+(?:inggris|indonesia)(?:nya| dari)?\s+["'“”‘’`]?([^"'“”‘’`\s]+)["'“”‘’`]?)\s+(?:dalam|pada|di)\s+(?:kalimat\s+)?[:\s]*["'“”‘’`]?(.+?)(?:["'“”‘’`]?\s*\??$)/i
  );
  if (fullKalimatMatch) {
    const term = fullKalimatMatch[1] || fullKalimatMatch[2];
    const isEn = /bahasa\s+inggris/i.test(clean);
    const isId = /bahasa\s+indonesia/i.test(clean);
    let rawCtx = fullKalimatMatch[3]
      .replace(/^kalimat\s*:\s*/i, "")
      .replace(/^["'“”‘’`]+|["'“”‘’`]+$/g, "")
      .replace(/[?!.]+$/, "")
      .replace(/^["'“”‘’`]+|["'“”‘’`]+$/g, "")
      .trim();

    // If context is a domain/lexical/language constraint (e.g. "bahasa Prancis", "biologi", "konteks musim"),
    // treat it as contextConstraint, NOT as a literal sentence where the queried term must appear!
    if (isDomainOrLanguageQualifier(rawCtx, clean)) {
      return {
        term: cleanStr(term),
        contextConstraint: rawCtx,
        sourceLang: isEn ? "id" : isId ? "en" : undefined,
        targetLang: isEn ? "en" : isId ? "id" : undefined,
        isTranslationQuery: isEn || isId,
        isOpenDefinitionQuery: false,
      };
    }

    return {
      term: cleanStr(term),
      context: rawCtx,
      sourceLang: isEn ? "id" : isId ? "en" : undefined,
      targetLang: isEn ? "en" : isId ? "id" : undefined,
      isTranslationQuery: isEn || isId,
      isOpenDefinitionQuery: false,
    };
  }

  // 1b. Sentence context without outer quotes: e.g. Apa arti 'main' dalam kalimat the main problem
  const sentenceCtxNoQuotes = clean.match(
    /apa\s+(?:arti|makna)\s+(?:kata\s+)?["'“”‘’`]?([^"'“”‘’`\s]+)["'“”‘’`]?\s+(?:dalam|pada|di)\s+(?:kalimat\s+)?([a-zA-Z0-9'\s]+?)(?:\s+jika|\?|$)/i
  );
  if (sentenceCtxNoQuotes) {
    const rawCtx = sentenceCtxNoQuotes[2].trim();
    if (isDomainOrLanguageQualifier(rawCtx, clean)) {
      return {
        term: cleanStr(sentenceCtxNoQuotes[1]),
        contextConstraint: rawCtx,
        isTranslationQuery: false,
        isOpenDefinitionQuery: false,
      };
    }
    return {
      term: cleanStr(sentenceCtxNoQuotes[1]),
      context: rawCtx,
      isTranslationQuery: false,
      isOpenDefinitionQuery: false,
    };
  }

  // 2. Explicit semantic constraint: e.g. "kalau lawannya 'heavy'", "jika maksudnya mampu", "kalau maksudnya racun ular"
  const constraintMatch = clean.match(
    /(?:apa\s+(?:arti|makna)\s+["'“”‘’`]?([^"'“”‘’`\s]+)["'“”‘’`]?|apa\s+bahasa\s+(inggris|indonesia)(?:nya| dari)?\s+["'“”‘’`]?([^"'“”‘’`\s]+)["'“”‘’`]?)\s+(?:kalau|jika)\s+(lawannya|maksudnya)\s+["'“”‘’`]?([^"'“”‘’`?]+)["'“”‘’`]?/i
  );
  if (constraintMatch) {
    const term = constraintMatch[1] || constraintMatch[3];
    const targetLangRaw = constraintMatch[2];
    const targetLang = targetLangRaw?.toLowerCase().includes("inggris")
      ? "en"
      : targetLangRaw?.toLowerCase().includes("indonesia")
      ? "id"
      : undefined;
    const constraintType = constraintMatch[4].toLowerCase();
    const constraintVal = cleanStr(constraintMatch[5]);

    return {
      term: cleanStr(term),
      contextConstraint: `${constraintType}:${constraintVal}`,
      sourceLang: targetLang === "en" ? "id" : targetLang === "id" ? "en" : undefined,
      targetLang,
      isTranslationQuery: !!targetLang,
      isOpenDefinitionQuery: false,
    };
  }

  // 3. Explicit translation direction without context:
  // e.g. "Apa bahasa Inggrisnya 'cat'?" -> source=id, target=en, term=cat
  const idToEnMatch = clean.match(
    /(?:apa\s+)?bahasa\s+inggris(?:nya| dari)?\s+["'“”‘’`]?([^"'“”‘’`?]+?)["'“”‘’`]?\??$/i
  );
  if (idToEnMatch) {
    return {
      term: cleanStr(idToEnMatch[1]),
      sourceLang: "id",
      targetLang: "en",
      isTranslationQuery: true,
      isOpenDefinitionQuery: false,
    };
  }

  // e.g. "Apa bahasa Indonesianya 'cat'?" -> source=en, target=id, term=cat
  const enToIdMatch = clean.match(
    /(?:apa\s+)?bahasa\s+indonesia(?:nya| dari)?\s+["'“”‘’`]?([^"'“”‘’`?]+?)["'“”‘’`]?\??$/i
  );
  if (enToIdMatch) {
    return {
      term: cleanStr(enToIdMatch[1]),
      sourceLang: "en",
      targetLang: "id",
      isTranslationQuery: true,
      isOpenDefinitionQuery: false,
    };
  }

  // 4. Open definition queries:
  // e.g. "Cat itu apa?", "Main itu apa?", "Bank itu apa?", "Jaguar itu apa?"
  const openDefMatch = clean.match(
    /^(?:apa\s+itu|apakah\s+itu|pengertian)\s+["'“”‘’`]?([a-zA-Z]+)["'“”‘’`]?\??$|^["'“”‘’`]?([a-zA-Z]+)["'“”‘’`]?\s+(?:itu|tuh)\s+apa\??$/i
  );
  if (openDefMatch) {
    const term = openDefMatch[1] || openDefMatch[2];
    return {
      term: cleanStr(term),
      isTranslationQuery: false,
      isOpenDefinitionQuery: true,
    };
  }

  // 4b. Bare single-word polyseme query without context (e.g. "bank?", "cat?", "jaguar?")
  const bareSingleMatch = clean.match(/^["'“”‘’`]?([a-zA-Z]+)["'“”‘’`]?[?!.\s]*$/);
  if (bareSingleMatch) {
    const candidateTerm = cleanStr(bareSingleMatch[1]);
    if (POLYSEMY_LEXICON[candidateTerm]?.ambiguousWithoutContext) {
      return {
        term: candidateTerm,
        isTranslationQuery: false,
        isOpenDefinitionQuery: true,
      };
    }
  }

  return {
    term: "",
    isTranslationQuery: false,
    isOpenDefinitionQuery: false,
  };
}

/**
 * Main Deterministic Ambiguity & Premise Analysis Engine
 */
export function analyzeAmbiguity(input: string | AmbiguityInput): AmbiguityAnalysis {
  const rawQuestion = typeof input === "string" ? input : input.question;
  const providedContext = typeof input === "object" ? input.context : undefined;
  const conversationalContext = typeof input === "object" ? input.conversationalContext : undefined;
  const providedTerm = typeof input === "object" ? input.term : undefined;
  const providedSrc = typeof input === "object" ? input.sourceLanguage : undefined;
  const providedTgt = typeof input === "object" ? input.targetLanguage : undefined;

  const parsed = extractQueryComponents(rawQuestion);
  const term = cleanStr(providedTerm || parsed.term);
  const context = providedContext || parsed.context;
  const contextConstraint = parsed.contextConstraint || conversationalContext;
  const sourceLang = providedSrc || parsed.sourceLang;
  const targetLang = providedTgt || parsed.targetLang;

  // If no specific term detected, check standard non-ambiguous status
  if (!term) {
    return {
      status: "CLEAR",
      term: "",
      candidates: [],
      reason: "Standard unambiguous query or no polysemous term detected.",
      requiresContext: false,
      confidence: 100,
    };
  }

  const lexiconEntry = POLYSEMY_LEXICON[term];

  // ==========================================================================
  // RULE 1: PREMISE MISMATCH GUARD
  // When explicit sentence context is provided, queried term MUST exist in it.
  // ==========================================================================
  if (context) {
    const exists = termExistsInContext(term, context);
    if (!exists) {
      return {
        status: "PREMISE_MISMATCH",
        term,
        context,
        candidates: [],
        reason: `Queried term '${term}' was not found in the provided context sentence ("${context}"). Premise mismatch detected.`,
        requiresContext: true,
        confidence: 100,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
      };
    }

    // ========================================================================
    // RULE 2: CONTEXT RESOLUTION (Grammatical & Collocation)
    // Term exists in context; deduce grammatical role and resolve sense.
    // ========================================================================
    if (term === "main") {
      // Check if preceding a noun (adjective: "the main problem", "main road")
      if (/\b(?:the|a|an)\s+main\s+[a-z]+/i.test(context) || /\bmain\s+(?:problem|idea|road|character|reason|theme|entrance)\b/i.test(context)) {
        return {
          status: "CLEAR",
          term: "main",
          candidates: ["utama", "pokok"],
          reason: "Context sentence establishes 'main' as an adjective modifying a noun, meaning 'utama'.",
          requiresContext: false,
          confidence: 100,
          sourceLanguage: "en",
          targetLanguage: "id",
          context,
          resolvedAnswer: "utama",
          grammaticalRole: "ADJECTIVE",
        };
      }
    }

    if (term === "cat") {
      // Indonesian verb context: "sedang mengecat", "cat tembok"
      if (/\b(?:mengecat|tembok|dinding|kuas|pewarna)\b/i.test(context)) {
        return {
          status: "CLEAR",
          term: "cat",
          candidates: ["paint", "to paint"],
          reason: "Context sentence establishes Indonesian verb/noun 'mengecat' or 'cat tembok', meaning 'paint'.",
          requiresContext: false,
          confidence: 100,
          sourceLanguage: "id",
          targetLanguage: "en",
          context,
          resolvedAnswer: "paint",
          grammaticalRole: "VERB",
        };
      }
    }

    // Collocation Sense Matcher for Polysemous words (book, run, train, fly, head, date, light)
    const senseMatch = resolveContextualSense(term, context);
    if (senseMatch.resolved && senseMatch.answer) {
      const canonicalAns = canonicalizeAnswer(senseMatch.answer);
      return {
        status: "CLEAR",
        term,
        candidates: [canonicalAns],
        reason: senseMatch.reason || "Konteks kalimat menentukan makna leksikal kata secara spesifik.",
        requiresContext: false,
        confidence: 98,
        sourceLanguage: "en",
        targetLanguage: "id",
        context,
        resolvedAnswer: canonicalAns,
      };
    }

    // Generic trigger check against lexicon senses
    if (lexiconEntry) {
      for (const sense of lexiconEntry.senses) {
        if (sense.triggers?.some((trig) => trig.test(context))) {
          const trans = targetLang ? sense.translations?.[targetLang] : (sense.translations?.id || sense.meaning);
          const rawAns = trans || sense.meaning;
          const canonicalAns = canonicalizeAnswer(rawAns);
          return {
            status: "CLEAR",
            term,
            candidates: canonicalAns ? [canonicalAns] : [rawAns],
            reason: `Context matched domain '${sense.domain}'.`,
            requiresContext: false,
            confidence: 95,
            sourceLanguage: sense.language === "any" ? sourceLang : sense.language,
            targetLanguage: targetLang || "id",
            context,
            resolvedAnswer: canonicalAns,
            grammaticalRole: sense.grammaticalRole,
          };
        }
      }
    }
  }

  // ==========================================================================
  // RULE 3: EXPLICIT SEMANTIC CONSTRAINT RESOLUTION
  // e.g. "lawannya heavy", "maksudnya mampu", "maksudnya racun ular"
  // ==========================================================================
  if (contextConstraint) {
    const [cType, cVal] = contextConstraint.split(":");

    if (cType === "lawannya" || cType === "antonym") {
      if (term === "light" && (cVal.includes("heavy") || cVal.includes("berat"))) {
        return {
          status: "CLEAR",
          term: "light",
          candidates: ["ringan"],
          reason: "Explicit constraint confirms antonym of 'heavy' is 'ringan' (light).",
          requiresContext: false,
          confidence: 100,
          sourceLanguage: "en",
          targetLanguage: "id",
          resolvedAnswer: "ringan",
          grammaticalRole: "ADJECTIVE",
        };
      }
      if (term === "ringan" && (cVal.includes("berat") || cVal.includes("heavy"))) {
        return {
          status: "CLEAR",
          term: "ringan",
          candidates: ["light"],
          reason: "Explicit constraint confirms antonym of 'berat' is 'light'.",
          requiresContext: false,
          confidence: 100,
          sourceLanguage: "id",
          targetLanguage: "en",
          resolvedAnswer: "light",
          grammaticalRole: "ADJECTIVE",
        };
      }
    }

    if (cType === "maksudnya") {
      if (term === "bisa") {
        if (cVal.includes("mampu") || cVal.includes("dapat") || cVal.includes("able")) {
          return {
            status: "CLEAR",
            term: "bisa",
            candidates: ["can", "able"],
            reason: "Explicit constraint resolves sense to capacity/ability ('can').",
            requiresContext: false,
            confidence: 100,
            sourceLanguage: "id",
            targetLanguage: "en",
            resolvedAnswer: "can",
            grammaticalRole: "VERB",
          };
        }
        if (cVal.includes("racun") || cVal.includes("ular") || cVal.includes("venom")) {
          return {
            status: "CLEAR",
            term: "bisa",
            candidates: ["venom", "poison"],
            reason: "Explicit constraint resolves sense to animal toxin ('venom').",
            requiresContext: false,
            confidence: 100,
            sourceLanguage: "id",
            targetLanguage: "en",
            resolvedAnswer: "venom",
            grammaticalRole: "NOUN",
          };
        }
      }
    }

    // Generic trigger check against lexicon senses using contextConstraint
    if (lexiconEntry) {
      for (const sense of lexiconEntry.senses) {
        if (sense.triggers?.some((trig) => trig.test(contextConstraint))) {
          const trans = targetLang ? sense.translations?.[targetLang] : (sense.translations?.id || sense.meaning);
          const rawAns = trans || sense.meaning;
          const canonicalAns = canonicalizeAnswer(rawAns);
          return {
            status: "CLEAR",
            term,
            candidates: canonicalAns ? [canonicalAns] : [rawAns],
            reason: `Konteks pembatasan '${contextConstraint}' sesuai dengan domain '${sense.domain}'.`,
            requiresContext: false,
            confidence: 98,
            sourceLanguage: sense.language === "any" ? sourceLang : sense.language,
            targetLanguage: targetLang || "id",
            resolvedAnswer: canonicalAns,
            grammaticalRole: sense.grammaticalRole,
          };
        }
      }
    }
  }

  // ==========================================================================
  // RULE 4: TRANSLATION DIRECTION SENSE SELECTION
  // ==========================================================================
  if (parsed.isTranslationQuery && sourceLang && targetLang) {
    // 4a. Direction-dependent unambiguous source terms:
    // "Apa bahasa Inggrisnya cat?" -> source=id, target=en. Indonesian "cat" means "paint".
    if (term === "cat" && sourceLang === "id" && targetLang === "en") {
      return {
        status: "CLEAR",
        term: "cat",
        candidates: ["paint"],
        reason: "Source language is Indonesian: 'cat' means zat pelapis/pewarna (paint).",
        requiresContext: false,
        confidence: 100,
        sourceLanguage: "id",
        targetLanguage: "en",
        resolvedAnswer: "paint",
        grammaticalRole: "NOUN",
      };
    }

    // "Apa bahasa Indonesianya cat?" -> source=en, target=id. English "cat" means "kucing".
    if (term === "cat" && sourceLang === "en" && targetLang === "id") {
      return {
        status: "CLEAR",
        term: "cat",
        candidates: ["kucing"],
        reason: "Source language is English: 'cat' means hewan berbulu (kucing).",
        requiresContext: false,
        confidence: 100,
        sourceLanguage: "en",
        targetLanguage: "id",
        resolvedAnswer: "kucing",
        grammaticalRole: "NOUN",
      };
    }

    // 4b. Direction-dependent Polysemic term lacking context:
    // "Apa bahasa Inggrisnya bisa?" -> In Indonesian, "bisa" has two common senses ("can" vs "venom").
    if (term === "bisa" && sourceLang === "id" && targetLang === "en") {
      return {
        status: "AMBIGUOUS",
        term: "bisa",
        candidates: ["can (mampu/dapat)", "venom/poison (racun ular)"],
        reason: "Indonesian 'bisa' has multiple distinct meanings ('can/able' vs 'venom/poison') without resolving context.",
        requiresContext: true,
        confidence: 95,
        sourceLanguage: "id",
        targetLanguage: "en",
      };
    }

    // "Apa bahasa Indonesianya bank?" -> In English, "bank" has two common senses (financial bank vs river bank).
    if (term === "bank" && sourceLang === "en" && targetLang === "id") {
      return {
        status: "AMBIGUOUS",
        term: "bank",
        candidates: ["bank (lembaga keuangan)", "tepi sungai / tanggul (river bank)"],
        reason: "English 'bank' has multiple distinct meanings (financial institution vs river bank) without resolving context.",
        requiresContext: true,
        confidence: 95,
        sourceLanguage: "en",
        targetLanguage: "id",
      };
    }
  }

  // ==========================================================================
  // RULE 5: OPEN DEFINITION / ISOLATED POLYSEMY WITHOUT CONTEXT
  // Queries like "Cat itu apa?", "Main itu apa?", "Bank itu apa?", "Jaguar itu apa?"
  // ==========================================================================
  if (parsed.isOpenDefinitionQuery && lexiconEntry && lexiconEntry.ambiguousWithoutContext) {
    const candidateDescriptions = lexiconEntry.senses.map(
      (s) => `${s.meaning} (${s.domain})`
    );

    return {
      status: "AMBIGUOUS",
      term,
      candidates: candidateDescriptions,
      reason: `Term '${term}' has multiple distinct meanings across domains or languages and lacks disambiguating context.`,
      requiresContext: true,
      confidence: 95,
    };
  }

  // Default: Clear / Standard
  return {
    status: "CLEAR",
    term,
    candidates: [],
    reason: "Term or question is unambiguous.",
    requiresContext: false,
    confidence: 100,
  };
}
