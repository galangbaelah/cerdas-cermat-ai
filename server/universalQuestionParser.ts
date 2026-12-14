/**
 * UNIVERSAL QUESTION PARSER
 * Parses arbitrary natural language queries into UniversalQuestionIR.
 */

import {
  UniversalQuestionIR,
  UniversalIntent,
  UniversalDomain,
  UniversalAnswerType,
  ExpectedAnswerType,
  QuestionConstraints,
  DecompositionStep,
  UniversalTemporalContext,
} from "./types/universalQuestionIR";
import { resolveAllEntities } from "./entityResolver";
import { generateReasoningPlan, determineKnowledgeStrategy, selectAdaptiveStrategy, classifyKnowledgeGap } from "./reasoningPlanner";
import { classifyTemporal } from "./temporalEngine";
import { analyzeAmbiguity } from "./ambiguityEngine";
import { evaluateAnswerability } from "./answerabilityEngine";
import { parseOptionsFromQuestion } from "./quizUtils";
import { isMathQuestion } from "./localMath";
import { isWhApakahQuery } from "./knowledgeEngine";

function cleanString(str: string): string {

  return str
    .toLowerCase()
    .replace(/[?!.,;:()'"`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Detects expected answer type from query framing
 */
export function detectAnswerType(rawQuestion: string): UniversalAnswerType {
  const q = rawQuestion.toLowerCase();

  // If question contains multiple sentences or clauses, check the final target clause first
  const clauses = q.split(/[.?!]/).map((s) => s.trim()).filter(Boolean);
  const targetClause = clauses.length > 1 ? clauses[clauses.length - 1] : q;

  // 1. Boolean check (highest priority if phrasing is directly asking true/false)
  if (/\b(?:betul\s+atau\s+salah|benar\s+atau\s+salah|apakah\s+(?:benar|betul))\b/i.test(q)) {
    return "BOOLEAN";
  }

  // 2. Interrogative target check (testing targetClause first, then whole q).
  // Head target first: in "Bahasa resmi apa ... negara beribu kota Brasilia?"
  // the capital phrase only IDENTIFIES the country; the asked target is the
  // language. Checking CITY first (old order) made the graph traverse to
  // CAPITAL and answer the identifier city (live v1.2.2). Leader/language/
  // currency/continent/island heads must win over the identifier phrase.
  for (const text of [targetClause, q]) {
    if (
      /\b(?:siapa|siapakah)\s+(?:nama\s+)?(?:presiden|wakil\s+presiden|perdana\s+menteri|raja|kaisar|sultan|kepala\s+negara|kepala\s+pemerintahan|pemimpin|gubernur|wali\s+kota|bupati)\b/i.test(text) ||
      /\b(?:presiden|perdana\s+menteri|kepala\s+negara|kepala\s+pemerintahan)\s+(?:negara|dari|di)\b/i.test(text)
    ) {
      return "PERSON";
    }
    if (/\b(?:berbahasa\s+(?:resmi|nasional)|bahasa\s+(?:resmi|nasional|apa)(?:nya)?|bahasanya|bahasa\s+apa\s+yang\s+(?:resmi\s+)?(?:digunakan|dipakai))\b/i.test(text)) {
      return "LANGUAGE";
    }
    if (/\b(?:bermata\s*uang(?:nya)?|mata\s*uang(?:nya)?|valuta)\b/i.test(text)) {
      return "CURRENCY";
    }
    if (/\b(?:benua\s+apa|di\s+benua\s+mana|nama\s+benua|benua\s+tempat|benua\s+dari|benua\s+asal|di\s+benua\s+apa)\b/i.test(text)) {
      return "CONTINENT";
    }
    if (/\b(?:pulau\s+apa|di\s+pulau\s+mana|nama\s+pulau|pulaunya)\b/i.test(text)) {
      return "PLACE";
    }
    // COUNTRY head wins over the capital identifier: "Ibu kota negara mana
    // ... yaitu Kuwait City?" asks for the country, not the city.
    if (
      /\b(?:(?:di\s+)?negara\s+(?:mana|manakah|apa|apakah|asal)|nama\s+negara|negaranya|negara\s+pemilik|negara\s+yang\s+memiliki)\b/i.test(text) ||
      (/\bnegara\s+(?:tempat|lokasi)\b/i.test(text) && !/\bibu\s*kota\s+(?:dari\s+)?negara\s+(?:tempat|lokasi)\b/i.test(text))
    ) {
      return "COUNTRY";
    }
    // CITY only when the capital/city itself is the target, never for the
    // identifier form "beribu kota X" / "negara yang beribu kota X".
    const capitalIsIdentifierOnly =
      /\bberibu\s*kota\b/i.test(text) ||
      /\bnegara\s+yang\s+(?:ber)?ibu\s*kota(?:nya)?\b/i.test(text);
    if (
      !capitalIsIdentifierOnly &&
      /\b(?:ibu\s*kota(?:nya)?|ibukota(?:nya)?|(?:di\s+)?kota(?:\s+atau\s+kabupaten)?\s+(?:mana|manakah|apa|apakah)|kota\s+tempat|nama\s+kota|terletak\s+di\s+kota|berada\s+di\s+kota)\b/i.test(text)
    ) {
      return "CITY";
    }
    if (/\b(?:siapakah|siapa|tokoh|pahlawan|nama\s+presiden|presiden(?:nya)?|kaisar|raja|sultan|pemimpin|navigator|pelaut|penjelajah|perancang|penemu(?:nya)?|ilmuwan|penulis|arsitek|istri(?:nya)?|suami(?:nya)?)\b/i.test(text)) {
      return "PERSON";
    }
    if (/\b(?:provinsi\s+(?:di|manakah|apa)|nama\s+provinsi|di\s+provinsi\s+mana|provinsinya)\b/i.test(text)) {
      return "PROVINCE";
    }
    if (/\b(?:pulau\s+apa|di\s+pulau\s+mana|nama\s+pulau|pulaunya)\b/i.test(text)) {
      return "PLACE";
    }
    if (/\b(?:planet\s+apa|nama\s+planet|planet\s+manakah)\b/i.test(text)) {
      return "PLANET";
    }
    if (/\b(?:satelit\s+apa|nama\s+satelit|satelit\s+manakah|satelit\s+terbesar|satelitnya)\b/i.test(text)) {
      return "SATELLITE";
    }
    if (/\b(?:planet\s+terbesar|planet\s+terkecil|planet\s+terdekat|planet\s+yang\s+memiliki)\b/i.test(text) || (/\b(?:mengitari\s+planet|mengorbit\s+planet|planet\s+tempat)\b/i.test(text) && !/\bsatelit\b/i.test(text))) {
      return "PLANET";
    }
    if (/\bsatelit\s+alami\b/i.test(text) && !/\bplanet\s+apa\b/i.test(text)) {
      return "SATELLITE";
    }
    if (/\b(?:sungai\s+apa|nama\s+sungai|sungai\s+terpanjang|sungai\s+dengan)\b/i.test(text) && !text.includes("panjang sungai") && !text.includes("berapa km")) {
      return "RIVER";
    }
    if (/\b(?:lambang\s+unsur|unsur\s+kimia|tabel\s+periodik|logam\s+utama|unsur\s+apa|unsur\s+logam)\b/i.test(text)) {
      return "ELEMENT";
    }
    if (/\b(?:(?:di\s+)?negara\s+(?:mana|manakah|apa|apakah|asal|tempat|lokasi)|nama\s+negara|negaranya|negara\s+pemilik|negara\s+yang\s+memiliki)\b/i.test(text)) {
      return "COUNTRY";
    }
  }

  // 3. Fallback General Checks
  if (/\b(?:lembaga|organisasi|kerajaan|kesultanan|badan|institusi)\b/i.test(q)) {
    return "ORGANIZATION";
  }
  if (/\b(?:peristiwa|konferensi|perjanjian|perang|revolusi)\b/i.test(q)) {
    return "EVENT";
  }
  if (/\b(?:di\s+mana|dimanakah|dimana|tempat|lokasi)\b/i.test(q)) {
    return "PLACE";
  }
  if (/\b(?:hewan|binatang|fauna)\b/i.test(q)) {
    return "ANIMAL";
  }
  if (/\b(?:benda\s+apa|senjata|alat\s+musik|kain|pakaian|alat|bagian|organ|struktur|jaringan|sel|lapisan)\b/i.test(q)) {
    return "OBJECT";
  }
  if (/\b(?:pilih\s+tepat|sebutkan|berikan\s+(?:\d+|dua|tiga|empat)|daftar)\b/i.test(q)) {
    return "LIST";
  }
  if (
    !/\b(?:bagian|organ|struktur|jaringan|sel|lapisan)\b/i.test(q) &&
    (/\b(?:berapa|berapakah|hitunglah|total|selisih|luas|volume)\b/i.test(q) ||
      (/\bkeliling\b/i.test(q) && !/\b(?:keliling\s+dunia|berkeliling|mengelilingi)\b/i.test(q)) ||
      /\bjumlah\s+(?:dari|total|seluruh|antara)\b/i.test(q))
  ) {
    return "NUMBER";
  }
  // Number-identity: "Apakah bilangan prima genap satu-satunya?" asks WHICH
  // number (answer "2"), not Ya/Tidak — the WH-apakah form with a bilangan/
  // angka head noun + classifying adjective/superlative is NUMBER.
  if (
    /\b(?:bilangan|angka)\b[^?]*\b(?:prima|genap|ganjil|bulat|asli|cacah|satu-satunya|terkecil|terbesar|terendah|tertinggi|pertama|terakhir)\b/i.test(q) ||
    /\b(?:bilangan|angka)\s+(?:apa|apakah|mana|berapakah?)\b/i.test(q)
  ) {
    return "NUMBER";
  }
  if (/\b(?:satuan|satuan\s+internasional|satuan\s+si)\b/i.test(q)) {
    return "UNIT";
  }
  if (/\b(?:tanggal\s+berapa|hari\s+apa|kapan)\b/i.test(q)) {
    return "DATE";
  }
  if (/\b(?:mengapa|kenapa|apa\s+penyebab|faktor\s+penyebab|alasan|bagaimana\s+bisa)\b/i.test(q)) {
    return "EXPLANATION";
  }
  if (/\b(?:tahun\s+berapa|pada\s+tahun\s+berapa)\b/i.test(q)) {
    return "YEAR";
  }
  const hasAlternativeOrChoice =
    /\batau\b/i.test(q.replace(/\b(?:benar\s+atau\s+salah|betul\s+atau\s+salah|ya\s+atau\s+tidak|true\s+or\s+false)\b/gi, ""));
  if (
    (/\b(?:benarkah|betulkah)\b/i.test(q) || (/\bapakah\b/i.test(q) && !isWhApakahQuery(q))) &&
    !hasAlternativeOrChoice
  ) {
    return "BOOLEAN";
  }
  if (/\b(?:apa\s+arti|terjemahan|artinya|dalam\s+bahasa)\b/i.test(q)) {
    return "TRANSLATION";
  }

  return "UNKNOWN";
}

/**
 * Classifies the expected answer type into the Patch #29 taxonomy (17 distinct types)
 * WHO, WHAT, WHEN, WHERE, WHY, HOW, HOW_MANY, YES_NO, COMPARISON, LIST, DEFINITION,
 * CAUSE, EFFECT, PROCESS, EXAMPLE, MATH, MULTIPLE_CHOICE
 */
export function classifyExpectedAnswerType(rawQuestion: string): ExpectedAnswerType {
  const q = (rawQuestion || "").trim().toLowerCase();

  // 1. Multiple choice (A, B, C, D...)
  if (parseOptionsFromQuestion(rawQuestion).size >= 2 || /^[A-E]\.\s+/im.test(rawQuestion)) {
    return "MULTIPLE_CHOICE";
  }

  // 2. Math calculation (must NOT be a boolean question starting with apakah/mungkinkah)
  if (
    !/^(?:apakah|benarkah|betulkah|mungkinkah)\b/i.test(q) &&
    (isMathQuestion(rawQuestion) ||
      /^(?:hitung|berapa\s+hasil|berapa\s+nilai|hasil\s+dari|\d+\s*[\+\-\*\/×÷\^]\s*\d+)/i.test(q))
  ) {
    return "MATH";
  }

  // 3. Comparison
  if (
    /\b(?:mana\s+(?:yang\s+)?(?:lebih|paling)|lebih\s+(?:besar|kecil|tinggi|rendah|cepat|lambat|panjang|pendek|luas|sempit|banyak|sedikit)\s+(?:dari|daripada|atau)|dibandingkan|antara\s+.+\s+dan\s+.+\s+mana)\b/i.test(q)
  ) {
    return "COMPARISON";
  }

  // 4. Boolean / Yes-No (exclude explicit non-boolean "X atau Y?" alternative questions)
  const hasAlternativeOrChoice =
    /\batau\b/i.test(q.replace(/\b(?:benar\s+atau\s+salah|betul\s+atau\s+salah|ya\s+atau\s+tidak|true\s+or\s+false)\b/gi, ""));
  if (
    !hasAlternativeOrChoice &&
    /\b(?:apakah|benarkah|betulkah|benar\s+atau\s+salah|betul\s+atau\s+salah|true\s+or\s+false)\b/i.test(q) &&
    !isWhApakahQuery(q) &&
    !/\b(?:apakah\s+yang|apakah\s+nama|apakah\s+fungsi|apakah\s+tujuan|apakah\s+peran|apakah\s+arti|apakah\s+makna)\b/i.test(q) &&
    !/\b(?:[a-z]+\s+apakah\s+yang)\b/i.test(q) &&
    !/\b(?:kota|hewan|zat|benda|negara|organ|bagian|sel|jaringan|pulau|tokoh|pahlawan|planet|bahasa|mata\s+uang|benua|senyawa|unsur|satuan|gunung|danau|sungai|selat|perjanjian)\s+(?:[a-z]+\s+)?apakah\b/i.test(q) &&
    !/\b(?:apakah\s+(?:nama|ibu\s*kota|ibukota|mata\s*uang|warna|alat|hewan|makanan|judul|lagu|kota|negara|pulau|tokoh|pahlawan|planet|unsur|senyawa|satuan|gunung|bagian|organ|selat|danau|sungai))\b/i.test(q)
  ) {
    return "YES_NO";
  }

  // 5. How many / count / quantity
  if (
    !/\b(?:sebutkan|apa\s+saja|tuliskan|daftarkan|manakah|bagian|organ|alat|struktur|zat|unsur|lapisan)\b/i.test(q) &&
    (/\b(?:berapa|berapakah)\b/i.test(q) || /^(?:hitunglah|hitung)\b/i.test(q)) &&
    !/\b(?:berapa\s+(?:jam|tahun|tanggal|waktu|hari|abad)|kapan)\b/i.test(q)
  ) {
    return "HOW_MANY";
  }

  // 6. Who / person (check before WHEN if question explicitly queries an agent/person)
  if (
    /^(?:siapakah|siapa)\b/i.test(q) ||
    (/\b(?:siapakah|siapa|pencipta|penemu|penulis|pengarang|arsitek|perancang|presiden|sultan|raja|kaisar|ilmuwan|tokoh|pahlawan|nama\s+presiden|menteri|pendiri|navigator|pelaut|penjelajah)\b/i.test(q) &&
      !/\b(?:kapan|tanggal\s+berapa|pada\s+tahun\s+berapa|tahun\s+berapa|hari\s+apa|jam\s+berapa|abad\s+ke\s+berapa)\b/i.test(q))
  ) {
    return "WHO";
  }

  // 7. When / temporal
  if (
    /\b(?:kapan|tanggal\s+berapa|pada\s+tahun\s+berapa|tahun\s+berapa|hari\s+apa|jam\s+berapa|pada\s+abad\s+ke\s+berapa|abad\s+ke\s+berapa|abad\s+berapa)\b/i.test(q)
  ) {
    return "WHEN";
  }

  // 8. Where / spatial
  if (
    /\b(?:di\s+mana|dimana|dimanakah|ke\s+mana|kemana|tempat|lokasi|di\s+kota\s+mana|di\s+negara\s+mana|di\s+benua\s+mana|di\s+provinsi\s+mana|berasal\s+dari\s+mana)\b/i.test(q)
  ) {
    return "WHERE";
  }

  // 9. Why / Cause
  if (
    /\b(?:mengapa|kenapa|apa\s+(?:sebab|penyebab|faktor\s+penyebab)|alasan\s+mengapa|faktor\s+apa\s+yang\s+menyebabkan)\b/i.test(q)
  ) {
    return "WHY";
  }

  // 10. Effect / Consequence
  if (
    /\b(?:apa\s+(?:dampak|akibat|pengaruh|konsekuensi|efek))\b/i.test(q)
  ) {
    return "EFFECT";
  }

  // 11. How / Process
  if (
    /\b(?:bagaimana\s+cara|bagaimana\s+proses|langkah-langkah|tahapan|cara\s+kerja|mekanisme)\b/i.test(q)
  ) {
    return "PROCESS";
  }

  if (/\b(?:bagaimana|bagaimanakah)\b/i.test(q)) {
    return "HOW";
  }

  // 12. Definition
  if (
    /\b(?:apa\s+yang\s+dimaksud\s+dengan|apa\s+definisi\s+dari|definisi|pengertian\s+dari|apa\s+arti\s+dari|apa\s+makna)\b/i.test(q)
  ) {
    return "DEFINITION";
  }

  // 13. Example
  if (
    /\b(?:contoh\s+dari|sebutkan\s+contoh|apa\s+saja\s+contoh|berikan\s+contoh)\b/i.test(q)
  ) {
    return "EXAMPLE";
  }

  // 14. List
  if (
    /\b(?:sebutkan\s+(?:daftar|\d+|semua)|apa\s+saja|tuliskan\s+daftar)\b/i.test(q)
  ) {
    return "LIST";
  }

  // 15. Default WHAT
  return "WHAT";
}

/**
 * Detects domain of the question
 */
export function detectDomain(rawQuestion: string): UniversalDomain {
  const q = rawQuestion.toLowerCase();
  const qWithoutDates = q.replace(/\b\d{4}\/\d{4}\b/g, "").replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, "");

  if (
    /\b(?:sepak\s+bola|piala\s+dunia|olimpiade|maraton|marathon|bulu\s+tangkis|badminton|tenis|basket|nba|liga\s+champions|liga|champions|pencetak\s+gol|top\s*scorer|atlet|klub)\b/i.test(
      q
    )
  ) {
    return "SPORTS";
  }
  if (
    /\b(?:tata\s+surya|planet|satelit|mengorbit|bintang|astronomi|galaksi|matahari|mars|jupiter|venus|merkurius|saturnus|neptunus|uranus|bumi)\b/i.test(
      q
    )
  ) {
    return "ASTRONOMY";
  }
  if (
    /\b(?:negara|ibu\s*kota|ibukota|benua|sungai|danau|pegunungan|gunung|provinsi|samudra|selat|kabupaten|kota)\b/i.test(
      q
    )
  ) {
    return "GEOGRAPHY";
  }
  if (
    /\b(?:penjajahan|kemerdekaan|perang|raja|kaisar|presiden\s+pertama|sejarah|pbb|proklamasi|voc|belanda|jepang|mataram|majapahit|sriwijaya|singasari)\b/i.test(
      q
    )
  ) {
    return "HISTORY";
  }
  if (
    /\b(?:hitung|persen|%|diskon|peluang|dadu|kelereng|lingkaran|diameter|jari-jari|luas|prima|fpb|kpk)\b|%\s*dari|\d+%\s+dari|hasil\s+\d+|\d+\s*[\+\-\*\/]\s*\d+/i.test(
      qWithoutDates
    )
  ) {
    return "MATHEMATICS";
  }
  if (
    /\b(?:jika\s+semua|sebagian|modus\s+ponens|modus\s+tollens|maka|silogisme|kesimpulan|paling\s+tinggi|paling\s+pendek)\b/i.test(
      q
    )
  ) {
    return "LOGIC";
  }
  if (
    /\b(?:teka-teki|apa\s+yang\s+selalu\s+bertambah|makin\s+dikeringkan|makin\s+banyak\s+kamu\s+mengambil|punya\s+leher\s+tapi)\b/i.test(
      q
    )
  ) {
    return "RIDDLE";
  }
  if (
    /\b(?:bahasa|terjemahkan|sinonim|antonim|artinya|arti\s+kata|ejaan|kamus|idiom)\b/i.test(
      q
    )
  ) {
    return "LANGUAGE";
  }
  if (
    /\b(?:fisika|gravitasi|kecepatan|percepatan|gaya|newton|joule|watt|energi|foton|gelombang|kuantum|termodinamika)\b/i.test(
      q
    )
  ) {
    return "PHYSICS";
  }
  if (
    /\b(?:unsur\s+kimia|tabel\s+periodik|atom|molekul|senyawa|asam|basa|larutan|reaksi\s+kimia|hidrogen|oksigen|nitrogen)\b/i.test(
      q
    )
  ) {
    return "CHEMISTRY";
  }
  if (
    /\b(?:fotosintesis|dna|rna|sel|organ|jaringan|mamalia|reptil|amfibi|hewan|binatang|tumbuhan|klorofil|fauna|flora)\b/i.test(
      q
    )
  ) {
    return "BIOLOGY";
  }
  if (
    /\b(?:pemrograman|programming|python|javascript|code|coding|compiler|algoritma|git|fungsi|array|variabel)\b/i.test(
      q
    )
  ) {
    return "PROGRAMMING";
  }
  if (
    /\b(?:komputer|cpu|ram|memori|hardware|software|operating\s+system|os|windows|linux|browser|ip\s+address)\b/i.test(
      q
    )
  ) {
    return "COMPUTER";
  }
  if (
    /\b(?:teknologi|gadget|smartphone|android|ios|internet|ai|artificial\s+intelligence)\b/i.test(
      q
    )
  ) {
    return "TECHNOLOGY";
  }
  if (
    /\b(?:sepak\s+bola|piala\s+dunia|olimpiade|maraton|marathon|bulu\s+tangkis|badminton|tenis|basket|nba|liga\s+champions)\b/i.test(
      q
    )
  ) {
    return "SPORTS";
  }
  if (
    /\b(?:lagu|musik|nada|piano|gitar|biola|komposer|tempo|orkestra|simfoni|indonesia\s+raya|menciptakan\s+lagu)\b/i.test(
      q
    )
  ) {
    return "MUSIC";
  }
  if (
    /\b(?:film|bioskop|aktor|aktris|sutradara|oscar|piala\s+citra|sinema)\b/i.test(
      q
    )
  ) {
    return "FILM";
  }
  if (
    /\b(?:inflasi|pdb|gdp|ekspor|impor|saham|pasar\s+modal|fiskal|moneter|uang|kurs|valuta|perbankan)\b/i.test(
      q
    )
  ) {
    return "ECONOMICS";
  }
  if (
    /\b(?:bisnis|perusahaan|ceo|startup|omzet|laba|investasi|dividen)\b/i.test(
      q
    )
  ) {
    return "BUSINESS";
  }
  if (
    /\b(?:pemilu|pilpres|dpr|mpr|presiden|menteri|kebijakan|partai|demokrasi|politik)\b/i.test(
      q
    )
  ) {
    return "POLITICS";
  }
  if (
    /\b(?:hukum|undang-undang|uu|uud\s+1945|pasal|pengadilan|hakim|jaksa|pidana|perdata|konstitusi)\b/i.test(
      q
    )
  ) {
    return "LAW";
  }
  if (
    /\b(?:sekolah|universitas|kuliah|kurikulum|akreditasi|dosen|guru|siswa|mahasiswa|pendidikan)\b/i.test(
      q
    )
  ) {
    return "EDUCATION";
  }
  if (
    /\b(?:penyakit|obat|vaksin|antibiotik|virus|bakteri|kesehatan|imunitas|vitamin|gizi|darah|jantung)\b/i.test(
      q
    )
  ) {
    return "HEALTH";
  }
  if (
    /\b(?:budaya|tradisi|tari|adat|upacara|kebudayaan|pakaian\s+adat|rumah\s+adat)\b/i.test(
      q
    )
  ) {
    return "CULTURE";
  }
  if (
    /\b(?:sains|ilmu\s+pengetahuan)\b/i.test(
      q
    )
  ) {
    return "SCIENCE";
  }

  return "GENERAL";
}

/**
 * Detects constraints in question
 */
export function extractConstraints(rawQuestion: string): QuestionConstraints {
  const q = rawQuestion.toLowerCase();
  const constraints: QuestionConstraints = {
    negated: /\b(?:bukan|tidak|bukanlah|kecuali|selain)\b/i.test(q),
  };

  // Cardinality
  const cardMatch = q.match(/\b(?:pilih\s+tepat|sebutkan|berikan)\s+(\d+)\b/i);
  if (cardMatch) {
    constraints.cardinality = parseInt(cardMatch[1], 10);
  }

  // Superlative
  if (/\b(?:terbesar|paling\s+besar)\b/i.test(q)) constraints.superlative = "LARGEST";
  else if (/\b(?:terkecil|paling\s+kecil)\b/i.test(q)) constraints.superlative = "SMALLEST";
  else if (/\b(?:tertinggi|paling\s+tinggi)\b/i.test(q)) constraints.superlative = "HIGHEST";
  else if (/\b(?:terendah|paling\s+rendah)\b/i.test(q)) constraints.superlative = "LOWEST";
  else if (/\b(?:pertama|ke-1)\b/i.test(q)) constraints.superlative = "FIRST";
  else if (/\b(?:terakhir)\b/i.test(q)) constraints.superlative = "LAST";
  else if (/\b(?:terdekat|paling\s+dekat)\b/i.test(q)) constraints.superlative = "NEAREST";
  else if (/\b(?:terjauh|paling\s+jauh)\b/i.test(q)) constraints.superlative = "FARTHEST";

  // Comparative
  if (/\b(?:lebih\s+tinggi|lebih\s+besar|lebih\s+berat|lebih\s+cepat|lebih\s+panjang)\b/i.test(q)) {
    constraints.comparative = "MORE_THAN";
  } else if (/\b(?:lebih\s+pendek|lebih\s+kecil|lebih\s+ringan|lebih\s+lambat)\b/i.test(q)) {
    constraints.comparative = "LESS_THAN";
  } else if (/\b(?:sama\s+berat|sama\s+panjang|sama\s+tinggi)\b/i.test(q)) {
    constraints.comparative = "SAME";
  }

  // Geographic constraint
  if (/\b(?:benua\s+)?asia\b/i.test(q)) constraints.geographic = "asia";
  else if (/\b(?:benua\s+)?eropa\b/i.test(q)) constraints.geographic = "eropa";
  else if (/\b(?:benua\s+)?afrika\b/i.test(q)) constraints.geographic = "afrika";
  else if (/\b(?:benua\s+)?amerika\s+utara\b/i.test(q)) constraints.geographic = "amerika_utara";
  else if (/\b(?:benua\s+)?amerika\s+selatan\b/i.test(q)) constraints.geographic = "amerika_selatan";
  else if (/\b(?:benua\s+)?australia\b/i.test(q)) constraints.geographic = "australia";

  // Semantic Attribute Resolution (Patch #27)
  if (/\b(?:kecepatan|berlari|lari|tercepat|paling\s+cepat)\b/.test(q) || (/\b(?:kecepatan)\b/.test(q) && /\b(?:tinggi|tertinggi|paling\s+tinggi)\b/.test(q))) {
    constraints.semanticAttribute = {
      property: "SPEED",
      operator: /\b(?:lambat|terlambat|paling\s+lambat)\b/.test(q) ? "MIN" : "MAX",
      rawTerm: "kecepatan",
    };
  } else if (/\b(?:gunung|puncak|elevasi)\b/.test(q) && /\b(?:tinggi|tertinggi|paling\s+tinggi)\b/.test(q)) {
    constraints.semanticAttribute = {
      property: "ELEVATION",
      operator: "MAX",
      rawTerm: "elevasi/ketinggian gunung",
    };
  } else if (/\b(?:postur|tinggi\s+badan)\b/.test(q) || (/\b(?:hewan|binatang)\b/.test(q) && /\b(?:tertinggi|paling\s+tinggi)\b/.test(q) && !q.includes("kecepatan") && !q.includes("lari"))) {
    constraints.semanticAttribute = {
      property: "HEIGHT",
      operator: "MAX",
      rawTerm: "tinggi badan / postur",
    };
  } else if (/\b(?:luas|wilayah|daratan|terluas|paling\s+luas)\b/.test(q)) {
    constraints.semanticAttribute = {
      property: "AREA",
      operator: "MAX",
      rawTerm: "luas wilayah",
    };
  } else if (/\b(?:sungai|terpanjang|paling\s+panjang)\b/.test(q)) {
    constraints.semanticAttribute = {
      property: "LENGTH",
      operator: "MAX",
      rawTerm: "panjang sungai",
    };
  } else if (/\b(?:dibangun\s+lebih\s+awal|lebih\s+awal|tertua|lebih\s+dulu|lebih\s+dahulu)\b/.test(q)) {
    constraints.semanticAttribute = {
      property: "AGE",
      operator: "MIN",
      rawTerm: "kronologi / tahun pembangunan",
    };
  }

  // Currency property constraint
  if (/\b(?:yen)\b/i.test(q)) {
    constraints.propertyConstraints = { currency: "Yen" };
  } else if (/\b(?:euro)\b/i.test(q)) {
    constraints.propertyConstraints = { currency: "Euro" };
  } else if (/\b(?:rupiah)\b/i.test(q)) {
    constraints.propertyConstraints = { currency: "Rupiah" };
  } else if (/\b(?:dollar|dolar)\b/i.test(q)) {
    constraints.propertyConstraints = { currency: "Dolar" };
  }

  return constraints;
}

/**
 * Builds universal intermediate representation
 */
export function parseUniversalQuestionIR(rawQuestion: string): UniversalQuestionIR {
  const norm = cleanString(rawQuestion);
  const entities = resolveAllEntities(rawQuestion);
  const answerType = detectAnswerType(rawQuestion);
  const domain = detectDomain(rawQuestion);
  const constraints = extractConstraints(rawQuestion);

  // Intent classification
  let intent: UniversalIntent = "FACTUAL";
  if (/\b(?:mengapa|kenapa|apa\s+penyebab|faktor\s+penyebab|bagaimana\s+bisa|jelaskan\s+mengapa)\b/i.test(rawQuestion)) {
    intent = "CAUSAL";
  } else if (domain === "MATHEMATICS") {
    intent = "CALCULATION";
  } else if (domain === "LOGIC") {
    intent = "LOGICAL";
  } else if (domain === "LANGUAGE") {
    intent = "TRANSLATION";
  } else if (constraints.comparative || constraints.superlative) {
    intent = "COMPARISON";
  } else if (entities.length > 0 && (answerType === "CITY" || answerType === "COUNTRY" || answerType === "SATELLITE" || answerType === "PLANET")) {
    intent = "RELATIONAL";
  }

  // Detect relation paths
  const relations: string[] = [];
  if (answerType === "CITY" && /\b(?:ibu\s*kota|ibukota)\b/i.test(norm)) relations.push("CAPITAL");
  if (/\b(?:mata\s*uang)\b/i.test(norm)) relations.push("CURRENCY");
  if (/\b(?:benua)\b/i.test(norm)) relations.push("CONTINENT");
  if (/\b(?:bahasa\s+(?:resmi|nasional)?)\b/i.test(norm)) relations.push("LANGUAGE");
  if (/\b(?:satelit\s+(?:terbesar|alami)?)\b/i.test(norm)) relations.push("LARGEST_SATELLITE");
  if (/\b(?:mengorbit|orbit)\b/i.test(norm)) relations.push("ORBITS");
  if (/\b(?:terletak|berada|lokasi)\b/i.test(norm)) relations.push("LOCATED_IN");

  // Decomposition steps (multi-hop relational planning)
  const decompositionSteps: DecompositionStep[] = [];
  if (entities.length > 0) {
    const root = entities[0];
    if (root.type === "LANDMARK" || root.type === "LAKE" || root.type === "MOUNTAIN" || root.type === "RIVER") {
      decompositionSteps.push({
        step: 1,
        description: `Resolve country containing ${root.name}`,
        sourceEntityId: root.canonicalId,
        relation: "LOCATED_IN",
        expectedTargetType: "COUNTRY",
      });
      if (answerType === "CITY" && (relations.includes("CAPITAL") || /\b(?:ibu\s*kota|ibukota)\b/i.test(norm))) {
        decompositionSteps.push({
          step: 2,
          description: `Resolve capital of country containing ${root.name}`,
          relation: "CAPITAL",
          expectedTargetType: "CITY",
        });
      } else if (relations.includes("CURRENCY") || /\bmata\s*uang\b/i.test(norm)) {
        decompositionSteps.push({
          step: 2,
          description: `Resolve currency of country containing ${root.name}`,
          relation: "CURRENCY",
          expectedTargetType: "TEXT",
        });
      } else if (relations.includes("CONTINENT") || /\bbenua\b/i.test(norm)) {
        decompositionSteps.push({
          step: 2,
          description: `Resolve continent where ${root.name} is located`,
          relation: "CONTINENT",
          expectedTargetType: "PLACE",
        });
      }
    } else if (root.type === "PERSON") {
      if (answerType === "CITY" && (relations.includes("CAPITAL") || /\b(?:ibu\s*kota|ibukota)\b/i.test(norm))) {
        decompositionSteps.push({
          step: 1,
          description: `Resolve country affiliated with ${root.name}`,
          sourceEntityId: root.canonicalId,
          relation: "LOCATED_IN",
          expectedTargetType: "COUNTRY",
        });
        decompositionSteps.push({
          step: 2,
          description: `Resolve capital of country affiliated with ${root.name}`,
          relation: "CAPITAL",
          expectedTargetType: "CITY",
        });
      }
    } else if (root.type === "PLANET" && relations.includes("LARGEST_SATELLITE")) {
      decompositionSteps.push({
        step: 1,
        description: `Resolve largest satellite orbiting ${root.name}`,
        sourceEntityId: root.canonicalId,
        relation: "LARGEST_SATELLITE",
        expectedTargetType: "SATELLITE",
      });
    }
  }

  const attributes: string[] = [];
  if (/\b(?:ibu\s*kota|ibukota)\b/i.test(norm)) attributes.push("ibu kota");
  if (/\b(?:mata\s*uang)\b/i.test(norm)) attributes.push("mata uang");
  if (/\b(?:warna)\b/i.test(norm)) attributes.push("warna");
  if (/\b(?:kecepatan|cepat)\b/i.test(norm)) attributes.push("kecepatan");
  if (/\b(?:tinggi|ketinggian|elevasi)\b/i.test(norm)) attributes.push("tinggi");
  if (/\b(?:luas|wilayah)\b/i.test(norm)) attributes.push("luas wilayah");
  if (/\b(?:jarak)\b/i.test(norm)) attributes.push("jarak");
  if (/\b(?:panjang)\b/i.test(norm)) attributes.push("panjang");
  if (/\b(?:jumlah|populasi)\b/i.test(norm)) attributes.push("jumlah/populasi");
  if (/\b(?:penemu|ditemukan)\b/i.test(norm)) attributes.push("penemu");
  if (/\b(?:pencipta|diciptakan)\b/i.test(norm)) attributes.push("pencipta");
  if (/\b(?:rumus)\b/i.test(norm)) attributes.push("rumus");
  if (/\b(?:satelit)\b/i.test(norm)) attributes.push("satelit");
  if (/\b(?:presiden|raja|pemimpin)\b/i.test(norm)) attributes.push("pemimpin");
  if (/\b(?:simbol|lambang)\b/i.test(norm)) attributes.push("lambang");

  const temporal = classifyTemporal(rawQuestion);
  const temporalContext: UniversalTemporalContext = {
    type: temporal.isFutureUnresolved || temporal.isFutureEstablished
      ? "FUTURE"
      : temporal.isTimeSensitive
      ? "PRESENT"
      : "STATIC",
    isFreshnessSensitive: temporal.isTimeSensitive,
    isFutureUnresolved: temporal.isFutureUnresolved,
  };

  const polarity = constraints.negated ? "NEGATIVE" : "POSITIVE";

  let cardinality: number | "SINGLE" | "MULTIPLE" = "SINGLE";
  if (constraints.cardinality && constraints.cardinality > 1) {
    cardinality = constraints.cardinality;
  } else if (/\b(?:sebutkan|berikan|pilih)\s+(\d+)\b/i.test(norm)) {
    const m = norm.match(/\b(?:sebutkan|berikan|pilih)\s+(\d+)\b/i);
    cardinality = m ? parseInt(m[1], 10) : "MULTIPLE";
  } else if (/\b(?:sebutkan|apa\s+saja|daftar)\b/i.test(norm) && !/\b(?:apa\s+nama|siapa\s+nama)\b/i.test(norm)) {
    cardinality = "MULTIPLE";
  }

  const comparisonTarget =
    constraints.semanticAttribute?.rawTerm ||
    constraints.superlative ||
    constraints.comparative ||
    undefined;

  const ambAnalysis = analyzeAmbiguity(rawQuestion);
  const ambiguity = {
    isAmbiguous: ambAnalysis.status === "AMBIGUOUS" || ambAnalysis.status === "PREMISE_MISMATCH",
    reason: ambAnalysis.reason,
    senses: ambAnalysis.candidates,
  };

  const ansEval = evaluateAnswerability({ question: rawQuestion });
  const answerability = ansEval.status;
  const expectedAnswerType = classifyExpectedAnswerType(rawQuestion);

  const baseIR: UniversalQuestionIR = {
    rawQuestion,
    normalizedQuestion: norm,
    intent,
    domain,
    answerType,
    expectedAnswerType,
    entities,
    attributes,
    relations,
    constraints,
    temporalContext,
    polarity,
    cardinality,
    comparisonTarget,
    ambiguity,
    answerability,
    decompositionSteps,
    confidence: entities.length > 0 ? 0.9 : 0.75,
  };

  baseIR.reasoningPlan = generateReasoningPlan(baseIR);
  baseIR.strategy = determineKnowledgeStrategy(baseIR);

  const adaptiveSel = selectAdaptiveStrategy(baseIR);
  baseIR.adaptiveStrategy = adaptiveSel.strategy;
  baseIR.explanationDepth = adaptiveSel.explanationDepth;
  baseIR.strategySelection = adaptiveSel;

  baseIR.knowledgeGap = classifyKnowledgeGap({
    question: rawQuestion,
    ir: baseIR,
  });

  return baseIR;
}
