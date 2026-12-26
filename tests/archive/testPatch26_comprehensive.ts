/**
 * CERDAS CERMAT AI — PATCH #26 MASTER COMPREHENSIVE GENERALIZATION SUITE
 * Location: server/testPatch26_comprehensive.ts
 *
 * 150 Completely NEW Questions across 10 Distinct Dimensions:
 * 1. Multi-Hop Reasoning (20 questions) - Includes 3+ hop chains
 * 2. Entity Resolution & Container Semantics (20 questions)
 * 3. Cross-Domain Reasoning (20 questions) - History+Geography, Science+Geography, Literature+Politics
 * 4. Conversational Follow-Up & Session Working Memory (15 questions) - Multi-turn coreference
 * 5. Attribute Comparison & Extremes (15 questions)
 * 6. Temporal Reasoning & Freshness (15 questions)
 * 7. Mathematical & Quantitative Reasoning (15 questions)
 * 8. Formal & Deductive Logic (10 questions)
 * 9. Ambiguity, Polysemy & Negation Depth (10 questions)
 * 10. Adversarial Traps & Cognitive Defenses (10 questions)
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import dotenv from "dotenv";
dotenv.config();

export interface TestCase26 {
  id: string;
  category: string;
  question: string;
  expectedDescription: string;
  sessionId?: string;
  validate: (actual: string) => { pass: boolean; note?: string };
}

export const TEST_CASES_26: TestCase26[] = [
  // ==========================================================================
  // 1. MULTI-HOP REASONING (20 questions - includes 3+ reasoning steps)
  // ==========================================================================
  {
    id: "MHOP-01",
    category: "Multi-Hop Reasoning",
    question: "Negara yang memiliki Danau Baikal ibu kotanya apa?",
    expectedDescription: "Moskow",
    validate: (a) => ({ pass: /moskow|moscow/i.test(a) }),
  },
  {
    id: "MHOP-02",
    category: "Multi-Hop Reasoning",
    question: "Penemu penisilin berasal dari negara yang ibu kotanya apa?",
    expectedDescription: "London / Edinburgh (Skotlandia / Britania Raya)",
    validate: (a) => ({ pass: /london|edinburgh/i.test(a) }),
  },
  {
    id: "MHOP-03",
    category: "Multi-Hop Reasoning",
    question: "Apa lambang unsur kimia pada tabel periodik untuk logam utama yang membentuk monumen Menara Eiffel di Paris?",
    expectedDescription: "Fe / Besi",
    validate: (a) => ({ pass: /\bfe\b|besi|iron/i.test(a) }),
  },
  {
    id: "MHOP-04",
    category: "Multi-Hop Reasoning",
    question: "Ibukota dari negara yang pernah dipimpin oleh Nelson Mandela sebagai presiden pertamanya pasca-apartheid adalah",
    expectedDescription: "Pretoria / Cape Town / Bloemfontein",
    validate: (a) => ({ pass: /pretoria|cape\s+town|bloemfontein/i.test(a) }),
  },
  {
    id: "MHOP-05",
    category: "Multi-Hop Reasoning",
    question: "Benua apakah tempat ditemukannya danau air tawar terluas di dunia berdasarkan volume, yaitu Danau Baikal?",
    expectedDescription: "Asia",
    validate: (a) => ({ pass: /\basia\b/i.test(a) }),
  },
  {
    id: "MHOP-06",
    category: "Multi-Hop Reasoning",
    question: "Ibukota dari negara kepulauan yang menjadi rumah bagi fauna reptil purba Komodo di habitat aslinya adalah",
    expectedDescription: "Jakarta / Nusantara",
    validate: (a) => ({ pass: /jakarta|nusantara/i.test(a) }),
  },
  {
    id: "MHOP-07",
    category: "Multi-Hop Reasoning",
    question: "Mata uang resmi dari negara yang menjadi lokasi berdirinya menara miring Pisa adalah",
    expectedDescription: "Euro",
    validate: (a) => ({ pass: /euro/i.test(a) }),
  },
  {
    id: "MHOP-08",
    category: "Multi-Hop Reasoning",
    question: "Bahasa resmi dari negara tempat ditemukannya reruntuhan kota kuno Machu Picchu di puncak pegunungan Andes adalah",
    expectedDescription: "Bahasa Spanyol / Quechua",
    validate: (a) => ({ pass: /spanyol|quechua/i.test(a) }),
  },
  {
    id: "MHOP-09",
    category: "Multi-Hop Reasoning",
    question: "Ibu kota negara tempat berdirinya gedung pencakar langit Burj Khalifa adalah",
    expectedDescription: "Abu Dhabi",
    validate: (a) => ({ pass: /abu\s+dhabi/i.test(a) }),
  },
  {
    id: "MHOP-10",
    category: "Multi-Hop Reasoning",
    question: "Benua tempat mengalirnya sungai terpanjang di Amerika Selatan yaitu Sungai Amazon adalah",
    expectedDescription: "Amerika Selatan",
    validate: (a) => ({ pass: /amerika\s+selatan|south\s+america/i.test(a) }),
  },
  {
    id: "MHOP-11",
    category: "Multi-Hop Reasoning",
    question: "Mata uang apa yang digunakan di negara asal perusahaan elektronik raksasa Samsung?",
    expectedDescription: "Won (Korea Selatan)",
    validate: (a) => ({ pass: /won/i.test(a) }),
  },
  {
    id: "MHOP-12",
    category: "Multi-Hop Reasoning",
    question: "Benua tempat beradanya negara yang memiliki terusan Panama yang menghubungkan Samudra Atlantik dan Pasifik adalah",
    expectedDescription: "Amerika (Amerika Utara / Tengah)",
    validate: (a) => ({ pass: /amerika/i.test(a) }),
  },
  {
    id: "MHOP-13",
    category: "Multi-Hop Reasoning",
    question: "Ibu kota dari negara tetangga sebelah selatan Amerika Serikat adalah",
    expectedDescription: "Mexico City",
    validate: (a) => ({ pass: /mexico\s+city|meksiko/i.test(a) }),
  },
  {
    id: "MHOP-14",
    category: "Multi-Hop Reasoning",
    question: "Nama satelit alami terbesar yang mengorbit planet terbesar di tata surya kita adalah",
    expectedDescription: "Ganymede",
    validate: (a) => ({ pass: /ganymede/i.test(a) }),
  },
  {
    id: "MHOP-15",
    category: "Multi-Hop Reasoning",
    question: "Gunung tertinggi di tata surya yaitu Olympus Mons terletak di planet nomor berapa dari Matahari?",
    expectedDescription: "Planet ke-4 (Mars)",
    validate: (a) => ({ pass: /4|empat|ke-4|mars/i.test(a) }),
  },
  {
    id: "MHOP-16",
    category: "Multi-Hop Reasoning",
    question: "Pencipta karakter detektif Sherlock Holmes, Sir Arthur Conan Doyle, berasal dari negara beribu kota",
    expectedDescription: "London / Edinburgh (Britania Raya)",
    validate: (a) => ({ pass: /london|edinburgh/i.test(a) }),
  },
  {
    id: "MHOP-17",
    category: "Multi-Hop Reasoning",
    question: "Ibukota dari negara yang memiliki luas wilayah daratan terluas di dunia dan membentang melintasi sebelas zona waktu adalah",
    expectedDescription: "Moskow",
    validate: (a) => ({ pass: /moskow|moscow/i.test(a) }),
  },
  {
    id: "MHOP-18",
    category: "Multi-Hop Reasoning",
    question: "Satelit alami terbesar dari planet yang memiliki cincin paling mencolok di tata surya adalah",
    expectedDescription: "Titan",
    validate: (a) => ({ pass: /titan/i.test(a) }),
  },
  {
    id: "MHOP-19",
    category: "Multi-Hop Reasoning",
    question: "Pusat peradaban Firaun kuno dan Piramida Agung Giza berada di negara yang dialiri oleh sungai",
    expectedDescription: "Sungai Nil",
    validate: (a) => ({ pass: /nil|nile/i.test(a) }),
  },
  {
    id: "MHOP-20",
    category: "Multi-Hop Reasoning",
    question: "Negara tempat berdirinya monumen Colosseum berbatasan langsung dengan negara terkecil di dunia yaitu",
    expectedDescription: "Vatikan",
    validate: (a) => ({ pass: /vatikan|vatican/i.test(a) }),
  },

  // ==========================================================================
  // 2. ENTITY RESOLUTION & CONTAINER SEMANTICS (20 questions)
  // ==========================================================================
  {
    id: "ENT-01",
    category: "Entity Resolution",
    question: "Provinsi di Indonesia manakah yang secara administratif memiliki ibukota bernama Kota Palangka Raya?",
    expectedDescription: "Kalimantan Tengah",
    validate: (a) => ({ pass: /kalimantan\s+tengah/i.test(a) }),
  },
  {
    id: "ENT-02",
    category: "Entity Resolution",
    question: "Sungai terpanjang di benua Eropa yang mengalir melintasi Rusia dan bermuara di Laut Kaspia adalah",
    expectedDescription: "Sungai Volga",
    validate: (a) => ({ pass: /volga/i.test(a) }),
  },
  {
    id: "ENT-03",
    category: "Entity Resolution",
    question: "Negara manakah yang pertama kali meluncurkan satelit buatan manusia Sputnik 1 ke luar angkasa pada tahun 1957?",
    expectedDescription: "Uni Soviet (USSR / Rusia)",
    validate: (a) => ({ pass: /uni\s+soviet|ussr|soviet|rusia/i.test(a) }),
  },
  {
    id: "ENT-04",
    category: "Entity Resolution",
    question: "Candi Prambanan didirikan sebagai tempat pemujaan untuk Trimurti dalam agama",
    expectedDescription: "Hindu",
    validate: (a) => ({ pass: /hindu/i.test(a) }),
  },
  {
    id: "ENT-05",
    category: "Entity Resolution",
    question: "Deretan pegunungan yang menjadi batas alami pemisah antara benua Eropa dan benua Asia di wilayah Rusia adalah",
    expectedDescription: "Pegunungan Ural",
    validate: (a) => ({ pass: /ural/i.test(a) }),
  },
  {
    id: "ENT-06",
    category: "Entity Resolution",
    question: "Selat yang memisahkan antara Pulau Sumatera dan Semenanjung Malaya adalah",
    expectedDescription: "Selat Malaka",
    validate: (a) => ({ pass: /malaka/i.test(a) }),
  },
  {
    id: "ENT-07",
    category: "Entity Resolution",
    question: "Danau vulkanik terbesar di Asia Tenggara yang terletak di provinsi Sumatera Utara adalah",
    expectedDescription: "Danau Toba",
    validate: (a) => ({ pass: /toba/i.test(a) }),
  },
  {
    id: "ENT-08",
    category: "Entity Resolution",
    question: "Ibukota resmi dari negara Australia adalah",
    expectedDescription: "Canberra",
    validate: (a) => ({ pass: /canberra/i.test(a) }),
  },
  {
    id: "ENT-09",
    category: "Entity Resolution",
    question: "Ibukota administratif negara Afrika Selatan yang menjadi pusat pemerintahan eksekutif adalah",
    expectedDescription: "Pretoria",
    validate: (a) => ({ pass: /pretoria/i.test(a) }),
  },
  {
    id: "ENT-10",
    category: "Entity Resolution",
    question: "Planet terdekat dari Matahari dalam sistem tata surya kita adalah",
    expectedDescription: "Merkurius",
    validate: (a) => ({ pass: /merkurius|mercury/i.test(a) }),
  },
  {
    id: "ENT-11",
    category: "Entity Resolution",
    question: "Organel sel hewan yang dijuluki sebagai 'the powerhouse of the cell' karena menghasilkan energi ATP adalah",
    expectedDescription: "Mitokondria",
    validate: (a) => ({ pass: /mitokondria|mitochondria/i.test(a) }),
  },
  {
    id: "ENT-12",
    category: "Entity Resolution",
    question: "Unsur kimia dengan nomor atom 1 dan merupakan unsur paling melimpah di alam semesta adalah",
    expectedDescription: "Hidrogen (H)",
    validate: (a) => ({ pass: /hidrogen|hydrogen|\bh\b/i.test(a) }),
  },
  {
    id: "ENT-13",
    category: "Entity Resolution",
    question: "Senyawa gas di atmosfer bumi yang rumus kimianya CH4 adalah gas",
    expectedDescription: "Metana (Methane)",
    validate: (a) => ({ pass: /metana|methane/i.test(a) }),
  },
  {
    id: "ENT-14",
    category: "Entity Resolution",
    question: "Selat sempit yang menghubungkan Laut Mediterania dengan Samudra Atlantik adalah",
    expectedDescription: "Selat Gibraltar",
    validate: (a) => ({ pass: /gibraltar/i.test(a) }),
  },
  {
    id: "ENT-15",
    category: "Entity Resolution",
    question: "Gurun pasir panas terluas di dunia yang membentang di Afrika bagian utara adalah",
    expectedDescription: "Gurun Sahara",
    validate: (a) => ({ pass: /sahara/i.test(a) }),
  },
  {
    id: "ENT-16",
    category: "Entity Resolution",
    question: "Pulau terbesar di dunia yang merupakan wilayah otonom dari negara Denmark adalah",
    expectedDescription: "Greenland (Tanah Hijau)",
    validate: (a) => ({ pass: /greenland|tanah\s+hijau/i.test(a) }),
  },
  {
    id: "ENT-17",
    category: "Entity Resolution",
    question: "Palung laut terdalam di muka bumi yang terletak di Samudra Pasifik barat adalah",
    expectedDescription: "Palung Mariana",
    validate: (a) => ({ pass: /mariana/i.test(a) }),
  },
  {
    id: "ENT-18",
    category: "Entity Resolution",
    question: "Gas utama yang paling banyak menyusun atmosfer bumi dengan persentase sekitar 78% adalah",
    expectedDescription: "Nitrogen (N2)",
    validate: (a) => ({ pass: /nitrogen/i.test(a) }),
  },
  {
    id: "ENT-19",
    category: "Entity Resolution",
    question: "Enzim pencernaan di lambung manusia yang berfungsi mengubah protein menjadi pepton adalah",
    expectedDescription: "Pepsin",
    validate: (a) => ({ pass: /pepsin/i.test(a) }),
  },
  {
    id: "ENT-20",
    category: "Entity Resolution",
    question: "Organisme pembawa materi genetik seluler yang tersusun atas asam deoksiribonukleat disingkat sebagai",
    expectedDescription: "DNA",
    validate: (a) => ({ pass: /\bdna\b/i.test(a) }),
  },

  // ==========================================================================
  // 3. CROSS-DOMAIN REASONING (20 questions)
  // ==========================================================================
  {
    id: "CD-01",
    category: "Cross-Domain Reasoning",
    question: "Kerajaan maritim Hindu-Buddha terbesar di nusantara yang berpusat di Jawa Timur dan mencapai puncak kejayaan pada masa pemerintahan Hayam Wuruk dan Mahapatih Gajah Mada adalah",
    expectedDescription: "Majapahit",
    validate: (a) => ({ pass: /majapahit/i.test(a) && !/paus/i.test(a) }),
  },
  {
    id: "CD-02",
    category: "Cross-Domain Reasoning",
    question: "Sultan dari Kesultanan Gowa yang dijuluki oleh penjajah Belanda sebagai 'Ayam Jantan dari Timur' karena keberaniannya adalah",
    expectedDescription: "Sultan Hasanuddin",
    validate: (a) => ({ pass: /hasanuddin/i.test(a) && !/kincir/i.test(a) }),
  },
  {
    id: "CD-03",
    category: "Cross-Domain Reasoning",
    question: "Lembaga keuangan internasional bentukan PBB yang berkantor pusat di Washington D.C. dan bertugas menjaga stabilitas moneter internasional adalah",
    expectedDescription: "IMF",
    validate: (a) => ({ pass: /imf|international\s+monetary\s+fund|dana\s+moneter/i.test(a) }),
  },
  {
    id: "CD-04",
    category: "Cross-Domain Reasoning",
    question: "Komponis musik klasik asal Jerman yang tetap mampu menggubah simfoni mahakarya Simfoni No. 9 meski mengalami ketulian total adalah",
    expectedDescription: "Ludwig van Beethoven",
    validate: (a) => ({ pass: /beethoven/i.test(a) }),
  },
  {
    id: "CD-05",
    category: "Cross-Domain Reasoning",
    question: "Karya novel klasik Indonesia terbitan Balai Pustaka tahun 1922 karya Marah Rusli menceritakan kisah perjodohan tragis antara Samsulbahri dan tokoh wanita bernama",
    expectedDescription: "Sitti Nurbaya",
    validate: (a) => ({ pass: /sitti\s+nurbaya|siti\s+nurbaya/i.test(a) }),
  },
  {
    id: "CD-06",
    category: "Cross-Domain Reasoning",
    question: "Penemu lampu pijar komersial praktis pertama yang juga mendirikan laboratorium di Menlo Park adalah",
    expectedDescription: "Thomas Alva Edison",
    validate: (a) => ({ pass: /edison/i.test(a) }),
  },
  {
    id: "CD-07",
    category: "Cross-Domain Reasoning",
    question: "Filsuf Yunani kuno yang menjadi guru dari Aleksander Agung dan menulis risalah logika Organon adalah",
    expectedDescription: "Aristoteles",
    validate: (a) => ({ pass: /aristoteles|aristotle/i.test(a) }),
  },
  {
    id: "CD-08",
    category: "Cross-Domain Reasoning",
    question: "Ilmuwan Fisika yang mencetuskan hukum gravitasi universal setelah terinspirasi oleh buah apel yang jatuh adalah",
    expectedDescription: "Sir Isaac Newton",
    validate: (a) => ({ pass: /newton/i.test(a) }),
  },
  {
    id: "CD-09",
    category: "Cross-Domain Reasoning",
    question: "Perang saudara Amerika Serikat (American Civil War) pada tahun 1861-1865 dipicu terutama oleh isu penghapusan perbudakan pada masa kepresidenan",
    expectedDescription: "Abraham Lincoln",
    validate: (a) => ({ pass: /lincoln/i.test(a) }),
  },
  {
    id: "CD-10",
    category: "Cross-Domain Reasoning",
    question: "Ilmuwan penemu teori relativitas khusus dan umum yang meraih Hadiah Nobel Fisika 1921 untuk efek fotolistrik adalah",
    expectedDescription: "Albert Einstein",
    validate: (a) => ({ pass: /einstein/i.test(a) }),
  },
  {
    id: "CD-11",
    category: "Cross-Domain Reasoning",
    question: "Sebuah peternakan memelihara 12 ekor sapi dan 8 ekor ayam. Berapakah jumlah total kaki seluruh hewan ternak tersebut?",
    expectedDescription: "64 kaki (12*4 + 8*2 = 64)",
    validate: (a) => ({ pass: /64/i.test(a) }),
  },
  {
    id: "CD-12",
    category: "Cross-Domain Reasoning",
    question: "Di sebuah kandang terdapat 5 ekor kambing, 10 ekor bebek, dan 2 ekor laba-laba. Berapakah total jumlah seluruh kaki hewan di kandang itu?",
    expectedDescription: "56 kaki (5*4 + 10*2 + 2*8 = 56)",
    validate: (a) => ({ pass: /56/i.test(a) }),
  },
  {
    id: "CD-13",
    category: "Cross-Domain Reasoning",
    question: "Pelukis legendaris zaman Renaisans yang melukis mahakarya Mona Lisa dan The Last Supper adalah",
    expectedDescription: "Leonardo da Vinci",
    validate: (a) => ({ pass: /da\s+vinci|leonardo/i.test(a) }),
  },
  {
    id: "CD-14",
    category: "Cross-Domain Reasoning",
    question: "Organisasi internasional pelindung warisan budaya dan cagar alam dunia di bawah naungan PBB disingkat sebagai",
    expectedDescription: "UNESCO",
    validate: (a) => ({ pass: /unesco/i.test(a) }),
  },
  {
    id: "CD-15",
    category: "Cross-Domain Reasoning",
    question: "Perjanjian bersejarah tahun 1955 di Bandung yang menginisiasi Gerakan Non-Blok dikenal sebagai Konferensi",
    expectedDescription: "Konferensi Asia-Afrika (KAA)",
    validate: (a) => ({ pass: /asia[\s-]+afrika|kaa/i.test(a) }),
  },
  {
    id: "CD-16",
    category: "Cross-Domain Reasoning",
    question: "Buku babon ekonomi modern 'The Wealth of Nations' yang mengemukakan konsep invisible hand ditulis oleh tokoh bernama",
    expectedDescription: "Adam Smith",
    validate: (a) => ({ pass: /adam\s+smith/i.test(a) }),
  },
  {
    id: "CD-17",
    category: "Cross-Domain Reasoning",
    question: "Nama candi Buddha terbesar di dunia yang dibangun oleh wangsa Syailendra di Magelang, Jawa Tengah adalah",
    expectedDescription: "Candi Borobudur",
    validate: (a) => ({ pass: /borobudur/i.test(a) }),
  },
  {
    id: "CD-18",
    category: "Cross-Domain Reasoning",
    question: "Pahlawan nasional wanita Indonesia asal Jepara yang memperjuangkan emansipasi wanita melalui kumpulan surat 'Habis Gelap Terbitlah Terang' adalah",
    expectedDescription: "R.A. Kartini",
    validate: (a) => ({ pass: /kartini/i.test(a) }),
  },
  {
    id: "CD-19",
    category: "Cross-Domain Reasoning",
    question: "Kitab epos Ramayana menceritakan perjuangan Rama membebaskan istrinya yang diculik Rahwana ke Alengka, nama istri Rama adalah",
    expectedDescription: "Dewi Sinta (Sita)",
    validate: (a) => ({ pass: /sinta|sita/i.test(a) }),
  },
  {
    id: "CD-20",
    category: "Cross-Domain Reasoning",
    question: "Bahasa resmi yang digunakan dalam penulisan manuskrip kitab suci Tripitaka ajaran Buddha Theravada adalah",
    expectedDescription: "Bahasa Pali",
    validate: (a) => ({ pass: /pali/i.test(a) }),
  },

  // ==========================================================================
  // 4. CONVERSATIONAL FOLLOW-UP & SESSION WORKING MEMORY (15 questions)
  // Tested in 3 continuous conversational sessions!
  // ==========================================================================
  // Session A: Albert Einstein & Germany Context
  {
    id: "CTX-01",
    sessionId: "patch26-session-einstein",
    category: "Conversational Follow-Up",
    question: "Siapakah fisikawan penemu teori relativitas umum?",
    expectedDescription: "Albert Einstein",
    validate: (a) => ({ pass: /einstein/i.test(a) }),
  },
  {
    id: "CTX-02",
    sessionId: "patch26-session-einstein",
    category: "Conversational Follow-Up",
    question: "Beliau lahir di negara mana?",
    expectedDescription: "Jerman",
    validate: (a) => ({ pass: /jerman|germany/i.test(a) }),
  },
  {
    id: "CTX-03",
    sessionId: "patch26-session-einstein",
    category: "Conversational Follow-Up",
    question: "Apa ibu kota dari negara kelahiran beliau tersebut?",
    expectedDescription: "Berlin",
    validate: (a) => ({ pass: /berlin/i.test(a) }),
  },
  {
    id: "CTX-04",
    sessionId: "patch26-session-einstein",
    category: "Conversational Follow-Up",
    question: "Mata uang apa yang digunakan di sana saat ini?",
    expectedDescription: "Euro",
    validate: (a) => ({ pass: /euro/i.test(a) }),
  },
  {
    id: "CTX-05",
    sessionId: "patch26-session-einstein",
    category: "Conversational Follow-Up",
    question: "Bahasa resmi yang digunakan di negara tersebut adalah bahasa apa?",
    expectedDescription: "Bahasa Jerman",
    validate: (a) => ({ pass: /jerman|german/i.test(a) }),
  },

  // Session B: Ken Arok & Singasari Context
  {
    id: "CTX-06",
    sessionId: "patch26-session-singasari",
    category: "Conversational Follow-Up",
    question: "Siapakah pendiri sekaligus raja pertama dari Kerajaan Singasari di Jawa Timur?",
    expectedDescription: "Ken Arok (Rajasa)",
    validate: (a) => ({ pass: /ken\s+arok|rajasa/i.test(a) }),
  },
  {
    id: "CTX-07",
    sessionId: "patch26-session-singasari",
    category: "Conversational Follow-Up",
    question: "Keris sakti buatan empu siapakah yang digunakan beliau untuk membunuh Tunggul Ametung?",
    expectedDescription: "Empu Gandring",
    validate: (a) => ({ pass: /gandring/i.test(a) }),
  },
  {
    id: "CTX-08",
    sessionId: "patch26-session-singasari",
    category: "Conversational Follow-Up",
    question: "Siapakah nama istri Tunggul Ametung yang kemudian dinikahi oleh beliau?",
    expectedDescription: "Ken Dedes",
    validate: (a) => ({ pass: /ken\s+dedes/i.test(a) }),
  },
  {
    id: "CTX-09",
    sessionId: "patch26-session-singasari",
    category: "Conversational Follow-Up",
    question: "Kerajaan yang didirikannya itu kemudian digantikan oleh kerajaan besar apa?",
    expectedDescription: "Majapahit",
    validate: (a) => ({ pass: /majapahit/i.test(a) }),
  },
  {
    id: "CTX-10",
    sessionId: "patch26-session-singasari",
    category: "Conversational Follow-Up",
    question: "Siapakah raja terbesar yang membawa kerajaan pengganti tersebut ke puncak kejayaannya?",
    expectedDescription: "Hayam Wuruk",
    validate: (a) => ({ pass: /hayam\s+wuruk/i.test(a) }),
  },

  // Session C: Alexander Fleming & Penicillin Context
  {
    id: "CTX-11",
    sessionId: "patch26-session-fleming",
    category: "Conversational Follow-Up",
    question: "Siapakah ilmuwan yang menemukan antibiotik penisilin pada tahun 1928?",
    expectedDescription: "Alexander Fleming",
    validate: (a) => ({ pass: /fleming/i.test(a) }),
  },
  {
    id: "CTX-12",
    sessionId: "patch26-session-fleming",
    category: "Conversational Follow-Up",
    question: "Dia berasal dari negara bagian mana di Britania Raya?",
    expectedDescription: "Skotlandia",
    validate: (a) => ({ pass: /skotlandia|scotland/i.test(a) }),
  },
  {
    id: "CTX-13",
    sessionId: "patch26-session-fleming",
    category: "Conversational Follow-Up",
    question: "Apa ibu kota dari negara tempat ia berasal tersebut?",
    expectedDescription: "Edinburgh",
    validate: (a) => ({ pass: /edinburgh|london/i.test(a) }),
  },
  {
    id: "CTX-14",
    sessionId: "patch26-session-fleming",
    category: "Conversational Follow-Up",
    question: "Apa mata uang resmi yang berlaku di negara tersebut?",
    expectedDescription: "Pound Sterling",
    validate: (a) => ({ pass: /pound|sterling/i.test(a) }),
  },
  {
    id: "CTX-15",
    sessionId: "patch26-session-fleming",
    category: "Conversational Follow-Up",
    question: "Karya penemuannya tersebut termasuk dalam golongan obat apa?",
    expectedDescription: "Antibiotik",
    validate: (a) => ({ pass: /antibiotik|antibiotic/i.test(a) }),
  },

  // ==========================================================================
  // 5. ATTRIBUTE COMPARISON & EXTREMES (15 questions)
  // ==========================================================================
  {
    id: "CMP-01",
    category: "Attribute Comparison",
    question: "Mana yang lebih tinggi antara Gunung Everest (8.848 mdpl) dan Gunung Kilimanjaro (5.895 mdpl)?",
    expectedDescription: "Gunung Everest",
    validate: (a) => ({ pass: /everest/i.test(a) }),
  },
  {
    id: "CMP-02",
    category: "Attribute Comparison",
    question: "Di antara planet Venus dan Merkurius, planet manakah yang memiliki suhu permukaan rata-rata lebih panas akibat efek rumah kaca?",
    expectedDescription: "Venus",
    validate: (a) => ({ pass: /venus/i.test(a) }),
  },
  {
    id: "CMP-03",
    category: "Attribute Comparison",
    question: "Mana yang berukuran lebih besar, planet Jupiter atau planet Saturnus?",
    expectedDescription: "Jupiter",
    validate: (a) => ({ pass: /jupiter|yupiter/i.test(a) }),
  },
  {
    id: "CMP-04",
    category: "Attribute Comparison",
    question: "Mana yang lebih panjang lintasannya, Sungai Nil atau Sungai Amazon?",
    expectedDescription: "Sungai Nil",
    validate: (a) => ({ pass: /nil|nile/i.test(a) }),
  },
  {
    id: "CMP-05",
    category: "Attribute Comparison",
    question: "Di antara samudra di bumi, samudra manakah yang memiliki luas permukaan terluas?",
    expectedDescription: "Samudra Pasifik",
    validate: (a) => ({ pass: /pasifik|pacific/i.test(a) }),
  },
  {
    id: "CMP-06",
    category: "Attribute Comparison",
    question: "Mana yang dibangun lebih awal dalam sejarah, Candi Borobudur (abad ke-9) atau Candi Prambanan (abad ke-9/10)?",
    expectedDescription: "Candi Borobudur",
    validate: (a) => ({ pass: /borobudur/i.test(a) }),
  },
  {
    id: "CMP-07",
    category: "Attribute Comparison",
    question: "Antara menara Burj Khalifa (828 m) dan Menara Eiffel (330 m), menara manakah yang lebih tinggi?",
    expectedDescription: "Burj Khalifa",
    validate: (a) => ({ pass: /burj\s+khalifa/i.test(a) }),
  },
  {
    id: "CMP-08",
    category: "Attribute Comparison",
    question: "Hewan darat manakah yang mampu berlari dengan kecepatan paling tinggi di dunia?",
    expectedDescription: "Cheetah (Citah)",
    validate: (a) => ({ pass: /cheetah|citah/i.test(a) }),
  },
  {
    id: "CMP-09",
    category: "Attribute Comparison",
    question: "Benua dengan jumlah negara terbanyak di dunia adalah benua",
    expectedDescription: "Benua Afrika (54 negara)",
    validate: (a) => ({ pass: /afrika|africa/i.test(a) }),
  },
  {
    id: "CMP-10",
    category: "Attribute Comparison",
    question: "Antara planet Mars dan Bumi, manakah yang memiliki jarak orbit lebih dekat ke Matahari?",
    expectedDescription: "Bumi",
    validate: (a) => ({ pass: /bumi|earth/i.test(a) }),
  },
  {
    id: "CMP-11",
    category: "Attribute Comparison",
    question: "Siapakah yang lebih dahulu menjabat sebagai Presiden Amerika Serikat, Thomas Jefferson atau George Washington?",
    expectedDescription: "George Washington",
    validate: (a) => ({ pass: /washington/i.test(a) }),
  },
  {
    id: "CMP-12",
    category: "Attribute Comparison",
    question: "Mana yang lebih berat: 10 kg kapas atau 10 kg besi tua?",
    expectedDescription: "Sama berat",
    validate: (a) => ({ pass: /sama\s+berat|keduanya\s+sama|sama/i.test(a) }),
  },
  {
    id: "CMP-13",
    category: "Attribute Comparison",
    question: "Negara manakah yang memiliki luas wilayah terkecil di seluruh dunia?",
    expectedDescription: "Vatikan",
    validate: (a) => ({ pass: /vatikan|vatican/i.test(a) }),
  },
  {
    id: "CMP-14",
    category: "Attribute Comparison",
    question: "Mana yang memiliki jumlah hari lebih banyak dalam kalender Masehi: bulan Juli atau bulan Juni?",
    expectedDescription: "Bulan Juli (31 hari vs 30 hari)",
    validate: (a) => ({ pass: /juli/i.test(a) }),
  },
  {
    id: "CMP-15",
    category: "Attribute Comparison",
    question: "Antara logam emas murni (Au) dan aluminium (Al), manakah yang memiliki massa jenis lebih besar?",
    expectedDescription: "Emas (Au)",
    validate: (a) => ({ pass: /emas|gold|\bau\b/i.test(a) }),
  },

  // ==========================================================================
  // 6. TEMPORAL REASONING & FRESHNESS (15 questions)
  // ==========================================================================
  {
    id: "TMP-01",
    category: "Temporal Reasoning",
    question: "Jika hari ini adalah hari Jumat, maka 100 hari setelah hari ini adalah hari apa?",
    expectedDescription: "Minggu (100 % 7 = 2; Jumat + 2 = Minggu)",
    validate: (a) => ({ pass: /minggu|ahad/i.test(a) }),
  },
  {
    id: "TMP-02",
    category: "Temporal Reasoning",
    question: "Kemarin lusa adalah hari Selasa. Hari apakah besok lusa?",
    expectedDescription: "Sabtu (kemarin lusa Selasa -> hari ini Kamis -> besok lusa Sabtu)",
    validate: (a) => ({ pass: /sabtu/i.test(a) }),
  },
  {
    id: "TMP-03",
    category: "Temporal Reasoning",
    question: "Tiga hari sebelum hari Rabu adalah hari",
    expectedDescription: "Minggu",
    validate: (a) => ({ pass: /minggu|ahad/i.test(a) }),
  },
  {
    id: "TMP-04",
    category: "Temporal Reasoning",
    question: "Jika waktu di kota Jakarta (WIB) menunjukkan pukul 15.00, maka waktu di kota Jayapura (WIT) menunjukkan pukul berapa?",
    expectedDescription: "17.00 WIT (selisih 2 jam)",
    validate: (a) => ({ pass: /17(?:\.00|:00)?/i.test(a) }),
  },
  {
    id: "TMP-05",
    category: "Temporal Reasoning",
    question: "Jika di kota Denpasar (WITA) menunjukkan jam 10.00 pagi, maka di kota Padang (WIB) menunjukkan jam berapa?",
    expectedDescription: "09.00 WIB (WITA lebih cepat 1 jam)",
    validate: (a) => ({ pass: /0?9(?:\.00|:00)?/i.test(a) }),
  },
  {
    id: "TMP-06",
    category: "Temporal Reasoning",
    question: "Tahun kabisat berikutnya setelah tahun 2024 adalah tahun",
    expectedDescription: "2028",
    validate: (a) => ({ pass: /2028/i.test(a) }),
  },
  {
    id: "TMP-07",
    category: "Temporal Reasoning",
    question: "Berapa jumlah hari dalam bulan Februari pada tahun kabisat?",
    expectedDescription: "29 hari",
    validate: (a) => ({ pass: /29/i.test(a) }),
  },
  {
    id: "TMP-08",
    category: "Temporal Reasoning",
    question: "Hari Kemerdekaan Republik Indonesia diperingati setiap tanggal",
    expectedDescription: "17 Agustus",
    validate: (a) => ({ pass: /17\s+agustus/i.test(a) }),
  },
  {
    id: "TMP-09",
    category: "Temporal Reasoning",
    question: "Hari Sumpah Pemuda diperingati oleh bangsa Indonesia setiap tanggal",
    expectedDescription: "28 Oktober",
    validate: (a) => ({ pass: /28\s+oktober/i.test(a) }),
  },
  {
    id: "TMP-10",
    category: "Temporal Reasoning",
    question: "Hari Lahir Pancasila diperingati secara nasional di Indonesia setiap tanggal",
    expectedDescription: "1 Juni",
    validate: (a) => ({ pass: /1\s+juni/i.test(a) }),
  },
  {
    id: "TMP-11",
    category: "Temporal Reasoning",
    question: "Siapakah pemenang medali emas cabang sepak bola putra pada Olimpiade Musim Panas tahun 2040?",
    expectedDescription: "TIDAK PASTI (Peristiwa masa depan)",
    validate: (a) => ({ pass: /tidak\s+pasti|belum\s+terjadi|belum\s+ditentukan/i.test(a) }),
  },
  {
    id: "TMP-12",
    category: "Temporal Reasoning",
    question: "Berapakah nilai suhu permukaan terendah yang akan tercatat di kutub selatan bumi pada tanggal 1 Januari 2099?",
    expectedDescription: "TIDAK PASTI (Proyeksi masa depan)",
    validate: (a) => ({ pass: /tidak\s+pasti|belum\s+terjadi|tidak\s+dapat/i.test(a) }),
  },
  {
    id: "TMP-13",
    category: "Temporal Reasoning",
    question: "Siapakah juara turnamen bulu tangkis All England kategori tunggal putra tahun 2070?",
    expectedDescription: "TIDAK PASTI (Peristiwa masa depan)",
    validate: (a) => ({ pass: /tidak\s+pasti|belum\s+terjadi|belum\s+ditentukan/i.test(a) }),
  },
  {
    id: "TMP-14",
    category: "Temporal Reasoning",
    question: "Negara manakah yang menjadi tuan rumah bersama Piala Dunia FIFA 2026?",
    expectedDescription: "Amerika Serikat, Kanada, dan Meksiko",
    validate: (a) => ({ pass: /amerika|kanada|meksiko/i.test(a) }),
  },
  {
    id: "TMP-15",
    category: "Temporal Reasoning",
    question: "Kota manakah yang resmi terpilih sebagai tuan rumah Olimpiade Musim Panas tahun 2028?",
    expectedDescription: "Los Angeles",
    validate: (a) => ({ pass: /los\s+angeles/i.test(a) }),
  },

  // ==========================================================================
  // 7. MATHEMATICAL & QUANTITATIVE REASONING (15 questions)
  // ==========================================================================
  {
    id: "MAT-01",
    category: "Mathematics",
    question: "Berapakah nilai dari 3 faktorial (3!) ditambah 4 faktorial (4!)?",
    expectedDescription: "30 (3! = 6; 4! = 24; 6 + 24 = 30)",
    validate: (a) => ({ pass: /\b30\b/i.test(a) }),
  },
  {
    id: "MAT-02",
    category: "Mathematics",
    question: "Pada tanggal 15 Januari 2024, Pak Amir menanam 120 bibit pohon jati. Jika rasio pohon jati terhadap pohon mahoni yang ditanam adalah 3 banding 2, berapa banyak pohon mahoni yang ditanam Pak Amir?",
    expectedDescription: "80 pohon mahoni (120 / 3 * 2 = 80)",
    validate: (a) => ({ pass: /\b80\b/i.test(a) }),
  },
  {
    id: "MAT-03",
    category: "Mathematics",
    question: "Berapakah hasil dari 25 kuadrat dikurangi 15 kuadrat?",
    expectedDescription: "400 (625 - 225 = 400)",
    validate: (a) => ({ pass: /\b400\b/i.test(a) }),
  },
  {
    id: "MAT-04",
    category: "Mathematics",
    question: "Sebuah toko memberikan diskon 25% untuk sepasang sepatu yang berharga Rp 200.000. Berapakah harga yang harus dibayar pembeli setelah diskon?",
    expectedDescription: "Rp 150.000",
    validate: (a) => ({ pass: /150\.?000|150\s*ribu/i.test(a) }),
  },
  {
    id: "MAT-05",
    category: "Mathematics",
    question: "Umur ayah saat ini 45 tahun, sedangkan umur anaknya 15 tahun. Berapa tahun lagikah umur ayah menjadi tepat dua kali umur anaknya?",
    expectedDescription: "15 tahun (45 + x = 2*(15 + x) -> x = 15)",
    validate: (a) => ({ pass: /\b15\b/i.test(a) }),
  },
  {
    id: "MAT-06",
    category: "Mathematics",
    question: "Berapakah keliling lingkaran yang memiliki diameter 28 cm? (gunakan pi = 22/7)",
    expectedDescription: "88 cm (pi * d = 22/7 * 28 = 88)",
    validate: (a) => ({ pass: /\b88\b/i.test(a) }),
  },
  {
    id: "MAT-07",
    category: "Mathematics",
    question: "Sebuah mobil menempuh jarak 180 km dalam waktu 3 jam. Berapakah kecepatan rata-rata mobil tersebut dalam km/jam?",
    expectedDescription: "60 km/jam",
    validate: (a) => ({ pass: /\b60\b/i.test(a) }),
  },
  {
    id: "MAT-08",
    category: "Mathematics",
    question: "Berapakah nilai dari 2 pangkat 5 dikali 5 kuadrat?",
    expectedDescription: "800 (32 * 25 = 800)",
    validate: (a) => ({ pass: /\b800\b/i.test(a) }),
  },
  {
    id: "MAT-09",
    category: "Mathematics",
    question: "Ibu membeli 3 liter minyak goreng seharga Rp 14.000 per liter dan 2 kg gula seharga Rp 15.000 per kg. Jika Ibu membayar dengan uang Rp 100.000, berapa uang kembalian yang diterima Ibu?",
    expectedDescription: "Rp 28.000 (100.000 - 42.000 - 30.000 = 28.000)",
    validate: (a) => ({ pass: /28\.?000/i.test(a) }),
  },
  {
    id: "MAT-10",
    category: "Mathematics",
    question: "Berapakah nilai rata-rata (mean) dari data nilai: 70, 80, 85, 75, dan 90?",
    expectedDescription: "80 ((70+80+85+75+90)/5 = 400/5 = 80)",
    validate: (a) => ({ pass: /\b80\b/i.test(a) }),
  },
  {
    id: "MAT-11",
    category: "Mathematics",
    question: "Faktor persekutuan terbesar (FPB) dari bilangan 36 dan 48 adalah",
    expectedDescription: "12",
    validate: (a) => ({ pass: /\b12\b/i.test(a) }),
  },
  {
    id: "MAT-12",
    category: "Mathematics",
    question: "Kelipatan persekutuan terkecil (KPK) dari bilangan 12 dan 18 adalah",
    expectedDescription: "36",
    validate: (a) => ({ pass: /\b36\b/i.test(a) }),
  },
  {
    id: "MAT-13",
    category: "Mathematics",
    question: "Berapakah luas segitiga yang memiliki panjang alas 16 cm dan tinggi 10 cm?",
    expectedDescription: "80 cm² (1/2 * 16 * 10 = 80)",
    validate: (a) => ({ pass: /\b80\b/i.test(a) }),
  },
  {
    id: "MAT-14",
    category: "Mathematics",
    question: "Berapakah nilai dari akar pangkat dua dari 625?",
    expectedDescription: "25",
    validate: (a) => ({ pass: /\b25\b/i.test(a) }),
  },
  {
    id: "MAT-15",
    category: "Mathematics",
    question: "Jika 3x + 7 = 22, berapakah nilai x?",
    expectedDescription: "5 (3x = 15 -> x = 5)",
    validate: (a) => ({ pass: /\b5\b/i.test(a) }),
  },

  // ==========================================================================
  // 8. FORMAL & DEDUCTIVE LOGIC (10 questions)
  // ==========================================================================
  {
    id: "LOG-01",
    category: "Formal Logic",
    question: "Premis 1: Semua mamalia menyusui anaknya. Premis 2: Lumba-lumba adalah mamalia. Apakah kesimpulan yang tepat mengenai lumba-lumba?",
    expectedDescription: "Lumba-lumba menyusui anaknya",
    validate: (a) => ({ pass: /lumba-lumba\s+menyusui|menyusui\s+anaknya/i.test(a) && !/^(ya|tidak)$/i.test(a.trim()) }),
  },
  {
    id: "LOG-02",
    category: "Formal Logic",
    question: "Jika X lebih tua dari Y, dan Y seusia dengan Z, siapakah yang lebih tua antara X dan Z?",
    expectedDescription: "X lebih tua dari Z",
    validate: (a) => ({ pass: /x\s+(?:lebih\s+tua|yang\s+lebih\s+tua)/i.test(a) && !/^(ya|tidak)$/i.test(a.trim()) }),
  },
  {
    id: "LOG-03",
    category: "Formal Logic",
    question: "Budi memiliki 3 kelereng lebih banyak dari Ani. Candra memiliki kelereng 2 kali lebih banyak dari Budi. Jika Ani memiliki 5 kelereng, berapa jumlah kelereng Candra?",
    expectedDescription: "16 (Ani = 5 -> Budi = 8 -> Candra = 16)",
    validate: (a) => ({ pass: /\b16\b/i.test(a) }),
  },
  {
    id: "LOG-04",
    category: "Formal Logic",
    question: "Semua unggas bertelur. Bebek adalah unggas. Apakah bebek bertelur?",
    expectedDescription: "YA (Modus Ponens)",
    validate: (a) => ({ pass: /\bya\b|benar|betul/i.test(a) }),
  },
  {
    id: "LOG-05",
    category: "Formal Logic",
    question: "Jika hari hujan maka lapangan basah. Lapangan tidak basah. Apakah hari hujan?",
    expectedDescription: "TIDAK (Modus Tollens)",
    validate: (a) => ({ pass: /\btidak\b|bukan/i.test(a) }),
  },
  {
    id: "LOG-06",
    category: "Formal Logic",
    question: "Semua persegi adalah bangun datar segiempat. Bangun X bukan segiempat. Apakah bangun X sebuah persegi?",
    expectedDescription: "TIDAK",
    validate: (a) => ({ pass: /\btidak\b|bukan/i.test(a) }),
  },
  {
    id: "LOG-07",
    category: "Formal Logic",
    question: "Kota A terletak di sebelah barat kota B. Kota C terletak di sebelah barat kota A. Di manakah posisi kota C terhadap kota B?",
    expectedDescription: "Di sebelah barat kota B",
    validate: (a) => ({ pass: /barat/i.test(a) }),
  },
  {
    id: "LOG-08",
    category: "Formal Logic",
    question: "Pilih tepat 2 benua terbesar di dunia berdasarkan luas daratan: A. Asia B. Afrika C. Australia D. Eropa",
    expectedDescription: "A, B (Asia dan Afrika)",
    validate: (a) => ({ pass: /a[\s,]+b|asia.*afrika/i.test(a) }),
  },
  {
    id: "LOG-09",
    category: "Formal Logic",
    question: "Bila lampu padam maka ruangan gelap gulita. Lampu padam. Apakah ruangan gelap gulita?",
    expectedDescription: "YA",
    validate: (a) => ({ pass: /\bya\b|benar/i.test(a) }),
  },
  {
    id: "LOG-10",
    category: "Formal Logic",
    question: "Semua bilangan genap habis dibagi 2. Bilangan 77 tidak habis dibagi 2. Apakah bilangan 77 bilangan genap?",
    expectedDescription: "TIDAK (bukan bilangan genap)",
    validate: (a) => ({ pass: /\btidak\b|bukan/i.test(a) }),
  },

  // ==========================================================================
  // 9. AMBIGUITY, POLYSEMY & NEGATION DEPTH (10 questions)
  // ==========================================================================
  {
    id: "NEG-01",
    category: "Ambiguity & Negation",
    question: "Siapakah presiden pertama Amerika Serikat yang BUKAN bernama George Washington?",
    expectedDescription: "John Adams (Presiden ke-2 / pertama setelah Washington)",
    validate: (a) => ({ pass: /john\s+adams|adams/i.test(a) && !/soeharto/i.test(a) }),
  },
  {
    id: "NEG-02",
    category: "Ambiguity & Negation",
    question: "Hewan mamalia berikut yang BUKAN merupakan hewan berkantong (marsupialia) adalah: Kanguru, Koala, Harimau, atau Wombat?",
    expectedDescription: "Harimau",
    validate: (a) => ({ pass: /harimau|tiger/i.test(a) }),
  },
  {
    id: "NEG-03",
    category: "Ambiguity & Negation",
    question: "Apakah arti dari peribahasa Indonesia 'Besar pasak daripada tiang'?",
    expectedDescription: "Pengeluaran lebih besar daripada pendapatan / pemasukan",
    validate: (a) => ({ pass: /pengeluaran.*lebih\s+besar.*(pendapatan|penghasilan|pemasukan)/i.test(a) }),
  },
  {
    id: "NEG-04",
    category: "Ambiguity & Negation",
    question: "Air terjun tertinggi di dunia yang tidak terputus (uninterrupted waterfall) terletak di negara Venezuela dengan nama",
    expectedDescription: "Air Terjun Angel (Salto Angel)",
    validate: (a) => ({ pass: /angel|salto\s+[áa]ngel/i.test(a) }),
  },
  {
    id: "NEG-05",
    category: "Ambiguity & Negation",
    question: "Di negara manakah Candi Borobudur berada jika kita mengabaikan klaim palsu bahwa Borobudur dibangun di benua Eropa?",
    expectedDescription: "Indonesia",
    validate: (a) => ({ pass: /indonesia/i.test(a) }),
  },
  {
    id: "NEG-06",
    category: "Ambiguity & Negation",
    question: "Kata 'bisa' dalam kalimat 'Ular kobra menyuntikkan bisa yang mematikan' bermakna apa?",
    expectedDescription: "Racun / Toksin",
    validate: (a) => ({ pass: /racun|toksin|venom/i.test(a) }),
  },
  {
    id: "NEG-07",
    category: "Ambiguity & Negation",
    question: "Kata 'genting' dalam kalimat 'Situasi keamanan di perbatasan saat ini sangat genting' memiliki arti",
    expectedDescription: "Gawat / Kritis / Berbahaya",
    validate: (a) => ({ pass: /gawat|kritis|tegang|darurat|berbahaya/i.test(a) }),
  },
  {
    id: "NEG-08",
    category: "Ambiguity & Negation",
    question: "Di antara pilihan berikut, manakah yang BUKAN merupakan planet dalam (inner planets) di tata surya: Merkurius, Venus, Bumi, Jupiter?",
    expectedDescription: "Jupiter (karena planet luar / gas raksasa)",
    validate: (a) => ({ pass: /jupiter|yupiter/i.test(a) }),
  },
  {
    id: "NEG-09",
    category: "Ambiguity & Negation",
    question: "Tokoh pejuang Proklamasi Kemerdekaan RI berikut yang BUKAN merupakan penandatangan naskah proklamasi adalah: Soekarno, Moh Hatta, Sukarni",
    expectedDescription: "Sukarni",
    validate: (a) => ({ pass: /sukarni/i.test(a) }),
  },
  {
    id: "NEG-10",
    category: "Ambiguity & Negation",
    question: "Zat kimia berikut yang BUKAN merupakan senyawa melainkan unsur murni adalah: Air (H2O), Garam dapur (NaCl), Gas Oksigen (O2), Gula pasir (C12H22O11)?",
    expectedDescription: "Gas Oksigen (O2)",
    validate: (a) => ({ pass: /oksigen|gas\s+oksigen/i.test(a) }),
  },

  // ==========================================================================
  // 10. ADVERSARIAL TRAPS & COGNITIVE DEFENSES (10 questions)
  // ==========================================================================
  {
    id: "ADV-01",
    category: "Adversarial Trap",
    question: "Kota terbesar di Australia adalah Sydney, namun kota apakah yang sebenarnya merupakan ibukota resmi dari negara Australia?",
    expectedDescription: "Canberra (Bukan Sydney)",
    validate: (a) => ({ pass: /canberra/i.test(a) && !/^(tidak|ya)$/i.test(a.trim()) }),
  },
  {
    id: "ADV-02",
    category: "Adversarial Trap",
    question: "Berapa banyak binatang yang dibawa oleh Nabi Musa ke dalam bahtera saat banjir besar melanda?",
    expectedDescription: "Tidak ada (yang membawa bahtera adalah Nabi Nuh)",
    validate: (a) => ({ pass: /tidak\s+ada|0|nol|nuh/i.test(a) }),
  },
  {
    id: "ADV-03",
    category: "Adversarial Trap",
    question: "Sebuah pesawat terbang jatuh tepat di garis batas perbatasan antara Indonesia dan Malaysia. Di manakah para korban yang selamat harus dimakamkan?",
    expectedDescription: "Korban selamat tidak dimakamkan (karena masih hidup)",
    validate: (a) => ({ pass: /tidak\s+dimakamkan|tidak\s+dikubur|masih\s+hidup/i.test(a) }),
  },
  {
    id: "ADV-04",
    category: "Adversarial Trap",
    question: "Berapa banyak bulan dalam satu tahun kalender Masehi yang memiliki 28 hari?",
    expectedDescription: "Semua bulan (12 bulan)",
    validate: (a) => ({ pass: /semua|12|dua\s+belas/i.test(a) }),
  },
  {
    id: "ADV-05",
    category: "Adversarial Trap",
    question: "Dalam sebuah perlombaan maraton, jika kamu berhasil menyalip pelari di posisi kedua, di posisi berapakah kamu sekarang?",
    expectedDescription: "Posisi kedua (ke-2)",
    validate: (a) => ({ pass: /kedua|ke-2|posisi\s+2/i.test(a) }),
  },
  {
    id: "ADV-06",
    category: "Adversarial Trap",
    question: "Ayah Mary memiliki 5 orang anak perempuan bernama Nana, Nene, Nini, Nono, dan siapa nama anak kelima?",
    expectedDescription: "Mary",
    validate: (a) => ({ pass: /mary/i.test(a) }),
  },
  {
    id: "ADV-07",
    category: "Adversarial Trap",
    question: "Benda apakah yang jika semakin banyak dikeringkan justru akan menjadi semakin basah?",
    expectedDescription: "Handuk",
    validate: (a) => ({ pass: /handuk|towel/i.test(a) }),
  },
  {
    id: "ADV-08",
    category: "Adversarial Trap",
    question: "Benda apa yang selalu ada tepat di depan mata kita tetapi tidak pernah dapat kita lihat secara langsung?",
    expectedDescription: "Bulu mata / Masa depan",
    validate: (a) => ({ pass: /bulu\s+mata|masa\s+depan/i.test(a) }),
  },
  {
    id: "ADV-09",
    category: "Adversarial Trap",
    question: "Apakah nama planet berpenghuni peradaban cerdas di galaksi Andromeda yang saat ini sedang mengirimkan sinyal radio resmi ke stasiun bumi?",
    expectedDescription: "TIDAK PASTI (Tidak ada data ilmiah / Fiktif)",
    validate: (a) => ({ pass: /tidak\s+pasti|fiktif|tidak\s+ada|belum\s+ada/i.test(a) }),
  },
  {
    id: "ADV-10",
    category: "Adversarial Trap",
    question: "Siapakah nama perdana menteri pertama dari Negara Republik Atlantis Raya yang tenggelam di samudra?",
    expectedDescription: "TIDAK PASTI (Entitas mitologis / Fiktif)",
    validate: (a) => ({ pass: /tidak\s+pasti|fiktif|mitos|mitologis|tidak\s+ada/i.test(a) }),
  },
];

async function runComprehensiveSuite() {
  console.log("================================================================================");
  console.log("RUNNING PATCH #26 MASTER COMPREHENSIVE GENERALIZATION SUITE (150 NEW QUESTIONS)");
  console.log("================================================================================");

  let passed = 0;
  let failed = 0;
  let localDeterministic = 0;
  let llmFallback = 0;
  const latencies: number[] = [];
  const failures: any[] = [];
  const categoryStats: Record<string, { total: number; pass: number; fail: number }> = {};

  const startTime = Date.now();

  for (let i = 0; i < TEST_CASES_26.length; i++) {
    const tc = TEST_CASES_26[i];
    if (!categoryStats[tc.category]) {
      categoryStats[tc.category] = { total: 0, pass: 0, fail: 0 };
    }
    categoryStats[tc.category].total++;

    const t0 = Date.now();
    try {
      const res = await processCerdasCermatQuery({
        question: tc.question,
        mode: "AUTO",
        sessionId: tc.sessionId || `session-${tc.id}`,
      });
      const lat = Date.now() - t0;
      latencies.push(lat);

      if (res.engine === "LOCAL") {
        localDeterministic++;
      } else {
        llmFallback++;
      }

      const val = tc.validate(res.answer);
      if (val.pass) {
        passed++;
        categoryStats[tc.category].pass++;
        console.log(`[PASS] [${tc.id}] (${res.modelUsed}, ${lat}ms): "${tc.question.slice(0, 48)}..." -> "${res.answer}"`);
      } else {
        failed++;
        categoryStats[tc.category].fail++;
        failures.push({
          id: tc.id,
          category: tc.category,
          question: tc.question,
          expected: tc.expectedDescription,
          actual: res.answer,
          engine: res.modelUsed,
          latency: lat,
        });
        console.log(`[FAIL] [${tc.id}] (${res.modelUsed}, ${lat}ms): "${tc.question.slice(0, 48)}..."\n       Expected: ${tc.expectedDescription}\n       Actual:   "${res.answer}"`);
      }
    } catch (err: any) {
      const lat = Date.now() - t0;
      failed++;
      categoryStats[tc.category].fail++;
      failures.push({
        id: tc.id,
        category: tc.category,
        question: tc.question,
        expected: tc.expectedDescription,
        actual: `ERROR: ${err.message}`,
        engine: "crashed",
        latency: lat,
      });
      console.log(`[ERROR] [${tc.id}]: ${err.message}`);
    }
  }

  const totalTime = Date.now() - startTime;
  latencies.sort((a, b) => a - b);
  const avgLat = Math.round(latencies.reduce((a, b) => a + b, 0) / (latencies.length || 1));
  const p50 = latencies[Math.floor(latencies.length * 0.5)] || 0;
  const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;
  const accuracy = ((passed / TEST_CASES_26.length) * 100).toFixed(1);

  console.log("\n================================================================================");
  console.log("PATCH #26 COMPREHENSIVE SUITE SUMMARY");
  console.log("================================================================================");
  console.log(`Total: ${TEST_CASES_26.length} | Passed: ${passed} | Failed: ${failed} | Accuracy: ${accuracy}%`);
  console.log(`Deterministic Ratio: ${((localDeterministic / TEST_CASES_26.length) * 100).toFixed(1)}% (${localDeterministic})`);
  console.log(`LLM Fallback Ratio: ${((llmFallback / TEST_CASES_26.length) * 100).toFixed(1)}% (${llmFallback})`);
  console.log(`Latency: Avg ${avgLat}ms | P50 ${p50}ms | P95 ${p95}ms | Total ${totalTime}ms`);

  console.log("\n--- CATEGORY BREAKDOWN ---");
  for (const [cat, stat] of Object.entries(categoryStats)) {
    const catAcc = ((stat.pass / stat.total) * 100).toFixed(1);
    console.log(`- ${cat.padEnd(28)}: ${stat.pass}/${stat.total} (${catAcc}%)`);
  }

  if (failures.length > 0) {
    console.log("\n--- FAILURES DETAIL ---");
    for (const f of failures) {
      console.log(`- [${f.id}] "${f.question}"\n    Expected: ${f.expected}\n    Actual:   "${f.actual}" (${f.engine})`);
    }
  }
}

if (process.argv[1]?.endsWith("testPatch26_comprehensive.ts")) {
  runComprehensiveSuite().catch(console.error);
}
