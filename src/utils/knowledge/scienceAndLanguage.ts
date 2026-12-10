/**
 * Offline Indonesian Cerdas Cermat Knowledge Module — Part 2 (0 ms)
 * Covers:
 *  #6  Agama & Wali Songo (Nabi, Malaikat, Khulafaur Rasyidin, Wali Songo, 6 Agama Resmi)
 *  #7  Biologi & Tubuh Manusia (Vitamin, Enzim, Organel Sel, Simbiosis, Sistem Organ)
 *  #8  Fisika & Kimia Sekolah (Perubahan Wujud Zat, Hukum Fisika, Asam-Basa)
 *  #9  Bahasa Indonesia (Majas, Peribahasa, Sinonim/Antonim)
 *  #10 Olahraga & Induk Organisasi (PSSI, PBSI, BWF, FIFA, Jumlah Pemain)
 *  #12 Informatika, Teknologi & Sejarah Dunia (Istilah IT, Penemu, 7 Keajaiban Dunia)
 */

import type { KnowledgeHit } from './cultureAndCivics';

// #6 WALI SONGO (Nama Asli & Daerah)
const WALI_SONGO_NAMA_ASLI: Record<string, string> = {
  'sunan gresik': 'Maulana Malik Ibrahim',
  'sunan ampel': 'Raden Rahmat',
  'sunan bonang': 'Raden Makhdum Ibrahim',
  'sunan drajat': 'Raden Qasim',
  'sunan kudus': 'Ja\'far Shadiq',
  'sunan giri': 'Raden Paku (Muhammad Ainul Yaqin)',
  'sunan kalijaga': 'Raden Said',
  'sunan muria': 'Raden Umar Said',
  'sunan gunung jati': 'Syarif Hidayatullah',
};

// #6 10 MALAIKAT & TUGASNYA
const MALAIKAT_TUGAS: Record<string, string> = {
  'jibril': 'Menyampaikan wahyu',
  'mikail': 'Membagikan rezeki dan mengatur hujan',
  'israfil': 'Meniup sangkakala pada hari kiamat',
  'izrail': 'Mencabut nyawa',
  'munkar': 'Menanyai manusia di alam kubur',
  'nakir': 'Menanyai manusia di alam kubur',
  'raqib': 'Mencatat amal baik',
  'atid': 'Mencatat amal buruk',
  'malik': 'Menjaga pintu neraka',
  'ridwan': 'Menjaga pintu surga',
};

// #9 SINONIM & ANTONIM POPULER CERDAS CERMAT / TIU
const SINONIM_MAP: Record<string, string> = {
  'evokasi': 'Penggugah rasa',
  'insomnia': 'Tidak bisa tidur',
  'korelasi': 'Hubungan',
  'bonafide': 'Dapat dipercaya',
  'iterasi': 'Perulangan',
  'prolog': 'Pendahuluan',
  'epilog': 'Penutup',
  'absurd': 'Tidak masuk akal',
  'ambigu': 'Bermakna ganda',
  'anonim': 'Tanpa nama',
  'ekuivalen': 'Sama nilai / setara',
  'esensi': 'Inti / hakikat',
  'fiktif': 'Khayalan / tidak nyata',
  'homogen': 'Sejenis',
  'heterogen': 'Beraneka ragam',
  'inovasi': 'Pembaruan',
  'ironi': 'Sindiran halus',
  'kapabel': 'Mampu / cakap',
  'kredibel': 'Dapat dipercaya',
  'laten': 'Tersembunyi',
  'mitigasi': 'Pengurangan risiko',
  'nisbi': 'Relatif',
  'paradoks': 'Pertentangan',
  'pragmatis': 'Praktis',
  'residu': 'Sisa',
  'stagnan': 'Macet / tidak berkembang',
  'valid': 'Sahih',
  'virtual': 'Maya',
};

const ANTONIM_MAP: Record<string, string> = {
  'prolog': 'Epilog',
  'epilog': 'Prolog',
  'homogen': 'Heterogen',
  'heterogen': 'Homogen',
  'absurd': 'Rasional / Masuk akal',
  'abstrak': 'Konkret',
  'konkret': 'Abstrak',
  'aktif': 'Pasif',
  'pasif': 'Aktif',
  'amatir': 'Profesional',
  'asli': 'Palsu / Tiruan',
  'curam': 'Landai',
  'landai': 'Curam',
  'deduktif': 'Induktif',
  'induktif': 'Deduktif',
  'defisit': 'Surplus',
  'surplus': 'Defisit',
  'ekspor': 'Impor',
  'impor': 'Ekspor',
  'elastik': 'Kaku',
  'fakta': 'Opini / Fiksi',
  'fiktif': 'Nyata / Faktual',
  'inflasi': 'Deflasi',
  'deflasi': 'Inflasi',
  'konvergen': 'Divergen',
  'divergen': 'Konvergen',
  'mayor': 'Minor',
  'minor': 'Mayor',
  'monolog': 'Dialog',
  'nisbi': 'Mutlak',
  'mutlak': 'Nisbi / Relatif',
  'optimis': 'Pesimis',
  'pesimis': 'Optimis',
  'permanen': 'Sementara',
  'progresif': 'Regresif',
  'sekuler': 'Keagamaan',
  'sinkron': 'Sumbang / Tidak selaras',
  'sporadis': 'Sering / Rutin',
  'statis': 'Dinamis',
  'dinamis': 'Statis',
  'universal': 'Parsial / Khusus',
};

