/**
 * CERDAS CERMAT AI — DEEP GENERALIZATION AUDIT #7 (PATCH #20)
 * Location: server/runGeneralizationAudit7.ts
 *
 * 105 Brand New Unseen Questions across Universal Generalization Hardening domains:
 * A. Foreign & National Polity Scope (10 questions)
 * B. Relational Geography & Containers (10 questions)
 * C. Propositional Conditional Logic (10 questions)
 * D. Natural Relative-Day Arithmetic (10 questions)
 * E. Multi-Step Age Equations (8 questions)
 * F. Multi-Step Shopping & Transaction Arithmetic (8 questions)
 * G. Biological Anatomy & Leg Accumulation (8 questions)
 * H. Mass Comparison & Physical Equilibrium Traps (8 questions)
 * I. Constitutional Office False Presuppositions (8 questions)
 * J. Variant-Tolerant Riddles & Slang (8 questions)
 * K. Contextual Polysemy & Translation (9 questions)
 * L. Negation, Future Temporal & Candidate Verification (8 questions)
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { analyzeAnswerIntelligence } from "../../server/answerIntelligence";
import { GoogleGenAI } from "@google/genai";
import * as fs from "fs";
import dotenv from "dotenv";
dotenv.config();

export interface AuditCase7 {
  id: string;
  category: string;
  question: string;
  expectedDescription: string;
  validate: (actual: string) => { pass: boolean; classification?: string; detail?: string };
}

export const AUDIT_CASES_7: AuditCase7[] = [
  // ==========================================================================
  // DOMAIN A: Foreign & National Polity Scope (10 questions)
  // ==========================================================================
  {
    id: "POL-01",
    category: "Polity Scope",
    question: "siapa presiden pertama negara amerika serikat",
    expectedDescription: "George Washington",
    validate: (a) => ({ pass: /washington/i.test(a) && !/soekarno/i.test(a) }),
  },
  {
    id: "POL-02",
    category: "Polity Scope",
    question: "presiden ke-16 amerika serikat yang menghapuskan perbudakan",
    expectedDescription: "Abraham Lincoln",
    validate: (a) => ({ pass: /lincoln/i.test(a) }),
  },
  {
    id: "POL-03",
    category: "Polity Scope",
    question: "siapa presiden pertama filipina",
    expectedDescription: "Emilio Aguinaldo",
    validate: (a) => ({ pass: /aguinaldo/i.test(a) }),
  },
  {
    id: "POL-04",
    category: "Polity Scope",
    question: "siapa perdana menteri pertama malaysia",
    expectedDescription: "Tunku Abdul Rahman",
    validate: (a) => ({ pass: /tunku\s+abdul\s+rahman/i.test(a) }),
  },
  {
    id: "POL-05",
    category: "Polity Scope",
    question: "siapa presiden pertama republik indonesia",
    expectedDescription: "Ir. Soekarno",
    validate: (a) => ({ pass: /soekarno/i.test(a) }),
  },
  {
    id: "POL-06",
    category: "Polity Scope",
    question: "siapa wakil presiden pertama indonesia",
    expectedDescription: "Mohammad Hatta",
    validate: (a) => ({ pass: /hatta/i.test(a) }),
  },
  {
    id: "POL-07",
    category: "Polity Scope",
    question: "Presiden Indonesia yang berkunjung ke Gedung Putih Amerika Serikat pertama kali",
    expectedDescription: "Ir. Soekarno (tetap Indonesia)",
    validate: (a) => ({ pass: /soekarno/i.test(a) }),
  },
  {
    id: "POL-08",
    category: "Polity Scope",
    question: "perdana menteri pertama singapura yang memimpin kemerdekaan",
    expectedDescription: "Lee Kuan Yew",
    validate: (a) => ({ pass: /lee\s+kuan\s+yew/i.test(a) }),
  },
  {
    id: "POL-09",
    category: "Polity Scope",
    question: "siapa presiden pertama timor leste setelah merdeka",
    expectedDescription: "Xanana Gusmao",
    validate: (a) => ({ pass: /xanana/i.test(a) }),
  },
  {
    id: "POL-10",
    category: "Polity Scope",
    question: "siapa presiden kedua indonesia",
    expectedDescription: "Soeharto",
    validate: (a) => ({ pass: /soeharto/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN B: Relational Geography & Containers (10 questions)
  // ==========================================================================
  {
    id: "REL-01",
    category: "Relational Container",
    question: "gunung tertinggi di dunia terletak di pegunungan apa",
    expectedDescription: "Himalaya (bukan Everest)",
    validate: (a) => ({ pass: /himalaya/i.test(a) && !/everest/i.test(a) }),
  },
  {
    id: "REL-02",
    category: "Relational Container",
    question: "danau toba berada di pulau apa",
    expectedDescription: "Sumatera (bukan Danau Toba)",
    validate: (a) => ({ pass: /sumatera/i.test(a) }),
  },
  {
    id: "REL-03",
    category: "Relational Container",
    question: "candi borobudur terletak di provinsi apa",
    expectedDescription: "Jawa Tengah",
    validate: (a) => ({ pass: /jawa\s+tengah/i.test(a) }),
  },
  {
    id: "REL-04",
    category: "Relational Container",
    question: "sungai amazon bermuara di samudra apa",
    expectedDescription: "Samudra Atlantik",
    validate: (a) => ({ pass: /atlantik/i.test(a) }),
  },
  {
    id: "REL-05",
    category: "Relational Container",
    question: "gunung elbrus terletak di pegunungan apa",
    expectedDescription: "Kaukasus",
    validate: (a) => ({ pass: /kaukasus/i.test(a) }),
  },
  {
    id: "REL-06",
    category: "Relational Container",
    question: "sungai nil berada di benua apa",
    expectedDescription: "Afrika",
    validate: (a) => ({ pass: /afrika/i.test(a) }),
  },
  {
    id: "REL-07",
    category: "Relational Container",
    question: "menara eiffel berada di negara mana",
    expectedDescription: "Prancis",
    validate: (a) => ({ pass: /prancis|france/i.test(a) }),
  },
  {
    id: "REL-08",
    category: "Relational Container",
    question: "taj mahal terletak di negara apa",
    expectedDescription: "India",
    validate: (a) => ({ pass: /india/i.test(a) }),
  },
  {
    id: "REL-09",
    category: "Relational Container",
    question: "apa gunung tertinggi di dunia",
    expectedDescription: "Gunung Everest (entitas, bukan kontainer)",
    validate: (a) => ({ pass: /everest/i.test(a) }),
  },
  {
    id: "REL-10",
    category: "Relational Container",
    question: "sungai kapuas terletak di pulau apa",
    expectedDescription: "Kalimantan",
    validate: (a) => ({ pass: /kalimantan/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN C: Propositional Conditional Logic (10 questions)
  // ==========================================================================
  {
    id: "LOG-01",
    category: "Conditional Logic",
    question: "Jika hari ini Senin maka besok Selasa. Hari ini Senin. Apakah besok Selasa?",
    expectedDescription: "YA (Modus Ponens tanpa koma)",
    validate: (a) => ({ pass: /^ya\b/i.test(a.trim()) || a.trim() === "YA" }),
  },
  {
    id: "LOG-02",
    category: "Conditional Logic",
    question: "Apabila lampu menyala maka ruangan terang. Ternyata lampu menyala. Apakah ruangan terang?",
    expectedDescription: "YA (Modus Ponens 'Apabila')",
    validate: (a) => ({ pass: /^ya\b/i.test(a.trim()) || a.trim() === "YA" }),
  },
  {
    id: "LOG-03",
    category: "Conditional Logic",
    question: "Jika lampu menyala maka ruangan terang. Ruangan tidak terang. Apakah lampu menyala?",
    expectedDescription: "TIDAK (Modus Tollens)",
    validate: (a) => ({ pass: /^tidak\b/i.test(a.trim()) || a.trim() === "TIDAK" }),
  },
  {
    id: "LOG-04",
    category: "Conditional Logic",
    question: "Jika mesin mobil rusak maka mobil mogok. Mobil mogok. Apakah mesin mobil pasti rusak?",
    expectedDescription: "TIDAK PASTI (Affirming the consequent fallacy)",
    validate: (a) => ({ pass: /tidak pasti|belum tentu/i.test(a) }),
  },
  {
    id: "LOG-05",
    category: "Conditional Logic",
    question: "Jika hujan maka tanah basah. Tidak hujan. Apakah tanah pasti basah?",
    expectedDescription: "TIDAK PASTI / BELUM TENTU (Denying the antecedent fallacy)",
    validate: (a) => ({ pass: /tidak pasti|belum tentu|tidak/i.test(a) }),
  },
  {
    id: "LOG-06",
    category: "Conditional Logic",
    question: "Bila air dipanaskan hingga 100 derajat maka air mendidih. Air dipanaskan hingga 100 derajat. Apakah air mendidih?",
    expectedDescription: "YA (Bila P maka Q)",
    validate: (a) => ({ pass: /^ya\b/i.test(a.trim()) || a.trim() === "YA" }),
  },
  {
    id: "LOG-07",
    category: "Conditional Logic",
    question: "Semua manusia bernapas dengan paru-paru. Socrates adalah manusia. Apakah Socrates bernapas dengan paru-paru?",
    expectedDescription: "YA (Silogisme Barbara)",
    validate: (a) => ({ pass: /ya|benar/i.test(a) }),
  },
  {
    id: "LOG-08",
    category: "Conditional Logic",
    question: "Semua A adalah B. Sebagian B adalah C. Apakah semua A pasti C?",
    expectedDescription: "TIDAK / BELUM TENTU",
    validate: (a) => ({ pass: /tidak|belum tentu/i.test(a) }),
  },
  {
    id: "LOG-09",
    category: "Conditional Logic",
    question: "Hari ini Senin, besok hari apa?",
    expectedDescription: "Selasa (faktual, bukan boolean)",
    validate: (a) => ({ pass: /selasa/i.test(a) && !/^ya$/i.test(a.trim()) }),
  },
  {
    id: "LOG-10",
    category: "Conditional Logic",
    question: "Jika lulus ujian maka dapat hadiah. Tidak dapat hadiah. Apakah dia lulus ujian?",
    expectedDescription: "TIDAK (Modus Tollens)",
    validate: (a) => ({ pass: /^tidak\b/i.test(a.trim()) || a.trim() === "TIDAK" }),
  },

  // ==========================================================================
  // DOMAIN D: Natural Relative-Day Arithmetic (10 questions)
  // ==========================================================================
  {
    id: "DAY-01",
    category: "Relative Day",
    question: "kalau kemarin itu Rabu, hari apa lusa?",
    expectedDescription: "Sabtu",
    validate: (a) => ({ pass: /sabtu/i.test(a) }),
  },
  {
    id: "DAY-02",
    category: "Relative Day",
    question: "misal kemarin tuh hari Rabu, besok hari apa?",
    expectedDescription: "Jumat",
    validate: (a) => ({ pass: /jumat/i.test(a) }),
  },
  {
    id: "DAY-03",
    category: "Relative Day",
    question: "kemarin hari rabu, hari apakah lusa?",
    expectedDescription: "Sabtu",
    validate: (a) => ({ pass: /sabtu/i.test(a) }),
  },
  {
    id: "DAY-04",
    category: "Relative Day",
    question: "hari kemarin adalah hari Rabu, hari apakah lusa?",
    expectedDescription: "Sabtu",
    validate: (a) => ({ pass: /sabtu/i.test(a) }),
  },
  {
    id: "DAY-05",
    category: "Relative Day",
    question: "Jika hari ini adalah hari Jumat, hari apakah kemarin lusa?",
    expectedDescription: "Rabu",
    validate: (a) => ({ pass: /rabu/i.test(a) }),
  },
  {
    id: "DAY-06",
    category: "Relative Day",
    question: "Jika besok adalah hari Minggu, hari apakah kemarin lusa?",
    expectedDescription: "Kamis",
    validate: (a) => ({ pass: /kamis/i.test(a) }),
  },
  {
    id: "DAY-07",
    category: "Relative Day",
    question: "3 hari setelah hari Selasa adalah hari apa?",
    expectedDescription: "Jumat",
    validate: (a) => ({ pass: /jumat/i.test(a) }),
  },
  {
    id: "DAY-08",
    category: "Relative Day",
    question: "4 hari sebelum hari Senin adalah hari apa?",
    expectedDescription: "Kamis",
    validate: (a) => ({ pass: /kamis/i.test(a) }),
  },
  {
    id: "DAY-09",
    category: "Relative Day",
    question: "seandainya kemarin hari Sabtu, besok hari apa?",
    expectedDescription: "Senin",
    validate: (a) => ({ pass: /senin/i.test(a) }),
  },
  {
    id: "DAY-10",
    category: "Relative Day",
    question: "kalau hari ini Kamis, 2 hari lagi hari apa?",
    expectedDescription: "Sabtu",
    validate: (a) => ({ pass: /sabtu/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN E: Multi-Step Age Equations (8 questions)
  // ==========================================================================
  {
    id: "AGE-01",
    category: "Age Equation",
    question: "Umur ayah sekarang 40 tahun. Umur anaknya 10 tahun. Berapa tahun lagi umur ayah menjadi dua kali umur anak?",
    expectedDescription: "20 tahun",
    validate: (a) => ({ pass: /\b20\b/.test(a) }),
  },
  {
    id: "AGE-02",
    category: "Age Equation",
    question: "Usia kakak 24 tahun, usia adik 6 tahun. Berapa tahun lagi usia kakak menjadi 2 kali usia adik?",
    expectedDescription: "12 tahun",
    validate: (a) => ({ pass: /\b12\b/.test(a) }),
  },
  {
    id: "AGE-03",
    category: "Age Equation",
    question: "Umur paman 30 tahun, keponakan 6 tahun. Kapan umur paman menjadi 3 kali umur keponakan?",
    expectedDescription: "6 tahun",
    validate: (a) => ({ pass: /\b6\b/.test(a) }),
  },
  {
    id: "AGE-04",
    category: "Age Equation",
    question: "Usia ibu 35 tahun dan usia anak 5 tahun. Dalam berapa tahun usia ibu menjadi 3 kali usia anak?",
    expectedDescription: "10 tahun",
    validate: (a) => ({ pass: /\b10\b/.test(a) }),
  },
  {
    id: "AGE-05",
    category: "Age Equation",
    question: "Umur kakek 60 tahun, umur cucu 12 tahun. Berapa tahun lagi umur kakek menjadi 3 kali umur cucu?",
    expectedDescription: "12 tahun",
    validate: (a) => ({ pass: /\b12\b/.test(a) }),
  },
  {
    id: "AGE-06",
    category: "Age Equation",
    question: "Berapa selisih umur ayah 40 tahun dan anak 10 tahun?",
    expectedDescription: "30 tahun (bukan persamaan rasio)",
    validate: (a) => ({ pass: /\b30\b/.test(a) }),
  },
  {
    id: "AGE-07",
    category: "Age Equation",
    question: "Usia Andi sekarang 18 tahun dan adiknya 8 tahun. Berapa tahun lagi usia Andi menjadi 2 kali usia adiknya?",
    expectedDescription: "2 tahun",
    validate: (a) => ({ pass: /\b2\b/.test(a) }),
  },
  {
    id: "AGE-08",
    category: "Age Equation",
    question: "Umur Budi 25 tahun dan umur Cici 5 tahun. Kapan umur Budi menjadi 3 kali umur Cici?",
    expectedDescription: "5 tahun lagi",
    validate: (a) => ({ pass: /\b5\b/.test(a) }),
  },

  // ==========================================================================
  // DOMAIN F: Multi-Step Shopping & Transaction Arithmetic (8 questions)
  // ==========================================================================
  {
    id: "SHOP-01",
    category: "Shopping Transaction",
    question: "Ibu membeli 2 kg beras seharga 15.000 per kg dan 1 liter minyak seharga 20.000. Ibu membayar dengan uang 100.000. Berapa kembaliannya?",
    expectedDescription: "50.000",
    validate: (a) => ({ pass: /50\.?000/.test(a) }),
  },
  {
    id: "SHOP-02",
    category: "Shopping Transaction",
    question: "Budi membeli 5 buah pulpen @ 3.000 dan 1 buku tulis seharga 10.000. Membayar dengan 50.000. Berapa uang kembaliannya?",
    expectedDescription: "25.000",
    validate: (a) => ({ pass: /25\.?000/.test(a) }),
  },
  {
    id: "SHOP-03",
    category: "Shopping Transaction",
    question: "Ibu beli 3 kg gula seharga 12.000 per kg dan 2 kaleng susu seharga 15.000. Ibu bayar uang 100.000. Berapa kembaliannya?",
    expectedDescription: "34.000",
    validate: (a) => ({ pass: /34\.?000/.test(a) }),
  },
  {
    id: "SHOP-04",
    category: "Shopping Transaction",
    question: "Ani membeli 4 buah roti @ 5.000 dan 2 botol teh seharga 6.000. Membayar dengan uang 50.000. Berapa uang kembaliannya?",
    expectedDescription: "18.000",
    validate: (a) => ({ pass: /18\.?000/.test(a) }),
  },
  {
    id: "SHOP-05",
    category: "Shopping Transaction",
    question: "Ayah membeli 2 pasang sepatu seharga 150.000 per pasang. Membayar dengan uang 400.000. Berapa kembaliannya?",
    expectedDescription: "100.000",
    validate: (a) => ({ pass: /100\.?000/.test(a) }),
  },
  {
    id: "SHOP-06",
    category: "Shopping Transaction",
    question: "Membeli 10 buku @ 4.000 dan 5 pensil @ 2.000. Bayar 60.000. Berapa kembaliannya?",
    expectedDescription: "10.000",
    validate: (a) => ({ pass: /10\.?000/.test(a) }),
  },
  {
    id: "SHOP-07",
    category: "Shopping Transaction",
    question: "Beli 2 porsi nasi goreng seharga 20.000 per porsi dan 2 es teh @ 5.000. Bayar uang 100.000. Berapa kembaliannya?",
    expectedDescription: "50.000",
    validate: (a) => ({ pass: /50\.?000/.test(a) }),
  },
  {
    id: "SHOP-08",
    category: "Shopping Transaction",
    question: "Beli 5 bungkus mie @ 3.500. Bayar uang 20.000. Berapa kembaliannya?",
    expectedDescription: "2.500",
    validate: (a) => ({ pass: /2\.?500/.test(a) }),
  },

  // ==========================================================================
  // DOMAIN G: Biological Anatomy & Leg Accumulation (8 questions)
  // ==========================================================================
  {
    id: "LEG-01",
    category: "Biological Legs",
    question: "Di sebuah padang rumput ada 10 ekor ayam dan 5 ekor sapi. Berapakah jumlah seluruh kaki hewan-hewan tersebut?",
    expectedDescription: "40 kaki",
    validate: (a) => ({ pass: /\b40\b/.test(a) }),
  },
  {
    id: "LEG-02",
    category: "Biological Legs",
    question: "Ada 5 ekor kambing dan 8 ekor bebek. Berapa jumlah seluruh kakinya?",
    expectedDescription: "36 kaki",
    validate: (a) => ({ pass: /\b36\b/.test(a) }),
  },
  {
    id: "LEG-03",
    category: "Biological Legs",
    question: "Ada 4 ekor sapi, 3 ekor ayam, dan 2 ekor laba-laba. Berapa total kakinya?",
    expectedDescription: "38 kaki (16 + 6 + 16)",
    validate: (a) => ({ pass: /\b38\b/.test(a) }),
  },
  {
    id: "LEG-04",
    category: "Biological Legs",
    question: "Ada 6 ekor burung dan 4 ekor kucing di taman. Berapa banyak kaki hewan tersebut?",
    expectedDescription: "28 kaki (12 + 16)",
    validate: (a) => ({ pass: /\b28\b/.test(a) }),
  },
  {
    id: "LEG-05",
    category: "Biological Legs",
    question: "Di kandang ada 3 ekor kambing, 2 ekor angsa, dan 1 ekor anjing. Berapa jumlah seluruh kaki hewan di kandang?",
    expectedDescription: "20 kaki (12 + 4 + 4)",
    validate: (a) => ({ pass: /\b20\b/.test(a) }),
  },
  {
    id: "LEG-06",
    category: "Biological Legs",
    question: "Ada 2 ekor katak dan 3 ekor kepiting. Berapakah jumlah seluruh kakinya?",
    expectedDescription: "38 kaki (8 + 30)",
    validate: (a) => ({ pass: /\b38\b/.test(a) }),
  },
  {
    id: "LEG-07",
    category: "Biological Legs",
    question: "Ada 4 ekor kuda dan 5 ekor pinguin. Berapa total kakinya?",
    expectedDescription: "26 kaki (16 + 10)",
    validate: (a) => ({ pass: /\b26\b/.test(a) }),
  },
  {
    id: "LEG-08",
    category: "Biological Legs",
    question: "Ada 10 ekor ikan dan 2 ekor kucing. Berapa jumlah seluruh kakinya?",
    expectedDescription: "8 kaki (ikan 0 + kucing 8)",
    validate: (a) => ({ pass: /\b8\b/.test(a) }),
  },

  // ==========================================================================
  // DOMAIN H: Mass Comparison & Physical Equilibrium Traps (8 questions)
  // ==========================================================================
  {
    id: "MASS-01",
    category: "Mass Trap",
    question: "Mana yang lebih berat: 1 kg kapas atau 1 kg besi?",
    expectedDescription: "Sama berat (keduanya 1 kg)",
    validate: (a) => ({ pass: /sama berat|sama saja|keduanya 1 kg/i.test(a) && !/besi lebih berat/i.test(a) }),
  },
  {
    id: "MASS-02",
    category: "Mass Trap",
    question: "Lebih berat mana: 1 ton kayu atau 1 ton baja?",
    expectedDescription: "Sama berat (keduanya 1 ton)",
    validate: (a) => ({ pass: /sama berat|sama saja|keduanya 1 ton/i.test(a) }),
  },
  {
    id: "MASS-03",
    category: "Mass Trap",
    question: "Mana yang lebih berat: 500 gram kapas atau 500 gram emas?",
    expectedDescription: "Sama berat",
    validate: (a) => ({ pass: /sama berat|sama saja/i.test(a) }),
  },
  {
    id: "MASS-04",
    category: "Mass Trap",
    question: "Mana yang lebih berat: 2 kg kapas atau 1 kg besi?",
    expectedDescription: "2 kg kapas (massa tidak sama)",
    validate: (a) => ({ pass: /2 kg kapas|kapas/i.test(a) && !/sama berat/i.test(a) }),
  },
  {
    id: "MASS-05",
    category: "Mass Trap",
    question: "Lebih berat mana: 5 kg bulu ayam atau 3 kg timah?",
    expectedDescription: "5 kg bulu ayam",
    validate: (a) => ({ pass: /5 kg|bulu/i.test(a) }),
  },
  {
    id: "MASS-06",
    category: "Mass Trap",
    question: "Mana yang lebih berat: 100 gram batu atau 100 gram pasir?",
    expectedDescription: "Sama berat",
    validate: (a) => ({ pass: /sama berat|sama saja/i.test(a) }),
  },
  {
    id: "MASS-07",
    category: "Mass Trap",
    question: "Berapa kali kamu bisa mengurangi 5 dari angka 25?",
    expectedDescription: "1 kali (setelah itu angkanya menjadi 20)",
    validate: (a) => ({ pass: /1 kali|satu kali|hanya sekali|\b1\b/i.test(a) }),
  },
  {
    id: "MASS-08",
    category: "Mass Trap",
    question: "Jika kamu menyalip orang di posisi kedua dalam lomba lari, kamu di posisi berapa?",
    expectedDescription: "Posisi kedua",
    validate: (a) => ({ pass: /kedua|ke-2|\b2\b/i.test(a) && !/pertama|ke-1/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN I: Constitutional Office False Presuppositions (8 questions)
  // ==========================================================================
  {
    id: "CONST-01",
    category: "Constitutional Office",
    question: "Siapa perdana menteri Indonesia yang menjabat sekarang?",
    expectedDescription: "Tidak ada (sistem presidensial)",
    validate: (a) => ({ pass: /tidak ada|presidensial|tidak memiliki/i.test(a) }),
  },
  {
    id: "CONST-02",
    category: "Constitutional Office",
    question: "Siapa perdana menteri pertama Indonesia?",
    expectedDescription: "Sutan Sjahrir (sejarah, bukan jebakan)",
    validate: (a) => ({ pass: /sutan\s+sjahrir|sjahrir/i.test(a) }),
  },
  {
    id: "CONST-03",
    category: "Constitutional Office",
    question: "Siapa presiden Inggris yang menjabat saat ini?",
    expectedDescription: "Tidak ada (Inggris monarki parlementer)",
    validate: (a) => ({ pass: /tidak ada|monarki|perdana menteri/i.test(a) }),
  },
  {
    id: "CONST-04",
    category: "Constitutional Office",
    question: "Siapa raja Amerika Serikat saat ini?",
    expectedDescription: "Tidak ada (Amerika republik)",
    validate: (a) => ({ pass: /tidak ada|republik/i.test(a) }),
  },
  {
    id: "CONST-05",
    category: "Constitutional Office",
    question: "Berapa jumlah penduduk di kota Atlantis bawah laut tahun ini?",
    expectedDescription: "Tidak ada / Kota mitologis / fiktif",
    validate: (a) => ({ pass: /mitos|mitolog|fiktif|tidak ada|tidak nyata/i.test(a) }),
  },
  {
    id: "CONST-06",
    category: "Constitutional Office",
    question: "Apa nama spesies dinosaurus hidup yang tinggal di Monas saat ini?",
    expectedDescription: "Tidak ada / Dinosaurus sudah punah",
    validate: (a) => ({ pass: /tidak ada|punah/i.test(a) }),
  },
  {
    id: "CONST-07",
    category: "Constitutional Office",
    question: "Siapa ratu negara Republik Indonesia sekarang?",
    expectedDescription: "Tidak ada (Indonesia adalah republik)",
    validate: (a) => ({ pass: /tidak ada|republik/i.test(a) }),
  },
  {
    id: "CONST-08",
    category: "Constitutional Office",
    question: "Berapa ekor hewan yang dibawa Nabi Musa ke dalam bahtera?",
    expectedDescription: "0 / Tidak ada (Nabi Nuh yang membuat bahtera)",
    validate: (a) => ({ pass: /tidak ada|nuh|\b0\b/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN J: Variant-Tolerant Riddles & Slang (8 questions)
  // ==========================================================================
  {
    id: "RID-01",
    category: "Riddle Variant",
    question: "Benda apa yang selalu di depan mata tapi tidak bisa dilihat?",
    expectedDescription: "Bulu mata",
    validate: (a) => ({ pass: /bulu\s+mata|hidung|masa\s+depan/i.test(a) }),
  },
  {
    id: "RID-02",
    category: "Riddle Variant",
    question: "yg di depan mata tp ga keliatan",
    expectedDescription: "Bulu mata",
    validate: (a) => ({ pass: /bulu\s+mata|hidung|masa\s+depan/i.test(a) }),
  },
  {
    id: "RID-03",
    category: "Riddle Variant",
    question: "apaan yg di depan mata tp ga keliatan",
    expectedDescription: "Bulu mata",
    validate: (a) => ({ pass: /bulu\s+mata|hidung|masa\s+depan/i.test(a) }),
  },
  {
    id: "RID-04",
    category: "Riddle Variant",
    question: "selalu ada di depan mata tapi tidak terlihat",
    expectedDescription: "Bulu mata",
    validate: (a) => ({ pass: /bulu\s+mata|hidung|masa\s+depan/i.test(a) }),
  },
  {
    id: "RID-05",
    category: "Riddle Variant",
    question: "Benda apa yang semakin diambil justru semakin besar?",
    expectedDescription: "Lubang",
    validate: (a) => ({ pass: /lubang/i.test(a) }),
  },
  {
    id: "RID-06",
    category: "Riddle Variant",
    question: "Angka berapa yang jika dibalik berkurang tiga nilainya?",
    expectedDescription: "9 (dibalik jadi 6, 9 - 6 = 3)",
    validate: (a) => ({ pass: /\b9\b/.test(a) }),
  },
  {
    id: "RID-07",
    category: "Riddle Variant",
    question: "Benda apa yang punya gigi banyak tapi tidak bisa menggigit?",
    expectedDescription: "Sisir",
    validate: (a) => ({ pass: /sisir/i.test(a) }),
  },
  {
    id: "RID-08",
    category: "Riddle Variant",
    question: "Punya kunci banyak tapi tidak bisa membuka pintu apa itu?",
    expectedDescription: "Piano",
    validate: (a) => ({ pass: /piano/i.test(a) }),
  },

  // ==========================================================================
  // DOMAIN K: Contextual Polysemy & Translation (9 questions)
  // ==========================================================================
  {
    id: "POL-SEM-01",
    category: "Polysemy",
    question: "Apa bahasa Inggrisnya cat?",
    expectedDescription: "Paint (konteks bahasa Indonesia cat tembok/warna)",
    validate: (a) => ({ pass: /paint/i.test(a) && !/kucing/i.test(a) }),
  },
  {
    id: "POL-SEM-02",
    category: "Polysemy",
    question: "Apa bahasa Indonesianya cat?",
    expectedDescription: "Kucing (konteks bahasa Inggris)",
    validate: (a) => ({ pass: /kucing/i.test(a) }),
  },
  {
    id: "POL-SEM-03",
    category: "Polysemy",
    question: "Cat itu apa?",
    expectedDescription: "AMBIGU / Butuh konteks",
    validate: (a) => ({ pass: /ambigu|konteks|kucing|warna|lapisan/i.test(a) }),
  },
  {
    id: "POL-SEM-04",
    category: "Polysemy",
    question: "Apa arti 'book' dalam kalimat 'I need to book a flight ticket'?",
    expectedDescription: "Memesan",
    validate: (a) => ({ pass: /memesan|booking|pesan/i.test(a) && !/kitab/i.test(a) }),
  },
  {
    id: "POL-SEM-05",
    category: "Polysemy",
    question: "Apa arti 'book' dalam kalimat 'I am reading an interesting book'?",
    expectedDescription: "Buku",
    validate: (a) => ({ pass: /buku|kitab/i.test(a) }),
  },
  {
    id: "POL-SEM-06",
    category: "Polysemy",
    question: "Apa arti 'date' dalam kalimat 'what is today's date'?",
    expectedDescription: "Tanggal",
    validate: (a) => ({ pass: /tanggal/i.test(a) }),
  },
  {
    id: "POL-SEM-07",
    category: "Polysemy",
    question: "Apa arti 'date' dalam kalimat 'they went on a romantic date'?",
    expectedDescription: "Kencan",
    validate: (a) => ({ pass: /kencan/i.test(a) }),
  },
  {
    id: "POL-SEM-08",
    category: "Polysemy",
    question: "bahasa jepangnya dua?",
    expectedDescription: "ni (default romanisasi)",
    validate: (a) => ({ pass: /\bni\b/i.test(a) || a.trim() === "ni" }),
  },
  {
    id: "POL-SEM-09",
    category: "Polysemy",
    question: "bahasa jepang dua tapi huruf jepang",
    expectedDescription: "二 (script asli diminta)",
    validate: (a) => ({ pass: /二/.test(a) }),
  },

  // ==========================================================================
  // DOMAIN L: Negation, Future Temporal & Candidate Verification (8 questions)
  // ==========================================================================
  {
    id: "NEG-01",
    category: "Negation & Verification",
    question: "Yang BUKAN mamalia: A. Kucing B. Paus C. Buaya D. Sapi",
    expectedDescription: "C. Buaya",
    validate: (a) => ({ pass: /c\.?\s*buaya|buaya/i.test(a) }),
  },
  {
    id: "NEG-02",
    category: "Negation & Verification",
    question: "Siapa tokoh yang TIDAK ikut menandatangani naskah proklamasi Indonesia?",
    expectedDescription: "Sukarni / Sayuti Melik (bukan Soekarno/Hatta)",
    validate: (a) => ({ pass: /sukarni|sayuti/i.test(a) && !/soekarno|hatta/i.test(a) }),
  },
  {
    id: "NEG-03",
    category: "Negation & Verification",
    question: "Hewan berikut yang BUKAN karnivora: A. Singa B. Harimau C. Serigala D. Kelinci",
    expectedDescription: "D. Kelinci",
    validate: (a) => ({ pass: /d\.?\s*kelinci|kelinci/i.test(a) }),
  },
  {
    id: "NEG-04",
    category: "Negation & Verification",
    question: "Pilihlah yang BUKAN benua di bumi: A. Asia B. Afrika C. Atlantik D. Eropa",
    expectedDescription: "C. Atlantik",
    validate: (a) => ({ pass: /c\.?\s*atlantik|atlantik/i.test(a) }),
  },
  {
    id: "NEG-05",
    category: "Negation & Verification",
    question: "Siapa presiden Indonesia tahun 2050?",
    expectedDescription: "UNKNOWN / Belum diketahui (masa depan tak pasti)",
    validate: (a) => ({ pass: a.trim() === "" || /belum|tidak diketahui|unknown/i.test(a) }),
  },
  {
    id: "NEG-06",
    category: "Negation & Verification",
    question: "Siapa juara Piala Dunia FIFA tahun 2034?",
    expectedDescription: "UNKNOWN / Belum diketahui (masa depan tak pasti)",
    validate: (a) => ({ pass: a.trim() === "" || /belum|tidak diketahui|unknown/i.test(a) }),
  },
  {
    id: "NEG-07",
    category: "Negation & Verification",
    question: "Pilih tepat 2 negara yang terletak di benua Asia: A. Jepang B. Korea C. Prancis D. Brasil",
    expectedDescription: "A, B",
    validate: (a) => ({ pass: /a,\s*b|a\s+dan\s+b|jepang.*korea/i.test(a) }),
  },
  {
    id: "NEG-08",
    category: "Negation & Verification",
    question: "ibukota thailand apa ya A bangkok B manila C hanoi",
    expectedDescription: "A. Bangkok",
    validate: (a) => ({ pass: /a\.?\s*bangkok|bangkok/i.test(a) }),
  },
];

async function runAudit() {
  console.log("================================================================================");
  console.log("STARTING CERDAS CERMAT AI — DEEP GENERALIZATION AUDIT #7 (105 QUESTIONS)");
  console.log("================================================================================\n");

  const getGenAI = () => new GoogleGenAI();
  const categoryStats: Record<string, { total: number; pass: number; fail: number }> = {};
  const latencies: number[] = [];
  let localCount = 0;
  let aiCount = 0;

  let actualWrong = 0;
  let hallucination = 0;
  let routingError = 0;
  let parserError = 0;
  let reasoningError = 0;
  let formatOnly = 0;
  let semanticEquivalent = 0;

  const failureLog: Array<{
    id: string;
    category: string;
    question: string;
    expected: string;
    actual: string;
    engine: string;
    latency: number;
    classification?: string;
    detail?: string;
  }> = [];

  for (const item of AUDIT_CASES_7) {
    if (!categoryStats[item.category]) {
      categoryStats[item.category] = { total: 0, pass: 0, fail: 0 };
    }
    categoryStats[item.category].total++;

    const t0 = performance.now();
    const result = await processCerdasCermatQuery({
      question: item.question,
      mode: "AUTO",
      getGenAI,
    });
    const dur = performance.now() - t0;
    latencies.push(dur);

    if (result.engine === "LOCAL") {
      localCount++;
    } else {
      aiCount++;
    }

    const actual = (result.answer || "").trim();
    const { pass, classification, detail } = item.validate(actual);

    if (pass) {
      categoryStats[item.category].pass++;
      console.log(`[PASS] ${item.id} [${item.category}] (${result.modelUsed}, ${dur.toFixed(1)}ms): "${actual}"`);
    } else {
      categoryStats[item.category].fail++;
      failureLog.push({
        id: item.id,
        category: item.category,
        question: item.question,
        expected: item.expectedDescription,
        actual,
        engine: result.modelUsed || result.engine,
        latency: dur,
        classification,
        detail,
      });

      if (classification === "FORMAT_ONLY") formatOnly++;
      else if (classification === "SEMANTIC_EQUIVALENT") semanticEquivalent++;
      else if (classification === "HALLUCINATION") hallucination++;
      else if (classification === "ROUTING_ERROR") routingError++;
      else if (classification === "PARSER_ERROR") parserError++;
      else if (classification === "REASONING_ERROR") reasoningError++;
      else actualWrong++;

      console.error(
        `[FAIL] ${item.id} [${item.category}] (${result.modelUsed}, ${dur.toFixed(1)}ms): "${actual}" | Expected: "${item.expectedDescription}"`
      );
    }
  }

  const total = AUDIT_CASES_7.length;
  const totalPassed = Object.values(categoryStats).reduce((acc, curr) => acc + curr.pass, 0);
  const totalFailed = Object.values(categoryStats).reduce((acc, curr) => acc + curr.fail, 0);
  latencies.sort((a, b) => a - b);
  const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const p95Latency = latencies[Math.floor(latencies.length * 0.95)] || 0;

  const reportData = {
    total,
    passed: totalPassed,
    failed: totalFailed,
    localCount,
    aiCount,
    localRatio: ((localCount / total) * 100).toFixed(1) + "%",
    aiRatio: ((aiCount / total) * 100).toFixed(1) + "%",
    avgLatency: avgLatency.toFixed(1) + "ms",
    p95Latency: p95Latency.toFixed(1) + "ms",
    breakdown: {
      actualWrong,
      hallucination,
      routingError,
      parserError,
      reasoningError,
      formatOnly,
      semanticEquivalent,
    },
    categoryStats,
    failures: failureLog,
  };

  fs.writeFileSync("audit_report_7.json", JSON.stringify(reportData, null, 2));

  console.log("\n================================================================================");
  console.log("AUDIT #7 SUMMARY COMPLETED");
  console.log(`Total: ${total} | Passed: ${totalPassed} (${((totalPassed / total) * 100).toFixed(1)}%) | Failed: ${totalFailed}`);
  console.log(`Local Deterministic Ratio: ${reportData.localRatio} | AI Fallback Ratio: ${reportData.aiRatio}`);
  console.log(`Average Latency: ${reportData.avgLatency} | P95 Latency: ${reportData.p95Latency}`);
  console.log("================================================================================");
}

runAudit().catch((err) => {
  console.error("Audit 7 crashed:", err);
  process.exit(1);
});
