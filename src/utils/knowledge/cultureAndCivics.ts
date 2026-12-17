/**
 * Offline Indonesian Cerdas Cermat Knowledge Module — Part 1 (0 ms)
 * Covers:
 *  #1  Budaya Nusantara (Rumah Adat, Tari, Alat Musik, Senjata, Lagu Daerah, Makanan Khas)
 *  #2  PPKn, UUD 1945, Pancasila & Lembaga Negara
 *  #3  Sejarah RI, Kerajaan Nusantara, Perjanjian & Pahlawan Nasional
 *  #4  Geografi Indonesia, Julukan Kota/Negara & Selat/Gunung
 *  #5  Organisasi Dunia, ASEAN & Akronim Resmi
 *  #11 Pramuka, Hari Nasional & Flora-Fauna Identitas Indonesia
 */

export interface KnowledgeHit {
  answer: string;
  explanation: string;
  category: string;
}

// #1 BUDAYA NUSANTARA — Reverse & Forward Lookup Maps
const RUMAH_ADAT_TO_PROV: Record<string, string> = {
  'krong bade': 'Aceh',
  'rumoh aceh': 'Aceh',
  'bolon': 'Sumatera Utara',
  'gadang': 'Sumatera Barat',
  'selaso jatuh kembar': 'Riau',
  'panggung kajang leko': 'Jambi',
  'limas': 'Sumatera Selatan',
  'bubungan lima': 'Bengkulu',
  'nuwo sesat': 'Lampung',
  'kebaya': 'DKI Jakarta',
  'kasepuhan': 'Jawa Barat',
  'joglo': 'Jawa Tengah / DI Yogyakarta',
  'gapura candi bentar': 'Bali',
  'dalam loka': 'Nusa Tenggara Barat',
  'musalaki': 'Nusa Tenggara Timur',
  'panjang': 'Kalimantan Barat',
  'radakng': 'Kalimantan Barat',
  'betang': 'Kalimantan Tengah',
  'bubungan tinggi': 'Kalimantan Selatan',
  'lamin': 'Kalimantan Timur',
  'baloy': 'Kalimantan Utara',
  'walewangko': 'Sulawesi Utara',
  'souraja': 'Sulawesi Tengah',
  'tongkonan': 'Sulawesi Selatan (Toraja)',
  'buton': 'Sulawesi Tenggara',
  'dulohupa': 'Gorontalo',
  'baileo': 'Maluku',
  'sasadu': 'Maluku Utara',
  'honai': 'Papua',
  'mod aki aksa': 'Papua Barat',
};

const PROV_TO_RUMAH_ADAT: Record<string, string> = {
  'aceh': 'Rumoh Aceh / Krong Bade',
  'sumatera utara': 'Rumah Bolon',
  'sumatra utara': 'Rumah Bolon',
  'sumatera barat': 'Rumah Gadang',
  'sumatra barat': 'Rumah Gadang',
  'riau': 'Selaso Jatuh Kembar',
  'jambi': 'Rumah Panggung Kajang Leko',
  'sumatera selatan': 'Rumah Limas',
  'sumatra selatan': 'Rumah Limas',
  'bengkulu': 'Bubungan Lima',
  'lampung': 'Nuwo Sesat',
  'dki jakarta': 'Rumah Kebaya',
  'jakarta': 'Rumah Kebaya',
  'betawi': 'Rumah Kebaya',
  'jawa tengah': 'Rumah Joglo',
  'yogyakarta': 'Rumah Joglo',
  'di yogyakarta': 'Rumah Joglo',
  'jawa timur': 'Rumah Joglo',
  'bali': 'Gapura Candi Bentar',
  'kalimantan barat': 'Rumah Panjang / Radakng',
  'kalimantan tengah': 'Rumah Betang',
  'kalimantan selatan': 'Rumah Bubungan Tinggi',
  'kalimantan timur': 'Rumah Lamin',
  'sulawesi selatan': 'Rumah Tongkonan',
  'toraja': 'Rumah Tongkonan',
  'maluku': 'Rumah Baileo',
  'papua': 'Rumah Honai',
};

const TARI_DAERAH_TO_PROV: Record<string, string> = {
  'saman': 'Aceh',
  'seudati': 'Aceh',
  'tor-tor': 'Sumatera Utara',
  'tortor': 'Sumatera Utara',
  'piring': 'Sumatera Barat',
  'payung': 'Sumatera Barat',
  'zapin': 'Riau',
  'sekapur sirih': 'Jambi',
  'gending sriwijaya': 'Sumatera Selatan',
  'andun': 'Bengkulu',
  'sigeh pengunten': 'Lampung',
  'topeng betawi': 'DKI Jakarta',
  'jaipong': 'Jawa Barat',
  'merak': 'Jawa Barat',
  'serimpi': 'Jawa Tengah / Yogyakarta',
  'gambyong': 'Jawa Tengah',
  'bedhaya': 'Yogyakarta / Surakarta',
  'reog': 'Jawa Timur (Ponorogo)',
  'remo': 'Jawa Timur',
  'gandrung': 'Jawa Timur (Banyuwangi)',
  'kecak': 'Bali',
  'pendet': 'Bali',
  'legong': 'Bali',
  'barong': 'Bali',
  'caci': 'Nusa Tenggara Timur',
  'monong': 'Kalimantan Barat',
  'baksa kembang': 'Kalimantan Selatan',
  'gong': 'Kalimantan Timur',
  'maengket': 'Sulawesi Utara',
  'kipas pakarena': 'Sulawesi Selatan',
  'pakarena': 'Sulawesi Selatan',
  'cakalele': 'Maluku',
  'sajojo': 'Papua',
  'yospan': 'Papua',
};

// Suku asal kesenian/rumah adat. Soal yang menanyakan SUKU ("berasal dari
// suku apa") harus dijawab sukunya, bukan provinsinya — bank client ini
// dicek sebelum server, jadi jawaban provinsi di sini menimpa jawaban benar
// server (bukti live 2026-12-14: Tari Saman ditanya suku -> "Aceh").
const BUDAYA_TO_SUKU: Record<string, string> = {
  'saman': 'Suku Gayo',
  'seudati': 'Suku Aceh',
  'tor-tor': 'Suku Batak',
  'tortor': 'Suku Batak',
  'piring': 'Suku Minangkabau',
  'payung': 'Suku Minangkabau',
  'zapin': 'Suku Melayu',
  'sekapur sirih': 'Suku Melayu Jambi',
  'gending sriwijaya': 'Suku Melayu Palembang',
  'sigeh pengunten': 'Suku Lampung',
  'topeng betawi': 'Suku Betawi',
  'jaipong': 'Suku Sunda',
  'merak': 'Suku Sunda',
  'serimpi': 'Suku Jawa',
  'gambyong': 'Suku Jawa',
  'bedhaya': 'Suku Jawa',
  'reog': 'Suku Jawa (Ponorogo)',
  'remo': 'Suku Jawa',
  'gandrung': 'Suku Osing (Banyuwangi)',
  'kecak': 'Suku Bali',
  'pendet': 'Suku Bali',
  'legong': 'Suku Bali',
  'barong': 'Suku Bali',
  'caci': 'Suku Manggarai',
  'maengket': 'Suku Minahasa',
  'kipas pakarena': 'Suku Makassar',
  'pakarena': 'Suku Makassar',
  'cakalele': 'Suku Maluku',
  'tongkonan': 'Suku Toraja',
  'honai': 'Suku Dani',
  'gadang': 'Suku Minangkabau',
  'joglo': 'Suku Jawa',
  'bolon': 'Suku Batak',
  'betang': 'Suku Dayak',
  'lamin': 'Suku Dayak',
  'baileo': 'Suku Maluku',
  'sasadu': 'Suku Sahu (Halmahera)',
  'krong bade': 'Suku Aceh',
  'rumoh aceh': 'Suku Aceh',
  'angklung': 'Suku Sunda',
  'sasando': 'Suku Rote',
  'kolintang': 'Suku Minahasa',
  'saluang': 'Suku Minangkabau',
  'talempong': 'Suku Minangkabau',
  'sampe': 'Suku Dayak Kenyah',
  'sape': 'Suku Dayak Kenyah',
  'rencong': 'Suku Aceh',
  'kujang': 'Suku Sunda',
  'celurit': 'Suku Madura',
  'clurit': 'Suku Madura',
  'mandau': 'Suku Dayak',
  'badik': 'Suku Bugis-Makassar',
};

