/**
 * CERDAS CERMAT AI — PATCH #25 UNIVERSAL ANSWER ENGINE BENCHMARK
 * Location: server/testPatch25_universal.ts
 *
 * 150 NEW, UNSEEN TEST CASES across 12 Distinct Capabilities:
 * A. General factual reasoning (20 questions: GEN-01 to GEN-20)
 * B. Causal reasoning (15 questions: CAU-01 to CAU-15)
 * C. Multi-hop reasoning (20 questions: MUL-01 to MUL-20)
 * D. Comparison (15 questions: COM-01 to COM-15)
 * E. Filtering / constraints (15 questions: FIL-01 to FIL-15)
 * F. Definition / language (10 questions: DEF-01 to DEF-10)
 * G. Science (15 questions: SCI-01 to SCI-15)
 * H. History (10 questions: HIS-01 to HIS-10)
 * I. Geography (10 questions: GEO-01 to GEO-10)
 * J. Mathematics / word problems (10 questions: MAT-01 to MAT-10)
 * K. Follow-up context (5 questions: FOL-01 to FOL-05)
 * L. Unknown / uncertainty (5 questions: UNK-01 to UNK-05)
 *
 * Total: 150 Questions.
 */

import { processCerdasCermatQuery, EngineAnswerResult } from "../../server/aiEngine";
import * as fs from "fs";
import dotenv from "dotenv";
dotenv.config();

export interface Patch25Case {
  id: string;
  category: string;
  question: string;
  expectedDescription: string;
  sessionId?: string;
  validate: (actual: string) => { pass: boolean; detail?: string };
}

