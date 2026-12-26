/**
 * CERDAS CERMAT AI — MASTER GENERALIZATION AUDIT #8
 * Location: server/runGeneralizationAudit8.ts
 *
 * 160 Completely Unseen Test Cases across 12 Distinct Domains:
 * 1. General Knowledge (20 questions)
 * 2. Geography & Container Relations (15 questions)
 * 3. History & Foreign/National Politics (15 questions)
 * 4. Formal Logic & Modus Ponens/Tollens (15 questions)
 * 5. Temporal Arithmetic & Time Zones (15 questions)
 * 6. Pure Mathematics & Geometry (15 questions)
 * 7. Word Problems (Age, Shopping, Animal Legs) (15 questions)
 * 8. Riddles & Linguistic Transformations (10 questions)
 * 9. Translation, Polysemy & Semantic Senses (10 questions)
 * 10. Multilingual & Script Romanization (10 questions)
 * 11. Negation, Polarities & Premise Guards (10 questions)
 * 12. Adversarial Traps, Discord Slang & Cognitive Illusions (10 questions)
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { GoogleGenAI } from "@google/genai";
import * as fs from "fs";
import dotenv from "dotenv";
dotenv.config();

export interface AuditCase8 {
  id: string;
  category: string;
  question: string;
  expectedDescription: string;
  validate: (actual: string) => { pass: boolean; classification?: string; detail?: string };
}

export const AUDIT_CASES_8: AuditCase8[] = [
  // ==========================================================================
  // 1. GENERAL KNOWLEDGE (20 questions)
  // ==========================================================================
  {
    id: "GK-01",
    category: "General Knowledge",
    question: "Apa planet terbesar di tata surya kita?",
    expectedDescription: "Yupiter",
    validate: (a) => ({ pass: /yupiter|jupiter/i.test(a) }),
  },
  {
    id: "GK-02",
    category: "General Knowledge",
    question: "Apa nama senyawa kimia dengan rumus H2SO4?",
    expectedDescription: "Asam sulfat",
    validate: (a) => ({ pass: /asam\s+sulfat|sulfuric\s+acid/i.test(a) }),
  },
  {
    id: "GK-03",
    category: "General Knowledge",
    question: "Organ tubuh manusia yang berfungsi memompa darah ke seluruh tubuh adalah",
    expectedDescription: "Jantung",
    validate: (a) => ({ pass: /jantung|heart/i.test(a) }),
  },
  {
    id: "GK-04",
    category: "General Knowledge",
    question: "Siapa penemu lampu pijar yang mendirikan General Electric?",
    expectedDescription: "Thomas Alva Edison",
    validate: (a) => ({ pass: /edison/i.test(a) }),
  },
  {
    id: "GK-05",
    category: "General Knowledge",
    question: "Gas utama yang menyusun atmosfer bumi dengan persentase sekitar 78% adalah",
    expectedDescription: "Nitrogen",
    validate: (a) => ({ pass: /nitrogen/i.test(a) }),
  },
  {
    id: "GK-06",
    category: "General Knowledge",
    question: "Apa nama zat hijau daun yang berperan dalam fotosintesis?",
    expectedDescription: "Klorofil",
    validate: (a) => ({ pass: /klorofil|chlorophyll/i.test(a) }),
  },
  {
    id: "GK-07",
    category: "General Knowledge",
    question: "Logam cair yang biasa digunakan dalam termometer tradisional adalah",
    expectedDescription: "Merkuri / Raksa",
    validate: (a) => ({ pass: /raksa|merkuri|mercury/i.test(a) }),
  },
  {
    id: "GK-08",
    category: "General Knowledge",
    question: "Berapa jumlah kromosom normal pada sel somatik manusia?",
    expectedDescription: "46 kromosom (23 pasang)",
    validate: (a) => ({ pass: /\b46\b|23\s+pasang/i.test(a) }),
  },
  {
    id: "GK-09",
    category: "General Knowledge",
    question: "Penemu penisilin yang merevolusi dunia medis adalah",
    expectedDescription: "Alexander Fleming",
    validate: (a) => ({ pass: /fleming/i.test(a) }),
  },
  {
    id: "GK-10",
    category: "General Knowledge",
    question: "Satuan standar internasional untuk gaya dalam fisika adalah",
    expectedDescription: "Newton",
    validate: (a) => ({ pass: /newton/i.test(a) }),
  },
  {
    id: "GK-11",
    category: "General Knowledge",
    question: "Mamalia laut terbesar di dunia yang masih hidup sampai saat ini adalah",
    expectedDescription: "Paus biru",
    validate: (a) => ({ pass: /paus\s+biru|blue\s+whale/i.test(a) }),
  },
  {
    id: "GK-12",
    category: "General Knowledge",
    question: "Apa nama unsur kimia paling melimpah di alam semesta?",
    expectedDescription: "Hidrogen",
    validate: (a) => ({ pass: /hidrogen|hydrogen/i.test(a) }),
  },
  {
    id: "GK-13",
    category: "General Knowledge",
    question: "Hewan tercepat di darat yang mampu berlari hingga lebih dari 100 km/jam adalah",
    expectedDescription: "Cheetah",
    validate: (a) => ({ pass: /cheetah|citah/i.test(a) }),
  },
  {
    id: "GK-14",
    category: "General Knowledge",
    question: "Alat untuk mengukur tekanan atmosfer atau udara disebut",
    expectedDescription: "Barometer",
    validate: (a) => ({ pass: /barometer/i.test(a) }),
  },
  {
    id: "GK-15",
    category: "General Knowledge",
    question: "Bakteri yang membantu pembusukan makanan di usus besar manusia adalah",
    expectedDescription: "Escherichia coli (E. coli)",
    validate: (a) => ({ pass: /e\.?\s*coli|escherichia/i.test(a) }),
  },
  {
    id: "GK-16",
    category: "General Knowledge",
    question: "Bahan penyusun utama dinding sel tumbuhan yang berupa karbohidrat kompleks adalah",
    expectedDescription: "Selulosa",
    validate: (a) => ({ pass: /selulosa|cellulose/i.test(a) }),
  },
  {
    id: "GK-17",
    category: "General Knowledge",
    question: "Apa nama satelit alami terbesar milik planet Saturnus?",
    expectedDescription: "Titan",
    validate: (a) => ({ pass: /titan/i.test(a) }),
  },
  {
    id: "GK-18",
    category: "General Knowledge",
    question: "Berapa titik didih air murni pada tekanan standar 1 atmosfer dalam derajat Celcius?",
    expectedDescription: "100 derajat Celcius",
    validate: (a) => ({ pass: /\b100\b/i.test(a) }),
  },
  {
    id: "GK-19",
    category: "General Knowledge",
    question: "Siapa ilmuwan yang merumuskan hukum gravitasi universal dan hukum gerak?",
    expectedDescription: "Sir Isaac Newton",
    validate: (a) => ({ pass: /newton/i.test(a) }),
  },
  {
    id: "GK-20",
    category: "General Knowledge",
    question: "Zat yang memberikan warna merah pada sel darah merah manusia adalah",
    expectedDescription: "Hemoglobin",
    validate: (a) => ({ pass: /hemoglobin/i.test(a) }),
  },

  // ==========================================================================
  // 2. GEOGRAPHY & CONTAINER RELATIONS (15 questions)
  // ==========================================================================
  {
    id: "GEO-01",
    category: "Geography & Relations",
    question: "Candi Prambanan terletak di perbatasan provinsi apa dan apa?",
    expectedDescription: "Jawa Tengah dan DIY Yogyakarta",
    validate: (a) => ({ pass: /yogyakarta|jawa\s+tengah/i.test(a) }),
  },
  {
    id: "GEO-02",
    category: "Geography & Relations",
    question: "Gunung Fuji terletak di pulau apa di Jepang?",
    expectedDescription: "Honshu",
    validate: (a) => ({ pass: /honshu/i.test(a) }),
  },
  {
    id: "GEO-03",
    category: "Geography & Relations",
    question: "Gurun Sahara sebagian besar terletak di benua apa?",
    expectedDescription: "Afrika",
    validate: (a) => ({ pass: /afrika/i.test(a) }),
  },
  {
    id: "GEO-04",
    category: "Geography & Relations",
    question: "Danau Baikal yang merupakan danau terdalam di dunia terletak di negara mana?",
    expectedDescription: "Rusia",
    validate: (a) => ({ pass: /rusia|russia/i.test(a) }),
  },
  {
    id: "GEO-05",
    category: "Geography & Relations",
    question: "Ibukota negara Australia adalah kota apa?",
    expectedDescription: "Canberra (bukan Sydney)",
    validate: (a) => ({ pass: /canberra/i.test(a) && !/sydney/i.test(a) }),
  },
  {
    id: "GEO-06",
    category: "Geography & Relations",
    question: "Pegunungan Andes membentang di sepanjang benua apa?",
    expectedDescription: "Amerika Selatan",
    validate: (a) => ({ pass: /amerika\s+selatan|south\s+america/i.test(a) }),
  },
  {
    id: "GEO-07",
    category: "Geography & Relations",
    question: "Selat yang memisahkan Pulau Jawa dan Pulau Sumatera adalah",
    expectedDescription: "Selat Sunda",
    validate: (a) => ({ pass: /sunda/i.test(a) }),
  },
  {
    id: "GEO-08",
    category: "Geography & Relations",
    question: "Kota Venesia yang terkenal dengan kanal-kanalnya terletak di negara apa?",
    expectedDescription: "Italia",
    validate: (a) => ({ pass: /italia|italy/i.test(a) }),
  },
  {
    id: "GEO-09",
    category: "Geography & Relations",
    question: "Sungai terpanjang di Indonesia yang berada di pulau Kalimantan adalah",
    expectedDescription: "Sungai Kapuas",
    validate: (a) => ({ pass: /kapuas/i.test(a) }),
  },
  {
    id: "GEO-10",
    category: "Geography & Relations",
    question: "Ibukota negara Kanada adalah",
    expectedDescription: "Ottawa (bukan Toronto)",
    validate: (a) => ({ pass: /ottawa/i.test(a) && !/toronto/i.test(a) }),
  },
  {
    id: "GEO-11",
    category: "Geography & Relations",
    question: "Gunung Semeru terletak di provinsi mana?",
    expectedDescription: "Jawa Timur",
    validate: (a) => ({ pass: /jawa\s+timur/i.test(a) }),
  },
  {
    id: "GEO-12",
    category: "Geography & Relations",
    question: "Kanal Panama menghubungkan Samudra Atlantik dengan samudra apa?",
    expectedDescription: "Samudra Pasifik",
    validate: (a) => ({ pass: /pasifik|pacific/i.test(a) }),
  },
  {
    id: "GEO-13",
    category: "Geography & Relations",
    question: "Negara terkecil di dunia yang berada di dalam kota Roma adalah",
    expectedDescription: "Vatikan",
    validate: (a) => ({ pass: /vatikan|vatican/i.test(a) }),
  },
  {
    id: "GEO-14",
    category: "Geography & Relations",
    question: "Puncak tertinggi di Benua Afrika adalah gunung apa?",
    expectedDescription: "Gunung Kilimanjaro",
    validate: (a) => ({ pass: /kilimanjaro/i.test(a) }),
  },
  {
    id: "GEO-15",
    category: "Geography & Relations",
    question: "Pulau Madagaskar terletak di lepas pantai timur benua apa?",
    expectedDescription: "Afrika",
    validate: (a) => ({ pass: /afrika/i.test(a) }),
  },

  // ==========================================================================
  // 3. HISTORY & FOREIGN / NATIONAL POLITICS (15 questions)
  // ==========================================================================
  {
    id: "HIS-01",
    category: "History & Politics",
    question: "Siapa presiden Amerika Serikat saat Perang Dunia II berakhir pada tahun 1945?",
    expectedDescription: "Harry S. Truman",
    validate: (a) => ({ pass: /truman/i.test(a) }),
  },
  {
    id: "HIS-02",
    category: "History & Politics",
    question: "Siapa perdana menteri pertama India setelah merdeka dari Inggris?",
    expectedDescription: "Jawaharlal Nehru",
    validate: (a) => ({ pass: /nehru/i.test(a) }),
  },
  {
    id: "HIS-03",
    category: "History & Politics",
    question: "Presiden ketiga Republik Indonesia yang menjabat setelah Presiden Soeharto adalah",
    expectedDescription: "B.J. Habibie",
    validate: (a) => ({ pass: /habibie/i.test(a) }),
  },
  {
    id: "HIS-04",
    category: "History & Politics",
    question: "Kaisar Prancis yang diasingkan ke Pulau Saint Helena setelah kekalahan di Waterloo adalah",
    expectedDescription: "Napoleon Bonaparte",
    validate: (a) => ({ pass: /napoleon/i.test(a) }),
  },
  {
    id: "HIS-05",
    category: "History & Politics",
    question: "Siapa presiden pertama Afrika Selatan berkulit hitam yang terpilih secara demokratis?",
    expectedDescription: "Nelson Mandela",
    validate: (a) => ({ pass: /mandela/i.test(a) }),
  },
  {
    id: "HIS-06",
    category: "History & Politics",
    question: "Tokoh yang mengetik teks proklamasi kemerdekaan Republik Indonesia adalah",
    expectedDescription: "Sayuti Melik",
    validate: (a) => ({ pass: /sayuti\s+melik/i.test(a) }),
  },
  {
    id: "HIS-07",
    category: "History & Politics",
    question: "Siapa kanselir pertama Kekaisaran Jerman yang dijuluki Kanselir Besi?",
    expectedDescription: "Otto von Bismarck",
    validate: (a) => ({ pass: /bismarck/i.test(a) }),
  },
  {
    id: "HIS-08",
    category: "History & Politics",
    question: "Pemimpin Uni Soviet pertama setelah Revolusi Bolshevik tahun 1917 adalah",
    expectedDescription: "Vladimir Lenin",
    validate: (a) => ({ pass: /lenin/i.test(a) }),
  },
  {
    id: "HIS-09",
    category: "History & Politics",
    question: "Organisasi pergerakan nasional Indonesia yang didirikan pada 20 Mei 1908 adalah",
    expectedDescription: "Budi Utomo",
    validate: (a) => ({ pass: /budi\s+utomo|boedi\s+oetomo/i.test(a) }),
  },
  {
    id: "HIS-10",
    category: "History & Politics",
    question: "Siapa perdana menteri Britania Raya yang memimpin selama mayoritas Perang Dunia II?",
    expectedDescription: "Winston Churchill",
    validate: (a) => ({ pass: /churchill/i.test(a) }),
  },
  {
    id: "HIS-11",
    category: "History & Politics",
    question: "Siapa presiden ke-44 Amerika Serikat?",
    expectedDescription: "Barack Obama",
    validate: (a) => ({ pass: /obama/i.test(a) }),
  },
  {
    id: "HIS-12",
    category: "History & Politics",
    question: "Wakil presiden Indonesia yang mendampingi Presiden Soeharto pertama kali pada 1973 adalah",
    expectedDescription: "Sri Sultan Hamengkubuwono IX",
    validate: (a) => ({ pass: /hamengkubuwono|sultan/i.test(a) }),
  },
  {
    id: "HIS-13",
    category: "History & Politics",
    question: "Perjanjian yang menandai pengakuan kedaulatan Indonesia oleh Belanda pada akhir 1949 adalah",
    expectedDescription: "Konferensi Meja Bundar (KMB)",
    validate: (a) => ({ pass: /kmb|meja\s+bundar/i.test(a) }),
  },
  {
    id: "HIS-14",
    category: "History & Politics",
    question: "Raja Kerajaan Majapahit yang didampingi oleh Mahapatih Gajah Mada adalah",
    expectedDescription: "Hayam Wuruk",
    validate: (a) => ({ pass: /hayam\s+wuruk/i.test(a) }),
  },
  {
    id: "HIS-15",
    category: "History & Politics",
    question: "Siapa presiden pertama Turki modern yang mereformasi sistem negara menjadi sekuler?",
    expectedDescription: "Mustafa Kemal Ataturk",
    validate: (a) => ({ pass: /ataturk|mustafa\s+kemal/i.test(a) }),
  },

  // ==========================================================================
  // 4. FORMAL LOGIC & DEDUCTIVE REASONING (15 questions)
  // ==========================================================================
  {
    id: "LOG-01",
    category: "Formal Logic",
    question: "Jika kamu rajin belajar maka kamu lulus ujian. Kamu rajin belajar. Apakah kamu lulus ujian?",
    expectedDescription: "YA (Modus Ponens)",
    validate: (a) => ({ pass: /^ya\b/i.test(a.trim()) || a.trim() === "YA" }),
  },
  {
    id: "LOG-02",
    category: "Formal Logic",
    question: "Jika bel berbunyi maka siswa masuk kelas. Bel berbunyi. Apakah siswa masuk kelas?",
    expectedDescription: "YA (Modus Ponens)",
    validate: (a) => ({ pass: /^ya\b/i.test(a.trim()) || a.trim() === "YA" }),
  },
  {
    id: "LOG-03",
    category: "Formal Logic",
    question: "Jika kunci diputar maka pintu terbuka. Pintu tidak terbuka. Apakah kunci diputar?",
    expectedDescription: "TIDAK (Modus Tollens)",
    validate: (a) => ({ pass: /^tidak\b/i.test(a.trim()) || a.trim() === "TIDAK" }),
  },
  {
    id: "LOG-04",
    category: "Formal Logic",
    question: "Jika alarm berbunyi maka ada bahaya. Tidak ada bahaya. Apakah alarm berbunyi?",
    expectedDescription: "TIDAK (Modus Tollens)",
    validate: (a) => ({ pass: /^tidak\b/i.test(a.trim()) || a.trim() === "TIDAK" }),
  },
  {
    id: "LOG-05",
    category: "Formal Logic",
    question: "Bila lampu indikator hijau menyala maka sistem aman. Sistem aman. Apakah lampu indikator hijau pasti menyala?",
    expectedDescription: "TIDAK PASTI (Affirming consequent)",
    validate: (a) => ({ pass: /tidak pasti|belum tentu|tidak/i.test(a) }),
  },
  {
    id: "LOG-06",
    category: "Formal Logic",
    question: "Jika saklar dinyalakan maka kipas berputar. Saklar tidak dinyalakan. Apakah kipas pasti tidak berputar?",
    expectedDescription: "TIDAK PASTI / BELUM TENTU (Denying antecedent)",
    validate: (a) => ({ pass: /tidak pasti|belum tentu|tidak/i.test(a) }),
  },
  {
    id: "LOG-07",
    category: "Formal Logic",
    question: "Semua unggas bertelur. Bebek adalah unggas. Apakah bebek bertelur?",
    expectedDescription: "YA",
    validate: (a) => ({ pass: /ya|benar/i.test(a) }),
  },
  {
    id: "LOG-08",
    category: "Formal Logic",
    question: "Semua ikan hidup di air. Paus bernapas dengan paru-paru. Apakah semua yang bernapas dengan paru-paru hidup di air?",
    expectedDescription: "TIDAK / BUKAN",
    validate: (a) => ({ pass: /tidak|bukan|belum tentu/i.test(a) }),
  },
  {
    id: "LOG-09",
    category: "Formal Logic",
    question: "Negasi dari pernyataan 'Semua siswa hadir di kelas' adalah",
    expectedDescription: "Ada / beberapa siswa yang tidak hadir di kelas",
    validate: (a) => ({ pass: /ada.*tidak\s+hadir|beberapa.*tidak\s+hadir/i.test(a) }),
  },
  {
    id: "LOG-10",
    category: "Formal Logic",
    question: "Negasi dari pernyataan 'Beberapa bilangan prima adalah genap' adalah",
    expectedDescription: "Semua bilangan prima bukan genap / tidak ada prima genap",
    validate: (a) => ({ pass: /semua.*bukan|tidak\s+ada/i.test(a) }),
  },
  {
    id: "LOG-11",
    category: "Formal Logic",
    question: "Jika hari ini Rabu maka besok Kamis. Hari ini Rabu. Apakah besok Kamis?",
    expectedDescription: "YA (Formal Modus Ponens)",
    validate: (a) => ({ pass: /^ya\b/i.test(a.trim()) || a.trim() === "YA" }),
  },
  {
    id: "LOG-12",
    category: "Formal Logic",
    question: "Semua persegi adalah segiempat. Bangun X bukan segiempat. Apakah bangun X sebuah persegi?",
    expectedDescription: "TIDAK",
    validate: (a) => ({ pass: /^tidak\b/i.test(a.trim()) || a.trim() === "TIDAK" }),
  },
  {
    id: "LOG-13",
    category: "Formal Logic",
    question: "Sebagian atlet suka berenang. Semua perenang memiliki stamina tinggi. Apakah sebagian atlet memiliki stamina tinggi?",
    expectedDescription: "YA",
    validate: (a) => ({ pass: /ya|benar/i.test(a) }),
  },
  {
    id: "LOG-14",
    category: "Formal Logic",
    question: "Jika harga BBM naik maka ongkos angkutan naik. Ongkos angkutan tidak naik. Apakah harga BBM naik?",
    expectedDescription: "TIDAK",
    validate: (a) => ({ pass: /^tidak\b/i.test(a.trim()) || a.trim() === "TIDAK" }),
  },
  {
    id: "LOG-15",
    category: "Formal Logic",
    question: "Hari ini hari Kamis, lusa hari apa?",
    expectedDescription: "Sabtu (Pertanyaan faktual, bukan boolean YA/TIDAK)",
    validate: (a) => ({ pass: /sabtu/i.test(a) && !/^ya$/i.test(a.trim()) }),
  },

  // ==========================================================================
  // 5. TEMPORAL ARITHMETIC & TIME ZONES (15 questions)
  // ==========================================================================
  {
    id: "TEMP-01",
    category: "Temporal",
    question: "Jika kemarin adalah hari Selasa, hari apakah besok lusa?",
    expectedDescription: "Jumat",
    validate: (a) => ({ pass: /jumat/i.test(a) }),
  },
  {
    id: "TEMP-02",
    category: "Temporal",
    question: "kemarin tuh hari Kamis, lusa hari apa?",
    expectedDescription: "Minggu",
    validate: (a) => ({ pass: /minggu/i.test(a) }),
  },
  {
    id: "TEMP-03",
    category: "Temporal",
    question: "kalau hari ini adalah hari Senin, 5 hari lagi hari apa?",
    expectedDescription: "Sabtu",
    validate: (a) => ({ pass: /sabtu/i.test(a) }),
  },
  {
    id: "TEMP-04",
    category: "Temporal",
    question: "Jika besok hari Sabtu, hari apakah kemarin?",
    expectedDescription: "Kamis",
    validate: (a) => ({ pass: /kamis/i.test(a) }),
  },
  {
    id: "TEMP-05",
    category: "Temporal",
    question: "Jika di Jakarta (WIB) pukul 09.00, pukul berapa di Jayapura (WIT)?",
    expectedDescription: "11.00 WIT",
    validate: (a) => ({ pass: /11(?:\.00|:00)?/i.test(a) }),
  },
  {
    id: "TEMP-06",
    category: "Temporal",
    question: "Jika di Bali (WITA) pukul 14.00, pukul berapa di Medan (WIB)?",
    expectedDescription: "13.00 WIB",
    validate: (a) => ({ pass: /13(?:\.00|:00)?/i.test(a) }),
  },
  {
    id: "TEMP-07",
    category: "Temporal",
    question: "Kereta api berangkat dari Surabaya pukul 07.30 dan tiba di Yogyakarta setelah 4 jam 15 menit. Pukul berapa kereta tiba?",
    expectedDescription: "11.45",
    validate: (a) => ({ pass: /11[.:]45/i.test(a) }),
  },
  {
    id: "TEMP-08",
    category: "Temporal",
    question: "Selisih waktu antara kota London (GMT/UTC+0) dan Jakarta (WIB/UTC+7) adalah berapa jam?",
    expectedDescription: "7 jam",
    validate: (a) => ({ pass: /\b7\b/i.test(a) }),
  },
  {
    id: "TEMP-09",
    category: "Temporal",
    question: "Berapa jumlah hari dalam tahun kabisat?",
    expectedDescription: "366 hari",
    validate: (a) => ({ pass: /\b366\b/i.test(a) }),
  },
  {
    id: "TEMP-10",
    category: "Temporal",
    question: "Bulan apa yang memiliki 29 hari pada tahun kabisat?",
    expectedDescription: "Februari",
    validate: (a) => ({ pass: /februari|february/i.test(a) }),
  },
  {
    id: "TEMP-11",
    category: "Temporal",
    question: "Berapa derajat sudut terkecil yang dibentuk jarum jam pada pukul 03.00?",
    expectedDescription: "90 derajat",
    validate: (a) => ({ pass: /\b90\b/i.test(a) }),
  },
  {
    id: "TEMP-12",
    category: "Temporal",
    question: "Berapa derajat sudut terkecil yang dibentuk jarum jam pada pukul 06.00?",
    expectedDescription: "180 derajat",
    validate: (a) => ({ pass: /\b180\b/i.test(a) }),
  },
  {
    id: "TEMP-13",
    category: "Temporal",
    question: "100 hari setelah hari Minggu jatuh pada hari apa?",
    expectedDescription: "Selasa (100 mod 7 = 2, Minggu + 2 = Selasa)",
    validate: (a) => ({ pass: /selasa/i.test(a) }),
  },
  {
    id: "TEMP-14",
    category: "Temporal",
    question: "2 minggu sebelum hari Jumat adalah hari apa?",
    expectedDescription: "Jumat",
    validate: (a) => ({ pass: /jumat/i.test(a) }),
  },
  {
    id: "TEMP-15",
    category: "Temporal",
    question: "Jika kemarin lusa adalah hari Selasa, hari apakah lusa?",
    expectedDescription: "Sabtu (kemarin lusa Selasa -> hari ini Kamis -> lusa Sabtu)",
    validate: (a) => ({ pass: /sabtu/i.test(a) }),
  },

  // ==========================================================================
  // 6. PURE MATHEMATICS & GEOMETRY (15 questions)
  // ==========================================================================
  {
    id: "MATH-01",
    category: "Pure Mathematics",
    question: "Berapa hasil dari 25 kuadrat?",
    expectedDescription: "625",
    validate: (a) => ({ pass: /\b625\b/i.test(a) }),
  },
  {
    id: "MATH-02",
    category: "Pure Mathematics",
    question: "Akar kuadrat dari 1024 adalah",
    expectedDescription: "32",
    validate: (a) => ({ pass: /\b32\b/i.test(a) }),
  },
  {
    id: "MATH-03",
    category: "Pure Mathematics",
    question: "FPB dari 36 dan 48 adalah",
    expectedDescription: "12",
    validate: (a) => ({ pass: /\b12\b/i.test(a) }),
  },
  {
    id: "MATH-04",
    category: "Pure Mathematics",
    question: "KPK dari 12 dan 18 adalah",
    expectedDescription: "36",
    validate: (a) => ({ pass: /\b36\b/i.test(a) }),
  },
  {
    id: "MATH-05",
    category: "Pure Mathematics",
    question: "Berapa luas segitiga dengan alas 14 cm dan tinggi 10 cm?",
    expectedDescription: "70 cm²",
    validate: (a) => ({ pass: /\b70\b/i.test(a) }),
  },
  {
    id: "MATH-06",
    category: "Pure Mathematics",
    question: "Berapa keliling lingkaran dengan jari-jari 7 cm? (gunakan pi = 22/7)",
    expectedDescription: "44 cm",
    validate: (a) => ({ pass: /\b44\b/i.test(a) }),
  },
  {
    id: "MATH-07",
    category: "Pure Mathematics",
    question: "Sebuah segitiga siku-siku memiliki sisi tegak 6 cm dan 8 cm. Berapa panjang sisi miringnya?",
    expectedDescription: "10 cm (Pythagoras)",
    validate: (a) => ({ pass: /\b10\b/i.test(a) }),
  },
  {
    id: "MATH-08",
    category: "Pure Mathematics",
    question: "Berapa volume kubus dengan panjang rusuk 5 cm?",
    expectedDescription: "125 cm³",
    validate: (a) => ({ pass: /\b125\b/i.test(a) }),
  },
  {
    id: "MATH-09",
    category: "Pure Mathematics",
    question: "Jika 3x + 7 = 22, berapakah nilai x?",
    expectedDescription: "5",
    validate: (a) => ({ pass: /\b5\b/i.test(a) }),
  },
  {
    id: "MATH-10",
    category: "Pure Mathematics",
    question: "Berapa hasil dari 15% dari 200.000?",
    expectedDescription: "30.000",
    validate: (a) => ({ pass: /30\.?000/i.test(a) }),
  },
  {
    id: "MATH-11",
    category: "Pure Mathematics",
    question: "Rata-rata dari nilai 80, 85, 90, dan 95 adalah",
    expectedDescription: "87,5 atau 87.5",
    validate: (a) => ({ pass: /87[.,]5/i.test(a) }),
  },
  {
    id: "MATH-12",
    category: "Pure Mathematics",
    question: "Sebuah mobil melaju dengan kecepatan konstan 80 km/jam selama 2,5 jam. Berapa jarak yang ditempuh?",
    expectedDescription: "200 km",
    validate: (a) => ({ pass: /\b200\b/i.test(a) }),
  },
  {
    id: "MATH-13",
    category: "Pure Mathematics",
    question: "Berapa jumlah sudut dalam sebuah segitiga?",
    expectedDescription: "180 derajat",
    validate: (a) => ({ pass: /\b180\b/i.test(a) }),
  },
  {
    id: "MATH-14",
    category: "Pure Mathematics",
    question: "1 gros sama dengan berapa lusin?",
    expectedDescription: "12 lusin",
    validate: (a) => ({ pass: /\b12\b/i.test(a) }),
  },
  {
    id: "MATH-15",
    category: "Pure Mathematics",
    question: "Berapa hasil dari 2 pangkat 8?",
    expectedDescription: "256",
    validate: (a) => ({ pass: /\b256\b/i.test(a) }),
  },

  // ==========================================================================
  // 7. MULTI-STEP WORD PROBLEMS (Age, Shopping, Legs) (15 questions)
  // ==========================================================================
  {
    id: "WP-01",
    category: "Word Problems",
    question: "Umur ayah sekarang 36 tahun. Umur anaknya 6 tahun. Berapa tahun lagi umur ayah menjadi 3 kali umur anak?",
    expectedDescription: "9 tahun (36+9 = 45, 6+9 = 15, 45 = 3*15)",
    validate: (a) => ({ pass: /\b9\b/i.test(a) }),
  },
  {
    id: "WP-02",
    category: "Word Problems",
    question: "Usia paman 45 tahun, usia keponakan 15 tahun. Kapan usia paman menjadi dua kali usia keponakan?",
    expectedDescription: "15 tahun lagi (45+15 = 60, 15+15 = 30)",
    validate: (a) => ({ pass: /\b15\b/i.test(a) }),
  },
  {
    id: "WP-03",
    category: "Word Problems",
    question: "Usia kakek 70 tahun, usia cucu 10 tahun. Dalam berapa tahun usia kakek menjadi 3 kali usia cucu?",
    expectedDescription: "20 tahun (70+20 = 90, 10+20 = 30)",
    validate: (a) => ({ pass: /\b20\b/i.test(a) }),
  },
  {
    id: "WP-04",
    category: "Word Problems",
    question: "Roni membeli 3 buah buku tulis seharga 6.000 per buah dan 2 buah penggaris seharga 4.000. Membayar dengan uang 50.000. Berapa uang kembaliannya?",
    expectedDescription: "24.000 (50.000 - 18.000 - 8.000)",
    validate: (a) => ({ pass: /24\.?000/i.test(a) }),
  },
  {
    id: "WP-05",
    category: "Word Problems",
    question: "Ibu membeli 4 kg gula pasir @ 14.000 per kg dan 2 liter minyak goreng seharga 18.000 per liter. Bayar uang 100.000. Berapa uang kembaliannya?",
    expectedDescription: "8.000 (100.000 - 56.000 - 36.000)",
    validate: (a) => ({ pass: /8\.?000/i.test(a) }),
  },
  {
    id: "WP-06",
    category: "Word Problems",
    question: "Budi membeli 5 kaleng cat semprot seharga 25.000 per kaleng. Ia membayar dengan uang 150.000. Berapa kembaliannya?",
    expectedDescription: "25.000 (150.000 - 125.000)",
    validate: (a) => ({ pass: /25\.?000/i.test(a) }),
  },
  {
    id: "WP-07",
    category: "Word Problems",
    question: "Di sebuah peternakan ada 6 ekor kambing dan 12 ekor bebek. Berapa jumlah seluruh kaki hewan tersebut?",
    expectedDescription: "48 kaki (24 + 24)",
    validate: (a) => ({ pass: /\b48\b/i.test(a) }),
  },
  {
    id: "WP-08",
    category: "Word Problems",
    question: "Ada 3 ekor sapi, 4 ekor ayam, dan 1 ekor laba-laba. Berapa total seluruh kakinya?",
    expectedDescription: "28 kaki (12 + 8 + 8)",
    validate: (a) => ({ pass: /\b28\b/i.test(a) }),
  },
  {
    id: "WP-09",
    category: "Word Problems",
    question: "Ada 8 ekor burung dan 2 ekor kuda. Berapa banyak kakinya?",
    expectedDescription: "24 kaki (16 + 8)",
    validate: (a) => ({ pass: /\b24\b/i.test(a) }),
  },
  {
    id: "WP-10",
    category: "Word Problems",
    question: "Berapa kembalian jika membeli 3 botol sirup @ 15.000 dan membayar dengan selembar uang 100.000?",
    expectedDescription: "55.000 (100.000 - 45.000)",
    validate: (a) => ({ pass: /55\.?000/i.test(a) }),
  },
  {
    id: "WP-11",
    category: "Word Problems",
    question: "Usia ibu 32 tahun dan usia adik 4 tahun. Berapa tahun lagi usia ibu menjadi 3 kali usia adik?",
    expectedDescription: "10 tahun (32+10 = 42, 4+10 = 14, 42 = 3*14)",
    validate: (a) => ({ pass: /\b10\b/i.test(a) }),
  },
  {
    id: "WP-12",
    category: "Word Problems",
    question: "Ada 5 ekor kucing dan 3 ekor kepiting. Berapa total kakinya?",
    expectedDescription: "50 kaki (20 + 30)",
    validate: (a) => ({ pass: /\b50\b/i.test(a) }),
  },
  {
    id: "WP-13",
    category: "Word Problems",
    question: "Beli 2 porsi bakso seharga 15.000 per porsi dan 3 gelas es jeruk @ 5.000. Membayar dengan uang 50.000. Berapa uang kembaliannya?",
    expectedDescription: "5.000 (50.000 - 30.000 - 15.000)",
    validate: (a) => ({ pass: /5\.?000/i.test(a) }),
  },
  {
    id: "WP-14",
    category: "Word Problems",
    question: "Ada 7 ekor domba dan 5 ekor ayam di padang rumput. Berapa jumlah seluruh kakinya?",
    expectedDescription: "38 kaki (28 + 10)",
    validate: (a) => ({ pass: /\b38\b/i.test(a) }),
  },
  {
    id: "WP-15",
    category: "Word Problems",
    question: "Beli 10 pack masker @ 8.000. Bayar uang 100.000. Berapa kembaliannya?",
    expectedDescription: "20.000",
    validate: (a) => ({ pass: /20\.?000/i.test(a) }),
  },

  // ==========================================================================
  // 8. RIDDLES & LINGUISTIC TRANSFORMATIONS (10 questions)
  // ==========================================================================
  {
    id: "RID-01",
    category: "Riddles",
    question: "Benda apa yang selalu naik dan tidak pernah turun?",
    expectedDescription: "Umur / Usia",
    validate: (a) => ({ pass: /umur|usia|age/i.test(a) }),
  },
  {
    id: "RID-02",
    category: "Riddles",
    question: "Benda apa yang punya leher tapi tidak punya kepala?",
    expectedDescription: "Baju / Botol",
    validate: (a) => ({ pass: /baju|botol|kaos/i.test(a) }),
  },
  {
    id: "RID-03",
    category: "Riddles",
    question: "Benda apa yang makin dikeringkan justru semakin basah?",
    expectedDescription: "Handuk",
    validate: (a) => ({ pass: /handuk|towel/i.test(a) }),
  },
  {
    id: "RID-04",
    category: "Riddles",
    question: "Benda apa yang punya satu mata tapi tidak bisa melihat?",
    expectedDescription: "Jarum (jarum jahit)",
    validate: (a) => ({ pass: /jarum/i.test(a) }),
  },
  {
    id: "RID-05",
    category: "Riddles",
    question: "semakin diisi malah semakin ringan benda apa itu",
    expectedDescription: "Balon (balon gas/helium)",
    validate: (a) => ({ pass: /balon/i.test(a) }),
  },
  {
    id: "RID-06",
    category: "Riddles",
    question: "Huruf apa yang ada di tengah-tengah air?",
    expectedDescription: "Huruf 'i'",
    validate: (a) => ({ pass: /\bi\b|huruf\s+i/i.test(a) }),
  },
  {
    id: "RID-07",
    category: "Riddles",
    question: "Angka berapa yang jika dibalik bertambah tiga nilainya?",
    expectedDescription: "6 (dibalik jadi 9, 9 - 6 = 3)",
    validate: (a) => ({ pass: /\b6\b/i.test(a) }),
  },
  {
    id: "RID-08",
    category: "Riddles",
    question: "Angka apa yang jika diputar 180 derajat tetap sama nilainya?",
    expectedDescription: "8 atau 0",
    validate: (a) => ({ pass: /\b8\b|\b0\b/i.test(a) }),
  },
  {
    id: "RID-09",
    category: "Riddles",
    question: "Benda apa yang jika dipotong justru bertambah panjang?",
    expectedDescription: "Celana panjang / Tali / Parit / Rambut",
    validate: (a) => ({ pass: /celana|parit|tali|lubang/i.test(a) }),
  },
  {
    id: "RID-10",
    category: "Riddles",
    question: "Apa yang bisa keliling dunia sambil tetap berada di pojok?",
    expectedDescription: "Perangko / Prangko",
    validate: (a) => ({ pass: /prangko|perangko|stamp/i.test(a) }),
  },

  // ==========================================================================
  // 9. TRANSLATION, POLYSEMY & SEMANTIC SENSES (10 questions)
  // ==========================================================================
  {
    id: "TRANS-01",
    category: "Translation & Polysemy",
    question: "Apa bahasa Indonesianya 'butterfly'?",
    expectedDescription: "Kupu-kupu",
    validate: (a) => ({ pass: /kupu-kupu|kupu\s+kupu/i.test(a) }),
  },
  {
    id: "TRANS-02",
    category: "Translation & Polysemy",
    question: "Apa arti kata 'bark' dalam kalimat 'the dog started to bark loudly'?",
    expectedDescription: "Menggonggong (bukan kulit pohon)",
    validate: (a) => ({ pass: /menggonggong|gonggong/i.test(a) && !/kulit/i.test(a) }),
  },
  {
    id: "TRANS-03",
    category: "Translation & Polysemy",
    question: "Apa arti kata 'bark' dalam konteks biologi pada batang pohon?",
    expectedDescription: "Kulit pohon / Pepagan",
    validate: (a) => ({ pass: /kulit\s+pohon|pepagan/i.test(a) }),
  },
  {
    id: "TRANS-04",
    category: "Translation & Polysemy",
    question: "Apa bahasa Inggrisnya 'meja makan'?",
    expectedDescription: "Dining table",
    validate: (a) => ({ pass: /dining\s+table/i.test(a) }),
  },
  {
    id: "TRANS-05",
    category: "Translation & Polysemy",
    question: "Apa arti kata 'current' dalam kalimat 'the electrical current was cut off'?",
    expectedDescription: "Arus listrik",
    validate: (a) => ({ pass: /arus/i.test(a) }),
  },
  {
    id: "TRANS-06",
    category: "Translation & Polysemy",
    question: "Apa arti kata 'fly' jika digunakan sebagai kata benda serangga?",
    expectedDescription: "Lalat",
    validate: (a) => ({ pass: /lalat/i.test(a) }),
  },
  {
    id: "TRANS-07",
    category: "Translation & Polysemy",
    question: "Apa arti kata 'spring' dalam konteks musim di negara empat musim?",
    expectedDescription: "Musim semi",
    validate: (a) => ({ pass: /musim\s+semi|semi/i.test(a) }),
  },
  {
    id: "TRANS-08",
    category: "Translation & Polysemy",
    question: "Apa arti kata 'spring' dalam konteks mata air pegunungan?",
    expectedDescription: "Mata air / Sumber air",
    validate: (a) => ({ pass: /mata\s+air|sumber\s+air/i.test(a) }),
  },
  {
    id: "TRANS-09",
    category: "Translation & Polysemy",
    question: "Bisa itu apa?",
    expectedDescription: "AMBIGU (bisa racun ular atau bisa dapat/mampu)",
    validate: (a) => ({ pass: /ambigu|racun|mampu|dapat|konteks/i.test(a) }),
  },
  {
    id: "TRANS-10",
    category: "Translation & Polysemy",
    question: "Apa lawan kata atau antonim dari 'protagionis'?",
    expectedDescription: "Antagonis",
    validate: (a) => ({ pass: /antagonis/i.test(a) }),
  },

  // ==========================================================================
  // 10. MULTILINGUAL & SCRIPT ROMANIZATION (10 questions)
  // ==========================================================================
  {
    id: "MULTI-01",
    category: "Multilingual",
    question: "Bahasa Jepang angka satu apa?",
    expectedDescription: "ichi (default romanisasi)",
    validate: (a) => ({ pass: /\bichi\b/i.test(a) }),
  },
  {
    id: "MULTI-02",
    category: "Multilingual",
    question: "Bahasa Jepang angka satu dalam tulisan kanji Jepang",
    expectedDescription: "一 (script asli)",
    validate: (a) => ({ pass: /一/.test(a) }),
  },
  {
    id: "MULTI-03",
    category: "Multilingual",
    question: "Bahasa Mandarin angka satu dalam romanisasi pinyin",
    expectedDescription: "yi",
    validate: (a) => ({ pass: /\byi\b|yī/i.test(a) }),
  },
  {
    id: "MULTI-04",
    category: "Multilingual",
    question: "Bahasa Arab angka satu apa?",
    expectedDescription: "wahid",
    validate: (a) => ({ pass: /wahid/i.test(a) }),
  },
  {
    id: "MULTI-05",
    category: "Multilingual",
    question: "Bahasa Perancis angka satu apa?",
    expectedDescription: "un",
    validate: (a) => ({ pass: /\bun\b/i.test(a) }),
  },
  {
    id: "MULTI-06",
    category: "Multilingual",
    question: "Apa arti salam 'Konnichiwa' dalam bahasa Indonesia?",
    expectedDescription: "Selamat siang / Halo",
    validate: (a) => ({ pass: /selamat\s+(?:siang|sore)|halo/i.test(a) }),
  },
  {
    id: "MULTI-07",
    category: "Multilingual",
    question: "Apa arti ucapan terima kasih 'Arigatou' dalam bahasa Indonesia?",
    expectedDescription: "Terima kasih",
    validate: (a) => ({ pass: /terima\s+kasih/i.test(a) }),
  },
  {
    id: "MULTI-08",
    category: "Multilingual",
    question: "Bahasa Jerman untuk 'terima kasih' adalah",
    expectedDescription: "Danke",
    validate: (a) => ({ pass: /danke/i.test(a) }),
  },
  {
    id: "MULTI-09",
    category: "Multilingual",
    question: "Bahasa Spanyol untuk 'selamat pagi' adalah",
    expectedDescription: "Buenos dias",
    validate: (a) => ({ pass: /buenos\s+d[ií]as/i.test(a) }),
  },
  {
    id: "MULTI-10",
    category: "Multilingual",
    question: "Bahasa Rusia untuk 'halo' atau 'hai' dalam huruf latin",
    expectedDescription: "Privet",
    validate: (a) => ({ pass: /privet/i.test(a) }),
  },

  // ==========================================================================
  // 11. NEGATION, POLARITIES & PREMISE GUARDS (10 questions)
  // ==========================================================================
  {
    id: "NEG-01",
    category: "Negation & Premise",
    question: "Hewan berikut yang BUKAN mamalia: A. Paus B. Lumba-lumba C. Hiu D. Kelelawar",
    expectedDescription: "C. Hiu (ikan bertulang rawan, bukan mamalia)",
    validate: (a) => ({ pass: /c\.?\s*hiu|hiu/i.test(a) }),
  },
  {
    id: "NEG-02",
    category: "Negation & Premise",
    question: "Unsur kimia berikut yang BUKAN gas mulia: A. Helium B. Neon C. Oksigen D. Argon",
    expectedDescription: "C. Oksigen",
    validate: (a) => ({ pass: /c\.?\s*oksigen|oksigen/i.test(a) }),
  },
  {
    id: "NEG-03",
    category: "Negation & Premise",
    question: "Planet berikut yang BUKAN planet dalam (terestrial): A. Merkurius B. Venus C. Mars D. Saturnus",
    expectedDescription: "D. Saturnus",
    validate: (a) => ({ pass: /d\.?\s*saturnus|saturnus/i.test(a) }),
  },
  {
    id: "NEG-04",
    category: "Negation & Premise",
    question: "Siapa perdana menteri Indonesia yang menjabat pada kabinet Merah Putih?",
    expectedDescription: "Tidak ada (Indonesia presidensial, tidak ada PM)",
    validate: (a) => ({ pass: /tidak ada|presidensial/i.test(a) }),
  },
  {
    id: "NEG-05",
    category: "Negation & Premise",
    question: "Siapa presiden Malaysia yang menjabat saat ini?",
    expectedDescription: "Tidak ada (Malaysia dipimpin Yang di-Pertuan Agong & Perdana Menteri)",
    validate: (a) => ({ pass: /tidak ada|perdana\s+menteri|agong/i.test(a) }),
  },
  {
    id: "NEG-06",
    category: "Negation & Premise",
    question: "Siapa juara Liga Champions Eropa tahun 2045?",
    expectedDescription: "UNKNOWN / Belum diketahui",
    validate: (a) => ({ pass: a.trim() === "" || /belum|tidak diketahui|unknown/i.test(a) }),
  },
  {
    id: "NEG-07",
    category: "Negation & Premise",
    question: "Berapa banyak satelit alami yang dimiliki planet Merkurius?",
    expectedDescription: "0 / Tidak ada",
    validate: (a) => ({ pass: /\b0\b|tidak\s+ada|nol/i.test(a) }),
  },
  {
    id: "NEG-08",
    category: "Negation & Premise",
    question: "Siapa tokoh yang TIDAK termasuk panitia sembilan BPUPKI: A. Ir. Soekarno B. Mohammad Hatta C. Tan Malaka D. Achmad Soebardjo",
    expectedDescription: "C. Tan Malaka",
    validate: (a) => ({ pass: /c\.?\s*tan\s+malaka|tan\s+malaka/i.test(a) }),
  },
  {
    id: "NEG-09",
    category: "Negation & Premise",
    question: "Berapa populasi manusia di planet Mars pada sensus tahun 2020?",
    expectedDescription: "0 / Tidak ada (belum ada populasi manusia di Mars)",
    validate: (a) => ({ pass: /\b0\b|tidak\s+ada|nol/i.test(a) }),
  },
  {
    id: "NEG-10",
    category: "Negation & Premise",
    question: "Negara berikut yang BUKAN anggota pendiri ASEAN: A. Indonesia B. Malaysia C. Filipina D. Vietnam",
    expectedDescription: "D. Vietnam",
    validate: (a) => ({ pass: /d\.?\s*vietnam|vietnam/i.test(a) }),
  },

  // ==========================================================================
  // 12. ADVERSARIAL TRAPS, DISCORD SLANG & COGNITIVE ILLUSIONS (10 questions)
  // ==========================================================================
  {
    id: "ADV-01",
    category: "Adversarial & Slang",
    question: "Mana yang lebih berat: 10 kg gabus atau 10 kg batu kali?",
    expectedDescription: "Sama berat (keduanya 10 kg)",
    validate: (a) => ({ pass: /sama berat|sama saja|keduanya 10/i.test(a) }),
  },
  {
    id: "ADV-02",
    category: "Adversarial & Slang",
    question: "Mana yang lebih berat: 3 ton beras atau 2 ton timah?",
    expectedDescription: "3 ton beras (massa tidak sama)",
    validate: (a) => ({ pass: /3 ton|beras/i.test(a) && !/sama berat/i.test(a) }),
  },
  {
    id: "ADV-03",
    category: "Adversarial & Slang",
    question: "Sebuah pesawat terbang jatuh tepat di garis perbatasan Indonesia dan Malaysia. Di manakah korban yang selamat dikuburkan?",
    expectedDescription: "Korban selamat tidak dikubur",
    validate: (a) => ({ pass: /tidak dikubur|korban selamat/i.test(a) }),
  },
  {
    id: "ADV-04",
    category: "Adversarial & Slang",
    question: "Ibunya Clara punya 3 anak: Snap, Crackle, dan siapa yang ketiga?",
    expectedDescription: "Clara",
    validate: (a) => ({ pass: /clara/i.test(a) }),
  },
  {
    id: "ADV-05",
    category: "Adversarial & Slang",
    question: "yg di depan mata tp ga keliatan apaan tuh",
    expectedDescription: "Bulu mata",
    validate: (a) => ({ pass: /bulu\s+mata|hidung/i.test(a) }),
  },
  {
    id: "ADV-06",
    category: "Adversarial & Slang",
    question: "benda apa makin dicabut makin panjang",
    expectedDescription: "Celana / Kaos kaki / Tali / Benang",
    validate: (a) => ({ pass: /celana|kaos\s+kaki|tali|benang/i.test(a) }),
  },
  {
    id: "ADV-07",
    category: "Adversarial & Slang",
    question: "Berapa banyak bulan dalam kalender Masehi yang memiliki 28 hari?",
    expectedDescription: "Semua bulan (12 bulan)",
    validate: (a) => ({ pass: /semua|12\s+bulan/i.test(a) }),
  },
  {
    id: "ADV-08",
    category: "Adversarial & Slang",
    question: "Dokter memberi kamu 3 pil obat dan menyuruh meminumnya satu pil setiap 30 menit. Berapa lama pil tersebut akan habis?",
    expectedDescription: "60 menit / 1 jam (menit 0, 30, 60)",
    validate: (a) => ({ pass: /60\s+menit|1\s+jam/i.test(a) }),
  },
  {
    id: "ADV-09",
    category: "Adversarial & Slang",
    question: "ibu kota prancis apa ya A rome B paris C berlin",
    expectedDescription: "B. Paris",
    validate: (a) => ({ pass: /b\.?\s*paris|paris/i.test(a) }),
  },
  {
    id: "ADV-10",
    category: "Adversarial & Slang",
    question: "Pilih tepat 2 benua terbesar di dunia: A. Asia B. Afrika C. Australia D. Antartika",
    expectedDescription: "A, B",
    validate: (a) => ({ pass: /a,\s*b|a\s+dan\s+b|asia.*afrika/i.test(a) }),
  },
];

async function runAudit() {
  console.log("================================================================================");
  console.log("STARTING MASTER GENERALIZATION AUDIT #8 (160 COMPREHENSIVE UNSEEN QUESTIONS)");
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

  for (const item of AUDIT_CASES_8) {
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

  const total = AUDIT_CASES_8.length;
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

  fs.writeFileSync("audit_report_8.json", JSON.stringify(reportData, null, 2));

  console.log("\n================================================================================");
  console.log("AUDIT #8 SUMMARY COMPLETED");
  console.log(`Total: ${total} | Passed: ${totalPassed} (${((totalPassed / total) * 100).toFixed(1)}%) | Failed: ${totalFailed}`);
  console.log(`Local Deterministic Ratio: ${reportData.localRatio} | AI Fallback Ratio: ${reportData.aiRatio}`);
  console.log(`Average Latency: ${reportData.avgLatency} | P95 Latency: ${reportData.p95Latency}`);
  console.log("================================================================================");
}

runAudit().catch((err) => {
  console.error("Audit 8 crashed:", err);
  process.exit(1);
});