const ALAT_MUSIK_TO_PROV: Record<string, string> = {
  'angklung': 'Jawa Barat',
  'calung': 'Jawa Barat',
  'kecapi': 'Jawa Barat',
  'gamelan': 'Jawa / Bali',
  'sasando': 'Nusa Tenggara Timur (Rote)',
  'kolintang': 'Sulawesi Utara (Minahasa)',
  'tifa': 'Papua / Maluku',
  'saluang': 'Sumatera Barat',
  'talempong': 'Sumatera Barat',
  'gordang sambilan': 'Sumatera Utara',
  'sampe': 'Kalimantan Timur',
  'sape': 'Kalimantan Timur',
  'pantung': 'Kalimantan Selatan',
  'panting': 'Kalimantan Selatan',
  'gambus': 'Riau / Melayu',
  'tehyan': 'DKI Jakarta (Betawi)',
  'fu': 'Maluku Utara',
  'pikon': 'Papua',
};

const SENJATA_TRADISIONAL_TO_PROV: Record<string, string> = {
  'rencong': 'Aceh',
  'piso surit': 'Sumatera Utara',
  'karih': 'Sumatera Barat',
  'badik': 'Sulawesi Selatan / Lampung',
  'golok': 'DKI Jakarta / Banten / Jawa Barat',
  'kujang': 'Jawa Barat',
  'keris': 'Jawa / Bali',
  'celurit': 'Jawa Timur (Madura)',
  'clurit': 'Jawa Timur (Madura)',
  'mandau': 'Kalimantan',
  'parang salawaku': 'Maluku',
  'salawaku': 'Maluku',
  'sundik': 'Nusa Tenggara Timur',
  'busur dan panah': 'Papua',
  'pisau belati': 'Papua',
};

const LAGU_DAERAH_TO_PROV: Record<string, string> = {
  'bungong jeumpa': 'Aceh',
  'sinanggar tulo': 'Sumatera Utara',
  'butet': 'Sumatera Utara',
  'ayam den lapeh': 'Sumatera Barat',
  'kampuang nan jauh di mato': 'Sumatera Barat',
  'soleram': 'Riau',
  'injit-injit semut': 'Jambi',
  'dek sangke': 'Sumatera Selatan',
  'kicir-kicir': 'DKI Jakarta',
  'jali-jali': 'DKI Jakarta',
  'manuk dadali': 'Jawa Barat',
  'bubuy bulan': 'Jawa Barat',
  'tokecang': 'Jawa Barat',
  'gundul-gundul pacul': 'Jawa Tengah',
  'gundul pacul': 'Jawa Tengah',
  'suwe ora jamu': 'DI Yogyakarta',
  'rek ayo rek': 'Jawa Timur',
  'tanduk majeng': 'Jawa Timur (Madura)',
  'janger': 'Bali',
  'meyong-meyong': 'Bali',
  'anak kambing saya': 'Nusa Tenggara Timur',
  'potong bebek angsa': 'Nusa Tenggara Timur',
  'cik cik periuk': 'Kalimantan Barat',
  'ampar-ampar pisang': 'Kalimantan Selatan',
  'paris barantai': 'Kalimantan Selatan',
  'o ina ni keke': 'Sulawesi Utara',
  'angin mammiri': 'Sulawesi Selatan',
  'rasa sayange': 'Maluku',
  'ayo mama': 'Maluku',
  'apuse': 'Papua',
  'yamko rambe yamko': 'Papua',
  'sajojo': 'Papua',
};

const MAKANAN_KHAS_TO_PROV: Record<string, string> = {
  'mie aceh': 'Aceh',
  'bika ambon': 'Sumatera Utara (Medan)',
  'rendang': 'Sumatera Barat',
  'sate padang': 'Sumatera Barat',
  'pempek': 'Sumatera Selatan (Palembang)',
  'pendap': 'Bengkulu',
  'seruit': 'Lampung',
  'kerak telor': 'DKI Jakarta (Betawi)',
  'soto betawi': 'DKI Jakarta (Betawi)',
  'peuyeum': 'Jawa Barat (Bandung)',
  'karedok': 'Jawa Barat',
  'lumpia': 'Jawa Tengah (Semarang)',
  'nasi liwet': 'Jawa Tengah (Solo)',
  'gudeg': 'DI Yogyakarta',
  'rawon': 'Jawa Timur',
  'rujak cingur': 'Jawa Timur (Surabaya)',
  'ayam betutu': 'Bali',
  'ayam taliwang': 'Nusa Tenggara Barat (Lombok)',
  'plecing kangkung': 'Nusa Tenggara Barat',
  'se\'i sapi': 'Nusa Tenggara Timur',
  'soto banjar': 'Kalimantan Selatan',
  'bubur manado': 'Sulawesi Utara',
  'tinutuan': 'Sulawesi Utara',
  'coto makassar': 'Sulawesi Selatan',
  'konro': 'Sulawesi Selatan',
  'papeda': 'Papua / Maluku',
};

// #4 JULUKAN KOTA INDONESIA & NEGARA DUNIA
const JULUKAN_TO_ENTITY: Record<string, string> = {
  'kota hujan': 'Bogor',
  'kota pelajar': 'Yogyakarta',
  'kota gudeg': 'Yogyakarta',
  'kota pahlawan': 'Surabaya',
  'kota kembang': 'Bandung',
  'paris van java': 'Bandung',
  'serambi mekkah': 'Aceh',
  'serambi mekah': 'Aceh',
  'kota pempek': 'Palembang',
  'kota lumpia': 'Semarang',
  'kota batik': 'Pekalongan',
  'kota udang': 'Cirebon',
  'kota apel': 'Malang',
  'kota khatulistiwa': 'Pontianak',
  'kota seribu sungai': 'Banjarmasin',
  'kota daeng': 'Makassar',
  'kota angin mamiri': 'Makassar',
  'pulau dewata': 'Bali',
  'pulau seribu pura': 'Bali',
  'pulau seribu masjid': 'Lombok',
  'pulau seribu benteng': 'Buton',
  'pulau garam': 'Madura',
  'pulau timah': 'Bangka',
  'negeri laskar pelangi': 'Belitung',
  'tanah rencong': 'Aceh',
  'bumi lancang kuning': 'Riau',
  'bumi sriwijaya': 'Sumatera Selatan',
  'bumi ruwa jurai': 'Lampung',
  'bumi rafflesia': 'Bengkulu',
  'bumi tambun bungai': 'Kalimantan Tengah',
  'bumi etam': 'Kalimantan Timur',
  'bumi anoa': 'Sulawesi Tenggara',
  'bumi nyiur melambai': 'Sulawesi Utara',
  'bumi khatulistiwa': 'Kalimantan Barat (Pontianak)',
  'bumi cenderawasih': 'Papua',
  'kota minyak': 'Balikpapan',
  'kota intan': 'Martapura',
  'kota tepian': 'Samarinda',
  'kota bengawan': 'Solo (Surakarta)',
  'kota ukir': 'Jepara',
  'kota kretek': 'Kudus',
  'kota santri': 'Jombang / Gresik',
  'kota bahari': 'Tegal',
  'kota tape': 'Bondowoso',
  'kota getuk': 'Magelang',
  'kota mendoan': 'Purwokerto (Banyumas)',
  'kota brem': 'Madiun',
  'kota soto': 'Lamongan',
  'kota dodol': 'Garut',
  'kota jam gadang': 'Bukittinggi',
  'kota ambon manise': 'Ambon',
  'kota reog': 'Ponorogo',
  'kota tahu': 'Sumedang / Kediri',
  'negeri sakura': 'Jepang',
  'negeri matahari terbit': 'Jepang',
  'negeri gajah putih': 'Thailand',
  'lumbung padi asean': 'Thailand',
  'negeri lumbung padi': 'Thailand',
  'negeri seribu pagoda': 'Myanmar',
  'negeri jiran': 'Malaysia',
  'negeri singa': 'Singapura',
  'negeri tirai bambu': 'Tiongkok (China)',
  'negeri ginseng': 'Korea Selatan',
  'negeri kincir angin': 'Belanda',
  'negeri paman sam': 'Amerika Serikat',
  'negeri kanguru': 'Australia',
  'negeri piramida': 'Mesir',
  'negeri seribu menara': 'Mesir (Kairo)',
  'negeri matador': 'Spanyol',
  'negeri pizza': 'Italia',
  'negeri samba': 'Brasil',
  'negeri beruang merah': 'Rusia',
  'negeri seribu danau': 'Finlandia',
  'negeri petrodolar': 'Brunei Darussalam',
  'negeri sejuta gajah': 'Laos',
  'negeri kiwi': 'Selandia Baru',
  'negeri daun maple': 'Kanada',
  'negeri bollywood': 'India',
  'negeri taj mahal': 'India',
  'negeri menara eiffel': 'Prancis',
  'zamrud khatulistiwa': 'Indonesia',
};