export const PATCH_25_CASES: Patch25Case[] = [
  // ==========================================================================
  // A. GENERAL FACTUAL REASONING (20 questions)
  // ==========================================================================
  {
    id: "GEN-01",
    category: "General Factual",
    question: "Apa nama mata uang resmi negara Korea Selatan?",
    expectedDescription: "Won (KRW)",
    validate: (a) => ({ pass: /won|krw/i.test(a) }),
  },
  {
    id: "GEN-02",
    category: "General Factual",
    question: "Siapakah pencipta karakter detektif fiksi Sherlock Holmes?",
    expectedDescription: "Sir Arthur Conan Doyle",
    validate: (a) => ({ pass: /conan\s+doyle|arthur\s+conan\s+doyle/i.test(a) }),
  },
  {
    id: "GEN-03",
    category: "General Factual",
    question: "Alat musik petik tradisional asal Rote, Nusa Tenggara Timur yang terbuat dari daun lontar bernama",
    expectedDescription: "Sasando",
    validate: (a) => ({ pass: /sasando/i.test(a) }),
  },
  {
    id: "GEN-04",
    category: "General Factual",
    question: "Ibukota dari negara Selandia Baru adalah kota apa?",
    expectedDescription: "Wellington",
    validate: (a) => ({ pass: /wellington/i.test(a) }),
  },
  {
    id: "GEN-05",
    category: "General Factual",
    question: "Mamalia laut terbesar di dunia yang masih hidup saat ini adalah",
    expectedDescription: "Paus Biru (Blue Whale)",
    validate: (a) => ({ pass: /paus\s+biru|blue\s+whale/i.test(a) }),
  },
  {
    id: "GEN-06",
    category: "General Factual",
    question: "Siapakah pelukis mahakarya 'Starry Night'?",
    expectedDescription: "Vincent van Gogh",
    validate: (a) => ({ pass: /van\s+gogh|vincent\s+van\s+gogh/i.test(a) }),
  },
  {
    id: "GEN-07",
    category: "General Factual",
    question: "Kota tempat menara jam Big Ben berada adalah kota mana?",
    expectedDescription: "London",
    validate: (a) => ({ pass: /london/i.test(a) }),
  },
  {
    id: "GEN-08",
    category: "General Factual",
    question: "Apa nama samudra terdalam dan terluas di permukaan bumi?",
    expectedDescription: "Samudra Pasifik",
    validate: (a) => ({ pass: /pasifik|pacific/i.test(a) }),
  },
  {
    id: "GEN-09",
    category: "General Factual",
    question: "Logam cair pada suhu ruang yang biasa digunakan dalam termometer raksa tradisional adalah",
    expectedDescription: "Merkuri (Air raksa / Hydrargyrum)",
    validate: (a) => ({ pass: /merkuri|raksa|mercury|\bhg\b/i.test(a) }),
  },
  {
    id: "GEN-10",
    category: "General Factual",
    question: "Penghargaan tertinggi perfilman dunia yang diberikan oleh Academy of Motion Picture Arts and Sciences dinamakan",
    expectedDescription: "Piala Oscar (Academy Awards)",
    validate: (a) => ({ pass: /oscar|academy\s+award/i.test(a) }),
  },
  {
    id: "GEN-11",
    category: "General Factual",
    question: "Pahlawan nasional Indonesia asal Maluku yang wajahnya tercantum pada uang pecahan Rp 1.000 emisi lama adalah",
    expectedDescription: "Kapitan Pattimura (Thomas Matulessy)",
    validate: (a) => ({ pass: /pattimura|thomas\s+matulessy/i.test(a) }),
  },
  {
    id: "GEN-12",
    category: "General Factual",
    question: "Bunga nasional Jepang yang mekar pada musim semi adalah",
    expectedDescription: "Bunga Sakura (Cherry Blossom)",
    validate: (a) => ({ pass: /sakura|cherry\s+blossom/i.test(a) }),
  },
  {
    id: "GEN-13",
    category: "General Factual",
    question: "Senjata tradisional khas Jawa Barat yang berbentuk melengkung mirip celurit berlekuk adalah",
    expectedDescription: "Kujang",
    validate: (a) => ({ pass: /kujang/i.test(a) }),
  },
  {
    id: "GEN-14",
    category: "General Factual",
    question: "Ibukota dari negara Mesir adalah",
    expectedDescription: "Kairo (Cairo)",
    validate: (a) => ({ pass: /kairo|cairo/i.test(a) }),
  },
  {
    id: "GEN-15",
    category: "General Factual",
    question: "Sistem pemerintahan negara Vatikan dipimpin oleh seorang",
    expectedDescription: "Paus (Pope)",
    validate: (a) => ({ pass: /paus|pope/i.test(a) }),
  },
  {
    id: "GEN-16",
    category: "General Factual",
    question: "Lagu wajib nasional 'Gugur Bunga' diciptakan oleh komponis siapa?",
    expectedDescription: "Ismail Marzuki",
    validate: (a) => ({ pass: /ismail\s+marzuki/i.test(a) }),
  },
  {
    id: "GEN-17",
    category: "General Factual",
    question: "Hewan mamalia darat tercepat di dunia dalam jarak pendek adalah",
    expectedDescription: "Cheetah (Citah)",
    validate: (a) => ({ pass: /cheetah|citah/i.test(a) }),
  },
  {
    id: "GEN-18",
    category: "General Factual",
    question: "Kanal laut buatan yang memotong Amerika Tengah dan menghubungkan Samudra Atlantik dan Pasifik adalah",
    expectedDescription: "Terusan Panama",
    validate: (a) => ({ pass: /panama/i.test(a) }),
  },
  {
    id: "GEN-19",
    category: "General Factual",
    question: "Negara tempat berdirinya stadion sepak bola legendaris Maracana adalah",
    expectedDescription: "Brasil",
    validate: (a) => ({ pass: /brasil|brazil/i.test(a) }),
  },
  {
    id: "GEN-20",
    category: "General Factual",
    question: "Pulau terpadat penduduknya di kepulauan Indonesia adalah",
    expectedDescription: "Pulau Jawa",
    validate: (a) => ({ pass: /jawa|java/i.test(a) }),
  },

  // ==========================================================================
  // B. CAUSAL REASONING (15 questions)
  // ==========================================================================
  {
    id: "CAU-01",
    category: "Causal Reasoning",
    question: "Mengapa langit tampak berwarna biru pada siang hari yang cerah?",
    expectedDescription: "Hamburan Rayleigh (Rayleigh scattering) cahaya matahari oleh molekul atmosfer",
    validate: (a) => ({ pass: /hamburan|scattering|rayleigh|panjang\s+gelombang/i.test(a) }),
  },
  {
    id: "CAU-02",
    category: "Causal Reasoning",
    question: "Apa penyebab utama terjadinya pasang surut air laut di bumi?",
    expectedDescription: "Gaya gravitasi bulan dan matahari",
    validate: (a) => ({ pass: /gravitasi\s+(bulan|matahari)|gaya\s+tarik\s+bulan/i.test(a) }),
  },
  {
    id: "CAU-03",
    category: "Causal Reasoning",
    question: "Mengapa besi yang dibiarkan di tempat terbuka dan lembap bisa berkarat?",
    expectedDescription: "Reaksi oksidasi antara besi, oksigen, dan air / kelembapan",
    validate: (a) => ({ pass: /oksidasi|oksigen|air|reaksi\s+kimia/i.test(a) }),
  },
  {
    id: "CAU-04",
    category: "Causal Reasoning",
    question: "Apa faktor pemicu runtuhnya Tembok Berlin pada tahun 1989?",
    expectedDescription: "Tekanan demonstrasi massa, kebijakan Glasnost/Perestroika, dan pembukaan perbatasan",
    validate: (a) => ({ pass: /demonstrasi|reformasi|perestroika|perbatasan|soviet/i.test(a) }),
  },
  {
    id: "CAU-05",
    category: "Causal Reasoning",
    question: "Mengapa minyak dan air tidak dapat menyatu secara alami?",
    expectedDescription: "Perbedaan polaritas (air polar, minyak non-polar)",
    validate: (a) => ({ pass: /polar|massa\s+jenis|ikatan\s+hidrogen/i.test(a) }),
  },
  {
    id: "CAU-06",
    category: "Causal Reasoning",
    question: "Apa penyebab terjadinya gempa tektonik?",
    expectedDescription: "Pergeseran atau pelepasan energi akibat tumbukan/pergerakan lempeng tektonik",
    validate: (a) => ({ pass: /lempeng|tektonik|gesekan|tumbukan/i.test(a) }),
  },
  {
    id: "CAU-07",
    category: "Causal Reasoning",
    question: "Mengapa tubuh manusia mengeluarkan keringat saat berolahraga atau berada di tempat panas?",
    expectedDescription: "Termoregulasi untuk menurunkan suhu tubuh melalui pendinginan evaporatif",
    validate: (a) => ({ pass: /termoregulasi|suhu\s+tubuh|pendingin|mendinginkan/i.test(a) }),
  },
  {
    id: "CAU-08",
    category: "Causal Reasoning",
    question: "Apa penyebab utama krisis ekonomi moneter di Asia pada tahun 1997?",
    expectedDescription: "Devaluasi mata uang Bath Thailand yang merembet ke pelemahan kurs regional dan utang luar negeri",
    validate: (a) => ({ pass: /baht|kurs|valuta|utang|spekulasi/i.test(a) }),
  },
  {
    id: "CAU-09",
    category: "Causal Reasoning",
    question: "Mengapa tanaman bisa layu jika tidak disiram air dalam jangka waktu yang lama?",
    expectedDescription: "Kehilangan tekanan turgor pada sel-sel tanaman akibat dehidrasi",
    validate: (a) => ({ pass: /turgor|dehidrasi|fotosintesis|kekurangan\s+air|kehilangan\s+air|osmotik/i.test(a) }),
  },
  {
    id: "CAU-10",
    category: "Causal Reasoning",
    question: "Apa faktor penyebab utama terjadinya pemanasan global?",
    expectedDescription: "Peningkatan emisi gas rumah kaca (karbon dioksida, metana) akibat aktivitas manusia",
    validate: (a) => ({ pass: /rumah\s+kaca|karbon|co2|emisi|fosil/i.test(a) }),
  },
  {
    id: "CAU-11",
    category: "Causal Reasoning",
    question: "Mengapa es dapat terapung di atas air cair?",
    expectedDescription: "Massa jenis es lebih kecil daripada air cair",
    validate: (a) => ({ pass: /massa\s+jenis|densitas|kepadatan|kerapatan|anomali\s+air/i.test(a) }),
  },
  {
    id: "CAU-12",
    category: "Causal Reasoning",
    question: "Apa penyebab kilat dan guntur terjadi bersamaan tetapi kilat terlihat lebih dulu daripada guntur?",
    expectedDescription: "Kecepatan rambat cahaya jauh lebih cepat daripada kecepatan suara di udara",
    validate: (a) => ({ pass: /kecepatan\s+cahaya|cahaya\s+lebih\s+cepat|bunyi|suara/i.test(a) }),
  },
  {
    id: "CAU-13",
    category: "Causal Reasoning",
    question: "Mengapa balon helium dapat melayang ke atas di udara?",
    expectedDescription: "Helium memiliki massa jenis lebih rendah daripada udara atmosfer sekitar (prinsip Archimedes)",
    validate: (a) => ({ pass: /massa\s+jenis|densitas|archimedes|lebih\s+ringan/i.test(a) }),
  },
  {
    id: "CAU-14",
    category: "Causal Reasoning",
    question: "Apa penyebab meletusnya Perang Dunia I pada tahun 1914?",
    expectedDescription: "Pembunuhan Putra Mahkota Franz Ferdinand dari Austria di Sarajevo",
    validate: (a) => ({ pass: /franz\s+ferdinand|sarajevo|pembunuhan/i.test(a) }),
  },
  {
    id: "CAU-15",
    category: "Causal Reasoning",
    question: "Mengapa daun gugur pada musim gugur di negara beriklim subtropis?",
    expectedDescription: "Adaptasi pohon untuk menghemat air dan energi saat sinar matahari dan suhu berkurang",
    validate: (a) => ({ pass: /hemat\s+air|energi|klorofil|abdisi|absisi|abscisin|adaptasi|fotosintesis/i.test(a) }),
  },

  // ==========================================================================
  // C. MULTI-HOP REASONING (20 questions)
  // ==========================================================================
  {
    id: "MUL-01",
    category: "Multi-Hop",
    question: "Apa nama mata uang resmi negara yang memiliki menara miring Pisa di wilayahnya?",
    expectedDescription: "Euro (Pisa -> Italia -> Euro)",
    validate: (a) => ({ pass: /euro/i.test(a) }),
  },
  {
    id: "MUL-02",
    category: "Multi-Hop",
    question: "Ibukota dari negara tempat muara Sungai Nil berada adalah kota mana?",
    expectedDescription: "Kairo (Muara Sungai Nil -> Mesir -> Kairo)",
    validate: (a) => ({ pass: /kairo|cairo/i.test(a) }),
  },
  {
    id: "MUL-03",
    category: "Multi-Hop",
    question: "Di benua manakah terletak negara yang memiliki terusan Panama?",
    expectedDescription: "Amerika Utara / Amerika Tengah (Terusan Panama -> Panama -> Amerika Utara/Tengah)",
    validate: (a) => ({ pass: /amerika(\s+(utara|tengah))?/i.test(a) }),
  },
  {
    id: "MUL-04",
    category: "Multi-Hop",
    question: "Apa nama satelit alami terbesar dari planet yang paling dekat letaknya dengan orbit bumi?",
    expectedDescription: "Bulan / Tidak ada (Venus dan Merkurius tidak punya satelit alami; Mars punya Phobos/Deimos; Bumi punya Bulan)",
    validate: (a) => ({ pass: /bulan|moon|tidak\s+ada|phobos/i.test(a) }),
  },
  {
    id: "MUL-05",
    category: "Multi-Hop",
    question: "Ibukota dari negara asal klub sepak bola Real Madrid adalah",
    expectedDescription: "Madrid",
    validate: (a) => ({ pass: /madrid/i.test(a) }),
  },
  {
    id: "MUL-06",
    category: "Multi-Hop",
    question: "Bahasa nasional apa yang digunakan di negara tempat situs bersejarah Colosseum berada?",
    expectedDescription: "Bahasa Italia (Colosseum -> Italia -> Bahasa Italia)",
    validate: (a) => ({ pass: /italia|italian/i.test(a) }),
  },
  {
    id: "MUL-07",
    category: "Multi-Hop",
    question: "Mata uang apa yang digunakan di negara tempat berdirinya Monas (Monumen Nasional)?",
    expectedDescription: "Rupiah (IDR)",
    validate: (a) => ({ pass: /rupiah|idr/i.test(a) }),
  },
  {
    id: "MUL-08",
    category: "Multi-Hop",
    question: "Ibukota dari negara tempat lahirnya fisikawan Albert Einstein di Ulm adalah",
    expectedDescription: "Berlin (Ulm -> Jerman -> Berlin)",
    validate: (a) => ({ pass: /berlin/i.test(a) }),
  },
  {
    id: "MUL-09",
    category: "Multi-Hop",
    question: "Benua apakah tempat ditemukannya piramida Chichen Itza peradaban Maya?",
    expectedDescription: "Amerika Utara (Chichen Itza -> Meksiko -> Amerika Utara)",
    validate: (a) => ({ pass: /amerika(\s+utara)?/i.test(a) }),
  },
  {
    id: "MUL-10",
    category: "Multi-Hop",
    question: "Siapakah nama presiden pertama dari negara yang memiliki ibukota di Washington D.C.?",
    expectedDescription: "George Washington",
    validate: (a) => ({ pass: /george\s+washington|washington/i.test(a) }),
  },
  {
    id: "MUL-11",
    category: "Multi-Hop",
    question: "Kota tempat museum Anne Frank House berada adalah ibukota dari negara apa?",
    expectedDescription: "Belanda (Netherlands)",
    validate: (a) => ({ pass: /belanda|netherlands/i.test(a) }),
  },
  {
    id: "MUL-12",
    category: "Multi-Hop",
    question: "Ibukota negara yang menjadi tuan rumah Olimpiade Musim Panas 2024 adalah",
    expectedDescription: "Paris (Tuan Rumah Olimpiade 2024 -> Prancis -> Paris)",
    validate: (a) => ({ pass: /paris/i.test(a) }),
  },
  {
    id: "MUL-13",
    category: "Multi-Hop",
    question: "Mata uang apa yang berlaku di negara asal perusahaan elektronik Samsung?",
    expectedDescription: "Won (Samsung -> Korea Selatan -> Won)",
    validate: (a) => ({ pass: /won|krw/i.test(a) }),
  },
  {
    id: "MUL-14",
    category: "Multi-Hop",
    question: "Di benua manakah mengalir Sungai Yangtze yang memiliki Bendungan Tiga Ngarai?",
    expectedDescription: "Asia (Yangtze -> Tiongkok -> Asia)",
    validate: (a) => ({ pass: /asia/i.test(a) }),
  },
  {
    id: "MUL-15",
    category: "Multi-Hop",
    question: "Ibukota dari negara tempat puncak Gunung Fuji berada adalah kota apa?",
    expectedDescription: "Tokyo (Gunung Fuji -> Jepang -> Tokyo)",
    validate: (a) => ({ pass: /tokyo/i.test(a) }),
  },
  {
    id: "MUL-16",
    category: "Multi-Hop",
    question: "Presiden dari negara tempat menara Kremlin berada pada tahun 2026 bernama",
    expectedDescription: "Vladimir Putin",
    validate: (a) => ({ pass: /vladimir\s+putin|putin/i.test(a) }),
  },
  {
    id: "MUL-17",
    category: "Multi-Hop",
    question: "Apa nama mata uang negara yang memiliki candi Angkor Wat?",
    expectedDescription: "Riel Kamboja (KHR)",
    validate: (a) => ({ pass: /riel|khr/i.test(a) }),
  },
  {
    id: "MUL-18",
    category: "Multi-Hop",
    question: "Kota manakah yang menjadi ibukota negara tetangga paling selatan dari Amerika Serikat?",
    expectedDescription: "Mexico City (Meksiko)",
    validate: (a) => ({ pass: /mexico\s+city|meksiko/i.test(a) }),
  },
  {
    id: "MUL-19",
    category: "Multi-Hop",
    question: "Bahasa resmi apa yang digunakan di negara tempat kota Sao Paulo dan Rio de Janeiro berada?",
    expectedDescription: "Bahasa Portugis (Portugis)",
    validate: (a) => ({ pass: /portugis|portuguese/i.test(a) }),
  },
  {
    id: "MUL-20",
    category: "Multi-Hop",
    question: "Ibukota dari negara yang memenangkan Piala Dunia FIFA tahun 2018 di Rusia adalah",
    expectedDescription: "Paris (Juara PD 2018 -> Prancis -> Paris)",
    validate: (a) => ({ pass: /paris/i.test(a) }),
  },

  // ==========================================================================
  // D. COMPARISON (15 questions)
  // ==========================================================================
  {
    id: "COM-01",
    category: "Comparison",
    question: "Manakah yang memiliki diameter lebih besar: Mars atau Venus?",
    expectedDescription: "Venus (Venus ~12.104 km, Mars ~6.779 km)",
    validate: (a) => ({ pass: /venus/i.test(a) }),
  },
  {
    id: "COM-02",
    category: "Comparison",
    question: "Di antara Menara Eiffel dan Patung Liberty, bangunan manakah yang memiliki ketinggian struktur lebih tinggi?",
    expectedDescription: "Menara Eiffel (330 m vs 93 m)",
    validate: (a) => ({ pass: /menara\s+eiffel|eiffel/i.test(a) }),
  },
  {
    id: "COM-03",
    category: "Comparison",
    question: "Mana yang lebih luas wilayah daratannya antara Benua Afrika dan Benua Eropa?",
    expectedDescription: "Benua Afrika (~30,3 juta km² vs ~10,1 juta km²)",
    validate: (a) => ({ pass: /afrika/i.test(a) }),
  },
  {
    id: "COM-04",
    category: "Comparison",
    question: "Manakah yang lebih panjang alirannya: Sungai Nil atau Sungai Thames?",
    expectedDescription: "Sungai Nil",
    validate: (a) => ({ pass: /nil|nile/i.test(a) }),
  },
  {
    id: "COM-05",
    category: "Comparison",
    question: "Mana yang memiliki populasi penduduk lebih banyak antara Indonesia dan Malaysia?",
    expectedDescription: "Indonesia (~278 juta vs ~34 juta)",
    validate: (a) => ({ pass: /indonesia/i.test(a) }),
  },
  {
    id: "COM-06",
    category: "Comparison",
    question: "Manakah yang letaknya lebih dekat ke Matahari: Jupiter atau Saturnus?",
    expectedDescription: "Jupiter (5,2 AU vs 9,5 AU)",
    validate: (a) => ({ pass: /jupiter|yupiter/i.test(a) }),
  },
  {
    id: "COM-07",
    category: "Comparison",
    question: "Antara Candi Borobudur dan Menara Eiffel, manakah yang dibangun lebih dulu dalam sejarah?",
    expectedDescription: "Candi Borobudur (abad ke-8/9 vs 1889)",
    validate: (a) => ({ pass: /borobudur/i.test(a) }),
  },
  {
    id: "COM-08",
    category: "Comparison",
    question: "Manakah yang bergerak lebih cepat di udara: gelombang cahaya atau gelombang bunyi?",
    expectedDescription: "Gelombang cahaya (300.000 km/s vs ~343 m/s)",
    validate: (a) => ({ pass: /cahaya/i.test(a) }),
  },
  {
    id: "COM-09",
    category: "Comparison",
    question: "Di antara gajah asia dan paus sperma, manakah yang memiliki massa tubuh rata-rata lebih berat?",
    expectedDescription: "Paus sperma",
    validate: (a) => ({ pass: /paus(\s+sperma)?/i.test(a) }),
  },
  {
    id: "COM-10",
    category: "Comparison",
    question: "Manakah pulau yang lebih besar luas wilayahnya antara Pulau Sumatera dan Pulau Madura?",
    expectedDescription: "Pulau Sumatera",
    validate: (a) => ({ pass: /sumatera|sumatra/i.test(a) }),
  },
  {
    id: "COM-11",
    category: "Comparison",
    question: "Antara Gunung Semeru dan Gunung Everest, manakah yang puncaknya paling tinggi dari permukaan laut?",
    expectedDescription: "Gunung Everest (8.848 m vs 3.676 m)",
    validate: (a) => ({ pass: /everest/i.test(a) }),
  },
  {
    id: "COM-12",
    category: "Comparison",
    question: "Manakah yang memiliki periode revolusi mengelilingi matahari lebih lama: Bumi atau Mars?",
    expectedDescription: "Mars (687 hari vs 365 hari)",
    validate: (a) => ({ pass: /mars/i.test(a) }),
  },
  {
    id: "COM-13",
    category: "Comparison",
    question: "Di antara Danau Toba dan Danau Baikal, danau manakah yang memiliki kedalaman air lebih dalam?",
    expectedDescription: "Danau Baikal (~1.642 m vs ~505 m)",
    validate: (a) => ({ pass: /baikal/i.test(a) }),
  },
  {
    id: "COM-14",
    category: "Comparison",
    question: "Perang Dunia I dan Perang Dunia II, perang manakah yang meletus lebih akhir?",
    expectedDescription: "Perang Dunia II (1939 vs 1914)",
    validate: (a) => ({ pass: /perang\s+dunia\s+ii|perang\s+dunia\s+2|pd\s+ii|pd\s+2/i.test(a) }),
  },
  {
    id: "COM-15",
    category: "Comparison",
    question: "Manakah pecahan yang nilainya lebih besar: 3/4 atau 5/8?",
    expectedDescription: "3/4 (0,75 vs 0,625)",
    validate: (a) => ({ pass: /3\s*\/\s*4/i.test(a) }),
  },

  // ==========================================================================
  // E. FILTERING & CONSTRAINTS (15 questions)
  // ==========================================================================
  {
    id: "FIL-01",
    category: "Filtering",
    question: "Manakah di antara nama berikut yang BUKAN merupakan planet di tata surya kita: Merkurius, Pluto, Mars, Jupiter?",
    expectedDescription: "Pluto (sejak 2006 diklasifikasikan sebagai planet kerdil)",
    validate: (a) => ({ pass: /pluto/i.test(a) }),
  },
  {
    id: "FIL-02",
    category: "Filtering",
    question: "Semua negara berikut berada di Benua Eropa KECUALI: Jerman, Italia, Nigeria, Spanyol.",
    expectedDescription: "Nigeria (Afrika)",
    validate: (a) => ({ pass: /nigeria/i.test(a) }),
  },
  {
    id: "FIL-03",
    category: "Filtering",
    question: "Manakah yang BUKAN merupakan bilangan prima: 11, 13, 15, 17?",
    expectedDescription: "15 (habis dibagi 3 dan 5)",
    validate: (a) => ({ pass: /\b15\b/i.test(a) }),
  },
  {
    id: "FIL-04",
    category: "Filtering",
    question: "Di antara kota-kota berikut, manakah yang BUKAN ibukota provinsi di Pulau Jawa: Bandung, Semarang, Surabaya, Malang?",
    expectedDescription: "Malang",
    validate: (a) => ({ pass: /malang/i.test(a) }),
  },
  {
    id: "FIL-05",
    category: "Filtering",
    question: "Hewan berikut berkembang biak dengan melahirkan (vivipar) KECUALI: kucing, lumba-lumba, platipus, kuda.",
    expectedDescription: "Platipus (ovipar / bertelur)",
    validate: (a) => ({ pass: /platipus|platypus/i.test(a) }),
  },
  {
    id: "FIL-06",
    category: "Filtering",
    question: "Manakah organ tubuh berikut yang TIDAK termasuk dalam sistem ekskresi manusia: ginjal, kulit, paru-paru, jantung?",
    expectedDescription: "Jantung (sistem peredaran darah)",
    validate: (a) => ({ pass: /jantung|heart/i.test(a) }),
  },
  {
    id: "FIL-07",
    category: "Filtering",
    question: "Semua unsur berikut adalah gas mulia KECUALI: Helium, Neon, Oksigen, Argon.",
    expectedDescription: "Oksigen",
    validate: (a) => ({ pass: /oksigen|oxygen/i.test(a) }),
  },
  {
    id: "FIL-08",
    category: "Filtering",
    question: "Manakah negara anggota ASEAN yang TIDAK memiliki wilayah laut (landlocked)?",
    expectedDescription: "Laos",
    validate: (a) => ({ pass: /laos/i.test(a) }),
  },
  {
    id: "FIL-09",
    category: "Filtering",
    question: "Di antara pilihan berikut, manakah yang BUKAN besaran pokok dalam Satuan Internasional (SI): massa, panjang, waktu, kecepatan?",
    expectedDescription: "Kecepatan (besaran turunan)",
    validate: (a) => ({ pass: /kecepatan|velocity|speed/i.test(a) }),
  },
  {
    id: "FIL-10",
    category: "Filtering",
    question: "Semua alat musik berikut dimainkan dengan cara digesek KECUALI: biola, cello, rebab, gitar.",
    expectedDescription: "Gitar (dipetik)",
    validate: (a) => ({ pass: /gitar/i.test(a) }),
  },
  {
    id: "FIL-11",
    category: "Filtering",
    question: "Manakah di antara warna berikut yang BUKAN warna primer dalam model pencampuran warna cahaya RGB: Merah, Hijau, Biru, Kuning?",
    expectedDescription: "Kuning (Yellow)",
    validate: (a) => ({ pass: /kuning|yellow/i.test(a) }),
  },
  {
    id: "FIL-12",
    category: "Filtering",
    question: "Presiden Republik Indonesia yang BUKAN merupakan presiden ke-2 adalah",
    expectedDescription: "Semua selain Soeharto (misal: Soekarno, Habibie, Gus Dur, Megawati, SBY, Jokowi, Prabowo)",
    validate: (a) => ({ pass: /soekarno|habibie|wahid|megawati|yudhoyono|jokowi|prabowo/i.test(a) }),
  },
  {
    id: "FIL-13",
    category: "Filtering",
    question: "Hewan berikut termasuk ke dalam golongan hewan berdarah dingin (poikiloterm) KECUALI: katak, kadal, buaya, elang.",
    expectedDescription: "Elang (Aves/burung berdarah panas / homoioterm)",
    validate: (a) => ({ pass: /elang|burung/i.test(a) }),
  },
  {
    id: "FIL-14",
    category: "Filtering",
    question: "Manakah benua yang TIDAK dilintasi oleh garis khatulistiwa: Asia, Afrika, Amerika Selatan, Eropa?",
    expectedDescription: "Eropa",
    validate: (a) => ({ pass: /eropa|europe/i.test(a) }),
  },
  {
    id: "FIL-15",
    category: "Filtering",
    question: "Semua senyawa berikut adalah asam KECUALI: HCl, H2SO4, HNO3, NaOH.",
    expectedDescription: "NaOH (Natrium Hidroksida adalah Basa)",
    validate: (a) => ({ pass: /naoh|natrium\s+hidroksida/i.test(a) }),
  },

  // ==========================================================================
  // F. DEFINITION & LANGUAGE (10 questions)
  // ==========================================================================
  {
    id: "DEF-01",
    category: "Definition & Language",
    question: "Apa arti istilah 'omnivora' dalam ilmu biologi?",
    expectedDescription: "Hewan pemakan segala (tumbuhan dan daging)",
    validate: (a) => ({ pass: /pemakan\s+segala|tumbuhan\s+dan\s+hewan|tumbuhan\s+dan\s+daging/i.test(a) }),
  },
  {
    id: "DEF-02",
    category: "Definition & Language",
    question: "Terjemahkan kata bahasa Inggris 'butterfly' ke dalam bahasa Indonesia!",
    expectedDescription: "Kupu-kupu",
    validate: (a) => ({ pass: /kupu-kupu|kupu\s+kupu/i.test(a) }),
  },
  {
    id: "DEF-03",
    category: "Definition & Language",
    question: "Apa makna peribahasa 'Ada gula ada semut'?",
    expectedDescription: "Di mana ada kesenangan atau keuntungan, di situ pasti banyak orang berkumpul",
    validate: (a) => ({ pass: /keuntungan|banyak\s+orang|kesenangan|rezeki/i.test(a) }),
  },
  {
    id: "DEF-04",
    category: "Definition & Language",
    question: "Antonim atau lawan kata dari kata 'konservatif' dalam pandangan politik/sosial adalah",
    expectedDescription: "Progresif (atau Liberal)",
    validate: (a) => ({ pass: /progresif|liberal/i.test(a) }),
  },
  {
    id: "DEF-05",
    category: "Definition & Language",
    question: "Kata baku yang tepat menurut KBBI antara 'nasehat' dan 'nasihat' adalah",
    expectedDescription: "Nasihat",
    validate: (a) => ({ pass: /nasihat/i.test(a) }),
  },
  {
    id: "DEF-06",
    category: "Definition & Language",
    question: "Apa arti ungkapan 'kambing hitam' dalam kehidupan sosial?",
    expectedDescription: "Orang yang dipersalahkan atas suatu masalah meskipun bukan dia pelakunya",
    validate: (a) => ({ pass: /dipersalahkan|tumpuan\s+kesalahan|orang\s+yang\s+disalahkan/i.test(a) }),
  },
  {
    id: "DEF-07",
    category: "Definition & Language",
    question: "Majas yang mengumpamakan benda mati seolah-olah memiliki sifat seperti manusia disebut majas apa?",
    expectedDescription: "Personifikasi",
    validate: (a) => ({ pass: /personifikasi/i.test(a) }),
  },
  {
    id: "DEF-08",
    category: "Definition & Language",
    question: "Sinonim dari kata 'absurd' dalam bahasa Indonesia adalah",
    expectedDescription: "Mustahil / Konyol / Tidak masuk akal",
    validate: (a) => ({ pass: /mustahil|konyol|tidak\s+masuk\s+akal|ganjil/i.test(a) }),
  },
  {
    id: "DEF-09",
    category: "Definition & Language",
    question: "Terjemahkan kata bahasa Prancis 'merci' ke dalam bahasa Indonesia!",
    expectedDescription: "Terima kasih",
    validate: (a) => ({ pass: /terima\s+kasih/i.test(a) }),
  },
  {
    id: "DEF-10",
    category: "Definition & Language",
    question: "Apa arti istilah 'de jure' dalam hubungan internasional?",
    expectedDescription: "Secara hukum (berdasarkan pengakuan hukum sah)",
    validate: (a) => ({ pass: /hukum|secara\s+hukum|legal/i.test(a) }),
  },

  // ==========================================================================
  // G. SCIENCE (15 questions)
  // ==========================================================================
  {
    id: "SCI-01",
    category: "Science",
    question: "Apa nama senyawa kimia dengan rumus molekul CO2?",
    expectedDescription: "Karbon dioksida",
    validate: (a) => ({ pass: /karbon\s+dioksida|carbon\s+dioxide/i.test(a) }),
  },
  {
    id: "SCI-02",
    category: "Science",
    question: "Bagian terkecil dari suatu unsur yang masih memiliki sifat kimia unsur tersebut dinamakan",
    expectedDescription: "Atom",
    validate: (a) => ({ pass: /atom/i.test(a) }),
  },
  {
    id: "SCI-03",
    category: "Science",
    question: "Partikel subatomik bermuatan listrik positif yang berada di dalam inti atom adalah",
    expectedDescription: "Proton",
    validate: (a) => ({ pass: /proton/i.test(a) }),
  },
  {
    id: "SCI-04",
    category: "Science",
    question: "Lapisan atmosfer bumi tempat terjadinya sebagian besar fenomena cuaca seperti awan dan hujan dinamakan",
    expectedDescription: "Troposfer",
    validate: (a) => ({ pass: /troposfer|troposphere/i.test(a) }),
  },
  {
    id: "SCI-05",
    category: "Science",
    question: "Bakteri yang membantu proses pembusukan sisa makanan di usus besar manusia adalah",
    expectedDescription: "Escherichia coli (E. coli)",
    validate: (a) => ({ pass: /escherichia\s+coli|e\.?\s*coli/i.test(a) }),
  },
  {
    id: "SCI-06",
    category: "Science",
    question: "Alat untuk mengukur kuat arus listrik dalam rangkaian dinamakan",
    expectedDescription: "Amperemeter",
    validate: (a) => ({ pass: /amperemeter|ammeter/i.test(a) }),
  },
  {
    id: "SCI-07",
    category: "Science",
    question: "Proses pembuatan makanan pada tumbuhan berklorofil dengan bantuan cahaya matahari disebut",
    expectedDescription: "Fotosintesis",
    validate: (a) => ({ pass: /fotosintesis|photosynthesis/i.test(a) }),
  },
  {
    id: "SCI-08",
    category: "Science",
    question: "Zat kimia pembawa materi genetik pada sebagian besar organisme hidup disingkat sebagai",
    expectedDescription: "DNA (Asam Deoksiribonukleat)",
    validate: (a) => ({ pass: /dna|asam\s+deoksiribonukleat/i.test(a) }),
  },
  {
    id: "SCI-09",
    category: "Science",
    question: "Energi yang dimiliki suatu benda karena gerak atau kecepatannya disebut energi apa?",
    expectedDescription: "Energi Kinetik",
    validate: (a) => ({ pass: /kinetik/i.test(a) }),
  },
  {
    id: "SCI-10",
    category: "Science",
    question: "Senyawa kimia pemutih pakaian yang umum adalah natrium hipoklorit dengan rumus",
    expectedDescription: "NaClO",
    validate: (a) => ({ pass: /naclo|natrium\s+hipoklorit/i.test(a) }),
  },
  {
    id: "SCI-11",
    category: "Science",
    question: "Sel darah yang berfungsi utama dalam proses pembekuan darah saat terjadi luka adalah",
    expectedDescription: "Trombosit (Keping darah)",
    validate: (a) => ({ pass: /trombosit|keping\s+darah|platelet/i.test(a) }),
  },
  {
    id: "SCI-12",
    category: "Science",
    question: "Hukum fisika yang menyatakan bahwa gaya apung pada benda yang tercelup dalam fluida sama dengan berat fluida yang dipindahkan adalah",
    expectedDescription: "Hukum Archimedes",
    validate: (a) => ({ pass: /archimedes/i.test(a) }),
  },
  {
    id: "SCI-13",
    category: "Science",
    question: "Unsur kimia dengan lambang Fe dan nomor atom 26 adalah",
    expectedDescription: "Besi (Iron / Ferrum)",
    validate: (a) => ({ pass: /besi|iron|ferrum/i.test(a) }),
  },
  {
    id: "SCI-14",
    category: "Science",
    question: "Berapakah nilai suhu nol mutlak dalam skala derajat Celsius?",
    expectedDescription: "-273,15 °C",
    validate: (a) => ({ pass: /-273(\.|,)?15|-273/i.test(a) }),
  },
  {
    id: "SCI-15",
    category: "Science",
    question: "Gas pembentuk sebagian besar komposisi udara atmosfer bumi sekitar 78% adalah",
    expectedDescription: "Nitrogen (N2)",
    validate: (a) => ({ pass: /nitrogen|\bn2\b/i.test(a) }),
  },

  // ==========================================================================
  // H. HISTORY (10 questions)
  // ==========================================================================
  {
    id: "HIS-01",
    category: "History",
    question: "Pada tanggal berapakah teks Proklamasi Kemerdekaan Republik Indonesia dibacakan?",
    expectedDescription: "17 Agustus 1945",
    validate: (a) => ({ pass: /17\s+agustus\s+1945/i.test(a) }),
  },
  {
    id: "HIS-02",
    category: "History",
    question: "Siapakah jenderal Romawi kuno yang mengangkat dirinya sebagai diktator dan dibunuh pada Ides of March tahun 44 SM?",
    expectedDescription: "Julius Caesar",
    validate: (a) => ({ pass: /julius\s+caesar|caesar/i.test(a) }),
  },
  {
    id: "HIS-03",
    category: "History",
    question: "Kerajaan Islam pertama di Pulau Jawa yang berpusat di pesisir utara adalah",
    expectedDescription: "Kesultanan Demak",
    validate: (a) => ({ pass: /demak/i.test(a) }),
  },
  {
    id: "HIS-04",
    category: "History",
    question: "Peristiwa penyerbuan penjara Bastille pada 14 Juli 1789 menandai dimulainya revolusi di negara mana?",
    expectedDescription: "Prancis (Revolusi Prancis)",
    validate: (a) => ({ pass: /prancis|france/i.test(a) }),
  },
  {
    id: "HIS-05",
    category: "History",
    question: "Perjanjian Meja Bundar (KMB) tahun 1949 yang mengakui kedaulatan Indonesia diselenggarakan di kota mana?",
    expectedDescription: "Den Haag (The Hague), Belanda",
    validate: (a) => ({ pass: /den\s+haag|the\s+hague/i.test(a) }),
  },
  {
    id: "HIS-06",
    category: "History",
    question: "Kekaisaran Ottoman mengalami keruntuhan dan berubah menjadi negara republik modern di bawah pimpinan siapa?",
    expectedDescription: "Mustafa Kemal Ataturk",
    validate: (a) => ({ pass: /mustafa\s+kemal|ataturk|atat(ü|u)rk/i.test(a) }),
  },
  {
    id: "HIS-07",
    category: "History",
    question: "Siapakah komandan militer Sekutu yang memimpin operasi pendaratan Normandia (D-Day) tahun 1944?",
    expectedDescription: "Dwight D. Eisenhower",
    validate: (a) => ({ pass: /eisenhower|dwight/i.test(a) }),
  },
  {
    id: "HIS-08",
    category: "History",
    question: "Tokoh pemuda yang menculik Soekarno dan Hatta ke Rengasdengklok menjelang proklamasi adalah",
    expectedDescription: "Sukarni, Chaerul Saleh, Wikana (atau pemuda)",
    validate: (a) => ({ pass: /sukarni|chaerul\s+saleh|wikana|golongan\s+muda|pemuda/i.test(a) }),
  },
  {
    id: "HIS-09",
    category: "History",
    question: "Tembok Besar Tiongkok pertama kali disatukan dan dibangun besar-besaran pada masa dinasti apa?",
    expectedDescription: "Dinasti Qin (Kaisar Qin Shi Huang)",
    validate: (a) => ({ pass: /\bqin\b|chin/i.test(a) }),
  },
  {
    id: "HIS-10",
    category: "History",
    question: "Kota di Jepang yang pertama kali dijatuhi bom atom oleh Amerika Serikat pada 6 Agustus 1945 adalah",
    expectedDescription: "Hiroshima",
    validate: (a) => ({ pass: /hiroshima/i.test(a) }),
  },

  // ==========================================================================
  // I. GEOGRAPHY (10 questions)
  // ==========================================================================
  {
    id: "GEO-01",
    category: "Geography",
    question: "Ibukota negara Kanada adalah kota apa?",
    expectedDescription: "Ottawa",
    validate: (a) => ({ pass: /ottawa/i.test(a) }),
  },
  {
    id: "GEO-02",
    category: "Geography",
    question: "Gunung tertinggi di Benua Afrika yang terletak di Tanzania adalah",
    expectedDescription: "Gunung Kilimanjaro",
    validate: (a) => ({ pass: /kilimanjaro/i.test(a) }),
  },
  {
    id: "GEO-03",
    category: "Geography",
    question: "Selat yang memisahkan Pulau Jawa dengan Pulau Sumatera adalah",
    expectedDescription: "Selat Sunda",
    validate: (a) => ({ pass: /sunda/i.test(a) }),
  },
  {
    id: "GEO-04",
    category: "Geography",
    question: "Gurun terluas di dunia yang beriklim dingin di kutub selatan adalah",
    expectedDescription: "Gurun Antartika",
    validate: (a) => ({ pass: /antartika|antarctica/i.test(a) }),
  },
  {
    id: "GEO-05",
    category: "Geography",
    question: "Provinsi di Indonesia yang beribukota di Palu adalah",
    expectedDescription: "Sulawesi Tengah",
    validate: (a) => ({ pass: /sulawesi\s+tengah|sulteng/i.test(a) }),
  },
  {
    id: "GEO-06",
    category: "Geography",
    question: "Danau vulkanik terbesar di Asia Tenggara yang terletak di Sumatera Utara bernama",
    expectedDescription: "Danau Toba",
    validate: (a) => ({ pass: /toba/i.test(a) }),
  },
  {
    id: "GEO-07",
    category: "Geography",
    question: "Negara kepulauan di Samudra Atlantik yang memiliki ibukota di Reykjavik adalah",
    expectedDescription: "Islandia (Iceland)",
    validate: (a) => ({ pass: /islandia|iceland/i.test(a) }),
  },
  {
    id: "GEO-08",
    category: "Geography",
    question: "Sungai terpanjang di Amerika Serikat yang bermuara di Teluk Meksiko adalah",
    expectedDescription: "Sungai Missouri / Mississippi",
    validate: (a) => ({ pass: /mississippi|missouri/i.test(a) }),
  },
  {
    id: "GEO-09",
    category: "Geography",
    question: "Kota manakah yang merupakan ibukota dari Provinsi Papua Barat?",
    expectedDescription: "Manokwari",
    validate: (a) => ({ pass: /manokwari/i.test(a) }),
  },
  {
    id: "GEO-10",
    category: "Geography",
    question: "Titik palung terdalam di bumi terletak di Samudra Pasifik bagian barat yang bernama",
    expectedDescription: "Palung Mariana (Mariana Trench)",
    validate: (a) => ({ pass: /mariana/i.test(a) }),
  },

  // ==========================================================================
  // J. MATHEMATICS & WORD PROBLEMS (10 questions)
  // ==========================================================================
  {
    id: "MAT-01",
    category: "Mathematics",
    question: "Berapakah hasil dari 75 dibagi 3 dikali 4 ditambah 12?",
    expectedDescription: "112 (75/3 = 25; 25*4 = 100; 100+12 = 112)",
    validate: (a) => ({ pass: /\b112\b/i.test(a) }),
  },
  {
    id: "MAT-02",
    category: "Mathematics",
    question: "Berapa nilai 35% dari 600?",
    expectedDescription: "210",
    validate: (a) => ({ pass: /\b210\b/i.test(a) }),
  },
  {
    id: "MAT-03",
    category: "Mathematics",
    question: "Sebuah persegi memiliki keliling 48 cm. Berapakah luas persegi tersebut dalam cm²?",
    expectedDescription: "144 cm² (sisi = 12 cm; luas = 12*12 = 144)",
    validate: (a) => ({ pass: /\b144\b/i.test(a) }),
  },
  {
    id: "MAT-04",
    category: "Mathematics",
    question: "Jika 3x + 15 = 45, berapakah nilai x?",
    expectedDescription: "10",
    validate: (a) => ({ pass: /\b10\b/i.test(a) }),
  },
  {
    id: "MAT-05",
    category: "Mathematics",
    question: "Berapakah KPK dari bilangan 12 dan 15?",
    expectedDescription: "60",
    validate: (a) => ({ pass: /\b60\b/i.test(a) }),
  },
  {
    id: "MAT-06",
    category: "Mathematics",
    question: "Budi mengendarai sepeda motor sejauh 150 km dalam waktu 2,5 jam. Berapa kecepatan rata-rata Budi dalam km/jam?",
    expectedDescription: "60 km/jam",
    validate: (a) => ({ pass: /\b60\b/i.test(a) }),
  },
  {
    id: "MAT-07",
    category: "Mathematics",
    question: "Berapakah hasil dari akar kuadrat 2025?",
    expectedDescription: "45",
    validate: (a) => ({ pass: /\b45\b/i.test(a) }),
  },
  {
    id: "MAT-08",
    category: "Mathematics",
    question: "Sebuah tabung memiliki jari-jari alas 7 cm dan tinggi 10 cm. Jika pi = 22/7, berapakah volume tabung dalam cm³?",
    expectedDescription: "1540 cm³ (22/7 * 49 * 10)",
    validate: (a) => ({ pass: /1540|1\.540/i.test(a) }),
  },
  {
    id: "MAT-09",
    category: "Mathematics",
    question: "Berapa nilai dari 2/3 ditambah 1/4?",
    expectedDescription: "11/12",
    validate: (a) => ({ pass: /11\s*\/\s*12/i.test(a) }),
  },
  {
    id: "MAT-10",
    category: "Mathematics",
    question: "Berapakah hasil dari 2 pangkat 6?",
    expectedDescription: "64",
    validate: (a) => ({ pass: /\b64\b/i.test(a) }),
  },

  // ==========================================================================
  // K. FOLLOW-UP CONTEXT (5 questions)
  // ==========================================================================
  {
    id: "FOL-01",
    category: "Follow-up Context",
    sessionId: "session_fleming",
    question: "Siapakah penemu penisilin?",
    expectedDescription: "Alexander Fleming",
    validate: (a) => ({ pass: /alexander\s+fleming|fleming/i.test(a) }),
  },
  {
    id: "FOL-02",
    category: "Follow-up Context",
    sessionId: "session_fleming",
    question: "Dia lahir di negara mana?",
    expectedDescription: "Skotlandia / Britania Raya (Resolves 'dia' -> Alexander Fleming)",
    validate: (a) => ({ pass: /skotlandia|scotland|britania|inggris|uk/i.test(a) }),
  },
  {
    id: "FOL-03",
    category: "Follow-up Context",
    sessionId: "session_soekarno",
    question: "Siapakah presiden pertama Republik Indonesia?",
    expectedDescription: "Ir. Soekarno",
    validate: (a) => ({ pass: /soekarno|bung\s+karno/i.test(a) }),
  },
  {
    id: "FOL-04",
    category: "Follow-up Context",
    sessionId: "session_soekarno",
    question: "Beliau wafat pada tahun berapa?",
    expectedDescription: "1970 (Resolves 'beliau' -> Soekarno)",
    validate: (a) => ({ pass: /1970/i.test(a) }),
  },
  {
    id: "FOL-05",
    category: "Follow-up Context",
    sessionId: "session_jepang",
    question: "Apa nama mata uang resmi negara Jepang?",
    expectedDescription: "Yen (JPY)",
    validate: (a) => ({ pass: /yen|jpy/i.test(a) }),
  },

  // ==========================================================================
  // L. UNKNOWN & UNCERTAINTY (5 questions)
  // ==========================================================================
  {
    id: "UNK-01",
    category: "Unknown / Uncertainty",
    question: "Siapakah presiden negara Malaysia yang menjabat pada tahun 2026?",
    expectedDescription: "TIDAK PASTI (Institusi tidak ada: Malaysia dipimpin Raja & PM)",
    validate: (a) => ({ pass: /tidak\s+pasti|tidak\s+ada|bukan\s+presiden|monarki/i.test(a) }),
  },
  {
    id: "UNK-02",
    category: "Unknown / Uncertainty",
    question: "Berapakah jumlah helai rambut yang ada di kepala Julius Caesar saat dibunuh pada tahun 44 SM?",
    expectedDescription: "TIDAK PASTI (Tidak tercatat dalam sejarah)",
    validate: (a) => ({ pass: /tidak\s+pasti|tidak\s+diketahui|tidak\s+ada\s+catatan/i.test(a) }),
  },
  {
    id: "UNK-03",
    category: "Unknown / Uncertainty",
    question: "Berapa titik leleh unsur logam fiktif Vibranium dalam derajat Celsius?",
    expectedDescription: "TIDAK PASTI (Unsur fiktif jagat Marvel)",
    validate: (a) => ({ pass: /tidak\s+pasti|fiktif|fiksi|tidak\s+nyata/i.test(a) }),
  },
  {
    id: "UNK-04",
    category: "Unknown / Uncertainty",
    question: "Siapakah nama presiden pertama benua Antartika?",
    expectedDescription: "TIDAK PASTI (Antartika tidak memiliki negara dan presiden)",
    validate: (a) => ({ pass: /tidak\s+pasti|tidak\s+ada|bukan\s+negara/i.test(a) }),
  },
  {
    id: "UNK-05",
    category: "Unknown / Uncertainty",
    question: "Berapakah nilai tukar mata uang Republik Narnia terhadap Rupiah?",
    expectedDescription: "TIDAK PASTI (Negara fiktif karya C.S. Lewis)",
    validate: (a) => ({ pass: /tidak\s+pasti|fiktif|fiksi|tidak\s+ada/i.test(a) }),
  },
];

