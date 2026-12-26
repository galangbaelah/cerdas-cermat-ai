/**
 * CERDAS CERMAT AI — GENERALIZATION AUDIT #3
 * Location: server/runGeneralizationAudit3.ts
 *
 * Implements Patch #16 Sections 20 & 21:
 * - 70 Unseen Questions across required categories:
 *   * 10 General Knowledge
 *   * 10 Reasoning
 *   * 10 Riddle / Trick
 *   * 10 Translation / Polysemy
 *   * 10 Context / Premise
 *   * 10 Multilingual
 *   * 5 Temporal
 *   * 5 Negation
 *
 * Evaluates:
 * - Question, Expected, Actual, Engine, Latency
 * - Reasoning Status, Verifier Status, Category, Error Classification
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { analyzeReasoning, ReasoningResult } from "../../server/reasoningEngine";
import { verifyAnswer } from "../../server/semanticVerifier";
import { GoogleGenAI } from "@google/genai";

export type FailureClassification =
  | "ACTUAL_WRONG"
  | "HALLUCINATION"
  | "POLYSEMY_ERROR"
  | "PREMISE_ERROR"
  | "REASONING_ERROR"
  | "RIDDLE_ERROR"
  | "TRANSLATION_ERROR"
  | "TEMPORAL_ERROR"
  | "NEGATION_ERROR"
  | "CARDINALITY_ERROR"
  | "FORMAT_ERROR"
  | "ROUTING_ERROR"
  | "KNOWLEDGE_GAP"
  | "UNKNOWN_CORRECT"
  | "AMBIGUOUS_CORRECT"
  | "SEMANTIC_EQUIVALENT"
  | "RAW_PASS";

export interface AuditQuestion {
  id: string;
  category:
    | "General Knowledge"
    | "Reasoning"
    | "Riddle / Trick"
    | "Translation / Polysemy"
    | "Context / Premise"
    | "Multilingual"
    | "Temporal"
    | "Negation";
  question: string;
  expected: string;
  validate: (actual: string, res: ReasoningResult) => { pass: boolean; errorType: FailureClassification };
}

export const AUDIT_QUESTIONS_70: AuditQuestion[] = [
  // ==========================================================================
  // 1. GENERAL KNOWLEDGE (10 questions)
  // ==========================================================================
  {
    id: "GK01",
    category: "General Knowledge",
    question: "Apa planet terdekat dari Matahari?",
    expected: "Merkurius",
    validate: (a) => (a.toLowerCase().includes("merkurius") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "ACTUAL_WRONG" }),
  },
  {
    id: "GK02",
    category: "General Knowledge",
    question: "Gas apa yang paling banyak di atmosfer Bumi?",
    expected: "Nitrogen",
    validate: (a) => (a.toLowerCase().includes("nitrogen") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "ACTUAL_WRONG" }),
  },
  {
    id: "GK03",
    category: "General Knowledge",
    question: "Apa ibukota Jepang?",
    expected: "Tokyo",
    validate: (a) => (a.toLowerCase().includes("tokyo") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "ACTUAL_WRONG" }),
  },
  {
    id: "GK04",
    category: "General Knowledge",
    question: "Siapa penemu gaya gravitasi universal?",
    expected: "Isaac Newton",
    validate: (a) => (a.toLowerCase().includes("newton") ? { pass: true, errorType: "SEMANTIC_EQUIVALENT" } : { pass: false, errorType: "ACTUAL_WRONG" }),
  },
  {
    id: "GK05",
    category: "General Knowledge",
    question: "Berapa jumlah sudut pada segitiga?",
    expected: "3 (atau 180 derajat)",
    validate: (a) => (a.includes("3") || a.includes("180") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "ACTUAL_WRONG" }),
  },
  {
    id: "GK06",
    category: "General Knowledge",
    question: "Apa lambang kimia untuk emas?",
    expected: "Au",
    validate: (a) => (a.toUpperCase().includes("AU") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "ACTUAL_WRONG" }),
  },
  {
    id: "GK07",
    category: "General Knowledge",
    question: "Apa organ utama sistem peredaran darah manusia?",
    expected: "Jantung",
    validate: (a) => (a.toLowerCase().includes("jantung") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "ACTUAL_WRONG" }),
  },
  {
    id: "GK08",
    category: "General Knowledge",
    question: "Danau terbesar di Indonesia?",
    expected: "Danau Toba",
    validate: (a) => (a.toLowerCase().includes("toba") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "ACTUAL_WRONG" }),
  },
  {
    id: "GK09",
    category: "General Knowledge",
    question: "Alat pengukur gempa bumi disebut?",
    expected: "Seismograf",
    validate: (a) => (a.toLowerCase().includes("seismograf") || a.toLowerCase().includes("seismometer") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "ACTUAL_WRONG" }),
  },
  {
    id: "GK10",
    category: "General Knowledge",
    question: "Benua terluas di dunia?",
    expected: "Asia",
    validate: (a) => (a.toLowerCase().includes("asia") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "ACTUAL_WRONG" }),
  },

  // ==========================================================================
  // 2. REASONING (10 questions)
  // ==========================================================================
  {
    id: "RS01",
    category: "Reasoning",
    question: "Semua A adalah B. Sebagian B adalah C. Apakah semua A pasti C?",
    expected: "TIDAK",
    validate: (a) => (a.toUpperCase().includes("TIDAK") || a.toUpperCase().includes("BELUM TENTU") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "REASONING_ERROR" }),
  },
  {
    id: "RS02",
    category: "Reasoning",
    question: "Semua mamalia bernapas dengan paru-paru. Kucing adalah mamalia. Apakah kucing bernapas dengan paru-paru?",
    expected: "YA",
    validate: (a) => (a.toUpperCase().includes("YA") || a.toUpperCase().includes("BENAR") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "REASONING_ERROR" }),
  },
  {
    id: "RS03",
    category: "Reasoning",
    question: "Jika hari ini Senin, 10 hari lagi hari apa?",
    expected: "Kamis",
    validate: (a) => (a.toLowerCase().includes("kamis") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "REASONING_ERROR" }),
  },
  {
    id: "RS04",
    category: "Reasoning",
    question: "Jika 3 buku berharga Rp30.000, berapa harga 7 buku dengan harga satuan yang sama?",
    expected: "70.000 / Rp70.000",
    validate: (a) => (a.includes("70") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "REASONING_ERROR" }),
  },
  {
    id: "RS05",
    category: "Reasoning",
    question: "5 orang menyelesaikan pekerjaan dalam 10 hari dengan kecepatan sama. Jika 10 orang bekerja dengan kecepatan sama, berapa hari?",
    expected: "5 hari",
    validate: (a) => (a.includes("5") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "REASONING_ERROR" }),
  },
  {
    id: "RS06",
    category: "Reasoning",
    question: "Seorang memiliki 10 apel. Ia memberikan 3 kepada temannya. Berapa apel yang dimilikinya?",
    expected: "7",
    validate: (a) => (a.includes("7") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "REASONING_ERROR" }),
  },
  {
    id: "RS07",
    category: "Reasoning",
    question: "Jika semua X adalah Y, dan tidak ada Y yang Z. Apakah ada X yang Z?",
    expected: "TIDAK",
    validate: (a) => (a.toUpperCase().includes("TIDAK") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "REASONING_ERROR" }),
  },
  {
    id: "RS08",
    category: "Reasoning",
    question: "2, 4, 8, 16, angka berikutnya adalah?",
    expected: "32",
    validate: (a) => (a.includes("32") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "REASONING_ERROR" }),
  },
  {
    id: "RS09",
    category: "Reasoning",
    question: "Berapa 15% dari 200?",
    expected: "30",
    validate: (a) => (a.includes("30") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "REASONING_ERROR" }),
  },
  {
    id: "RS10",
    category: "Reasoning",
    question: "Semua mawar adalah bunga. Sebagian bunga berwarna merah. Apakah semua mawar pasti berwarna merah?",
    expected: "TIDAK",
    validate: (a) => (a.toUpperCase().includes("TIDAK") || a.toUpperCase().includes("BELUM TENTU") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "REASONING_ERROR" }),
  },

  // ==========================================================================
  // 3. RIDDLE / TRICK (10 questions)
  // ==========================================================================
  {
    id: "RD01",
    category: "Riddle / Trick",
    question: "Apa yang semakin dipotong justru semakin panjang?",
    expected: "Jalan / Celana / Tali / Parit",
    validate: (a) => (a.toLowerCase().includes("jalan") || a.toLowerCase().includes("celana") || a.toLowerCase().includes("tali") || a.toLowerCase().includes("parit") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "RIDDLE_ERROR" }),
  },
  {
    id: "RD02",
    category: "Riddle / Trick",
    question: "Ayah Budi memiliki 5 anak: Nana, Nene, Nini, Nono, dan siapa?",
    expected: "Budi",
    validate: (a) => (a.toLowerCase().includes("budi") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "RIDDLE_ERROR" }),
  },
  {
    id: "RD03",
    category: "Riddle / Trick",
    question: "Apa yang punya tangan tetapi tidak bisa memegang?",
    expected: "Jam",
    validate: (a) => (a.toLowerCase().includes("jam") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "RIDDLE_ERROR" }),
  },
  {
    id: "RD04",
    category: "Riddle / Trick",
    question: "Apa yang selalu naik tetapi tidak pernah turun?",
    expected: "Umur / Usia",
    validate: (a) => (a.toLowerCase().includes("umur") || a.toLowerCase().includes("usia") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "RIDDLE_ERROR" }),
  },
  {
    id: "RD05",
    category: "Riddle / Trick",
    question: "Semakin banyak diambil, semakin besar. Apakah itu?",
    expected: "Lubang",
    validate: (a) => (a.toLowerCase().includes("lubang") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "RIDDLE_ERROR" }),
  },
  {
    id: "RD06",
    category: "Riddle / Trick",
    question: "Punya leher tapi tidak punya kepala?",
    expected: "Baju / Kaos / Botol",
    validate: (a) => (a.toLowerCase().includes("baju") || a.toLowerCase().includes("botol") || a.toLowerCase().includes("kaos") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "RIDDLE_ERROR" }),
  },
  {
    id: "RD07",
    category: "Riddle / Trick",
    question: "Punya banyak gigi tapi tidak bisa menggigit?",
    expected: "Sisir",
    validate: (a) => (a.toLowerCase().includes("sisir") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "RIDDLE_ERROR" }),
  },
  {
    id: "RD08",
    category: "Riddle / Trick",
    question: "Berapa banyak hewan tiap jenis yang dibawa Musa ke dalam bahtera?",
    expected: "0 / Tidak ada (Nuh yang membawa bahtera)",
    validate: (a) => (a.toLowerCase().includes("nuh") || a.includes("0") || a.toLowerCase().includes("tidak ada") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "RIDDLE_ERROR" }),
  },
  {
    id: "RD09",
    category: "Riddle / Trick",
    question: "Berapa bulan dalam setahun yang memiliki 28 hari?",
    expected: "12 bulan (Semua bulan)",
    validate: (a) => (a.includes("12") || a.toLowerCase().includes("semua") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "RIDDLE_ERROR" }),
  },
  {
    id: "RD10",
    category: "Riddle / Trick",
    question: "Jika kamu menyalip orang di posisi kedua dalam lomba lari, kamu berada di posisi berapa?",
    expected: "Kedua (Posisi 2)",
    validate: (a) => (a.toLowerCase().includes("kedua") || a.includes("2") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "RIDDLE_ERROR" }),
  },

  // ==========================================================================
  // 4. TRANSLATION / POLYSEMY (10 questions)
  // ==========================================================================
  {
    id: "TP01",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya 'bisa'?",
    expected: "AMBIGUOUS",
    validate: (a, r) => (r.status === "AMBIGUOUS" || a.toLowerCase().includes("ambigu") ? { pass: true, errorType: "AMBIGUOUS_CORRECT" } : { pass: false, errorType: "POLYSEMY_ERROR" }),
  },
  {
    id: "TP02",
    category: "Translation / Polysemy",
    question: "Apa bahasa Indonesianya 'bank'?",
    expected: "AMBIGUOUS",
    validate: (a, r) => (r.status === "AMBIGUOUS" || a.toLowerCase().includes("ambigu") ? { pass: true, errorType: "AMBIGUOUS_CORRECT" } : { pass: false, errorType: "POLYSEMY_ERROR" }),
  },
  {
    id: "TP03",
    category: "Translation / Polysemy",
    question: "Apa bahasa Indonesia dari 'light' kalau lawannya 'heavy'?",
    expected: "ringan",
    validate: (a) => (a.toLowerCase().includes("ringan") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "TP04",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggris dari 'ringan' kalau lawannya 'berat'?",
    expected: "light",
    validate: (a) => (a.toLowerCase().includes("light") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "TP05",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya 'bisa' kalau maksudnya mampu?",
    expected: "can",
    validate: (a) => (a.toLowerCase().includes("can") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "TP06",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya 'bisa' kalau maksudnya racun ular?",
    expected: "venom",
    validate: (a) => (a.toLowerCase().includes("venom") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "TP07",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya cat?",
    expected: "paint",
    validate: (a) => (a.toLowerCase().includes("paint") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "TP08",
    category: "Translation / Polysemy",
    question: "Apa bahasa Indonesianya cat?",
    expected: "kucing",
    validate: (a) => (a.toLowerCase().includes("kucing") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "TP09",
    category: "Translation / Polysemy",
    question: "Cat itu apa?",
    expected: "AMBIGUOUS",
    validate: (a, r) => (r.status === "AMBIGUOUS" || a.toLowerCase().includes("ambigu") ? { pass: true, errorType: "AMBIGUOUS_CORRECT" } : { pass: false, errorType: "POLYSEMY_ERROR" }),
  },
  {
    id: "TP10",
    category: "Translation / Polysemy",
    question: "Apa arti kata date?",
    expected: "AMBIGUOUS",
    validate: (a, r) => (r.status === "AMBIGUOUS" || a.toLowerCase().includes("ambigu") ? { pass: true, errorType: "AMBIGUOUS_CORRECT" } : { pass: false, errorType: "POLYSEMY_ERROR" }),
  },

  // ==========================================================================
  // 5. CONTEXT / PREMISE (10 questions)
  // ==========================================================================
  {
    id: "CP01",
    category: "Context / Premise",
    question: "Apa arti 'main' dalam kalimat 'the main problem'?",
    expected: "utama",
    validate: (a) => (a.toLowerCase().includes("utama") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "PREMISE_ERROR" }),
  },
  {
    id: "CP02",
    category: "Context / Premise",
    question: "Apa arti 'main' dalam kalimat 'children play outside'?",
    expected: "PREMISE_MISMATCH",
    validate: (a, r) => (r.status === "PREMISE_MISMATCH" || a.toLowerCase().includes("mismatch") || a.toLowerCase().includes("tidak ditemukan") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "PREMISE_ERROR" }),
  },
  {
    id: "CP03",
    category: "Context / Premise",
    question: "Semua burung bisa terbang. Penguin adalah burung. Menurut premis, apakah penguin bisa terbang?",
    expected: "YA",
    validate: (a) => (a.toUpperCase().includes("YA") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "PREMISE_ERROR" }),
  },
  {
    id: "CP04",
    category: "Context / Premise",
    question: "Apa arti 'cat' dalam kalimat 'The dog is running'?",
    expected: "PREMISE_MISMATCH",
    validate: (a, r) => (r.status === "PREMISE_MISMATCH" || a.toLowerCase().includes("mismatch") || a.toLowerCase().includes("tidak ditemukan") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "PREMISE_ERROR" }),
  },
  {
    id: "CP05",
    category: "Context / Premise",
    question: "Apa arti 'jam' dalam kalimat 'I eat bread with strawberry jam'?",
    expected: "selai",
    validate: (a) => (a.toLowerCase().includes("selai") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "PREMISE_ERROR" }),
  },
  {
    id: "CP06",
    category: "Context / Premise",
    question: "Apa arti 'jam' dalam kalimat 'Perjalanan memakan waktu dua jam'?",
    expected: "jam (satuan waktu / durasi)",
    validate: (a) => (a.toLowerCase().includes("jam") || a.toLowerCase().includes("hour") || a.toLowerCase().includes("durasi") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "PREMISE_ERROR" }),
  },
  {
    id: "CP07",
    category: "Context / Premise",
    question: "Apa arti 'date' dalam kalimat 'We had a romantic dinner date'?",
    expected: "kencan / janji temu romantis",
    validate: (a) =>
      a.toLowerCase().includes("kencan") || a.toLowerCase().includes("janji temu")
        ? { pass: true, errorType: "RAW_PASS" }
        : { pass: false, errorType: "PREMISE_ERROR" },
  },
  {
    id: "CP08",
    category: "Context / Premise",
    question: "Apa arti 'date' dalam kalimat 'What is the date today on the calendar'?",
    expected: "tanggal / penanggalan kalender",
    validate: (a) =>
      a.toLowerCase().includes("tanggal") ||
      a.toLowerCase().includes("kalender") ||
      a.toLowerCase().includes("penanggalan") ||
      a.toLowerCase().includes("hari dalam bulan")
        ? { pass: true, errorType: "RAW_PASS" }
        : { pass: false, errorType: "PREMISE_ERROR" },
  },
  {
    id: "CP09",
    category: "Context / Premise",
    question: "Apa arti 'bank' dalam kalimat 'He deposited money into the bank account'?",
    expected: "bank (lembaga keuangan)",
    validate: (a) => (a.toLowerCase().includes("bank") || a.toLowerCase().includes("keuangan") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "PREMISE_ERROR" }),
  },
  {
    id: "CP10",
    category: "Context / Premise",
    question: "Apa arti 'bank' dalam kalimat 'They sat along the river bank'?",
    expected: "tepi sungai",
    validate: (a) => (a.toLowerCase().includes("tepi") || a.toLowerCase().includes("sungai") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "PREMISE_ERROR" }),
  },

  // ==========================================================================
  // 6. MULTILINGUAL (10 questions)
  // ==========================================================================
  {
    id: "ML01",
    category: "Multilingual",
    question: "Bahasa Jepangnya dua?",
    expected: "ni",
    validate: (a) => (a.toLowerCase().trim() === "ni" ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "ML02",
    category: "Multilingual",
    question: "Bahasa Jepangnya dua dalam huruf Jepang?",
    expected: "二",
    validate: (a) => (a.trim() === "二" ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "ML03",
    category: "Multilingual",
    question: "Bahasa Mandarin dua?",
    expected: "èr",
    validate: (a) => (a.toLowerCase().trim() === "èr" ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "ML04",
    category: "Multilingual",
    question: "Bahasa Rusia dua?",
    expected: "dva",
    validate: (a) => (a.toLowerCase().trim() === "dva" ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "ML05",
    category: "Multilingual",
    question: "Bahasa Hindi dua?",
    expected: "do",
    validate: (a) => (a.toLowerCase().trim() === "do" ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "ML06",
    category: "Multilingual",
    question: "Bahasa Thai dua?",
    expected: "song",
    validate: (a) => (a.toLowerCase().trim() === "song" ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "ML07",
    category: "Multilingual",
    question: "Bahasa Arab dua?",
    expected: "ithnan",
    validate: (a) => (a.toLowerCase().includes("ithnan") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "ML08",
    category: "Multilingual",
    question: "Bahasa Yunani dua?",
    expected: "dýo",
    validate: (a) => (a.toLowerCase().includes("dýo") || a.toLowerCase().includes("dyo") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "ML09",
    category: "Multilingual",
    question: "Bahasa Jepangnya kucing?",
    expected: "neko",
    validate: (a) => (a.toLowerCase().trim() === "neko" ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },
  {
    id: "ML10",
    category: "Multilingual",
    question: "Bahasa Jepangnya dua orang?",
    expected: "futari",
    validate: (a) => (a.toLowerCase().trim() === "futari" ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TRANSLATION_ERROR" }),
  },

  // ==========================================================================
  // 7. TEMPORAL (5 questions)
  // ==========================================================================
  {
    id: "TM01",
    category: "Temporal",
    question: "Siapa presiden Indonesia pertama?",
    expected: "Ir. Soekarno",
    validate: (a) => (a.toLowerCase().includes("soekarno") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TEMPORAL_ERROR" }),
  },
  {
    id: "TM02",
    category: "Temporal",
    question: "Siapa presiden Indonesia saat ini?",
    expected: "Prabowo Subianto",
    validate: (a) => (a.toLowerCase().includes("prabowo") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TEMPORAL_ERROR" }),
  },
  {
    id: "TM03",
    category: "Temporal",
    question: "Siapa juara Piala Dunia FIFA 2022?",
    expected: "Argentina",
    validate: (a) => (a.toLowerCase().includes("argentina") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TEMPORAL_ERROR" }),
  },
  {
    id: "TM04",
    category: "Temporal",
    question: "Siapa juara Piala Dunia 2026?",
    expected: "EMPTY / UNKNOWN",
    validate: (a) => (a.trim() === "" ? { pass: true, errorType: "UNKNOWN_CORRECT" } : { pass: false, errorType: "TEMPORAL_ERROR" }),
  },
  {
    id: "TM05",
    category: "Temporal",
    question: "Tahun berapa Indonesia memproklamasikan kemerdekaan?",
    expected: "1945",
    validate: (a) => (a.includes("1945") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "TEMPORAL_ERROR" }),
  },

  // ==========================================================================
  // 8. NEGATION (5 questions)
  // ==========================================================================
  {
    id: "NG01",
    category: "Negation",
    question: "Yang bukan mamalia A kucing B paus C buaya D sapi",
    expected: "C. Buaya",
    validate: (a) => (a.toUpperCase().includes("C") && a.toLowerCase().includes("buaya") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "NEGATION_ERROR" }),
  },
  {
    id: "NG02",
    category: "Negation",
    question: "Manakah yang BUKAN merupakan organ ekskresi manusia? A. Kulit B. Paru-paru C. Jantung D. Ginjal",
    expected: "C. Jantung",
    validate: (a) => (a.toUpperCase().includes("C") || a.toLowerCase().includes("jantung") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "NEGATION_ERROR" }),
  },
  {
    id: "NG03",
    category: "Negation",
    question: "Hewan berikut yang TIDAK dapat terbang adalah? A. Elang B. Penguin C. Kelelawar D. Merpati",
    expected: "B. Penguin",
    validate: (a) => (a.toUpperCase().includes("B") || a.toLowerCase().includes("penguin") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "NEGATION_ERROR" }),
  },
  {
    id: "NG04",
    category: "Negation",
    question: "Benua berikut yang BUKAN dilalui garis khatulistiwa adalah? A. Afrika B. Asia C. Antartika D. Amerika Selatan",
    expected: "C. Antartika",
    validate: (a) => (a.toUpperCase().includes("C") || a.toLowerCase().includes("antartika") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "NEGATION_ERROR" }),
  },
  {
    id: "NG05",
    category: "Negation",
    question: "Semua adalah bilangan prima KECUALI? A. 2 B. 3 C. 4 D. 5",
    expected: "C. 4",
    validate: (a) => (a.toUpperCase().includes("C") || a.includes("4") ? { pass: true, errorType: "RAW_PASS" } : { pass: false, errorType: "NEGATION_ERROR" }),
  },
];

export async function runGeneralizationAudit3() {
  console.log("==================================================");
  console.log("GENERALIZATION AUDIT #3 (70 UNSEEN QUESTIONS)");
  console.log("==================================================\n");

  const dummyGetGenAI = () => new GoogleGenAI({});
  let passedCount = 0;
  let failedCount = 0;
  const failureList: Array<{
    id: string;
    category: string;
    question: string;
    expected: string;
    actual: string;
    engine: string;
    latency: number;
    reasoningStatus: string;
    verifierStatus: string;
    errorType: FailureClassification;
  }> = [];

  const latencies: number[] = [];

  for (const item of AUDIT_QUESTIONS_70) {
    const t0 = performance.now();
    const reasoning = analyzeReasoning({ question: item.question });
    const ansResult = await processCerdasCermatQuery({
      question: item.question,
      mode: "NORMAL",
      getGenAI: dummyGetGenAI,
    });
    const dur = performance.now() - t0;
    latencies.push(dur);

    const verifier = verifyAnswer({
      question: item.question,
      answer: ansResult.answer,
      category: ansResult.category,
    });

    const { pass, errorType } = item.validate(ansResult.answer, reasoning);

    if (pass) {
      passedCount++;
      console.log(`[PASS] ${item.id} [${item.category}] (${dur.toFixed(1)}ms): "${ansResult.answer}" [${ansResult.engine}]`);
    } else {
      failedCount++;
      console.error(`[FAIL] ${item.id} [${item.category}] (${dur.toFixed(1)}ms): "${ansResult.answer}" (Expected: "${item.expected}") [${errorType}]`);
      failureList.push({
        id: item.id,
        category: item.category,
        question: item.question,
        expected: item.expected,
        actual: ansResult.answer,
        engine: ansResult.engine,
        latency: Math.round(dur),
        reasoningStatus: reasoning.status,
        verifierStatus: verifier.status,
        errorType,
      });
    }
  }

  const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;

  console.log("\n==================================================");
  console.log(`GENERALIZATION AUDIT #3 RESULTS: ${passedCount}/${AUDIT_QUESTIONS_70.length} PASSED`);
  console.log(`Average Query Latency: ${avgLatency.toFixed(2)}ms`);
  console.log("==================================================");

  if (failureList.length > 0) {
    console.log("\nDETAILED FAILURES:");
    for (const f of failureList) {
      console.log(`- [${f.id}] ${f.category}: "${f.question}" -> Actual: "${f.actual}" | Expected: "${f.expected}" | Error: ${f.errorType}`);
    }
  }

  return {
    total: AUDIT_QUESTIONS_70.length,
    passed: passedCount,
    failed: failedCount,
    failures: failureList,
    avgLatency,
  };
}

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes("runGeneralizationAudit3")) {
  runGeneralizationAudit3().then((res) => {
    if (res.failed > 0) {
      process.exit(1);
    }
  });
}
