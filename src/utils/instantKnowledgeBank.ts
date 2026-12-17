/**
 * Instant Offline Cerdas Cermat Knowledge Bank (0-1 ms)
 * Location: src/utils/instantKnowledgeBank.ts
 *
 * Pure TypeScript deterministic knowledge lookup shared by both browser
 * (0ms live preview & instant submit) and server (local fast path).
 * Strictly avoids false positives on negation, riddles, traps, or live/temporal queries.
 */

import { solveCultureAndCivics } from './knowledge/cultureAndCivics';
import { solveScienceAndLanguage } from './knowledge/scienceAndLanguage';

export interface InstantFactHit {
  answer: string;
  explanation: string;
  category: string;
}

const UNSAFE_LOCAL_PATTERN =
  /\b(bukan|kecuali|selain|tidak\s+termasuk|salah\s+satu\s+yang\s+salah|sekarang|saat\s+ini|hari\s+ini|terbaru|terkini|tahun\s+ini|kemarin|besok|2026|2027|2028|live|klasemen|skor|kurs|harga|cuaca|menyalip|bahtera|musa|presiden\s+kerajaan|tebak|jebakan|ketik\s+ulang|salin\s+kalimat)\b/i;

// 1. 38 Provinsi Indonesia & Ibu Kota (termasuk pemekaran Papua)
const PROVINSI_IBUKOTA: Record<string, string> = {
  'aceh': 'Banda Aceh',
  'nanggroe aceh darussalam': 'Banda Aceh',
  'sumatera utara': 'Medan',
  'sumatra utara': 'Medan',
  'sumut': 'Medan',
  'sumatera barat': 'Padang',
  'sumatra barat': 'Padang',
  'sumbar': 'Padang',
  'riau': 'Pekanbaru',
  'kepulauan riau': 'Tanjungpinang',
  'kepri': 'Tanjungpinang',
  'jambi': 'Jambi',
  'sumatera selatan': 'Palembang',
  'sumatra selatan': 'Palembang',
  'sumsel': 'Palembang',
  'kepulauan bangka belitung': 'Pangkalpinang',
  'bangka belitung': 'Pangkalpinang',
  'babel': 'Pangkalpinang',
  'bengkulu': 'Bengkulu',
  'lampung': 'Bandar Lampung',
  'dki jakarta': 'Jakarta',
  'banten': 'Serang',
  'jawa barat': 'Bandung',
  'jabar': 'Bandung',
  'jawa tengah': 'Semarang',
  'jateng': 'Semarang',
  'di yogyakarta': 'Yogyakarta',
  'diy': 'Yogyakarta',
  'yogyakarta': 'Yogyakarta',
  'jawa timur': 'Surabaya',
  'jatim': 'Surabaya',
  'bali': 'Denpasar',
  'nusa tenggara barat': 'Mataram',
  'ntb': 'Mataram',
  'nusa tenggara timur': 'Kupang',
  'ntt': 'Kupang',
  'kalimantan barat': 'Pontianak',
  'kalbar': 'Pontianak',
  'kalimantan tengah': 'Palangka Raya',
  'kalteng': 'Palangka Raya',
  'kalimantan selatan': 'Banjarbaru',
  'kalsel': 'Banjarbaru',
  'kalimantan timur': 'Samarinda',
  'kaltim': 'Samarinda',
  'kalimantan utara': 'Tanjung Selor',
  'kaltara': 'Tanjung Selor',
  'sulawesi utara': 'Manado',
  'sulut': 'Manado',
  'gorontalo': 'Gorontalo',
  'sulawesi tengah': 'Palu',
  'sulteng': 'Palu',
  'sulawesi barat': 'Mamuju',
  'sulbar': 'Mamuju',
  'sulawesi selatan': 'Makassar',
  'sulsel': 'Makassar',
  'sulawesi tenggara': 'Kendari',
  'sultra': 'Kendari',
  'maluku': 'Ambon',
  'maluku utara': 'Sofifi',
  'malut': 'Sofifi',
  'papua': 'Jayapura',
  'papua barat': 'Manokwari',
  'papua selatan': 'Merauke',
  'papua tengah': 'Nabire',
  'papua pegunungan': 'Jayawijaya (Wamena)',
  'papua barat daya': 'Sorong',
};