// #5 AKRONIM RESMI & ORGANISASI DUNIA / INDONESIA
const AKRONIM_RESMI: Record<string, string> = {
  'asean': 'Association of Southeast Asian Nations',
  'pbb': 'Perserikatan Bangsa-Bangsa',
  'un': 'United Nations',
  'who': 'World Health Organization',
  'unesco': 'United Nations Educational, Scientific and Cultural Organization',
  'unicef': 'United Nations Children\'s Fund',
  'fao': 'Food and Agriculture Organization',
  'ilo': 'International Labour Organization',
  'unhcr': 'United Nations High Commissioner for Refugees',
  'imf': 'International Monetary Fund',
  'wto': 'World Trade Organization',
  'opec': 'Organization of the Petroleum Exporting Countries',
  'apec': 'Asia-Pacific Economic Cooperation',
  'nato': 'North Atlantic Treaty Organization',
  'nkri': 'Negara Kesatuan Republik Indonesia',
  'uud': 'Undang-Undang Dasar',
  'mpr': 'Majelis Permusyawaratan Rakyat',
  'dpr': 'Dewan Perwakilan Rakyat',
  'dpd': 'Dewan Perwakilan Daerah',
  'bpk': 'Badan Pemeriksa Keuangan',
  'ma': 'Mahkamah Agung',
  'mk': 'Mahkamah Konstitusi',
  'ky': 'Komisi Yudisial',
  'kpk': 'Komisi Pemberantasan Korupsi',
  'kpu': 'Komisi Pemilihan Umum',
  'bawaslu': 'Badan Pengawas Pemilihan Umum',
  'bmkg': 'Badan Meteorologi, Klimatologi, dan Geofisika',
  'bnpb': 'Badan Nasional Penanggulangan Bencana',
  'basarnas': 'Badan Nasional Pencarian dan Pertolongan',
  'bnn': 'Badan Narkotika Nasional',
  'bpom': 'Badan Pengawas Obat dan Makanan',
  'bps': 'Badan Pusat Statistik',
  'ojk': 'Otoritas Jasa Keuangan',
  'lps': 'Lembaga Penjamin Simpanan',
  'bulog': 'Badan Urusan Logistik',
  'bumn': 'Badan Usaha Milik Negara',
  'umkm': 'Usaha Mikro, Kecil, dan Menengah',
  'bpupki': 'Badan Penyelidik Usaha-usaha Persiapan Kemerdekaan Indonesia',
  'ppki': 'Panitia Persiapan Kemerdekaan Indonesia',
  'knip': 'Komite Nasional Indonesia Pusat',
  'tkr': 'Tentara Keamanan Rakyat',
  'petra': 'Pembela Tanah Air',
  'peta': 'Pembela Tanah Air',
  'pkk': 'Pemberdayaan Kesejahteraan Keluarga',
  'pmi': 'Palang Merah Indonesia',
  'pramuka': 'Praja Muda Karana',
};

// #3 PAHLAWAN NASIONAL (Asal Daerah)
const PAHLAWAN_ASAL: Record<string, string> = {
  'cut nyak dien': 'Aceh',
  'cut nyak dhien': 'Aceh',
  'teuku umar': 'Aceh',
  'cut meutia': 'Aceh',
  'sisingamangaraja xii': 'Sumatera Utara',
  'tuanku imam bonjol': 'Sumatera Barat',
  'imam bonjol': 'Sumatera Barat',
  'mohammad hatta': 'Sumatera Barat (Bukittinggi)',
  'sutan sjahrir': 'Sumatera Barat',
  'raden inten ii': 'Lampung',
  'dewi sartika': 'Jawa Barat',
  'otto iskandardinata': 'Jawa Barat',
  'pangeran diponegoro': 'Yogyakarta / Jawa Tengah',
  'diponegoro': 'Yogyakarta / Jawa Tengah',
  'ra kartini': 'Jawa Tengah (Jepara)',
  'kartini': 'Jawa Tengah (Jepara)',
  'jenderal sudirman': 'Jawa Tengah (Purbalingga)',
  'jenderal soedirman': 'Jawa Tengah (Purbalingga)',
  'ki hajar dewantara': 'Yogyakarta',
  'bung tomo': 'Jawa Timur (Surabaya)',
  'i gusti ngurah rai': 'Bali',
  'pangeran antasari': 'Kalimantan Selatan',
  'sultan hasanuddin': 'Sulawesi Selatan',
  'sam ratulangi': 'Sulawesi Utara',
  'kapitan pattimura': 'Maluku',
  'pattimura': 'Maluku',
  'martha christina tiahahu': 'Maluku',
  'frans kaisiepo': 'Papua',
  'silas papare': 'Papua',
};

