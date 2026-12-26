/**
 * CERDAS CERMAT AI — PATCH #22 UNIVERSAL QUESTION UNDERSTANDING TEST SUITE
 * Location: server/testPatch22.ts
 *
 * Comprehensive 100 Test Suite across 6 Core Architectural Dimensions:
 * SECTION A: TARGET CLASS > KEYWORD (20 tests)
 * SECTION B: RELATIONAL REASONING (20 tests)
 * SECTION C: SCOPE RESOLUTION (15 tests)
 * SECTION D: BOOLEAN TARGET (10 tests)
 * SECTION E: MULTI-HOP REASONING PLAN (20 tests)
 * SECTION F: ADVERSARIAL & NATURAL PHRASING (15 tests)
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { solveMultiHopRelational, solveRelationalTarget } from "../../server/relationalTargetClassifier";
import { extractQuestionFrame } from "../../server/questionUnderstanding";

export interface TestCase22 {
  id: string;
  category: "TARGET_CLASS" | "RELATIONAL" | "SCOPE" | "BOOLEAN" | "MULTI_HOP" | "ADVERSARIAL";
  question: string;
  expectedDescription: string;
  validate: (actual: string) => boolean;
}

export const TEST_CASES_22: TestCase22[] = [
  // ============================================================================
  // SECTION A: TARGET CLASS > KEYWORD (20 tests)
  // ============================================================================
  {
    id: "TC-01",
    category: "TARGET_CLASS",
    question: "Apa satelit alami terbesar milik planet Jupiter?",
    expectedDescription: "Ganymede",
    validate: (a) => /ganymede|ganimede/i.test(a) && !/jupiter/i.test(a),
  },
  {
    id: "TC-02",
    category: "TARGET_CLASS",
    question: "Satelit terbesar yang mengorbit planet Neptunus adalah",
    expectedDescription: "Triton",
    validate: (a) => /triton/i.test(a) && !/neptunus/i.test(a),
  },
  {
    id: "TC-03",
    category: "TARGET_CLASS",
    question: "Planet terkecil di tata surya?",
    expectedDescription: "Merkurius",
    validate: (a) => /merkurius|mercury/i.test(a),
  },
  {
    id: "TC-04",
    category: "TARGET_CLASS",
    question: "Gunung tertinggi di planet Mars adalah",
    expectedDescription: "Olympus Mons",
    validate: (a) => /olympus\s+mons/i.test(a),
  },
  {
    id: "TC-05",
    category: "TARGET_CLASS",
    question: "Apa nama satelit alami terbesar milik planet Saturnus?",
    expectedDescription: "Titan",
    validate: (a) => /\btitan\b/i.test(a) && !/saturnus/i.test(a),
  },
  {
    id: "TC-06",
    category: "TARGET_CLASS",
    question: "Satelit alami terbesar milik planet Uranus adalah",
    expectedDescription: "Titania",
    validate: (a) => /titania/i.test(a) && !/uranus/i.test(a),
  },
  {
    id: "TC-07",
    category: "TARGET_CLASS",
    question: "Satelit alami yang dimiliki oleh planet Bumi adalah",
    expectedDescription: "Bulan",
    validate: (a) => /bulan|moon/i.test(a),
  },
  {
    id: "TC-08",
    category: "TARGET_CLASS",
    question: "Satelit alami terbesar milik Mars?",
    expectedDescription: "Phobos",
    validate: (a) => /phobos/i.test(a),
  },
  {
    id: "TC-09",
    category: "TARGET_CLASS",
    question: "Satelit terbesar dari planet kerdil Pluto bernama",
    expectedDescription: "Charon",
    validate: (a) => /charon/i.test(a),
  },
  {
    id: "TC-10",
    category: "TARGET_CLASS",
    question: "Planet apa yang paling kecil di tata surya kita?",
    expectedDescription: "Merkurius",
    validate: (a) => /merkurius|mercury/i.test(a),
  },
  {
    id: "TC-11",
    category: "TARGET_CLASS",
    question: "Planet terbesar di tata surya kita adalah",
    expectedDescription: "Jupiter",
    validate: (a) => /jupiter|yupiter/i.test(a),
  },
  {
    id: "TC-12",
    category: "TARGET_CLASS",
    question: "Planet apa yang paling dekat dengan matahari di tata surya?",
    expectedDescription: "Merkurius",
    validate: (a) => /merkurius|mercury/i.test(a),
  },
  {
    id: "TC-13",
    category: "TARGET_CLASS",
    question: "Planet terpanas di tata surya kita adalah",
    expectedDescription: "Venus",
    validate: (a) => /venus/i.test(a),
  },
  {
    id: "TC-14",
    category: "TARGET_CLASS",
    question: "Planet terdingin sekaligus terjauh di tata surya adalah",
    expectedDescription: "Neptunus",
    validate: (a) => /neptunus|neptune/i.test(a),
  },
  {
    id: "TC-15",
    category: "TARGET_CLASS",
    question: "Puncak tertinggi di Mars yang berupa gunung berapi perisai raksasa adalah",
    expectedDescription: "Olympus Mons",
    validate: (a) => /olympus\s+mons/i.test(a),
  },
  {
    id: "TC-16",
    category: "TARGET_CLASS",
    question: "Gunung tertinggi di seluruh tata surya bernama",
    expectedDescription: "Olympus Mons",
    validate: (a) => /olympus\s+mons/i.test(a),
  },
  {
    id: "TC-17",
    category: "TARGET_CLASS",
    question: "Gunung tertinggi di dunia terletak di pegunungan apa?",
    expectedDescription: "Himalaya",
    validate: (a) => /himalaya/i.test(a) && !/everest/i.test(a),
  },
  {
    id: "TC-18",
    category: "TARGET_CLASS",
    question: "Gunung tertinggi di Benua Afrika adalah",
    expectedDescription: "Kilimanjaro",
    validate: (a) => /kilimanjaro/i.test(a),
  },
  {
    id: "TC-19",
    category: "TARGET_CLASS",
    question: "Gunung tertinggi di Eropa terletak di pegunungan apa?",
    expectedDescription: "Kaukasus",
    validate: (a) => /kaukasus|caucasus/i.test(a),
  },
  {
    id: "TC-20",
    category: "TARGET_CLASS",
    question: "Gunung tertinggi di Amerika Selatan terletak di pegunungan apa?",
    expectedDescription: "Andes",
    validate: (a) => /andes/i.test(a),
  },

  // ============================================================================
  // SECTION B: RELATIONAL REASONING (20 tests)
  // ============================================================================
  {
    id: "REL-01",
    category: "RELATIONAL",
    question: "Negara tempat Gunung Kilimanjaro berada?",
    expectedDescription: "Tanzania",
    validate: (a) => /tanzania/i.test(a),
  },
  {
    id: "REL-02",
    category: "RELATIONAL",
    question: "Gunung Kilimanjaro berada di negara apa?",
    expectedDescription: "Tanzania",
    validate: (a) => /tanzania/i.test(a),
  },
  {
    id: "REL-03",
    category: "RELATIONAL",
    question: "Nama benua tempat Tanzania berada?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "REL-04",
    category: "RELATIONAL",
    question: "Benua tempat Gunung Kilimanjaro berada?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "REL-05",
    category: "RELATIONAL",
    question: "Negara tempat Menara Eiffel berada?",
    expectedDescription: "Prancis",
    validate: (a) => /prancis|france|perancis/i.test(a),
  },
  {
    id: "REL-06",
    category: "RELATIONAL",
    question: "Di negara manakah Menara Eiffel didirikan?",
    expectedDescription: "Prancis",
    validate: (a) => /prancis|france|perancis/i.test(a),
  },
  {
    id: "REL-07",
    category: "RELATIONAL",
    question: "Negara tempat Candi Borobudur berada?",
    expectedDescription: "Indonesia",
    validate: (a) => /indonesia/i.test(a),
  },
  {
    id: "REL-08",
    category: "RELATIONAL",
    question: "Negara tempat Taj Mahal berada?",
    expectedDescription: "India",
    validate: (a) => /india/i.test(a),
  },
  {
    id: "REL-09",
    category: "RELATIONAL",
    question: "Negara tempat Colosseum berada?",
    expectedDescription: "Italia",
    validate: (a) => /italia|italy/i.test(a),
  },
  {
    id: "REL-10",
    category: "RELATIONAL",
    question: "Negara tempat Patung Liberty berada?",
    expectedDescription: "Amerika Serikat",
    validate: (a) => /amerika|united\s+states|usa/i.test(a),
  },
  {
    id: "REL-11",
    category: "RELATIONAL",
    question: "Negara tempat Piramida Giza berada?",
    expectedDescription: "Mesir",
    validate: (a) => /mesir|egypt/i.test(a),
  },
  {
    id: "REL-12",
    category: "RELATIONAL",
    question: "Sungai yang mengalir melalui kota London?",
    expectedDescription: "Sungai Thames",
    validate: (a) => /thames/i.test(a),
  },
  {
    id: "REL-13",
    category: "RELATIONAL",
    question: "Di kota manakah Sungai Thames mengalir?",
    expectedDescription: "London",
    validate: (a) => /london/i.test(a),
  },
  {
    id: "REL-14",
    category: "RELATIONAL",
    question: "Sungai yang mengalir melalui kota Paris?",
    expectedDescription: "Sungai Seine",
    validate: (a) => /seine/i.test(a),
  },
  {
    id: "REL-15",
    category: "RELATIONAL",
    question: "Di kota manakah Sungai Seine mengalir?",
    expectedDescription: "Paris",
    validate: (a) => /paris/i.test(a),
  },
  {
    id: "REL-16",
    category: "RELATIONAL",
    question: "Sungai yang mengalir melalui kota Kairo?",
    expectedDescription: "Sungai Nil",
    validate: (a) => /nil|nile/i.test(a),
  },
  {
    id: "REL-17",
    category: "RELATIONAL",
    question: "Pulau tempat Danau Toba berada?",
    expectedDescription: "Sumatera",
    validate: (a) => /sumatera|sumatra/i.test(a) && !/toba/i.test(a),
  },
  {
    id: "REL-18",
    category: "RELATIONAL",
    question: "Provinsi tempat Danau Toba berada?",
    expectedDescription: "Sumatera Utara",
    validate: (a) => /sumatera\s+utara/i.test(a),
  },
  {
    id: "REL-19",
    category: "RELATIONAL",
    question: "Provinsi tempat Candi Borobudur berada?",
    expectedDescription: "Jawa Tengah",
    validate: (a) => /jawa\s+tengah/i.test(a),
  },
  {
    id: "REL-20",
    category: "RELATIONAL",
    question: "Kabupaten tempat Candi Borobudur berada?",
    expectedDescription: "Magelang",
    validate: (a) => /magelang/i.test(a),
  },

  // ============================================================================
  // SECTION C: SCOPE RESOLUTION (15 tests)
  // ============================================================================
  {
    id: "SCP-01",
    category: "SCOPE",
    question: "Siapa presiden pertama Amerika Serikat?",
    expectedDescription: "George Washington",
    validate: (a) => /washington/i.test(a) && !/soekarno/i.test(a),
  },
  {
    id: "SCP-02",
    category: "SCOPE",
    question: "Presiden pertama USA adalah",
    expectedDescription: "George Washington",
    validate: (a) => /washington/i.test(a) && !/soekarno/i.test(a),
  },
  {
    id: "SCP-03",
    category: "SCOPE",
    question: "Siapa presiden pertama Indonesia?",
    expectedDescription: "Ir. Soekarno",
    validate: (a) => /soekarno/i.test(a),
  },
  {
    id: "SCP-04",
    category: "SCOPE",
    question: "Siapa wakil presiden pertama Indonesia?",
    expectedDescription: "Mohammad Hatta",
    validate: (a) => /hatta/i.test(a),
  },
  {
    id: "SCP-05",
    category: "SCOPE",
    question: "Siapa wakil presiden Indonesia pada masa Soeharto tahun 1973?",
    expectedDescription: "Sri Sultan Hamengkubuwono IX",
    validate: (a) => /hamengkubuwono|hamengkubwono|hb\s*ix/i.test(a),
  },
  {
    id: "SCP-06",
    category: "SCOPE",
    question: "Siapa wakil presiden yang mendampingi Presiden Soeharto pada tahun 1973?",
    expectedDescription: "Sri Sultan Hamengkubuwono IX",
    validate: (a) => /hamengkubuwono|hamengkubwono|hb\s*ix/i.test(a),
  },
  {
    id: "SCP-07",
    category: "SCOPE",
    question: "Siapa wakil presiden yang mendampingi Joko Widodo pada periode 2014?",
    expectedDescription: "Jusuf Kalla",
    validate: (a) => /jusuf\s+kalla|jk\b/i.test(a),
  },
  {
    id: "SCP-08",
    category: "SCOPE",
    question: "Siapa wakil presiden Indonesia yang mendampingi Jokowi tahun 2019?",
    expectedDescription: "K.H. Ma'ruf Amin",
    validate: (a) => /ma'?ruf\s+amin/i.test(a),
  },
  {
    id: "SCP-09",
    category: "SCOPE",
    question: "Siapa presiden ke-16 Amerika Serikat?",
    expectedDescription: "Abraham Lincoln",
    validate: (a) => /lincoln/i.test(a),
  },
  {
    id: "SCP-10",
    category: "SCOPE",
    question: "Siapa perdana menteri pertama Inggris?",
    expectedDescription: "Robert Walpole",
    validate: (a) => /walpole/i.test(a),
  },
  {
    id: "SCP-11",
    category: "SCOPE",
    question: "Siapa kaisar pertama Prancis?",
    expectedDescription: "Napoleon Bonaparte",
    validate: (a) => /napoleon/i.test(a),
  },
  {
    id: "SCP-12",
    category: "SCOPE",
    question: "Siapa presiden pertama Afrika Selatan pasca-apartheid?",
    expectedDescription: "Nelson Mandela",
    validate: (a) => /mandela/i.test(a),
  },
  {
    id: "SCP-13",
    category: "SCOPE",
    question: "Siapa perdana menteri pertama India?",
    expectedDescription: "Jawaharlal Nehru",
    validate: (a) => /nehru/i.test(a),
  },
  {
    id: "SCP-14",
    category: "SCOPE",
    question: "Siapa presiden pertama Filipina?",
    expectedDescription: "Emilio Aguinaldo",
    validate: (a) => /aguinaldo/i.test(a),
  },
  {
    id: "SCP-15",
    category: "SCOPE",
    question: "Presiden ke-2 Republik Indonesia adalah",
    expectedDescription: "Soeharto",
    validate: (a) => /soeharto|suharto/i.test(a),
  },

  // ============================================================================
  // SECTION D: BOOLEAN TARGET (10 tests)
  // ============================================================================
  {
    id: "BOOL-01",
    category: "BOOLEAN",
    question: "Jika P maka Q. P. Apakah Q?",
    expectedDescription: "YA",
    validate: (a) => /^(?:ya|benar|true)\b/i.test(a.trim()),
  },
  {
    id: "BOOL-02",
    category: "BOOLEAN",
    question: "Jika hari ini Senin maka besok Selasa. Hari ini Senin. Apakah besok Selasa?",
    expectedDescription: "YA",
    validate: (a) => /^(?:ya|benar|true)\b/i.test(a.trim()),
  },
  {
    id: "BOOL-03",
    category: "BOOLEAN",
    question: "Jika hujan maka jalan basah. Jalan tidak basah. Apakah hujan?",
    expectedDescription: "TIDAK",
    validate: (a) => /^(?:tidak|salah|false)\b/i.test(a.trim()),
  },
  {
    id: "BOOL-04",
    category: "BOOLEAN",
    question: "Apakah paus adalah mamalia?",
    expectedDescription: "YA",
    validate: (a) => /^(?:ya|benar|true)\b/i.test(a.trim()),
  },
  {
    id: "BOOL-05",
    category: "BOOLEAN",
    question: "Apakah hiu adalah mamalia?",
    expectedDescription: "TIDAK",
    validate: (a) => /^(?:tidak|bukan|salah|false)\b/i.test(a.trim()),
  },
  {
    id: "BOOL-06",
    category: "BOOLEAN",
    question: "Apakah Jakarta adalah ibu kota Indonesia?",
    expectedDescription: "YA",
    validate: (a) => /^(?:ya|benar|true)\b/i.test(a.trim()),
  },
  {
    id: "BOOL-07",
    category: "BOOLEAN",
    question: "Apakah Tokyo adalah ibu kota Indonesia?",
    expectedDescription: "TIDAK",
    validate: (a) => /^(?:tidak|bukan|salah|false)\b/i.test(a.trim()),
  },
  {
    id: "BOOL-08",
    category: "BOOLEAN",
    question: "Apakah 7 adalah bilangan prima?",
    expectedDescription: "YA",
    validate: (a) => /^(?:ya|benar|true)\b/i.test(a.trim()),
  },
  {
    id: "BOOL-09",
    category: "BOOLEAN",
    question: "Apakah 9 adalah bilangan prima?",
    expectedDescription: "TIDAK",
    validate: (a) => /^(?:tidak|bukan|salah|false)\b/i.test(a.trim()),
  },
  {
    id: "BOOL-10",
    category: "BOOLEAN",
    question: "Apakah matahari mengelilingi bumi?",
    expectedDescription: "TIDAK",
    validate: (a) => /^(?:tidak|salah|bukan|false)\b/i.test(a.trim()),
  },

  // ============================================================================
  // SECTION E: MULTI-HOP REASONING PLAN (20 tests)
  // ============================================================================
  {
    id: "MHOP-01",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Menara Eiffel berada?",
    expectedDescription: "Paris",
    validate: (a) => /paris/i.test(a),
  },
  {
    id: "MHOP-02",
    category: "MULTI_HOP",
    question: "Ibu kota dari negara lokasi Menara Eiffel?",
    expectedDescription: "Paris",
    validate: (a) => /paris/i.test(a),
  },
  {
    id: "MHOP-03",
    category: "MULTI_HOP",
    question: "Benua tempat negara Menara Eiffel berada?",
    expectedDescription: "Eropa",
    validate: (a) => /eropa|europe/i.test(a),
  },
  {
    id: "MHOP-04",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Taj Mahal berada?",
    expectedDescription: "New Delhi",
    validate: (a) => /delhi/i.test(a),
  },
  {
    id: "MHOP-05",
    category: "MULTI_HOP",
    question: "Benua tempat negara Taj Mahal berada?",
    expectedDescription: "Asia",
    validate: (a) => /asia/i.test(a),
  },
  {
    id: "MHOP-06",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Colosseum berada?",
    expectedDescription: "Roma",
    validate: (a) => /roma|rome/i.test(a),
  },
  {
    id: "MHOP-07",
    category: "MULTI_HOP",
    question: "Benua tempat negara Colosseum berada?",
    expectedDescription: "Eropa",
    validate: (a) => /eropa|europe/i.test(a),
  },
  {
    id: "MHOP-08",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Patung Liberty berada?",
    expectedDescription: "Washington D.C.",
    validate: (a) => /washington/i.test(a),
  },
  {
    id: "MHOP-09",
    category: "MULTI_HOP",
    question: "Benua tempat negara Patung Liberty berada?",
    expectedDescription: "Amerika Utara",
    validate: (a) => /amerika\s+utara|north\s+america/i.test(a),
  },
  {
    id: "MHOP-10",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Piramida Giza berada?",
    expectedDescription: "Kairo",
    validate: (a) => /kairo|cairo/i.test(a),
  },
  {
    id: "MHOP-11",
    category: "MULTI_HOP",
    question: "Benua tempat negara Piramida Giza berada?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "MHOP-12",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Candi Borobudur berada?",
    expectedDescription: "Jakarta",
    validate: (a) => /jakarta/i.test(a),
  },
  {
    id: "MHOP-13",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Gunung Fuji berada?",
    expectedDescription: "Tokyo",
    validate: (a) => /tokyo/i.test(a),
  },
  {
    id: "MHOP-14",
    category: "MULTI_HOP",
    question: "Benua tempat negara Gunung Fuji berada?",
    expectedDescription: "Asia",
    validate: (a) => /asia/i.test(a),
  },
  {
    id: "MHOP-15",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Big Ben berada?",
    expectedDescription: "London",
    validate: (a) => /london/i.test(a),
  },
  {
    id: "MHOP-16",
    category: "MULTI_HOP",
    question: "Benua tempat negara Big Ben berada?",
    expectedDescription: "Eropa",
    validate: (a) => /eropa|europe/i.test(a),
  },
  {
    id: "MHOP-17",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Sydney Opera House berada?",
    expectedDescription: "Canberra",
    validate: (a) => /canberra/i.test(a),
  },
  {
    id: "MHOP-18",
    category: "MULTI_HOP",
    question: "Benua tempat negara tempat Gunung Kilimanjaro berada?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "MHOP-19",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Danau Titicaca berada?",
    expectedDescription: "Lima",
    validate: (a) => /lima|la\s+paz/i.test(a),
  },
  {
    id: "MHOP-20",
    category: "MULTI_HOP",
    question: "Ibu kota negara tempat Menara Pisa berada?",
    expectedDescription: "Roma",
    validate: (a) => /roma|rome/i.test(a),
  },

  // ============================================================================
  // SECTION F: ADVERSARIAL & NATURAL PHRASING (15 tests)
  // ============================================================================
  {
    id: "ADV-01",
    category: "ADVERSARIAL",
    question: "Tolong sebutkan satelit alami yang ukurannya paling besar kepunyaan Jupiter dong",
    expectedDescription: "Ganymede",
    validate: (a) => /ganymede|ganimede/i.test(a) && !/jupiter/i.test(a),
  },
  {
    id: "ADV-02",
    category: "ADVERSARIAL",
    question: "Di planet Mars, gunung apa sih yang paling tinggi puncaknya?",
    expectedDescription: "Olympus Mons",
    validate: (a) => /olympus\s+mons/i.test(a),
  },
  {
    id: "ADV-03",
    category: "ADVERSARIAL",
    question: "Kira-kira planet terkecil di tata surya itu apa ya?",
    expectedDescription: "Merkurius",
    validate: (a) => /merkurius|mercury/i.test(a),
  },
  {
    id: "ADV-04",
    category: "ADVERSARIAL",
    question: "Kalau Menara Eiffel itu ada di negara apa ya sebenarnya?",
    expectedDescription: "Prancis",
    validate: (a) => /prancis|france|perancis/i.test(a),
  },
  {
    id: "ADV-05",
    category: "ADVERSARIAL",
    question: "Ibukota dari negara tempatnya Eiffel Tower berdiri itu apa?",
    expectedDescription: "Paris",
    validate: (a) => /paris/i.test(a),
  },
  {
    id: "ADV-06",
    category: "ADVERSARIAL",
    question: "Kira-kira apa nama ibukota dari negara lokasi Taj Mahal?",
    expectedDescription: "New Delhi",
    validate: (a) => /delhi/i.test(a),
  },
  {
    id: "ADV-07",
    category: "ADVERSARIAL",
    question: "Benua manakah tempat beradanya negara Tanzania?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "ADV-08",
    category: "ADVERSARIAL",
    question: "Gunung tertinggi di muka bumi ini ada di deretan pegunungan apa?",
    expectedDescription: "Himalaya",
    validate: (a) => /himalaya/i.test(a),
  },
  {
    id: "ADV-09",
    category: "ADVERSARIAL",
    question: "Siapakah nama presiden pertama dari negara Amerika Serikat?",
    expectedDescription: "George Washington",
    validate: (a) => /washington/i.test(a) && !/soekarno/i.test(a),
  },
  {
    id: "ADV-10",
    category: "ADVERSARIAL",
    question: "Presiden ke 1 US itu namanya siapa?",
    expectedDescription: "George Washington",
    validate: (a) => /washington/i.test(a) && !/soekarno/i.test(a),
  },
  {
    id: "ADV-11",
    category: "ADVERSARIAL",
    question: "Wapres RI saat zaman Presiden Soeharto di tahun 1973 siapa ya?",
    expectedDescription: "Sri Sultan Hamengkubuwono IX",
    validate: (a) => /hamengkubuwono|hamengkubwono|hb\s*ix/i.test(a),
  },
  {
    id: "ADV-12",
    category: "ADVERSARIAL",
    question: "Bila lapar maka makan. Budi lapar. Apakah Budi makan?",
    expectedDescription: "YA",
    validate: (a) => /^(?:ya|benar|true)\b/i.test(a.trim()),
  },
  {
    id: "ADV-13",
    category: "ADVERSARIAL",
    question: "Jika lampu menyala maka terang. Ruangan tidak terang. Apakah lampu menyala?",
    expectedDescription: "TIDAK",
    validate: (a) => /^(?:tidak|salah|bukan|false)\b/i.test(a.trim()),
  },
  {
    id: "ADV-14",
    category: "ADVERSARIAL",
    question: "Satelit alam terbesar milik Neptunus apa namanya?",
    expectedDescription: "Triton",
    validate: (a) => /triton/i.test(a),
  },
  {
    id: "ADV-15",
    category: "ADVERSARIAL",
    question: "Di manakah ibukota negara yang memiliki Colosseum?",
    expectedDescription: "Roma",
    validate: (a) => /roma|rome/i.test(a),
  },
];

export async function runPatch22TestSuite() {
  console.log("================================================================================");
  console.log("CERDAS CERMAT AI — MASTER TEST SUITE PATCH #22 (UNIVERSAL QUESTION UNDERSTANDING)");
  console.log(`TOTAL BENCHMARK QUESTIONS: ${TEST_CASES_22.length}`);
  console.log("================================================================================\n");

  let passed = 0;
  let failed = 0;
  const failedList: Array<{ id: string; q: string; expected: string; actual: string }> = [];

  const startAll = Date.now();

  for (const tc of TEST_CASES_22) {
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
  const avgLatency = Math.round(totalTime / TEST_CASES_22.length);

  console.log("\n================================================================================");
  console.log("PATCH #22 TEST SUITE SUMMARY");
  console.log("================================================================================");
  console.log(`Total: ${TEST_CASES_22.length} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`Pass Rate: ${((passed / TEST_CASES_22.length) * 100).toFixed(1)}%`);
  console.log(`Total Time: ${totalTime}ms | Avg Latency: ${avgLatency}ms/query`);
  console.log("================================================================================\n");

  if (failedList.length > 0) {
    console.error("FAILURES DETAIL:");
    for (const f of failedList) {
      console.error(`- [${f.id}] "${f.q}" => Expected: ${f.expected}, Got: "${f.actual}"`);
    }
  }

  return { passed, failed, total: TEST_CASES_22.length, failedList, avgLatency };
}

// Auto-run if executed directly
if (process.argv[1]?.endsWith("testPatch22.ts")) {
  runPatch22TestSuite();
}