// 2. Negara Dunia & ASEAN (Ibu Kota & Mata Uang)
const NEGARA_DATA: Record<string, { ibukota: string; mataUang: string }> = {
  'indonesia': { ibukota: 'Jakarta', mataUang: 'Rupiah (IDR)' },
  'malaysia': { ibukota: 'Kuala Lumpur', mataUang: 'Ringgit (MYR)' },
  'singapura': { ibukota: 'Singapura', mataUang: 'Dolar Singapura (SGD)' },
  'thailand': { ibukota: 'Bangkok', mataUang: 'Baht (THB)' },
  'filipina': { ibukota: 'Manila', mataUang: 'Peso Filipina (PHP)' },
  'brunei darussalam': { ibukota: 'Bandar Seri Begawan', mataUang: 'Dolar Brunei (BND)' },
  'brunei': { ibukota: 'Bandar Seri Begawan', mataUang: 'Dolar Brunei (BND)' },
  'vietnam': { ibukota: 'Hanoi', mataUang: 'Dong (VND)' },
  'laos': { ibukota: 'Vientiane', mataUang: 'Kip (LAK)' },
  'kamboja': { ibukota: 'Phnom Penh', mataUang: 'Riel (KHR)' },
  'myanmar': { ibukota: 'Naypyidaw', mataUang: 'Kyat (MMK)' },
  'timor leste': { ibukota: 'Dili', mataUang: 'Dolar AS (USD)' },
  'jepang': { ibukota: 'Tokyo', mataUang: 'Yen (JPY)' },
  'korea selatan': { ibukota: 'Seoul', mataUang: 'Won (KRW)' },
  'korea utara': { ibukota: 'Pyongyang', mataUang: 'Won Korea Utara (KPW)' },
  'china': { ibukota: 'Beijing', mataUang: 'Yuan / Renminbi (CNY)' },
  'tiongkok': { ibukota: 'Beijing', mataUang: 'Yuan / Renminbi (CNY)' },
  'india': { ibukota: 'New Delhi', mataUang: 'Rupee (INR)' },
  'pakistan': { ibukota: 'Islamabad', mataUang: 'Rupee Pakistan (PKR)' },
  'arab saudi': { ibukota: 'Riyadh', mataUang: 'Riyal (SAR)' },
  'uni emirat arab': { ibukota: 'Abu Dhabi', mataUang: 'Dirham (AED)' },
  'qatar': { ibukota: 'Doha', mataUang: 'Riyal Qatar (QAR)' },
  'turki': { ibukota: 'Ankara', mataUang: 'Lira (TRY)' },
  'iran': { ibukota: 'Teheran', mataUang: 'Rial Iran (IRR)' },
  'irak': { ibukota: 'Baghdad', mataUang: 'Dinar Irak (IQD)' },
  'amerika serikat': { ibukota: 'Washington, D.C.', mataUang: 'Dolar AS (USD)' },
  'inggris': { ibukota: 'London', mataUang: 'Poundsterling (GBP)' },
  'britania raya': { ibukota: 'London', mataUang: 'Poundsterling (GBP)' },
  'prancis': { ibukota: 'Paris', mataUang: 'Euro (EUR)' },
  'perancis': { ibukota: 'Paris', mataUang: 'Euro (EUR)' },
  'jerman': { ibukota: 'Berlin', mataUang: 'Euro (EUR)' },
  'italia': { ibukota: 'Roma', mataUang: 'Euro (EUR)' },
  'spanyol': { ibukota: 'Madrid', mataUang: 'Euro (EUR)' },
  'portugal': { ibukota: 'Lisbon', mataUang: 'Euro (EUR)' },
  'belanda': { ibukota: 'Amsterdam', mataUang: 'Euro (EUR)' },
  'belgia': { ibukota: 'Brussel', mataUang: 'Euro (EUR)' },
  'swiss': { ibukota: 'Bern', mataUang: 'Franc Swiss (CHF)' },
  'austria': { ibukota: 'Wina', mataUang: 'Euro (EUR)' },
  'swedia': { ibukota: 'Stockholm', mataUang: 'Krona Swedia (SEK)' },
  'norwegia': { ibukota: 'Oslo', mataUang: 'Krone Norwegia (NOK)' },
  'finlandia': { ibukota: 'Helsinki', mataUang: 'Euro (EUR)' },
  'denmark': { ibukota: 'Kopenhagen', mataUang: 'Krone Denmark (DKK)' },
  'polandia': { ibukota: 'Warsawa', mataUang: 'Zloty (PLN)' },
  'yunani': { ibukota: 'Athena', mataUang: 'Euro (EUR)' },
  'rusia': { ibukota: 'Moskow', mataUang: 'Rubel (RUB)' },
  'ukraina': { ibukota: 'Kyiv', mataUang: 'Hryvnia (UAH)' },
  'australia': { ibukota: 'Canberra', mataUang: 'Dolar Australia (AUD)' },
  'selandia baru': { ibukota: 'Wellington', mataUang: 'Dolar Selandia Baru (NZD)' },
  'mesir': { ibukota: 'Kairo', mataUang: 'Pound Mesir (EGP)' },
  'afrika selatan': { ibukota: 'Pretoria', mataUang: 'Rand (ZAR)' },
  'maroko': { ibukota: 'Rabat', mataUang: 'Dirham Maroko (MAD)' },
  'kanada': { ibukota: 'Ottawa', mataUang: 'Dolar Kanada (CAD)' },
  'meksiko': { ibukota: 'Mexico City', mataUang: 'Peso Meksiko (MXN)' },
  'brasil': { ibukota: 'Brasilia', mataUang: 'Real Brasil (BRL)' },
  'argentina': { ibukota: 'Buenos Aires', mataUang: 'Peso Argentina (ARS)' },
  'chile': { ibukota: 'Santiago', mataUang: 'Peso Chili (CLP)' },
  'kolombia': { ibukota: 'Bogota', mataUang: 'Peso Kolombia (COP)' },
  'peru': { ibukota: 'Lima', mataUang: 'Sol (PEN)' },
};