// #2, #3, #4, #5, #11 Curated High-Precision Rules
const CULTURE_CIVICS_RULES: Array<{
  pattern: RegExp;
  answer: string;
  explanation: string;
  category: string;
}> = [
  // #2 PPKn, UUD 1945 & Garuda Pancasila
  {
    pattern: /jumlah\s+bulu\s+(?:(?:pada|di)\s+)?(?:(?:masing-masing|setiap|tiap|tiap-tiap)\s+)?sayap\s+(?:burung\s+)?garuda/i,
    answer: '17 helai',
    explanation: 'Masing-masing sayap Garuda Pancasila memiliki 17 helai bulu (tanggal 17 Proklamasi).',
    category: 'PPKN',
  },
  {
    pattern: /jumlah\s+bulu\s+(?:pada\s+)?ekor\s+(?:burung\s+)?garuda/i,
    answer: '8 helai',
    explanation: 'Ekor Garuda Pancasila memiliki 8 helai bulu (bulan ke-8, Agustus).',
    category: 'PPKN',
  },
  {
    pattern: /jumlah\s+bulu\s+(?:pada\s+)?(?:pangkal\s+ekor|bawah\s+perisai)\s+(?:burung\s+)?garuda/i,
    answer: '19 helai',
    explanation: 'Di bawah perisai / pangkal ekor Garuda Pancasila terdapat 19 helai bulu.',
    category: 'PPKN',
  },
  {
    pattern: /jumlah\s+bulu\s+(?:pada\s+)?leher\s+(?:burung\s+)?garuda/i,
    answer: '45 helai',
    explanation: 'Leher Garuda Pancasila memiliki 45 helai bulu (tahun 1945).',
    category: 'PPKN',
  },
  {
    pattern: /pasal\s+(?:berapa(?:kah)?\s+)?uud\s*1945\s+(?:yang\s+)?mengatur\s+(?:tentang\s+)?(?:bendera|bahasa|lambang\s+negara)/i,
    answer: 'Pasal 35 (Bendera), Pasal 36 (Bahasa), Pasal 36A (Lambang Negara)',
    explanation: 'Bab XV UUD 1945 mengatur Bendera (35), Bahasa (36), Lambang Negara (36A), dan Lagu Kebangsaan (36B).',
    category: 'PPKN',
  },
  {
    pattern: /pasal\s+35\s+uud\s*1945/i,
    answer: 'Bendera Negara Indonesia ialah Sang Merah Putih',
    explanation: 'Pasal 35 UUD 1945 mengatur bendera negara Sang Merah Putih.',
    category: 'PPKN',
  },
  {
    pattern: /pasal\s+36\s+uud\s*1945/i,
    answer: 'Bahasa Negara ialah Bahasa Indonesia',
    explanation: 'Pasal 36 UUD 1945 mengatur Bahasa Indonesia sebagai bahasa negara.',
    category: 'PPKN',
  },
  {
    pattern: /pasal\s+29\s+(?:ayat\s*2\s+)?uud\s*1945/i,
    answer: 'Kebebasan beragama dan beribadah',
    explanation: 'Pasal 29 UUD 1945 mengatur negara berdasar atas Ketuhanan YME dan kebebasan beragama.',
    category: 'PPKN',
  },
  {
    pattern: /pasal\s+31\s+uud\s*1945/i,
    answer: 'Hak mendapatkan pendidikan',
    explanation: 'Pasal 31 UUD 1945 mengatur pendidikan nasional dan hak warga negara atas pendidikan.',
    category: 'PPKN',
  },
  {
    pattern: /pasal\s+33\s+uud\s*1945/i,
    answer: 'Perekonomian nasional dan kesejahteraan sosial',
    explanation: 'Pasal 33 UUD 1945 mengatur perekonomian berasas kekeluargaan serta penguasaan bumi, air, dan kekayaan alam oleh negara.',
    category: 'PPKN',
  },
  {
    pattern: /pasal\s+34\s+uud\s*1945/i,
    answer: 'Fakir miskin dan anak-anak terlantar dipelihara oleh negara',
    explanation: 'Pasal 34 ayat (1) UUD 1945 mengatur pemeliharaan fakir miskin dan anak terlantar.',
    category: 'PPKN',
  },
  {
    pattern: /(?:berapa\s+kali|sudah\s+berapa\s+kali)\s+uud\s*1945\s+diamandemen/i,
    answer: '4 kali',
    explanation: 'UUD 1945 mengalami 4 kali amandemen (1999, 2000, 2001, dan 2002).',
    category: 'PPKN',
  },
  {
    pattern: /lembaga\s+(?:negara\s+)?yang\s+berwenang\s+menguji\s+undang-?undang\s+terhadap\s+uud/i,
    answer: 'Mahkamah Konstitusi (MK)',
    explanation: 'MK berwenang melakukan judicial review UU terhadap UUD 1945.',
    category: 'PPKN',
  },
  {
    pattern: /lembaga\s+(?:negara\s+)?yang\s+(?:berwenang\s+)?memeriksa\s+pengelolaan\s+keuangan\s+negara/i,
    answer: 'Badan Pemeriksa Keuangan (BPK)',
    explanation: 'BPK bertugas memeriksa pengelolaan dan tanggung jawab keuangan negara.',
    category: 'PPKN',
  },

  // #3 Sejarah RI & Kerajaan Nusantara
  {
    pattern: /kerajaan\s+hindu\s+tertua\s+(?:di\s+)?(?:indonesia|nusantara)/i,
    answer: 'Kerajaan Kutai',
    explanation: 'Kerajaan Kutai di Kalimantan Timur (abad ke-4 M) adalah kerajaan Hindu tertua di Indonesia.',
    category: 'SEJARAH',
  },
  {
    pattern: /raja\s+terkenal\s+(?:dari\s+)?kerajaan\s+kutai/i,
    answer: 'Raja Mulawarman',
    explanation: 'Raja Mulawarman tercatat pada Prasasti Yupa di Kerajaan Kutai.',
    category: 'SEJARAH',
  },
  // Kerajaan Islam per wilayah: kualifier wilayah wajib dihormati —
  // "pertama di Jawa" adalah Demak, bukan Samudera Pasai (Sumatera).
  {
    pattern: /kerajaan\s+islam\s+pertama\s+(?:di\s+)?(?:pulau\s+)?jawa/i,
    answer: 'Kerajaan Demak',
    explanation: 'Kerajaan Demak (awal abad ke-16) adalah kerajaan Islam pertama di Pulau Jawa.',
    category: 'SEJARAH',
  },
  {
    pattern: /kerajaan\s+islam\s+pertama\s+(?:di\s+)?(?:pulau\s+)?(?:sumatera|sumatra|aceh)/i,
    answer: 'Kerajaan Samudera Pasai',
    explanation: 'Kerajaan Samudera Pasai di Aceh (abad ke-13) adalah kerajaan Islam pertama di Sumatera.',
    category: 'SEJARAH',
  },
  {
    pattern: /kerajaan\s+islam\s+pertama\s+(?:di\s+)?(?:pulau\s+)?kalimantan/i,
    answer: 'Kerajaan Banjar',
    explanation: 'Kerajaan Banjar di Kalimantan Selatan menjadi kerajaan Islam pertama di Kalimantan (abad ke-16).',
    category: 'SEJARAH',
  },
  {
    pattern: /kerajaan\s+islam\s+pertama\s+(?:di\s+)?(?:pulau\s+)?sulawesi/i,
    answer: 'Kerajaan Gowa-Tallo',
    explanation: 'Kerajaan Gowa-Tallo di Sulawesi Selatan memeluk Islam pada awal abad ke-17 dan menjadi kerajaan Islam pertama yang berpengaruh di Sulawesi.',
    category: 'SEJARAH',
  },
  {
    pattern: /kerajaan\s+islam\s+terbesar\s+(?:di\s+)?(?:pulau\s+)?jawa/i,
    answer: 'Kesultanan Mataram',
    explanation: 'Kesultanan Mataram adalah kerajaan Islam terbesar di Pulau Jawa.',
    category: 'SEJARAH',
  },
  {
    pattern: /kerajaan\s+islam\s+pertama\s+(?:di\s+)?(?:indonesia|nusantara)/i,
    answer: 'Kerajaan Samudera Pasai',
    explanation: 'Kerajaan Samudera Pasai di Aceh (abad ke-13) dikenal sebagai kerajaan Islam pertama di Indonesia.',
    category: 'SEJARAH',
  },
  {
    pattern: /kerajaan\s+maritim\s+(?:buddha\s+)?terbesar\s+di\s+(?:indonesia|nusantara|sumatera)/i,
    answer: 'Kerajaan Sriwijaya',
    explanation: 'Kerajaan Sriwijaya berpusat di Palembang dan menjadi pusat maritim serta agama Buddha terbesar di Nusantara.',
    category: 'SEJARAH',
  },
  {
    pattern: /raja\s+(?:terbesar|paling\s+terkenal)\s+(?:dari\s+)?kerajaan\s+sriwijaya/i,
    answer: 'Raja Balaputradewa',
    explanation: 'Kerajaan Sriwijaya mencapai puncak kejayaan pada masa Raja Balaputradewa.',
    category: 'SEJARAH',
  },
  {
    pattern: /raja\s+(?:terbesar|puncak\s+kejayaan)\s+(?:dari\s+)?kerajaan\s+majapahit/i,
    answer: 'Raja Hayam Wuruk',
    explanation: 'Majapahit mencapai puncak kejayaan pada masa Hayam Wuruk didampingi Mahapatih Gajah Mada.',
    category: 'SEJARAH',
  },
  {
    pattern: /presiden\s+kedua\s+(?:republik\s+indonesia|ri|indonesia)/i,
    answer: 'Soeharto',
    explanation: 'Presiden ke-2 RI adalah Jenderal Besar TNI (Purn.) H. M. Soeharto (1967–1998).',
    category: 'SEJARAH',
  },
  {
    pattern: /presiden\s+ketiga\s+(?:republik\s+indonesia|ri|indonesia)/i,
    answer: 'B. J. Habibie',
    explanation: 'Presiden ke-3 RI adalah Bacharuddin Jusuf Habibie (1998–1999).',
    category: 'SEJARAH',
  },
  {
    pattern: /presiden\s+keempat\s+(?:republik\s+indonesia|ri|indonesia)/i,
    answer: 'Abdurrahman Wahid (Gus Dur)',
    explanation: 'Presiden ke-4 RI adalah K. H. Abdurrahman Wahid / Gus Dur (1999–2001).',
    category: 'SEJARAH',
  },
  {
    pattern: /presiden\s+kelima\s+(?:republik\s+indonesia|ri|indonesia)/i,
    answer: 'Megawati Soekarnoputri',
    explanation: 'Presiden ke-5 RI sekaligus presiden wanita pertama Indonesia (2001–2004).',
    category: 'SEJARAH',
  },
  {
    pattern: /presiden\s+keenam\s+(?:republik\s+indonesia|ri|indonesia)/i,
    answer: 'Susilo Bambang Yudhoyono (SBY)',
    explanation: 'Presiden ke-6 RI (2004–2014).',
    category: 'SEJARAH',
  },
  {
    pattern: /presiden\s+ketujuh\s+(?:republik\s+indonesia|ri|indonesia)/i,
    answer: 'Joko Widodo',
    explanation: 'Presiden ke-7 RI (2014–2024).',
    category: 'SEJARAH',
  },
  {
    pattern: /presiden\s+kedelapan\s+(?:republik\s+indonesia|ri|indonesia)/i,
    answer: 'Prabowo Subianto',
    explanation: 'Presiden ke-8 RI (mulai 20 Oktober 2024).',
    category: 'SEJARAH',
  },
  {
    pattern: /organisasi\s+pergerakan\s+nasional\s+pertama\s+(?:di\s+)?indonesia/i,
    answer: 'Budi Utomo',
    explanation: 'Budi Utomo didirikan pada 20 Mei 1908 oleh Dr. Sutomo dkk. (diperingati sebagai Hari Kebangkitan Nasional).',
    category: 'SEJARAH',
  },
  {
    pattern: /siapa(?:kah)?\s+pendiri\s+budi\s+utomo/i,
    answer: 'Dr. Sutomo',
    explanation: 'Dr. Sutomo bersama para mahasiswa STOVIA mendirikan Budi Utomo pada 20 Mei 1908.',
    category: 'SEJARAH',
  },
  {
    pattern: /pahlawan\s+(?:yang\s+)?dijuluki\s+ayam\s+jantan\s+dari\s+timur/i,
    answer: 'Sultan Hasanuddin',
    explanation: 'Sultan Hasanuddin dari Kerajaan Gowa-Tallo dijuluki Ayam Jantan dari Timur oleh Belanda.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?!.*(?:kapan|tanggal|tahun|siapa\s+yang\s+membawa|bukan|kecuali|selain)).*(?:soekarno.*hatta|hatta.*soekarno).*(?:dibawa|diamankan|diculik|disembunyikan).*(?:pemuda|sebelum\s+proklamasi).*(?:mana|kota|daerah|tempat)/i,
    answer: 'Rengasdengklok',
    explanation: 'Menjelang Proklamasi (16 Agustus 1945), golongan pemuda mengamankan Soekarno dan Mohammad Hatta ke Rengasdengklok, Karawang, Jawa Barat.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?!.*(?:kapan|tanggal|bukan|kecuali|selain)).*(?:siapa|tokoh).*(?:arek-arek\s+surabaya|pertempuran\s+surabaya).*(?:pidato|radio|10\s+november|november\s+1945)/i,
    answer: 'Bung Tomo (Sutomo)',
    explanation: 'Bung Tomo (Sutomo) membangkitkan semangat juang arek-arek Surabaya melalui pidato radio pada November 1945.',
    category: 'SEJARAH',
  },

  // #2b Lembaga Negara Indonesia & Tugasnya (PPKn & Ekonomi)
  {
    pattern: /(?:lembaga|badan|bank)(?:\s+negara)?\s+(?:yang\s+)?(?:bertugas|berwenang|berfungsi)\s+(?:menjaga|memelihara)\s+(?:dan\s+mencapai\s+)?(?:kestabilan|stabilitas)\s+nilai\s+rupiah/i,
    answer: 'Bank Indonesia (BI)',
    explanation: 'Berdasarkan UU No. 23 Tahun 1999 (jo. UU P2SK), Bank Indonesia (BI) adalah bank sentral RI yang bertugas mencapai dan memelihara kestabilan nilai rupiah.',
    category: 'PPKN & EKONOMI',
  },
  {
    pattern: /bank\s+sentral\s+(?:di\s+|negara\s+)?(?:republik\s+)?indonesia/i,
    answer: 'Bank Indonesia (BI)',
    explanation: 'Bank Indonesia (BI) merupakan bank sentral Republik Indonesia.',
    category: 'PPKN & EKONOMI',
  },
  {
    pattern: /(?:lembaga|badan)(?:\s+negara)?\s+(?:yang\s+)?(?:bertugas|berwenang)\s+(?:mengatur\s+dan\s+)?mengawasi\s+(?:sektor\s+)?(?:jasa\s+keuangan|perbankan|pasar\s+modal)/i,
    answer: 'Otoritas Jasa Keuangan (OJK)',
    explanation: 'OJK bertugas menyelenggarakan sistem pengaturan dan pengawasan yang terintegrasi terhadap keseluruhan kegiatan di dalam sektor jasa keuangan.',
    category: 'PPKN & EKONOMI',
  },
  {
    pattern: /(?:lembaga|badan)(?:\s+negara)?\s+(?:yang\s+)?(?:bertugas|berfungsi)\s+menjamin\s+simpanan\s+(?:nasabah\s+)?(?:bank|perbankan)/i,
    answer: 'Lembaga Penjamin Simpanan (LPS)',
    explanation: 'LPS bertugas menjamin simpanan nasabah penyimpan dan turut aktif memelihara stabilitas sistem perbankan.',
    category: 'PPKN & EKONOMI',
  },
  {
    pattern: /(?:lembaga|badan)(?:\s+negara)?\s+(?:yang\s+)?(?:bertugas|berwenang)\s+memeriksa\s+(?:pengelolaan\s+(?:dan\s+tanggung\s+jawab\s+(?:tentang\s+)?)?)?keuangan\s+negara/i,
    answer: 'Badan Pemeriksa Keuangan (BPK)',
    explanation: 'Sesuai Pasal 23E UUD 1945, BPK bertugas memeriksa pengelolaan dan tanggung jawab tentang keuangan negara.',
    category: 'PPKN',
  },
  {
    pattern: /(?:lembaga|badan)(?:\s+negara)?\s+(?:yang\s+)?(?:berwenang|bertugas)\s+menguji\s+undang-?undang\s+terhadap\s+(?:uud|undang-?undang\s+dasar)\s*1945/i,
    answer: 'Mahkamah Konstitusi (MK)',
    explanation: 'Sesuai Pasal 24C UUD 1945, Mahkamah Konstitusi berwenang menguji undang-undang terhadap UUD 1945 dan memutus sengketa hasil pemilu.',
    category: 'PPKN',
  },
  {
    pattern: /(?:lembaga|badan)(?:\s+negara)?\s+(?:yang\s+)?(?:berwenang|bertugas)\s+menguji\s+peraturan\s+perundang-?undangan\s+di\s+bawah\s+undang-?undang/i,
    answer: 'Mahkamah Agung (MA)',
    explanation: 'Sesuai Pasal 24A UUD 1945, Mahkamah Agung berwenang mengadili pada tingkat kasasi dan menguji peraturan di bawah undang-undang terhadap undang-undang.',
    category: 'PPKN',
  },
  {
    pattern: /(?:lembaga|badan)(?:\s+negara)?\s+(?:yang\s+)?(?:berwenang|bertugas)\s+mengusulkan\s+pengangkatan\s+hakim\s+agung/i,
    answer: 'Komisi Yudisial (KY)',
    explanation: 'Sesuai Pasal 24B UUD 1945, Komisi Yudisial berwenang mengusulkan pengangkatan hakim agung serta menjaga kehormatan dan perilaku hakim.',
    category: 'PPKN',
  },
  {
    pattern: /(?:lembaga|badan)(?:\s+negara)?\s+(?:yang\s+)?(?:berwenang|bertugas)\s+mengubah\s+dan\s+menetapkan\s+(?:uud|undang-?undang\s+dasar)/i,
    answer: 'Majelis Permusyawaratan Rakyat (MPR)',
    explanation: 'Sesuai Pasal 3 ayat (1) UUD 1945, MPR berwenang mengubah dan menetapkan Undang-Undang Dasar.',
    category: 'PPKN',
  },
  {
    pattern: /(?:lembaga|badan)(?:\s+negara)?\s+(?:yang\s+)?(?:bertugas|berwenang)\s+(?:memberantas|pencegahan\s+dan\s+pemberantasan)\s+(?:tindak\s+pidana\s+)?korupsi/i,
    answer: 'Komisi Pemberantasan Korupsi (KPK)',
    explanation: 'KPK adalah lembaga negara yang bertugas melakukan pemberantasan tindak pidana korupsi secara independen.',
    category: 'PPKN',
  },
  {
    pattern: /^(?!.*(?:ketua|kapan|tahun\s+berapa|alamat|gedung|kantor|pasal|kepanjangan|singkatan|(?:apa\s+(?:itu|tugas|fungsi|wewenang)\s+dkpp|dkpp\s+(?:adalah|merupakan|bertugas)))).*(?:lembaga|badan|dewan)(?:\s+negara)?.*(?:kode\s+etik|pelanggaran\s+kode\s+etik)\s+(?:penyelenggara\s+)?(?:pemilu|pemilihan\s+umum)/i,
    answer: 'Dewan Kehormatan Penyelenggara Pemilu (DKPP)',
    explanation: 'DKPP bertugas menangani pelanggaran kode etik penyelenggara pemilihan umum di Indonesia.',
    category: 'PPKN',
  },
  {
    pattern: /^(?!.*(?:ketua|kapan|tahun\s+berapa|alamat|gedung|kantor|pasal|kepanjangan|singkatan|(?:apa\s+(?:itu|tugas|fungsi|wewenang)\s+bawaslu|bawaslu\s+(?:adalah|merupakan|bertugas))|kode\s+etik|sengketa\s+hasil)).*(?:(?:lembaga|badan|instansi)(?:\s+negara)?\s+(?:(?:yang\s+)?(?:bertugas|berwenang|berfungsi)\s+mengawasi|pengawas)\s+(?:penyelenggaraan\s+)?(?:pemilu|pemilihan\s+umum)|^pengawas\s+(?:penyelenggaraan\s+)?(?:pemilu|pemilihan\s+umum))/i,
    answer: 'Badan Pengawas Pemilihan Umum (Bawaslu)',
    explanation: 'Bawaslu bertugas mengawasi penyelenggaraan pemilihan umum di seluruh wilayah NKRI.',
    category: 'PPKN',
  },
  {
    pattern: /^(?!.*(?:ketua|kapan|tahun\s+berapa|alamat|gedung|kantor|pasal|kepanjangan|singkatan|(?:apa\s+(?:itu|tugas|fungsi|wewenang)\s+kpu|kpu\s+(?:adalah|merupakan|bertugas))|pengawas|mengawasi|kode\s+etik|kehormatan|sengketa\s+hasil)).*(?:lembaga|badan|komisi|instansi)(?:\s+negara)?\s+(?:(?:yang\s+)?(?:bertugas|berwenang|berfungsi)\s+menyelenggarakan|penyelenggara)\s+(?:pemilu|pemilihan\s+umum)/i,
    answer: 'Komisi Pemilihan Umum (KPU)',
    explanation: 'KPU adalah lembaga penyelenggara pemilihan umum di Indonesia yang bersifat nasional, tetap, dan mandiri.',
    category: 'PPKN',
  },
  {
    pattern: /(?:lembaga|badan)(?:\s+negara)?\s+(?:yang\s+)?(?:bertugas|berwenang)\s+mengawasi\s+penyelenggaraan\s+pelayanan\s+publik/i,
    answer: 'Ombudsman Republik Indonesia',
    explanation: 'Ombudsman RI adalah lembaga negara yang berwenang mengawasi penyelenggaraan pelayanan publik.',
    category: 'PPKN',
  },
  {
    pattern: /(?:badan|lembaga)\s+legislatif\s+(?:yang\s+)?(?:berfungsi|bertugas|berwenang)\s+membentuk\s+undang-?undang\s+(?:bersama\s+presiden)?/i,
    answer: 'Dewan Perwakilan Rakyat (DPR)',
    explanation: 'Sesuai Pasal 20 ayat (1) dan (2) UUD 1945, DPR memegang kekuasaan membentuk undang-undang bersama Presiden.',
    category: 'PPKN',
  },

  // #4 Geografi & Selat Indonesia
  {
    pattern: /selat\s+yang\s+memisahkan\s+(?:pulau\s+)?jawa\s+dan\s+(?:pulau\s+)?sumat(?:e)?ra/i,
    answer: 'Selat Sunda',
    explanation: 'Selat Sunda menghubungkan Laut Jawa dan Samudra Hindia serta memisahkan Pulau Jawa dan Sumatera.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /selat\s+yang\s+memisahkan\s+(?:pulau\s+)?jawa\s+dan\s+(?:pulau\s+)?bali/i,
    answer: 'Selat Bali',
    explanation: 'Selat Bali memisahkan Pulau Jawa (Banyuwangi) dan Pulau Bali (Gilimanuk).',
    category: 'GEOGRAFI',
  },
  {
    pattern: /selat\s+yang\s+memisahkan\s+(?:pulau\s+)?kalimantan\s+dan\s+(?:pulau\s+)?sulawesi/i,
    answer: 'Selat Makassar',
    explanation: 'Selat Makassar memisahkan Pulau Kalimantan dan Pulau Sulawesi.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /selat\s+yang\s+memisahkan\s+(?:pulau\s+)?sumat(?:e)?ra\s+dan\s+(?:semenanjung\s+)?malaysia/i,
    answer: 'Selat Malaka',
    explanation: 'Selat Malaka memisahkan Pulau Sumatera dan Semenanjung Malaysia.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /selat\s+yang\s+memisahkan\s+(?:pulau\s+)?bali\s+dan\s+(?:pulau\s+)?lombok/i,
    answer: 'Selat Lombok',
    explanation: 'Selat Lombok memisahkan Pulau Bali dan Pulau Lombok sekaligus menjadi bagian Garis Wallace.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /gunung\s+tertinggi\s+di\s+pulau\s+jawa(?:\s+(?:adalah|itu|apa))?\s*\??$/i,
    answer: 'Gunung Semeru',
    explanation: 'Gunung Semeru (3.676 mdpl) di Jawa Timur adalah gunung tertinggi di Pulau Jawa.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /gunung\s+tertinggi\s+di\s+pulau\s+sumat(?:e)?ra(?:\s+(?:adalah|itu|apa))?\s*\??$/i,
    answer: 'Gunung Kerinci',
    explanation: 'Gunung Kerinci (3.805 mdpl) adalah gunung berapi tertinggi di Indonesia dan Pulau Sumatera.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /pulau\s+terbesar\s+di\s+dunia(?:\s+(?:adalah|itu|apa))?\s*\??$/i,
    answer: 'Greenland',
    explanation: 'Greenland adalah pulau terbesar di dunia (di luar benua Australia).',
    category: 'GEOGRAFI',
  },
  {
    pattern: /pulau\s+terbesar\s+di\s+indonesia(?:\s+(?:adalah|itu|apa))?\s*\??$/i,
    answer: 'Papua (atau Kalimantan untuk wilayah yang terluas di NKRI)',
    explanation: 'Secara geografis Papua pulau terbesar (sebagian wilayah RI), sedangkan Kalimantan bagian terbesar milik Indonesia.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /negara\s+terluas\s+di\s+dunia(?:\s+(?:adalah|itu|apa))?\s*\??$/i,
    answer: 'Rusia',
    explanation: 'Rusia adalah negara dengan luas wilayah terbesar di dunia (~17,1 juta km²).',
    category: 'GEOGRAFI',
  },
  {
    pattern: /negara\s+terkecil\s+di\s+dunia(?:\s+(?:adalah|itu|apa))?\s*\??$/i,
    answer: 'Vatikan',
    explanation: 'Kota Vatikan (~0,44 km²) adalah negara merdeka terkecil di dunia.',
    category: 'GEOGRAFI',
  },

  // #5 ASEAN & Organisasi Dunia
  {
    pattern: /(?:kapan|tanggal\s+berapa)\s+asean\s+(?:didirikan|berdiri|dibentuk)/i,
    answer: '8 Agustus 1967',
    explanation: 'ASEAN didirikan melalui Deklarasi Bangkok pada 8 Agustus 1967.',
    category: 'SEJARAH',
  },
  {
    pattern: /(?:di\s+mana|dimana)\s+asean\s+(?:didirikan|dibentuk)/i,
    answer: 'Bangkok, Thailand',
    explanation: 'ASEAN dibentuk melalui Deklarasi Bangkok pada 8 Agustus 1967.',
    category: 'SEJARAH',
  },
  {
    pattern: /tokoh\s+pendiri\s+asean\s+dari\s+indonesia/i,
    answer: 'Adam Malik',
    explanation: 'Adam Malik mewakili Indonesia menandatangani Deklarasi Bangkok 1967.',
    category: 'SEJARAH',
  },
  {
    pattern: /^(?!.*\b(?:kapan|tanggal|tahun|di\s+mana|dimana|mengapa|kenapa|tujuan|latar\s+belakang|menandatangani|ditandatangani)\b).*(?:(?:siapa(?:kah)?\s+)?5\s+negara\s+pendiri\s+asean|negara\s+pendiri\s+asean)/i,
    answer: 'Indonesia, Malaysia, Thailand, Singapura, dan Filipina',
    explanation: 'Kelima negara tersebut menandatangani Deklarasi Bangkok pada 8 Agustus 1967.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /(?:kapan|tanggal\s+berapa)\s+pbb\s+(?:didirikan|berdiri|dibentuk)/i,
    answer: '24 Oktober 1945',
    explanation: 'Perserikatan Bangsa-Bangsa (PBB) resmi berdiri pada 24 Oktober 1945.',
    category: 'SEJARAH',
  },
  {
    pattern: /(?:di\s+mana|dimana)\s+markas\s+(?:besar\s+)?pbb/i,
    answer: 'New York, Amerika Serikat',
    explanation: 'Markas besar PBB terletak di Kota New York, AS.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /(?:di\s+mana|dimana)\s+sekretariat\s+asean/i,
    answer: 'Jakarta, Indonesia',
    explanation: 'Gedung Sekretariat ASEAN berlokasi di Jakarta Selatan, Indonesia.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /negara\s+(?:yang\s+)?(?:memiliki|punya|dengan)\s+(?:tiga|3)\s+ibu\s+kota/i,
    answer: 'Afrika Selatan',
    explanation: 'Afrika Selatan memiliki tiga ibu kota resmi sekaligus: Pretoria (eksekutif), Cape Town (legislatif), dan Bloemfontein (yudikatif).',
    category: 'GEOGRAFI',
  },

  // #11 Pramuka, Hari Nasional & Flora-Fauna Identitas
  {
    pattern: /siapa(?:kah)?\s+bapak\s+(?:pandu|pramuka)\s+dunia/i,
    answer: 'Lord Robert Baden-Powell',
    explanation: 'Lord Baden-Powell adalah pendiri gerakan kepanduan dunia.',
    category: 'UMUM',
  },
  {
    pattern: /siapa(?:kah)?\s+bapak\s+pramuka\s+indonesia/i,
    answer: 'Sri Sultan Hamengkubuwono IX',
    explanation: 'Sri Sultan Hamengkubuwono IX adalah Ketua Kwarnas pertama dan Bapak Pramuka Indonesia.',
    category: 'UMUM',
  },
  {
    pattern: /(?:kapan|tanggal\s+berapa)\s+hari\s+pramuka/i,
    answer: '14 Agustus',
    explanation: 'Hari Pramuka Indonesia diperingati setiap tanggal 14 Agustus (sejak 1961).',
    category: 'UMUM',
  },
  {
    pattern: /lambang\s+gerakan\s+pramuka(?:\s+indonesia)?/i,
    answer: 'Tunas Kelapa',
    explanation: 'Tunas Kelapa (Cikal) diciptakan oleh Soenardjo Atmodipoerwo sebagai lambang Pramuka.',
    category: 'UMUM',
  },
  {
    pattern: /(?:kapan|tanggal\s+berapa)\s+hari\s+kebangkitan\s+nasional/i,
    answer: '20 Mei',
    explanation: 'Memperingati berdirinya Budi Utomo pada 20 Mei 1908.',
    category: 'SEJARAH',
  },
  {
    pattern: /(?:kapan|tanggal\s+berapa)\s+hari\s+kesaktian\s+pancasila/i,
    answer: '1 Oktober',
    explanation: 'Hari Kesaktian Pancasila diperingati setiap tanggal 1 Oktober.',
    category: 'SEJARAH',
  },
  {
    pattern: /(?:kapan|tanggal\s+berapa)\s+hari\s+batik\s+nasional/i,
    answer: '2 Oktober',
    explanation: 'UNESCO menetapkan Batik Indonesia sebagai Warisan Budaya Takbenda pada 2 Oktober 2009.',
    category: 'UMUM',
  },
  {
    pattern: /(?:kapan|tanggal\s+berapa)\s+hari\s+guru\s+nasional/i,
    answer: '25 November',
    explanation: 'Memperingati berdirinya PGRI pada 25 November 1945.',
    category: 'UMUM',
  },
  {
    pattern: /(?:kapan|tanggal\s+berapa)\s+hari\s+ibu(?:\s+indonesia|\s+nasional)?/i,
    answer: '22 Desember',
    explanation: 'Memperingati Kongres Perempuan Indonesia I pada 22 Desember 1928.',
    category: 'UMUM',
  },
  {
    pattern: /(?:kapan|tanggal\s+berapa)\s+hari\s+(?:tni|tentara\s+nasional\s+indonesia)/i,
    answer: '5 Oktober',
    explanation: 'Hari TNI diperingati setiap 5 Oktober (berdirinya TKR 5 Oktober 1945).',
    category: 'SEJARAH',
  },
  {
    pattern: /puspa\s+bangsa\s+indonesia|bunga\s+nasional\s+indonesia/i,
    answer: 'Melati Putih',
    explanation: 'Melati Putih adalah Puspa Bangsa Indonesia (Anggrek Bulan = Puspa Pesona, Rafflesia arnoldii = Puspa Langka).',
    category: 'UMUM',
  },
  {
    pattern: /puspa\s+pesona\s+indonesia/i,
    answer: 'Anggrek Bulan',
    explanation: 'Anggrek Bulan (Phalaenopsis amabilis) adalah Puspa Pesona Indonesia.',
    category: 'UMUM',
  },
  {
    pattern: /puspa\s+langka\s+indonesia/i,
    answer: 'Padma Raksasa (Rafflesia arnoldii)',
    explanation: 'Rafflesia arnoldii adalah Puspa Langka Indonesia.',
    category: 'UMUM',
  },
  {
    pattern: /satwa\s+nasional\s+indonesia/i,
    answer: 'Komodo',
    explanation: 'Komodo adalah Satwa Nasional Indonesia (Ikan Siluk Merah = Satwa Pesona, Elang Jawa = Satwa Langka).',
    category: 'UMUM',
  },
  // #12 Sosiologi — Tingkatan Daya Ikat Norma Sosial (Usage < Folkways < Mores < Custom)
  {
    pattern: /norma\s+(?:sosial\s+)?(?:yang\s+)?(?:memiliki\s+)?daya\s+ikat(?:nya)?\s+(?:yang\s+)?paling\s+kuat/i,
    answer: 'Adat istiadat (Custom)',
    explanation: 'Urutan daya ikat norma sosial dari terlemah ke terkuat: Usage (Cara) < Folkways (Kebiasaan) < Mores (Tata kelakuan) < Custom (Adat istiadat), dengan sanksi berat seperti pengucilan atau sanksi adat/hukum.',
    category: 'SOSIOLOGI',
  },
  {
    pattern: /norma\s+(?:sosial\s+)?(?:yang\s+)?(?:memiliki\s+)?daya\s+ikat(?:nya)?\s+(?:yang\s+)?paling\s+(?:lemah|rendah|ringan)/i,
    answer: 'Cara (Usage)',
    explanation: 'Cara (Usage) memiliki daya ikat paling lemah dalam tingkatan norma sosial dan sanksinya hanya berupa celaan atau teguran ringan.',
    category: 'SOSIOLOGI',
  },
];

