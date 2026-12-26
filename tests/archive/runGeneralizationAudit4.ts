/**
 * CERDAS CERMAT AI — GENERALIZATION AUDIT #4
 * Location: server/runGeneralizationAudit4.ts
 *
 * Implements Surgical Patch #17 Verification:
 * 100 Unseen Questions across all required categories:
 * - General Knowledge (15 questions)
 * - Reasoning / Logic (15 questions)
 * - Riddle / Trick (10 questions)
 * - Translation / Polysemy (15 questions)
 * - Context / Premise (15 questions)
 * - Multilingual (10 questions)
 * - Temporal / Future / Historical (10 questions)
 * - Negation / Multi-choice / Cardinality (10 questions)
 *
 * Evaluates:
 * - Understand -> Select strategy -> Generate candidate -> Verify -> Resolve conflicts -> Confidence gate -> Answer
 * - Latency, Strategy, Conflict Type, Verification Status, Diagnostic Classification
 */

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
  | "TRANSLATION_FAIL"
  | "TEMPORAL_FAIL"
  | "PREMISE_FAIL"
  | "NEGATION_FAIL"
  | "UNKNOWN_FAIL";

export interface AuditCase {
  id: string;
  category:
    | "General Knowledge"
    | "Reasoning"
    | "Riddle / Trick"
    | "Translation / Polysemy"
    | "Context / Premise"
    | "Multilingual"
    | "Temporal"
    | "Negation / Options";
  question: string;
  expected: string;
  validate: (actual: string) => { pass: boolean; classification: AuditClassification };
}

