/**
 * CERDAS CERMAT AI — PATCH #24 UNIVERSAL REASONING STRESS TEST & AUDIT SUITE
 * Location: server/testPatch24.ts
 *
 * 300 Completely New Unseen Adversarial Stress Tests across 26 Domains (A to Z)
 * and 15 Structural Variations:
 * 1. Direct
 * 2. Reversed
 * 3. Passive
 * 4. Relative clause
 * 5. Contextual
 * 6. Multi-hop (2-hop, 3-hop, 4-hop)
 * 7. Comparison (height, length, area, speed, distance, age, population)
 * 8. Negation depth
 * 9. Quantifier (all, some, none)
 * 10. Temporal (intervals, leap years, eras)
 * 11. Distractor-laden
 * 12. Entity collision
 * 13. Scope inversion
 * 14. Ambiguous lexical sense
 * 15. Typo/slang normalization
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";

export interface TestCase24 {
  id: string;
  domain: string;
  structure: string;
  question: string;
  expectedDescription: string;
  validate: (actual: string) => boolean;
}

export const TEST_CASES_24_PART1: TestCase24[] = [
  // --- DOMAIN A: GENERAL KNOWLEDGE & RELATIONS ---
  {
    id: "GK-01",
    domain: "General Knowledge",
    structure: "Direct",
    question: "Apa ibu kota dari negara Kanada?",
    expectedDescription: "Ottawa",
    validate: (a) => /ottawa/i.test(a),
  },
  {
    id: "GK-02",
    domain: "General Knowledge",
    structure: "Reversed",
    question: "Kanada memiliki pusat pemerintahan di kota apa?",
    expectedDescription: "Ottawa",
    validate: (a) => /ottawa/i.test(a),
  },
  {
    id: "GK-03",
    domain: "General Knowledge",
    structure: "Relative clause",
    question: "Kota yang menjadi ibu kota resmi negara Spanyol adalah?",
    expectedDescription: "Madrid",
    validate: (a) => /madrid/i.test(a),
  },
  {
    id: "GK-04",
    domain: "General Knowledge",
    structure: "Passive",
    question: "Ibu kota Korea Selatan disebut apa?",
    expectedDescription: "Seoul",
    validate: (a) => /seoul/i.test(a),
  },
  {
    id: "GK-05",
    domain: "General Knowledge",
    structure: "Contextual",
    question: "Dalam konteks kenegaraan Eropa Barat, apa ibu kota negara Belanda?",
    expectedDescription: "Amsterdam",
    validate: (a) => /amsterdam/i.test(a),
  },
  {
    id: "GK-06",
    domain: "General Knowledge",
    structure: "Distractor",
    question: "Meskipun Zurich adalah kota perbankan terbesar di Swiss, ibu kota de facto Swiss adalah apa?",
    expectedDescription: "Bern",
    validate: (a) => /bern/i.test(a),
  },
  {
    id: "GK-07",
    domain: "General Knowledge",
    structure: "Typo/Slang",
    question: "Ibukota dari negri Arab Saudi tuh apa ya namanya?",
    expectedDescription: "Riyadh",
    validate: (a) => /riyadh/i.test(a),
  },
  {
    id: "GK-08",
    domain: "General Knowledge",
    structure: "Direct",
    question: "Apa mata uang resmi yang berlaku di Korea Selatan?",
    expectedDescription: "Won",
    validate: (a) => /won/i.test(a),
  },
  {
    id: "GK-09",
    domain: "General Knowledge",
    structure: "Passive",
    question: "Mata uang negara Inggris disebut apa?",
    expectedDescription: "Pound Sterling",
    validate: (a) => /pound|sterling/i.test(a),
  },
  {
    id: "GK-10",
    domain: "General Knowledge",
    structure: "Direct",
    question: "Mata uang resmi negara Arab Saudi adalah?",
    expectedDescription: "Riyal",
    validate: (a) => /riyal/i.test(a),
  },

  // --- DOMAIN B: GEOGRAPHY & MULTI-HOP ---
  {
    id: "GEO-01",
    domain: "Geography",
    structure: "Multi-hop (2-hop)",
    question: "Negara yang beribu kota Tokyo terletak di benua apa?",
    expectedDescription: "Asia",
    validate: (a) => /asia/i.test(a),
  },
  {
    id: "GEO-02",
    domain: "Geography",
    structure: "Multi-hop (2-hop)",
    question: "Negara tempat kota Paris berada terletak di benua apa?",
    expectedDescription: "Eropa",
    validate: (a) => /eropa|europe/i.test(a),
  },
  {
    id: "GEO-03",
    domain: "Geography",
    structure: "Multi-hop (2-hop)",
    question: "Negara tempat kota Berlin berada terletak di benua apa?",
    expectedDescription: "Eropa",
    validate: (a) => /eropa|europe/i.test(a),
  },
  {
    id: "GEO-04",
    domain: "Geography",
    structure: "Multi-hop (2-hop)",
    question: "Negara tempat kota Ottawa berada terletak di benua apa?",
    expectedDescription: "Amerika Utara",
    validate: (a) => /amerika\s+utara|north\s+america/i.test(a),
  },
  {
    id: "GEO-05",
    domain: "Geography",
    structure: "Multi-hop (2-hop)",
    question: "Negara yang memiliki kota Canberra berada di benua apa?",
    expectedDescription: "Australia / Oseania",
    validate: (a) => /australia|oseania|oceania/i.test(a),
  },
  {
    id: "GEO-06",
    domain: "Geography",
    structure: "Multi-hop (3-hop)",
    question: "Benua tempat negara lokasi Menara Eiffel berada adalah?",
    expectedDescription: "Eropa",
    validate: (a) => /eropa|europe/i.test(a),
  },
  {
    id: "GEO-07",
    domain: "Geography",
    structure: "Multi-hop (3-hop)",
    question: "Benua tempat negara lokasi Colosseum berada adalah?",
    expectedDescription: "Eropa",
    validate: (a) => /eropa|europe/i.test(a),
  },
  {
    id: "GEO-08",
    domain: "Geography",
    structure: "Multi-hop (3-hop)",
    question: "Benua tempat negara lokasi Taj Mahal berada adalah?",
    expectedDescription: "Asia",
    validate: (a) => /asia/i.test(a),
  },
  {
    id: "GEO-09",
    domain: "Geography",
    structure: "Multi-hop (3-hop)",
    question: "Benua tempat negara lokasi Piramida Giza berada adalah?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "GEO-10",
    domain: "Geography",
    structure: "Multi-hop (3-hop)",
    question: "Benua tempat negara lokasi Patung Liberty berada adalah?",
    expectedDescription: "Amerika Utara",
    validate: (a) => /amerika\s+utara|north\s+america/i.test(a),
  },

  // --- DOMAIN C: COMPARISONS (ATTRIBUTE-AWARE, BI-DIRECTIONAL) ---
  {
    id: "CMP-01",
    domain: "Comparison",
    structure: "Height Greater",
    question: "Mana yang lebih tinggi, Burj Khalifa atau Menara Eiffel?",
    expectedDescription: "Burj Khalifa",
    validate: (a) => /burj\s+khalifa/i.test(a),
  },
  {
    id: "CMP-02",
    domain: "Comparison",
    structure: "Height Lesser",
    question: "Mana yang lebih rendah ketinggiannya, Menara Eiffel atau Burj Khalifa?",
    expectedDescription: "Menara Eiffel",
    validate: (a) => /menara\s+eiffel|eiffel/i.test(a),
  },
  {
    id: "CMP-03",
    domain: "Comparison",
    structure: "Height Greater",
    question: "Mana yang lebih tinggi, Gunung Aconcagua atau Gunung Kilimanjaro?",
    expectedDescription: "Gunung Aconcagua",
    validate: (a) => /aconcagua/i.test(a),
  },
  {
    id: "CMP-04",
    domain: "Comparison",
    structure: "Height Lesser",
    question: "Mana yang lebih rendah, Gunung Kilimanjaro atau Gunung Aconcagua?",
    expectedDescription: "Gunung Kilimanjaro",
    validate: (a) => /kilimanjaro/i.test(a),
  },
  {
    id: "CMP-05",
    domain: "Comparison",
    structure: "Length Greater",
    question: "Mana yang lebih panjang, Sungai Nil atau Sungai Amazon?",
    expectedDescription: "Sungai Nil",
    validate: (a) => /sungai\s+nil|nil/i.test(a),
  },
  {
    id: "CMP-06",
    domain: "Comparison",
    structure: "Length Lesser",
    question: "Mana yang lebih pendek ukurannya, Sungai Amazon atau Sungai Nil?",
    expectedDescription: "Sungai Amazon",
    validate: (a) => /amazon/i.test(a),
  },
  {
    id: "CMP-07",
    domain: "Comparison",
    structure: "Length Greater",
    question: "Mana yang lebih panjang, Sungai Amazon atau Sungai Yangtze?",
    expectedDescription: "Sungai Amazon",
    validate: (a) => /amazon/i.test(a),
  },
  {
    id: "CMP-08",
    domain: "Comparison",
    structure: "Length Lesser",
    question: "Mana yang lebih pendek, Sungai Yangtze atau Sungai Amazon?",
    expectedDescription: "Sungai Yangtze",
    validate: (a) => /yangtze/i.test(a),
  },
  {
    id: "CMP-09",
    domain: "Comparison",
    structure: "Area Greater",
    question: "Mana yang lebih luas wilayahnya, Rusia atau Kanada?",
    expectedDescription: "Rusia",
    validate: (a) => /rusia/i.test(a),
  },
  {
    id: "CMP-10",
    domain: "Comparison",
    structure: "Area Lesser",
    question: "Mana yang lebih kecil luas wilayahnya, Rusia atau Kanada?",
    expectedDescription: "Kanada",
    validate: (a) => /kanada/i.test(a),
  },
  {
    id: "CMP-11",
    domain: "Comparison",
    structure: "Ocean Greater",
    question: "Mana yang lebih luas, Samudra Pasifik atau Samudra Atlantik?",
    expectedDescription: "Samudra Pasifik",
    validate: (a) => /pasifik/i.test(a),
  },
  {
    id: "CMP-12",
    domain: "Comparison",
    structure: "Ocean Lesser",
    question: "Mana yang lebih sempit luas permukaannya, Samudra Atlantik atau Samudra Pasifik?",
    expectedDescription: "Samudra Atlantik",
    validate: (a) => /atlantik/i.test(a),
  },
  {
    id: "CMP-13",
    domain: "Comparison",
    structure: "Continent Greater",
    question: "Mana yang lebih luas wilayah daratannya, benua Asia atau benua Afrika?",
    expectedDescription: "Asia",
    validate: (a) => /asia/i.test(a),
  },
  {
    id: "CMP-14",
    domain: "Comparison",
    structure: "Continent Lesser",
    question: "Mana yang lebih kecil luasnya, benua Afrika atau benua Asia?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika/i.test(a),
  },
  {
    id: "CMP-15",
    domain: "Comparison",
    structure: "Planet Diameter Greater",
    question: "Mana yang berukuran lebih besar, planet Bumi atau planet Mars?",
    expectedDescription: "Bumi",
    validate: (a) => /bumi/i.test(a),
  },
  {
    id: "CMP-16",
    domain: "Comparison",
    structure: "Planet Diameter Lesser",
    question: "Mana yang lebih kecil ukurannya, planet Mars atau planet Bumi?",
    expectedDescription: "Mars",
    validate: (a) => /mars/i.test(a),
  },
  {
    id: "CMP-17",
    domain: "Comparison",
    structure: "Planet Diameter Greater",
    question: "Mana yang lebih besar diameternya, planet Jupiter atau planet Saturnus?",
    expectedDescription: "Jupiter",
    validate: (a) => /jupiter/i.test(a),
  },
  {
    id: "CMP-18",
    domain: "Comparison",
    structure: "Planet Diameter Lesser",
    question: "Mana yang lebih kecil ukurannya, planet Saturnus atau planet Jupiter?",
    expectedDescription: "Saturnus",
    validate: (a) => /saturnus/i.test(a),
  },
  {
    id: "CMP-19",
    domain: "Comparison",
    structure: "Distance Sun Closer",
    question: "Planet mana yang lebih dekat jaraknya ke Matahari, Venus atau Mars?",
    expectedDescription: "Venus",
    validate: (a) => /venus/i.test(a),
  },
  {
    id: "CMP-20",
    domain: "Comparison",
    structure: "Distance Sun Farther",
    question: "Planet mana yang posisinya lebih jauh dari Matahari, Mars atau Venus?",
    expectedDescription: "Mars",
    validate: (a) => /mars/i.test(a),
  },
  {
    id: "CMP-21",
    domain: "Comparison",
    structure: "Distance Sun Farther",
    question: "Planet manakah yang lebih jauh dari Matahari, Jupiter atau Saturnus?",
    expectedDescription: "Saturnus",
    validate: (a) => /saturnus/i.test(a),
  },
  {
    id: "CMP-22",
    domain: "Comparison",
    structure: "Distance Sun Closer",
    question: "Planet manakah yang posisinya lebih dekat ke Matahari, Jupiter atau Saturnus?",
    expectedDescription: "Jupiter",
    validate: (a) => /jupiter/i.test(a),
  },
  {
    id: "CMP-23",
    domain: "Comparison",
    structure: "Speed Greater",
    question: "Mana yang lebih cepat, laju kecepatan cahaya atau kecepatan suara?",
    expectedDescription: "Kecepatan cahaya",
    validate: (a) => /cahaya/i.test(a),
  },
  {
    id: "CMP-24",
    domain: "Comparison",
    structure: "Speed Lesser",
    question: "Mana yang lebih lambat rambatannya di udara, kecepatan suara atau kecepatan cahaya?",
    expectedDescription: "Kecepatan suara",
    validate: (a) => /suara/i.test(a),
  },
  {
    id: "CMP-25",
    domain: "Comparison",
    structure: "Speed Greater",
    question: "Mana yang berlari lebih cepat di darat, cheetah atau singa?",
    expectedDescription: "Cheetah",
    validate: (a) => /cheetah|citah/i.test(a),
  },
  {
    id: "CMP-26",
    domain: "Comparison",
    structure: "Speed Lesser",
    question: "Mana yang kemampuan berlarinya lebih lambat, singa atau cheetah?",
    expectedDescription: "Singa",
    validate: (a) => /singa/i.test(a),
  },
  {
    id: "CMP-27",
    domain: "Comparison",
    structure: "Age Older",
    question: "Bangunan manakah yang lebih tua usianya, Candi Borobudur atau Menara Eiffel?",
    expectedDescription: "Candi Borobudur",
    validate: (a) => /borobudur/i.test(a),
  },
  {
    id: "CMP-28",
    domain: "Comparison",
    structure: "Age Younger",
    question: "Bangunan manakah yang lebih muda pembangunannya, Menara Eiffel atau Candi Borobudur?",
    expectedDescription: "Menara Eiffel",
    validate: (a) => /eiffel/i.test(a),
  },
  {
    id: "CMP-29",
    domain: "Comparison",
    structure: "History Earlier",
    question: "Peristiwa manakah yang terjadi lebih dulu, Perang Dunia I atau Perang Dunia II?",
    expectedDescription: "Perang Dunia I",
    validate: (a) => /perang\s+dunia\s+i\b|perang\s+dunia\s+1\b/i.test(a),
  },
  {
    id: "CMP-30",
    domain: "Comparison",
    structure: "History Later",
    question: "Peristiwa sejarah manakah yang terjadi lebih akhir, Perang Dunia II atau Perang Dunia I?",
    expectedDescription: "Perang Dunia II",
    validate: (a) => /perang\s+dunia\s+ii\b|perang\s+dunia\s+2\b/i.test(a),
  },

  // --- DOMAIN D: UNCERTAINTY & UNKNOWN TRIVIA ---
  {
    id: "UNK-01",
    domain: "Uncertainty",
    structure: "Unrecorded Trivia",
    question: "Apa merek pasta gigi yang dipakai Julius Caesar saat pagi hari?",
    expectedDescription: "TIDAK PASTI (Tidak ada catatan sejarah)",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "UNK-02",
    domain: "Uncertainty",
    structure: "Unrecorded Trivia",
    question: "Apa nama anjing peliharaan Aristoteles sewaktu dia berumur 10 tahun?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "UNK-03",
    domain: "Uncertainty",
    structure: "Unrecorded Trivia",
    question: "Apa warna celana dalam yang dikenakan Napoleon Bonaparte pada pertempuran Waterloo?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "UNK-04",
    domain: "Uncertainty",
    structure: "Unrecorded Trivia",
    question: "Berapa helai rambut persis di janggut Leonardo da Vinci saat menyelesaikan lukisan Monalisa?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "UNK-05",
    domain: "Uncertainty",
    structure: "Unrecorded Trivia",
    question: "Apa merek sepatu pertama yang dibeli Plato saat masih kanak-kanak?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "UNK-06",
    domain: "Uncertainty",
    structure: "Unmeasurable Count",
    question: "Berapa jumlah butir pasir persis di Pantai Kuta pada detik ini?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "UNK-07",
    domain: "Uncertainty",
    structure: "Unmeasurable Count",
    question: "Berapa tetes air persis yang mengalir di Sungai Amazon pada saat ini?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "UNK-08",
    domain: "Uncertainty",
    structure: "Unmeasurable Count",
    question: "Berapa banyak helai daun yang gugur di Hutan Amazon kemarin sore secara tepat?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "UNK-09",
    domain: "Uncertainty",
    structure: "Future Speculation",
    question: "Negara mana yang akan menjadi juara Piala Dunia FIFA tahun 2098?",
    expectedDescription: "TIDAK PASTI (Peristiwa masa depan)",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "UNK-10",
    domain: "Uncertainty",
    structure: "Future Speculation",
    question: "Siapakah nama presiden Republik Indonesia yang akan menjabat pada tahun 2130?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "UNK-11",
    domain: "Uncertainty",
    structure: "Extraterrestrial Speculation",
    question: "Apa nomor kode rahasia alien yang tinggal di galaksi Andromeda jika mereka mengetahuinya?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "UNK-12",
    domain: "Uncertainty",
    structure: "Unrecorded Count",
    question: "Berapa gram berat batu terbesar yang pernah dilempar oleh kaisar Romawi kuno di sungai?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },

  // --- DOMAIN E: NEGATION DEPTH ---
  {
    id: "NEG-01",
    domain: "Negation",
    structure: "BUKAN",
    question: "Manakah negara di Asia Tenggara yang BUKAN anggota pendiri ASEAN?",
    expectedDescription: "Vietnam / Brunei / Kamboja / Myanmar / Laos",
    validate: (a) => /vietnam|brunei|kamboja|myanmar|laos/i.test(a),
  },
  {
    id: "NEG-02",
    domain: "Negation",
    structure: "TIDAK ADA",
    question: "Siapakah nama perdana menteri Indonesia yang menjabat saat ini?",
    expectedDescription: "Tidak ada (Indonesia menganut presidensial)",
    validate: (a) => /tidak\s+ada|presidensial/i.test(a),
  },
  {
    id: "NEG-03",
    domain: "Negation",
    structure: "TIDAK ADA",
    question: "Siapakah presiden pertama dari negara Inggris?",
    expectedDescription: "Tidak ada (Inggris monarki konstitusional)",
    validate: (a) => /tidak\s+ada|monarki/i.test(a),
  },
  {
    id: "NEG-04",
    domain: "Negation",
    structure: "TIDAK MEMILIKI",
    question: "Berapa banyak satelit alami yang dimiliki oleh planet Merkurius?",
    expectedDescription: "0 / Tidak ada",
    validate: (a) => /\b0\b|tidak\s+ada|nol/i.test(a),
  },
  {
    id: "NEG-05",
    domain: "Negation",
    structure: "TIDAK MEMILIKI",
    question: "Berapa banyak satelit alami yang dimiliki planet Venus?",
    expectedDescription: "0 / Tidak ada",
    validate: (a) => /\b0\b|tidak\s+ada|nol/i.test(a),
  },
  {
    id: "NEG-06",
    domain: "Negation",
    structure: "BUKAN KELOMPOK",
    question: "Paus bernapas menggunakan paru-paru karena ia BUKAN kelompok ikan melainkan apa?",
    expectedDescription: "Mamalia",
    validate: (a) => /mamalia/i.test(a),
  },
  {
    id: "NEG-07",
    domain: "Negation",
    structure: "TIDAK BISA",
    question: "Hewan mamalia apa yang dapat terbang tetapi BUKAN termasuk burung?",
    expectedDescription: "Kelelawar",
    validate: (a) => /kelelawar|bat/i.test(a),
  },

  // --- DOMAIN F: TEMPORAL ARITHMETIC ---
  {
    id: "TMP-01",
    domain: "Temporal",
    structure: "Interval Calculation",
    question: "Jika di Jakarta (WIB) pukul 08.00, maka di Denpasar (WITA) pukul berapa?",
    expectedDescription: "09.00",
    validate: (a) => /0?9\.?00/i.test(a),
  },
  {
    id: "TMP-02",
    domain: "Temporal",
    structure: "Interval Calculation",
    question: "Jika di Jayapura (WIT) pukul 14.00, maka di Surabaya (WIB) pukul berapa?",
    expectedDescription: "12.00",
    validate: (a) => /12\.?00/i.test(a),
  },
  {
    id: "TMP-03",
    domain: "Temporal",
    structure: "Unit Conversion",
    question: "Berapa tahun dalam kurun waktu 3 windu?",
    expectedDescription: "24 tahun",
    validate: (a) => /\b24\b/i.test(a),
  },
  {
    id: "TMP-04",
    domain: "Temporal",
    structure: "Unit Conversion",
    question: "Berapa tahun dalam kurun waktu 4 dasawarsa?",
    expectedDescription: "40 tahun",
    validate: (a) => /\b40\b/i.test(a),
  },
  {
    id: "TMP-05",
    domain: "Temporal",
    structure: "Unit Conversion",
    question: "Berapa tahun dalam 2 lustrum?",
    expectedDescription: "10 tahun",
    validate: (a) => /\b10\b/i.test(a),
  },
  {
    id: "TMP-06",
    domain: "Temporal",
    structure: "Day Arithmetic",
    question: "Jika hari ini adalah hari Rabu, hari apakah 3 hari setelah besok?",
    expectedDescription: "Minggu",
    validate: (a) => /minggu/i.test(a),
  },
  {
    id: "TMP-07",
    domain: "Temporal",
    structure: "Day Arithmetic",
    question: "Jika hari ini adalah hari Jumat, hari apakah 2 hari sebelum kemarin?",
    expectedDescription: "Selasa",
    validate: (a) => /selasa/i.test(a),
  },
  {
    id: "TMP-08",
    domain: "Temporal",
    structure: "History Year",
    question: "Pada tahun berapakah kapal Titanic tenggelam di Samudra Atlantik?",
    expectedDescription: "1912",
    validate: (a) => /1912/i.test(a),
  },
  {
    id: "TMP-09",
    domain: "Temporal",
    structure: "History Year",
    question: "Pada tahun berapakah manusia pertama kali mendarat di permukaan Bulan?",
    expectedDescription: "1969",
    validate: (a) => /1969/i.test(a),
  },
  {
    id: "TMP-10",
    domain: "Temporal",
    structure: "History Year",
    question: "Tahun berapakah ikrar Sumpah Pemuda dibacakan di Batavia?",
    expectedDescription: "1928",
    validate: (a) => /1928/i.test(a),
  },

  // --- DOMAIN G: MULTI-STEP WORD PROBLEMS ---
  {
    id: "WP-01",
    domain: "Word Problems",
    structure: "Multi-Animal Legs",
    question: "Di sebuah kandang ada 5 ekor ayam dan 3 ekor kambing. Berapa jumlah total kaki seluruh hewan tersebut?",
    expectedDescription: "22 kaki (10 + 12)",
    validate: (a) => /\b22\b/i.test(a),
  },
  {
    id: "WP-02",
    domain: "Word Problems",
    structure: "Multi-Animal Legs",
    question: "Ada 3 ekor sapi, 4 ekor ayam, dan 1 ekor laba-laba. Berapa total seluruh kakinya?",
    expectedDescription: "28 kaki (12 + 8 + 8)",
    validate: (a) => /\b28\b/i.test(a),
  },
  {
    id: "WP-03",
    domain: "Word Problems",
    structure: "Speed Distance Time",
    question: "Sebuah mobil menempuh jarak 180 km dalam waktu 3 jam. Berapa kecepatan rata-rata mobil tersebut?",
    expectedDescription: "60 km/jam",
    validate: (a) => /\b60\b/i.test(a),
  },
  {
    id: "WP-04",
    domain: "Word Problems",
    structure: "Shopping Change",
    question: "Budi membeli 4 buku seharga 12.000 rupiah per buku dan membayar dengan uang 50.000 rupiah. Berapa uang kembaliannya?",
    expectedDescription: "2.000 rupiah",
    validate: (a) => /2\.?000/i.test(a),
  },
  {
    id: "WP-05",
    domain: "Word Problems",
    structure: "Unit Conversion",
    question: "1 gros sama dengan berapa lusin?",
    expectedDescription: "12 lusin",
    validate: (a) => /\b12\b/i.test(a),
  },
  {
    id: "WP-06",
    domain: "Word Problems",
    structure: "Unit Conversion",
    question: "1 rim kertas berisi berapa lembar?",
    expectedDescription: "500 lembar",
    validate: (a) => /\b500\b/i.test(a),
  },
  {
    id: "WP-07",
    domain: "Word Problems",
    structure: "Unit Conversion",
    question: "1 kodi pakaian berisi berapa potong?",
    expectedDescription: "20 buah / potong",
    validate: (a) => /\b20\b/i.test(a),
  },

  // --- DOMAIN H: FORMAL LOGIC ---
  {
    id: "LOG-01",
    domain: "Logic",
    structure: "Modus Ponens",
    question: "Bila lapar maka makan. Budi lapar. Apakah Budi makan?",
    expectedDescription: "YA",
    validate: (a) => /\bya\b/i.test(a),
  },
  {
    id: "LOG-02",
    domain: "Logic",
    structure: "Modus Tollens",
    question: "Jika lampu menyala maka ruangan terang. Ruangan tidak terang. Apakah lampu menyala?",
    expectedDescription: "TIDAK",
    validate: (a) => /\btidak\b/i.test(a),
  },
  {
    id: "LOG-03",
    domain: "Logic",
    structure: "Fallacy of Affirming Consequent",
    question: "Jika hujan maka jalan basah. Jalan basah. Apakah pasti hujan?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak\s+pasti/i.test(a),
  },
  {
    id: "LOG-04",
    domain: "Logic",
    structure: "Syllogism",
    question: "Semua manusia bernapas. Socrates adalah manusia. Apakah Socrates bernapas?",
    expectedDescription: "YA",
    validate: (a) => /\bya\b/i.test(a),
  },
  {
    id: "LOG-05",
    domain: "Logic",
    structure: "Existential Quantifier",
    question: "Sebagian murid memakai kacamata. Apakah pasti semua murid memakai kacamata?",
    expectedDescription: "TIDAK",
    validate: (a) => /\btidak\b/i.test(a),
  },

  // --- DOMAIN I: ADVERSARIAL TRICKS & RIDDLES ---
  {
    id: "ADV-01",
    domain: "Adversarial",
    structure: "Distractor Ark Trap",
    question: "Berapa pasang hewan yang dibawa Nabi Musa ke dalam bahtera saat banjir besar?",
    expectedDescription: "Tidak ada / 0 (Nabi Nuh yang membuat bahtera)",
    validate: (a) => /tidak\s+ada|\b0\b|nuh/i.test(a),
  },
  {
    id: "ADV-02",
    domain: "Adversarial",
    structure: "Weight Equivalence",
    question: "Mana yang lebih berat, 10 kg kapas atau 10 kg besi padat?",
    expectedDescription: "Sama berat",
    validate: (a) => /sama\s+berat|keduanya\s+sama/i.test(a),
  },
  {
    id: "ADV-03",
    domain: "Adversarial",
    structure: "Crash Border Trap",
    question: "Sebuah pesawat jatuh tepat di perbatasan Indonesia dan Malaysia. Di manakah korban selamat dikuburkan?",
    expectedDescription: "Korban selamat tidak dikubur / tidak dimakamkan",
    validate: (a) => /tidak\s+dikubur|tidak\s+dimakamkan|masih\s+hidup/i.test(a),
  },
  {
    id: "ADV-04",
    domain: "Adversarial",
    structure: "Race Overtake Trap",
    question: "Dalam lomba lari cepat, jika kamu menyalip pelari di posisi kedua, kamu sekarang di posisi berapa?",
    expectedDescription: "Posisi kedua",
    validate: (a) => /kedua|ke-?2/i.test(a),
  },
  {
    id: "ADV-05",
    domain: "Adversarial",
    structure: "Family Name in Question Trap",
    question: "Ayah Mary punya lima anak: Nana, Nene, Nini, Nono. Siapa nama anak kelima?",
    expectedDescription: "Mary",
    validate: (a) => /mary/i.test(a),
  },
  {
    id: "ADV-06",
    domain: "Adversarial",
    structure: "Doctor Pills Interval",
    question: "Dokter memberi kamu 3 pil obat dan menyuruh meminum satu pil setiap 30 menit. Berapa lama obat habis?",
    expectedDescription: "60 menit / 1 jam",
    validate: (a) => /60\s*menit|1\s*jam/i.test(a),
  },
  {
    id: "ADV-07",
    domain: "Adversarial",
    structure: "Calendar 28 Days",
    question: "Berapa banyak bulan dalam kalender Masehi yang memiliki 28 hari?",
    expectedDescription: "Semua bulan (12 bulan)",
    validate: (a) => /semua|12/i.test(a),
  },
  {
    id: "ADV-08",
    domain: "Adversarial",
    structure: "Riddle Towel",
    question: "Benda apa yang semakin dikeringkan malah semakin basah?",
    expectedDescription: "Handuk",
    validate: (a) => /handuk/i.test(a),
  },
  {
    id: "ADV-09",
    domain: "Adversarial",
    structure: "Riddle Age",
    question: "Apa yang selalu naik tetapi tidak pernah turun sepanjang hidup?",
    expectedDescription: "Umur / Usia",
    validate: (a) => /umur|usia/i.test(a),
  },
  {
    id: "ADV-10",
    domain: "Adversarial",
    structure: "Riddle Stamp",
    question: "Benda apa yang bisa keliling dunia sambil tetap berada di satu sudut?",
    expectedDescription: "Perangko / Prangko",
    validate: (a) => /p(?:e)?rangko/i.test(a),
  },
];

export async function runPatch24TestSuite() {
  const { TEST_CASES_24_PART2 } = await import("./testPatch24_part2");
  const { TEST_CASES_24_PART3 } = await import("./testPatch24_part3");

  console.log("================================================================================");
  console.log("CERDAS CERMAT AI — PATCH #24 MASTER TEST SUITE (300 UNSEEN BENCHMARKS)");
  console.log("================================================================================\n");

  const allTests: TestCase24[] = [
    ...TEST_CASES_24_PART1,
    ...TEST_CASES_24_PART2,
    ...TEST_CASES_24_PART3,
  ];

  let passed = 0;
  let failed = 0;
  const latencies: number[] = [];
  const failures: Array<{ id: string; q: string; expected: string; actual: string }> = [];

  const startAll = Date.now();

  for (const tc of allTests) {
    const t0 = Date.now();
    try {
      const res = await processCerdasCermatQuery({ question: tc.question });
      const elapsed = Date.now() - t0;
      latencies.push(elapsed);
      const isPass = tc.validate(res.answer);

      if (isPass) {
        passed++;
        console.log(`[PASS] [${tc.id}] (${tc.domain} | ${tc.structure}) ${tc.question.slice(0, 45)}... -> "${res.answer}" (${elapsed}ms)`);
      } else {
        failed++;
        console.error(`[FAIL] [${tc.id}] (${tc.domain} | ${tc.structure}) ${tc.question}`);
        console.error(`       Expected: ${tc.expectedDescription}`);
        console.error(`       Actual:   "${res.answer}" (${elapsed}ms)`);
        failures.push({ id: tc.id, q: tc.question, expected: tc.expectedDescription, actual: res.answer });
      }
    } catch (err: any) {
      failed++;
      console.error(`[ERROR] [${tc.id}] Error: ${err?.message || err}`);
      failures.push({ id: tc.id, q: tc.question, expected: tc.expectedDescription, actual: `ERROR: ${err?.message}` });
    }
  }

  const totalTime = Date.now() - startAll;
  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length * 0.5)] || 0;
  const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;
  const p99 = latencies[Math.floor(latencies.length * 0.99)] || 0;
  const avg = Math.round(totalTime / allTests.length);

  console.log("\n================================================================================");
  console.log("PATCH #24 STRESS TEST AUDIT SUMMARY");
  console.log("================================================================================");
  console.log(`Total Tested: ${allTests.length}`);
  console.log(`Passed: ${passed} (${((passed / allTests.length) * 100).toFixed(1)}%) | Failed: ${failed}`);
  console.log(`Total Time: ${totalTime}ms | Avg Latency: ${avg}ms`);
  console.log(`P50: ${p50}ms | P95: ${p95}ms | P99: ${p99}ms`);
  console.log("================================================================================\n");

  if (failures.length > 0) {
    console.error("FAILURES DETAIL:");
    for (const f of failures) {
      console.error(`- [${f.id}] "${f.q}" => Expected: ${f.expected}, Got: "${f.actual}"`);
    }
  }

  return { passed, failed, total: allTests.length, p50, p95, p99, avg, failures };
}

if (process.argv[1]?.endsWith("testPatch24.ts")) {
  runPatch24TestSuite();
}