export function solveCultureAndCivics(norm: string, raw: string): KnowledgeHit | null {
  // 0. Target SUKU: "Tari Saman berasal dari suku apa di Aceh?" / "Rumah
  // adat Tongkonan milik suku apa?" Jawab sukunya; bila suku tidak ada di
  // bank, kembalikan null agar server/AI yang menjawab — jangan pernah
  // menjawab nama provinsi untuk target suku.
  const asksSuku = /\bsuku\s+(?:apa|apakah|mana|manakah)\b/i.test(norm) || /\bdari\s+suku\b/i.test(norm);
  if (asksSuku) {
    const sortedKeys = Object.keys(BUDAYA_TO_SUKU).sort((a, b) => b.length - a.length);
    for (const key of sortedKeys) {
      const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, 'i').test(norm)) {
        return {
          answer: BUDAYA_TO_SUKU[key],
          explanation: `${key.replace(/\b\w/g, (c) => c.toUpperCase())} berasal dari ${BUDAYA_TO_SUKU[key]}.`,
          category: 'BUDAYA',
        };
      }
    }
    return null;
  }

  // 1. Rumah adat ("Rumah adat Tongkonan berasal dari provinsi apa?" / "Apa rumah adat Papua?")
  const rumahOrigin = norm.match(
    /rumah\s+adat\s+([a-z\s-]+?)\s+(?:berasal\s+dari|dari\s+provinsi|dari\s+daerah|adalah\s+milik)/i
  );
  if (rumahOrigin) {
    const key = rumahOrigin[1].replace(/^rumah\s+/i, '').trim();
    if (RUMAH_ADAT_TO_PROV[key]) {
      return {
        answer: RUMAH_ADAT_TO_PROV[key],
        explanation: `Rumah adat ${key} berasal dari ${RUMAH_ADAT_TO_PROV[key]}.`,
        category: 'BUDAYA',
      };
    }
  }
  const rumahOfProv = norm.match(
    /^(?:(?:apakah|apa)\s+)?(?:nama\s+)?rumah\s+adat\s+(?:dari\s+|provinsi\s+|masyarakat\s+|suku\s+)*([a-z\s]+?)(?:\s+(?:adalah|apa))?$/i
  );
  if (rumahOfProv) {
    const prov = rumahOfProv[1].replace(/^(?:provinsi|daerah|dari)\s+/i, '').trim();
    if (PROV_TO_RUMAH_ADAT[prov]) {
      return {
        answer: PROV_TO_RUMAH_ADAT[prov],
        explanation: `Rumah adat khas ${prov} adalah ${PROV_TO_RUMAH_ADAT[prov]}.`,
        category: 'BUDAYA',
      };
    }
  }

  // 2. Tari daerah
  const tariMatch = norm.match(
    /tari(?:an)?\s+([a-z\s-]+?)\s+(?:berasal\s+dari|dari\s+(?:provinsi|daerah|mana))/i
  );
  if (tariMatch) {
    const key = tariMatch[1].trim();
    if (TARI_DAERAH_TO_PROV[key]) {
      return {
        answer: TARI_DAERAH_TO_PROV[key],
        explanation: `Tari ${key} adalah tarian tradisional dari ${TARI_DAERAH_TO_PROV[key]}.`,
        category: 'BUDAYA',
      };
    }
  }

  // 3. Alat musik tradisional, senjata, lagu daerah, makanan khas, rumah adat, tari, pahlawan
  const musikMatch = norm.match(
    /(?:alat\s+musik(?:\s+tradisional)?\s+)?([a-z\s-]+?)\s+berasal\s+dari(?:\s+(?:provinsi|daerah|kota|pulau|wilayah|mana|manakah|apa))*$/i
  );
  if (musikMatch) {
    const key = musikMatch[1]
      .replace(/^(?:dari\s+mana(?:kah)?|alat\s+musik|senjata\s+tradisional|lagu\s+daerah|makanan\s+khas|rumah\s+adat|tari(?:an)?)\s+/i, '')
      .trim();
    if (ALAT_MUSIK_TO_PROV[key]) {
      return {
        answer: ALAT_MUSIK_TO_PROV[key],
        explanation: `Alat musik tradisional ${key} berasal dari ${ALAT_MUSIK_TO_PROV[key]}.`,
        category: 'BUDAYA',
      };
    }
    if (SENJATA_TRADISIONAL_TO_PROV[key]) {
      return {
        answer: SENJATA_TRADISIONAL_TO_PROV[key],
        explanation: `Senjata tradisional ${key} berasal dari ${SENJATA_TRADISIONAL_TO_PROV[key]}.`,
        category: 'BUDAYA',
      };
    }
    if (LAGU_DAERAH_TO_PROV[key]) {
      return {
        answer: LAGU_DAERAH_TO_PROV[key],
        explanation: `Lagu daerah "${key}" berasal dari ${LAGU_DAERAH_TO_PROV[key]}.`,
        category: 'BUDAYA',
      };
    }
    if (MAKANAN_KHAS_TO_PROV[key]) {
      return {
        answer: MAKANAN_KHAS_TO_PROV[key],
        explanation: `Makanan khas ${key} berasal dari ${MAKANAN_KHAS_TO_PROV[key]}.`,
        category: 'BUDAYA',
      };
    }
    if (RUMAH_ADAT_TO_PROV[key]) {
      return {
        answer: RUMAH_ADAT_TO_PROV[key],
        explanation: `Rumah adat ${key} berasal dari ${RUMAH_ADAT_TO_PROV[key]}.`,
        category: 'BUDAYA',
      };
    }
    if (TARI_DAERAH_TO_PROV[key]) {
      return {
        answer: TARI_DAERAH_TO_PROV[key],
        explanation: `Tari ${key} berasal dari ${TARI_DAERAH_TO_PROV[key]}.`,
        category: 'BUDAYA',
      };
    }
    if (PAHLAWAN_ASAL[key]) {
      return {
        answer: PAHLAWAN_ASAL[key],
        explanation: `Pahlawan nasional ${key} berasal dari ${PAHLAWAN_ASAL[key]}.`,
        category: 'SEJARAH',
      };
    }
  }

  // 4. Julukan kota/pulau/negara ("Kota apa yang dijuluki Kota Hujan?" / "Julukan Pulau Seribu Masjid adalah untuk pulau apa?")
  if (
    !/\b(?:mengapa|kenapa|alasan|sebab|di\s+provinsi\s+mana|provinsi\s+mana)\b/i.test(norm) &&
    (/\b(juluk\w*|dijuluki|berjuluk|sebutan)\b|dikenal\s+(?:sebagai|dengan)\b/i.test(norm) ||
      /(?:pulau|kota|negara|daerah|provinsi|bumi|negeri)\s+.+\s+adalah\s+(?:untuk\s+)?(?:kota|pulau|negara|daerah|provinsi)\s+apa/i.test(norm))
  ) {
    const sortedJulukan = Object.entries(JULUKAN_TO_ENTITY).sort((a, b) => b[0].length - a[0].length);
    for (const [julukan, entity] of sortedJulukan) {
      const escaped = julukan.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`(?:^|\\s|[("'])${escaped}(?:$|\\s|[)"',?!.])`, 'i').test(norm)) {
        return {
          answer: entity,
          explanation: `${entity} dikenal dengan julukan "${julukan.replace(/\b\w/g, (c) => c.toUpperCase())}".`,
          category: 'GEOGRAFI',
        };
      }
    }
  }

  // 5. Kepanjangan akronim resmi ("Apa kepanjangan dari ASEAN?" / "Kepanjangan BMKG adalah")
  const akronimMatch = norm.match(
    /^(?:(?:apakah|apa)\s+)?kepanjangan\s+(?:dari\s+|singkatan\s+)*([a-z0-9]+)(?:\s+(?:adalah|apa))?$/i
  );
  if (akronimMatch) {
    const key = akronimMatch[1].toLowerCase().trim();
    if (AKRONIM_RESMI[key]) {
      return {
        answer: AKRONIM_RESMI[key],
        explanation: `${key.toUpperCase()} merupakan singkatan dari ${AKRONIM_RESMI[key]}.`,
        category: 'UMUM',
      };
    }
  }

  // 6. Curated PPKn, Sejarah, Geografi, ASEAN, Pramuka rules
  for (const rule of CULTURE_CIVICS_RULES) {
    if (rule.pattern.test(norm) || rule.pattern.test(raw)) {
      return {
        answer: rule.answer,
        explanation: rule.explanation,
        category: rule.category,
      };
    }
  }

  return null;
}
