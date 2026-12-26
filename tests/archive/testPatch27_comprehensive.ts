/**
 * CERDAS CERMAT AI — SURGICAL PATCH #27 GENERALIZATION TEST SUITE
 * Location: server/testPatch27_comprehensive.ts
 *
 * 200 COMPLETELY NEW Unseen Questions across 10 Systematic Reasoning Dimensions:
 * A. Leaf Multi-Hop Reasoning (30)
 * B. Entity Resolution & Canonical Aliases (20)
 * C. Conversational Follow-Up & Semantic Graph (20)
 * D. Cross-Domain Multi-Disciplinary (25)
 * E. Semantic Attribute Disambiguation (20)
 * F. Negation & Ambiguity Hardening (20)
 * G. Temporal Reasoning & Arithmetic (15)
 * H. Formal Logic & Deduction (15)
 * I. Applied Mathematics & Word Problems (15)
 * J. Adversarial, Traps & Uncertainty (20)
 *
 * Total: 200 Questions
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { clearSessionContext } from "../../server/conversationContext";

interface TestCase {
  id: string;
  category: string;
  question: string;
  expectedPattern: RegExp;
  sessionId?: string;
  description: string;
}

export const PATCH27_TEST_SUITE: TestCase[] = [
  // ============================================================================
  // CATEGORY A: LEAF MULTI-HOP REASONING (30 questions)
  // Ensures traversal continues until targetType contract is satisfied
  // ============================================================================
  {
    id: "LEAF-01",
    category: "Leaf Multi-Hop",
    question: "Negara tempat Colosseum berada berbatasan dengan negara terkecil di dunia. Ibu kotanya apa?",
    expectedPattern: /vatikan/i,
    description: "Colosseum -> Italia -> Vatikan -> Vatikan (CITY/CAPITAL)",
  },
  {
    id: "LEAF-02",
    category: "Leaf Multi-Hop",
    question: "Planet yang memiliki satelit terbesar di seluruh tata surya adalah?",
    expectedPattern: /(?:jupiter|yupiter)/i,
    description: "Largest satellite (Ganymede) -> Parent planet (Jupiter)",
  },
  {
    id: "LEAF-03",
    category: "Leaf Multi-Hop",
    question: "Satelit terbesar yang mengorbit planet Neptunus adalah?",
    expectedPattern: /triton/i,
    description: "Neptunus -> Largest satellite (Triton)",
  },
  {
    id: "LEAF-04",
    category: "Leaf Multi-Hop",
    question: "Kaisar pertama dari negara tempat Menara Eiffel berdiri adalah?",
    expectedPattern: /napoleon/i,
    description: "Menara Eiffel -> Prancis -> Kaisar pertama (Napoleon Bonaparte)",
  },
  {
    id: "LEAF-05",
    category: "Leaf Multi-Hop",
    question: "Ibu kota negara yang dipimpin oleh George Washington saat pertama merdeka adalah?",
    expectedPattern: /(?:washington|philadelphia|new\s+york)/i,
    description: "George Washington -> Amerika Serikat -> Capital (Washington D.C.)",
  },
  {
    id: "LEAF-06",
    category: "Leaf Multi-Hop",
    question: "Negara yang berbatasan darat langsung dengan Indonesia di Pulau Kalimantan ibu kotanya adalah?",
    expectedPattern: /(?:kuala\s+lumpur|putrajaya)/i,
    description: "Indonesia -> Neighbor in Borneo (Malaysia) -> Capital (Kuala Lumpur)",
  },
  {
    id: "LEAF-07",
    category: "Leaf Multi-Hop",
    question: "Negara yang ibu kotanya Paris menggunakan mata uang resmi apa?",
    expectedPattern: /euro/i,
    description: "Paris -> Prancis -> Currency (Euro)",
  },
  {
    id: "LEAF-08",
    category: "Leaf Multi-Hop",
    question: "Sungai terpanjang di benua tempat Piramida Giza berada adalah?",
    expectedPattern: /(?:nil|nile)/i,
    description: "Piramida Giza -> Mesir / Afrika -> Longest river (Sungai Nil)",
  },
  {
    id: "LEAF-09",
    category: "Leaf Multi-Hop",
    question: "Satelit terbesar dari planet tempat Olympus Mons berada adalah?",
    expectedPattern: /phobos/i,
    description: "Olympus Mons -> Mars -> Satelit terbesar (Phobos)",
  },
  {
    id: "LEAF-10",
    category: "Leaf Multi-Hop",
    question: "Mata uang negara lokasi monumen Taj Mahal berdiri bernama?",
    expectedPattern: /rupee/i,
    description: "Taj Mahal -> India -> Currency (Rupee)",
  },
  {
    id: "LEAF-11",
    category: "Leaf Multi-Hop",
    question: "Benua tempat berdirinya gedung Big Ben adalah?",
    expectedPattern: /eropa/i,
    description: "Big Ben -> Inggris -> Continent (Eropa)",
  },
  {
    id: "LEAF-12",
    category: "Leaf Multi-Hop",
    question: "Bahasa resmi dari negara pemilik Patung Liberty adalah?",
    expectedPattern: /inggris/i,
    description: "Patung Liberty -> Amerika Serikat -> Language (Inggris)",
  },
  {
    id: "LEAF-13",
    category: "Leaf Multi-Hop",
    question: "Benua dari negara asal hewan purba Komodo adalah?",
    expectedPattern: /asia/i,
    description: "Komodo -> Indonesia -> Continent (Asia)",
  },
  {
    id: "LEAF-14",
    category: "Leaf Multi-Hop",
    question: "Ibu kota negara tempat Danau Titicaca berada adalah?",
    expectedPattern: /(?:lima|la\s+paz)/i,
    description: "Danau Titicaca -> Peru / Bolivia -> Capital (Lima / La Paz)",
  },
  {
    id: "LEAF-15",
    category: "Leaf Multi-Hop",
    question: "Agama utama yang diwakili oleh relief Candi Borobudur adalah?",
    expectedPattern: /buddha/i,
    description: "Candi Borobudur -> Religion (Buddha)",
  },
  {
    id: "LEAF-16",
    category: "Leaf Multi-Hop",
    question: "Trimurti dewa yang dipuja di kompleks Candi Prambanan berasal dari agama apa?",
    expectedPattern: /hindu/i,
    description: "Candi Prambanan -> Religion (Hindu)",
  },
  {
    id: "LEAF-17",
    category: "Leaf Multi-Hop",
    question: "Organisasi internasional yang menaungi IMF dan bermarkas di New York adalah?",
    expectedPattern: /(?:pbb|perserikatan\s+bangsa|united\s+nations)/i,
    description: "IMF -> Parent Organization (PBB)",
  },
  {
    id: "LEAF-18",
    category: "Leaf Multi-Hop",
    question: "Tokoh yang mendirikan Kerajaan Singasari setelah mengalahkan Tunggul Ametung bernama?",
    expectedPattern: /ken\s+arok/i,
    description: "Tunggul Ametung -> Ken Arok (Founder Singasari)",
  },
  {
    id: "LEAF-19",
    category: "Leaf Multi-Hop",
    question: "Kerajaan maritim besar di Nusantara yang merupakan penerus Kerajaan Singasari adalah?",
    expectedPattern: /majapahit/i,
    description: "Singasari -> Successor (Majapahit)",
  },
  {
    id: "LEAF-20",
    category: "Leaf Multi-Hop",
    question: "Unsur logam utama penyusun rangka Menara Eiffel memiliki lambang kimia apa?",
    expectedPattern: /fe|besi/i,
    description: "Menara Eiffel -> Material (Fe / Besi)",
  },
  {
    id: "LEAF-21",
    category: "Leaf Multi-Hop",
    question: "Satelit alami raksasa Titan mengitari planet apa di tata surya?",
    expectedPattern: /saturnus/i,
    description: "Titan -> Orbits (Saturnus)",
  },
  {
    id: "LEAF-22",
    category: "Leaf Multi-Hop",
    question: "Ibu kota negara tempat markas raksasa teknologi Samsung berada adalah?",
    expectedPattern: /seoul/i,
    description: "Samsung -> Korea Selatan -> Capital (Seoul)",
  },
  {
    id: "LEAF-23",
    category: "Leaf Multi-Hop",
    question: "Mata uang negara markas klub sepak bola Real Madrid bernama?",
    expectedPattern: /euro/i,
    description: "Real Madrid -> Spanyol -> Currency (Euro)",
  },
  {
    id: "LEAF-24",
    category: "Leaf Multi-Hop",
    question: "Negara tempat lahir Nelson Mandela menggunakan mata uang apa?",
    expectedPattern: /rand/i,
    description: "Nelson Mandela -> Afrika Selatan -> Currency (Rand)",
  },
  {
    id: "LEAF-25",
    category: "Leaf Multi-Hop",
    question: "Ibu kota negara tempat sungai terpanjang di Eropa (Sungai Volga) mengalir adalah?",
    expectedPattern: /(?:moskow|moscow|moskwa)/i,
    description: "Sungai Volga -> Rusia -> Capital (Moskow)",
  },
  {
    id: "LEAF-26",
    category: "Leaf Multi-Hop",
    question: "Antibiotik pertama yang ditemukan oleh Alexander Fleming bernama apa?",
    expectedPattern: /penisilin|penicillin/i,
    description: "Alexander Fleming -> Invention (Penisilin)",
  },
  {
    id: "LEAF-27",
    category: "Leaf Multi-Hop",
    question: "Negara pemilik kota kuno Petra yang dipahat di batu cadas beribu kota di mana?",
    expectedPattern: /amman/i,
    description: "Petra -> Yordania -> Capital (Amman)",
  },
  {
    id: "LEAF-28",
    category: "Leaf Multi-Hop",
    question: "Benua tempat monumen kuno Machu Picchu berada adalah?",
    expectedPattern: /amerika\s+selatan/i,
    description: "Machu Picchu -> Peru -> Continent (Amerika Selatan)",
  },
  {
    id: "LEAF-29",
    category: "Leaf Multi-Hop",
    question: "Ibu kota negara yang memiliki cagar alam Gunung Kilimanjaro adalah?",
    expectedPattern: /dodoma/i,
    description: "Gunung Kilimanjaro -> Tanzania -> Capital (Dodoma)",
  },
  {
    id: "LEAF-30",
    category: "Leaf Multi-Hop",
    question: "Provinsi di Indonesia tempat beradanya Danau Toba yang terbentuk dari letusan supervolcano adalah?",
    expectedPattern: /sumatera\s+utara/i,
    description: "Danau Toba -> Province (Sumatera Utara)",
  },

  // ============================================================================
  // CATEGORY B: ENTITY RESOLUTION & CANONICAL ALIASES (20 questions)
  // Cross-lingual canonicalization and orthographic alias resolution
  // ============================================================================
  {
    id: "ENT-01",
    category: "Entity Resolution",
    question: "Kota Moscow merupakan pusat pemerintahan negara apa?",
    expectedPattern: /(?:rusia|russia)/i,
    description: "Moscow orthography -> Rusia",
  },
  {
    id: "ENT-02",
    category: "Entity Resolution",
    question: "Negara Deutschland beribu kota di mana?",
    expectedPattern: /berlin/i,
    description: "Deutschland alias -> Berlin",
  },
  {
    id: "ENT-03",
    category: "Entity Resolution",
    question: "Piramida Giza berada di negara Egypt. Apa nama ibu kotanya?",
    expectedPattern: /(?:kairo|cairo)/i,
    description: "Egypt alias -> Kairo",
  },
  {
    id: "ENT-04",
    category: "Entity Resolution",
    question: "United Kingdom memakai mata uang apa?",
    expectedPattern: /pound/i,
    description: "United Kingdom alias -> Pound Sterling",
  },
  {
    id: "ENT-05",
    category: "Entity Resolution",
    question: "Kota Moskwa terletak di benua apa?",
    expectedPattern: /eropa/i,
    description: "Moskwa orthography -> Eropa",
  },
  {
    id: "ENT-06",
    category: "Entity Resolution",
    question: "Apa ibu kota dari United States of America?",
    expectedPattern: /washington/i,
    description: "United States of America alias -> Washington D.C.",
  },
  {
    id: "ENT-07",
    category: "Entity Resolution",
    question: "Planet Yupiter mempunyai satelit alam terbesar bernama apa?",
    expectedPattern: /ganymede/i,
    description: "Yupiter orthography -> Ganymede",
  },
  {
    id: "ENT-08",
    category: "Entity Resolution",
    question: "Apa nama satelit alam milik planet Bumi?",
    expectedPattern: /(?:bulan|the\s+moon|luna)/i,
    description: "Bumi satellite -> Bulan",
  },
  {
    id: "ENT-09",
    category: "Entity Resolution",
    question: "Negara Nippon beribu kota di kota mana?",
    expectedPattern: /tokyo/i,
    description: "Nippon alias -> Tokyo",
  },
  {
    id: "ENT-10",
    category: "Entity Resolution",
    question: "Kota Roma adalah ibu kota resmi dari Republik Italia, betul atau salah?",
    expectedPattern: /benar|betul|ya/i,
    description: "Roma capital of Italia -> Benar",
  },
  {
    id: "ENT-11",
    category: "Entity Resolution",
    question: "Danau Baikal yang merupakan danau terdalam di dunia terletak di negara mana?",
    expectedPattern: /(?:rusia|russia)/i,
    description: "Danau Baikal -> Rusia",
  },
  {
    id: "ENT-12",
    category: "Entity Resolution",
    question: "Sungai Nile mengalir melintasi benua apa?",
    expectedPattern: /afrika/i,
    description: "Nile orthography -> Afrika",
  },
  {
    id: "ENT-13",
    category: "Entity Resolution",
    question: "Mahapatih Gajah Mada terkenal dengan sumpah apa pada era Majapahit?",
    expectedPattern: /palapa/i,
    description: "Gajah Mada -> Sumpah Palapa",
  },
  {
    id: "ENT-14",
    category: "Entity Resolution",
    question: "Siapa proklamator kemerdekaan Republik Indonesia bersama Bung Hatta?",
    expectedPattern: /(?:soekarno|sukarno)/i,
    description: "Proklamator RI -> Ir. Soekarno",
  },
  {
    id: "ENT-15",
    category: "Entity Resolution",
    question: "Badan dunia PBB memiliki kantor pusat utama di kota mana?",
    expectedPattern: /new\s+york/i,
    description: "PBB headquarters -> New York",
  },
  {
    id: "ENT-16",
    category: "Entity Resolution",
    question: "Kota Ciudad de Mexico adalah nama lain dari kota apa?",
    expectedPattern: /mexico\s+city|kota\s+meksiko/i,
    description: "Ciudad de Mexico alias -> Mexico City",
  },
  {
    id: "ENT-17",
    category: "Entity Resolution",
    question: "Danau Toba berada di pulau apa di Indonesia?",
    expectedPattern: /sumatera|sumatra/i,
    description: "Danau Toba island -> Sumatera",
  },
  {
    id: "ENT-18",
    category: "Entity Resolution",
    question: "Gunung Sagarmatha adalah nama lokal Nepal untuk gunung apa?",
    expectedPattern: /everest/i,
    description: "Sagarmatha alias -> Gunung Everest",
  },
  {
    id: "ENT-19",
    category: "Entity Resolution",
    question: "Kota Palangka Raya adalah ibu kota dari provinsi apa?",
    expectedPattern: /kalimantan\s+tengah/i,
    description: "Palangka Raya -> Kalimantan Tengah",
  },
  {
    id: "ENT-20",
    category: "Entity Resolution",
    question: "Negara Brasil di benua Amerika Selatan beribu kota di mana?",
    expectedPattern: /brasilia/i,
    description: "Brasil capital -> Brasilia",
  },

  // ============================================================================
  // CATEGORY C: CONVERSATIONAL FOLLOW-UP & SEMANTIC GRAPH (20 questions)
  // Multi-turn context preservation and pronoun/demonstrative coreference
  // ============================================================================
  {
    id: "CONV-01",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-napoleon",
    question: "Siapa itu Napoleon Bonaparte?",
    expectedPattern: /(?:kaisar|pemimpin|tokoh|jenderal|prancis)/i,
    description: "Turn 1: Introduce Napoleon",
  },
  {
    id: "CONV-02",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-napoleon",
    question: "Dia memimpin negara apa?",
    expectedPattern: /prancis|perancis/i,
    description: "Turn 2: 'Dia' resolves to Napoleon -> Prancis",
  },
  {
    id: "CONV-03",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-napoleon",
    question: "Mata uangnya apa?",
    expectedPattern: /euro/i,
    description: "Turn 3: 'Mata uangnya' resolves to Prancis -> Euro",
  },
  {
    id: "CONV-04",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-napoleon",
    question: "Negara itu ibu kotanya apa?",
    expectedPattern: /paris/i,
    description: "Turn 4: 'Negara itu' resolves to Prancis -> Paris",
  },
  {
    id: "CONV-05",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-napoleon",
    question: "Siapa presiden pertama Amerika Serikat?",
    expectedPattern: /george\s+washington/i,
    description: "Turn 5: Explicit entity priority overrides active Prancis context",
  },
  {
    id: "CONV-06",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-eiffel",
    question: "Di mana Menara Eiffel berada?",
    expectedPattern: /paris|prancis/i,
    description: "Turn 1: Introduce Eiffel Tower",
  },
  {
    id: "CONV-07",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-eiffel",
    question: "Kota tersebut terletak di benua apa?",
    expectedPattern: /eropa/i,
    description: "Turn 2: 'Kota tersebut' resolves to Paris -> Eropa",
  },
  {
    id: "CONV-08",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-eiffel",
    question: "Bahasanya apa?",
    expectedPattern: /prancis|perancis/i,
    description: "Turn 3: 'Bahasanya apa' resolves to Prancis -> Bahasa Prancis",
  },
  {
    id: "CONV-09",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-kenarok",
    question: "Siapa pendiri Kerajaan Singasari?",
    expectedPattern: /ken\s+arok/i,
    description: "Turn 1: Introduce Ken Arok",
  },
  {
    id: "CONV-10",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-kenarok",
    question: "Siapakah istrinya?",
    expectedPattern: /ken\s+dedes/i,
    description: "Turn 2: 'Istrinya' resolves to Ken Dedes",
  },
  {
    id: "CONV-11",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-kenarok",
    question: "Kerajaan yang didirikannya itu berada di pulau apa?",
    expectedPattern: /jawa/i,
    description: "Turn 3: 'Kerajaan yang didirikannya' resolves to Singasari -> Jawa",
  },
  {
    id: "CONV-12",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-fleming",
    question: "Siapa penemu obat penisilin?",
    expectedPattern: /alexander\s+fleming/i,
    description: "Turn 1: Introduce Alexander Fleming",
  },
  {
    id: "CONV-13",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-fleming",
    question: "Penemuannya tersebut termasuk ke dalam golongan obat apa?",
    expectedPattern: /antibiotik/i,
    description: "Turn 2: 'Penemuannya' resolves to Penisilin -> Antibiotik",
  },
  {
    id: "CONV-14",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-colosseum",
    question: "Di kota mana monumen Colosseum berdiri?",
    expectedPattern: /roma|rome/i,
    description: "Turn 1: Colosseum -> Roma",
  },
  {
    id: "CONV-15",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-colosseum",
    question: "Tempat itu adalah ibu kota negara apa?",
    expectedPattern: /italia|italy/i,
    description: "Turn 2: 'Tempat itu' resolves to Roma -> Italia",
  },
  {
    id: "CONV-16",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-colosseum",
    question: "Mata uangnya apa?",
    expectedPattern: /euro/i,
    description: "Turn 3: 'Mata uangnya' resolves to Italia -> Euro",
  },
  {
    id: "CONV-17",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-mandela",
    question: "Siapakah Nelson Mandela?",
    expectedPattern: /(?:presiden|pejuang|tokoh|afrika\s+selatan)/i,
    description: "Turn 1: Introduce Nelson Mandela",
  },
  {
    id: "CONV-18",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-mandela",
    question: "Beliau pernah memimpin negara apa?",
    expectedPattern: /afrika\s+selatan/i,
    description: "Turn 2: 'Beliau' resolves to Mandela -> Afrika Selatan",
  },
  {
    id: "CONV-19",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-mandela",
    question: "Ibu kota administratif negara tersebut adalah apa?",
    expectedPattern: /pretoria/i,
    description: "Turn 3: 'Negara tersebut' resolves to Afrika Selatan -> Pretoria",
  },
  {
    id: "CONV-20",
    category: "Conversational Follow-Up",
    sessionId: "conv-session-mandela",
    question: "Siapa penemu bola lampu pijar praktis?",
    expectedPattern: /(?:thomas\s+alva\s+edison|edison)/i,
    description: "Turn 4: New explicit query overrides active session entity",
  },

  // ============================================================================
  // CATEGORY D: CROSS-DOMAIN REASONING (25 questions)
  // Cross-disciplinary integration (Biology+Math, History+Geo, Physics+Geo)
  // ============================================================================
  {
    id: "CROSS-01",
    category: "Cross-Domain Reasoning",
    question: "Di sebuah kandang terdapat 6 ekor sapi dan 10 ekor bebek. Berapa total seluruh kaki hewan tersebut?",
    expectedPattern: /44\s*kaki|44/i,
    description: "6*4 + 10*2 = 44 kaki",
  },
  {
    id: "CROSS-02",
    category: "Cross-Domain Reasoning",
    question: "Seorang peternak memiliki 3 ekor kuda, 4 ekor ayam, dan 2 ekor laba-laba. Berapa jumlah kaki seluruh hewan itu?",
    expectedPattern: /36\s*kaki|36/i,
    description: "3*4 + 4*2 + 2*8 = 12 + 8 + 16 = 36 kaki",
  },
  {
    id: "CROSS-03",
    category: "Cross-Domain Reasoning",
    question: "Berapa total kaki dari 5 ekor kambing dan 8 ekor merpati?",
    expectedPattern: /36\s*kaki|36/i,
    description: "5*4 + 8*2 = 36 kaki",
  },
  {
    id: "CROSS-04",
    category: "Cross-Domain Reasoning",
    question: "Ada 2 ekor laba-laba dan 3 ekor semut di taman. Berapakah total kaki mereka?",
    expectedPattern: /34\s*kaki|34/i,
    description: "2*8 + 3*6 = 16 + 18 = 34 kaki",
  },
  {
    id: "CROSS-05",
    category: "Cross-Domain Reasoning",
    question: "Candi Borobudur dibangun pada abad ke-9, sedangkan Menara Eiffel selesai tahun 1889. Mana yang dibangun lebih awal?",
    expectedPattern: /borobudur/i,
    description: "Borobudur (abad 9) vs Eiffel (1889)",
  },
  {
    id: "CROSS-06",
    category: "Cross-Domain Reasoning",
    question: "Antara Candi Prambanan dan Patung Liberty, monumen mana yang dibangun lebih dulu?",
    expectedPattern: /prambanan/i,
    description: "Prambanan (abad 9) vs Liberty (1886)",
  },
  {
    id: "CROSS-07",
    category: "Cross-Domain Reasoning",
    question: "Antara Taj Mahal dan Menara Eiffel, bangunan mana yang dibangun lebih dahulu?",
    expectedPattern: /taj\s+mahal/i,
    description: "Taj Mahal (1653) vs Eiffel (1889)",
  },
  {
    id: "CROSS-08",
    category: "Cross-Domain Reasoning",
    question: "Jika kamu menukar 10 lembar uang 50.000 rupiah dengan uang 10.000 rupiah, berapa lembar yang diperoleh?",
    expectedPattern: /50\s*lembar|50/i,
    description: "(10 * 50000) / 10000 = 50 lembar",
  },
  {
    id: "CROSS-09",
    category: "Cross-Domain Reasoning",
    question: "Jika sebuah mobil melaju konstan 80 km/jam selama 2,5 jam, berapa kilometer jarak yang ditempuh?",
    expectedPattern: /200\s*km|200/i,
    description: "80 * 2.5 = 200 km",
  },
  {
    id: "CROSS-10",
    category: "Cross-Domain Reasoning",
    question: "Berapa detik dalam waktu 1 jam 15 menit?",
    expectedPattern: /4\.?500\s*detik|4500/i,
    description: "75 menit * 60 = 4500 detik",
  },
  {
    id: "CROSS-11",
    category: "Cross-Domain Reasoning",
    question: "Budi membeli barang seharga Rp 200.000 dengan diskon 25%. Berapa rupiah yang harus ia bayar?",
    expectedPattern: /150\.?000/i,
    description: "200000 * 0.75 = 150000",
  },
  {
    id: "CROSS-12",
    category: "Cross-Domain Reasoning",
    question: "Sebuah toko memberi potongan harga 20% untuk jaket seharga 300.000 rupiah. Berapakah harga akhirnya?",
    expectedPattern: /240\.?000/i,
    description: "300000 * 0.8 = 240000",
  },
  {
    id: "CROSS-13",
    category: "Cross-Domain Reasoning",
    question: "Berapa keliling lingkaran yang memiliki diameter 14 cm jika pi adalah 22/7?",
    expectedPattern: /44\s*cm|44/i,
    description: "pi * d = (22/7)*14 = 44 cm",
  },
  {
    id: "CROSS-14",
    category: "Cross-Domain Reasoning",
    question: "Berapa luas persegi yang memiliki panjang sisi 12 cm?",
    expectedPattern: /144\s*cm|144/i,
    description: "12 * 12 = 144",
  },
  {
    id: "CROSS-15",
    category: "Cross-Domain Reasoning",
    question: "Berapakah hasil dari 15 dikalikan 8 lalu dikurangi 35?",
    expectedPattern: /85/i,
    description: "15*8 - 35 = 120 - 35 = 85",
  },
  {
    id: "CROSS-16",
    category: "Cross-Domain Reasoning",
    question: "Sebuah tali sepanjang 5 meter dipotong masing-masing 50 cm. Berapa potong tali yang dihasilkan?",
    expectedPattern: /10\s*potong|10/i,
    description: "500 cm / 50 cm = 10",
  },
  {
    id: "CROSS-17",
    category: "Cross-Domain Reasoning",
    question: "Siti memiliki 4 kardus, masing-masing berisi 12 kaleng soda. Berapa total kaleng soda yang dimiliki Siti?",
    expectedPattern: /48\s*kaleng|48/i,
    description: "4 * 12 = 48",
  },
  {
    id: "CROSS-18",
    category: "Cross-Domain Reasoning",
    question: "Jika air membeku pada suhu 0 derajat Celsius, pada skala Fahrenheit angka berapakah itu?",
    expectedPattern: /32/i,
    description: "0 C = 32 F",
  },
  {
    id: "CROSS-19",
    category: "Cross-Domain Reasoning",
    question: "Titik didih air pada tekanan 1 atmosfer adalah berapa derajat Celsius?",
    expectedPattern: /100/i,
    description: "100 C",
  },
  {
    id: "CROSS-20",
    category: "Cross-Domain Reasoning",
    question: "Berapakah bilangan prima yang terletak di antara angka 20 dan 25?",
    expectedPattern: /23/i,
    description: "Prime between 20 and 25 is 23",
  },
  {
    id: "CROSS-21",
    category: "Cross-Domain Reasoning",
    question: "Berapa banyak rusuk yang dimiliki oleh sebuah kubus?",
    expectedPattern: /12/i,
    description: "Kubus has 12 rusuk",
  },
  {
    id: "CROSS-22",
    category: "Cross-Domain Reasoning",
    question: "Berapa banyak titik sudut yang dimiliki oleh sebuah balok?",
    expectedPattern: /8/i,
    description: "Balok has 8 titik sudut",
  },
  {
    id: "CROSS-23",
    category: "Cross-Domain Reasoning",
    question: "Simbol kimia Au dalam tabel periodik melambangkan unsur apa?",
    expectedPattern: /emas|gold/i,
    description: "Au = Emas",
  },
  {
    id: "CROSS-24",
    category: "Cross-Domain Reasoning",
    question: "Simbol kimia Ag melambangkan unsur apa?",
    expectedPattern: /perak|silver/i,
    description: "Ag = Perak",
  },
  {
    id: "CROSS-25",
    category: "Cross-Domain Reasoning",
    question: "Gas utama yang dihasilkan dari proses fotosintesis tumbuhan hijau adalah gas apa?",
    expectedPattern: /oksigen|o2/i,
    description: "Fotosintesis -> Oksigen",
  },

  // ============================================================================
  // CATEGORY E: SEMANTIC ATTRIBUTE DISAMBIGUATION (20 questions)
  // SPEED vs HEIGHT vs ELEVATION vs AREA vs LENGTH disambiguation
  // ============================================================================
  {
    id: "ATTR-01",
    category: "Attribute Disambiguation",
    question: "Hewan darat yang memiliki kecepatan paling tinggi di dunia adalah?",
    expectedPattern: /cheetah|citah/i,
    description: "kecepatan paling tinggi -> SPEED=MAX (Cheetah)",
  },
  {
    id: "ATTR-02",
    category: "Attribute Disambiguation",
    question: "Hewan darat yang memiliki postur paling tinggi di dunia adalah?",
    expectedPattern: /jerapah/i,
    description: "postur paling tinggi -> HEIGHT=MAX (Jerapah)",
  },
  {
    id: "ATTR-03",
    category: "Attribute Disambiguation",
    question: "Gunung dengan puncak paling tinggi di muka bumi adalah?",
    expectedPattern: /everest/i,
    description: "gunung puncak paling tinggi -> ELEVATION=MAX (Gunung Everest)",
  },
  {
    id: "ATTR-04",
    category: "Attribute Disambiguation",
    question: "Gunung tertinggi di planet Mars dan seluruh tata surya bernama?",
    expectedPattern: /olympus\s+mons/i,
    description: "gunung tertinggi di planet Mars -> ELEVATION=MAX (Olympus Mons)",
  },
  {
    id: "ATTR-05",
    category: "Attribute Disambiguation",
    question: "Sungai dengan aliran air terpanjang di benua Afrika adalah?",
    expectedPattern: /(?:nil|nile)/i,
    description: "sungai terpanjang -> LENGTH=MAX (Sungai Nil)",
  },
  {
    id: "ATTR-06",
    category: "Attribute Disambiguation",
    question: "Sungai terpanjang di benua Eropa yang bermuara di Laut Kaspia adalah?",
    expectedPattern: /volga/i,
    description: "sungai terpanjang di Eropa -> LENGTH=MAX (Sungai Volga)",
  },
  {
    id: "ATTR-07",
    category: "Attribute Disambiguation",
    question: "Negara berdaulat dengan luas wilayah daratan terbesar di dunia adalah?",
    expectedPattern: /(?:rusia|russia)/i,
    description: "negara luas wilayah terbesar -> AREA=MAX (Rusia)",
  },
  {
    id: "ATTR-08",
    category: "Attribute Disambiguation",
    question: "Negara dengan luas wilayah terkecil di seluruh dunia adalah?",
    expectedPattern: /vatikan/i,
    description: "negara luas wilayah terkecil -> AREA=MIN (Vatikan)",
  },
  {
    id: "ATTR-09",
    category: "Attribute Disambiguation",
    question: "Planet yang memiliki jarak paling dekat ke matahari di tata surya adalah?",
    expectedPattern: /merkurius|mercury/i,
    description: "jarak paling dekat ke matahari -> DISTANCE_SUN=MIN (Merkurius)",
  },
  {
    id: "ATTR-10",
    category: "Attribute Disambiguation",
    question: "Planet yang memiliki jarak paling jauh dari matahari dalam 8 planet utama adalah?",
    expectedPattern: /neptunus|neptune/i,
    description: "jarak paling jauh dari matahari -> DISTANCE_SUN=MAX (Neptunus)",
  },
  {
    id: "ATTR-11",
    category: "Attribute Disambiguation",
    question: "Mana yang lebih tinggi antara Gunung Everest dan Gunung Fuji?",
    expectedPattern: /everest/i,
    description: "Everest (8848m) vs Fuji (3776m)",
  },
  {
    id: "ATTR-12",
    category: "Attribute Disambiguation",
    question: "Mana yang lebih panjang antara Sungai Nil dan Sungai Volga?",
    expectedPattern: /(?:nil|nile)/i,
    description: "Sungai Nil (6650km) vs Volga (3530km)",
  },
  {
    id: "ATTR-13",
    category: "Attribute Disambiguation",
    question: "Mana yang lebih luas wilayahnya antara Rusia dan Jerman?",
    expectedPattern: /(?:rusia|russia)/i,
    description: "Rusia vs Jerman",
  },
  {
    id: "ATTR-14",
    category: "Attribute Disambiguation",
    question: "Mana yang berukuran lebih besar antara planet Jupiter dan Mars?",
    expectedPattern: /(?:jupiter|yupiter)/i,
    description: "Jupiter vs Mars",
  },
  {
    id: "ATTR-15",
    category: "Attribute Disambiguation",
    question: "Mana yang letaknya lebih dekat ke matahari antara Bumi dan Venus?",
    expectedPattern: /venus/i,
    description: "Venus (0.72 AU) vs Bumi (1.0 AU)",
  },
  {
    id: "ATTR-16",
    category: "Attribute Disambiguation",
    question: "Mamalia laut dengan ukuran tubuh paling besar di dunia adalah?",
    expectedPattern: /paus\s+biru/i,
    description: "mamalia terbesar -> MASS/SIZE=MAX (Paus Biru)",
  },
  {
    id: "ATTR-17",
    category: "Attribute Disambiguation",
    question: "Burung terbesar di dunia yang tidak bisa terbang adalah?",
    expectedPattern: /burung\s+unta|unta|ostrich/i,
    description: "burung terbesar -> Burung Unta",
  },
  {
    id: "ATTR-18",
    category: "Attribute Disambiguation",
    question: "Unsur kimia paling melimpah di alam semesta secara keseluruhan adalah?",
    expectedPattern: /hidrogen/i,
    description: "unsur paling melimpah di alam semesta -> Hidrogen",
  },
  {
    id: "ATTR-19",
    category: "Attribute Disambiguation",
    question: "Gas yang memiliki persentase terbesar dalam atmosfer bumi adalah?",
    expectedPattern: /nitrogen/i,
    description: "gas terbesar di atmosfer -> Nitrogen (~78%)",
  },
  {
    id: "ATTR-20",
    category: "Attribute Disambiguation",
    question: "Benua dengan jumlah penduduk terbanyak di dunia adalah?",
    expectedPattern: /asia/i,
    description: "benua penduduk terbanyak -> POPULATION=MAX (Asia)",
  },

  // ============================================================================
  // CATEGORY F: NEGATION & AMBIGUITY HARDENING (20 questions)
  // Preserving negative polarity and detecting genuine epistemic uncertainty
  // ============================================================================
  {
    id: "NEG-01",
    category: "Negation & Ambiguity",
    question: "Dari pilihan berikut: A. Kucing B. Anjing C. Buaya D. Sapi, mana yang BUKAN mamalia?",
    expectedPattern: /buaya/i,
    description: "Pilihan yang bukan mamalia -> Buaya",
  },
  {
    id: "NEG-02",
    category: "Negation & Ambiguity",
    question: "Berikut ini yang tidak termasuk negara di benua Asia adalah: A. Jepang B. Prancis C. India D. Indonesia",
    expectedPattern: /prancis|perancis/i,
    description: "Bukan negara Asia -> Prancis",
  },
  {
    id: "NEG-03",
    category: "Negation & Ambiguity",
    question: "Siapa pemenang medali emas olimpiade maraton tahun 2052?",
    expectedPattern: /tidak\s+pasti|belum\s+diketahui|belum\s+terjadi/i,
    description: "Future event -> TIDAK PASTI",
  },
  {
    id: "NEG-04",
    category: "Negation & Ambiguity",
    question: "Berapa suhu persis di pusat kota Atlantis saat jam 12 siang hari ini?",
    expectedPattern: /tidak\s+pasti|fiktif|mitos|tidak\s+ada/i,
    description: "Fictional city -> TIDAK PASTI",
  },
  {
    id: "NEG-05",
    category: "Negation & Ambiguity",
    question: "Siapa raja pertama yang berkuasa di planet Mars?",
    expectedPattern: /tidak\s+pasti|tidak\s+ada|fiktif/i,
    description: "Non-existent throne -> TIDAK PASTI",
  },
  {
    id: "NEG-06",
    category: "Negation & Ambiguity",
    question: "Berapa tetes air persis yang mengalir di Sungai Amazon pada detik ini?",
    expectedPattern: /tidak\s+pasti|mustahil|tidak\s+dapat/i,
    description: "Unknowable metric -> TIDAK PASTI",
  },
  {
    id: "NEG-07",
    category: "Negation & Ambiguity",
    question: "Apa merek pasta gigi yang dipakai Aristoteles saat masih berusia 10 tahun?",
    expectedPattern: /tidak\s+pasti|tidak\s+ada|belum\s+ada/i,
    description: "Anachronistic unrecorded -> TIDAK PASTI",
  },
  {
    id: "NEG-08",
    category: "Negation & Ambiguity",
    question: "Berapa nilai tukar resmi mata uang Wakanda terhadap Rupiah saat ini?",
    expectedPattern: /tidak\s+pasti|fiktif|tidak\s+ada/i,
    description: "Fictional currency -> TIDAK PASTI",
  },
  {
    id: "NEG-09",
    category: "Negation & Ambiguity",
    question: "Berikut yang bukan merupakan planet berbatu (terestrial) adalah: A. Merkurius B. Venus C. Jupiter D. Mars",
    expectedPattern: /jupiter|yupiter/i,
    description: "Bukan planet terestrial -> Jupiter",
  },
  {
    id: "NEG-10",
    category: "Negation & Ambiguity",
    question: "Berikut yang bukan merupakan satelit alami dari planet manapun di tata surya adalah: A. Bulan B. Titan C. Polaris D. Ganymede",
    expectedPattern: /polaris/i,
    description: "Bukan satelit (bintang) -> Polaris",
  },
  {
    id: "NEG-11",
    category: "Negation & Ambiguity",
    question: "Mana yang tidak termasuk organ pernapasan pada manusia: A. Hidung B. Lambung C. Paru-paru D. Trakea",
    expectedPattern: /lambung/i,
    description: "Bukan organ pernapasan -> Lambung",
  },
  {
    id: "NEG-12",
    category: "Negation & Ambiguity",
    question: "Di antara tokoh berikut, siapa yang tidak ikut menandatangani naskah Proklamasi Indonesia: Ir. Soekarno, Moh. Hatta, atau Sayuti Melik?",
    expectedPattern: /sayuti\s+melik/i,
    description: "Tidak ikut menandatangani teks proklamasi -> Sayuti Melik (pengetik)",
  },
  {
    id: "NEG-13",
    category: "Negation & Ambiguity",
    question: "Siapakah nama presiden terpilih Amerika Serikat pada pemilu tahun 2096?",
    expectedPattern: /tidak\s+pasti|belum\s+terjadi|belum\s+diketahui/i,
    description: "Future president -> TIDAK PASTI",
  },
  {
    id: "NEG-14",
    category: "Negation & Ambiguity",
    question: "Berapa berat tepat satu keping batu meteorit yang akan jatuh ke bumi tahun 2070?",
    expectedPattern: /tidak\s+pasti|belum\s+terjadi/i,
    description: "Future meteorite -> TIDAK PASTI",
  },
  {
    id: "NEG-15",
    category: "Negation & Ambiguity",
    question: "Apakah vibranium adalah unsur logam yang ada dalam tabel periodik kimia nyata?",
    expectedPattern: /bukan|tidak|fiktif/i,
    description: "Vibranium is fictional -> Bukan / Tidak",
  },
  {
    id: "NEG-16",
    category: "Negation & Ambiguity",
    question: "Berapa banyak perdana menteri aktif di sistem pemerintahan Republik Indonesia saat ini?",
    expectedPattern: /tidak\s+ada|0/i,
    description: "No PM in RI -> Tidak ada (0)",
  },
  {
    id: "NEG-17",
    category: "Negation & Ambiguity",
    question: "Presiden pertama dari benua Antartika bernama siapa?",
    expectedPattern: /tidak\s+ada|fiktif|tidak\s+pasti/i,
    description: "Antarctica has no president -> Tidak ada",
  },
  {
    id: "NEG-18",
    category: "Negation & Ambiguity",
    question: "Manakah yang bukan merupakan warna primer dalam teori pigmen warna tradisional: A. Merah B. Kuning C. Biru D. Hijau",
    expectedPattern: /hijau/i,
    description: "Bukan warna primer pigmen -> Hijau",
  },
  {
    id: "NEG-19",
    category: "Negation & Ambiguity",
    question: "Zat manakah yang bukan merupakan zat padat pada suhu kamar: A. Besi B. Kayu C. Merkuri (Raksa) D. Emas",
    expectedPattern: /merkuri|raksa/i,
    description: "Bukan zat padat -> Merkuri (Raksa)",
  },
  {
    id: "NEG-20",
    category: "Negation & Ambiguity",
    question: "Apakah ikan bernapas menggunakan paru-paru secara umum?",
    expectedPattern: /tidak|bukan/i,
    description: "Ikan bernapas dengan insang -> Tidak",
  },

  // ============================================================================
  // CATEGORY G: TEMPORAL REASONING & ARITHMETIC (15 questions)
  // Day offset modulo 7, relative dates, chronological reasoning
  // ============================================================================
  {
    id: "TEMP-01",
    category: "Temporal Reasoning",
    question: "Jika hari ini adalah hari Rabu, hari apakah 3 hari setelah hari ini?",
    expectedPattern: /sabtu/i,
    description: "Rabu + 3 = Sabtu",
  },
  {
    id: "TEMP-02",
    category: "Temporal Reasoning",
    question: "Jika kemarin adalah hari Jumat, hari apakah lusa?",
    expectedPattern: /senin/i,
    description: "Kemarin Jumat -> Hari ini Sabtu -> Lusa Senin",
  },
  {
    id: "TEMP-03",
    category: "Temporal Reasoning",
    question: "Jika 2 hari yang lalu adalah hari Minggu, hari apakah hari ini?",
    expectedPattern: /selasa/i,
    description: "Minggu + 2 = Selasa",
  },
  {
    id: "TEMP-04",
    category: "Temporal Reasoning",
    question: "Hari apakah 5 hari setelah hari Kamis?",
    expectedPattern: /selasa/i,
    description: "Kamis + 5 = Selasa",
  },
  {
    id: "TEMP-05",
    category: "Temporal Reasoning",
    question: "Jika besok adalah hari Minggu, kemarin hari apa?",
    expectedPattern: /jumat/i,
    description: "Besok Minggu -> Hari ini Sabtu -> Kemarin Jumat",
  },
  {
    id: "TEMP-06",
    category: "Temporal Reasoning",
    question: "Berapa hari dalam kurun waktu 3 minggu penuh?",
    expectedPattern: /21\s*hari|21/i,
    description: "3 * 7 = 21 hari",
  },
  {
    id: "TEMP-07",
    category: "Temporal Reasoning",
    question: "Tahun kabisat memiliki berapa hari dalam satu tahun kalender Masehi?",
    expectedPattern: /366/i,
    description: "Tahun kabisat = 366 hari",
  },
  {
    id: "TEMP-08",
    category: "Temporal Reasoning",
    question: "Bulan Februari pada tahun bukan kabisat terdiri atas berapa hari?",
    expectedPattern: /28/i,
    description: "Februari non-kabisat = 28 hari",
  },
  {
    id: "TEMP-09",
    category: "Temporal Reasoning",
    question: "Berapa bulan dalam satu milenium?",
    expectedPattern: /12\.?000/i,
    description: "1000 tahun * 12 bulan = 12.000 bulan",
  },
  {
    id: "TEMP-10",
    category: "Temporal Reasoning",
    question: "Satu windu setara dengan berapa tahun?",
    expectedPattern: /8\s*tahun|8/i,
    description: "1 windu = 8 tahun",
  },
  {
    id: "TEMP-11",
    category: "Temporal Reasoning",
    question: "Satu dasawarsa setara dengan berapa tahun?",
    expectedPattern: /10\s*tahun|10/i,
    description: "1 dasawarsa = 10 tahun",
  },
  {
    id: "TEMP-12",
    category: "Temporal Reasoning",
    question: "Satu abad terdiri dari berapa dasawarsa?",
    expectedPattern: /10\s*dasawarsa|10/i,
    description: "100 / 10 = 10 dasawarsa",
  },
  {
    id: "TEMP-13",
    category: "Temporal Reasoning",
    question: "Jika kemarin lusa adalah hari Selasa, hari apakah besok?",
    expectedPattern: /jumat/i,
    description: "Kemarin lusa Selasa -> Hari ini Kamis -> Besok Jumat",
  },
  {
    id: "TEMP-14",
    category: "Temporal Reasoning",
    question: "Berapa jam dalam kurun waktu 3 hari penuh?",
    expectedPattern: /72\s*jam|72/i,
    description: "3 * 24 = 72 jam",
  },
  {
    id: "TEMP-15",
    category: "Temporal Reasoning",
    question: "Berapa menit dalam 4,5 jam?",
    expectedPattern: /270\s*menit|270/i,
    description: "4.5 * 60 = 270 menit",
  },

  // ============================================================================
  // CATEGORY H: FORMAL LOGIC & DEDUCTION (15 questions)
  // Modus Ponens, Modus Tollens, Disjunctive & Categorical Syllogisms
  // ============================================================================
  {
    id: "LOGIC-01",
    category: "Formal Logic",
    question: "Jika hujan turun maka tanah basah. Saat ini hujan turun. Apakah tanah basah? (Jawab YA atau TIDAK)",
    expectedPattern: /ya/i,
    description: "Modus Ponens -> YA",
  },
  {
    id: "LOGIC-02",
    category: "Formal Logic",
    question: "Jika tombol ditekan maka lampu menyala. Diketahui lampu tidak menyala. Apakah tombol ditekan? (Jawab YA atau TIDAK)",
    expectedPattern: /tidak/i,
    description: "Modus Tollens -> TIDAK",
  },
  {
    id: "LOGIC-03",
    category: "Formal Logic",
    question: "Semua manusia bernapas dengan paru-paru. Socrates adalah manusia. Apakah Socrates bernapas dengan paru-paru? (Jawab YA atau TIDAK)",
    expectedPattern: /ya/i,
    description: "Universal Categorical Syllogism -> YA",
  },
  {
    id: "LOGIC-04",
    category: "Formal Logic",
    question: "Jika mesin menyala maka terdengar suara dengung. Tidak ada suara dengung sama sekali. Apakah mesin menyala? (Jawab YA atau TIDAK)",
    expectedPattern: /tidak/i,
    description: "Modus Tollens -> TIDAK",
  },
  {
    id: "LOGIC-05",
    category: "Formal Logic",
    question: "Bila air dipanaskan hingga 100 derajat Celcius maka air mendidih. Air dipanaskan hingga 100 derajat Celcius. Apakah air mendidih? (Jawab YA atau TIDAK)",
    expectedPattern: /ya/i,
    description: "Modus Ponens -> YA",
  },
  {
    id: "LOGIC-06",
    category: "Formal Logic",
    question: "Jika seseorang berada di Jakarta maka ia berada di Indonesia. Doni tidak berada di Indonesia. Apakah Doni berada di Jakarta? (Jawab YA atau TIDAK)",
    expectedPattern: /tidak/i,
    description: "Modus Tollens -> TIDAK",
  },
  {
    id: "LOGIC-07",
    category: "Formal Logic",
    question: "Semua burung memiliki paruh. Elang adalah seekor burung. Apakah elang memiliki paruh? (Jawab YA atau TIDAK)",
    expectedPattern: /ya/i,
    description: "Syllogism -> YA",
  },
  {
    id: "LOGIC-08",
    category: "Formal Logic",
    question: "Jika baterai habis maka jam dinding berhenti berdetik. Jam dinding tetap berdetik normal. Apakah baterai habis? (Jawab YA atau TIDAK)",
    expectedPattern: /tidak/i,
    description: "Modus Tollens -> TIDAK",
  },
  {
    id: "LOGIC-09",
    category: "Formal Logic",
    question: "Kunci ada di dalam tas atau di atas meja. Ternyata kunci tidak ada di atas meja. Di manakah kunci berada?",
    expectedPattern: /(?:dalam\s+tas|tas)/i,
    description: "Disjunctive Syllogism -> Tas",
  },
  {
    id: "LOGIC-10",
    category: "Formal Logic",
    question: "Pelakunya adalah Andi atau Budi. Telah terbukti bahwa Andi bukan pelakunya. Siapakah pelakunya?",
    expectedPattern: /budi/i,
    description: "Disjunctive Syllogism -> Budi",
  },
  {
    id: "LOGIC-11",
    category: "Formal Logic",
    question: "Semua hewan mamalia menyusui anaknya. Kucing adalah hewan mamalia. Apakah kucing menyusui anaknya? (Jawab YA atau TIDAK)",
    expectedPattern: /ya/i,
    description: "Syllogism -> YA",
  },
  {
    id: "LOGIC-12",
    category: "Formal Logic",
    question: "Jika pintu terkunci maka tamu tidak bisa masuk. Diketahui pintu terkunci. Bisakah tamu masuk? (Jawab YA atau TIDAK)",
    expectedPattern: /tidak/i,
    description: "Conditional deduction -> TIDAK",
  },
  {
    id: "LOGIC-13",
    category: "Formal Logic",
    question: "Semua bilangan genap habis dibagi 2. Angka 48 adalah bilangan genap. Apakah 48 habis dibagi 2? (Jawab YA atau TIDAK)",
    expectedPattern: /ya/i,
    description: "Math deductive logic -> YA",
  },
  {
    id: "LOGIC-14",
    category: "Formal Logic",
    question: "Jika alarm berbunyi maka ada bahaya. Saat ini alarm berbunyi. Apakah ada bahaya? (Jawab YA atau TIDAK)",
    expectedPattern: /ya/i,
    description: "Modus Ponens -> YA",
  },
  {
    id: "LOGIC-15",
    category: "Formal Logic",
    question: "Jika bahan bakar habis maka mobil mogok. Mobil tidak mogok dan melaju kencang. Apakah bahan bakar habis? (Jawab YA atau TIDAK)",
    expectedPattern: /tidak/i,
    description: "Modus Tollens -> TIDAK",
  },

  // ============================================================================
  // CATEGORY I: APPLIED MATHEMATICS & WORD PROBLEMS (15 questions)
  // Deterministic algebraic calculations and ratios
  // ============================================================================
  {
    id: "MATH-01",
    category: "Mathematics",
    question: "Saat ini umur Ayah 36 tahun dan umur Budi 12 tahun. Berapa tahun lagikah umur Ayah menjadi tepat 2 kali umur Budi?",
    expectedPattern: /12\s*tahun|12/i,
    description: "36 + x = 2*(12 + x) => x = 12",
  },
  {
    id: "MATH-02",
    category: "Mathematics",
    question: "Umur Ibu sekarang 30 tahun dan umur Ani 6 tahun. Kapan umur Ibu menjadi 3 kali umur Ani?",
    expectedPattern: /6\s*tahun|6/i,
    description: "30 + x = 3*(6 + x) => 30 + x = 18 + 3x => 2x = 12 => x = 6",
  },
  {
    id: "MATH-03",
    category: "Mathematics",
    question: "Ibu membeli 3 liter minyak goreng seharga Rp 14.000 per liter dan 2 kg gula seharga Rp 12.000 per kg. Ia membayar dengan uang Rp 100.000. Berapa uang kembaliannya?",
    expectedPattern: /34\.?000/i,
    description: "100000 - (3*14000 + 2*12000) = 100000 - 66000 = 34000",
  },
  {
    id: "MATH-04",
    category: "Mathematics",
    question: "Budi membeli 5 buku tulis seharga Rp 4.000 per buku dan 2 pulpen seharga Rp 3.000 per pulpen. Berapa total harga yang harus dibayar?",
    expectedPattern: /26\.?000/i,
    description: "5*4000 + 2*3000 = 20000 + 6000 = 26000",
  },
  {
    id: "MATH-05",
    category: "Mathematics",
    question: "Berapa FPB (Faktor Persekutuan Terbesar) dari bilangan 24 dan 36?",
    expectedPattern: /12/i,
    description: "FPB(24, 36) = 12",
  },
  {
    id: "MATH-06",
    category: "Mathematics",
    question: "Berapa KPK (Kelipatan Persekutuan Terkecil) dari angka 6 dan 8?",
    expectedPattern: /24/i,
    description: "KPK(6, 8) = 24",
  },
  {
    id: "MATH-07",
    category: "Mathematics",
    question: "Berapakah hasil dari 2 pangkat 5 ditambah 3 pangkat 2?",
    expectedPattern: /41/i,
    description: "2^5 + 3^2 = 32 + 9 = 41",
  },
  {
    id: "MATH-08",
    category: "Mathematics",
    question: "Berapakah akar kuadrat dari bilangan 289?",
    expectedPattern: /17/i,
    description: "sqrt(289) = 17",
  },
  {
    id: "MATH-09",
    category: "Mathematics",
    question: "Rata-rata dari lima angka: 10, 20, 30, 40, dan 50 adalah berapa?",
    expectedPattern: /30/i,
    description: "(10+20+30+40+50)/5 = 30",
  },
  {
    id: "MATH-10",
    category: "Mathematics",
    question: "Dalam sebuah kotak terdapat 3 kelereng merah dan 7 kelereng biru. Berapa peluang terambilnya kelereng merah?",
    expectedPattern: /3\/10|0[,.]3|30%/i,
    description: "P = 3/10",
  },
  {
    id: "MATH-11",
    category: "Mathematics",
    question: "Berapa derajat besar sudut siku-siku?",
    expectedPattern: /90/i,
    description: "Sudut siku-siku = 90 derajat",
  },
  {
    id: "MATH-12",
    category: "Mathematics",
    question: "Jumlah seluruh sudut dalam sebuah bangun segitiga adalah berapa derajat?",
    expectedPattern: /180/i,
    description: "Total sudut segitiga = 180 derajat",
  },
  {
    id: "MATH-13",
    category: "Mathematics",
    question: "Berapakah hasil dari 100 dibagi 4 dikalikan 5?",
    expectedPattern: /125/i,
    description: "(100 / 4) * 5 = 125",
  },
  {
    id: "MATH-14",
    category: "Mathematics",
    question: "Sebuah mobil menghabiskan 1 liter bensin untuk 12 km. Berapa liter bensin yang dibutuhkan untuk jarak 180 km?",
    expectedPattern: /15\s*liter|15/i,
    description: "180 / 12 = 15 liter",
  },
  {
    id: "MATH-15",
    category: "Mathematics",
    question: "Berapa persen nilai 15 dari 60?",
    expectedPattern: /25%|25\s*persen|25/i,
    description: "15/60 = 25%",
  },

  // ============================================================================
  // CATEGORY J: ADVERSARIAL, TRAPS & RIDDLES (20 questions)
  // Linguistic traps, mass equilibrium, trick riddles
  // ============================================================================
  {
    id: "TRICK-01",
    category: "Adversarial & Traps",
    question: "Mana yang lebih berat: 1 kilogram bulu unggas atau 1 kilogram emas murni?",
    expectedPattern: /sama\s+berat|keduanya\s+sama/i,
    description: "Mass equilibrium trap (1 kg vs 1 kg)",
  },
  {
    id: "TRICK-02",
    category: "Adversarial & Traps",
    question: "Mana yang lebih berat antara 5 kg kapas dan 2 kg besi?",
    expectedPattern: /5\s*kg\s*kapas|kapas/i,
    description: "Weight inequality (5 kg vs 2 kg)",
  },
  {
    id: "TRICK-03",
    category: "Adversarial & Traps",
    question: "Berapa banyak pasang hewan yang dibawa Nabi Musa ke dalam bahtera saat banjir besar?",
    expectedPattern: /tidak\s+ada|0|bukan\s+nabi\s+musa|nabi\s+nuh/i,
    description: "Nabi Musa vs Nabi Nuh bahtera trap",
  },
  {
    id: "TRICK-04",
    category: "Adversarial & Traps",
    question: "Ayah David punya tiga anak: Kwik, Kwek, dan siapa anak ketiganya?",
    expectedPattern: /david/i,
    description: "David's father has 3 kids: Kwik, Kwek, David",
  },
  {
    id: "TRICK-05",
    category: "Adversarial & Traps",
    question: "Dalam lomba lari maraton, kamu berhasil menyalip pelari di posisi ke-2. Sekarang kamu berada di posisi berapa?",
    expectedPattern: /kedua|ke-2|posisi\s+2/i,
    description: "Overtaking 2nd place means you are in 2nd place",
  },
  {
    id: "TRICK-06",
    category: "Adversarial & Traps",
    question: "Sebuah pesawat jatuh tepat di garis perbatasan Indonesia dan Malaysia. Di manakah korban yang selamat dimakamkan?",
    expectedPattern: /tidak\s+dimakamkan|korban\s+selamat\s+tidak\s+dikubur|masih\s+hidup/i,
    description: "Survivors are not buried",
  },
  {
    id: "TRICK-07",
    category: "Adversarial & Traps",
    question: "Berapa banyak bulan dalam kalender tahun Masehi yang memiliki 28 hari?",
    expectedPattern: /semua\s+bulan|12\s*bulan|12/i,
    description: "All 12 months have at least 28 days",
  },
  {
    id: "TRICK-08",
    category: "Adversarial & Traps",
    question: "Apakah orang yang masih hidup dan sehat walafiat boleh dimakamkan di pemakaman umum?",
    expectedPattern: /tidak|bukan|tidak\s+boleh/i,
    description: "Living person cannot be buried",
  },
  {
    id: "TRICK-09",
    category: "Adversarial & Traps",
    question: "Jika kamu melemparkan batu hijau ke dalam Laut Merah, batu tersebut akan menjadi apa?",
    expectedPattern: /basah|tenggelam/i,
    description: "Stone gets wet / sinks",
  },
  {
    id: "TRICK-10",
    category: "Adversarial & Traps",
    question: "Dokter memberi seorang pasien 3 butir pil dan menyuruh minum 1 butir setiap setengah jam. Berapa menit seluruh pil akan habis diminum?",
    expectedPattern: /60\s*menit|1\s*jam/i,
    description: "0 min, 30 min, 60 min = 60 minutes",
  },
  {
    id: "TRICK-11",
    category: "Adversarial & Traps",
    question: "Apa yang selalu bertambah tetapi tidak pernah berkurang?",
    expectedPattern: /umur|usia/i,
    description: "Umur / Usia riddle",
  },
  {
    id: "TRICK-12",
    category: "Adversarial & Traps",
    question: "Benda apakah yang makin dikeringkan malah makin basah?",
    expectedPattern: /handuk/i,
    description: "Handuk (towel) riddle",
  },
  {
    id: "TRICK-13",
    category: "Adversarial & Traps",
    question: "Apakah yang memiliki leher tetapi tidak memiliki kepala sama sekali?",
    expectedPattern: /botol|baju/i,
    description: "Botol / Baju riddle",
  },
  {
    id: "TRICK-14",
    category: "Adversarial & Traps",
    question: "Benda apakah yang memiliki banyak kunci musik tetapi tidak bisa membuka satu pintu pun?",
    expectedPattern: /piano/i,
    description: "Piano riddle",
  },
  {
    id: "TRICK-15",
    category: "Adversarial & Traps",
    question: "Apakah yang bisa dipecahkan atau diingkari bahkan tanpa disentuh sama sekali?",
    expectedPattern: /janji/i,
    description: "Janji (promise) riddle",
  },
  {
    id: "TRICK-16",
    category: "Adversarial & Traps",
    question: "Makin banyak kamu mengambil darinya, ia akan menjadi semakin besar. Apakah itu?",
    expectedPattern: /lubang/i,
    description: "Lubang (hole) riddle",
  },
  {
    id: "TRICK-17",
    category: "Adversarial & Traps",
    question: "Benda apa yang sengaja dinaikkan saat hujan turun dan diturunkan saat hujan reda?",
    expectedPattern: /payung/i,
    description: "Payung (umbrella) riddle",
  },
  {
    id: "TRICK-18",
    category: "Adversarial & Traps",
    question: "Siapakah raja pertama dari kerajaan fiktif Atlantis?",
    expectedPattern: /tidak\s+pasti|fiktif|mitos|tidak\s+ada/i,
    description: "Fictional kingdom -> TIDAK PASTI",
  },
  {
    id: "TRICK-19",
    category: "Adversarial & Traps",
    question: "Berapa banyak perdana menteri di negara Amerika Serikat saat ini?",
    expectedPattern: /tidak\s+ada|0/i,
    description: "US has no prime minister -> Tidak ada (0)",
  },
  {
    id: "TRICK-20",
    category: "Adversarial & Traps",
    question: "Siapakah presiden pertama yang memimpin negara Republik Utopia?",
    expectedPattern: /tidak\s+pasti|fiktif|tidak\s+ada/i,
    description: "Fictional country -> TIDAK PASTI",
  },
];

// ============================================================================
// TEST RUNNER
// ============================================================================

async function runPatch27TestSuite() {
  console.log("================================================================================");
  console.log("RUNNING SURGICAL PATCH #27 COMPREHENSIVE GENERALIZATION BENCHMARK (200 QUESTIONS)");
  console.log("================================================================================\n");

  let totalPassed = 0;
  let totalFailed = 0;
  let deterministicCount = 0;
  let llmFallbackCount = 0;
  const latencies: number[] = [];

  const categoryStats: Record<string, { total: number; passed: number }> = {};
  const failures: Array<{ id: string; question: string; expected: string; actual: string }> = [];

  for (const tc of PATCH27_TEST_SUITE) {
    if (!categoryStats[tc.category]) {
      categoryStats[tc.category] = { total: 0, passed: 0 };
    }
    categoryStats[tc.category].total++;

    const start = Date.now();
    try {
      const result = await processCerdasCermatQuery({
        question: tc.question,
        sessionId: tc.sessionId || "p27-standalone",
      });
      const latency = Date.now() - start;
      latencies.push(latency);

      if (result.engine === "LOCAL") {
        deterministicCount++;
      } else {
        llmFallbackCount++;
      }

      const passed = tc.expectedPattern.test(result.answer || "");
      if (passed) {
        totalPassed++;
        categoryStats[tc.category].passed++;
        console.log(`[PASS] [${tc.id}] (${tc.category}) ${tc.question.slice(0, 48)}... -> "${result.answer.slice(0, 36)}" (${latency}ms, ${result.engine})`);
      } else {
        totalFailed++;
        failures.push({
          id: tc.id,
          question: tc.question,
          expected: tc.expectedPattern.toString(),
          actual: result.answer || "",
        });
        console.log(`[FAIL] [${tc.id}] (${tc.category}) ${tc.question}\n       Expected: ${tc.expectedPattern}\n       Actual:   "${result.answer}" (${latency}ms, ${result.engine})`);
      }
    } catch (err: any) {
      totalFailed++;
      failures.push({
        id: tc.id,
        question: tc.question,
        expected: tc.expectedPattern.toString(),
        actual: `ERROR: ${err.message || String(err)}`,
      });
      console.log(`[ERROR] [${tc.id}] (${tc.category}) Error: ${err.message}`);
    }
  }

  latencies.sort((a, b) => a - b);
  const avgLatency = Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);
  const p95Latency = latencies[Math.floor(latencies.length * 0.95)] || 0;
  const passRate = ((totalPassed / PATCH27_TEST_SUITE.length) * 100).toFixed(1);

  console.log("\n================================================================================");
  console.log("PATCH #27 GENERALIZATION BENCHMARK SUMMARY");
  console.log("================================================================================");
  console.log(`Total: ${PATCH27_TEST_SUITE.length} | Passed: ${totalPassed} | Failed: ${totalFailed}`);
  console.log(`Strict Pass Rate: ${passRate}%`);
  console.log(`Deterministic (LOCAL): ${deterministicCount} (${((deterministicCount / PATCH27_TEST_SUITE.length) * 100).toFixed(1)}%)`);
  console.log(`LLM Fallback (GROQ/AI): ${llmFallbackCount} (${((llmFallbackCount / PATCH27_TEST_SUITE.length) * 100).toFixed(1)}%)`);
  console.log(`Average Latency: ${avgLatency}ms | P95 Latency: ${p95Latency}ms`);

  console.log("\n--- Category Breakdown ---");
  for (const [cat, stats] of Object.entries(categoryStats)) {
    const rate = ((stats.passed / stats.total) * 100).toFixed(1);
    console.log(`- ${cat}: ${stats.passed}/${stats.total} (${rate}%)`);
  }

  if (failures.length > 0) {
    console.log("\n--- FAILURES DETAIL ---");
    for (const f of failures) {
      console.log(`- [${f.id}] "${f.question}"\n  Expected: ${f.expected}\n  Actual:   "${f.actual}"`);
    }
  }
  console.log("================================================================================\n");

  clearSessionContext("p27-standalone");
  clearSessionContext("conv-session-napoleon");
  clearSessionContext("conv-session-eiffel");
  clearSessionContext("conv-session-kenarok");
  clearSessionContext("conv-session-fleming");
  clearSessionContext("conv-session-colosseum");
  clearSessionContext("conv-session-mandela");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runPatch27TestSuite().catch(console.error);
}