// 3. Lambang Unsur Kimia Populer
const UNSUR_KIMIA: Record<string, { symbol: string; name: string; atomicNumber: number }> = {
  'hidrogen': { symbol: 'H', name: 'Hidrogen', atomicNumber: 1 },
  'helium': { symbol: 'He', name: 'Helium', atomicNumber: 2 },
  'litium': { symbol: 'Li', name: 'Litium', atomicNumber: 3 },
  'karbon': { symbol: 'C', name: 'Karbon', atomicNumber: 6 },
  'nitrogen': { symbol: 'N', name: 'Nitrogen', atomicNumber: 7 },
  'oksigen': { symbol: 'O', name: 'Oksigen', atomicNumber: 8 },
  'fluorin': { symbol: 'F', name: 'Fluorin', atomicNumber: 9 },
  'neon': { symbol: 'Ne', name: 'Neon', atomicNumber: 10 },
  'natrium': { symbol: 'Na', name: 'Natrium', atomicNumber: 11 },
  'sodium': { symbol: 'Na', name: 'Natrium', atomicNumber: 11 },
  'magnesium': { symbol: 'Mg', name: 'Magnesium', atomicNumber: 12 },
  'aluminium': { symbol: 'Al', name: 'Aluminium', atomicNumber: 13 },
  'silikon': { symbol: 'Si', name: 'Silikon', atomicNumber: 14 },
  'fosfor': { symbol: 'P', name: 'Fosfor', atomicNumber: 15 },
  'belerang': { symbol: 'S', name: 'Belerang (Sulfur)', atomicNumber: 16 },
  'sulfur': { symbol: 'S', name: 'Sulfur', atomicNumber: 16 },
  'klorin': { symbol: 'Cl', name: 'Klorin', atomicNumber: 17 },
  'klor': { symbol: 'Cl', name: 'Klorin', atomicNumber: 17 },
  'kalium': { symbol: 'K', name: 'Kalium', atomicNumber: 19 },
  'potasium': { symbol: 'K', name: 'Kalium', atomicNumber: 19 },
  'kalsium': { symbol: 'Ca', name: 'Kalsium', atomicNumber: 20 },
  'besi': { symbol: 'Fe', name: 'Besi (Ferrum)', atomicNumber: 26 },
  'nikel': { symbol: 'Ni', name: 'Nikel', atomicNumber: 28 },
  'tembaga': { symbol: 'Cu', name: 'Tembaga (Cuprum)', atomicNumber: 29 },
  'seng': { symbol: 'Zn', name: 'Seng (Zinc)', atomicNumber: 30 },
  'perak': { symbol: 'Ag', name: 'Perak (Argentum)', atomicNumber: 47 },
  'timah': { symbol: 'Sn', name: 'Timah (Stannum)', atomicNumber: 50 },
  'yodium': { symbol: 'I', name: 'Yodium (Iodin)', atomicNumber: 53 },
  'platina': { symbol: 'Pt', name: 'Platina', atomicNumber: 78 },
  'emas': { symbol: 'Au', name: 'Emas (Aurum)', atomicNumber: 79 },
  'raksa': { symbol: 'Hg', name: 'Raksa (Merkuri)', atomicNumber: 80 },
  'merkuri': { symbol: 'Hg', name: 'Raksa (Merkuri)', atomicNumber: 80 },
  'timbal': { symbol: 'Pb', name: 'Timbal (Plumbum)', atomicNumber: 82 },
  'uranium': { symbol: 'U', name: 'Uranium', atomicNumber: 92 },
};

// 4. Rumus Kimia Populer
const RUMUS_KIMIA: Record<string, string> = {
  'air': 'H2O',
  'garam dapur': 'NaCl',
  'garam': 'NaCl',
  'natrium klorida': 'NaCl',
  'karbon dioksida': 'CO2',
  'karbondioksida': 'CO2',
  'karbon monoksida': 'CO',
  'oksigen': 'O2',
  'ozon': 'O3',
  'asam sulfat': 'H2SO4',
  'asam klorida': 'HCl',
  'asam cuka': 'CH3COOH',
  'asam asetat': 'CH3COOH',
  'amonia': 'NH3',
  'metana': 'CH4',
  'glukosa': 'C6H12O6',
  'etanol': 'C2H5OH',
  'soda kue': 'NaHCO3',
  'natrium hidroksida': 'NaOH',
};

// 5. Kata Baku KBBI Populer (pasangan baku vs tidak baku)
const KATA_BAKU_PAIRS: Array<[string, string]> = [
  ['apotek', 'apotik'],
  ['praktik', 'praktek'],
  ['risiko', 'resiko'],
  ['nasihat', 'nasehat'],
  ['izin', 'ijin'],
  ['jadwal', 'jadual'],
  ['kualitas', 'kwalitas'],
  ['atlet', 'atlit'],
  ['antre', 'antri'],
  ['bus', 'bis'],
  ['cabai', 'cabe'],
  ['sistem', 'sistim'],
  ['teknik', 'tehnik'],
  ['objek', 'obyek'],
  ['subjek', 'subyek'],
  ['aktivitas', 'aktifitas'],
  ['kreativitas', 'kreatifitas'],
  ['efektivitas', 'efektifitas'],
  ['analisis', 'analisa'],
  ['diagnosis', 'diagnosa'],
  ['hipotesis', 'hipotesa'],
  ['kuitansi', 'kwitansi'],
  ['meterai', 'materai'],
  ['sekadar', 'sekedar'],
  ['standar', 'standart'],
  ['zaman', 'jaman'],
  ['cenderamata', 'cinderamata'],
  ['februari', 'pebruari'],
  ['november', 'nopember'],
  ['jenazah', 'jenasah'],
  ['ijazah', 'ijasah'],
  ['hakikat', 'hakekat'],
  ['karier', 'karir'],
  ['kompleks', 'komplek'],
  ['konkret', 'kongkrit'],
  ['miliar', 'milyar'],
  ['museum', 'musium'],
  ['persentase', 'prosentase'],
  ['provinsi', 'propinsi'],
  ['ubah', 'rubah'],
  ['utang', 'hutang'],
];

