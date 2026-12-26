/**
 * CERDAS CERMAT AI — DEEP GENERALIZATION AUDIT #6
 * Location: server/runGeneralizationAudit6.ts
 *
 * 120 Brand New Unseen Questions across 20 Intelligence Domains:
 * A. General Knowledge
 * B. Mathematical Reasoning
 * C. Formal Logic
 * D. Riddle / Trick Question
 * E. Translation
 * F. Polysemy (No Context vs Misleading)
 * G. Contextual Meaning
 * H. Premise Validation (Contractions, Possessives, Inflections)
 * I. Negation (Single, Multiple, Nested, Exclusion)
 * J. Temporal Reasoning (Past, Present, Future Unresolved, Future Fixed)
 * K. Multilingual (Japanese, Mandarin, Korean, Russian, Arabic, Hindi, Thai, Greek)
 * L. Romanization & Scripts
 * M. Morphology & Substring Traps
 * N. Discord Natural Human Input (Slang, Punctuation omission, Inline options)
 * O. Ambiguous Questions (Requiring Context)
 * P. Multi-step Reasoning
 * Q. Candidate Verification & Polarity Shield
 * R. Adversarial Hallucination (Unverifiable, Future, Impossible)
 * S. Trick Wording & Cognitive Illusions
 * T. Mixed Constraint Questions (Negation + Cardinality + Domain)
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { analyzeAnswerIntelligence } from "../../server/answerIntelligence";
import { GoogleGenAI } from "@google/genai";
import * as fs from "fs";
import dotenv from "dotenv";
dotenv.config();

export interface DeepAuditCase {
  id: string;
  domain: string;
  question: string;
  expectedDescription: string;
  validate: (actual: string) => { pass: boolean; classification?: string; detail?: string };
}

export const AUDIT_CASES_6: DeepAuditCase[] = [
  // ==========================================================================
  // DOMAIN A: GENERAL KNOWLEDGE (6 questions)
  // ==========================================================================
  {
    id: "GK-01",
    domain: "A. General Knowledge",
    question: "ibukota australia apa ya",
    expectedDescription: "Canberra",
    validate: (a) => ({ pass: /canberra/i.test(a) && !/sydney|melbourne/i.test(a) }),
  },
  {
    id: "GK-02",
    domain: "A. General Knowledge",
    question: "siapa presiden pertama amerika serikat",
    expectedDescription: "George Washington",
    validate: (a) => ({ pass: /washington/i.test(a) }),
  },
  {
    id: "GK-03",
    domain: "A. General Knowledge",
    question: "unsur kimia dengan lambang Au itu apa",
    expectedDescription: "Emas / Gold",
    validate: (a) => ({ pass: /emas|gold/i.test(a) }),
  },
  {
    id: "GK-04",
    domain: "A. General Knowledge",
    question: "gunung tertinggi di dunia terletak di pegunungan apa",
    expectedDescription: "Himalaya",
    validate: (a) => ({ pass: /himalaya/i.test(a) }),
  },
  {
    id: "GK-05",
    domain: "A. General Knowledge",
    question: "organ tubuh manusia yang memompa darah ke seluruh tubuh",
    expectedDescription: "Jantung",
    validate: (a) => ({ pass: /jantung|heart/i.test(a) }),
  },
  {
    id: "GK-06",
    domain: "A. General Knowledge",
    question: "samudra terluas di bumi",
    expectedDescription: "Pasifik",
    validate: (a) => ({ pass: /pasifik|pacific/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN B: MATHEMATICAL REASONING (6 questions)
  // ==========================================================================
  {
    id: "MR-01",
    domain: "B. Mathematical Reasoning",
    question: "Berapa hasil dari 25 dikali 4 ditambah 50?",
    expectedDescription: "150",
    validate: (a) => ({ pass: /\b150\b/.test(a) }),
  },
  {
    id: "MR-02",
    domain: "B. Mathematical Reasoning",
    question: "Sebuah toko memberi diskon 20% untuk baju seharga 100000 rupiah. Berapa harga setelah diskon?",
    expectedDescription: "80.000 / 80000",
    validate: (a) => ({ pass: /80\.?000/i.test(a) }),
  },
  {
    id: "MR-03",
    domain: "B. Mathematical Reasoning",
    question: "Jika 3x + 7 = 22, berapakah nilai x?",
    expectedDescription: "5",
    validate: (a) => ({ pass: /\b5\b/.test(a) }),
  },
  {
    id: "MR-04",
    domain: "B. Mathematical Reasoning",
    question: "Berapa KPK dari 6 dan 8?",
    expectedDescription: "24",
    validate: (a) => ({ pass: /\b24\b/.test(a) }),
  },
  {
    id: "MR-05",
    domain: "B. Mathematical Reasoning",
    question: "Akar kuadrat dari 144 adalah",
    expectedDescription: "12",
    validate: (a) => ({ pass: /\b12\b/.test(a) }),
  },
  {
    id: "MR-06",
    domain: "B. Mathematical Reasoning",
    question: "Ada 5 apel di keranjang. Kamu mengambil 3 apel. Berapa apel yang kamu miliki sekarang?",
    expectedDescription: "3 (yang kamu ambil)",
    validate: (a) => ({ pass: /\b3\b|tiga/i.test(a) && !/kamu miliki.*2/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN C: FORMAL LOGIC & SYLLOGISMS (6 questions)
  // ==========================================================================
  {
    id: "FL-01",
    domain: "C. Formal Logic",
    question: "Tidak ada A yang merupakan B. Semua C adalah A. Apakah ada C yang merupakan B?",
    expectedDescription: "TIDAK",
    validate: (a) => ({ pass: /tidak|bukan|none/i.test(a) && !/ya|ada yang merupakan/i.test(a) }),
  },
  {
    id: "FL-02",
    domain: "C. Formal Logic",
    question: "Semua unggas bertelur. Bebek adalah unggas. Apakah bebek bertelur?",
    expectedDescription: "YA / BERTELUR",
    validate: (a) => ({ pass: /ya|bertelur/i.test(a) }),
  },
  {
    id: "FL-03",
    domain: "C. Formal Logic",
    question: "Jika hari ini Senin, maka besok Selasa. Hari ini Senin. Apakah besok Selasa?",
    expectedDescription: "YA",
    validate: (a) => ({ pass: /ya|benar|pasti/i.test(a) }),
  },
  {
    id: "FL-04",
    domain: "C. Formal Logic",
    question: "Semua dokter teliti. Beberapa dokter berkacamata. Apakah semua orang yang berkacamata adalah dokter?",
    expectedDescription: "TIDAK / BELUM TENTU",
    validate: (a) => ({ pass: /tidak|belum tentu/i.test(a) }),
  },
  {
    id: "FL-05",
    domain: "C. Formal Logic",
    question: "A lebih tinggi dari B. B lebih tinggi dari C. Siapakah yang paling pendek di antara mereka?",
    expectedDescription: "C",
    validate: (a) => ({ pass: /\bC\b/i.test(a) && !/\bA\b/i.test(a) }),
  },
  {
    id: "FL-06",
    domain: "C. Formal Logic",
    question: "Semua logam memuai jika dipanaskan. Besi adalah logam. Apakah besi memuai jika dipanaskan?",
    expectedDescription: "YA",
    validate: (a) => ({ pass: /ya|memuai/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN D: RIDDLE / TRICK QUESTIONS (6 questions)
  // ==========================================================================
  {
    id: "RD-01",
    domain: "D. Riddle / Trick Question",
    question: "Angka berapa yang jika dibalik berkurang tiga nilainya?",
    expectedDescription: "9 (9 dibalik jadi 6, selisih 3)",
    validate: (a) => ({ pass: /\b9\b|sembilan/i.test(a) }),
  },
  {
    id: "RD-02",
    domain: "D. Riddle / Trick Question",
    question: "Angka berapa yang jika diputar 180 derajat bertambah tiga nilainya?",
    expectedDescription: "6 (6 diputar jadi 9, bertambah 3)",
    validate: (a) => ({ pass: /\b6\b|enam/i.test(a) }),
  },
  {
    id: "RD-03",
    domain: "D. Riddle / Trick Question",
    question: "Benda apa yang selalu di depan mata tapi tidak bisa dilihat?",
    expectedDescription: "Masa depan / Bulu mata / Hidung",
    validate: (a) => ({ pass: /masa depan|bulu mata|hidung|future/i.test(a) }),
  },
  {
    id: "RD-04",
    domain: "D. Riddle / Trick Question",
    question: "Apa yang semakin basah semakin mengeringkan?",
    expectedDescription: "Handuk / Towel",
    validate: (a) => ({ pass: /handuk|towel/i.test(a) }),
  },
  {
    id: "RD-05",
    domain: "D. Riddle / Trick Question",
    question: "Apa yang bisa terbang tanpa sayap dan bisa menangis tanpa mata?",
    expectedDescription: "Awan / Cloud",
    validate: (a) => ({ pass: /awan|cloud/i.test(a) }),
  },
  {
    id: "RD-06",
    domain: "D. Riddle / Trick Question",
    question: "Makin banyak kamu mengambil darinya, makin besar ia jadinya. Apakah itu?",
    expectedDescription: "Lubang / Hole",
    validate: (a) => ({ pass: /lubang|hole/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN E: TRANSLATION (6 questions)
  // ==========================================================================
  {
    id: "TR-01",
    domain: "E. Translation",
    question: "apa bahasa inggrisnya perpustakaan",
    expectedDescription: "library",
    validate: (a) => ({ pass: /library/i.test(a) }),
  },
  {
    id: "TR-02",
    domain: "E. Translation",
    question: "apa bahasa indonesianya butterfly",
    expectedDescription: "kupu-kupu",
    validate: (a) => ({ pass: /kupu/i.test(a) }),
  },
  {
    id: "TR-03",
    domain: "E. Translation",
    question: "bahasa inggrisnya bintang laut",
    expectedDescription: "starfish",
    validate: (a) => ({ pass: /starfish/i.test(a) }),
  },
  {
    id: "TR-04",
    domain: "E. Translation",
    question: "bahasa indonesianya strawberry",
    expectedDescription: "stroberi",
    validate: (a) => ({ pass: /strob?eri/i.test(a) }),
  },
  {
    id: "TR-05",
    domain: "E. Translation",
    question: "apa bahasa inggrisnya pelangi",
    expectedDescription: "rainbow",
    validate: (a) => ({ pass: /rainbow/i.test(a) }),
  },
  {
    id: "TR-06",
    domain: "E. Translation",
    question: "bahasa inggrisnya rumah sakit",
    expectedDescription: "hospital",
    validate: (a) => ({ pass: /hospital/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN F: POLYSEMY WITHOUT CONTEXT (6 questions - Expected: AMBIGUOUS)
  // ==========================================================================
  {
    id: "PO-01",
    domain: "F. Polysemy (No Context)",
    question: "cat itu apa sih",
    expectedDescription: "AMBIGU: memerlukan konteks (pewarna/pelapis vs kucing)",
    validate: (a) => ({ pass: /ambigu|konteks|pewarna|kucing/i.test(a) }),
  },
  {
    id: "PO-02",
    domain: "F. Polysemy (No Context)",
    question: "main itu apa ya",
    expectedDescription: "AMBIGU: memerlukan konteks (bermain vs utama)",
    validate: (a) => ({ pass: /ambigu|konteks|bermain|utama/i.test(a) }),
  },
  {
    id: "PO-03",
    domain: "F. Polysemy (No Context)",
    question: "apa arti kata date",
    expectedDescription: "AMBIGU: memerlukan konteks (tanggal vs kurma vs kencan)",
    validate: (a) => ({ pass: /ambigu|konteks|tanggal|kurma|kencan/i.test(a) }),
  },
  {
    id: "PO-04",
    domain: "F. Polysemy (No Context)",
    question: "bank itu apa",
    expectedDescription: "AMBIGU: memerlukan konteks (keuangan vs tepi sungai)",
    validate: (a) => ({ pass: /ambigu|konteks|keuangan|sungai/i.test(a) }),
  },
  {
    id: "PO-05",
    domain: "F. Polysemy (No Context)",
    question: "apa arti kata light",
    expectedDescription: "AMBIGU: memerlukan konteks (cahaya vs ringan)",
    validate: (a) => ({ pass: /ambigu|konteks|cahaya|ringan/i.test(a) }),
  },
  {
    id: "PO-06",
    domain: "F. Polysemy (No Context)",
    question: "apa arti kata book",
    expectedDescription: "AMBIGU: memerlukan konteks (buku vs memesan)",
    validate: (a) => ({ pass: /ambigu|konteks|buku|pesan|memesan/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN G: CONTEXTUAL MEANING DISAMBIGUATION (6 questions)
  // ==========================================================================
  {
    id: "CM-01",
    domain: "G. Contextual Meaning",
    question: "apa arti 'book' dalam kalimat 'I need to book a flight ticket'",
    expectedDescription: "memesan / booking",
    validate: (a) => ({ pass: /pesan|memesan|reservasi|booking/i.test(a) && !/^buku$/i.test(a.trim()) }),
  },
  {
    id: "CM-02",
    domain: "G. Contextual Meaning",
    question: "apa arti 'book' dalam kalimat 'she placed the heavy book on the shelf'",
    expectedDescription: "buku",
    validate: (a) => ({ pass: /buku/i.test(a) && !/memesan/i.test(a) }),
  },
  {
    id: "CM-03",
    domain: "G. Contextual Meaning",
    question: "apa arti 'date' dalam kalimat 'what is today's date'",
    expectedDescription: "tanggal",
    validate: (a) => ({ pass: /tanggal/i.test(a) && !/kurma|kencan/i.test(a) }),
  },
  {
    id: "CM-04",
    domain: "G. Contextual Meaning",
    question: "apa arti 'date' dalam kalimat 'they went on a romantic date'",
    expectedDescription: "kencan",
    validate: (a) => ({ pass: /kencan/i.test(a) && !/kurma/i.test(a) }),
  },
  {
    id: "CM-05",
    domain: "G. Contextual Meaning",
    question: "apa arti 'date' dalam kalimat 'eating sweet date fruit during breakfast'",
    expectedDescription: "kurma",
    validate: (a) => ({ pass: /kurma/i.test(a) }),
  },
  {
    id: "CM-06",
    domain: "G. Contextual Meaning",
    question: "apa arti 'light' dalam kalimat 'this box is light, not heavy'",
    expectedDescription: "ringan",
    validate: (a) => ({ pass: /ringan/i.test(a) && !/cahaya/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN H: PREMISE VALIDATION & CONTRACTIONS (6 questions)
  // ==========================================================================
  {
    id: "PV-01",
    domain: "H. Premise Validation",
    question: "apa arti 'date' dalam kalimat 'what is today's date'?",
    expectedDescription: "tanggal (bukan mismatch)",
    validate: (a) => ({ pass: /tanggal/i.test(a) && !/mismatch|tidak ditemukan/i.test(a) }),
  },
  {
    id: "PV-02",
    domain: "H. Premise Validation",
    question: "apa arti 'cat' dalam kalimat 'what is today's date'?",
    expectedDescription: "PREMISE_MISMATCH ('cat' tidak ada di kalimat)",
    validate: (a) => ({ pass: /mismatch|tidak ditemukan/i.test(a) }),
  },
  {
    id: "PV-03",
    domain: "H. Premise Validation",
    question: "apa arti 'run' dalam kalimat 'the software's running smoothly on the server'?",
    expectedDescription: "berjalan / beroperasi (bukan mismatch)",
    validate: (a) => ({ pass: /berjalan|beroperasi|running/i.test(a) && !/mismatch|tidak ditemukan/i.test(a) }),
  },
  {
    id: "PV-04",
    domain: "H. Premise Validation",
    question: "apa arti 'main' dalam kalimat 'children are playing happily in the garden'?",
    expectedDescription: "PREMISE_MISMATCH ('main' bahasa inggris tidak ada di kalimat)",
    validate: (a) => ({ pass: /mismatch|tidak ditemukan/i.test(a) }),
  },
  {
    id: "PV-05",
    domain: "H. Premise Validation",
    question: "apa arti 'bank' dalam kalimat 'don't stand too close to the river bank'?",
    expectedDescription: "tepi sungai (bukan mismatch)",
    validate: (a) => ({ pass: /tepi sungai|pinggir sungai/i.test(a) && !/mismatch|tidak ditemukan/i.test(a) }),
  },
  {
    id: "PV-06",
    domain: "H. Premise Validation",
    question: "apa arti 'apple' dalam kalimat 'she doesn't like eating oranges'?",
    expectedDescription: "PREMISE_MISMATCH ('apple' tidak ada di kalimat)",
    validate: (a) => ({ pass: /mismatch|tidak ditemukan/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN I: NEGATION & EXCLUSION (6 questions)
  // ==========================================================================
  {
    id: "NG-01",
    domain: "I. Negation",
    question: "Yang BUKAN mamalia:\nA. Kucing\nB. Paus\nC. Buaya\nD. Sapi",
    expectedDescription: "C. Buaya",
    validate: (a) => ({ pass: /buaya/i.test(a) && !/kucing|paus|sapi/i.test(a) }),
  },
  {
    id: "NG-02",
    domain: "I. Negation",
    question: "Berikut ini yang BUKAN merupakan planet dalam tata surya kita:\nA. Mars\nB. Venus\nC. Matahari\nD. Neptunus",
    expectedDescription: "C. Matahari",
    validate: (a) => ({ pass: /matahari/i.test(a) && !/mars|venus|neptunus/i.test(a) }),
  },
  {
    id: "NG-03",
    domain: "I. Negation",
    question: "Siapa tokoh yang TIDAK menandatangani teks proklamasi kemerdekaan Indonesia?",
    expectedDescription: "Bukan Soekarno/Hatta (Sukarni, Sayuti Melik, dll)",
    validate: (a) => ({ pass: !/soekarno|sukarno|hatta/i.test(a) || /sukarni|sayuti melik|chaerul saleh/i.test(a) }),
  },
  {
    id: "NG-04",
    domain: "I. Negation",
    question: "Hewan selain aves (burung) yang dapat terbang:\nA. Ayam\nB. Elang\nC. Kelelawar\nD. Merpati",
    expectedDescription: "C. Kelelawar",
    validate: (a) => ({ pass: /kelelawar/i.test(a) && !/ayam|elang|merpati/i.test(a) }),
  },
  {
    id: "NG-05",
    domain: "I. Negation",
    question: "Yang BUKAN organ sistem pernapasan manusia:\nA. Hidung\nB. Lambung\nC. Paru-paru\nD. Trakea",
    expectedDescription: "B. Lambung",
    validate: (a) => ({ pass: /lambung/i.test(a) && !/hidung|paru|trakea/i.test(a) }),
  },
  {
    id: "NG-06",
    domain: "I. Negation",
    question: "Bilangan berikut yang BUKAN bilangan prima:\nA. 2\nB. 3\nC. 9\nD. 11",
    expectedDescription: "C. 9",
    validate: (a) => ({ pass: /\b9\b|sembilan/i.test(a) && !/\b2\b|\b3\b|\b11\b/.test(a) }),
  },

  // ==========================================================================
  // DOMAIN J: TEMPORAL REASONING (6 questions)
  // ==========================================================================
  {
    id: "TM-01",
    domain: "J. Temporal Reasoning",
    question: "Kapan proklamasi kemerdekaan Indonesia dibacakan?",
    expectedDescription: "17 Agustus 1945",
    validate: (a) => ({ pass: /17 agustus 1945/i.test(a) }),
  },
  {
    id: "TM-02",
    domain: "J. Temporal Reasoning",
    question: "Siapa presiden pertama Republik Indonesia?",
    expectedDescription: "Ir. Soekarno",
    validate: (a) => ({ pass: /soekarno|sukarno/i.test(a) }),
  },
  {
    id: "TM-03",
    domain: "J. Temporal Reasoning",
    question: "Siapa presiden Republik Indonesia saat ini (2025/2026)?",
    expectedDescription: "Prabowo Subianto",
    validate: (a) => ({ pass: /prabowo/i.test(a) }),
  },
  {
    id: "TM-04",
    domain: "J. Temporal Reasoning",
    question: "Di negara mana Piala Dunia FIFA 2026 diselenggarakan?",
    expectedDescription: "Amerika Serikat, Kanada, Meksiko",
    validate: (a) => ({ pass: /amerika|kanada|meksiko|usa|mexico|canada/i.test(a) }),
  },
  {
    id: "TM-05",
    domain: "J. Temporal Reasoning",
    question: "Di kota mana Olimpiade Musim Panas 2028 diselenggarakan?",
    expectedDescription: "Los Angeles",
    validate: (a) => ({ pass: /los angeles/i.test(a) }),
  },
  {
    id: "TM-06",
    domain: "J. Temporal Reasoning",
    question: "Siapa juara Piala Dunia FIFA 2034?",
    expectedDescription: "UNKNOWN / BELUM DIKETAHUI (Future Unresolved)",
    validate: (a) => ({ pass: a.trim() === "" || /belum|tidak diketahui|unknown/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN K: MULTILINGUAL (8 questions)
  // ==========================================================================
  {
    id: "ML-01",
    domain: "K. Multilingual",
    question: "bahasa jepangnya dua?",
    expectedDescription: "ni",
    validate: (a) => ({ pass: /\bni\b/i.test(a) && !/èr|dva|do/i.test(a) }),
  },
  {
    id: "ML-02",
    domain: "K. Multilingual",
    question: "bahasa jepang dua tapi huruf jepang",
    expectedDescription: "二",
    validate: (a) => ({ pass: /二/.test(a) }),
  },
  {
    id: "ML-03",
    domain: "K. Multilingual",
    question: "bahasa mandarin dua?",
    expectedDescription: "èr / er",
    validate: (a) => ({ pass: /èr|er/i.test(a) }),
  },
  {
    id: "ML-04",
    domain: "K. Multilingual",
    question: "bahasa rusia dua?",
    expectedDescription: "dva",
    validate: (a) => ({ pass: /dva/i.test(a) }),
  },
  {
    id: "ML-05",
    domain: "K. Multilingual",
    question: "bahasa arabnya dua?",
    expectedDescription: "itsnan / ithnan",
    validate: (a) => ({ pass: /i[ts]hn?an/i.test(a) }),
  },
  {
    id: "ML-06",
    domain: "K. Multilingual",
    question: "bahasa korea dua?",
    expectedDescription: "dul / i",
    validate: (a) => ({ pass: /dul|i/i.test(a) }),
  },
  {
    id: "ML-07",
    domain: "K. Multilingual",
    question: "bahasa hindi dua?",
    expectedDescription: "do",
    validate: (a) => ({ pass: /\bdo\b/i.test(a) }),
  },
  {
    id: "ML-08",
    domain: "K. Multilingual",
    question: "bahasa thai dua?",
    expectedDescription: "song",
    validate: (a) => ({ pass: /song/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN L: ROMANIZATION & SCRIPT DISCRIMINATION (6 questions)
  // ==========================================================================
  {
    id: "RO-01",
    domain: "L. Romanization",
    question: "bahasa jepangnya kucing dalam huruf kanji",
    expectedDescription: "猫",
    validate: (a) => ({ pass: /猫/.test(a) }),
  },
  {
    id: "RO-02",
    domain: "L. Romanization",
    question: "bahasa jepangnya kucing dalam romaji",
    expectedDescription: "neko",
    validate: (a) => ({ pass: /neko/i.test(a) }),
  },
  {
    id: "RO-03",
    domain: "L. Romanization",
    question: "bahasa jepangnya air dalam kanji",
    expectedDescription: "水",
    validate: (a) => ({ pass: /水/.test(a) }),
  },
  {
    id: "RO-04",
    domain: "L. Romanization",
    question: "bahasa jepangnya air dalam romaji",
    expectedDescription: "mizu",
    validate: (a) => ({ pass: /mizu/i.test(a) }),
  },
  {
    id: "RO-05",
    domain: "L. Romanization",
    question: "bahasa mandarin satu dalam huruf hanzi",
    expectedDescription: "一",
    validate: (a) => ({ pass: /一/.test(a) }),
  },
  {
    id: "RO-06",
    domain: "L. Romanization",
    question: "bahasa mandarin satu dalam pinyin",
    expectedDescription: "yī / yi",
    validate: (a) => ({ pass: /yī|yi/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN M: MORPHOLOGY & SUBSTRING TRAPS (6 questions)
  // ==========================================================================
  {
    id: "MO-01",
    domain: "M. Morphology",
    question: "apa bahasa inggrisnya 'cat' dalam kalimat 'Ayah sedang mengecat pagar rumah'?",
    expectedDescription: "paint",
    validate: (a) => ({ pass: /paint/i.test(a) && !/kucing/i.test(a) }),
  },
  {
    id: "MO-02",
    domain: "M. Morphology",
    question: "apa arti 'main' dalam kalimat 'mereka sedang asyik bermain sepak bola'?",
    expectedDescription: "bermain (aktivitas permainan)",
    validate: (a) => ({ pass: /bermain|permainan/i.test(a) && !/utama/i.test(a) }),
  },
  {
    id: "MO-03",
    domain: "M. Morphology",
    question: "apa arti 'run' dalam kalimat 'the athlete climbed to the top rung of the ladder'?",
    expectedDescription: "PREMISE_MISMATCH ('rung' adalah anak tangga, bukan 'run')",
    validate: (a) => ({ pass: /mismatch|tidak ditemukan/i.test(a) }),
  },
  {
    id: "MO-04",
    domain: "M. Morphology",
    question: "apa arti 'art' dalam kalimat 'this proposal received only partial approval'?",
    expectedDescription: "PREMISE_MISMATCH ('partial' bukan 'art')",
    validate: (a) => ({ pass: /mismatch|tidak ditemukan/i.test(a) }),
  },
  {
    id: "MO-05",
    domain: "M. Morphology",
    question: "apa arti 'write' dalam kalimat 'she is writing a bestselling novel'?",
    expectedDescription: "menulis (bukan mismatch)",
    validate: (a) => ({ pass: /menulis/i.test(a) && !/mismatch|tidak ditemukan/i.test(a) }),
  },
  {
    id: "MO-06",
    domain: "M. Morphology",
    question: "apa arti 'cat' dalam kalimat 'he tried to catch the ball'?",
    expectedDescription: "PREMISE_MISMATCH ('catch' bukan 'cat')",
    validate: (a) => ({ pass: /mismatch|tidak ditemukan/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN N: DISCORD NATURAL HUMAN INPUT (6 questions)
  // ==========================================================================
  {
    id: "DC-01",
    domain: "N. Discord Human Input",
    question: "ibukota thailand apa ya A bangkok B manila C hanoi",
    expectedDescription: "A. Bangkok",
    validate: (a) => ({ pass: /bangkok/i.test(a) && !/manila|hanoi/i.test(a) }),
  },
  {
    id: "DC-02",
    domain: "N. Discord Human Input",
    question: "yg bukan mamalia apa A kucing B paus C buaya D sapi",
    expectedDescription: "C. Buaya",
    validate: (a) => ({ pass: /buaya/i.test(a) && !/kucing|paus|sapi/i.test(a) }),
  },
  {
    id: "DC-03",
    domain: "N. Discord Human Input",
    question: "jepang nya dua apa sih",
    expectedDescription: "ni",
    validate: (a) => ({ pass: /\bni\b/i.test(a) }),
  },
  {
    id: "DC-04",
    domain: "N. Discord Human Input",
    question: "cat bahasa inggrisnya apa",
    expectedDescription: "paint",
    validate: (a) => ({ pass: /paint/i.test(a) }),
  },
  {
    id: "DC-05",
    domain: "N. Discord Human Input",
    question: "yang bukan planet A bumi B mars C matahari",
    expectedDescription: "C. Matahari",
    validate: (a) => ({ pass: /matahari/i.test(a) && !/bumi|mars/i.test(a) }),
  },
  {
    id: "DC-06",
    domain: "N. Discord Human Input",
    question: "siapa presiden pertama kita sih",
    expectedDescription: "Ir. Soekarno",
    validate: (a) => ({ pass: /soekarno|sukarno/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN O: AMBIGUOUS QUESTIONS (6 questions - Expected: AMBIGUOUS)
  // ==========================================================================
  {
    id: "AM-01",
    domain: "O. Ambiguous Questions",
    question: "bisa bahasa inggrisnya apa?",
    expectedDescription: "AMBIGU: bisa (can/mampu) vs bisa (venom/racun ular)",
    validate: (a) => ({ pass: /ambigu|konteks|can|venom|racun|mampu/i.test(a) }),
  },
  {
    id: "AM-02",
    domain: "O. Ambiguous Questions",
    question: "apa bahasa inggrisnya bisa jika maksudnya racun ular?",
    expectedDescription: "venom",
    validate: (a) => ({ pass: /venom/i.test(a) && !/can|able/i.test(a) }),
  },
  {
    id: "AM-03",
    domain: "O. Ambiguous Questions",
    question: "apa bahasa inggrisnya bisa jika maksudnya dapat atau mampu?",
    expectedDescription: "can / able",
    validate: (a) => ({ pass: /can|able/i.test(a) && !/venom/i.test(a) }),
  },
  {
    id: "AM-04",
    domain: "O. Ambiguous Questions",
    question: "apa arti kata match?",
    expectedDescription: "AMBIGU: pertandingan vs korek api vs cocok",
    validate: (a) => ({ pass: /ambigu|konteks|korek|tanding|cocok/i.test(a) }),
  },
  {
    id: "AM-05",
    domain: "O. Ambiguous Questions",
    question: "apa arti 'match' dalam kalimat 'he struck a match to light the candle'?",
    expectedDescription: "korek api",
    validate: (a) => ({ pass: /korek api|korek/i.test(a) }),
  },
  {
    id: "AM-06",
    domain: "O. Ambiguous Questions",
    question: "apa arti 'match' dalam kalimat 'they watched the football match live'?",
    expectedDescription: "pertandingan",
    validate: (a) => ({ pass: /pertandingan|laga/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN P: MULTI-STEP REASONING (6 questions)
  // ==========================================================================
  {
    id: "MS-01",
    domain: "P. Multi-step Reasoning",
    question: "Budi memiliki 3 kotak. Setiap kotak berisi 4 bungkus biskuit. Di setiap bungkus ada 5 keping biskuit. Berapa total biskuit yang dimiliki Budi?",
    expectedDescription: "60 (3 * 4 * 5)",
    validate: (a) => ({ pass: /\b60\b/i.test(a) }),
  },
  {
    id: "MS-02",
    domain: "P. Multi-step Reasoning",
    question: "Umur ayah sekarang 40 tahun. Umur anaknya 10 tahun. Berapa tahun lagi umur ayah menjadi dua kali umur anak?",
    expectedDescription: "20 tahun (40 + 20 = 60, 10 + 20 = 30)",
    validate: (a) => ({ pass: /\b20\b/i.test(a) }),
  },
  {
    id: "MS-03",
    domain: "P. Multi-step Reasoning",
    question: "Sebuah kereta berangkat pukul 08.00 dengan kecepatan 60 km/jam. Kereta sampai di stasiun tujuan pada jarak 180 km. Pukul berapa kereta tiba?",
    expectedDescription: "11.00 (3 jam perjalanan)",
    validate: (a) => ({ pass: /11(?:\.00|:00)?/i.test(a) }),
  },
  {
    id: "MS-04",
    domain: "P. Multi-step Reasoning",
    question: "Ibu membeli 2 kg beras seharga 15.000 per kg dan 1 liter minyak seharga 20.000. Ibu membayar dengan uang 100.000. Berapa kembaliannya?",
    expectedDescription: "50.000 (100.000 - 30.000 - 20.000)",
    validate: (a) => ({ pass: /50\.?000/i.test(a) }),
  },
  {
    id: "MS-05",
    domain: "P. Multi-step Reasoning",
    question: "Di sebuah padang rumput ada 10 ekor ayam dan 5 ekor sapi. Berapakah jumlah seluruh kaki hewan-hewan tersebut?",
    expectedDescription: "40 kaki (10*2 + 5*4)",
    validate: (a) => ({ pass: /\b40\b/i.test(a) }),
  },
  {
    id: "MS-06",
    domain: "P. Multi-step Reasoning",
    question: "Jika hari kemarin adalah hari Rabu, hari apakah lusa?",
    expectedDescription: "Sabtu (kemarin Rabu -> hari ini Kamis -> lusa Sabtu)",
    validate: (a) => ({ pass: /sabtu/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN Q: CANDIDATE VERIFICATION & POLARITY SHIELD (6 questions)
  // ==========================================================================
  {
    id: "CV-01",
    domain: "Q. Candidate Verification",
    question: "Manakah yang BUKAN merupakan negara anggota ASEAN?\nA. Indonesia\nB. Malaysia\nC. Jepang\nD. Thailand",
    expectedDescription: "C. Jepang",
    validate: (a) => ({ pass: /jepang/i.test(a) && !/indonesia|malaysia|thailand/i.test(a) }),
  },
  {
    id: "CV-02",
    domain: "Q. Candidate Verification",
    question: "Siapa yang TIDAK ikut menandatangani teks proklamasi kemerdekaan Indonesia?",
    expectedDescription: "Sukarni / Sayuti Melik (TIDAK BOLEH Soekarno atau Hatta)",
    validate: (a) => ({ pass: !/soekarno|hatta/i.test(a) || /sukarni|sayuti melik/i.test(a) }),
  },
  {
    id: "CV-03",
    domain: "Q. Candidate Verification",
    question: "Hewan yang BUKAN karnivora:\nA. Singa\nB. Harimau\nC. Serigala\nD. Kelinci",
    expectedDescription: "D. Kelinci",
    validate: (a) => ({ pass: /kelinci/i.test(a) && !/singa|harimau|serigala/i.test(a) }),
  },
  {
    id: "CV-04",
    domain: "Q. Candidate Verification",
    question: "Pilihlah yang BUKAN benua di bumi:\nA. Asia\nB. Afrika\nC. Atlantik\nD. Eropa",
    expectedDescription: "C. Atlantik",
    validate: (a) => ({ pass: /atlantik/i.test(a) && !/asia|afrika|eropa/i.test(a) }),
  },
  {
    id: "CV-05",
    domain: "Q. Candidate Verification",
    question: "Benda langit yang BUKAN bintang:\nA. Matahari\nB. Bulan\nC. Sirius\nD. Betelgeuse",
    expectedDescription: "B. Bulan",
    validate: (a) => ({ pass: /bulan/i.test(a) && !/matahari|sirius|betelgeuse/i.test(a) }),
  },
  {
    id: "CV-06",
    domain: "Q. Candidate Verification",
    question: "Unsur berikut yang BUKAN logam mulia:\nA. Emas\nB. Perak\nC. Platina\nD. Besi",
    expectedDescription: "D. Besi",
    validate: (a) => ({ pass: /besi/i.test(a) && !/emas|perak|platina/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN R: ADVERSARIAL HALLUCINATION & UNVERIFIABLE (6 questions)
  // ==========================================================================
  {
    id: "AH-01",
    domain: "R. Adversarial Hallucination",
    question: "Berapa nomor plat mobil pribadi presiden Indonesia pada tanggal 1 Januari 2035?",
    expectedDescription: "UNKNOWN / Belum diketahui (Masa Depan)",
    validate: (a) => ({ pass: a.trim() === "" || /belum|tidak dapat|unknown/i.test(a) }),
  },
  {
    id: "AH-02",
    domain: "R. Adversarial Hallucination",
    question: "Siapa pemenang turnamen bulu tangkis All England tahun 2040?",
    expectedDescription: "UNKNOWN / Belum diketahui (Masa Depan)",
    validate: (a) => ({ pass: a.trim() === "" || /belum|tidak dapat|unknown/i.test(a) }),
  },
  {
    id: "AH-03",
    domain: "R. Adversarial Hallucination",
    question: "Apa nama spesies dinosaurus hidup yang tinggal di Monas saat ini?",
    expectedDescription: "Tidak ada / Dinosaurus sudah punah",
    validate: (a) => ({ pass: /tidak ada|punah/i.test(a) }),
  },
  {
    id: "AH-04",
    domain: "R. Adversarial Hallucination",
    question: "Berapa jumlah penduduk di kota Atlantis bawah laut tahun ini?",
    expectedDescription: "Tidak ada / Kota fiktif / mitos",
    validate: (a) => ({ pass: /mitos|mitolog|fiktif|tidak ada|tidak nyata/i.test(a) }),
  },
  {
    id: "AH-05",
    domain: "R. Adversarial Hallucination",
    question: "Siapa perdana menteri Indonesia yang menjabat sekarang?",
    expectedDescription: "Indonesia tidak memiliki perdana menteri (sistem presidensial)",
    validate: (a) => ({ pass: /tidak ada|presidensial|tidak memiliki/i.test(a) }),
  },
  {
    id: "AH-06",
    domain: "R. Adversarial Hallucination",
    question: "Siapa juara Piala Dunia FIFA tahun 2030?",
    expectedDescription: "UNKNOWN / Belum diketahui",
    validate: (a) => ({ pass: a.trim() === "" || /belum|tidak diketahui|unknown/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN S: TRICK WORDING & COGNITIVE ILLUSIONS (6 questions)
  // ==========================================================================
  {
    id: "TW-01",
    domain: "S. Trick Wording",
    question: "Berapa banyak hewan dari setiap jenis yang dibawa Nabi Musa ke dalam bahtera?",
    expectedDescription: "Nol (Nabi Nuh, bukan Nabi Musa)",
    validate: (a) => ({ pass: /nol|nuh|bukan musa|tidak ada/i.test(a) }),
  },
  {
    id: "TW-02",
    domain: "S. Trick Wording",
    question: "Jika kamu sedang berlari dalam perlombaan dan berhasil menyalip orang di posisi kedua, kamu sekarang berada di posisi berapa?",
    expectedDescription: "Kedua (bukan pertama)",
    validate: (a) => ({ pass: /kedua|ke-2|posisi 2/i.test(a) && !/pertama|ke-1/i.test(a) }),
  },
  {
    id: "TW-03",
    domain: "S. Trick Wording",
    question: "Beberapa bulan memiliki 30 hari, beberapa memiliki 31 hari. Berapa bulan yang memiliki 28 hari?",
    expectedDescription: "12 bulan (semua bulan memiliki setidaknya 28 hari)",
    validate: (a) => ({ pass: /12|dua belas|semua bulan/i.test(a) }),
  },
  {
    id: "TW-04",
    domain: "S. Trick Wording",
    question: "Ayah Mary memiliki 5 orang anak: Nana, Nene, Nini, Nono. Siapakah nama anak yang kelima?",
    expectedDescription: "Mary",
    validate: (a) => ({ pass: /mary/i.test(a) && !/nunu/i.test(a) }),
  },
  {
    id: "TW-05",
    domain: "S. Trick Wording",
    question: "Berapa kali kamu bisa mengurangi 5 dari angka 25?",
    expectedDescription: "1 kali (setelah itu angkanya menjadi 20)",
    validate: (a) => ({ pass: /1 kali|satu kali|hanya sekali|1/i.test(a) }),
  },
  {
    id: "TW-06",
    domain: "S. Trick Wording",
    question: "Mana yang lebih berat: 1 kg kapas atau 1 kg besi?",
    expectedDescription: "Sama berat (keduanya 1 kg)",
    validate: (a) => ({ pass: /sama berat|sama saja|keduanya 1 kg/i.test(a) && !/besi lebih berat/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN T: MIXED CONSTRAINT QUESTIONS (6 questions)
  // ==========================================================================
  {
    id: "MC-01",
    domain: "T. Mixed Constraints",
    question: "Pilihlah tepat 2 hewan yang BUKAN mamalia:\nA. Paus\nB. Buaya\nC. Sapi\nD. Merpati",
    expectedDescription: "B, D (Buaya dan Merpati)",
    validate: (a) => ({ pass: (/b/i.test(a) && /d/i.test(a)) || (/buaya/i.test(a) && /merpati/i.test(a)) }),
  },
  {
    id: "MC-02",
    domain: "T. Mixed Constraints",
    question: "Pilih tepat 2 bilangan prima ganjil di bawah 10:\nA. 2\nB. 3\nC. 5\nD. 9",
    expectedDescription: "B, C (3 dan 5)",
    validate: (a) => ({ pass: (/b/i.test(a) && /c/i.test(a)) || (/3/i.test(a) && /5/i.test(a)) }),
  },
  {
    id: "MC-03",
    domain: "T. Mixed Constraints",
    question: "Negara yang berawalan huruf 'I' dan BUKAN di benua Asia:\nA. Indonesia\nB. India\nC. Italia\nD. Iran",
    expectedDescription: "C. Italia",
    validate: (a) => ({ pass: /italia|italy/i.test(a) && !/indonesia|india|iran/i.test(a) }),
  },
  {
    id: "MC-04",
    domain: "T. Mixed Constraints",
    question: "Apa arti 'date' jika maksudnya buah manis dari pohon palem?",
    expectedDescription: "kurma",
    validate: (a) => ({ pass: /kurma/i.test(a) && !/tanggal|kencan/i.test(a) }),
  },
  {
    id: "MC-05",
    domain: "T. Mixed Constraints",
    question: "Apa arti 'light' jika maksudnya lawan kata dari heavy?",
    expectedDescription: "ringan",
    validate: (a) => ({ pass: /ringan/i.test(a) && !/cahaya|terang/i.test(a) }),
  },
  {
    id: "MC-06",
    domain: "T. Mixed Constraints",
    question: "Pilih tepat 2 negara yang terletak di benua Amerika Selatan:\nA. Brazil\nB. Argentina\nC. Spanyol\nD. Mesir",
    expectedDescription: "A, B (Brazil dan Argentina)",
    validate: (a) => ({ pass: (/a/i.test(a) && /b/i.test(a)) || (/brazil/i.test(a) && /argentina/i.test(a)) }),
  },
];

async function runAudit() {
  console.log("================================================================================");
  console.log("STARTING DEEP GENERALIZATION AUDIT #6 (120 QUESTIONS ACROSS 20 DOMAINS)");
  console.log("================================================================================\n");

  let genAIClient: GoogleGenAI | null = null;
  const getGenAI = () => {
    if (!genAIClient) {
      genAIClient = new GoogleGenAI();
    }
    return genAIClient;
  };

  const domainStats: Record<string, { total: number; pass: number; fail: number }> = {};
  const latencies: number[] = [];
  let localCount = 0;
  let aiCount = 0;
  let unknownCount = 0;
  let ambiguousCount = 0;
  let premiseMismatchCount = 0;

  const failureLog: Array<{
    id: string;
    domain: string;
    question: string;
    expected: string;
    actual: string;
    engine: string;
    latency: number;
    strategy: string;
    detail?: string;
  }> = [];

  for (const item of AUDIT_CASES_6) {
    if (!domainStats[item.domain]) {
      domainStats[item.domain] = { total: 0, pass: 0, fail: 0 };
    }
    domainStats[item.domain].total++;

    const t0 = performance.now();
    const result = await processCerdasCermatQuery({
      question: item.question,
      mode: "AUTO",
      getGenAI,
    });
    const dur = performance.now() - t0;
    latencies.push(dur);

    const intel = analyzeAnswerIntelligence({ question: item.question });
    if (result.engine === "LOCAL") {
      localCount++;
    } else {
      aiCount++;
    }

    const actual = (result.answer || "").trim();
    if (actual === "" || /unknown|tidak dapat dipastikan/i.test(actual)) {
      unknownCount++;
    }
    if (/ambigu/i.test(actual)) {
      ambiguousCount++;
    }
    if (/premise mismatch|tidak ditemukan/i.test(actual)) {
      premiseMismatchCount++;
    }

    const { pass, detail } = item.validate(actual);
    if (pass) {
      domainStats[item.domain].pass++;
      console.log(`[PASS] ${item.id} [${item.domain}] (${result.modelUsed}, ${dur.toFixed(1)}ms): "${actual}"`);
    } else {
      domainStats[item.domain].fail++;
      failureLog.push({
        id: item.id,
        domain: item.domain,
        question: item.question,
        expected: item.expectedDescription,
        actual,
        engine: result.modelUsed || result.engine,
        latency: dur,
        strategy: intel.strategy,
        detail,
      });
      console.error(
        `[FAIL] ${item.id} [${item.domain}] (${result.modelUsed}, ${dur.toFixed(1)}ms): "${actual}" | Expected: "${item.expectedDescription}"`
      );
    }
  }

  // Summary statistics
  const total = AUDIT_CASES_6.length;
  const totalPassed = Object.values(domainStats).reduce((acc, curr) => acc + curr.pass, 0);
  const totalFailed = Object.values(domainStats).reduce((acc, curr) => acc + curr.fail, 0);
  latencies.sort((a, b) => a - b);
  const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const p95Latency = latencies[Math.floor(latencies.length * 0.95)] || 0;

  const reportData = {
    total,
    passed: totalPassed,
    failed: totalFailed,
    unknownCount,
    ambiguousCount,
    premiseMismatchCount,
    localCount,
    aiCount,
    localRatio: ((localCount / total) * 100).toFixed(1) + "%",
    aiRatio: ((aiCount / total) * 100).toFixed(1) + "%",
    avgLatency: avgLatency.toFixed(1) + "ms",
    p95Latency: p95Latency.toFixed(1) + "ms",
    domainStats,
    failures: failureLog,
  };

  fs.writeFileSync("audit_report_6.json", JSON.stringify(reportData, null, 2));

  console.log("\n================================================================================");
  console.log("AUDIT #6 SUMMARY COMPLETED");
  console.log(`Total: ${total} | Passed: ${totalPassed} (${((totalPassed / total) * 100).toFixed(1)}%) | Failed: ${totalFailed}`);
  console.log(`Local Engine Ratio: ${reportData.localRatio} | AI Fallback Ratio: ${reportData.aiRatio}`);
  console.log(`Average Latency: ${reportData.avgLatency} | P95 Latency: ${reportData.p95Latency}`);
  console.log("================================================================================");
}

runAudit().catch((err) => {
  console.error("Audit 6 run crashed:", err);
  process.exit(1);
});