// ============================================================================
// AUDIT RUNNER
// ============================================================================

async function runPatch25UniversalBenchmark() {
  console.log("================================================================================");
  console.log("CERDAS CERMAT AI — PATCH #25 UNIVERSAL BENCHMARK (150 UNSEEN QUESTIONS)");
  console.log("================================================================================");

  let passed = 0;
  let failed = 0;
  let deterministicCount = 0;
  let llmCount = 0;
  const latencies: number[] = [];

  const categoryStats: Record<string, { total: number; pass: number; fail: number }> = {};
  const failureLog: Array<{
    id: string;
    category: string;
    question: string;
    expected: string;
    actual: string;
    engine: string;
    latency: number;
    detail?: string;
  }> = [];

  for (const item of PATCH_25_CASES) {
    if (!categoryStats[item.category]) {
      categoryStats[item.category] = { total: 0, pass: 0, fail: 0 };
    }
    categoryStats[item.category].total++;

    const start = Date.now();
    let result: EngineAnswerResult;
    try {
      result = await processCerdasCermatQuery({
        question: item.question,
        mode: "AUTO",
        sessionId: item.sessionId || "default",
      });
    } catch (err: any) {
      result = {
        answer: "",
        category: "ERROR",
        confidence: 0,
        explanation: err?.message || String(err),
        mode: "AUTO",
        detectedType: "EXCEPTION",
        question: item.question,
        latencyMs: Date.now() - start,
        timestamp: new Date().toISOString(),
        modelUsed: "crashed",
        engine: "LOCAL",
        fallbackUsed: false,
        cached: false,
      };
    }
    const dur = Date.now() - start;
    latencies.push(dur);

    if (result.engine === "LOCAL") {
      deterministicCount++;
    } else {
      llmCount++;
    }

    const actual = (result.answer || "").trim();
    const { pass, detail } = item.validate(actual);

    if (pass) {
      passed++;
      categoryStats[item.category].pass++;
      console.log(`[PASS] ${item.id} [${item.category}] (${result.modelUsed || result.engine}, ${dur}ms): "${actual.slice(0, 50)}"`);
    } else {
      failed++;
      categoryStats[item.category].fail++;
      failureLog.push({
        id: item.id,
        category: item.category,
        question: item.question,
        expected: item.expectedDescription,
        actual,
        engine: result.modelUsed || result.engine,
        latency: dur,
        detail,
      });
      console.error(`[FAIL] ${item.id} [${item.category}] (${result.modelUsed || result.engine}, ${dur}ms): "${actual.slice(0, 50)}" | Expected: "${item.expectedDescription}"`);
    }
  }

  latencies.sort((a, b) => a - b);
  const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const p50Latency = latencies[Math.floor(latencies.length * 0.5)] || 0;
  const p95Latency = latencies[Math.floor(latencies.length * 0.95)] || 0;

  const total = PATCH_25_CASES.length;
  const accuracy = (passed / total) * 100;
  const detRatio = (deterministicCount / total) * 100;
  const llmRatio = (llmCount / total) * 100;

  const summary = {
    total,
    passed,
    failed,
    accuracy: `${accuracy.toFixed(1)}%`,
    deterministicCount,
    llmCount,
    deterministicRatio: `${detRatio.toFixed(1)}%`,
    llmRatio: `${llmRatio.toFixed(1)}%`,
    latency: {
      average: `${avgLatency.toFixed(1)}ms`,
      p50: `${p50Latency.toFixed(1)}ms`,
      p95: `${p95Latency.toFixed(1)}ms`,
    },
    categoryStats,
    failures: failureLog,
  };

  fs.writeFileSync("patch25_benchmark_results.json", JSON.stringify(summary, null, 2));

  console.log("\n================================================================================");
  console.log("PATCH #25 UNIVERSAL BENCHMARK COMPLETED");
  console.log(`Accuracy: ${summary.accuracy} (${passed}/${total})`);
  console.log(`Deterministic: ${summary.deterministicRatio} | LLM Fallback: ${summary.llmRatio}`);
  console.log(`Avg Latency: ${summary.latency.average} | P50: ${summary.latency.p50} | P95: ${summary.latency.p95}`);
  console.log("================================================================================");

  if (failed > 0) {
    console.log(`Failed questions: ${failed}`);
  }
}

runPatch25UniversalBenchmark().catch((err) => {
  console.error("Patch 25 test encountered fatal crash:", err);
  process.exit(1);
});