// 6. Curated High-Precision Fact Patterns (Sejarah RI, Sastra, PPKN, Sains, Astronomi)
const CURATED_FACT_RULES: Array<{
  pattern: RegExp;
  answer: string;
  explanation: string;
  category: string;
}> = [
  // Sejarah & Proklamasi RI
  {
    pattern: /^(?:siapakah|siapa)\s+presiden\s+pertama\s+(?:republik\s+indonesia|ri|indonesia)\??$/i,
    answer: 'Ir. Soekarno',
    explanation: 'Presiden pertama Republik Indonesia (1945–1967).',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+wakil\s+presiden\s+pertama\s+(?:republik\s+indonesia|ri|indonesia)\??$/i,
    answer: 'Drs. Mohammad Hatta',
    explanation: 'Wakil Presiden pertama Republik Indonesia.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+(?:tokoh\s+)?proklamator\s+(?:kemerdekaan\s+)?(?:indonesia|ri)\??$/i,
    answer: 'Soekarno dan Mohammad Hatta',
    explanation: 'Proklamator kemerdekaan Indonesia pada 17 Agustus 1945.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:kapan|tanggal\s+berapa)\s+(?:hari\s+)?(?:kemerdekaan|proklamasi)\s+(?:republik\s+)?indonesia\??$/i,
    answer: '17 Agustus 1945',
    explanation: 'Proklamasi Kemerdekaan Indonesia dibacakan pada 17 Agustus 1945.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:di\s+jalan\s+apa|di\s*mana|dimana)\b.*\bproklamasi\b.*$/i,
    answer: 'Jalan Pegangsaan Timur No. 56, Jakarta',
    explanation: 'Teks Proklamasi dibacakan di Jalan Pegangsaan Timur No. 56, Jakarta, pada 17 Agustus 1945.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:pukul|jam)\s+berapa\b.*\bproklamasi\b.*$/i,
    answer: 'Pukul 10.00 WIB',
    explanation: 'Teks Proklamasi dibacakan sekitar pukul 10.00 WIB pada 17 Agustus 1945.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+(?:yang\s+)?mengetik\s+(?:naskah\s+|teks\s+)?proklamasi\??$/i,
    answer: 'Sayuti Melik',
    explanation: 'Sayuti Melik mengetik naskah Proklamasi Kemerdekaan RI.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+(?:yang\s+)?menjahit\s+bendera\s+(?:merah\s+putih|pusaka|sang\s+saka)\??$/i,
    answer: 'Fatmawati',
    explanation: 'Ibu Fatmawati menjahit Sang Saka Merah Putih.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+pencipta\s+lagu\s+(?:kebangsaan\s+)?indonesia\s+raya\??$/i,
    answer: 'Wage Rudolf Supratman (W.R. Supratman)',
    explanation: 'W.R. Supratman menciptakan lagu kebangsaan Indonesia Raya.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+bapak\s+pendidikan\s+(?:nasional|indonesia)\??$/i,
    answer: 'Ki Hajar Dewantara',
    explanation: 'Ki Hajar Dewantara adalah pendiri Taman Siswa dan Bapak Pendidikan Nasional.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+bapak\s+koperasi\s+indonesia\??$/i,
    answer: 'Mohammad Hatta',
    explanation: 'Drs. Mohammad Hatta dijuluki Bapak Koperasi Indonesia.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:kapan|tanggal\s+berapa)\s+(?:hari\s+)?sumpah\s+pemuda\??$/i,
    answer: '28 Oktober 1928',
    explanation: 'Sumpah Pemuda diikrarkan pada Kongres Pemuda II tanggal 28 Oktober 1928.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:kapan|tanggal\s+berapa)\s+(?:hari\s+)?lahir\s+pancasila\??$/i,
    answer: '1 Juni 1945',
    explanation: 'Hari Lahir Pancasila diperingati setiap 1 Juni.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:kapan|tanggal\s+berapa)\s+hari\s+pahlawan(?:\s+indonesia)?\??$/i,
    answer: '10 November',
    explanation: 'Memperingati Pertempuran Surabaya 10 November 1945.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:kapan|tanggal\s+berapa)\s+hari\s+pendidikan\s+nasional\??$/i,
    answer: '2 Mei',
    explanation: 'Tanggal kelahiran Ki Hajar Dewantara (2 Mei 1889).',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:kapan|tanggal\s+berapa)\s+hari\s+kartini\??$/i,
    answer: '21 April',
    explanation: 'Hari kelahiran R.A. Kartini.',
    category: 'SEJARAH',
  },
  {
    pattern: /perjanjian\s+yang\s+mengakui\s+kedaulatan\s+(?:ri|indonesia)\s+oleh\s+belanda(?:\s+pada\s+27\s+desember\s+1949)?\??$/i,
    answer: 'Konferensi Meja Bundar (KMB)',
    explanation: 'Belanda mengakui kedaulatan RIS melalui KMB pada 27 Desember 1949.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+(?:patih|mahapatih)\s+(?:kerajaan\s+)?majapahit\s+yang\s+mengucapkan\s+sumpah\s+palapa\??$/i,
    answer: 'Gajah Mada',
    explanation: 'Mahapatih Gajah Mada mengucapkan Sumpah Palapa untuk menyatukan Nusantara.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+pendiri\s+kerajaan\s+majapahit\??$/i,
    answer: 'Raden Wijaya',
    explanation: 'Raden Wijaya mendirikan Kerajaan Majapahit pada tahun 1293.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+(?:pengarang|penulis)\s+kitab\s+sutasoma\??$/i,
    answer: 'Mpu Tantular',
    explanation: 'Kitab Sutasoma karya Mpu Tantular memuat semboyan Bhinneka Tunggal Ika.',
    category: 'SEJARAH',
  },
  {
    pattern: /semboyan\s+bhinneka\s+tunggal\s+ika\s+berasal\s+dari\s+kitab\s+apa\??$/i,
    answer: 'Kitab Sutasoma',
    explanation: 'Ditulis oleh Mpu Tantular pada masa Kerajaan Majapahit.',
    category: 'PPKN',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+ketua\s+bpupki\??$/i,
    answer: 'Dr. Radjiman Wedyodiningrat',
    explanation: 'Ketua BPUPKI (Dokuritsu Junbi Cosakai).',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+ketua\s+ppki\??$/i,
    answer: 'Ir. Soekarno',
    explanation: 'Ir. Soekarno menjabat sebagai Ketua PPKI.',
    category: 'SEJARAH',
  },

  // Sastra Indonesia
  {
    pattern: /^(?:siapakah|siapa)\s+(?:penulis|pengarang)\s+novel\s+bumi\s+manusia\??$/i,
    answer: 'Pramoedya Ananta Toer',
    explanation: 'Buku pertama dari Tetralogi Buru karya Pramoedya Ananta Toer.',
    category: 'SASTRA',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+(?:penulis|pengarang)\s+novel\s+laskar\s+pelangi\??$/i,
    answer: 'Andrea Hirata',
    explanation: 'Novel Laskar Pelangi ditulis oleh Andrea Hirata (2005).',
    category: 'SASTRA',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+(?:penulis|pengarang)\s+novel\s+siti\s+nurbaya\??$/i,
    answer: 'Marah Rusli',
    explanation: 'Novel klasik Balai Pustaka karya Marah Rusli (1922).',
    category: 'SASTRA',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+(?:penulis|pengarang)\s+puisi\s+aku\??$/i,
    answer: 'Chairil Anwar',
    explanation: 'Puisi legendaris "Aku" (1943) karya penyair Angkatan 45, Chairil Anwar.',
    category: 'SASTRA',
  },

  // PPKN & Indonesia
  {
    pattern: /^(?:berapakah|berapa)\s+jumlah\s+provinsi\s+(?:di\s+)?indonesia(?:\s+saat\s+ini)?\??$/i,
    answer: '38',
    explanation: 'Indonesia memiliki 38 provinsi sejak pemekaran Papua tahun 2022.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /^(?:apakah|apa)\s+(?:lambang|simbol)\s+sila\s+(?:pertama|ke-?1|1)\s+pancasila\??$/i,
    answer: 'Bintang',
    explanation: 'Sila ke-1 (Ketuhanan Yang Maha Esa) dilambangkan dengan Bintang.',
    category: 'PPKN',
  },
  {
    pattern: /^(?:apakah|apa)\s+(?:lambang|simbol)\s+sila\s+(?:kedua|ke-?2|2)\s+pancasila\??$/i,
    answer: 'Rantai',
    explanation: 'Sila ke-2 (Kemanusiaan yang Adil dan Beradab) dilambangkan dengan Rantai.',
    category: 'PPKN',
  },
  {
    pattern: /^(?:apakah|apa)\s+(?:lambang|simbol)\s+sila\s+(?:ketiga|ke-?3|3)\s+pancasila\??$/i,
    answer: 'Pohon Beringin',
    explanation: 'Sila ke-3 (Persatuan Indonesia) dilambangkan dengan Pohon Beringin.',
    category: 'PPKN',
  },
  {
    pattern: /^(?:apakah|apa)\s+(?:lambang|simbol)\s+sila\s+(?:keempat|ke-?4|4)\s+pancasila\??$/i,
    answer: 'Kepala Banteng',
    explanation: 'Sila ke-4 dilambangkan dengan Kepala Banteng.',
    category: 'PPKN',
  },
  {
    pattern: /^(?:apakah|apa)\s+(?:lambang|simbol)\s+sila\s+(?:kelima|ke-?5|5)\s+pancasila\??$/i,
    answer: 'Padi dan Kapas',
    explanation: 'Sila ke-5 (Keadilan Sosial bagi Seluruh Rakyat Indonesia) dilambangkan dengan Padi dan Kapas.',
    category: 'PPKN',
  },
  {
    pattern: /^(?:apakah|apa)\s+gunung\s+tertinggi\s+di\s+indonesia\??$/i,
    answer: 'Puncak Jaya (Carstensz Pyramid)',
    explanation: 'Terletak di Papua dengan ketinggian 4.884 mdpl.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /^(?:apakah|apa)\s+gunung\s+tertinggi\s+di\s+dunia\??$/i,
    answer: 'Gunung Everest',
    explanation: 'Terletak di Pegunungan Himalaya dengan ketinggian 8.848 mdpl.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /^(?:apakah|apa)\s+sungai\s+terpanjang\s+di\s+indonesia\??$/i,
    answer: 'Sungai Kapuas',
    explanation: 'Terletak di Kalimantan Barat dengan panjang sekitar 1.143 km.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /^(?:apakah|apa)\s+sungai\s+terpanjang\s+di\s+dunia\??$/i,
    answer: 'Sungai Nil',
    explanation: 'Membentang sepanjang sekitar 6.650 km di Benua Afrika.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /^(?:apakah|apa)\s+danau\s+terluas\s+di\s+indonesia\??$/i,
    answer: 'Danau Toba',
    explanation: 'Danau vulkanik terbesar di Indonesia, terletak di Sumatera Utara.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /^(?:apakah|apa)\s+samudra\s+terluas\s+di\s+dunia\??$/i,
    answer: 'Samudra Pasifik',
    explanation: 'Samudra terbesar dan terdalam di Bumi.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /^(?:apakah|apa)\s+benua\s+terluas\s+di\s+dunia\??$/i,
    answer: 'Asia',
    explanation: 'Benua Asia mencakup sekitar 30% luas daratan Bumi.',
    category: 'GEOGRAFI',
  },

  // Astronomi & IPA
  {
    pattern: /^(?:apakah|apa|manakah)\s+planet\s+terdekat\s+(?:dari|dengan)\s+matahari\??$/i,
    answer: 'Merkurius',
    explanation: 'Planet pertama dari Matahari dalam tata surya.',
    category: 'SAINS',
  },
  {
    pattern: /^(?:apakah|apa|manakah)\s+planet\s+terbesar\s+(?:di|dalam)\s+tata\s+surya\??$/i,
    answer: 'Jupiter',
    explanation: 'Planet terbesar dalam tata surya.',
    category: 'SAINS',
  },
  {
    pattern: /^(?:apakah|apa|manakah)\s+planet\s+terkecil\s+(?:di|dalam)\s+tata\s+surya\??$/i,
    answer: 'Merkurius',
    explanation: 'Planet terkecil dalam tata surya (setelah Pluto diklasifikasi planet kerdil).',
    category: 'SAINS',
  },
  {
    pattern: /^(?:apakah|apa|manakah)\s+planet\s+(?:yang\s+dijuluki\s+)?planet\s+merah\??$/i,
    answer: 'Mars',
    explanation: 'Mars berwarna kemerahan akibat kandungan besi oksida di permukaannya.',
    category: 'SAINS',
  },
  {
    pattern: /^(?:apakah|apa|manakah)\s+planet\s+terpanas\s+(?:di|dalam)\s+tata\s+surya\??$/i,
    answer: 'Venus',
    explanation: 'Atmosfer CO2 tebal menyebabkan efek rumah kaca ekstrem di Venus.',
    category: 'SAINS',
  },
  {
    pattern: /gas\s+apa\s+yang\s+paling\s+banyak\s+(?:terkandung\s+)?di\s+atmosfer\s+bumi\??$/i,
    answer: 'Nitrogen',
    explanation: 'Atmosfer Bumi terdiri dari ~78% Nitrogen dan ~21% Oksigen.',
    category: 'SAINS',
  },
  {
    pattern: /^(?:berapakah|berapa)\s+titik\s+didih\s+air(?:\s+pada\s+tekanan\s+normal)?\??$/i,
    answer: '100°C',
    explanation: 'Air mendidih pada 100 derajat Celcius pada tekanan 1 atm.',
    category: 'SAINS',
  },
  {
    pattern: /^(?:berapakah|berapa)\s+titik\s+beku\s+air(?:\s+pada\s+tekanan\s+normal)?\??$/i,
    answer: '0°C',
    explanation: 'Air membeku pada 0 derajat Celcius pada tekanan 1 atm.',
    category: 'SAINS',
  },
  {
    pattern: /organ\s+(?:tubuh\s+manusia\s+)?yang\s+(?:berfungsi\s+)?memompa\s+darah/i,
    answer: 'Jantung',
    explanation: 'Jantung memompa darah ke seluruh tubuh melalui pembuluh darah.',
    category: 'SAINS',
  },
  {
    pattern: /organ\s+(?:tubuh\s+manusia\s+)?yang\s+(?:berfungsi\s+)?menyaring\s+darah/i,
    answer: 'Ginjal',
    explanation: 'Ginjal menyaring limbah dari darah untuk membentuk urine.',
    category: 'SAINS',
  },
  {
    pattern: /zat\s+hijau\s+daun(?:\s+pada\s+tumbuhan)?\s+(?:disebut|adalah|dinamakan)/i,
    answer: 'Klorofil',
    explanation: 'Klorofil berperan menyerap energi cahaya dalam fotosintesis.',
    category: 'SAINS',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+penemu\s+lampu\s+pijar\??$/i,
    answer: 'Thomas Alva Edison',
    explanation: 'Thomas Alva Edison mematenkan lampu pijar komersial pada tahun 1879.',
    category: 'SAINS',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+penemu\s+telepon\??$/i,
    answer: 'Alexander Graham Bell',
    explanation: 'Alexander Graham Bell mematenkan telepon pertama pada tahun 1876.',
    category: 'SAINS',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+penemu\s+(?:hukum\s+)?gravitasi\??$/i,
    answer: 'Isaac Newton',
    explanation: 'Sir Isaac Newton merumuskan hukum gravitasi universal.',
    category: 'SAINS',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+penemu\s+teori\s+relativitas\??$/i,
    answer: 'Albert Einstein',
    explanation: 'Albert Einstein merumuskan teori relativitas khusus dan umum.',
    category: 'SAINS',
  },
  {
    pattern: /^(?:siapakah|siapa)\s+penemu\s+penisilin\??$/i,
    answer: 'Alexander Fleming',
    explanation: 'Alexander Fleming menemukan antibiotik penisilin pada tahun 1928.',
    category: 'SAINS',
  },
];

