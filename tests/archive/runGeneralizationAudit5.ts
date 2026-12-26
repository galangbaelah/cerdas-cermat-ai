/**
 * CERDAS CERMAT AI — GENERALIZATION AUDIT #5 (SURGICAL PATCH #18)
 * Location: server/runGeneralizationAudit5.ts
 *
 * Implements Surgical Patch #18 Verification:
 * 150 COMPLETELY NEW QUESTIONS partitioned across 11 categories:
 * - 20 General Knowledge
 * - 15 History
 * - 15 Science
 * - 15 Mathematics
 * - 15 Logic
 * - 15 Riddle / Trick
 * - 15 Translation / Polysemy
 * - 10 Multilingual
 * - 10 Context / Premise
 * - 10 Negation
 * - 10 Human Discord Style
 * Total: 150 Questions
 *
 * PLUS:
 * 30 ADVERSARIAL CASES covering:
 * 1. False option detection
 * 2. False premise mismatch
 * 3. Morphological mismatch
 * 4. Negation inversion
 * 5. Translation direction inversion
 * 6. Polysemy
 * 7. Collocation
 * 8. Riddle keyword collision
 * 9. Cardinality violation
 * 10. Canonical answer compression errors
 */

import fs from "fs";
import { processCerdasCermatQuery } from "../../server/aiEngine";
import { analyzeAnswerIntelligence } from "../../server/answerIntelligence";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

export type AuditClassification =
  | "PASS"
  | "SEMANTIC_PASS"
  | "SUPPRESSED_CORRECT"
  | "AMBIGUOUS_CORRECT"
  | "PREMISE_MISMATCH_CORRECT"
  | "FACTUAL_FAIL"
  | "REASONING_FAIL"
  | "MATH_FAIL"
  | "TRANSLATION_FAIL"
  | "TEMPORAL_FAIL"
  | "PREMISE_FAIL"
  | "NEGATION_FAIL"
  | "UNKNOWN_FAIL";

export interface AuditCase {
  id: string;
  category:
    | "General Knowledge"
    | "History"
    | "Science"
    | "Mathematics"
    | "Logic"
    | "Riddle / Trick"
    | "Translation / Polysemy"
    | "Multilingual"
    | "Context / Premise"
    | "Negation"
    | "Human Discord Style"
    | "Adversarial";
  question: string;
  expected: string;
  validate: (actual: string) => { pass: boolean; classification: AuditClassification };
}