// #10 INDUK ORGANISASI OLAHRAGA & #12 KEPANJANGAN IT
const TECH_AND_SPORTS_ACRONYMS: Record<string, { full: string; category: string }> = {
  'pssi': { full: 'Persatuan Sepak Bola Seluruh Indonesia', category: 'OLAHRAGA' },
  'pbsi': { full: 'Persatuan Bulutangkis Seluruh Indonesia', category: 'OLAHRAGA' },
  'perbasi': { full: 'Persatuan Bola Basket Seluruh Indonesia', category: 'OLAHRAGA' },
  'pbvsi': { full: 'Persatuan Bola Voli Seluruh Indonesia', category: 'OLAHRAGA' },
  'pasi': { full: 'Persatuan Atletik Seluruh Indonesia', category: 'OLAHRAGA' },
  'ipsi': { full: 'Ikatan Pencak Silat Indonesia', category: 'OLAHRAGA' },
  'koni': { full: 'Komite Olahraga Nasional Indonesia', category: 'OLAHRAGA' },
  'fifa': { full: 'Fédération Internationale de Football Association', category: 'OLAHRAGA' },
  'bwf': { full: 'Badminton World Federation', category: 'OLAHRAGA' },
  'fiba': { full: 'Fédération Internationale de Basketball', category: 'OLAHRAGA' },
  'fivb': { full: 'Fédération Internationale de Volleyball', category: 'OLAHRAGA' },
  'ioc': { full: 'International Olympic Committee', category: 'OLAHRAGA' },
  'afc': { full: 'Asian Football Confederation', category: 'OLAHRAGA' },
  'uefa': { full: 'Union of European Football Associations', category: 'OLAHRAGA' },
  'cpu': { full: 'Central Processing Unit', category: 'TEKNOLOGI' },
  'gpu': { full: 'Graphics Processing Unit', category: 'TEKNOLOGI' },
  'ram': { full: 'Random Access Memory', category: 'TEKNOLOGI' },
  'rom': { full: 'Read Only Memory', category: 'TEKNOLOGI' },
  'ssd': { full: 'Solid State Drive', category: 'TEKNOLOGI' },
  'hdd': { full: 'Hard Disk Drive', category: 'TEKNOLOGI' },
  'http': { full: 'Hypertext Transfer Protocol', category: 'TEKNOLOGI' },
  'https': { full: 'Hypertext Transfer Protocol Secure', category: 'TEKNOLOGI' },
  'html': { full: 'Hypertext Markup Language', category: 'TEKNOLOGI' },
  'css': { full: 'Cascading Style Sheets', category: 'TEKNOLOGI' },
  'url': { full: 'Uniform Resource Locator', category: 'TEKNOLOGI' },
  'dns': { full: 'Domain Name System', category: 'TEKNOLOGI' },
  'ip': { full: 'Internet Protocol', category: 'TEKNOLOGI' },
  'lan': { full: 'Local Area Network', category: 'TEKNOLOGI' },
  'wan': { full: 'Wide Area Network', category: 'TEKNOLOGI' },
  'vpn': { full: 'Virtual Private Network', category: 'TEKNOLOGI' },
  'usb': { full: 'Universal Serial Bus', category: 'TEKNOLOGI' },
  'sql': { full: 'Structured Query Language', category: 'TEKNOLOGI' },
  'api': { full: 'Application Programming Interface', category: 'TEKNOLOGI' },
  'ai': { full: 'Artificial Intelligence', category: 'TEKNOLOGI' },
  'iot': { full: 'Internet of Things', category: 'TEKNOLOGI' },
  'os': { full: 'Operating System', category: 'TEKNOLOGI' },
  'www': { full: 'World Wide Web', category: 'TEKNOLOGI' },
  'wifi': { full: 'Wireless Fidelity', category: 'TEKNOLOGI' },
  'pdf': { full: 'Portable Document Format', category: 'TEKNOLOGI' },
};

const SIMBOL_TO_UNSUR: Record<string, { nama: string; latin: string }> = {
  'w': { nama: 'Tungsten (Wolfram)', latin: 'Wolfram' },
  'au': { nama: 'Emas', latin: 'Aurum' },
  'ag': { nama: 'Perak', latin: 'Argentum' },
  'fe': { nama: 'Besi', latin: 'Ferrum' },
  'hg': { nama: 'Raksa (Merkuri)', latin: 'Hydrargyrum' },
  'cu': { nama: 'Tembaga', latin: 'Cuprum' },
  'pb': { nama: 'Timbal', latin: 'Plumbum' },
  'sn': { nama: 'Timah', latin: 'Stannum' },
  'na': { nama: 'Natrium', latin: 'Natrium' },
  'k': { nama: 'Kalium', latin: 'Kalium' },
  'sb': { nama: 'Antimon', latin: 'Stibium' },
  'pt': { nama: 'Platina', latin: 'Platinum' },
  'zn': { nama: 'Seng', latin: 'Zincum' },
  'ca': { nama: 'Kalsium', latin: 'Calcium' },
  'c': { nama: 'Karbon', latin: 'Carbonium' },
  's': { nama: 'Belerang (Sulfur)', latin: 'Sulfur' },
  'o': { nama: 'Oksigen', latin: 'Oxygenium' },
  'h': { nama: 'Hidrogen', latin: 'Hydrogenium' },
  'n': { nama: 'Nitrogen', latin: 'Nitrogenium' },
  'he': { nama: 'Helium', latin: 'Helium' },
  'al': { nama: 'Aluminium', latin: 'Aluminium' },
  'p': { nama: 'Fosfor', latin: 'Phosphorus' },
  'cl': { nama: 'Klorin', latin: 'Chlorum' },
  'mg': { nama: 'Magnesium', latin: 'Magnesium' },
  'mn': { nama: 'Mangan', latin: 'Manganum' },
  'ni': { nama: 'Nikel', latin: 'Niccolum' },
  'cr': { nama: 'Kromium', latin: 'Chromium' },
  'u': { nama: 'Uranium', latin: 'Uranium' },
  'nd': { nama: 'Neodimium', latin: 'Neodymium' },
};

