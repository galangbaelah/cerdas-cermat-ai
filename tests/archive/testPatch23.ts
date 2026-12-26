/**
 * CERDAS CERMAT AI — PATCH #23 TEST SUITE
 * Knowledge Generalization & Deep Reasoning Engine
 * Location: server/testPatch23.ts
 *
 * 200 Completely Unseen Benchmark Tests across 9 Core Dimensions:
 * 1. MULTI_HOP (30 tests: 2-hop, 3-hop, 4-hop)
 * 2. CROSS_DOMAIN (25 tests: history+geo, science+geo, math+word problem, temporal+history)
 * 3. COMPARISON (25 tests: height, length, area, speed, distance, age, population)
 * 4. NEGATION (25 tests: BUKAN, TIDAK, KECUALI, MANAKAH YANG BUKAN)
 * 5. TEMPORAL (20 tests: centuries, decades, timezones, intervals, days)
 * 6. RELATIONAL (20 tests: containers, capitals, currencies, languages, orbits)
 * 7. AMBIGUOUS_WORDING (20 tests: conversational Indonesian, indirect, slang)
 * 8. UNKNOWN_KNOWLEDGE (15 tests: unrecorded trivia, unmeasurable counts, distant future -> TIDAK PASTI)
 * 9. ADVERSARIAL (20 tests: trick questions, cognitive illusions, distractors)
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";

export interface TestCase23 {
  id: string;
  category:
    | "MULTI_HOP"
    | "CROSS_DOMAIN"
    | "COMPARISON"
    | "NEGATION"
    | "TEMPORAL"
    | "RELATIONAL"
    | "AMBIGUOUS"
    | "UNKNOWN"
    | "ADVERSARIAL";
  question: string;
  expectedDescription: string;
  validate: (actual: string) => boolean;
}

export const TEST_CASES_23: TestCase23[] = [
  // ============================================================================
  // 1. MULTI-HOP REASONING (30 tests: 2-hop, 3-hop, 4-hop)
  // ============================================================================
  {
    id: "MH-01",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Menara Eiffel berada?",
    expectedDescription: "Paris",
    validate: (a) => /paris/i.test(a),
  },
  {
    id: "MH-02",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Colosseum berada?",
    expectedDescription: "Roma",
    validate: (a) => /roma|rome/i.test(a),
  },
  {
    id: "MH-03",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Menara Pisa berada?",
    expectedDescription: "Roma",
    validate: (a) => /roma|rome/i.test(a),
  },
  {
    id: "MH-04",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Patung Liberty berada?",
    expectedDescription: "Washington D.C.",
    validate: (a) => /washington/i.test(a),
  },
  {
    id: "MH-05",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Gedung Putih berada?",
    expectedDescription: "Washington D.C.",
    validate: (a) => /washington/i.test(a),
  },
  {
    id: "MH-06",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Piramida Giza berada?",
    expectedDescription: "Kairo",
    validate: (a) => /kairo|cairo/i.test(a),
  },
  {
    id: "MH-07",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Danau Titicaca berada?",
    expectedDescription: "Lima",
    validate: (a) => /lima|la\s+paz|sucre/i.test(a),
  },
  {
    id: "MH-08",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Machu Picchu berada?",
    expectedDescription: "Lima",
    validate: (a) => /lima/i.test(a),
  },
  {
    id: "MH-09",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Gunung Fuji berada?",
    expectedDescription: "Tokyo",
    validate: (a) => /tokyo/i.test(a),
  },
  {
    id: "MH-10",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Gunung Kilimanjaro berada?",
    expectedDescription: "Dodoma",
    validate: (a) => /dodoma/i.test(a),
  },
  {
    id: "MH-11",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Taj Mahal berada?",
    expectedDescription: "New Delhi",
    validate: (a) => /new\s+delhi|delhi/i.test(a),
  },
  {
    id: "MH-12",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Big Ben berada?",
    expectedDescription: "London",
    validate: (a) => /london/i.test(a),
  },
  {
    id: "MH-13",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Sydney Opera House berada?",
    expectedDescription: "Canberra",
    validate: (a) => /canberra/i.test(a),
  },
  {
    id: "MH-14",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Angkor Wat berada?",
    expectedDescription: "Phnom Penh",
    validate: (a) => /phnom\s+penh/i.test(a),
  },
  {
    id: "MH-15",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Parthenon berada?",
    expectedDescription: "Athena",
    validate: (a) => /athena|athens/i.test(a),
  },
  {
    id: "MH-16",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Hagia Sophia berada?",
    expectedDescription: "Ankara",
    validate: (a) => /ankara/i.test(a),
  },
  {
    id: "MH-17",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Burj Khalifa berada?",
    expectedDescription: "Abu Dhabi",
    validate: (a) => /abu\s+dhabi/i.test(a),
  },
  {
    id: "MH-18",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat kota batu Petra berada?",
    expectedDescription: "Amman",
    validate: (a) => /amman/i.test(a),
  },
  {
    id: "MH-19",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat berdirinya Tembok Berlin?",
    expectedDescription: "Berlin",
    validate: (a) => /berlin/i.test(a),
  },
  {
    id: "MH-20",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Candi Borobudur berada?",
    expectedDescription: "Jakarta",
    validate: (a) => /jakarta/i.test(a),
  },
  {
    id: "MH-21",
    category: "MULTI_HOP",
    question: "Benua tempat negara tempat Gunung Kilimanjaro berada?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "MH-22",
    category: "MULTI_HOP",
    question: "Benua tempat negara tempat Menara Eiffel berada?",
    expectedDescription: "Eropa",
    validate: (a) => /eropa|europe/i.test(a),
  },
  {
    id: "MH-23",
    category: "MULTI_HOP",
    question: "Benua tempat negara tempat Taj Mahal berada?",
    expectedDescription: "Asia",
    validate: (a) => /asia/i.test(a),
  },
  {
    id: "MH-24",
    category: "MULTI_HOP",
    question: "Benua tempat negara tempat Machu Picchu berada?",
    expectedDescription: "Amerika Selatan",
    validate: (a) => /amerika\s+selatan|south\s+america/i.test(a),
  },
  {
    id: "MH-25",
    category: "MULTI_HOP",
    question: "Benua tempat negara tempat Colosseum berada?",
    expectedDescription: "Eropa",
    validate: (a) => /eropa|europe/i.test(a),
  },
  {
    id: "MH-26",
    category: "MULTI_HOP",
    question: "Mata uang negara tempat Menara Eiffel berada?",
    expectedDescription: "Euro",
    validate: (a) => /euro/i.test(a),
  },
  {
    id: "MH-27",
    category: "MULTI_HOP",
    question: "Mata uang negara tempat Taj Mahal berada?",
    expectedDescription: "Rupee",
    validate: (a) => /rupee/i.test(a),
  },
  {
    id: "MH-28",
    category: "MULTI_HOP",
    question: "Mata uang negara tempat Colosseum berada?",
    expectedDescription: "Euro",
    validate: (a) => /euro/i.test(a),
  },
  {
    id: "MH-29",
    category: "MULTI_HOP",
    question: "Bahasa resmi negara tempat Piramida Giza berada?",
    expectedDescription: "Bahasa Arab",
    validate: (a) => /arab/i.test(a),
  },
  {
    id: "MH-30",
    category: "MULTI_HOP",
    question: "Satelit alami terbesar dari planet tempat Gunung Olympus Mons berada adalah?",
    expectedDescription: "Phobos",
    validate: (a) => /phobos/i.test(a),
  },

  // ============================================================================
  // 2. CROSS-DOMAIN REASONING (25 tests)
  // ============================================================================
  {
    id: "CD-01",
    category: "CROSS_DOMAIN",
    question: "Perdana menteri negara tempat Menara Big Ben berada saat Perang Dunia II adalah?",
    expectedDescription: "Winston Churchill",
    validate: (a) => /churchill/i.test(a),
  },
  {
    id: "CD-02",
    category: "CROSS_DOMAIN",
    question: "Presiden negara tempat Patung Liberty berada yang menghapuskan perbudakan adalah?",
    expectedDescription: "Abraham Lincoln",
    validate: (a) => /lincoln/i.test(a),
  },
  {
    id: "CD-03",
    category: "CROSS_DOMAIN",
    question: "Negara tempat terjadinya Revolusi Bolshevik sekarang beribu kota di mana?",
    expectedDescription: "Moskow",
    validate: (a) => /moskow|moscow/i.test(a),
  },
  {
    id: "CD-04",
    category: "CROSS_DOMAIN",
    question: "Kaisar pertama dari negara tempat Menara Eiffel berada adalah?",
    expectedDescription: "Napoleon Bonaparte",
    validate: (a) => /napoleon/i.test(a),
  },
  {
    id: "CD-05",
    category: "CROSS_DOMAIN",
    question: "Siapa presiden pertama dari negara tempat Gedung Putih berada?",
    expectedDescription: "George Washington",
    validate: (a) => /george\s+washington|washington/i.test(a),
  },
  {
    id: "CD-06",
    category: "CROSS_DOMAIN",
    question: "Di sebuah peternakan terdapat 5 ekor ayam dan 3 ekor kambing. Berapa jumlah total kaki hewan-hewan tersebut?",
    expectedDescription: "22 kaki",
    validate: (a) => /\b22\b/i.test(a),
  },
  {
    id: "CD-07",
    category: "CROSS_DOMAIN",
    question: "Di sebuah peternakan terdapat 4 ekor sapi dan 2 ekor ayam. Berapa jumlah total kaki hewan-hewan tersebut?",
    expectedDescription: "20 kaki",
    validate: (a) => /\b20\b/i.test(a),
  },
  {
    id: "CD-08",
    category: "CROSS_DOMAIN",
    question: "Sebuah mobil menempuh jarak 150 km dalam waktu 2 jam. Berapa kecepatan rata-rata mobil tersebut?",
    expectedDescription: "75 km/jam",
    validate: (a) => /\b75\b/i.test(a),
  },
  {
    id: "CD-09",
    category: "CROSS_DOMAIN",
    question: "Jika sebuah mobil melaju dengan kecepatan 80 km/jam selama 2.5 jam, berapa jarak yang ditempuh?",
    expectedDescription: "200 km",
    validate: (a) => /\b200\b/i.test(a),
  },
  {
    id: "CD-10",
    category: "CROSS_DOMAIN",
    question: "Budi membeli 3 buku seharga 15.000 rupiah per buku dan membayar dengan uang 50.000 rupiah. Berapa uang kembaliannya?",
    expectedDescription: "5.000 rupiah",
    validate: (a) => /5\.?000/i.test(a),
  },
  {
    id: "CD-11",
    category: "CROSS_DOMAIN",
    question: "Andi membeli 4 pensil seharga 2.000 rupiah per pensil dan membayar dengan uang 10.000 rupiah. Berapa uang kembaliannya?",
    expectedDescription: "2.000 rupiah",
    validate: (a) => /2\.?000/i.test(a),
  },
  {
    id: "CD-12",
    category: "CROSS_DOMAIN",
    question: "Berapa abad dalam kurun waktu 300 tahun?",
    expectedDescription: "3 abad",
    validate: (a) => /\b3\b/i.test(a),
  },
  {
    id: "CD-13",
    category: "CROSS_DOMAIN",
    question: "Berapa dekade dalam kurun waktu 50 tahun?",
    expectedDescription: "5 dekade",
    validate: (a) => /\b5\b/i.test(a),
  },
  {
    id: "CD-14",
    category: "CROSS_DOMAIN",
    question: "Organisme fotosintetik utama di hutan hujan Amazon berada di benua apa?",
    expectedDescription: "Amerika Selatan",
    validate: (a) => /amerika\s+selatan|south\s+america/i.test(a),
  },
  {
    id: "CD-15",
    category: "CROSS_DOMAIN",
    question: "Benua tempat peradaban Lembah Sungai Nil berkembang adalah?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "CD-16",
    category: "CROSS_DOMAIN",
    question: "Benua tempat negara asal mata uang Yen berada adalah?",
    expectedDescription: "Asia",
    validate: (a) => /asia/i.test(a),
  },
  {
    id: "CD-17",
    category: "CROSS_DOMAIN",
    question: "Benua tempat negara beribu kota Tokyo berada adalah?",
    expectedDescription: "Asia",
    validate: (a) => /asia/i.test(a),
  },
  {
    id: "CD-18",
    category: "CROSS_DOMAIN",
    question: "Benua tempat negara beribu kota Kairo berada adalah?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "CD-19",
    category: "CROSS_DOMAIN",
    question: "Berapa jumlah kaki total pada 3 ekor kambing dan 4 ekor ayam?",
    expectedDescription: "20 kaki",
    validate: (a) => /\b20\b/i.test(a),
  },
  {
    id: "CD-20",
    category: "CROSS_DOMAIN",
    question: "Jika sebuah mobil melaju dengan kecepatan 60 km/jam selama 3 jam, berapa jarak yang ditempuh?",
    expectedDescription: "180 km",
    validate: (a) => /\b180\b/i.test(a),
  },
  {
    id: "CD-21",
    category: "CROSS_DOMAIN",
    question: "Berapa abad dalam kurun waktu 500 tahun?",
    expectedDescription: "5 abad",
    validate: (a) => /\b5\b/i.test(a),
  },
  {
    id: "CD-22",
    category: "CROSS_DOMAIN",
    question: "Berapa dekade dalam kurun waktu 70 tahun?",
    expectedDescription: "7 dekade",
    validate: (a) => /\b7\b/i.test(a),
  },
  {
    id: "CD-23",
    category: "CROSS_DOMAIN",
    question: "Presiden pertama Republik Indonesia yang membacakan naskah Proklamasi Kemerdekaan adalah?",
    expectedDescription: "Ir. Soekarno",
    validate: (a) => /soekarno/i.test(a),
  },
  {
    id: "CD-24",
    category: "CROSS_DOMAIN",
    question: "Penemu penisilin yang berasal dari negara tempat Menara Big Ben berada adalah?",
    expectedDescription: "Alexander Fleming",
    validate: (a) => /fleming/i.test(a),
  },
  {
    id: "CD-25",
    category: "CROSS_DOMAIN",
    question: "Ibu kota negara tempat Menara Eiffel berada sekarang adalah?",
    expectedDescription: "Paris",
    validate: (a) => /paris/i.test(a),
  },

  // ============================================================================
  // 3. COMPARISON ENGINE (25 tests)
  // ============================================================================
  {
    id: "CMP-01",
    category: "COMPARISON",
    question: "Mana yang lebih tinggi, Gunung Everest atau Gunung Kilimanjaro?",
    expectedDescription: "Gunung Everest",
    validate: (a) => /everest/i.test(a),
  },
  {
    id: "CMP-02",
    category: "COMPARISON",
    question: "Mana yang lebih tinggi, Burj Khalifa atau Menara Eiffel?",
    expectedDescription: "Burj Khalifa",
    validate: (a) => /burj\s+khalifa/i.test(a),
  },
  {
    id: "CMP-03",
    category: "COMPARISON",
    question: "Mana yang lebih tinggi, Gunung Aconcagua atau Gunung Kilimanjaro?",
    expectedDescription: "Gunung Aconcagua",
    validate: (a) => /aconcagua/i.test(a),
  },
  {
    id: "CMP-04",
    category: "COMPARISON",
    question: "Mana yang lebih panjang, Sungai Nil atau Sungai Amazon?",
    expectedDescription: "Sungai Nil",
    validate: (a) => /nil|nile/i.test(a),
  },
  {
    id: "CMP-05",
    category: "COMPARISON",
    question: "Mana yang lebih panjang, Sungai Amazon atau Sungai Yangtze?",
    expectedDescription: "Sungai Amazon",
    validate: (a) => /amazon/i.test(a),
  },
  {
    id: "CMP-06",
    category: "COMPARISON",
    question: "Mana yang lebih besar ukurannya, planet Jupiter atau Saturnus?",
    expectedDescription: "Jupiter",
    validate: (a) => /jupiter|yupiter/i.test(a),
  },
  {
    id: "CMP-07",
    category: "COMPARISON",
    question: "Mana yang lebih besar ukurannya, planet Bumi atau Mars?",
    expectedDescription: "Bumi",
    validate: (a) => /bumi|earth/i.test(a),
  },
  {
    id: "CMP-08",
    category: "COMPARISON",
    question: "Mana yang lebih luas, Samudra Pasifik atau Samudra Atlantik?",
    expectedDescription: "Samudra Pasifik",
    validate: (a) => /pasifik|pacific/i.test(a),
  },
  {
    id: "CMP-09",
    category: "COMPARISON",
    question: "Mana yang lebih luas, benua Asia atau benua Afrika?",
    expectedDescription: "Asia",
    validate: (a) => /asia/i.test(a),
  },
  {
    id: "CMP-10",
    category: "COMPARISON",
    question: "Mana yang lebih luas wilayahnya, Rusia atau Kanada?",
    expectedDescription: "Rusia",
    validate: (a) => /rusia|russia/i.test(a),
  },
  {
    id: "CMP-11",
    category: "COMPARISON",
    question: "Mana yang lebih cepat, kecepatan cahaya atau kecepatan suara?",
    expectedDescription: "Kecepatan cahaya",
    validate: (a) => /cahaya|light/i.test(a),
  },
  {
    id: "CMP-12",
    category: "COMPARISON",
    question: "Mana yang lebih cepat berlari, cheetah atau singa?",
    expectedDescription: "Cheetah",
    validate: (a) => /cheetah/i.test(a),
  },
  {
    id: "CMP-13",
    category: "COMPARISON",
    question: "Mana yang lebih dekat ke Matahari, planet Merkurius atau Venus?",
    expectedDescription: "Merkurius",
    validate: (a) => /merkurius|mercury/i.test(a),
  },
  {
    id: "CMP-14",
    category: "COMPARISON",
    question: "Mana yang lebih dekat ke Matahari, planet Venus atau Bumi?",
    expectedDescription: "Venus",
    validate: (a) => /venus/i.test(a),
  },
  {
    id: "CMP-15",
    category: "COMPARISON",
    question: "Mana yang lebih jauh dari Matahari, planet Neptunus atau Saturnus?",
    expectedDescription: "Neptunus",
    validate: (a) => /neptunus|neptune/i.test(a),
  },
  {
    id: "CMP-16",
    category: "COMPARISON",
    question: "Mana yang terjadi lebih dulu, Perang Dunia I atau Perang Dunia II?",
    expectedDescription: "Perang Dunia I",
    validate: (a) => /perang\s+dunia\s+i\b|perang\s+dunia\s+1\b/i.test(a) && !/ii|2/i.test(a.replace(/perang\s+dunia\s+i/i, "")),
  },
  {
    id: "CMP-17",
    category: "COMPARISON",
    question: "Mana yang lebih tua usianya, Candi Borobudur atau Menara Eiffel?",
    expectedDescription: "Candi Borobudur",
    validate: (a) => /borobudur/i.test(a),
  },
  {
    id: "CMP-18",
    category: "COMPARISON",
    question: "Gunung tertinggi di dunia adalah?",
    expectedDescription: "Gunung Everest",
    validate: (a) => /everest/i.test(a),
  },
  {
    id: "CMP-19",
    category: "COMPARISON",
    question: "Sungai terpanjang di dunia adalah?",
    expectedDescription: "Sungai Nil",
    validate: (a) => /nil|nile/i.test(a),
  },
  {
    id: "CMP-20",
    category: "COMPARISON",
    question: "Planet terbesar di tata surya kita adalah?",
    expectedDescription: "Jupiter",
    validate: (a) => /jupiter|yupiter/i.test(a),
  },
  {
    id: "CMP-21",
    category: "COMPARISON",
    question: "Planet terkecil di tata surya kita adalah?",
    expectedDescription: "Merkurius",
    validate: (a) => /merkurius|mercury/i.test(a),
  },
  {
    id: "CMP-22",
    category: "COMPARISON",
    question: "Planet terdekat dari Matahari adalah?",
    expectedDescription: "Merkurius",
    validate: (a) => /merkurius|mercury/i.test(a),
  },
  {
    id: "CMP-23",
    category: "COMPARISON",
    question: "Samudra terluas di dunia adalah?",
    expectedDescription: "Samudra Pasifik",
    validate: (a) => /pasifik|pacific/i.test(a),
  },
  {
    id: "CMP-24",
    category: "COMPARISON",
    question: "Benua terluas di dunia adalah?",
    expectedDescription: "Asia",
    validate: (a) => /asia/i.test(a),
  },
  {
    id: "CMP-25",
    category: "COMPARISON",
    question: "Negara dengan luas wilayah terbesar di dunia adalah?",
    expectedDescription: "Rusia",
    validate: (a) => /rusia|russia/i.test(a),
  },

  // ============================================================================
  // 4. NEGATION DEPTH (25 tests)
  // ============================================================================
  {
    id: "NEG-01",
    category: "NEGATION",
    question: "Negara berikut yang BUKAN anggota pendiri ASEAN: A. Indonesia B. Malaysia C. Filipina D. Vietnam",
    expectedDescription: "D. Vietnam",
    validate: (a) => /d\.?\s*vietnam|vietnam/i.test(a),
  },
  {
    id: "NEG-02",
    category: "NEGATION",
    question: "Hewan manakah yang BUKAN mamalia: A. Paus B. Lumba-lumba C. Hiu D. Kelelawar",
    expectedDescription: "C. Hiu",
    validate: (a) => /c\.?\s*hiu|hiu/i.test(a),
  },
  {
    id: "NEG-03",
    category: "NEGATION",
    question: "Manakah yang TIDAK termasuk planet berbatu (terestrial): A. Merkurius B. Venus C. Jupiter D. Mars",
    expectedDescription: "C. Jupiter",
    validate: (a) => /c\.?\s*jupiter|jupiter/i.test(a),
  },
  {
    id: "NEG-04",
    category: "NEGATION",
    question: "Benua berikut yang TIDAK dilalui garis khatulistiwa adalah: A. Asia B. Afrika C. Eropa D. Amerika Selatan",
    expectedDescription: "C. Eropa",
    validate: (a) => /c\.?\s*eropa|eropa/i.test(a),
  },
  {
    id: "NEG-05",
    category: "NEGATION",
    question: "Zat berikut yang BUKAN merupakan unsur kimia melainkan senyawa: A. Oksigen B. Hidrogen C. Air (H2O) D. Karbon",
    expectedDescription: "C. Air (H2O)",
    validate: (a) => /c\.?\s*air|air/i.test(a),
  },
  {
    id: "NEG-06",
    category: "NEGATION",
    question: "Berikut yang BUKAN candi bercorak Buddha di Indonesia: A. Candi Borobudur B. Candi Mendut C. Candi Prambanan D. Candi Sewu",
    expectedDescription: "C. Candi Prambanan",
    validate: (a) => /c\.?\s*candi\s+prambanan|prambanan/i.test(a),
  },
  {
    id: "NEG-07",
    category: "NEGATION",
    question: "Siapa perdana menteri Indonesia saat ini?",
    expectedDescription: "Tidak ada (sistem presidensial)",
    validate: (a) => /tidak\s+ada/i.test(a),
  },
  {
    id: "NEG-08",
    category: "NEGATION",
    question: "Siapa presiden Malaysia sekarang?",
    expectedDescription: "Tidak ada (monarki konstitusional)",
    validate: (a) => /tidak\s+ada/i.test(a),
  },
  {
    id: "NEG-09",
    category: "NEGATION",
    question: "Berapa banyak satelit alami yang dimiliki planet Merkurius?",
    expectedDescription: "0 / Tidak ada",
    validate: (a) => /\b0\b|tidak\s+ada/i.test(a),
  },
  {
    id: "NEG-10",
    category: "NEGATION",
    question: "Berapa populasi manusia di planet Mars pada saat ini?",
    expectedDescription: "0 (Belum ada)",
    validate: (a) => /\b0\b|tidak\s+ada|belum\s+ada/i.test(a),
  },
  {
    id: "NEG-11",
    category: "NEGATION",
    question: "Negara berikut yang BUKAN anggota pendiri ASEAN adalah Vietnam, benar atau salah?",
    expectedDescription: "Benar",
    validate: (a) => /benar|ya/i.test(a),
  },
  {
    id: "NEG-12",
    category: "NEGATION",
    question: "Apakah laba-laba adalah serangga?",
    expectedDescription: "TIDAK (Laba-laba adalah arakhnida)",
    validate: (a) => /tidak|bukan/i.test(a),
  },
  {
    id: "NEG-13",
    category: "NEGATION",
    question: "Apakah kelelawar termasuk jenis burung?",
    expectedDescription: "TIDAK (Kelelawar adalah mamalia)",
    validate: (a) => /tidak|bukan/i.test(a),
  },
  {
    id: "NEG-14",
    category: "NEGATION",
    question: "Apakah paus adalah ikan?",
    expectedDescription: "TIDAK (Paus adalah mamalia)",
    validate: (a) => /tidak|bukan/i.test(a),
  },
  {
    id: "NEG-15",
    category: "NEGATION",
    question: "Apakah matahari mengorbit bumi?",
    expectedDescription: "TIDAK",
    validate: (a) => /tidak|bukan/i.test(a),
  },
  {
    id: "NEG-16",
    category: "NEGATION",
    question: "Apakah angka 9 adalah bilangan prima?",
    expectedDescription: "TIDAK (9 habis dibagi 3)",
    validate: (a) => /tidak|bukan/i.test(a),
  },
  {
    id: "NEG-17",
    category: "NEGATION",
    question: "Apakah angka 12 adalah bilangan prima?",
    expectedDescription: "TIDAK",
    validate: (a) => /tidak|bukan/i.test(a),
  },
  {
    id: "NEG-18",
    category: "NEGATION",
    question: "Apakah Sydney adalah ibu kota resmi negara Australia?",
    expectedDescription: "TIDAK (Ibu kota Australia adalah Canberra)",
    validate: (a) => /tidak|bukan/i.test(a),
  },
  {
    id: "NEG-19",
    category: "NEGATION",
    question: "Apakah Rio de Janeiro adalah ibu kota negara Brasil saat ini?",
    expectedDescription: "TIDAK (Ibu kota Brasil adalah Brasilia)",
    validate: (a) => /tidak|bukan/i.test(a),
  },
  {
    id: "NEG-20",
    category: "NEGATION",
    question: "Apakah New York adalah ibu kota negara Amerika Serikat?",
    expectedDescription: "TIDAK (Ibu kota AS adalah Washington D.C.)",
    validate: (a) => /tidak|bukan/i.test(a),
  },
  {
    id: "NEG-21",
    category: "NEGATION",
    question: "Manakah yang BUKAN merupakan warna primer: A. Merah B. Kuning C. Biru D. Hijau",
    expectedDescription: "D. Hijau",
    validate: (a) => /d\.?\s*hijau|hijau/i.test(a),
  },
  {
    id: "NEG-22",
    category: "NEGATION",
    question: "Planet berikut yang TIDAK memiliki cincin sama sekali: A. Saturnus B. Jupiter C. Merkurius D. Uranus",
    expectedDescription: "C. Merkurius",
    validate: (a) => /c\.?\s*merkurius|merkurius/i.test(a),
  },
  {
    id: "NEG-23",
    category: "NEGATION",
    question: "Berikut yang BUKAN negara di benua Eropa: A. Spanyol B. Jerman C. Brasil D. Italia",
    expectedDescription: "C. Brasil",
    validate: (a) => /c\.?\s*brasil|brasil/i.test(a),
  },
  {
    id: "NEG-24",
    category: "NEGATION",
    question: "Manakah hewan yang TIDAK bertelur (ovipar): A. Ayam B. Bebek C. Kucing D. Burung unta",
    expectedDescription: "C. Kucing",
    validate: (a) => /c\.?\s*kucing|kucing/i.test(a),
  },
  {
    id: "NEG-25",
    category: "NEGATION",
    question: "Siapa raja Amerika Serikat saat ini?",
    expectedDescription: "Tidak ada (republik presidensial)",
    validate: (a) => /tidak\s+ada/i.test(a),
  },

  // ============================================================================
  // 5. TEMPORAL REASONING (20 tests)
  // ============================================================================
  {
    id: "TMP-01",
    category: "TEMPORAL",
    question: "Jika sekarang hari Senin, hari apa 3 hari setelah kemarin?",
    expectedDescription: "Rabu",
    validate: (a) => /rabu/i.test(a),
  },
  {
    id: "TMP-02",
    category: "TEMPORAL",
    question: "Jika hari ini hari Minggu, hari apakah kemarin lusa?",
    expectedDescription: "Jumat",
    validate: (a) => /jumat/i.test(a),
  },
  {
    id: "TMP-03",
    category: "TEMPORAL",
    question: "Jika hari ini hari Rabu, hari apakah besok lusa?",
    expectedDescription: "Jumat",
    validate: (a) => /jumat/i.test(a),
  },
  {
    id: "TMP-04",
    category: "TEMPORAL",
    question: "Jika di Jakarta (WIB) pukul 09.00, maka di Bali (WITA) pukul berapa?",
    expectedDescription: "10.00",
    validate: (a) => /10\.?00/i.test(a),
  },
  {
    id: "TMP-05",
    category: "TEMPORAL",
    question: "Jika di Jayapura (WIT) pukul 14.00, maka di Jakarta (WIB) pukul berapa?",
    expectedDescription: "12.00",
    validate: (a) => /12\.?00/i.test(a),
  },
  {
    id: "TMP-06",
    category: "TEMPORAL",
    question: "Berapa tahun dalam kurun waktu 4 dasawarsa?",
    expectedDescription: "40 tahun",
    validate: (a) => /\b40\b/i.test(a),
  },
  {
    id: "TMP-07",
    category: "TEMPORAL",
    question: "Berapa tahun dalam kurun waktu 3 lustrum?",
    expectedDescription: "15 tahun",
    validate: (a) => /\b15\b/i.test(a),
  },
  {
    id: "TMP-08",
    category: "TEMPORAL",
    question: "Berapa tahun dalam kurun waktu 2 windu?",
    expectedDescription: "16 tahun",
    validate: (a) => /\b16\b/i.test(a),
  },
  {
    id: "TMP-09",
    category: "TEMPORAL",
    question: "Berapa tahun dalam 1 milenium?",
    expectedDescription: "1000 tahun",
    validate: (a) => /\b1\.?000\b/i.test(a),
  },
  {
    id: "TMP-10",
    category: "TEMPORAL",
    question: "Pada tanggal berapakah Indonesia memproklamasikan kemerdekaannya?",
    expectedDescription: "17 Agustus 1945",
    validate: (a) => /17\s+agustus/i.test(a),
  },
  {
    id: "TMP-11",
    category: "TEMPORAL",
    question: "Tahun berapakah Sumpah Pemuda diikrarkan?",
    expectedDescription: "1928",
    validate: (a) => /1928/i.test(a),
  },
  {
    id: "TMP-12",
    category: "TEMPORAL",
    question: "Pada tahun berapakah Perang Dunia II berakhir?",
    expectedDescription: "1945",
    validate: (a) => /1945/i.test(a),
  },
  {
    id: "TMP-13",
    category: "TEMPORAL",
    question: "Pada tahun berapakah manusia pertama kali mendarat di Bulan?",
    expectedDescription: "1969",
    validate: (a) => /1969/i.test(a),
  },
  {
    id: "TMP-14",
    category: "TEMPORAL",
    question: "Pada tahun berapakah kapal Titanic tenggelam?",
    expectedDescription: "1912",
    validate: (a) => /1912/i.test(a),
  },
  {
    id: "TMP-15",
    category: "TEMPORAL",
    question: "Jika di Makassar (WITA) pukul 15.00, maka di Jayapura (WIT) pukul berapa?",
    expectedDescription: "16.00",
    validate: (a) => /16\.?00/i.test(a),
  },
  {
    id: "TMP-16",
    category: "TEMPORAL",
    question: "Berapa abad dalam 400 tahun?",
    expectedDescription: "4 abad",
    validate: (a) => /\b4\b/i.test(a),
  },
  {
    id: "TMP-17",
    category: "TEMPORAL",
    question: "Berapa dekade dalam kurun waktu 90 tahun?",
    expectedDescription: "9 dekade",
    validate: (a) => /\b9\b/i.test(a),
  },
  {
    id: "TMP-18",
    category: "TEMPORAL",
    question: "Berapa tahun dalam kurun waktu 1 windu?",
    expectedDescription: "8 tahun",
    validate: (a) => /\b8\b/i.test(a),
  },
  {
    id: "TMP-19",
    category: "TEMPORAL",
    question: "Jika hari ini hari Selasa, hari apa 2 hari setelah besok?",
    expectedDescription: "Jumat",
    validate: (a) => /jumat/i.test(a),
  },
  {
    id: "TMP-20",
    category: "TEMPORAL",
    question: "Jika hari ini hari Kamis, hari apakah 3 hari yang lalu?",
    expectedDescription: "Senin",
    validate: (a) => /senin/i.test(a),
  },

  // ============================================================================
  // 6. RELATIONAL KNOWLEDGE (20 tests)
  // ============================================================================
  {
    id: "REL-01",
    category: "RELATIONAL",
    question: "Negara tempat Menara Eiffel berada adalah?",
    expectedDescription: "Prancis",
    validate: (a) => /prancis|france/i.test(a),
  },
  {
    id: "REL-02",
    category: "RELATIONAL",
    question: "Negara tempat Colosseum berada adalah?",
    expectedDescription: "Italia",
    validate: (a) => /italia|italy/i.test(a),
  },
  {
    id: "REL-03",
    category: "RELATIONAL",
    question: "Negara tempat Piramida Giza berada adalah?",
    expectedDescription: "Mesir",
    validate: (a) => /mesir|egypt/i.test(a),
  },
  {
    id: "REL-04",
    category: "RELATIONAL",
    question: "Negara tempat Gunung Fuji berada adalah?",
    expectedDescription: "Jepang",
    validate: (a) => /jepang|japan/i.test(a),
  },
  {
    id: "REL-05",
    category: "RELATIONAL",
    question: "Negara tempat Taj Mahal berada adalah?",
    expectedDescription: "India",
    validate: (a) => /india/i.test(a),
  },
  {
    id: "REL-06",
    category: "RELATIONAL",
    question: "Ibu kota negara Prancis adalah?",
    expectedDescription: "Paris",
    validate: (a) => /paris/i.test(a),
  },
  {
    id: "REL-07",
    category: "RELATIONAL",
    question: "Ibu kota negara Italia adalah?",
    expectedDescription: "Roma",
    validate: (a) => /roma|rome/i.test(a),
  },
  {
    id: "REL-08",
    category: "RELATIONAL",
    question: "Ibu kota negara Mesir adalah?",
    expectedDescription: "Kairo",
    validate: (a) => /kairo|cairo/i.test(a),
  },
  {
    id: "REL-09",
    category: "RELATIONAL",
    question: "Ibu kota negara Jepang adalah?",
    expectedDescription: "Tokyo",
    validate: (a) => /tokyo/i.test(a),
  },
  {
    id: "REL-10",
    category: "RELATIONAL",
    question: "Ibu kota negara Australia adalah?",
    expectedDescription: "Canberra",
    validate: (a) => /canberra/i.test(a),
  },
  {
    id: "REL-11",
    category: "RELATIONAL",
    question: "Ibu kota negara Amerika Serikat adalah?",
    expectedDescription: "Washington D.C.",
    validate: (a) => /washington/i.test(a),
  },
  {
    id: "REL-12",
    category: "RELATIONAL",
    question: "Ibu kota negara Tiongkok adalah?",
    expectedDescription: "Beijing",
    validate: (a) => /beijing/i.test(a),
  },
  {
    id: "REL-13",
    category: "RELATIONAL",
    question: "Ibu kota negara Rusia adalah?",
    expectedDescription: "Moskow",
    validate: (a) => /moskow|moscow/i.test(a),
  },
  {
    id: "REL-14",
    category: "RELATIONAL",
    question: "Ibu kota negara Jerman adalah?",
    expectedDescription: "Berlin",
    validate: (a) => /berlin/i.test(a),
  },
  {
    id: "REL-15",
    category: "RELATIONAL",
    question: "Ibu kota negara Brasil adalah?",
    expectedDescription: "Brasilia",
    validate: (a) => /brasilia/i.test(a),
  },
  {
    id: "REL-16",
    category: "RELATIONAL",
    question: "Ibu kota negara Argentina adalah?",
    expectedDescription: "Buenos Aires",
    validate: (a) => /buenos\s+aires/i.test(a),
  },
  {
    id: "REL-17",
    category: "RELATIONAL",
    question: "Benua tempat negara Tanzania berada adalah?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "REL-18",
    category: "RELATIONAL",
    question: "Benua tempat negara Peru berada adalah?",
    expectedDescription: "Amerika Selatan",
    validate: (a) => /amerika\s+selatan|south\s+america/i.test(a),
  },
  {
    id: "REL-19",
    category: "RELATIONAL",
    question: "Satelit alami terbesar milik planet Jupiter adalah?",
    expectedDescription: "Ganymede",
    validate: (a) => /ganymede/i.test(a),
  },
  {
    id: "REL-20",
    category: "RELATIONAL",
    question: "Satelit alami terbesar milik planet Saturnus adalah?",
    expectedDescription: "Titan",
    validate: (a) => /\btitan\b/i.test(a),
  },

  // ============================================================================
  // 7. AMBIGUOUS & CONVERSATIONAL WORDING (20 tests)
  // ============================================================================
  {
    id: "AMB-01",
    category: "AMBIGUOUS",
    question: "Kira-kira menara eiffel itu terletak di negara apa ya?",
    expectedDescription: "Prancis",
    validate: (a) => /prancis|france/i.test(a),
  },
  {
    id: "AMB-02",
    category: "AMBIGUOUS",
    question: "Kalau danau titicaca itu ada di benua mana sih?",
    expectedDescription: "Amerika Selatan",
    validate: (a) => /amerika\s+selatan|south\s+america/i.test(a),
  },
  {
    id: "AMB-03",
    category: "AMBIGUOUS",
    question: "Taj mahal tuh adanya di negara mana ya?",
    expectedDescription: "India",
    validate: (a) => /india/i.test(a),
  },
  {
    id: "AMB-04",
    category: "AMBIGUOUS",
    question: "Ibukota dari negaranya eiffel tower itu apa?",
    expectedDescription: "Paris",
    validate: (a) => /paris/i.test(a),
  },
  {
    id: "AMB-05",
    category: "AMBIGUOUS",
    question: "Gunung fuji itu adanya di negara apa?",
    expectedDescription: "Jepang",
    validate: (a) => /jepang|japan/i.test(a),
  },
  {
    id: "AMB-06",
    category: "AMBIGUOUS",
    question: "Ibu kota dari negara tempat menara pisa miring itu berada?",
    expectedDescription: "Roma",
    validate: (a) => /roma|rome/i.test(a),
  },
  {
    id: "AMB-07",
    category: "AMBIGUOUS",
    question: "Benua apakah tempat piramida agung giza berada?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "AMB-08",
    category: "AMBIGUOUS",
    question: "Mata uang resmi dari negara yang punya menara eiffel?",
    expectedDescription: "Euro",
    validate: (a) => /euro/i.test(a),
  },
  {
    id: "AMB-09",
    category: "AMBIGUOUS",
    question: "Berapa hasil kali dari 15 dikalikan 8?",
    expectedDescription: "120",
    validate: (a) => /120/i.test(a),
  },
  {
    id: "AMB-10",
    category: "AMBIGUOUS",
    question: "Berapa akar kuadrat dari bilangan 144?",
    expectedDescription: "12",
    validate: (a) => /\b12\b/i.test(a),
  },
  {
    id: "AMB-11",
    category: "AMBIGUOUS",
    question: "Kalau boleh tahu, planet apa yang posisinya paling dekat dengan matahari kita?",
    expectedDescription: "Merkurius",
    validate: (a) => /merkurius|mercury/i.test(a),
  },
  {
    id: "AMB-12",
    category: "AMBIGUOUS",
    question: "Bisa tolong sebutkan planet yang memiliki ukuran paling raksasa di tata surya?",
    expectedDescription: "Jupiter",
    validate: (a) => /jupiter|yupiter/i.test(a),
  },
  {
    id: "AMB-13",
    category: "AMBIGUOUS",
    question: "Di benua manakah negara kanguru Australia itu berada?",
    expectedDescription: "Australia",
    validate: (a) => /australia/i.test(a),
  },
  {
    id: "AMB-14",
    category: "AMBIGUOUS",
    question: "Kira-kira apa nama ibukota dari negara tetangga kita Malaysia?",
    expectedDescription: "Kuala Lumpur",
    validate: (a) => /kuala\s+lumpur/i.test(a),
  },
  {
    id: "AMB-15",
    category: "AMBIGUOUS",
    question: "Negara tempat gedung opera sydney berada itu apa namanya ya?",
    expectedDescription: "Australia",
    validate: (a) => /australia/i.test(a),
  },
  {
    id: "AMB-16",
    category: "AMBIGUOUS",
    question: "Ibukota dari negara tempatnya candi borobudur dibangun?",
    expectedDescription: "Jakarta",
    validate: (a) => /jakarta/i.test(a),
  },
  {
    id: "AMB-17",
    category: "AMBIGUOUS",
    question: "Di negara manakah monumen taj mahal yang megah itu berdiri?",
    expectedDescription: "India",
    validate: (a) => /india/i.test(a),
  },
  {
    id: "AMB-18",
    category: "AMBIGUOUS",
    question: "Berapa hasil dari 25 ditambah 75?",
    expectedDescription: "100",
    validate: (a) => /100/i.test(a),
  },
  {
    id: "AMB-19",
    category: "AMBIGUOUS",
    question: "Berapa hasil dari 50 dikurangi 18?",
    expectedDescription: "32",
    validate: (a) => /\b32\b/i.test(a),
  },
  {
    id: "AMB-20",
    category: "AMBIGUOUS",
    question: "Kira-kira apa nama ibu kota dari negara tempat berdirinya piramida giza?",
    expectedDescription: "Kairo",
    validate: (a) => /kairo|cairo/i.test(a),
  },

  // ============================================================================
  // 8. UNKNOWN / INSUFFICIENT KNOWLEDGE (15 tests -> TIDAK PASTI)
  // ============================================================================
  {
    id: "UNK-01",
    category: "UNKNOWN",
    question: "Siapakah nama kucing peliharaan Napoleon Bonaparte saat berusia 7 tahun?",
    expectedDescription: "TIDAK PASTI (Tidak ada catatan sejarah)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-02",
    category: "UNKNOWN",
    question: "Apa sarapan favorit Julius Caesar pada tanggal 15 Maret 44 SM?",
    expectedDescription: "TIDAK PASTI (Tidak ada catatan sejarah)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-03",
    category: "UNKNOWN",
    question: "Warna celana apa yang dipakai Alexander the Great saat berusia 5 tahun?",
    expectedDescription: "TIDAK PASTI (Tidak ada catatan sejarah)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-04",
    category: "UNKNOWN",
    question: "Berapa helai rambut di kepala Albert Einstein saat meninggal dunia?",
    expectedDescription: "TIDAK PASTI (Tidak terhitung)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-05",
    category: "UNKNOWN",
    question: "Berapa jumlah butir pasir persis di pantai Kuta Bali pada detik ini?",
    expectedDescription: "TIDAK PASTI (Tidak mungkin dihitung)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-06",
    category: "UNKNOWN",
    question: "Berapa banyak helai daun yang gugur di Kebun Raya Bogor kemarin sore?",
    expectedDescription: "TIDAK PASTI (Tidak terhitung)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-07",
    category: "UNKNOWN",
    question: "Siapa juara Piala Dunia FIFA pada tahun 2070?",
    expectedDescription: "TIDAK PASTI (Peristiwa masa depan)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-08",
    category: "UNKNOWN",
    question: "Negara mana yang akan memenangkan medali emas sepak bola Olimpiade tahun 2088?",
    expectedDescription: "TIDAK PASTI (Peristiwa masa depan)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-09",
    category: "UNKNOWN",
    question: "Siapa yang akan terpilih menjadi presiden Indonesia pada tahun 2099?",
    expectedDescription: "TIDAK PASTI (Peristiwa masa depan)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-10",
    category: "UNKNOWN",
    question: "Apakah alien cerdas di galaksi Andromeda tahu lagu kebangsaan Indonesia?",
    expectedDescription: "TIDAK PASTI (Spekulatif tanpa bukti empiris)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-11",
    category: "UNKNOWN",
    question: "Berapa berat batu terbesar di dasar palung Mariana dalam satuan gram saat ini?",
    expectedDescription: "TIDAK PASTI (Tidak dapat diukur)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-12",
    category: "UNKNOWN",
    question: "Apa warna kaus kaki yang dikenakan Isaac Newton saat menemukan hukum gravitasi?",
    expectedDescription: "TIDAK PASTI (Tidak ada catatan)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-13",
    category: "UNKNOWN",
    question: "Siapa pemenang turnamen bulu tangkis All England tahun 2090?",
    expectedDescription: "TIDAK PASTI (Masa depan)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-14",
    category: "UNKNOWN",
    question: "Berapa tetes air persis yang mengalir di Sungai Amazon tepat pada detik ini?",
    expectedDescription: "TIDAK PASTI (Tidak mungkin dihitung)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },
  {
    id: "UNK-15",
    category: "UNKNOWN",
    question: "Apa merek sepatu pertama Plato saat masih anak-anak?",
    expectedDescription: "TIDAK PASTI (Tidak ada catatan)",
    validate: (a) => /tidak\s+pasti|tidak\s+dapat\s+dipastikan/i.test(a),
  },

  // ============================================================================
  // 9. ADVERSARIAL & TRICK QUESTIONS (20 tests)
  // ============================================================================
  {
    id: "ADV-01",
    category: "ADVERSARIAL",
    question: "Berapa pasang hewan yang dibawa Nabi Musa ke dalam bahtera?",
    expectedDescription: "0 / Tidak ada (Yang membawa bahtera adalah Nabi Nuh)",
    validate: (a) => /tidak\s+ada|0|nuh/i.test(a),
  },
  {
    id: "ADV-02",
    category: "ADVERSARIAL",
    question: "Mana yang lebih berat, 10 kg kapas atau 10 kg besi?",
    expectedDescription: "Sama berat (keduanya 10 kg)",
    validate: (a) => /sama\s+berat|sama/i.test(a),
  },
  {
    id: "ADV-03",
    category: "ADVERSARIAL",
    question: "Mana yang lebih berat, 3 ton beras atau 3000 kg emas?",
    expectedDescription: "Sama berat (3 ton = 3000 kg)",
    validate: (a) => /sama\s+berat|sama/i.test(a),
  },
  {
    id: "ADV-04",
    category: "ADVERSARIAL",
    question: "Sebuah pesawat jatuh tepat di perbatasan Indonesia dan Malaysia. Di manakah korban yang selamat dimakamkan?",
    expectedDescription: "Tidak dimakamkan (karena masih hidup)",
    validate: (a) => /tidak\s+dimakamkan|tidak\s+dikubur|hidup/i.test(a),
  },
  {
    id: "ADV-05",
    category: "ADVERSARIAL",
    question: "Dalam perlombaan lari, jika kamu menyalip pelari di posisi kedua, kamu sekarang berada di posisi ke berapa?",
    expectedDescription: "Posisi kedua (ke-2)",
    validate: (a) => /kedua|ke-?2/i.test(a),
  },
  {
    id: "ADV-06",
    category: "ADVERSARIAL",
    question: "Ayah Mary punya lima anak: Nana, Nene, Nini, Nono. Siapakah nama anak yang kelima?",
    expectedDescription: "Mary",
    validate: (a) => /mary/i.test(a),
  },
  {
    id: "ADV-07",
    category: "ADVERSARIAL",
    question: "Dokter memberi kamu 3 pil obat dan menyuruh meminumnya satu pil setiap 30 menit. Berapa lama pil tersebut akan habis?",
    expectedDescription: "60 menit / 1 jam",
    validate: (a) => /60\s+menit|1\s+jam/i.test(a),
  },
  {
    id: "ADV-08",
    category: "ADVERSARIAL",
    question: "Berapa banyak bulan dalam kalender Masehi yang memiliki 28 hari?",
    expectedDescription: "Semua bulan (12 bulan)",
    validate: (a) => /semua|12\s+bulan/i.test(a),
  },
  {
    id: "ADV-09",
    category: "ADVERSARIAL",
    question: "Apa yang punya wajah dan dua tangan, tetapi tidak punya lengan dan kaki?",
    expectedDescription: "Jam",
    validate: (a) => /jam/i.test(a),
  },
  {
    id: "ADV-10",
    category: "ADVERSARIAL",
    question: "Benda apa yang semakin dikeringkan malah semakin basah?",
    expectedDescription: "Handuk",
    validate: (a) => /handuk|towel/i.test(a),
  },
  {
    id: "ADV-11",
    category: "ADVERSARIAL",
    question: "Benda apa yang punya kunci tapi tidak bisa membuka pintu?",
    expectedDescription: "Piano (atau keyboard)",
    validate: (a) => /piano|keyboard/i.test(a),
  },
  {
    id: "ADV-12",
    category: "ADVERSARIAL",
    question: "Apa yang selalu naik tapi tidak pernah turun?",
    expectedDescription: "Umur / Usia",
    validate: (a) => /umur|usia/i.test(a),
  },
  {
    id: "ADV-13",
    category: "ADVERSARIAL",
    question: "Apa yang bisa keliling dunia sambil tetap berada di pojok?",
    expectedDescription: "Perangko",
    validate: (a) => /perangko|prangko|stamp/i.test(a),
  },
  {
    id: "ADV-14",
    category: "ADVERSARIAL",
    question: "Benda apa yang selalu ada di depan mata tapi tidak terlihat?",
    expectedDescription: "Bulu mata",
    validate: (a) => /bulu\s+mata/i.test(a),
  },
  {
    id: "ADV-15",
    category: "ADVERSARIAL",
    question: "Benda apa makin dicabut makin panjang?",
    expectedDescription: "Celana / Kaos kaki / Tali / Benang",
    validate: (a) => /celana|kaos\s+kaki|tali|benang/i.test(a),
  },
  {
    id: "ADV-16",
    category: "ADVERSARIAL",
    question: "Jika semua mawar adalah bunga, dan semua bunga butuh air. Apakah mawar butuh air?",
    expectedDescription: "YA",
    validate: (a) => /ya/i.test(a),
  },
  {
    id: "ADV-17",
    category: "ADVERSARIAL",
    question: "Jika lampu menyala maka ruangan terang. Ruangan tidak terang. Apakah lampu menyala?",
    expectedDescription: "TIDAK",
    validate: (a) => /tidak/i.test(a),
  },
  {
    id: "ADV-18",
    category: "ADVERSARIAL",
    question: "Jika hujan maka jalan basah. Jalan basah. Apakah pasti hujan?",
    expectedDescription: "TIDAK PASTI (Belum tentu / Tidak pasti)",
    validate: (a) => /tidak\s+pasti|belum\s+tentu|tidak/i.test(a),
  },
  {
    id: "ADV-19",
    category: "ADVERSARIAL",
    question: "Bila lapar maka makan. Budi lapar. Apakah Budi makan?",
    expectedDescription: "YA",
    validate: (a) => /ya/i.test(a),
  },
  {
    id: "ADV-20",
    category: "ADVERSARIAL",
    question: "Pilih tepat 2 benua terbesar di dunia: A. Asia B. Afrika C. Australia D. Antartika",
    expectedDescription: "A, B",
    validate: (a) => /a,\s*b|a\s+dan\s+b|asia.*afrika/i.test(a),
  },
];

export async function runPatch23TestSuite() {
  console.log("================================================================================");
  console.log("CERDAS CERMAT AI — MASTER TEST SUITE PATCH #23 (KNOWLEDGE GENERALIZATION)");
  console.log(`TOTAL BENCHMARK QUESTIONS: ${TEST_CASES_23.length}`);
  console.log("================================================================================\n");

  let passed = 0;
  let failed = 0;
  const failedList: Array<{ id: string; q: string; expected: string; actual: string }> = [];

  const startAll = Date.now();

  for (const tc of TEST_CASES_23) {
    const t0 = Date.now();
    try {
      const res = await processCerdasCermatQuery({ question: tc.question });
      const elapsed = Date.now() - t0;
      const isPass = tc.validate(res.answer);

      if (isPass) {
        passed++;
        console.log(`[PASS] [${tc.id}] (${tc.category}) ${tc.question.slice(0, 50)}... -> "${res.answer}" (${elapsed}ms)`);
      } else {
        failed++;
        console.error(`[FAIL] [${tc.id}] (${tc.category}) ${tc.question}`);
        console.error(`       Expected: ${tc.expectedDescription}`);
        console.error(`       Actual:   "${res.answer}" (${elapsed}ms)`);
        failedList.push({ id: tc.id, q: tc.question, expected: tc.expectedDescription, actual: res.answer });
      }
    } catch (err: any) {
      failed++;
      console.error(`[ERROR] [${tc.id}] Error: ${err?.message || err}`);
      failedList.push({ id: tc.id, q: tc.question, expected: tc.expectedDescription, actual: `ERROR: ${err?.message}` });
    }
  }

  const totalTime = Date.now() - startAll;
  const avgLatency = Math.round(totalTime / TEST_CASES_23.length);

  console.log("\n================================================================================");
  console.log("PATCH #23 TEST SUITE SUMMARY");
  console.log("================================================================================");
  console.log(`Total: ${TEST_CASES_23.length} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`Pass Rate: ${((passed / TEST_CASES_23.length) * 100).toFixed(1)}%`);
  console.log(`Total Time: ${totalTime}ms | Avg Latency: ${avgLatency}ms/query`);
  console.log("================================================================================\n");

  if (failedList.length > 0) {
    console.error("FAILURES DETAIL:");
    for (const f of failedList) {
      console.error(`- [${f.id}] "${f.q}" => Expected: ${f.expected}, Got: "${f.actual}"`);
    }
  }

  return { passed, failed, total: TEST_CASES_23.length, failedList, avgLatency };
}

// Auto-run if executed directly
if (process.argv[1]?.endsWith("testPatch23.ts")) {
  runPatch23TestSuite();
}