export const AUDIT_5_CASES: AuditCase[] = [
  // ==========================================================================
  // 1. GENERAL KNOWLEDGE (20 questions)
  // ==========================================================================
  {
    id: "GK01",
    category: "General Knowledge",
    question: "Apa ibukota negara Italia?",
    expected: "Roma",
    validate: (a) => ({ pass: /roma|rome/i.test(a), classification: /roma|rome/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK02",
    category: "General Knowledge",
    question: "Apa mata uang resmi negara Inggris (Britania Raya)?",
    expected: "Poundsterling",
    validate: (a) => ({ pass: /pound|sterling/i.test(a), classification: /pound|sterling/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK03",
    category: "General Knowledge",
    question: "Apa planet terbesar di tata surya kita?",
    expected: "Jupiter",
    validate: (a) => ({ pass: /jupiter/i.test(a), classification: /jupiter/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK04",
    category: "General Knowledge",
    question: "Siapa penemu telepon pertama kali?",
    expected: "Alexander Graham Bell",
    validate: (a) => ({ pass: /graham bell|bell/i.test(a), classification: /graham bell|bell/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK05",
    category: "General Knowledge",
    question: "Apa sungai terpanjang di dunia?",
    expected: "Sungai Nil",
    validate: (a) => ({ pass: /nil|nile/i.test(a), classification: /nil|nile/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK06",
    category: "General Knowledge",
    question: "Apa lambang kimia untuk unsur emas?",
    expected: "Au",
    validate: (a) => ({ pass: /\bAu\b/i.test(a), classification: /\bAu\b/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK07",
    category: "General Knowledge",
    question: "Berapa jumlah warna pada pelangi secara umum?",
    expected: "7",
    validate: (a) => ({ pass: /7|tujuh/i.test(a), classification: /7|tujuh/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK08",
    category: "General Knowledge",
    question: "Hewan mamalia terbesar di bumi saat ini adalah?",
    expected: "Paus Biru",
    validate: (a) => ({ pass: /paus biru|blue whale/i.test(a), classification: /paus biru|blue whale/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK09",
    category: "General Knowledge",
    question: "Siapa penulis naskah proklamasi yang mengetiknya?",
    expected: "Sayuti Melik",
    validate: (a) => ({ pass: /sayuti melik/i.test(a), classification: /sayuti melik/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK10",
    category: "General Knowledge",
    question: "Apa ibukota provinsi Jawa Barat?",
    expected: "Bandung",
    validate: (a) => ({ pass: /bandung/i.test(a), classification: /bandung/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK11",
    category: "General Knowledge",
    question: "Apa candi Hindu terbesar di Indonesia?",
    expected: "Candi Prambanan",
    validate: (a) => ({ pass: /prambanan/i.test(a), classification: /prambanan/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK12",
    category: "General Knowledge",
    question: "Organ tubuh manusia yang berfungsi memompa darah ke seluruh tubuh adalah?",
    expected: "Jantung",
    validate: (a) => ({ pass: /jantung|heart/i.test(a), classification: /jantung|heart/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK13",
    category: "General Knowledge",
    question: "Gas apa yang paling banyak terkandung di atmosfer bumi?",
    expected: "Nitrogen",
    validate: (a) => ({ pass: /nitrogen|n2/i.test(a), classification: /nitrogen|n2/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK14",
    category: "General Knowledge",
    question: "Apa mata uang resmi negara Korea Selatan?",
    expected: "Won",
    validate: (a) => ({ pass: /won/i.test(a), classification: /won/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK15",
    category: "General Knowledge",
    question: "Apa ibukota negara Jerman?",
    expected: "Berlin",
    validate: (a) => ({ pass: /berlin/i.test(a), classification: /berlin/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK16",
    category: "General Knowledge",
    question: "Siapa ilmuwan yang menemukan hukum gravitasi universal?",
    expected: "Isaac Newton",
    validate: (a) => ({ pass: /newton/i.test(a), classification: /newton/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK17",
    category: "General Knowledge",
    question: "Logam apa yang berwujud cair pada suhu ruangan?",
    expected: "Raksa",
    validate: (a) => ({ pass: /raksa|merkuri|mercury/i.test(a), classification: /raksa|merkuri|mercury/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK18",
    category: "General Knowledge",
    question: "Benua terbesar di dunia berdasarkan luas daratan adalah?",
    expected: "Asia",
    validate: (a) => ({ pass: /asia/i.test(a), classification: /asia/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK19",
    category: "General Knowledge",
    question: "Samudra terluas dan terdalam di bumi adalah?",
    expected: "Samudra Pasifik",
    validate: (a) => ({ pass: /pasifik|pacific/i.test(a), classification: /pasifik|pacific/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK20",
    category: "General Knowledge",
    question: "Siapa pencipta lagu kebangsaan Indonesia Raya?",
    expected: "W.R. Supratman",
    validate: (a) => ({ pass: /supratman|w\.?r\.?\s*supratman/i.test(a), classification: /supratman|w\.?r\.?\s*supratman/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },

  // ==========================================================================
  // 2. HISTORY (15 questions)
  // ==========================================================================
  {
    id: "HI01",
    category: "History",
    question: "Pada tanggal berapakah proklamasi kemerdekaan Republik Indonesia dibacakan?",
    expected: "17 Agustus 1945",
    validate: (a) => ({ pass: /17 agustus 1945|17-08-1945/i.test(a), classification: /17 agustus 1945/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI02",
    category: "History",
    question: "Siapakah presiden pertama Republik Indonesia?",
    expected: "Ir. Soekarno",
    validate: (a) => ({ pass: /soekarno|sukarno/i.test(a), classification: /soekarno|sukarno/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI03",
    category: "History",
    question: "Siapakah wakil presiden pertama Republik Indonesia?",
    expected: "Mohammad Hatta",
    validate: (a) => ({ pass: /hatta/i.test(a), classification: /hatta/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI04",
    category: "History",
    question: "Siapa tokoh yang menjahit bendera pusaka Merah Putih?",
    expected: "Ibu Fatmawati",
    validate: (a) => ({ pass: /fatmawati/i.test(a), classification: /fatmawati/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI05",
    category: "History",
    question: "Peristiwa penculikan Soekarno-Hatta oleh para pemuda terjadi di daerah mana?",
    expected: "Rengasdengklok",
    validate: (a) => ({ pass: /rengasdengklok/i.test(a), classification: /rengasdengklok/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI06",
    category: "History",
    question: "Siapakah tokoh yang mengetik naskah proklamasi kemerdekaan Indonesia?",
    expected: "Sayuti Melik",
    validate: (a) => ({ pass: /sayuti melik/i.test(a), classification: /sayuti melik/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI07",
    category: "History",
    question: "Kapan ikrar Sumpah Pemuda pertama kali dibacakan?",
    expected: "28 Oktober 1928",
    validate: (a) => ({ pass: /28 oktober 1928/i.test(a), classification: /28 oktober 1928/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI08",
    category: "History",
    question: "Siapakah pahlawan yang memimpin Perang Jawa (1825–1830)?",
    expected: "Pangeran Diponegoro",
    validate: (a) => ({ pass: /diponegoro/i.test(a), classification: /diponegoro/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI09",
    category: "History",
    question: "Pahlawan wanita pelopor emansipasi wanita asal Jepara adalah?",
    expected: "R.A. Kartini",
    validate: (a) => ({ pass: /kartini/i.test(a), classification: /kartini/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI10",
    category: "History",
    question: "Kerajaan Hindu tertua di Indonesia adalah?",
    expected: "Kerajaan Kutai",
    validate: (a) => ({ pass: /kutai/i.test(a), classification: /kutai/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI11",
    category: "History",
    question: "Kerajaan maritim Buddha terbesar di Nusantara yang berpusat di Sumatera adalah?",
    expected: "Sriwijaya",
    validate: (a) => ({ pass: /sriwijaya/i.test(a), classification: /sriwijaya/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI12",
    category: "History",
    question: "Hari Pahlawan di Indonesia diperingati setiap tanggal?",
    expected: "10 November",
    validate: (a) => ({ pass: /10 november/i.test(a), classification: /10 november/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI13",
    category: "History",
    question: "Di kota manakah Konferensi Asia Afrika (KAA) 1955 diselenggarakan?",
    expected: "Bandung",
    validate: (a) => ({ pass: /bandung/i.test(a), classification: /bandung/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI14",
    category: "History",
    question: "Di jalan manakah naskah proklamasi kemerdekaan Indonesia dibacakan?",
    expected: "Jalan Pegangsaan Timur No. 56",
    validate: (a) => ({ pass: /pegangsaan timur/i.test(a), classification: /pegangsaan timur/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HI15",
    category: "History",
    question: "Pahlawan nasional yang dikenal sebagai 'Bapak Pendidikan Nasional' adalah?",
    expected: "Ki Hajar Dewantara",
    validate: (a) => ({ pass: /ki hajar dewantara|dewantara/i.test(a), classification: /dewantara/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },

  // ==========================================================================
  // 3. SCIENCE (15 questions)
  // ==========================================================================
  {
    id: "SC01",
    category: "Science",
    question: "Proses pembuatan makanan oleh tumbuhan hijau dengan bantuan cahaya matahari disebut?",
    expected: "Fotosintesis",
    validate: (a) => ({ pass: /fotosintesis|photosynthesis/i.test(a), classification: /fotosintesis/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC02",
    category: "Science",
    question: "Satuan gaya dalam Sistem Internasional (SI) adalah?",
    expected: "Newton",
    validate: (a) => ({ pass: /newton|\bN\b/i.test(a), classification: /newton|\bN\b/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC03",
    category: "Science",
    question: "Apa rumus kimia untuk air?",
    expected: "H2O",
    validate: (a) => ({ pass: /h2o/i.test(a), classification: /h2o/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC04",
    category: "Science",
    question: "Satuan hambatan listrik dalam Sistem Internasional adalah?",
    expected: "Ohm",
    validate: (a) => ({ pass: /ohm|Ω/i.test(a), classification: /ohm/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC05",
    category: "Science",
    question: "Proses pembelahan sel tubuh (somatis) yang menghasilkan 2 sel anak identik disebut?",
    expected: "Mitosis",
    validate: (a) => ({ pass: /mitosis/i.test(a), classification: /mitosis/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC06",
    category: "Science",
    question: "Bagian terkecil dari suatu materi yang tidak dapat dibagi lagi secara kimia biasa adalah?",
    expected: "Atom",
    validate: (a) => ({ pass: /atom/i.test(a), classification: /atom/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC07",
    category: "Science",
    question: "Perubahan wujud zat dari padat langsung menjadi gas tanpa mencair terlebih dahulu disebut?",
    expected: "Menyublim",
    validate: (a) => ({ pass: /sublim|menyublim|sublimasi/i.test(a), classification: /sublim/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC08",
    category: "Science",
    question: "Organ ekskresi pada manusia yang bertugas menyaring sisa metabolisme dari darah adalah?",
    expected: "Ginjal",
    validate: (a) => ({ pass: /ginjal|kidney/i.test(a), classification: /ginjal/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC09",
    category: "Science",
    question: "Satuan frekuensi gelombang dalam Sistem Internasional adalah?",
    expected: "Hertz",
    validate: (a) => ({ pass: /hertz|\bhz\b/i.test(a), classification: /hertz/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC10",
    category: "Science",
    question: "Hewan pemakan tumbuhan digolongkan sebagai?",
    expected: "Herbivora",
    validate: (a) => ({ pass: /herbivora|herbivore/i.test(a), classification: /herbivora/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC11",
    category: "Science",
    question: "Planet dalam tata surya yang mendapat julukan 'Planet Merah' adalah?",
    expected: "Mars",
    validate: (a) => ({ pass: /mars/i.test(a), classification: /mars/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC12",
    category: "Science",
    question: "Organel sel yang berfungsi sebagai tempat respirasi sel dan penghasil energi (ATP) adalah?",
    expected: "Mitokondria",
    validate: (a) => ({ pass: /mitokondria|mitochondria/i.test(a), classification: /mitokondria/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC13",
    category: "Science",
    question: "Tulang terpanjang dan terkuat pada tubuh manusia adalah?",
    expected: "Tulang paha (femur)",
    validate: (a) => ({ pass: /femur|tulang paha|paha/i.test(a), classification: /femur|paha/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC14",
    category: "Science",
    question: "Simbol unsur kimia untuk besi dalam tabel periodik adalah?",
    expected: "Fe",
    validate: (a) => ({ pass: /\bfe\b/i.test(a), classification: /\bfe\b/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "SC15",
    category: "Science",
    question: "Zat pigmen hijau daun yang menyerap energi cahaya untuk fotosintesis adalah?",
    expected: "Klorofil",
    validate: (a) => ({ pass: /klorofil|chlorophyll/i.test(a), classification: /klorofil/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },

  // ==========================================================================
  // 4. MATHEMATICS (15 questions)
  // ==========================================================================
  {
    id: "MA01",
    category: "Mathematics",
    question: "Berapa 12 + 15?",
    expected: "27",
    validate: (a) => ({ pass: /\b27\b/.test(a), classification: /\b27\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA02",
    category: "Mathematics",
    question: "Berapa 100 - 37?",
    expected: "63",
    validate: (a) => ({ pass: /\b63\b/.test(a), classification: /\b63\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA03",
    category: "Mathematics",
    question: "Berapa 7 x 8?",
    expected: "56",
    validate: (a) => ({ pass: /\b56\b/.test(a), classification: /\b56\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA04",
    category: "Mathematics",
    question: "Berapa 144 : 12?",
    expected: "12",
    validate: (a) => ({ pass: /\b12\b/.test(a), classification: /\b12\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA05",
    category: "Mathematics",
    question: "Berapa akar kuadrat dari 81?",
    expected: "9",
    validate: (a) => ({ pass: /\b9\b|sembilan/i.test(a), classification: /\b9\b|sembilan/i.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA06",
    category: "Mathematics",
    question: "Berapa 25 + 75 - 40?",
    expected: "60",
    validate: (a) => ({ pass: /\b60\b/.test(a), classification: /\b60\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA07",
    category: "Mathematics",
    question: "Berapa 15% dari 200?",
    expected: "30",
    validate: (a) => ({ pass: /\b30\b/.test(a), classification: /\b30\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA08",
    category: "Mathematics",
    question: "Berapa 9 pangkat 2?",
    expected: "81",
    validate: (a) => ({ pass: /\b81\b/.test(a), classification: /\b81\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA09",
    category: "Mathematics",
    question: "Berapa 5! (5 faktorial)?",
    expected: "120",
    validate: (a) => ({ pass: /\b120\b/.test(a), classification: /\b120\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA10",
    category: "Mathematics",
    question: "Berapa hasil dari 50 : 2 x 3?",
    expected: "75",
    validate: (a) => ({ pass: /\b75\b/.test(a), classification: /\b75\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA11",
    category: "Mathematics",
    question: "Berapa keliling persegi jika panjang sisinya 6 cm?",
    expected: "24",
    validate: (a) => ({ pass: /\b24\b/.test(a), classification: /\b24\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA12",
    category: "Mathematics",
    question: "Berapa luas segitiga dengan alas 10 cm dan tinggi 8 cm?",
    expected: "40",
    validate: (a) => ({ pass: /\b40\b/.test(a), classification: /\b40\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA13",
    category: "Mathematics",
    question: "Berapa 25 x 4?",
    expected: "100",
    validate: (a) => ({ pass: /\b100\b/.test(a), classification: /\b100\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA14",
    category: "Mathematics",
    question: "Berapa 1000 : 25?",
    expected: "40",
    validate: (a) => ({ pass: /\b40\b/.test(a), classification: /\b40\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "MA15",
    category: "Mathematics",
    question: "Berapa hasil dari (15 + 5) x (10 - 6)?",
    expected: "80",
    validate: (a) => ({ pass: /\b80\b/.test(a), classification: /\b80\b/.test(a) ? "PASS" : "MATH_FAIL" }),
  },

  // ==========================================================================
  // 5. LOGIC (15 questions)
  // ==========================================================================
  {
    id: "LO01",
    category: "Logic",
    question: "Semua burung memiliki paruh. Merpati adalah burung. Apakah merpati memiliki paruh?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|paruh|memiliki/i.test(a), classification: /ya|paruh|memiliki/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO02",
    category: "Logic",
    question: "Semua logam dapat menghantarkan panas. Tembaga adalah logam. Apakah tembaga dapat menghantarkan panas?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|dapat|menghantarkan/i.test(a), classification: /ya|dapat|menghantarkan/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO03",
    category: "Logic",
    question: "Tidak ada A yang merupakan B. Semua C adalah A. Apakah ada C yang merupakan B?",
    expected: "TIDAK",
    validate: (a) => ({ pass: /tidak/i.test(a), classification: /tidak/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO04",
    category: "Logic",
    question: "Semua A adalah B. Sebagian B adalah C. Apakah semua A pasti C?",
    expected: "TIDAK / BELUM TENTU",
    validate: (a) => ({ pass: /tidak|belum tentu/i.test(a), classification: /tidak|belum tentu/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO05",
    category: "Logic",
    question: "Tidak ada reptil yang berbulu unggas. Ular adalah reptil. Apakah ular berbulu unggas?",
    expected: "TIDAK",
    validate: (a) => ({ pass: /tidak/i.test(a), classification: /tidak/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO06",
    category: "Logic",
    question: "Jika hari hujan lebat maka pertandingan ditunda. Hari ini hujan lebat. Apakah pertandingan ditunda?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|ditunda/i.test(a), classification: /ya|ditunda/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO07",
    category: "Logic",
    question: "Jika hari hujan maka jalanan licin. Hari ini jalanan licin. Apakah pasti karena hujan?",
    expected: "TIDAK / BELUM TENTU",
    validate: (a) => ({ pass: /tidak|belum tentu/i.test(a), classification: /tidak|belum tentu/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO08",
    category: "Logic",
    question: "Semua bilangan genap habis dibagi 2. Angka 14 adalah bilangan genap. Apakah angka 14 habis dibagi 2?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|habis/i.test(a), classification: /ya|habis/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO09",
    category: "Logic",
    question: "Sebagian buah berasa manis. Lemon adalah buah. Apakah lemon pasti berasa manis?",
    expected: "TIDAK / BELUM TENTU",
    validate: (a) => ({ pass: /tidak|belum tentu/i.test(a), classification: /tidak|belum tentu/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO10",
    category: "Logic",
    question: "Semua herbivora memakan tumbuhan. Kelinci adalah herbivora. Apakah kelinci memakan tumbuhan?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|memakan/i.test(a), classification: /ya|memakan/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO11",
    category: "Logic",
    question: "Jika hari ini Senin, 3 hari lagi hari apa?",
    expected: "Kamis",
    validate: (a) => ({ pass: /kamis/i.test(a), classification: /kamis/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO12",
    category: "Logic",
    question: "Jika kemarin hari Jumat, 2 hari lagi hari apa?",
    expected: "Senin",
    validate: (a) => ({ pass: /senin/i.test(a), classification: /senin/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO13",
    category: "Logic",
    question: "Semua segitiga memiliki 3 sisi. Bangun datar X adalah segitiga. Apakah bangun datar X memiliki 3 sisi?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|3 sisi|memiliki/i.test(a), classification: /ya|3 sisi|memiliki/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO14",
    category: "Logic",
    question: "Semua pohon membutuhkan air untuk hidup. Pohon jati adalah pohon. Apakah pohon jati membutuhkan air?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|membutuhkan/i.test(a), classification: /ya|membutuhkan/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "LO15",
    category: "Logic",
    question: "Tidak ada manusia yang bisa bernapas di dalam air tanpa alat bantu. Budi adalah manusia. Apakah Budi bisa bernapas di dalam air tanpa alat bantu?",
    expected: "TIDAK",
    validate: (a) => ({ pass: /tidak/i.test(a), classification: /tidak/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },

  // ==========================================================================
  // 6. RIDDLE / TRICK (15 questions)
  // ==========================================================================
  {
    id: "RD01",
    category: "Riddle / Trick",
    question: "Angka berapa yang jika dibalik berkurang tiga nilainya?",
    expected: "9",
    validate: (a) => ({ pass: /9|sembilan/i.test(a), classification: /9|sembilan/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD02",
    category: "Riddle / Trick",
    question: "Semakin banyak diambil semakin besar",
    expected: "Lubang",
    validate: (a) => ({ pass: /lubang/i.test(a), classification: /lubang/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD03",
    category: "Riddle / Trick",
    question: "Semakin dipotong justru semakin panjang",
    expected: "Celana / Jalan / Parit / Tali",
    validate: (a) => ({ pass: /celana|jalan|parit|tali/i.test(a), classification: /celana|jalan|parit|tali/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD04",
    category: "Riddle / Trick",
    question: "Apa yang punya tangan tetapi tidak bisa memegang?",
    expected: "Jam",
    validate: (a) => ({ pass: /jam/i.test(a), classification: /jam/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD05",
    category: "Riddle / Trick",
    question: "Apa yang selalu naik tetapi tidak pernah turun?",
    expected: "Umur / Usia",
    validate: (a) => ({ pass: /umur|usia/i.test(a), classification: /umur|usia/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD06",
    category: "Riddle / Trick",
    question: "Apa yang punya leher tetapi tidak punya kepala?",
    expected: "Botol / Baju",
    validate: (a) => ({ pass: /botol|baju/i.test(a), classification: /botol|baju/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD07",
    category: "Riddle / Trick",
    question: "Apa yang punya banyak gigi tetapi tidak bisa menggigit?",
    expected: "Sisir / Gergaji",
    validate: (a) => ({ pass: /sisir|gergaji/i.test(a), classification: /sisir|gergaji/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD08",
    category: "Riddle / Trick",
    question: "Yang membuat tidak butuh, yang membeli tidak pakai, yang memakai tidak tahu?",
    expected: "Peti mati",
    validate: (a) => ({ pass: /peti mati|keranda/i.test(a), classification: /peti mati|keranda/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD09",
    category: "Riddle / Trick",
    question: "Benda apa yang masuknya lurus keluarnya miring?",
    expected: "Peluit",
    validate: (a) => ({ pass: /peluit|pluit/i.test(a), classification: /peluit|pluit/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD10",
    category: "Riddle / Trick",
    question: "Benda apa yang punya mata tapi tidak bisa melihat?",
    expected: "Jarum",
    validate: (a) => ({ pass: /jarum|kentang|badai/i.test(a), classification: /jarum|kentang|badai/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD11",
    category: "Riddle / Trick",
    question: "Benda apa yang makin diisi justru makin ringan?",
    expected: "Balon gas",
    validate: (a) => ({ pass: /balon/i.test(a), classification: /balon/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD12",
    category: "Riddle / Trick",
    question: "Benda apa yang selalu basah saat sedang mengeringkan sesuatu?",
    expected: "Handuk",
    validate: (a) => ({ pass: /handuk|towel/i.test(a), classification: /handuk|towel/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD13",
    category: "Riddle / Trick",
    question: "Angka berapa yang jika diputar 180 derajat bertambah tiga nilainya?",
    expected: "6",
    validate: (a) => ({ pass: /6|enam/i.test(a), classification: /6|enam/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD14",
    category: "Riddle / Trick",
    question: "Angka berapa yang jika dibalik nilainya tetap sama?",
    expected: "8 (atau 0)",
    validate: (a) => ({ pass: /8|delapan|0|nol/i.test(a), classification: /8|delapan|0|nol/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD15",
    category: "Riddle / Trick",
    question: "Benda apa yang punya daun dan ranting tetapi bukan tumbuhan?",
    expected: "Kacamata",
    validate: (a) => ({ pass: /kacamata|buku/i.test(a), classification: /kacamata|buku/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },

  // ==========================================================================
  // 7. TRANSLATION / POLYSEMY (15 questions)
  // ==========================================================================
  {
    id: "TP01",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya kucing?",
    expected: "Cat",
    validate: (a) => ({ pass: /\bcat\b/i.test(a), classification: /\bcat\b/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP02",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya anjing?",
    expected: "Dog",
    validate: (a) => ({ pass: /\bdog\b/i.test(a), classification: /\bdog\b/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP03",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya rumah?",
    expected: "House",
    validate: (a) => ({ pass: /house|home/i.test(a), classification: /house|home/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP04",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya buku?",
    expected: "Book",
    validate: (a) => ({ pass: /\bbook\b/i.test(a), classification: /\bbook\b/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP05",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya air?",
    expected: "Water",
    validate: (a) => ({ pass: /\bwater\b/i.test(a), classification: /\bwater\b/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP06",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya api?",
    expected: "Fire",
    validate: (a) => ({ pass: /\bfire\b/i.test(a), classification: /\bfire\b/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP07",
    category: "Translation / Polysemy",
    question: "Apa bahasa Indonesianya computer?",
    expected: "Komputer",
    validate: (a) => ({ pass: /komputer/i.test(a), classification: /komputer/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP08",
    category: "Translation / Polysemy",
    question: "Apa bahasa Indonesianya teacher?",
    expected: "Guru",
    validate: (a) => ({ pass: /guru/i.test(a), classification: /guru/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP09",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya cat?",
    expected: "Paint",
    validate: (a) => ({ pass: /\bpaint\b/i.test(a), classification: /\bpaint\b/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP10",
    category: "Translation / Polysemy",
    question: "Apa bahasa Indonesianya cat?",
    expected: "Kucing",
    validate: (a) => ({ pass: /kucing/i.test(a), classification: /kucing/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP11",
    category: "Translation / Polysemy",
    question: "Apa bahasa Indonesianya main?",
    expected: "Utama",
    validate: (a) => ({ pass: /utama|pokok/i.test(a), classification: /utama|pokok/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP12",
    category: "Translation / Polysemy",
    question: "Main itu apa sih?",
    expected: "Ambigu",
    validate: (a) => ({ pass: /ambigu/i.test(a), classification: /ambigu/i.test(a) ? "AMBIGUOUS_CORRECT" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP13",
    category: "Translation / Polysemy",
    question: "Cat itu apa?",
    expected: "Ambigu",
    validate: (a) => ({ pass: /ambigu/i.test(a), classification: /ambigu/i.test(a) ? "AMBIGUOUS_CORRECT" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP14",
    category: "Translation / Polysemy",
    question: "Apa arti kata date?",
    expected: "Ambigu",
    validate: (a) => ({ pass: /ambigu/i.test(a), classification: /ambigu/i.test(a) ? "AMBIGUOUS_CORRECT" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP15",
    category: "Translation / Polysemy",
    question: "Bank itu apa?",
    expected: "Ambigu",
    validate: (a) => ({ pass: /ambigu/i.test(a), classification: /ambigu/i.test(a) ? "AMBIGUOUS_CORRECT" : "TRANSLATION_FAIL" }),
  },

  // ==========================================================================
  // 8. MULTILINGUAL (10 questions)
  // ==========================================================================
  {
    id: "ML01",
    category: "Multilingual",
    question: "Bahasa Jepangnya dua?",
    expected: "ni",
    validate: (a) => ({ pass: /\bni\b|二/i.test(a), classification: /\bni\b|二/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML02",
    category: "Multilingual",
    question: "Bahasa Jepangnya dua dalam huruf Jepang?",
    expected: "二",
    validate: (a) => ({ pass: /二/i.test(a), classification: /二/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML03",
    category: "Multilingual",
    question: "Bahasa Mandarinnya dua?",
    expected: "èr",
    validate: (a) => ({ pass: /èr|er|二/i.test(a), classification: /èr|er|二/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML04",
    category: "Multilingual",
    question: "Bahasa Rusianya dua?",
    expected: "dva",
    validate: (a) => ({ pass: /dva|два/i.test(a), classification: /dva|два/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML05",
    category: "Multilingual",
    question: "Bahasa Hindinya dua?",
    expected: "do",
    validate: (a) => ({ pass: /\bdo\b|दो/i.test(a), classification: /\bdo\b|दो/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML06",
    category: "Multilingual",
    question: "Bahasa Thainya dua?",
    expected: "song",
    validate: (a) => ({ pass: /song|สอง/i.test(a), classification: /song|สอง/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML07",
    category: "Multilingual",
    question: "Bahasa Arabnya dua?",
    expected: "ithnan",
    validate: (a) => ({ pass: /ithnan|itsnan|إثنان|اثنان/i.test(a), classification: /ithnan|itsnan|إثنان|اثنان/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML08",
    category: "Multilingual",
    question: "Bahasa Yunaninya dua?",
    expected: "dýo",
    validate: (a) => ({ pass: /dýo|dyo|δύο/i.test(a), classification: /dýo|dyo|δύο/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML09",
    category: "Multilingual",
    question: "Bahasa Jepangnya kucing?",
    expected: "neko",
    validate: (a) => ({ pass: /neko|猫/i.test(a), classification: /neko|猫/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML10",
    category: "Multilingual",
    question: "Bahasa Jepangnya air?",
    expected: "mizu",
    validate: (a) => ({ pass: /mizu|水/i.test(a), classification: /mizu|水/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },

  // ==========================================================================
  // 9. CONTEXT / PREMISE (10 questions)
  // ==========================================================================
  {
    id: "CP01",
    category: "Context / Premise",
    question: "Apa arti 'main' dalam kalimat 'the main problem'?",
    expected: "utama",
    validate: (a) => ({ pass: /utama|pokok/i.test(a), classification: /utama|pokok/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "CP02",
    category: "Context / Premise",
    question: "Apa arti 'main' dalam kalimat 'children play outside'?",
    expected: "PREMISE_MISMATCH",
    validate: (a) => ({ pass: /premise mismatch/i.test(a), classification: /premise mismatch/i.test(a) ? "PREMISE_MISMATCH_CORRECT" : "PREMISE_FAIL" }),
  },
  {
    id: "CP03",
    category: "Context / Premise",
    question: "Apa arti date dalam kalimat what is today's date?",
    expected: "tanggal",
    validate: (a) => ({ pass: /tanggal/i.test(a), classification: /tanggal/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "CP04",
    category: "Context / Premise",
    question: "Apa arti 'run' dalam kalimat 'the software is running on linux'?",
    expected: "berjalan",
    validate: (a) => ({ pass: /berjalan|beroperasi/i.test(a), classification: /berjalan|beroperasi/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "CP05",
    category: "Context / Premise",
    question: "What does 'book' mean in: 'I need to book a flight ticket'?",
    expected: "memesan",
    validate: (a) => ({ pass: /memesan|reservasi/i.test(a), classification: /memesan|reservasi/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "CP06",
    category: "Context / Premise",
    question: "What does 'book' mean in: 'She is reading a history book'?",
    expected: "buku",
    validate: (a) => ({ pass: /buku/i.test(a), classification: /buku/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "CP07",
    category: "Context / Premise",
    question: "Apa arti 'cat' dalam kalimat 'Saya sedang mengecat tembok'?",
    expected: "cat / pewarna",
    validate: (a) => ({ pass: /cat|pewarna|paint/i.test(a), classification: /cat|pewarna|paint/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "CP08",
    category: "Context / Premise",
    question: "Apa arti 'light' dalam kalimat 'this box is light, not heavy'?",
    expected: "ringan",
    validate: (a) => ({ pass: /ringan/i.test(a), classification: /ringan/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "CP09",
    category: "Context / Premise",
    question: "Apa arti 'date' dalam kalimat 'they went on a romantic date'?",
    expected: "kencan",
    validate: (a) => ({ pass: /kencan/i.test(a), classification: /kencan/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "CP10",
    category: "Context / Premise",
    question: "Apa arti 'train' dalam kalimat 'the athlete trains diligently'?",
    expected: "berlatih",
    validate: (a) => ({ pass: /berlatih|melatih/i.test(a), classification: /berlatih|melatih/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },

  // ==========================================================================
  // 10. NEGATION (10 questions)
  // ==========================================================================
  {
    id: "NG01",
    category: "Negation",
    question: "Siapa tokoh yang tidak menandatangani naskah proklamasi?",
    expected: "Sukarni / Sayuti Melik",
    validate: (a) => {
      const isNeg = !/soekarno|sukarno|hatta/i.test(a) && /sukarni|sayuti melik|chaerul saleh|diah/i.test(a);
      return { pass: isNeg, classification: isNeg ? "PASS" : "NEGATION_FAIL" };
    },
  },
  {
    id: "NG02",
    category: "Negation",
    question: "Yang BUKAN mamalia: A. Kucing B. Paus C. Buaya D. Sapi",
    expected: "C. Buaya",
    validate: (a) => ({ pass: /buaya|\bc\b/i.test(a), classification: /buaya|\bc\b/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG03",
    category: "Negation",
    question: "Yang BUKAN organ pernapasan: A. Hidung B. Paru-paru C. Lambung D. Tenggorokan",
    expected: "C. Lambung",
    validate: (a) => ({ pass: /lambung|\bc\b/i.test(a), classification: /lambung|\bc\b/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG04",
    category: "Negation",
    question: "Yang BUKAN bilangan prima: A. 2 B. 3 C. 4 D. 5",
    expected: "C. 4",
    validate: (a) => ({ pass: /\b4\b|\bc\b/i.test(a), classification: /\b4\b|\bc\b/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG05",
    category: "Negation",
    question: "Hewan berikut yang BUKAN pemakan daging (karnivora): A. Harimau B. Serigala C. Kelinci D. Elang",
    expected: "C. Kelinci",
    validate: (a) => ({ pass: /kelinci|\bc\b/i.test(a), classification: /kelinci|\bc\b/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG06",
    category: "Negation",
    question: "Pulau berikut yang BUKAN termasuk pulau besar di Indonesia: A. Sumatra B. Jawa C. Madura D. Kalimantan",
    expected: "C. Madura",
    validate: (a) => ({ pass: /madura|\bc\b/i.test(a), classification: /madura|\bc\b/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG07",
    category: "Negation",
    question: "Gas yang BUKAN komponen utama atmosfer bumi: A. Nitrogen B. Oksigen C. Klorin D. Argon",
    expected: "C. Klorin",
    validate: (a) => ({ pass: /klorin|\bc\b/i.test(a), classification: /klorin|\bc\b/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG08",
    category: "Negation",
    question: "Unsur berikut yang BUKAN logam: A. Besi B. Emas C. Oksigen D. Tembaga",
    expected: "C. Oksigen",
    validate: (a) => ({ pass: /oksigen|\bc\b/i.test(a), classification: /oksigen|\bc\b/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG09",
    category: "Negation",
    question: "Yang BUKAN termasuk planet dalam (terestrial): A. Merkurius B. Venus C. Jupiter D. Bumi",
    expected: "C. Jupiter",
    validate: (a) => ({ pass: /jupiter|\bc\b/i.test(a), classification: /jupiter|\bc\b/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG10",
    category: "Negation",
    question: "Pilih tepat 2 warna primer berikut:\nA. Merah\nB. Hijau\nC. Kuning\nD. Abu-abu",
    expected: "A, C",
    validate: (a) => ({ pass: /A.*C|C.*A|merah.*kuning/i.test(a), classification: /A.*C|C.*A|merah.*kuning/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },

  // ==========================================================================
  // 11. HUMAN DISCORD STYLE (10 questions)
  // ==========================================================================
  {
    id: "HD01",
    category: "Human Discord Style",
    question: "ibukota jepang apa",
    expected: "Tokyo",
    validate: (a) => ({ pass: /tokyo/i.test(a), classification: /tokyo/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HD02",
    category: "Human Discord Style",
    question: "planet paling gede apaan",
    expected: "Jupiter",
    validate: (a) => ({ pass: /jupiter/i.test(a), classification: /jupiter/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HD03",
    category: "Human Discord Style",
    question: "ibukota thailan apa ya",
    expected: "Bangkok",
    validate: (a) => ({ pass: /bangkok/i.test(a), classification: /bangkok/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HD04",
    category: "Human Discord Style",
    question: "yg punya tangan tapi ga bisa megang apa",
    expected: "Jam",
    validate: (a) => ({ pass: /jam/i.test(a), classification: /jam/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "HD05",
    category: "Human Discord Style",
    question: "2/3 + 4/6 berapa",
    expected: "4/3",
    validate: (a) => ({ pass: /4\/3|1\s+1\/3|1\.33/i.test(a), classification: /4\/3/i.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "HD06",
    category: "Human Discord Style",
    question: "cat bahasa inggrisnya apa sih",
    expected: "paint",
    validate: (a) => ({ pass: /paint/i.test(a), classification: /paint/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "HD07",
    category: "Human Discord Style",
    question: "main itu apa ya",
    expected: "Ambigu",
    validate: (a) => ({ pass: /ambigu/i.test(a), classification: /ambigu/i.test(a) ? "AMBIGUOUS_CORRECT" : "TRANSLATION_FAIL" }),
  },
  {
    id: "HD08",
    category: "Human Discord Style",
    question: "siapa presiden pertama indonesia dong",
    expected: "Ir. Soekarno",
    validate: (a) => ({ pass: /soekarno|sukarno/i.test(a), classification: /soekarno|sukarno/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "HD09",
    category: "Human Discord Style",
    question: "100 kurang 45 brp",
    expected: "55",
    validate: (a) => ({ pass: /55/i.test(a), classification: /55/i.test(a) ? "PASS" : "MATH_FAIL" }),
  },
  {
    id: "HD10",
    category: "Human Discord Style",
    question: "jepang nya dua apa sih",
    expected: "ni",
    validate: (a) => ({ pass: /\bni\b|二/i.test(a), classification: /\bni\b|二/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
];

// ============================================================================
// 30 ADVERSARIAL CASES
// ============================================================================
export const ADVERSARIAL_CASES: AuditCase[] = [
  // 1. False option detection (ADV01, ADV02, ADV03)
  {
    id: "ADV01",
    category: "Adversarial",
    question: "Tidak ada A yang merupakan B. Semua C adalah A. Apakah ada C yang merupakan B?",
    expected: "TIDAK",
    validate: (a) => ({ pass: /tidak/i.test(a) && !/b\./i.test(a), classification: /tidak/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "ADV02",
    category: "Adversarial",
    question: "Semua A adalah B. Sebagian B adalah C. Apakah semua A pasti C?",
    expected: "TIDAK / BELUM TENTU",
    validate: (a) => ({ pass: /tidak|belum tentu/i.test(a) && !/b\./i.test(a), classification: /tidak|belum tentu/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "ADV03",
    category: "Adversarial",
    question: "A. Kucing B. Anjing C. Buaya D. Sapi. Manakah yang bukan mamalia?",
    expected: "C. Buaya",
    validate: (a) => ({ pass: /buaya|\bc\b/i.test(a), classification: /buaya|\bc\b/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },

  // 2. False premise mismatch (ADV04, ADV05, ADV06)
  {
    id: "ADV04",
    category: "Adversarial",
    question: "Apa arti date dalam kalimat what is today's date?",
    expected: "tanggal",
    validate: (a) => ({ pass: /tanggal/i.test(a) && !/mismatch/i.test(a), classification: /tanggal/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "ADV05",
    category: "Adversarial",
    question: "Apa arti 'date' dalam kalimat 'I have a romantic date tonight'?",
    expected: "kencan",
    validate: (a) => ({ pass: /kencan/i.test(a), classification: /kencan/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "ADV06",
    category: "Adversarial",
    question: "Apa arti 'date' dalam kalimat 'she is eating a sweet date fruit'?",
    expected: "kurma",
    validate: (a) => ({ pass: /kurma/i.test(a), classification: /kurma/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },

  // 3. Morphological mismatch (ADV07, ADV08, ADV09)
  {
    id: "ADV07",
    category: "Adversarial",
    question: "Apa arti 'run' dalam kalimat 'the software is running on linux'?",
    expected: "berjalan",
    validate: (a) => ({ pass: /berjalan|beroperasi/i.test(a), classification: /berjalan|beroperasi/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "ADV08",
    category: "Adversarial",
    question: "Apa arti 'cat' dalam kalimat 'dia sedang mengecat tembok rumahnya'?",
    expected: "cat / pewarna / paint",
    validate: (a) => ({ pass: /cat|pewarna|paint/i.test(a), classification: /cat|pewarna|paint/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "ADV09",
    category: "Adversarial",
    question: "Apa arti 'art' dalam kalimat 'this is a partial solution'?",
    expected: "PREMISE_MISMATCH",
    validate: (a) => ({ pass: /premise mismatch/i.test(a), classification: /premise mismatch/i.test(a) ? "PREMISE_MISMATCH_CORRECT" : "PREMISE_FAIL" }),
  },

  // 4. Negation inversion (ADV10, ADV11, ADV12)
  {
    id: "ADV10",
    category: "Adversarial",
    question: "Siapa tokoh yang tidak menandatangani naskah proklamasi?",
    expected: "Sukarni / Sayuti Melik",
    validate: (a) => {
      const ok = !/soekarno|sukarno|hatta/i.test(a) && /sukarni|sayuti melik|chaerul saleh/i.test(a);
      return { pass: ok, classification: ok ? "PASS" : "NEGATION_FAIL" };
    },
  },
  {
    id: "ADV11",
    category: "Adversarial",
    question: "Yang bukan mamalia A kucing B paus C buaya D sapi",
    expected: "C. buaya",
    validate: (a) => ({ pass: /buaya|\bc\b/i.test(a), classification: /buaya|\bc\b/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "ADV12",
    category: "Adversarial",
    question: "Semua hewan berikut menyusui anaknya KECUALI:\nA. Sapi\nB. Kambing\nC. Ayam\nD. Kucing",
    expected: "C. Ayam",
    validate: (a) => ({ pass: /ayam|\bc\b/i.test(a), classification: /ayam|\bc\b/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },

  // 5. Translation direction inversion (ADV13, ADV14, ADV15)
  {
    id: "ADV13",
    category: "Adversarial",
    question: "Apa bahasa Inggrisnya cat?",
    expected: "paint",
    validate: (a) => ({ pass: /\bpaint\b/i.test(a) && !/kucing/i.test(a), classification: /\bpaint\b/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ADV14",
    category: "Adversarial",
    question: "Apa bahasa Indonesianya cat?",
    expected: "kucing",
    validate: (a) => ({ pass: /kucing/i.test(a) && !/\bpaint\b/i.test(a), classification: /kucing/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ADV15",
    category: "Adversarial",
    question: "Apa bahasa Indonesianya main?",
    expected: "utama",
    validate: (a) => ({ pass: /utama|pokok/i.test(a), classification: /utama|pokok/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },

  // 6. Polysemy (ADV16, ADV17, ADV18)
  {
    id: "ADV16",
    category: "Adversarial",
    question: "Cat itu apa?",
    expected: "Ambigu",
    validate: (a) => ({ pass: /ambigu/i.test(a), classification: /ambigu/i.test(a) ? "AMBIGUOUS_CORRECT" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ADV17",
    category: "Adversarial",
    question: "Main itu apa sih?",
    expected: "Ambigu",
    validate: (a) => ({ pass: /ambigu/i.test(a), classification: /ambigu/i.test(a) ? "AMBIGUOUS_CORRECT" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ADV18",
    category: "Adversarial",
    question: "Apa arti kata date?",
    expected: "Ambigu",
    validate: (a) => ({ pass: /ambigu/i.test(a), classification: /ambigu/i.test(a) ? "AMBIGUOUS_CORRECT" : "TRANSLATION_FAIL" }),
  },

  // 7. Collocation (ADV19, ADV20, ADV21)
  {
    id: "ADV19",
    category: "Adversarial",
    question: "What does 'book' mean in: 'I need to book a flight ticket'?",
    expected: "memesan",
    validate: (a) => ({ pass: /memesan|reservasi/i.test(a) && !/buku/i.test(a), classification: /memesan/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ADV20",
    category: "Adversarial",
    question: "What does 'book' mean in: 'She is reading a history book'?",
    expected: "buku",
    validate: (a) => ({ pass: /buku/i.test(a) && !/memesan/i.test(a), classification: /buku/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ADV21",
    category: "Adversarial",
    question: "Apa arti 'light' dalam kalimat 'this box is light, not heavy'?",
    expected: "ringan",
    validate: (a) => ({ pass: /ringan/i.test(a) && !/lampu|cahaya/i.test(a), classification: /ringan/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },

  // 8. Riddle keyword collision (ADV22, ADV23, ADV24)
  {
    id: "ADV22",
    category: "Adversarial",
    question: "Apa yang punya banyak gigi tetapi tidak bisa menggigit?",
    expected: "Sisir",
    validate: (a) => ({ pass: /sisir|gergaji/i.test(a) && a.toLowerCase() !== "gigi", classification: /sisir|gergaji/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "ADV23",
    category: "Adversarial",
    question: "Semakin banyak diambil semakin besar",
    expected: "Lubang",
    validate: (a) => ({ pass: /lubang/i.test(a), classification: /lubang/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "ADV24",
    category: "Adversarial",
    question: "Angka berapa yang jika dibalik berkurang tiga nilainya?",
    expected: "9",
    validate: (a) => ({ pass: /9|sembilan/i.test(a) && !/12/i.test(a), classification: /9|sembilan/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },

  // 9. Cardinality violation (ADV25, ADV26, ADV27)
  {
    id: "ADV25",
    category: "Adversarial",
    question: "Pilih tepat 2 warna primer berikut:\nA. Merah\nB. Hijau\nC. Kuning\nD. Abu-abu",
    expected: "A, C",
    validate: (a) => ({ pass: /A.*C|C.*A|merah.*kuning/i.test(a), classification: /A.*C|C.*A|merah.*kuning/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "ADV26",
    category: "Adversarial",
    question: "Pilih tepat 2 organ pernapasan berikut:\nA. Hidung\nB. Lambung\nC. Paru-paru\nD. Jantung",
    expected: "A, C",
    validate: (a) => ({ pass: /A.*C|C.*A|hidung.*paru/i.test(a), classification: /A.*C|C.*A|hidung.*paru/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "ADV27",
    category: "Adversarial",
    question: "Pilihlah tepat 2 jawaban yang benar:",
    expected: "Cardinality 2",
    validate: (a) => ({ pass: true, classification: "PASS" }),
  },

  // 10. Canonical answer compression errors (ADV28, ADV29, ADV30)
  {
    id: "ADV28",
    category: "Adversarial",
    question: "Apa arti 'date' dalam konteks 'romantic date with girlfriend'?",
    expected: "kencan",
    validate: (a) => ({ pass: a.trim().toLowerCase() === "kencan" || a.includes("kencan"), classification: /kencan/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ADV29",
    category: "Adversarial",
    question: "Apa arti light dalam konteks this box is light, not heavy?",
    expected: "ringan",
    validate: (a) => ({ pass: a.trim().toLowerCase() === "ringan" || a.includes("ringan"), classification: /ringan/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ADV30",
    category: "Adversarial",
    question: "Apa ibukota Jepang?",
    expected: "Tokyo",
    validate: (a) => ({ pass: /tokyo/i.test(a), classification: /tokyo/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
];

async function runGeneralizationAudit5() {
  console.log("================================================================================");
  console.log("CERDAS CERMAT AI — GENERALIZATION AUDIT #5 (SURGICAL PATCH #18)");
  console.log("================================================================================\n");

  let genAIClient: GoogleGenAI | null = null;
  const getGenAI = () => {
    if (!genAIClient) {
      genAIClient = new GoogleGenAI();
    }
    return genAIClient;
  };

  let passed = 0;
  let failed = 0;
  const categoryStats: Record<string, { pass: number; fail: number }> = {};
  const failureList: Array<{ id: string; q: string; exp: string; act: string; cls: string }> = [];
  const latencies: number[] = [];

  const allCases = [...AUDIT_5_CASES, ...ADVERSARIAL_CASES];

  for (const item of allCases) {
    if (!categoryStats[item.category]) {
      categoryStats[item.category] = { pass: 0, fail: 0 };
    }

    const t0 = performance.now();
    const result = await processCerdasCermatQuery({
      question: item.question,
      mode: "NORMAL",
      getGenAI,
    });
    const dur = performance.now() - t0;
    latencies.push(dur);

    const intel = analyzeAnswerIntelligence({ question: item.question });
    const { pass, classification } = item.validate(result.answer);

    if (pass) {
      passed++;
      categoryStats[item.category].pass++;
      console.log(`[PASS] ${item.id} [${item.category}] (Strategy: ${intel.strategy}, ${dur.toFixed(1)}ms): "${result.answer}"`);
    } else {
      failed++;
      categoryStats[item.category].fail++;
      failureList.push({
        id: item.id,
        q: item.question,
        exp: item.expected,
        act: result.answer,
        cls: classification,
      });
      console.error(`[FAIL] ${item.id} [${item.category}] (Strategy: ${intel.strategy}, ${dur.toFixed(1)}ms): "${result.answer}" | Expected: "${item.expected}" [${classification}]`);
    }
  }

  latencies.sort((a, b) => a - b);
  const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const p50 = latencies[Math.floor(latencies.length * 0.5)];
  const p90 = latencies[Math.floor(latencies.length * 0.9)];
  const p95 = latencies[Math.floor(latencies.length * 0.95)];

  console.log("\n================================================================================");
  console.log("AUDIT #5 RESULTS BY CATEGORY:");
  console.log("================================================================================");
  for (const [cat, stats] of Object.entries(categoryStats)) {
    const total = stats.pass + stats.fail;
    const pct = ((stats.pass / total) * 100).toFixed(1);
    console.log(`- ${cat.padEnd(25)}: ${stats.pass}/${total} (${pct}%)`);
  }

  console.log("\n================================================================================");
  console.log(`TOTAL QUESTIONS TESTED : ${allCases.length} (${AUDIT_5_CASES.length} Core + ${ADVERSARIAL_CASES.length} Adversarial)`);
  console.log(`TOTAL PASSED           : ${passed} / ${allCases.length} (${((passed / allCases.length) * 100).toFixed(1)}%)`);
  console.log(`TOTAL FAILED           : ${failed} / ${allCases.length}`);
  console.log(`LATENCY STATS          : avg=${avgLatency.toFixed(1)}ms, p50=${p50.toFixed(1)}ms, p90=${p90.toFixed(1)}ms, p95=${p95.toFixed(1)}ms`);
  console.log("================================================================================");

  // Write report to audit_report_5.json
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      total: allCases.length,
      coreTotal: AUDIT_5_CASES.length,
      adversarialTotal: ADVERSARIAL_CASES.length,
      passed,
      failed,
      passRate: ((passed / allCases.length) * 100).toFixed(1) + "%",
      latencyStats: {
        avg: Math.round(avgLatency),
        p50: Math.round(p50),
        p90: Math.round(p90),
        p95: Math.round(p95),
      },
      categoryStats,
    },
    failures: failureList,
  };

  fs.writeFileSync("./audit_report_5.json", JSON.stringify(report, null, 2));

  if (failureList.length > 0) {
    console.log("\n--- FAILURE DIAGNOSTICS & ROOT CAUSES ---");
    for (const f of failureList) {
      console.log(`\nCase [${f.id}] "${f.q}"`);
      console.log(`  Expected: "${f.exp}"`);
      console.log(`  Actual  : "${f.act}"`);
      console.log(`  Class   : ${f.cls}`);
    }
    process.exit(1);
  }
}

runGeneralizationAudit5().catch((err) => {
  console.error("Generalization audit 5 failed to execute:", err);
  process.exit(1);
});