function cleanNormalized(input: string): string {
  return (input || '')
    .trim()
    .replace(/\b([a-zA-Z]+)\b/g, (token) => {
      if (/^[IVXLCDM]+$/.test(token)) return token;
      return token.replace(/([a-zA-Z])\1{2,}/g, '$1');
    })
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[?!.]+$/g, '')
    .trim();
}

/**
 * Deterministic 0-1 ms lookup for Indonesian Cerdas Cermat core facts.
 * Returns null whenever the question has any ambiguity, multiple choice, negation, or trap signal.
 */
export function solveInstantKnowledgeBank(question: string): InstantFactHit | null {
  const raw = (question || '').trim();
  if (!raw || raw.length < 5 || raw.length > 185) return null;

  // Never match multiple-choice strings or unsafe/negation/riddle/live questions
  if (/(?:^|\s)[a-e][\.\:\)]\s+/i.test(raw)) return null;
  if (UNSAFE_LOCAL_PATTERN.test(raw)) return null;

  const norm = cleanNormalized(raw);
  if (UNSAFE_LOCAL_PATTERN.test(norm)) return null;

  // 1. Kata baku KBBI ("Manakah kata baku yang benar: Apotek atau Apotik?")
  if (/\bkata\s+baku\b/i.test(norm)) {
    for (const [baku, nonBaku] of KATA_BAKU_PAIRS) {
      const hasBaku = new RegExp(`\\b${baku}\\b`, 'i').test(norm);
      const hasNonBaku = new RegExp(`\\b${nonBaku}\\b`, 'i').test(norm);
      if (hasBaku && hasNonBaku) {
        const display = baku.charAt(0).toUpperCase() + baku.slice(1);
        return {
          answer: display,
          explanation: `Menurut KBBI, bentuk baku yang benar adalah "${display}" (bukan "${nonBaku}").`,
          category: 'BAHASA',
        };
      }
    }
  }

  // 2. Ibu kota provinsi / negara (never trigger on reverse target queries like "provinsi yang beribu kota...")
  const asksReverseOrNonCapitalTarget =
    /\b(?:provinsi|negara)\s+(?:apa|mana|manakah|yang)\b/i.test(norm) ||
    /\b(?:berbahasa|bahasa|mata\s+uang|benua|presiden|perdana\s+menteri)\b/i.test(norm);
  const ibuKotaMatch = !asksReverseOrNonCapitalTarget
    ? norm.match(
        /^(?:(?:apakah|apa)\s+)?ibu\s*kota\s+(?:(?:dari|provinsi|negara)\s+)*([a-z\s]+?)(?:\s+(?:adalah|itu|apa))?$/i
      )
    : null;
  if (ibuKotaMatch) {
    const target = ibuKotaMatch[1].replace(/^(?:provinsi|negara|dari)\s+/i, '').trim();
    if (PROVINSI_IBUKOTA[target]) {
      return {
        answer: PROVINSI_IBUKOTA[target],
        explanation: `Ibu kota Provinsi ${target.replace(/\b\w/g, (c) => c.toUpperCase())}.`,
        category: 'GEOGRAFI',
      };
    }
    if (NEGARA_DATA[target]) {
      return {
        answer: NEGARA_DATA[target].ibukota,
        explanation: `Ibu kota negara ${target.replace(/\b\w/g, (c) => c.toUpperCase())}.`,
        category: 'GEOGRAFI',
      };
    }
  }

  // 3. Mata uang negara
  const mataUangMatch = norm.match(
    /^(?:(?:apakah|apa)\s+)?mata\s+uang\s+(?:(?:dari|negara)\s+)*([a-z\s]+?)(?:\s+(?:adalah|itu|apa))?$/i
  );
  if (mataUangMatch) {
    const target = mataUangMatch[1].replace(/^(?:negara|dari)\s+/i, '').trim();
    if (NEGARA_DATA[target]) {
      return {
        answer: NEGARA_DATA[target].mataUang,
        explanation: `Mata uang resmi negara ${target.replace(/\b\w/g, (c) => c.toUpperCase())}.`,
        category: 'GEOGRAFI',
      };
    }
  }

  // 4. Lambang unsur kimia / nomor atom
  const unsurSymbolMatch = norm.match(
    /^(?:(?:apakah|apa)\s+)?(?:lambang|simbol)\s+(?:unsur\s+)?(?:kimia\s+)?(?:dari\s+|untuk\s+)?([a-z]+)(?:\s+(?:adalah|apa))?$/i
  );
  if (unsurSymbolMatch) {
    const target = unsurSymbolMatch[1].trim();
    if (UNSUR_KIMIA[target]) {
      const info = UNSUR_KIMIA[target];
      return {
        answer: info.symbol,
        explanation: `Lambang kimia ${info.name} adalah ${info.symbol} (nomor atom ${info.atomicNumber}).`,
        category: 'SAINS',
      };
    }
  }

  const nomorAtomMatch = norm.match(
    /^(?:(?:berapakah|berapa)\s+)?nomor\s+atom\s+(?:unsur\s+)?(?:dari\s+)?([a-z]+)(?:\s+(?:adalah|berapa))?$/i
  );
  if (nomorAtomMatch) {
    const target = nomorAtomMatch[1].trim();
    if (UNSUR_KIMIA[target]) {
      const info = UNSUR_KIMIA[target];
      return {
        answer: String(info.atomicNumber),
        explanation: `${info.name} (${info.symbol}) memiliki nomor atom ${info.atomicNumber}.`,
        category: 'SAINS',
      };
    }
  }

  // 5. Rumus kimia senyawa populer
  const rumusMatch = norm.match(
    /^(?:(?:apakah|apa)\s+)?rumus\s+kimia\s+(?:dari\s+|untuk\s+)?([a-z\s]+?)(?:\s+(?:adalah|apa))?$/i
  );
  if (rumusMatch) {
    const target = rumusMatch[1].trim();
    if (RUMUS_KIMIA[target]) {
      return {
        answer: RUMUS_KIMIA[target],
        explanation: `Rumus kimia ${target} adalah ${RUMUS_KIMIA[target]}.`,
        category: 'SAINS',
      };
    }
  }

  // 5b. Satuan SI Fisika
  const satuanSiMatch = norm.match(
    /^(?:(?:apakah|apa)\s+)?satuan\s+(?:si|internasional|standar\s+internasional)\s+(?:dari\s+|untuk\s+)?([a-z\s]+?)(?:\s+(?:adalah|apa))?$/i
  );
  if (satuanSiMatch) {
    const besaran = satuanSiMatch[1].trim();
    const SATUAN_SI: Record<string, string> = {
      'gaya': 'Newton (N)',
      'energi': 'Joule (J)',
      'usaha': 'Joule (J)',
      'kalor': 'Joule (J)',
      'daya': 'Watt (W)',
      'tekanan': 'Pascal (Pa)',
      'frekuensi': 'Hertz (Hz)',
      'arus listrik': 'Ampere (A)',
      'kuat arus': 'Ampere (A)',
      'kuat arus listrik': 'Ampere (A)',
      'tegangan': 'Volt (V)',
      'tegangan listrik': 'Volt (V)',
      'beda potensial': 'Volt (V)',
      'hambatan': 'Ohm (Ω)',
      'hambatan listrik': 'Ohm (Ω)',
      'muatan listrik': 'Coulomb (C)',
      'suhu': 'Kelvin (K)',
      'panjang': 'Meter (m)',
      'massa': 'Kilogram (kg)',
      'waktu': 'Sekon (s)',
      'intensitas cahaya': 'Kandela (cd)',
      'jumlah zat': 'Mol',
      'kecepatan': 'm/s',
      'percepatan': 'm/s²',
    };
    if (SATUAN_SI[besaran]) {
      return {
        answer: SATUAN_SI[besaran],
        explanation: `Satuan SI untuk ${besaran} adalah ${SATUAN_SI[besaran]}.`,
        category: 'FISIKA',
      };
    }
  }

  // 6. Curated high-precision rules
  for (const rule of CURATED_FACT_RULES) {
    if (rule.pattern.test(norm) || rule.pattern.test(raw)) {
      return {
        answer: rule.answer,
        explanation: rule.explanation,
        category: rule.category,
      };
    }
  }

  // 7. Extended Offline Knowledge Banks (#1-#12: Budaya Nusantara, PPKn/UUD, Sejarah, Geografi, Agama, Biologi, Fisika/Kimia, Bahasa, Olahraga, Pramuka, IT)
  const cultureHit = solveCultureAndCivics(norm, raw);
  if (cultureHit) return cultureHit;

  const scienceLangHit = solveScienceAndLanguage(norm, raw);
  if (scienceLangHit) return scienceLangHit;

  return null;
}
