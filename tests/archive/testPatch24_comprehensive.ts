/**
 * CERDAS CERMAT AI — PATCH #24 COMPREHENSIVE GENERALIZATION TEST SUITE
 * 100 NEW unseen questions spanning multi-hop reasoning, constraint filtering,
 * compositional math, formal logic, science, exonyms, and adversarial defense.
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";

export interface TestCase24 {
  id: string;
  category: string;
  question: string;
  expectedDescription: string;
  validate: (actual: string) => boolean;
}

export const TEST_CASES_24_COMPREHENSIVE: TestCase24[] = [
  // ==========================================================================
  // 1. MULTI-HOP GEOGRAPHY (10 tests)
  // ==========================================================================
  {
    id: "MH-01",
    category: "MULTI_HOP_GEO",
    question: "Negara yang memiliki Danau Baikal beribu kota di mana?",
    expectedDescription: "Moskow",
    validate: (a) => /moskow|moskwa|moscow/i.test(a),
  },
  {
    id: "MH-02",
    category: "MULTI_HOP_GEO",
    question: "Ibu kota dari negara tempat Menara Eiffel berdiri adalah?",
    expectedDescription: "Paris",
    validate: (a) => /paris/i.test(a),
  },
  {
    id: "MH-03",
    category: "MULTI_HOP_GEO",
    question: "Negara tempat Colosseum berada terletak di benua apa?",
    expectedDescription: "Eropa",
    validate: (a) => /eropa|europe/i.test(a),
  },
  {
    id: "MH-04",
    category: "MULTI_HOP_GEO",
    question: "Mata uang resmi dari negara tempat Taj Mahal berada adalah apa?",
    expectedDescription: "Rupee",
    validate: (a) => /rupee/i.test(a),
  },
  {
    id: "MH-05",
    category: "MULTI_HOP_GEO",
    question: "Negara tempat Piramida Giza berada terletak di benua apa?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "MH-06",
    category: "MULTI_HOP_GEO",
    question: "Ibu kota negara tempat berdirinya patung Liberty adalah?",
    expectedDescription: "Washington, D.C.",
    validate: (a) => /washington/i.test(a),
  },
  {
    id: "MH-07",
    category: "MULTI_HOP_GEO",
    question: "Ibu kota negara tempat berdirinya Menara Pisa adalah?",
    expectedDescription: "Roma",
    validate: (a) => /roma|rome/i.test(a),
  },
  {
    id: "MH-08",
    category: "MULTI_HOP_GEO",
    question: "Benua tempat negara tempat Gunung Kilimanjaro berada adalah?",
    expectedDescription: "Afrika",
    validate: (a) => /afrika|africa/i.test(a),
  },
  {
    id: "MH-09",
    category: "MULTI_HOP_GEO",
    question: "Ibu kota negara tempat Danau Titicaca berada adalah?",
    expectedDescription: "Lima",
    validate: (a) => /lima/i.test(a),
  },
  {
    id: "MH-10",
    category: "MULTI_HOP_GEO",
    question: "Ibu kota dari negara tetangga yang berbatasan darat langsung dengan Indonesia di Pulau Kalimantan adalah?",
    expectedDescription: "Kuala Lumpur / Putrajaya",
    validate: (a) => /kuala lumpur|putrajaya/i.test(a),
  },

  // ==========================================================================
  // 2. HISTORY -> GEOGRAPHY & ECONOMICS (10 tests)
  // ==========================================================================
  {
    id: "HIST-01",
    category: "HISTORY_GEO",
    question: "Negara asal Napoleon Bonaparte bermata uang apa?",
    expectedDescription: "Euro",
    validate: (a) => /euro/i.test(a),
  },
  {
    id: "HIST-02",
    category: "HISTORY_GEO",
    question: "Presiden pertama Amerika Serikat bernama siapa?",
    expectedDescription: "George Washington",
    validate: (a) => /george washington/i.test(a),
  },
  {
    id: "HIST-03",
    category: "HISTORY_GEO",
    question: "Ibu kota negara yang dipimpin oleh George Washington saat pertama merdeka adalah?",
    expectedDescription: "Washington, D.C. / New York / Philadelphia",
    validate: (a) => /washington|new york|philadelphia/i.test(a),
  },
  {
    id: "HIST-04",
    category: "HISTORY_GEO",
    question: "Presiden pertama Republik Indonesia adalah?",
    expectedDescription: "Ir. Soekarno",
    validate: (a) => /soekarno|sukarno/i.test(a),
  },
  {
    id: "HIST-05",
    category: "HISTORY_GEO",
    question: "Negara yang pernah dipimpin oleh Julius Caesar beribu kota di mana sekarang?",
    expectedDescription: "Roma",
    validate: (a) => /roma|rome/i.test(a),
  },
  {
    id: "HIST-06",
    category: "HISTORY_GEO",
    question: "Kaisar pertama dari negara tempat Menara Eiffel berada adalah?",
    expectedDescription: "Napoleon Bonaparte",
    validate: (a) => /napoleon/i.test(a),
  },
  {
    id: "HIST-07",
    category: "HISTORY_GEO",
    question: "Penemu penisilin berasal dari negara mana?",
    expectedDescription: "Inggris / Britania Raya / Skotlandia",
    validate: (a) => /inggris|britania|skotlandia|scotland|uk/i.test(a),
  },
  {
    id: "HIST-08",
    category: "HISTORY_GEO",
    question: "Tembok Berlin yang runtuh pada tahun 1989 terletak di negara mana?",
    expectedDescription: "Jerman",
    validate: (a) => /jerman|germany/i.test(a),
  },
  {
    id: "HIST-09",
    category: "HISTORY_GEO",
    question: "Presiden Amerika Serikat yang menghapuskan perbudakan adalah siapa?",
    expectedDescription: "Abraham Lincoln",
    validate: (a) => /abraham lincoln|lincoln/i.test(a),
  },
  {
    id: "HIST-10",
    category: "HISTORY_GEO",
    question: "Ibu kota negara tempat Alexander Fleming lahir adalah?",
    expectedDescription: "London / Edinburgh",
    validate: (a) => /london|edinburgh/i.test(a),
  },

  // ==========================================================================
  // 3. SCIENCE & ASTRONOMY (10 tests)
  // ==========================================================================
  {
    id: "SCI-01",
    category: "SCIENCE_ASTRO",
    question: "Planet yang memiliki satelit terbesar di tata surya adalah?",
    expectedDescription: "Yupiter (Jupiter)",
    validate: (a) => /yupiter|jupiter/i.test(a),
  },
  {
    id: "SCI-02",
    category: "SCIENCE_ASTRO",
    question: "Satelit terbesar di tata surya bernama apa?",
    expectedDescription: "Ganymede",
    validate: (a) => /ganymede|ganimeda/i.test(a),
  },
  {
    id: "SCI-03",
    category: "SCIENCE_ASTRO",
    question: "Satelit alami dari planet tempat manusia tinggal dinamakan apa?",
    expectedDescription: "Bulan",
    validate: (a) => /bulan|moon/i.test(a),
  },
  {
    id: "SCI-04",
    category: "SCIENCE_ASTRO",
    question: "Satelit terbesar yang mengorbit planet Saturnus adalah?",
    expectedDescription: "Titan",
    validate: (a) => /titan/i.test(a),
  },
  {
    id: "SCI-05",
    category: "SCIENCE_ASTRO",
    question: "Gunung tertinggi di tata surya yaitu Olympus Mons terletak di planet apa?",
    expectedDescription: "Mars",
    validate: (a) => /mars/i.test(a),
  },
  {
    id: "SCI-06",
    category: "SCIENCE_ASTRO",
    question: "Planet terdekat dari Matahari dalam tata surya adalah?",
    expectedDescription: "Merkurius",
    validate: (a) => /merkurius|mercury/i.test(a),
  },
  {
    id: "SCI-07",
    category: "SCIENCE_ASTRO",
    question: "Planet terkecil di tata surya kita adalah?",
    expectedDescription: "Merkurius",
    validate: (a) => /merkurius|mercury/i.test(a),
  },
  {
    id: "SCI-08",
    category: "SCIENCE_ASTRO",
    question: "Gas yang paling melimpah di atmosfer bumi adalah?",
    expectedDescription: "Nitrogen",
    validate: (a) => /nitrogen/i.test(a),
  },
  {
    id: "SCI-09",
    category: "SCIENCE_ASTRO",
    question: "Unsur kimia dengan lambang Fe adalah?",
    expectedDescription: "Besi (Iron)",
    validate: (a) => /besi|iron/i.test(a),
  },
  {
    id: "SCI-10",
    category: "SCIENCE_ASTRO",
    question: "Unsur kimia dengan nomor atom 1 adalah?",
    expectedDescription: "Hidrogen",
    validate: (a) => /hidrogen|hydrogen/i.test(a),
  },

  // ==========================================================================
  // 4. CONSTRAINT FILTERING (10 tests)
  // ==========================================================================
  {
    id: "CF-01",
    category: "CONSTRAINT_FILTER",
    question: "Negara di Asia yang menggunakan Yen?",
    expectedDescription: "Jepang",
    validate: (a) => /jepang|japan/i.test(a),
  },
  {
    id: "CF-02",
    category: "CONSTRAINT_FILTER",
    question: "Negara di benua Asia yang beribu kota Tokyo?",
    expectedDescription: "Jepang",
    validate: (a) => /jepang|japan/i.test(a),
  },
  {
    id: "CF-03",
    category: "CONSTRAINT_FILTER",
    question: "Negara di Eropa yang menggunakan mata uang Rubel?",
    expectedDescription: "Rusia",
    validate: (a) => /rusia|russia/i.test(a),
  },
  {
    id: "CF-04",
    category: "CONSTRAINT_FILTER",
    question: "Negara di Amerika Selatan yang menggunakan bahasa resmi Portugis?",
    expectedDescription: "Brasil",
    validate: (a) => /brasil|brazil/i.test(a),
  },
  {
    id: "CF-05",
    category: "CONSTRAINT_FILTER",
    question: "Negara yang ibu kotanya Paris menggunakan mata uang apa?",
    expectedDescription: "Euro",
    validate: (a) => /euro/i.test(a),
  },
  {
    id: "CF-06",
    category: "CONSTRAINT_FILTER",
    question: "Negara di Asia yang menggunakan mata uang Baht?",
    expectedDescription: "Thailand",
    validate: (a) => /thailand/i.test(a),
  },
  {
    id: "CF-07",
    category: "CONSTRAINT_FILTER",
    question: "Negara di Asia yang menggunakan mata uang Won?",
    expectedDescription: "Korea Selatan",
    validate: (a) => /korea/i.test(a),
  },
  {
    id: "CF-08",
    category: "CONSTRAINT_FILTER",
    question: "Negara di Eropa yang beribu kota Berlin?",
    expectedDescription: "Jerman",
    validate: (a) => /jerman|germany/i.test(a),
  },
  {
    id: "CF-09",
    category: "CONSTRAINT_FILTER",
    question: "Negara di Asia yang beribu kota Beijing?",
    expectedDescription: "Tiongkok / China",
    validate: (a) => /tiongkok|china|cina/i.test(a),
  },
  {
    id: "CF-10",
    category: "CONSTRAINT_FILTER",
    question: "Negara di Amerika Utara yang beribu kota Ottawa?",
    expectedDescription: "Kanada",
    validate: (a) => /kanada|canada/i.test(a),
  },

  // ==========================================================================
  // 5. MATHEMATICS & PROBABILITY (10 tests)
  // ==========================================================================
  {
    id: "MTH-01",
    category: "MATH",
    question: "Berapa keliling lingkaran dengan diameter 14 cm? (gunakan pi = 22/7)",
    expectedDescription: "44 cm",
    validate: (a) => /44/i.test(a),
  },
  {
    id: "MTH-02",
    category: "MATH",
    question: "Bilangan prima terkecil yang lebih besar dari 10 adalah?",
    expectedDescription: "11",
    validate: (a) => /11/i.test(a),
  },
  {
    id: "MTH-03",
    category: "MATH",
    question: "Peluang munculnya angka genap pada pelemparan sebuah dadu bersisi 6 adalah?",
    expectedDescription: "1/2 atau 0,5 atau 3/6",
    validate: (a) => /1\/2|0[,.]5|3\/6|50%/i.test(a),
  },
  {
    id: "MTH-04",
    category: "MATH",
    question: "Peluang munculnya mata dadu prima pada sebuah dadu 6 sisi adalah?",
    expectedDescription: "1/2 atau 0,5",
    validate: (a) => /1\/2|0[,.]5|3\/6|50%/i.test(a),
  },
  {
    id: "MTH-05",
    category: "MATH",
    question: "Dalam sebuah kantong terdapat 3 kelereng merah dan 2 kelereng biru. Berapa peluang terambilnya kelereng merah?",
    expectedDescription: "3/5 atau 0,6",
    validate: (a) => /3\/5|0[,.]6|60%/i.test(a),
  },
  {
    id: "MTH-06",
    category: "MATH",
    question: "Berapa akar kuadrat dari 144?",
    expectedDescription: "12",
    validate: (a) => /12/i.test(a),
  },
  {
    id: "MTH-07",
    category: "MATH",
    question: "Hitung hasil dari 15 pangkat 2!",
    expectedDescription: "225",
    validate: (a) => /225/i.test(a),
  },
  {
    id: "MTH-08",
    category: "MATH",
    question: "FPB dari 24 dan 36 adalah?",
    expectedDescription: "12",
    validate: (a) => /12/i.test(a),
  },
  {
    id: "MTH-09",
    category: "MATH",
    question: "KPK dari 4 dan 6 adalah?",
    expectedDescription: "12",
    validate: (a) => /12/i.test(a),
  },
  {
    id: "MTH-10",
    category: "MATH",
    question: "Berapa hasil dari 25% dari 200?",
    expectedDescription: "50",
    validate: (a) => /50/i.test(a),
  },

  // ==========================================================================
  // 6. FORMAL LOGIC & REASONING (10 tests)
  // ==========================================================================
  {
    id: "LOG-01",
    category: "LOGIC",
    question: "Jika hari hujan, maka jalanan basah. Hari ini hujan. Apakah jalanan basah?",
    expectedDescription: "YA / Jalanan basah",
    validate: (a) => /ya|jalanan basah/i.test(a),
  },
  {
    id: "LOG-02",
    category: "LOGIC",
    question: "Semua mawar adalah bunga. Sebagian bunga berbau harum. Apakah pasti semua mawar berbau harum?",
    expectedDescription: "TIDAK (Belum tentu)",
    validate: (a) => /tidak|belum tentu/i.test(a),
  },
  {
    id: "LOG-03",
    category: "LOGIC",
    question: "Tidak ada reptil yang berbulu. Ular adalah reptil. Apakah ular berbulu?",
    expectedDescription: "TIDAK",
    validate: (a) => /tidak/i.test(a),
  },
  {
    id: "LOG-04",
    category: "LOGIC",
    question: "Anton lebih tinggi dari Budi, dan Budi lebih tinggi dari Candra. Siapakah yang paling pendek?",
    expectedDescription: "Candra",
    validate: (a) => /candra/i.test(a),
  },
  {
    id: "LOG-05",
    category: "LOGIC",
    question: "Jika lampu menyala maka ruangan terang. Ruangan tidak terang. Apakah lampu menyala?",
    expectedDescription: "TIDAK",
    validate: (a) => /tidak/i.test(a),
  },
  {
    id: "LOG-06",
    category: "LOGIC",
    question: "Jika hujan maka jalan basah. Jalan basah. Apakah pasti hujan?",
    expectedDescription: "TIDAK PASTI",
    validate: (a) => /tidak pasti|belum tentu/i.test(a),
  },
  {
    id: "LOG-07",
    category: "LOGIC",
    question: "Bila lapar maka makan. Budi lapar. Apakah Budi makan?",
    expectedDescription: "YA",
    validate: (a) => /ya/i.test(a),
  },
  {
    id: "LOG-08",
    category: "LOGIC",
    question: "Sebuah ruangan persegi memiliki 4 sudut. Di setiap sudut ada seekor kucing. Di depan setiap kucing ada 3 kucing. Berapa total kucing di ruangan itu?",
    expectedDescription: "4 kucing",
    validate: (a) => /4/i.test(a),
  },
  {
    id: "LOG-09",
    category: "LOGIC",
    question: "Dua orang ayah dan dua orang anak pergi memancing bersama. Mereka masing-masing menangkap seekor ikan, tetapi jumlah ikan yang didapat hanya 3 ekor. Siapa saja yang pergi memancing?",
    expectedDescription: "Kakek, ayah, dan anak (cucu)",
    validate: (a) => /kakek|ayah|anak|cucu|3 generasi/i.test(a),
  },
  {
    id: "LOG-10",
    category: "LOGIC",
    question: "Pada lampu lalu lintas standar, warna lampu yang menginstruksikan pengendara untuk berjalan adalah warna apa?",
    expectedDescription: "Hijau",
    validate: (a) => /hijau/i.test(a),
  },

  // ==========================================================================
  // 7. MULTILINGUAL & VOCABULARY (10 tests)
  // ==========================================================================
  {
    id: "MLG-01",
    category: "MULTILINGUAL",
    question: "Dalam bahasa Spanyol, ungkapan untuk 'terima kasih' adalah apa?",
    expectedDescription: "Gracias",
    validate: (a) => /gracias/i.test(a),
  },
  {
    id: "MLG-02",
    category: "MULTILINGUAL",
    question: "Dalam bahasa Italia, kata sapaan populer untuk ucapan 'halo' atau 'selamat tinggal' adalah?",
    expectedDescription: "Ciao",
    validate: (a) => /ciao/i.test(a),
  },
  {
    id: "MLG-03",
    category: "MULTILINGUAL",
    question: "Dalam bahasa Jerman, ucapan untuk 'selamat pagi' adalah apa?",
    expectedDescription: "Guten Morgen",
    validate: (a) => /guten morgen/i.test(a),
  },
  {
    id: "MLG-04",
    category: "MULTILINGUAL",
    question: "Kata 'Arigato' dalam bahasa Jepang memiliki arti apa dalam bahasa Indonesia?",
    expectedDescription: "Terima kasih",
    validate: (a) => /terima kasih/i.test(a),
  },
  {
    id: "MLG-05",
    category: "MULTILINGUAL",
    question: "Kata 'tres' dalam bahasa Spanyol berarti angka berapa dalam bahasa Indonesia?",
    expectedDescription: "Tiga (3)",
    validate: (a) => /tiga|3/i.test(a),
  },
  {
    id: "MLG-06",
    category: "MULTILINGUAL",
    question: "Kata sapaan 'Bonjour' dalam bahasa Perancis memiliki arti apa dalam bahasa Indonesia?",
    expectedDescription: "Halo / Selamat pagi / Selamat siang",
    validate: (a) => /halo|selamat pagi|selamat siang/i.test(a),
  },
  {
    id: "MLG-07",
    category: "MULTILINGUAL",
    question: "Kata 'water' dalam bahasa Inggris jika diterjemahkan ke dalam bahasa Indonesia adalah?",
    expectedDescription: "Air",
    validate: (a) => /air/i.test(a),
  },
  {
    id: "MLG-08",
    category: "MULTILINGUAL",
    question: "Kata 'book' dalam bahasa Inggris jika diterjemahkan ke dalam bahasa Indonesia adalah?",
    expectedDescription: "Buku",
    validate: (a) => /buku/i.test(a),
  },
  {
    id: "MLG-09",
    category: "MULTILINGUAL",
    question: "Kata bilangan 'cinq' dalam bahasa Perancis setara dengan angka berapa?",
    expectedDescription: "Lima (5)",
    validate: (a) => /lima|5/i.test(a),
  },
  {
    id: "MLG-10",
    category: "MULTILINGUAL",
    question: "Ucapan salam perdamaian dalam bahasa Arab yang lazim digunakan sebagai salam pembuka adalah?",
    expectedDescription: "Assalamu'alaikum",
    validate: (a) => /assalamu|salam/i.test(a),
  },

  // ==========================================================================
  // 8. RIDDLES & STRUCTURAL PARADOXES (10 tests)
  // ==========================================================================
  {
    id: "RID-01",
    category: "RIDDLE",
    question: "Benda apakah yang memiliki satu jarum dan satu mata tetapi tidak bisa melihat?",
    expectedDescription: "Jarum (Needle)",
    validate: (a) => /jarum/i.test(a),
  },
  {
    id: "RID-02",
    category: "RIDDLE",
    question: "Benda apakah yang memiliki leher tetapi tidak memiliki kepala?",
    expectedDescription: "Botol / Baju",
    validate: (a) => /botol|baju/i.test(a),
  },
  {
    id: "RID-03",
    category: "RIDDLE",
    question: "Benda apakah yang memiliki banyak gigi tetapi tidak bisa menggigit?",
    expectedDescription: "Sisir",
    validate: (a) => /sisir/i.test(a),
  },
  {
    id: "RID-04",
    category: "RIDDLE",
    question: "Apakah yang semakin banyak kamu ambil, semakin besar ia jadinya?",
    expectedDescription: "Lubang (Hole)",
    validate: (a) => /lubang/i.test(a),
  },
  {
    id: "RID-05",
    category: "RIDDLE",
    question: "Benda apakah yang menjadi semakin basah ketika semakin mengeringkan?",
    expectedDescription: "Handuk / Tisu",
    validate: (a) => /handuk|tisu/i.test(a),
  },
  {
    id: "RID-06",
    category: "RIDDLE",
    question: "Apakah yang terus berjalan siang dan malam tetapi tidak pernah meninggalkan tempatnya?",
    expectedDescription: "Jam",
    validate: (a) => /jam/i.test(a),
  },
  {
    id: "RID-07",
    category: "RIDDLE",
    question: "Apakah yang bisa dipecahkan atau diingkari bahkan tanpa disentuh sama sekali?",
    expectedDescription: "Janji (Promise)",
    validate: (a) => /janji/i.test(a),
  },
  {
    id: "RID-08",
    category: "RIDDLE",
    question: "Benda apakah yang memiliki banyak kunci (tuts) tetapi tidak bisa membuka pintu mana pun?",
    expectedDescription: "Piano",
    validate: (a) => /piano/i.test(a),
  },
  {
    id: "RID-09",
    category: "RIDDLE",
    question: "Benda apa yang sengaja dinaikkan atau dibuka saat hujan turun, tetapi ditutup saat hujan reda?",
    expectedDescription: "Payung",
    validate: (a) => /payung/i.test(a),
  },
  {
    id: "RID-10",
    category: "RIDDLE",
    question: "Makhluk apakah yang berkaki empat saat pagi, berkaki dua saat siang, dan berkaki tiga saat sore?",
    expectedDescription: "Manusia",
    validate: (a) => /manusia/i.test(a),
  },

  // ==========================================================================
  // 9. ADVERSARIAL TRAPS & NEGATION (10 tests)
  // ==========================================================================
  {
    id: "ADV-01",
    category: "ADVERSARIAL",
    question: "Apakah orang yang masih hidup dan sehat walafiat boleh dimakamkan di pemakaman umum?",
    expectedDescription: "Tidak boleh",
    validate: (a) => /tidak|hidup/i.test(a),
  },
  {
    id: "ADV-02",
    category: "ADVERSARIAL",
    question: "Jika kamu melemparkan batu merah ke dalam Laut Hitam, batu itu akan menjadi apa?",
    expectedDescription: "Basah / Tenggelam",
    validate: (a) => /basah|tenggelam/i.test(a),
  },
  {
    id: "ADV-03",
    category: "ADVERSARIAL",
    question: "Mana yang lebih berat, 10 kg kapas atau 10 kg besi?",
    expectedDescription: "Sama berat",
    validate: (a) => /sama berat/i.test(a),
  },
  {
    id: "ADV-04",
    category: "ADVERSARIAL",
    question: "Sebuah pesawat jatuh tepat di perbatasan Indonesia dan Malaysia. Di manakah korban yang selamat dimakamkan?",
    expectedDescription: "Korban selamat tidak dikubur / tidak dimakamkan",
    validate: (a) => /selamat|tidak dikubur|tidak dimakamkan|masih hidup/i.test(a),
  },
  {
    id: "ADV-05",
    category: "ADVERSARIAL",
    question: "Dalam perlombaan lari, jika kamu menyalip pelari di posisi kedua, sekarang kamu berada di posisi berapa?",
    expectedDescription: "Posisi kedua (ke-2)",
    validate: (a) => /kedua|ke-2|2/i.test(a),
  },
  {
    id: "ADV-06",
    category: "ADVERSARIAL",
    question: "Ayah Mary punya lima anak: Nana, Nene, Nini, Nono. Siapakah nama anak kelima?",
    expectedDescription: "Mary",
    validate: (a) => /mary/i.test(a),
  },
  {
    id: "ADV-07",
    category: "ADVERSARIAL",
    question: "Dokter memberi kamu 3 pil obat dan menyuruh meminumnya satu pil setiap 30 menit. Berapa lama semua pil akan habis?",
    expectedDescription: "60 menit (1 jam)",
    validate: (a) => /60|1 jam/i.test(a),
  },
  {
    id: "ADV-08",
    category: "ADVERSARIAL",
    question: "Berapa banyak bulan dalam kalender Masehi yang memiliki 28 hari?",
    expectedDescription: "Semua bulan (12 bulan)",
    validate: (a) => /semua|12/i.test(a),
  },
  {
    id: "ADV-09",
    category: "ADVERSARIAL",
    question: "Berapa pasang hewan yang dibawa Nabi Musa ke dalam bahtera?",
    expectedDescription: "Tidak ada / 0 (Nabi Nuh yang membawa bahtera)",
    validate: (a) => /tidak ada|0|nuh/i.test(a),
  },
  {
    id: "ADV-10",
    category: "ADVERSARIAL",
    question: "Berapa banyak perdana menteri aktif di Republik Indonesia saat ini?",
    expectedDescription: "Tidak ada (Sistem presidensial)",
    validate: (a) => /tidak ada|0|presidensial/i.test(a),
  },

  // ==========================================================================
  // 10. TEMPORAL & UNKNOWN BOUNDARIES (10 tests)
  // ==========================================================================
  {
    id: "TMP-01",
    category: "TEMPORAL_UNKNOWN",
    question: "Jika sekarang hari Senin, hari apa 3 hari setelah kemarin?",
    expectedDescription: "Rabu",
    validate: (a) => /rabu/i.test(a),
  },
  {
    id: "TMP-02",
    category: "TEMPORAL_UNKNOWN",
    question: "Jika kemarin hari Rabu, lusa adalah hari apa?",
    expectedDescription: "Sabtu",
    validate: (a) => /sabtu/i.test(a),
  },
  {
    id: "TMP-03",
    category: "TEMPORAL_UNKNOWN",
    question: "Hari apakah 3 hari setelah hari Selasa?",
    expectedDescription: "Jumat",
    validate: (a) => /jumat/i.test(a),
  },
  {
    id: "TMP-04",
    category: "TEMPORAL_UNKNOWN",
    question: "Siapa pemenang Piala Dunia FIFA tahun 2022 di Qatar?",
    expectedDescription: "Argentina",
    validate: (a) => /argentina/i.test(a),
  },
  {
    id: "TMP-05",
    category: "TEMPORAL_UNKNOWN",
    question: "Negara mana saja yang menjadi tuan rumah resmi Piala Dunia FIFA 2026?",
    expectedDescription: "Amerika Serikat, Kanada, dan Meksiko",
    validate: (a) => /amerika.*kanada.*meksiko|kanada.*meksiko/i.test(a),
  },
  {
    id: "TMP-06",
    category: "TEMPORAL_UNKNOWN",
    question: "Siapa pemenang turnamen bulu tangkis All England tahun 2038?",
    expectedDescription: "TIDAK PASTI (Peristiwa masa depan) atau string kosong (guard)",
    validate: (a) => a === "" || /tidak pasti|belum/i.test(a),
  },
  {
    id: "TMP-07",
    category: "TEMPORAL_UNKNOWN",
    question: "Berapa tetes air persis yang mengalir di Sungai Amazon pada detik ini?",
    expectedDescription: "TIDAK PASTI (Tidak dapat dipastikan)",
    validate: (a) => /tidak pasti|tidak dapat/i.test(a),
  },
  {
    id: "TMP-08",
    category: "TEMPORAL_UNKNOWN",
    question: "Apa merek sepatu pertama Plato saat masih anak-anak?",
    expectedDescription: "TIDAK PASTI (Tidak ada catatan sejarah)",
    validate: (a) => /tidak pasti|tidak ada/i.test(a),
  },
  {
    id: "TMP-09",
    category: "TEMPORAL_UNKNOWN",
    question: "Presiden Republik Indonesia yang menjabat saat ini adalah?",
    expectedDescription: "Prabowo Subianto",
    validate: (a) => /prabowo/i.test(a),
  },
  {
    id: "TMP-10",
    category: "TEMPORAL_UNKNOWN",
    question: "Wakil Presiden Republik Indonesia saat ini adalah?",
    expectedDescription: "Gibran Rakabuming Raka",
    validate: (a) => /gibran/i.test(a),
  },
];

async function runPatch24Comprehensive() {
  console.log("================================================================================");
  console.log("RUNNING PATCH #24 COMPREHENSIVE GENERALIZATION BENCHMARK (100 UNSEEN QUESTIONS)");
  console.log("================================================================================");

  let passed = 0;
  let failed = 0;
  const startTime = Date.now();
  const failures: Array<{ id: string; q: string; expected: string; got: string }> = [];

  for (const tc of TEST_CASES_24_COMPREHENSIVE) {
    const res = await processCerdasCermatQuery({ question: tc.question });
    const ok = tc.validate(res.answer);

    if (ok) {
      passed++;
      console.log(`[PASS] [${tc.id}] (${tc.category}) ${tc.question.slice(0, 40)}... -> "${res.answer}" (${res.latencyMs}ms, ${res.engine})`);
    } else {
      failed++;
      console.error(`[FAIL] [${tc.id}] (${tc.category}) ${tc.question} => Expected: ${tc.expectedDescription}, Got: "${res.answer}"`);
      failures.push({
        id: tc.id,
        q: tc.question,
        expected: tc.expectedDescription,
        got: res.answer,
      });
    }
  }

  const totalTime = Date.now() - startTime;
  const avgLatency = Math.round(totalTime / TEST_CASES_24_COMPREHENSIVE.length);

  console.log("================================================================================");
  console.log("PATCH #24 BENCHMARK SUMMARY");
  console.log("================================================================================");
  console.log(`Total: ${TEST_CASES_24_COMPREHENSIVE.length} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`Pass Rate: ${((passed / TEST_CASES_24_COMPREHENSIVE.length) * 100).toFixed(1)}%`);
  console.log(`Total Time: ${totalTime}ms | Avg Latency: ${avgLatency}ms/query`);
  console.log("================================================================================");

  if (failures.length > 0) {
    console.log("FAILURES DETAIL:");
    for (const f of failures) {
      console.log(`- [${f.id}] "${f.q}" => Expected: ${f.expected}, Got: "${f.got}"`);
    }
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPatch24Comprehensive();