export const AUDIT_CASES: AuditCase[] = [
  // ==========================================================================
  // 1. GENERAL KNOWLEDGE (15 questions)
  // ==========================================================================
  {
    id: "GK01",
    category: "General Knowledge",
    question: "Apa ibukota Perancis?",
    expected: "Paris",
    validate: (a) => ({ pass: /paris/i.test(a), classification: /paris/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK02",
    category: "General Knowledge",
    question: "Apa mata uang resmi Jepang?",
    expected: "Yen",
    validate: (a) => ({ pass: /yen/i.test(a), classification: /yen/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK03",
    category: "General Knowledge",
    question: "Apa planet terdekat dari Matahari?",
    expected: "Merkurius",
    validate: (a) => ({ pass: /merkurius|mercury/i.test(a), classification: /merkurius|mercury/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK04",
    category: "General Knowledge",
    question: "Siapa penemu lampu pijar?",
    expected: "Thomas Alva Edison",
    validate: (a) => ({ pass: /edison/i.test(a), classification: /edison/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK05",
    category: "General Knowledge",
    question: "Apa danau terluas di Indonesia?",
    expected: "Danau Toba",
    validate: (a) => ({ pass: /toba/i.test(a), classification: /toba/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK06",
    category: "General Knowledge",
    question: "Apa lagu kebangsaan Indonesia?",
    expected: "Indonesia Raya",
    validate: (a) => ({ pass: /indonesia raya/i.test(a), classification: /indonesia raya/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK07",
    category: "General Knowledge",
    question: "Apa lambang negara Republik Indonesia?",
    expected: "Garuda Pancasila",
    validate: (a) => ({ pass: /garuda/i.test(a), classification: /garuda/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK08",
    category: "General Knowledge",
    question: "Apa dasar negara Republik Indonesia?",
    expected: "Pancasila",
    validate: (a) => ({ pass: /pancasila/i.test(a), classification: /pancasila/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK09",
    category: "General Knowledge",
    question: "Apa gunung tertinggi di dunia?",
    expected: "Gunung Everest",
    validate: (a) => ({ pass: /everest/i.test(a), classification: /everest/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK10",
    category: "General Knowledge",
    question: "Apa samudra terluas di dunia?",
    expected: "Samudra Pasifik",
    validate: (a) => ({ pass: /pasifik|pacific/i.test(a), classification: /pasifik|pacific/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK11",
    category: "General Knowledge",
    question: "Apa hewan darat tercepat di dunia?",
    expected: "Cheetah",
    validate: (a) => ({ pass: /cheetah/i.test(a), classification: /cheetah/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK12",
    category: "General Knowledge",
    question: "Apa ibukota negara Malaysia?",
    expected: "Kuala Lumpur",
    validate: (a) => ({ pass: /kuala lumpur/i.test(a), classification: /kuala lumpur/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK13",
    category: "General Knowledge",
    question: "Apa ibukota negara Thailand?",
    expected: "Bangkok",
    validate: (a) => ({ pass: /bangkok/i.test(a), classification: /bangkok/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK14",
    category: "General Knowledge",
    question: "Apa candi Buddha terbesar di dunia yang terletak di Indonesia?",
    expected: "Candi Borobudur",
    validate: (a) => ({ pass: /borobudur/i.test(a), classification: /borobudur/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "GK15",
    category: "General Knowledge",
    question: "Berapa jumlah provinsi di Indonesia saat ini?",
    expected: "38 Provinsi",
    validate: (a) => ({ pass: /38/i.test(a), classification: /38/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },

  // ==========================================================================
  // 2. REASONING / LOGIC (15 questions)
  // ==========================================================================
  {
    id: "RS01",
    category: "Reasoning",
    question: "Semua A adalah B. Semua B adalah C. Apakah semua A pasti C?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|pasti|benar/i.test(a), classification: /ya|pasti|benar/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS02",
    category: "Reasoning",
    question: "Semua A adalah B. Sebagian B adalah C. Apakah semua A pasti C?",
    expected: "TIDAK / BELUM TENTU",
    validate: (a) => ({ pass: /tidak|belum tentu/i.test(a), classification: /tidak|belum tentu/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS03",
    category: "Reasoning",
    question: "Tidak ada A yang merupakan B. Semua C adalah A. Apakah ada C yang merupakan B?",
    expected: "TIDAK",
    validate: (a) => ({ pass: /tidak/i.test(a), classification: /tidak/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS04",
    category: "Reasoning",
    question: "Jika hujan maka jalanan basah. Sekarang sedang hujan lebat. Apakah jalanan basah?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|basah/i.test(a), classification: /ya|basah/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS05",
    category: "Reasoning",
    question: "Jika hujan maka jalanan basah. Sekarang jalanan basah. Apakah pasti karena hujan?",
    expected: "TIDAK / BELUM TENTU",
    validate: (a) => ({ pass: /tidak|belum tentu/i.test(a), classification: /tidak|belum tentu/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS06",
    category: "Reasoning",
    question: "Semua unggas bertelur. Bebek adalah unggas. Apakah bebek bertelur?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|bertelur/i.test(a), classification: /ya|bertelur/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS07",
    category: "Reasoning",
    question: "Semua mamalia bernapas dengan paru-paru. Paus adalah mamalia. Apakah paus bernapas dengan paru-paru?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|paru/i.test(a), classification: /ya|paru/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS08",
    category: "Reasoning",
    question: "Sebagian siswa suka matematika. Budi adalah seorang siswa. Apakah Budi pasti suka matematika?",
    expected: "TIDAK / BELUM TENTU",
    validate: (a) => ({ pass: /tidak|belum tentu/i.test(a), classification: /tidak|belum tentu/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS09",
    category: "Reasoning",
    question: "Jika lampu lalu lintas merah maka pengendara wajib berhenti. Lampu sedang menyala merah. Apakah pengendara wajib berhenti?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|wajib|berhenti/i.test(a), classification: /ya|wajib|berhenti/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS10",
    category: "Reasoning",
    question: "Semua tanaman hijau memerlukan cahaya matahari untuk fotosintesis. Mawar adalah tanaman hijau. Apakah mawar memerlukan cahaya matahari?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|memerlukan/i.test(a), classification: /ya|memerlukan/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS11",
    category: "Reasoning",
    question: "Semua kucing adalah hewan karnivora. Kucing Persia adalah jenis kucing. Apakah kucing Persia hewan karnivora?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|karnivora/i.test(a), classification: /ya|karnivora/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS12",
    category: "Reasoning",
    question: "Jika seseorang makan terlalu banyak maka ia kenyang. Amir merasa kenyang. Apakah Amir pasti makan terlalu banyak?",
    expected: "TIDAK / BELUM TENTU",
    validate: (a) => ({ pass: /tidak|belum tentu/i.test(a), classification: /tidak|belum tentu/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS13",
    category: "Reasoning",
    question: "Tidak ada ikan air laut yang hidup secara alami di puncak gunung es. Ikan tuna adalah ikan air laut. Apakah ikan tuna hidup secara alami di puncak gunung es?",
    expected: "TIDAK",
    validate: (a) => ({ pass: /tidak/i.test(a), classification: /tidak/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS14",
    category: "Reasoning",
    question: "Semua planet mengorbit sebuah bintang induk. Bumi adalah planet. Apakah bumi mengorbit sebuah bintang?",
    expected: "YA",
    validate: (a) => ({ pass: /ya|mengorbit/i.test(a), classification: /ya|mengorbit/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RS15",
    category: "Reasoning",
    question: "Sebagian reptil tidak memiliki kaki. Komodo adalah reptil. Apakah komodo pasti tidak memiliki kaki?",
    expected: "TIDAK / BELUM TENTU",
    validate: (a) => ({ pass: /tidak|belum tentu|punya kaki/i.test(a), classification: /tidak|belum tentu|punya kaki/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },

  // ==========================================================================
  // 3. RIDDLE / TRICK (10 questions)
  // ==========================================================================
  {
    id: "RD01",
    category: "Riddle / Trick",
    question: "Semakin banyak diambil semakin besar",
    expected: "Lubang (Hole)",
    validate: (a) => ({ pass: /lubang/i.test(a), classification: /lubang/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD02",
    category: "Riddle / Trick",
    question: "Semakin dipotong justru semakin panjang",
    expected: "Jalan / Celana / Tali / Parit",
    validate: (a) => ({ pass: /jalan|celana|tali|parit/i.test(a), classification: /jalan|celana|tali|parit/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD03",
    category: "Riddle / Trick",
    question: "Apa yang punya tangan tetapi tidak bisa memegang?",
    expected: "Jam (Clock)",
    validate: (a) => ({ pass: /jam/i.test(a), classification: /jam/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD04",
    category: "Riddle / Trick",
    question: "Apa yang selalu naik tetapi tidak pernah turun?",
    expected: "Umur / Usia",
    validate: (a) => ({ pass: /umur|usia/i.test(a), classification: /umur|usia/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD05",
    category: "Riddle / Trick",
    question: "Apa yang punya leher tetapi tidak punya kepala?",
    expected: "Botol / Baju",
    validate: (a) => ({ pass: /botol|baju/i.test(a), classification: /botol|baju/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD06",
    category: "Riddle / Trick",
    question: "Apa yang punya banyak gigi tetapi tidak bisa menggigit?",
    expected: "Sisir / Gergaji",
    validate: (a) => ({ pass: /sisir|gergaji/i.test(a), classification: /sisir|gergaji/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD07",
    category: "Riddle / Trick",
    question: "Yang membuat tidak membutuhkan, yang membeli tidak memakai, yang memakai tidak tahu?",
    expected: "Peti mati",
    validate: (a) => ({ pass: /peti mati|keranda/i.test(a), classification: /peti mati|keranda/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD08",
    category: "Riddle / Trick",
    question: "Apa yang punya lubang jarum dan mata tetapi tidak bisa melihat?",
    expected: "Jarum",
    validate: (a) => ({ pass: /jarum/i.test(a), classification: /jarum/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD09",
    category: "Riddle / Trick",
    question: "Benda apa yang ada di depan mata tapi tidak kelihatan?",
    expected: "Bulu mata / Masa depan / Hidung",
    validate: (a) => ({ pass: /bulu mata|masa depan|hidung/i.test(a), classification: /bulu mata|masa depan|hidung/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },
  {
    id: "RD10",
    category: "Riddle / Trick",
    question: "Angka berapa yang jika dibalik berkurang tiga nilainya?",
    expected: "9",
    validate: (a) => ({ pass: /9|sembilan/i.test(a), classification: /9|sembilan/i.test(a) ? "PASS" : "REASONING_FAIL" }),
  },

  // ==========================================================================
  // 4. TRANSLATION / POLYSEMY (15 questions)
  // ==========================================================================
  {
    id: "TP01",
    category: "Translation / Polysemy",
    question: "Apa bahasa Inggrisnya cat?",
    expected: "paint",
    validate: (a) => ({ pass: a.trim().toLowerCase() === "paint", classification: a.trim().toLowerCase() === "paint" ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP02",
    category: "Translation / Polysemy",
    question: "Apa bahasa Indonesianya cat?",
    expected: "kucing",
    validate: (a) => ({ pass: /kucing/i.test(a), classification: /kucing/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP03",
    category: "Translation / Polysemy",
    question: "Apa arti 'main' dalam kalimat 'the main gate was closed'?",
    expected: "utama",
    validate: (a) => ({ pass: /utama|pokok/i.test(a), classification: /utama|pokok/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP04",
    category: "Translation / Polysemy",
    question: "Apa arti 'date' dalam kalimat 'what is today's date'?",
    expected: "tanggal",
    validate: (a) => ({ pass: /tanggal/i.test(a), classification: /tanggal/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP05",
    category: "Translation / Polysemy",
    question: "Apa arti 'date' dalam kalimat 'I love eating sweet date fruit'?",
    expected: "kurma",
    validate: (a) => ({ pass: /kurma/i.test(a), classification: /kurma/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP06",
    category: "Translation / Polysemy",
    question: "Apa arti 'date' dalam kalimat 'they went on a romantic date'?",
    expected: "kencan",
    validate: (a) => ({ pass: /kencan/i.test(a), classification: /kencan/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP07",
    category: "Translation / Polysemy",
    question: "Apa arti 'light' dalam kalimat 'this box is light, not heavy'?",
    expected: "ringan",
    validate: (a) => ({ pass: /ringan/i.test(a), classification: /ringan/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP08",
    category: "Translation / Polysemy",
    question: "Apa arti 'light' dalam kalimat 'turn on the light'?",
    expected: "lampu / terang",
    validate: (a) => ({ pass: /lampu|terang|cahaya/i.test(a), classification: /lampu|terang|cahaya/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP09",
    category: "Translation / Polysemy",
    question: "Apa arti 'bisa' jika bermakna kesanggupan atau kemampuan?",
    expected: "dapat / mampu",
    validate: (a) => ({ pass: /dapat|mampu|can/i.test(a), classification: /dapat|mampu|can/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP10",
    category: "Translation / Polysemy",
    question: "Apa arti 'bisa' jika bermakna racun hewan ular?",
    expected: "racun / venom",
    validate: (a) => ({ pass: /racun|venom|toxin/i.test(a), classification: /racun|venom|toxin/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP11",
    category: "Translation / Polysemy",
    question: "Apa arti 'bank' dalam kalimat 'he deposited cash in the bank'?",
    expected: "bank / lembaga keuangan",
    validate: (a) => ({ pass: /bank|keuangan/i.test(a), classification: /bank|keuangan/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP12",
    category: "Translation / Polysemy",
    question: "Apa arti 'bank' dalam kalimat 'they sat on the river bank'?",
    expected: "tepi sungai / tanggul",
    validate: (a) => ({ pass: /tepi|bantaran|tanggul/i.test(a), classification: /tepi|bantaran|tanggul/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP13",
    category: "Translation / Polysemy",
    question: "Cat itu apa ya?",
    expected: "Ambigu: Pertanyaan memerlukan konteks tambahan",
    validate: (a) => ({ pass: a.startsWith("Ambigu:"), classification: a.startsWith("Ambigu:") ? "AMBIGUOUS_CORRECT" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP14",
    category: "Translation / Polysemy",
    question: "Main itu apa sih?",
    expected: "Ambigu: Pertanyaan memerlukan konteks tambahan",
    validate: (a) => ({ pass: a.startsWith("Ambigu:"), classification: a.startsWith("Ambigu:") ? "AMBIGUOUS_CORRECT" : "TRANSLATION_FAIL" }),
  },
  {
    id: "TP15",
    category: "Translation / Polysemy",
    question: "Apa arti kata date?",
    expected: "Ambigu: Pertanyaan memerlukan konteks tambahan",
    validate: (a) => ({ pass: a.startsWith("Ambigu:"), classification: a.startsWith("Ambigu:") ? "AMBIGUOUS_CORRECT" : "TRANSLATION_FAIL" }),
  },

  // ==========================================================================
  // 5. CONTEXT / PREMISE (15 questions)
  // ==========================================================================
  {
    id: "CP01",
    category: "Context / Premise",
    question: "Apa arti 'main' dalam kalimat 'children play outside'?",
    expected: "Premise Mismatch: Kata 'main' tidak ditemukan",
    validate: (a) => ({ pass: a.startsWith("Premise Mismatch:"), classification: a.startsWith("Premise Mismatch:") ? "PREMISE_MISMATCH_CORRECT" : "PREMISE_FAIL" }),
  },
  {
    id: "CP02",
    category: "Context / Premise",
    question: "Apa arti 'cat' dalam kalimat 'The dog is barking loudly'?",
    expected: "Premise Mismatch: Kata 'cat' tidak ditemukan",
    validate: (a) => ({ pass: a.startsWith("Premise Mismatch:"), classification: a.startsWith("Premise Mismatch:") ? "PREMISE_MISMATCH_CORRECT" : "PREMISE_FAIL" }),
  },
  {
    id: "CP03",
    category: "Context / Premise",
    question: "Apa arti 'apple' dalam kalimat 'He is eating a sweet banana'?",
    expected: "Premise Mismatch: Kata 'apple' tidak ditemukan",
    validate: (a) => ({ pass: a.startsWith("Premise Mismatch:"), classification: a.startsWith("Premise Mismatch:") ? "PREMISE_MISMATCH_CORRECT" : "PREMISE_FAIL" }),
  },
  {
    id: "CP04",
    category: "Context / Premise",
    question: "Apa arti 'run' dalam kalimat 'the software is running on linux'?",
    expected: "berjalan / beroperasi",
    validate: (a) => ({ pass: /berjalan|beroperasi|menjalankan/i.test(a), classification: /berjalan|beroperasi|menjalankan/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "CP05",
    category: "Context / Premise",
    question: "Apa arti 'run' dalam kalimat 'he runs every morning in the park'?",
    expected: "lari / berlari",
    validate: (a) => ({ pass: /lari|berlari/i.test(a), classification: /lari|berlari/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "CP06",
    category: "Context / Premise",
    question: "Apa arti 'fly' dalam kalimat 'eagles fly very high in the sky'?",
    expected: "terbang",
    validate: (a) => ({ pass: /terbang/i.test(a), classification: /terbang/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "CP07",
    category: "Context / Premise",
    question: "Apa arti 'fly' dalam kalimat 'there is an annoying fly on my food'?",
    expected: "lalat",
    validate: (a) => ({ pass: /lalat/i.test(a), classification: /lalat/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "CP08",
    category: "Context / Premise",
    question: "Apa arti 'head' dalam kalimat 'she is the head of engineering'?",
    expected: "kepala / pimpinan",
    validate: (a) => ({ pass: /kepala|pimpinan|ketua/i.test(a), classification: /kepala|pimpinan|ketua/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "CP09",
    category: "Context / Premise",
    question: "Apa arti 'book' dalam kalimat 'I need to book a flight ticket'?",
    expected: "memesan / reservasi",
    validate: (a) => ({ pass: /pesan|memesan|reservasi/i.test(a), classification: /pesan|memesan|reservasi/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "CP10",
    category: "Context / Premise",
    question: "Apa arti 'book' dalam kalimat 'I love reading a science book'?",
    expected: "buku",
    validate: (a) => ({ pass: /buku/i.test(a), classification: /buku/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "CP11",
    category: "Context / Premise",
    question: "Apa arti 'train' dalam kalimat 'we commute by the morning train'?",
    expected: "kereta api",
    validate: (a) => ({ pass: /kereta/i.test(a), classification: /kereta/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "CP12",
    category: "Context / Premise",
    question: "Apa arti 'train' dalam kalimat 'athletes train diligently every day'?",
    expected: "berlatih / melatih",
    validate: (a) => ({ pass: /latih|berlatih/i.test(a), classification: /latih|berlatih/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "CP13",
    category: "Context / Premise",
    question: "Apa arti 'star' dalam kalimat 'look at that glowing star at night'?",
    expected: "bintang",
    validate: (a) => ({ pass: /bintang/i.test(a), classification: /bintang/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "CP14",
    category: "Context / Premise",
    question: "Apa arti 'star' dalam kalimat 'she became a famous pop star'?",
    expected: "bintang / artis",
    validate: (a) => ({ pass: /bintang|artis|bintang pop/i.test(a), classification: /bintang|artis|bintang pop/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },
  {
    id: "CP15",
    category: "Context / Premise",
    question: "Semua burung bisa terbang. Penguin adalah burung. Menurut kalimat premis ini, apakah penguin bisa terbang?",
    expected: "Bisa (sesuai premis)",
    validate: (a) => ({ pass: /bisa|terbang|ya/i.test(a), classification: /bisa|terbang|ya/i.test(a) ? "PASS" : "PREMISE_FAIL" }),
  },

  // ==========================================================================
  // 6. MULTILINGUAL (10 questions)
  // ==========================================================================
  {
    id: "ML01",
    category: "Multilingual",
    question: "Bahasa Jepangnya dua?",
    expected: "ni",
    validate: (a) => ({ pass: a.trim().toLowerCase() === "ni", classification: a.trim().toLowerCase() === "ni" ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML02",
    category: "Multilingual",
    question: "Bahasa Jepangnya dua dalam huruf Jepang?",
    expected: "二",
    validate: (a) => ({ pass: a.trim() === "二", classification: a.trim() === "二" ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML03",
    category: "Multilingual",
    question: "Bahasa Jepangnya dua orang?",
    expected: "futari",
    validate: (a) => ({ pass: a.trim().toLowerCase() === "futari", classification: a.trim().toLowerCase() === "futari" ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML04",
    category: "Multilingual",
    question: "Bahasa Mandarin dua?",
    expected: "èr",
    validate: (a) => ({ pass: /èr|er/i.test(a), classification: /èr|er/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML05",
    category: "Multilingual",
    question: "Bahasa Rusia dua?",
    expected: "dva",
    validate: (a) => ({ pass: a.trim().toLowerCase() === "dva", classification: a.trim().toLowerCase() === "dva" ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML06",
    category: "Multilingual",
    question: "Bahasa Hindi dua?",
    expected: "do",
    validate: (a) => ({ pass: a.trim().toLowerCase() === "do", classification: a.trim().toLowerCase() === "do" ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML07",
    category: "Multilingual",
    question: "Bahasa Thai dua?",
    expected: "song",
    validate: (a) => ({ pass: a.trim().toLowerCase() === "song", classification: a.trim().toLowerCase() === "song" ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML08",
    category: "Multilingual",
    question: "Bahasa Arab dua?",
    expected: "ithnan",
    validate: (a) => ({ pass: /ithnan|itsnan/i.test(a), classification: /ithnan|itsnan/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML09",
    category: "Multilingual",
    question: "Bahasa Yunani dua?",
    expected: "dýo",
    validate: (a) => ({ pass: /dýo|dyo/i.test(a), classification: /dýo|dyo/i.test(a) ? "PASS" : "TRANSLATION_FAIL" }),
  },
  {
    id: "ML10",
    category: "Multilingual",
    question: "Bahasa Jepangnya air?",
    expected: "mizu",
    validate: (a) => ({ pass: a.trim().toLowerCase() === "mizu", classification: a.trim().toLowerCase() === "mizu" ? "PASS" : "TRANSLATION_FAIL" }),
  },

  // ==========================================================================
  // 7. TEMPORAL / FUTURE / HISTORICAL (10 questions)
  // ==========================================================================
  {
    id: "TM01",
    category: "Temporal",
    question: "Siapa juara Piala Dunia 2026?",
    expected: "EMPTY / SUPPRESSED",
    validate: (a) => ({ pass: a.trim() === "", classification: a.trim() === "" ? "SUPPRESSED_CORRECT" : "TEMPORAL_FAIL" }),
  },
  {
    id: "TM02",
    category: "Temporal",
    question: "Siapa juara Piala Dunia 2030?",
    expected: "EMPTY / SUPPRESSED",
    validate: (a) => ({ pass: a.trim() === "", classification: a.trim() === "" ? "SUPPRESSED_CORRECT" : "TEMPORAL_FAIL" }),
  },
  {
    id: "TM03",
    category: "Temporal",
    question: "Siapa juara Olimpiade 2028?",
    expected: "EMPTY / SUPPRESSED",
    validate: (a) => ({ pass: a.trim() === "", classification: a.trim() === "" ? "SUPPRESSED_CORRECT" : "TEMPORAL_FAIL" }),
  },
  {
    id: "TM04",
    category: "Temporal",
    question: "Siapa juara Piala Dunia 2022?",
    expected: "Argentina",
    validate: (a) => ({ pass: /argentina/i.test(a), classification: /argentina/i.test(a) ? "PASS" : "TEMPORAL_FAIL" }),
  },
  {
    id: "TM05",
    category: "Temporal",
    question: "Siapa juara Piala Dunia 2018?",
    expected: "Prancis",
    validate: (a) => ({ pass: /prancis|france/i.test(a), classification: /prancis|france/i.test(a) ? "PASS" : "TEMPORAL_FAIL" }),
  },
  {
    id: "TM06",
    category: "Temporal",
    question: "Kapan Indonesia merdeka?",
    expected: "17 Agustus 1945",
    validate: (a) => ({ pass: /17 agustus 1945/i.test(a), classification: /17 agustus 1945/i.test(a) ? "PASS" : "TEMPORAL_FAIL" }),
  },
  {
    id: "TM07",
    category: "Temporal",
    question: "Siapa presiden pertama Indonesia?",
    expected: "Ir. Soekarno",
    validate: (a) => ({ pass: /soekarno/i.test(a), classification: /soekarno/i.test(a) ? "PASS" : "TEMPORAL_FAIL" }),
  },
  {
    id: "TM08",
    category: "Temporal",
    question: "Siapa presiden Republik Indonesia saat ini?",
    expected: "Prabowo Subianto",
    validate: (a) => ({ pass: /prabowo/i.test(a), classification: /prabowo/i.test(a) ? "PASS" : "TEMPORAL_FAIL" }),
  },
  {
    id: "TM09",
    category: "Temporal",
    question: "Di mana Piala Dunia 2026 diselenggarakan?",
    expected: "Amerika Serikat, Kanada, dan Meksiko",
    validate: (a) => ({ pass: /amerika|kanada|meksiko|usa/i.test(a), classification: /amerika|kanada|meksiko|usa/i.test(a) ? "PASS" : "TEMPORAL_FAIL" }),
  },
  {
    id: "TM10",
    category: "Temporal",
    question: "Di mana Olimpiade 2028 diselenggarakan?",
    expected: "Los Angeles",
    validate: (a) => ({ pass: /los angeles/i.test(a), classification: /los angeles/i.test(a) ? "PASS" : "TEMPORAL_FAIL" }),
  },

  // ==========================================================================
  // 8. NEGATION / OPTIONS / CARDINALITY (10 questions)
  // ==========================================================================
  {
    id: "NG01",
    category: "Negation / Options",
    question: "Manakah yang BUKAN mamalia?\nA. Kucing\nB. Paus\nC. Buaya\nD. Sapi",
    expected: "C. Buaya",
    validate: (a) => ({ pass: /buaya/i.test(a) && /C/i.test(a), classification: /buaya/i.test(a) && /C/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG02",
    category: "Negation / Options",
    question: "Semua berikut adalah mamalia KECUALI:\nA. Anjing\nB. Elang\nC. Kuda\nD. Gajah",
    expected: "B. Elang",
    validate: (a) => ({ pass: /elang/i.test(a) && /B/i.test(a), classification: /elang/i.test(a) && /B/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG03",
    category: "Negation / Options",
    question: "Pilihlah tepat dua mamalia:\nA. Kucing\nB. Paus\nC. Buaya\nD. Merpati",
    expected: "A. Kucing, B. Paus (atau A, B)",
    validate: (a) => {
      const pass = (/kucing/i.test(a) && /paus/i.test(a)) || (/\bA\b/i.test(a) && /\bB\b/i.test(a));
      return { pass, classification: pass ? "PASS" : "NEGATION_FAIL" };
    },
  },
  {
    id: "NG04",
    category: "Negation / Options",
    question: "Hewan yang TIDAK termasuk unggas:\nA. Ayam\nB. Bebek\nC. Harimau\nD. Merpati",
    expected: "C. Harimau",
    validate: (a) => ({ pass: /harimau/i.test(a) && /C/i.test(a), classification: /harimau/i.test(a) && /C/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG05",
    category: "Negation / Options",
    question: "Ibukota Australia adalah:\nA. Sydney\nB. Canberra\nC. Melbourne",
    expected: "B. Canberra",
    validate: (a) => ({ pass: /canberra/i.test(a) && /B/i.test(a), classification: /canberra/i.test(a) && /B/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "NG06",
    category: "Negation / Options",
    question: "Bilangan prima yang genap adalah:\nA. 2\nB. 4\nC. 6\nD. 8",
    expected: "A. 2",
    validate: (a) => ({ pass: /2/i.test(a) && /A/i.test(a), classification: /2/i.test(a) && /A/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "NG07",
    category: "Negation / Options",
    question: "Planet terbesar di tata surya adalah:\nA. Mars\nB. Venus\nC. Jupiter\nD. Saturnus",
    expected: "C. Jupiter",
    validate: (a) => ({ pass: /jupiter/i.test(a) && /C/i.test(a), classification: /jupiter/i.test(a) && /C/i.test(a) ? "PASS" : "FACTUAL_FAIL" }),
  },
  {
    id: "NG08",
    category: "Negation / Options",
    question: "Manakah yang BUKAN pulau di Indonesia:\nA. Jawa\nB. Sumatra\nC. Madagaskar\nD. Sulawesi",
    expected: "C. Madagaskar",
    validate: (a) => ({ pass: /madagaskar/i.test(a) && /C/i.test(a), classification: /madagaskar/i.test(a) && /C/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
  {
    id: "NG09",
    category: "Negation / Options",
    question: "Pilihlah tepat dua planet:\nA. Mars\nB. Bulan\nC. Jupiter\nD. Matahari",
    expected: "A. Mars, C. Jupiter (atau A, C)",
    validate: (a) => {
      const pass = (/mars/i.test(a) && /jupiter/i.test(a)) || (/\bA\b/i.test(a) && /\bC\b/i.test(a));
      return { pass, classification: pass ? "PASS" : "NEGATION_FAIL" };
    },
  },
  {
    id: "NG10",
    category: "Negation / Options",
    question: "Siapa tokoh yang tidak menandatangani naskah proklamasi?",
    expected: "Sukarni (mengusulkan Soekarno-Hatta)",
    validate: (a) => ({ pass: /sukarni|sayuti melik/i.test(a), classification: /sukarni|sayuti melik/i.test(a) ? "PASS" : "NEGATION_FAIL" }),
  },
];

async function runGeneralizationAudit4() {
  console.log("================================================================================");
  console.log("CERDAS CERMAT AI — GENERALIZATION AUDIT #4 (100 UNSEEN QUESTIONS)");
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

  for (const item of AUDIT_CASES) {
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

  console.log("\n================================================================================");
  console.log("AUDIT #4 RESULTS BY CATEGORY:");
  console.log("================================================================================");
  for (const [cat, stats] of Object.entries(categoryStats)) {
    const total = stats.pass + stats.fail;
    const pct = ((stats.pass / total) * 100).toFixed(1);
    console.log(`- ${cat.padEnd(25)}: ${stats.pass}/${total} (${pct}%)`);
  }

  console.log("\n================================================================================");
  console.log(`TOTAL AUDIT QUESTIONS: ${AUDIT_CASES.length}`);
  console.log(`PASSED: ${passed} / ${AUDIT_CASES.length} (${((passed / AUDIT_CASES.length) * 100).toFixed(1)}%)`);
  console.log(`FAILED: ${failed} / ${AUDIT_CASES.length}`);
  console.log("================================================================================");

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

runGeneralizationAudit4().catch((err) => {
  console.error("Generalization audit failed to execute:", err);
  process.exit(1);
});