const UNSUR_TO_SIMBOL: Record<string, string> = {
  'tungsten': 'W',
  'wolfram': 'W',
  'emas': 'Au',
  'perak': 'Ag',
  'besi': 'Fe',
  'raksa': 'Hg',
  'merkuri': 'Hg',
  'tembaga': 'Cu',
  'timbal': 'Pb',
  'timbel': 'Pb',
  'timah': 'Sn',
  'natrium': 'Na',
  'kalium': 'K',
  'antimon': 'Sb',
  'platina': 'Pt',
  'seng': 'Zn',
  'kalsium': 'Ca',
  'karbon': 'C',
  'belerang': 'S',
  'sulfur': 'S',
  'oksigen': 'O',
  'hidrogen': 'H',
  'nitrogen': 'N',
  'helium': 'He',
  'aluminium': 'Al',
  'fosfor': 'P',
  'klorin': 'Cl',
  'magnesium': 'Mg',
  'mangan': 'Mn',
  'nikel': 'Ni',
  'kromium': 'Cr',
  'uranium': 'U',
  'neodimium': 'Nd',
};

const SCIENCE_LANG_RULES: Array<{
  pattern: RegExp;
  answer: string;
  explanation: string;
  category: string;
}> = [
  // #6 Agama & Sejarah Islam / 6 Agama Resmi
  {
    pattern: /malaikat\s+(?:yang\s+)?(?:bertugas\s+)?menyampaikan\s+wahyu/i,
    answer: 'Malaikat Jibril',
    explanation: 'Malaikat Jibril bertugas menyampaikan wahyu Allah SWT kepada para nabi dan rasul.',
    category: 'AGAMA',
  },
  {
    pattern: /malaikat\s+(?:yang\s+)?(?:bertugas\s+)?mencabut\s+nyawa/i,
    answer: 'Malaikat Izrail',
    explanation: 'Malaikat Izrail bertugas mencabut nyawa seluruh makhluk hidup.',
    category: 'AGAMA',
  },
  {
    pattern: /malaikat\s+(?:yang\s+)?(?:bertugas\s+)?meniup\s+sangkakala/i,
    answer: 'Malaikat Israfil',
    explanation: 'Malaikat Israfil bertugas meniup sangkakala pada hari kiamat.',
    category: 'AGAMA',
  },
  {
    pattern: /malaikat\s+(?:yang\s+)?(?:bertugas\s+)?(?:membagi(?:kan)?\s+rezeki|mengatur\s+hujan)/i,
    answer: 'Malaikat Mikail',
    explanation: 'Malaikat Mikail bertugas membagikan rezeki dan mengatur hujan.',
    category: 'AGAMA',
  },
  {
    pattern: /malaikat\s+(?:yang\s+)?(?:bertugas\s+)?menjaga\s+(?:pintu\s+)?surga/i,
    answer: 'Malaikat Ridwan',
    explanation: 'Malaikat Ridwan bertugas menjaga pintu surga.',
    category: 'AGAMA',
  },
  {
    pattern: /malaikat\s+(?:yang\s+)?(?:bertugas\s+)?menjaga\s+(?:pintu\s+)?neraka/i,
    answer: 'Malaikat Malik',
    explanation: 'Malaikat Malik bertugas menjaga pintu neraka.',
    category: 'AGAMA',
  },
  {
    pattern: /malaikat\s+(?:yang\s+)?(?:bertugas\s+)?mencatat\s+amal\s+baik/i,
    answer: 'Malaikat Raqib',
    explanation: 'Malaikat Raqib mencatat amal kebaikan manusia.',
    category: 'AGAMA',
  },
  {
    pattern: /malaikat\s+(?:yang\s+)?(?:bertugas\s+)?mencatat\s+amal\s+buruk/i,
    answer: 'Malaikat Atid',
    explanation: 'Malaikat Atid mencatat amal keburukan manusia.',
    category: 'AGAMA',
  },
  {
    pattern: /kitab\s+(?:suci\s+)?(?:yang\s+)?diturunkan\s+kepada\s+nabi\s+musa/i,
    answer: 'Kitab Taurat',
    explanation: 'Kitab Taurat diturunkan kepada Nabi Musa AS.',
    category: 'AGAMA',
  },
  {
    pattern: /kitab\s+(?:suci\s+)?(?:yang\s+)?diturunkan\s+kepada\s+nabi\s+daud/i,
    answer: 'Kitab Zabur',
    explanation: 'Kitab Zabur diturunkan kepada Nabi Daud AS.',
    category: 'AGAMA',
  },
  {
    pattern: /kitab\s+(?:suci\s+)?(?:yang\s+)?diturunkan\s+kepada\s+nabi\s+isa/i,
    answer: 'Kitab Injil',
    explanation: 'Kitab Injil diturunkan kepada Nabi Isa AS.',
    category: 'AGAMA',
  },
  {
    pattern: /kitab\s+(?:suci\s+)?(?:yang\s+)?diturunkan\s+kepada\s+nabi\s+muhammad/i,
    answer: 'Al-Qur\'an',
    explanation: 'Al-Qur\'an diturunkan kepada Nabi Muhammad SAW.',
    category: 'AGAMA',
  },
  {
    pattern: /khalifah\s+pertama\s+(?:dalam\s+)?khulafaur\s+rasyidin/i,
    answer: 'Abu Bakar Ash-Shiddiq',
    explanation: 'Urutan Khulafaur Rasyidin: Abu Bakar, Umar bin Khattab, Utsman bin Affan, Ali bin Abi Thalib.',
    category: 'AGAMA',
  },
  {
    pattern: /kitab\s+suci\s+agama\s+hindu/i,
    answer: 'Weda (Veda)',
    explanation: 'Weda adalah kitab suci agama Hindu.',
    category: 'AGAMA',
  },
  {
    pattern: /kitab\s+suci\s+agama\s+buddha/i,
    answer: 'Tripitaka',
    explanation: 'Tripitaka adalah kitab suci agama Buddha.',
    category: 'AGAMA',
  },
  {
    pattern: /kitab\s+suci\s+agama\s+konghucu/i,
    answer: 'Si Shu dan Wu Jing',
    explanation: 'Si Shu (Empat Kitab) dan Wu Jing (Lima Kitab) adalah kitab suci agama Konghucu.',
    category: 'AGAMA',
  },
  {
    pattern: /tempat\s+ibadah\s+agama\s+hindu/i,
    answer: 'Pura',
    explanation: 'Pura adalah tempat ibadah umat Hindu.',
    category: 'AGAMA',
  },
  {
    pattern: /tempat\s+ibadah\s+agama\s+buddha/i,
    answer: 'Vihara (Wihara)',
    explanation: 'Vihara adalah tempat ibadah umat Buddha.',
    category: 'AGAMA',
  },
  {
    pattern: /tempat\s+ibadah\s+agama\s+konghucu/i,
    answer: 'Klenteng (Litang)',
    explanation: 'Klenteng / Litang adalah tempat ibadah umat Konghucu.',
    category: 'AGAMA',
  },

  // #7 Biologi & Tubuh Manusia
  {
    pattern: /kekurangan\s+vitamin\s+a\s+(?:dapat\s+)?(?:menyebabkan|mengakibatkan)/i,
    answer: 'Rabun senja (Xeroftalmia)',
    explanation: 'Vitamin A penting untuk kesehatan mata; kekurangannya menyebabkan rabun senja.',
    category: 'BIOLOGI',
  },
  {
    pattern: /kekurangan\s+vitamin\s+b1\s+(?:dapat\s+)?(?:menyebabkan|mengakibatkan)/i,
    answer: 'Beri-beri',
    explanation: 'Kekurangan Vitamin B1 (Tiamin) menyebabkan penyakit beri-beri.',
    category: 'BIOLOGI',
  },
  {
    pattern: /kekurangan\s+vitamin\s+c\s+(?:dapat\s+)?(?:menyebabkan|mengakibatkan)/i,
    answer: 'Sariawan / Skorbut (Gusi berdarah)',
    explanation: 'Kekurangan Vitamin C menyebabkan skorbut dan sariawan.',
    category: 'BIOLOGI',
  },
  {
    pattern: /kekurangan\s+vitamin\s+d\s+(?:dapat\s+)?(?:menyebabkan|mengakibatkan)/i,
    answer: 'Rakitis (Osteoporosis)',
    explanation: 'Kekurangan Vitamin D mengganggu pertumbuhan tulang (rakitis).',
    category: 'BIOLOGI',
  },
  {
    pattern: /vitamin\s+(?:yang\s+)?berperan\s+(?:dalam\s+)?pembekuan\s+darah/i,
    answer: 'Vitamin K',
    explanation: 'Vitamin K membantu proses pembekuan darah saat luka.',
    category: 'BIOLOGI',
  },
  {
    pattern: /organel\s+sel\s+(?:yang\s+)?(?:berfungsi\s+)?(?:menghasilkan\s+energi|respirasi\s+sel|powerhouse)/i,
    answer: 'Mitokondria',
    explanation: 'Mitokondria adalah tempat respirasi seluler dan penghasil energi (ATP).',
    category: 'BIOLOGI',
  },
  {
    pattern: /organel\s+sel\s+(?:yang\s+)?(?:berfungsi\s+)?(?:sintesis|membuat)\s+protein/i,
    answer: 'Ribosom',
    explanation: 'Ribosom adalah organel sel tempat terjadinya sintesis protein.',
    category: 'BIOLOGI',
  },
  {
    pattern: /enzim\s+(?:di\s+dalam\s+)?(?:air\s+liur|mulut)\s+(?:yang\s+)?mengubah\s+amilum/i,
    answer: 'Enzim Ptialin (Amilase)',
    explanation: 'Enzim ptialin (amilase) di mulut mengubah amilum/pati menjadi maltosa.',
    category: 'BIOLOGI',
  },
  {
    pattern: /enzim\s+(?:di\s+)?lambung\s+(?:yang\s+)?mengubah\s+protein\s+menjadi\s+pepton/i,
    answer: 'Enzim Pepsin',
    explanation: 'Enzim pepsin di lambung memecah protein menjadi pepton.',
    category: 'BIOLOGI',
  },
  {
    pattern: /enzim\s+(?:yang\s+)?mengubah\s+lemak\s+menjadi\s+asam\s+lemak/i,
    answer: 'Enzim Lipase',
    explanation: 'Enzim lipase memecah lemak menjadi asam lemak dan gliserol.',
    category: 'BIOLOGI',
  },
  {
    pattern: /simbiosis\s+(?:yang\s+)?saling\s+menguntungkan/i,
    answer: 'Simbiosis Mutualisme',
    explanation: 'Simbiosis mutualisme menguntungkan kedua belah pihak (mis. lebah dan bunga).',
    category: 'BIOLOGI',
  },
  {
    pattern: /simbiosis\s+(?:di\s+mana\s+)?satu\s+(?:pihak\s+)?diuntungkan\s+dan\s+(?:pihak\s+)?lain\s+dirugikan/i,
    answer: 'Simbiosis Parasitisme',
    explanation: 'Simbiosis parasitisme menguntungkan satu pihak dan merugikan inangnya.',
    category: 'BIOLOGI',
  },
  {
    pattern: /simbiosis\s+(?:di\s+mana\s+)?satu\s+(?:pihak\s+)?diuntungkan\s+dan\s+(?:pihak\s+)?lain\s+tidak\s+(?:diuntungkan|dirugikan)/i,
    answer: 'Simbiosis Komensalisme',
    explanation: 'Simbiosis komensalisme menguntungkan satu pihak tanpa merugikan pihak lainnya.',
    category: 'BIOLOGI',
  },
  {
    pattern: /sel\s+darah\s+(?:yang\s+)?berfungsi\s+mengangkut\s+oksigen/i,
    answer: 'Sel darah merah (Eritrosit)',
    explanation: 'Eritrosit mengandung hemoglobin untuk mengangkut oksigen.',
    category: 'BIOLOGI',
  },
  {
    pattern: /sel\s+darah\s+(?:yang\s+)?berfungsi\s+(?:melawan\s+kuman|kekebalan\s+tubuh|membunuh\s+bakteri)/i,
    answer: 'Sel darah putih (Leukosit)',
    explanation: 'Leukosit berperan dalam sistem pertahanan tubuh melawan infeksi.',
    category: 'BIOLOGI',
  },
  {
    pattern: /sel\s+darah\s+(?:yang\s+)?berfungsi\s+(?:dalam\s+)?pembekuan\s+darah/i,
    answer: 'Keping darah (Trombosit)',
    explanation: 'Trombosit berperan penting dalam proses pembekuan darah.',
    category: 'BIOLOGI',
  },
  {
    pattern: /jumlah\s+tulang\s+(?:pada\s+)?(?:tubuh\s+)?manusia\s+dewasa/i,
    answer: '206 tulang',
    explanation: 'Kerangka tubuh manusia dewasa terdiri dari 206 tulang.',
    category: 'BIOLOGI',
  },

  // #8 Fisika & Kimia — Perubahan Wujud Zat
  {
    pattern: /perubahan\s+wujud\s+(?:zat\s+|benda\s+)?(?:dari\s+)?padat\s+(?:menjadi|ke)\s+gas/i,
    answer: 'Menyublim',
    explanation: 'Perubahan wujud padat menjadi gas disebut menyublim (contoh: kapur barus).',
    category: 'FISIKA',
  },
  {
    pattern: /perubahan\s+wujud\s+(?:zat\s+|benda\s+)?(?:dari\s+)?gas\s+(?:menjadi|ke)\s+padat/i,
    answer: 'Mengkristal (Deposisi)',
    explanation: 'Perubahan wujud gas menjadi padat disebut mengkristal atau deposisi.',
    category: 'FISIKA',
  },
  {
    pattern: /perubahan\s+wujud\s+(?:zat\s+|benda\s+)?(?:dari\s+)?gas\s+(?:menjadi|ke)\s+cair/i,
    answer: 'Mengembun (Kondensasi)',
    explanation: 'Perubahan wujud gas menjadi cair disebut mengembun.',
    category: 'FISIKA',
  },
  {
    pattern: /perubahan\s+wujud\s+(?:zat\s+|benda\s+)?(?:dari\s+)?cair\s+(?:menjadi|ke)\s+gas/i,
    answer: 'Menguap (Evaporasi)',
    explanation: 'Perubahan wujud cair menjadi gas disebut menguap.',
    category: 'FISIKA',
  },
  {
    pattern: /perubahan\s+wujud\s+(?:zat\s+|benda\s+)?(?:dari\s+)?padat\s+(?:menjadi|ke)\s+cair/i,
    answer: 'Mencair (Melebur)',
    explanation: 'Perubahan wujud padat menjadi cair disebut mencair.',
    category: 'FISIKA',
  },
  {
    pattern: /perubahan\s+wujud\s+(?:zat\s+|benda\s+)?(?:dari\s+)?cair\s+(?:menjadi|ke)\s+padat/i,
    answer: 'Membeku',
    explanation: 'Perubahan wujud cair menjadi padat disebut membeku.',
    category: 'FISIKA',
  },
  {
    pattern: /kecepatan\s+cahaya\s+(?:di\s+ruang\s+hampa|dalam\s+vakum)/i,
    answer: '300.000 km/s (3 × 10⁸ m/s)',
    explanation: 'Kecepatan cahaya di ruang hampa sekitar 299.792 km/s (dibulatkan 3 × 10⁸ m/s).',
    category: 'FISIKA',
  },
  {
    pattern: /ph\s+(?:larutan\s+)?(?:air\s+)?netral/i,
    answer: '7',
    explanation: 'Larutan netral memiliki pH = 7 (asam < 7, basa > 7).',
    category: 'SAINS',
  },
  {
    pattern: /logam\s+(?:yang\s+)?berwujud\s+cair\s+(?:pada\s+)?suhu\s+(?:ruang|kamar)/i,
    answer: 'Raksa (Merkuri / Hg)',
    explanation: 'Raksa (Hg) adalah satu-satunya logam yang berwujud cair pada suhu kamar.',
    category: 'SAINS',
  },
  {
    pattern: /bintang\s+(?:yang\s+)?paling\s+terang\s+(?:di\s+)?langit\s+malam|bintang\s+(?:utama|paling\s+terang)\s+(?:di\s+)?(?:rasi(?:\s+bintang)?\s+)?canis\s+major/i,
    answer: 'Sirius',
    explanation: 'Sirius (Alpha Canis Majoris) adalah bintang paling terang di langit malam Bumi yang terletak di rasi Canis Major.',
    category: 'SAINS',
  },
  {
    pattern: /bintang\s+(?:yang\s+)?(?:paling\s+dekat|terdekat)\s+(?:dengan|dari)\s+bumi\s+setelah\s+matahari/i,
    answer: 'Proxima Centauri',
    explanation: 'Proxima Centauri (~4,24 tahun cahaya) adalah bintang terdekat dengan Tata Surya setelah Matahari.',
    category: 'SAINS',
  },
  {
    pattern: /bintang\s+(?:penunjuk\s+arah\s+utara|utara|kutub\s+utara)\b/i,
    answer: 'Polaris (Bintang Kutub)',
    explanation: 'Polaris adalah bintang terang di rasi Ursa Minor yang berada hampir tepat di atas kutub utara langit.',
    category: 'SAINS',
  },
  {
    pattern: /satelit\s+buatan\s+pertama\s+(?:di\s+dunia|yang\s+diluncurkan)/i,
    answer: 'Sputnik 1',
    explanation: 'Sputnik 1 diluncurkan oleh Uni Soviet pada 4 Oktober 1957 sebagai satelit buatan pertama yang mengorbit Bumi.',
    category: 'SAINS',
  },

  // #9 Bahasa Indonesia — Majas & Peribahasa
  {
    pattern: /majas\s+(?:yang\s+)?melebih-?lebihkan/i,
    answer: 'Majas Hiperbola',
    explanation: 'Majas hiperbola menggunakan ungkapan berlebihan untuk memberi efek dramatis.',
    category: 'BAHASA',
  },
  {
    pattern: /majas\s+(?:yang\s+)?mengumpamakan\s+benda\s+mati\s+(?:seolah-?olah|seperti)\s+(?:hidup|manusia)/i,
    answer: 'Majas Personifikasi',
    explanation: 'Majas personifikasi memberikan sifat manusia kepada benda mati.',
    category: 'BAHASA',
  },
  {
    pattern: /majas\s+(?:yang\s+)?merendah(?:kan\s+diri)?/i,
    answer: 'Majas Litotes',
    explanation: 'Majas litotes menggunakan ungkapan mengecilkan kenyataan untuk merendah.',
    category: 'BAHASA',
  },
  {
    pattern: /majas\s+sindiran\s+(?:yang\s+paling\s+)?kasar/i,
    answer: 'Majas Sarkasme',
    explanation: 'Majas sarkasme adalah sindiran tajam dan langsung.',
    category: 'BAHASA',
  },
  {
    pattern: /(?:arti|makna)\s+peribahasa\s+["']?tong\s+kosong\s+nyaring\s+bunyinya["']?/i,
    answer: 'Orang yang sedikit ilmunya biasanya banyak bicara',
    explanation: 'Peribahasa ini menyindir orang yang berpengetahuan sedikit tetapi suka membual.',
    category: 'BAHASA',
  },
  {
    pattern: /(?:arti|makna)\s+peribahasa\s+["']?air\s+beriak\s+tanda\s+tak\s+dalam["']?/i,
    answer: 'Orang yang banyak bicara biasanya kurang berilmu',
    explanation: 'Orang yang suka pamer bicara umumnya tidak memiliki pengetahuan mendalam.',
    category: 'BAHASA',
  },
  {
    pattern: /(?:arti|makna)\s+peribahasa\s+["']?besar\s+pasak\s+daripada\s+tiang["']?/i,
    answer: 'Pengeluaran lebih besar daripada pendapatan',
    explanation: 'Menggambarkan kondisi boros di mana belanja melebihi penghasilan.',
    category: 'BAHASA',
  },
  {
    pattern: /(?:arti|makna)\s+peribahasa\s+["']?bagai\s+pinang\s+dibelah\s+dua["']?/i,
    answer: 'Sangat mirip atau serasi',
    explanation: 'Menggambarkan dua orang atau hal yang tampak sangat serupa.',
    category: 'BAHASA',
  },

  // #10 Olahraga
  {
    pattern: /jumlah\s+pemain\s+(?:dalam\s+satu\s+tim\s+|satu\s+regu\s+)?sepak\s*bola/i,
    answer: '11 orang',
    explanation: 'Setiap tim sepak bola menurunkan 11 pemain di lapangan termasuk penjaga gawang.',
    category: 'OLAHRAGA',
  },
  {
    pattern: /jumlah\s+pemain\s+(?:dalam\s+satu\s+tim\s+|satu\s+regu\s+)?(?:bola\s+)?basket/i,
    answer: '5 orang',
    explanation: 'Setiap tim bola basket memainkan 5 pemain inti di lapangan.',
    category: 'OLAHRAGA',
  },
  {
    pattern: /jumlah\s+pemain\s+(?:dalam\s+satu\s+tim\s+|satu\s+regu\s+)?(?:bola\s+)?voli/i,
    answer: '6 orang',
    explanation: 'Setiap regu bola voli terdiri dari 6 pemain di lapangan.',
    category: 'OLAHRAGA',
  },
  {
    pattern: /jumlah\s+pemain\s+(?:dalam\s+satu\s+tim\s+|satu\s+regu\s+)?futsal/i,
    answer: '5 orang',
    explanation: 'Setiap tim futsal memainkan 5 pemain termasuk kiper.',
    category: 'OLAHRAGA',
  },
  {
    pattern: /lama\s+(?:waktu\s+)?pertandingan\s+sepak\s*bola(?:\s+normal)?/i,
    answer: '90 menit (2 × 45 menit)',
    explanation: 'Pertandingan sepak bola normal terdiri dari 2 babak masing-masing 45 menit.',
    category: 'OLAHRAGA',
  },
  {
    pattern: /negara\s+(?:dengan\s+)?(?:juara|gelar)\s+piala\s+dunia\s+(?:sepak\s*bola\s+)?terbanyak/i,
    answer: 'Brasil (5 kali)',
    explanation: 'Brasil meraih 5 gelar Piala Dunia FIFA (1958, 1962, 1970, 1994, 2002).',
    category: 'OLAHRAGA',
  },
  {
    pattern: /juara\s+piala\s+dunia\s+2022/i,
    answer: 'Argentina',
    explanation: 'Argentina menjuarai Piala Dunia FIFA 2022 di Qatar.',
    category: 'OLAHRAGA',
  },

  // #12 Informatika, Penemu & Sejarah Dunia
  {
    pattern: /siapa(?:kah)?\s+(?:bapak\s+komputer|penemu\s+komputer\s+pertama)/i,
    answer: 'Charles Babbage',
    explanation: 'Charles Babbage merancang Analytical Engine dan dijuluki Bapak Komputer.',
    category: 'TEKNOLOGI',
  },
  {
    pattern: /siapa(?:kah)?\s+penemu\s+(?:world\s+wide\s+web|www)/i,
    answer: 'Tim Berners-Lee',
    explanation: 'Sir Tim Berners-Lee menciptakan World Wide Web pada tahun 1989.',
    category: 'TEKNOLOGI',
  },
  {
    pattern: /siapa(?:kah)?\s+penemu\s+pesawat\s+terbang/i,
    answer: 'Wright Bersaudara (Orville & Wilbur Wright)',
    explanation: 'Orville dan Wilbur Wright melakukan penerbangan bermesin pertama pada tahun 1903.',
    category: 'SEJARAH',
  },
  {
    pattern: /siapa(?:kah)?\s+penemu\s+mesin\s+uap/i,
    answer: 'James Watt',
    explanation: 'James Watt menyempurnakan mesin uap yang memicu Revolusi Industri.',
    category: 'SEJARAH',
  },
  {
    pattern: /siapa(?:kah)?\s+penemu\s+dinamit/i,
    answer: 'Alfred Nobel',
    explanation: 'Alfred Nobel menemukan dinamit dan mendirikan Hadiah Nobel.',
    category: 'SEJARAH',
  },
  {
    pattern: /siapa(?:kah)?\s+(?:pelukis|pencipta)\s+(?:lukisan\s+)?mona\s*lisa/i,
    answer: 'Leonardo da Vinci',
    explanation: 'Mona Lisa dilukis oleh Leonardo da Vinci pada era Renaisans.',
    category: 'SENI',
  },
  {
    pattern: /(?:di\s+negara\s+mana|dimana|di\s+mana)\s+(?:letak\s+)?taj\s+mahal/i,
    answer: 'India (Agra)',
    explanation: 'Taj Mahal terletak di Kota Agra, India.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /(?:di\s+negara\s+mana|dimana|di\s+mana)\s+(?:letak\s+)?machu\s+picchu/i,
    answer: 'Peru',
    explanation: 'Machu Picchu adalah situs peradaban Inca di Pegunungan Andes, Peru.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /(?:di\s+negara\s+mana|dimana|di\s+mana)\s+(?:letak\s+)?colosseum/i,
    answer: 'Italia (Roma)',
    explanation: 'Colosseum terletak di pusat Kota Roma, Italia.',
    category: 'GEOGRAFI',
  },
  {
    pattern: /(?:di\s+negara\s+mana|dimana|di\s+mana)\s+(?:letak\s+)?petra/i,
    answer: 'Yordania',
    explanation: 'Kota kuno Petra terletak di Yordania.',
    category: 'GEOGRAFI',
  },
];

export function solveScienceAndLanguage(norm: string, raw: string): KnowledgeHit | null {
  // 1. Nama asli Wali Songo ("Siapa nama asli Sunan Kalijaga?")
  const waliMatch = norm.match(
    /nama\s+(?:asli|kecil|sebenarnya)\s+(?:dari\s+)?(sunan\s+[a-z\s]+?)(?:\s+(?:adalah|siapa))?$/i
  );
  if (waliMatch) {
    const key = waliMatch[1].trim();
    if (WALI_SONGO_NAMA_ASLI[key]) {
      return {
        answer: WALI_SONGO_NAMA_ASLI[key],
        explanation: `Nama asli ${key} adalah ${WALI_SONGO_NAMA_ASLI[key]}.`,
        category: 'AGAMA',
      };
    }
  }

  // 2. Tugas Malaikat ("Apa tugas Malaikat Mikail?")
  const malaikatMatch = norm.match(
    /tugas\s+(?:dari\s+)?malaikat\s+([a-z]+)(?:\s+(?:adalah|apa))?$/i
  );
  if (malaikatMatch) {
    const key = malaikatMatch[1].trim();
    if (MALAIKAT_TUGAS[key]) {
      return {
        answer: MALAIKAT_TUGAS[key],
        explanation: `Tugas Malaikat ${key.charAt(0).toUpperCase() + key.slice(1)} adalah ${MALAIKAT_TUGAS[key].toLowerCase()}.`,
        category: 'AGAMA',
      };
    }
  }

  // 3. Sinonim / Antonim ("Apa sinonim dari ambigu?" / "Lawan kata dari statis")
  const sinMatch = norm.match(
    /^(?:(?:apakah|apa)\s+)?(?:sinonim|persamaan\s+kata)\s+(?:dari\s+|kata\s+)*([a-z]+)(?:\s+(?:adalah|apa))?$/i
  );
  if (sinMatch) {
    const key = sinMatch[1].trim();
    if (SINONIM_MAP[key]) {
      return {
        answer: SINONIM_MAP[key],
        explanation: `Sinonim kata "${key}" adalah ${SINONIM_MAP[key]}.`,
        category: 'BAHASA',
      };
    }
  }

  const antMatch = norm.match(
    /^(?:(?:apakah|apa)\s+)?(?:antonim|lawan\s+kata)\s+(?:dari\s+|kata\s+)*([a-z]+)(?:\s+(?:adalah|apa))?$/i
  );
  if (antMatch) {
    const key = antMatch[1].trim();
    if (ANTONIM_MAP[key]) {
      return {
        answer: ANTONIM_MAP[key],
        explanation: `Antonim (lawan kata) dari "${key}" adalah ${ANTONIM_MAP[key]}.`,
        category: 'BAHASA',
      };
    }
  }

  // 4. Kepanjangan Olahraga & Informatika ("Apa kepanjangan dari PSSI?" / "Kepanjangan HTTP")
  const acroMatch = norm.match(
    /^(?:(?:apakah|apa)\s+)?kepanjangan\s+(?:dari\s+|singkatan\s+)*([a-z0-9]+)(?:\s+(?:adalah|apa))?$/i
  );
  if (acroMatch) {
    const key = acroMatch[1].toLowerCase().trim();
    if (TECH_AND_SPORTS_ACRONYMS[key]) {
      const info = TECH_AND_SPORTS_ACRONYMS[key];
      return {
        answer: info.full,
        explanation: `${key.toUpperCase()} merupakan singkatan dari ${info.full}.`,
        category: info.category,
      };
    }
  }

  // 4b. Simbol / Lambang Unsur Kimia (dua arah: simbol -> nama, nama -> simbol)
  const symbolToElement = norm.match(
    /(?:unsur(?:\s+kimia)?|nama\s+unsur(?:\s+kimia)?)\s+(?:dengan|berlambang|bersimbol|yang\s+memiliki)?\s*(?:simbol|lambang)(?:\s+kimia)?\s+([a-z]{1,2})(?:\s+(?:adalah|yaitu|apa))?$/i
  );
  if (symbolToElement) {
    const sym = symbolToElement[1].toLowerCase().trim();
    if (SIMBOL_TO_UNSUR[sym]) {
      const info = SIMBOL_TO_UNSUR[sym];
      return {
        answer: info.nama,
        explanation: `Simbol kimia ${sym.toUpperCase()} adalah ${info.nama} (berasal dari nama Latin "${info.latin}").`,
        category: 'SAINS',
      };
    }
  }
  const elementToSymbol = norm.match(
    /(?:simbol|lambang)(?:\s+kimia|\s+unsur)?(?:\s+dari|\s+untuk)?(?:\s+unsur)?\s+([a-z]+)(?:\s+(?:pada\s+tabel\s+periodik|di\s+tabel\s+periodik|adalah|apa))?$/i
  );
  if (elementToSymbol) {
    const el = elementToSymbol[1].toLowerCase().trim();
    if (UNSUR_TO_SIMBOL[el]) {
      return {
        answer: UNSUR_TO_SIMBOL[el],
        explanation: `Lambang kimia untuk unsur ${el} adalah ${UNSUR_TO_SIMBOL[el]}.`,
        category: 'SAINS',
      };
    }
  }

  // 5. Curated rules
  for (const rule of SCIENCE_LANG_RULES) {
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
