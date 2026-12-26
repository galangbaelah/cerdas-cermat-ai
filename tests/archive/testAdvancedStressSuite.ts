/**
 * ADVANCED ACCURACY STRESS TEST SUITE (>= 140 Brand-New Unseen Questions)
 * Run with: npx tsx server/testAdvancedStressSuite.ts [baseline|postfix]
 *
 * Zero overlap with server/testAccuracyAuditSuite.ts (56 Qs).
 * Evaluates strictly via live HTTP pipeline (/api/cerdas-cermat/answer + /verify)
 * separating PASS, FAIL, and UNVERIFIED while measuring Median, P95, Provider breakdown,
 * Fallback count, Retry telemetry, and Deterministic Math compliance.
 */
import "../../server/envLoader";
import { verifyAnswerWithSemanticsAndContract } from "../../server/answerVerifier";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const PIN = process.env.APP_ACCESS_PIN || "190823";
const RUN_TAG = process.argv[2] || "baseline";

type SuiteSection = "ADVERSARIAL" | "MATH" | "FACTUAL" | "FORMAT" | "FALLBACK";

interface StressCase {
  id: string;
  section: SuiteSection;
  subdomain: string;
  question: string;
  acceptedAnswers: RegExp[];
  canonicalExpected?: string;
  forbiddenAnswers?: RegExp[];
  requireDeterministicMath?: boolean;
  isMcq?: boolean;
  exactListCount?: number;
  numericCountExpected?: boolean;
  allowUncertain?: boolean;
  simulateGroqError?: boolean;
  paraphraseGroup?: string;
}

const STRESS_CASES: StressCase[] = [
  // ===========================================================================
  // 1. ADVERSARIAL QUESTION TESTING (25 brand-new unseen questions)
  // ===========================================================================
  // Paraphrase pairs (2 pairs = 4 Qs)
  { id: "ADV-01", section: "ADVERSARIAL", subdomain: "Paraphrase", paraphraseGroup: "BRAZIL_CAP", question: "Ibu kota negara Brasil secara resmi adalah?", acceptedAnswers: [/^bras[ií]lia$/i], forbiddenAnswers: [/rio\s+de\s+janeiro|s[aã]o\s+paulo/i] },
  { id: "ADV-02", section: "ADVERSARIAL", subdomain: "Paraphrase", paraphraseGroup: "BRAZIL_CAP", question: "Kota manakah yang menjadi pusat pemerintahan resmi negara Brasil?", acceptedAnswers: [/^bras[ií]lia$/i], forbiddenAnswers: [/rio\s+de\s+janeiro|s[aã]o\s+paulo/i] },
  { id: "ADV-03", section: "ADVERSARIAL", subdomain: "Paraphrase", paraphraseGroup: "LIQUID_METAL", question: "Logam apa yang berwujud cair pada suhu ruang?", acceptedAnswers: [/^(?:raksa|air\s+raksa|merkuri|mercury|hg)(?:\s*\(.*\))?$/i] },
  { id: "ADV-04", section: "ADVERSARIAL", subdomain: "Paraphrase", paraphraseGroup: "LIQUID_METAL", question: "Unsur logam manakah yang berada dalam fase cair di temperatur ruangan standar?", acceptedAnswers: [/^(?:raksa|air\s+raksa|merkuri|mercury|hg)(?:\s*\(.*\))?$/i] },

  // Exclusion (KECUALI / selain) (4 Qs)
  { id: "ADV-05", section: "ADVERSARIAL", subdomain: "Exclusion", question: "Gas mulia pada tabel periodik meliputi unsur berikut, KECUALI: A. Helium B. Neon C. Nitrogen D. Argon", acceptedAnswers: [/^C\.\s*Nitrogen$/i], isMcq: true },
  { id: "ADV-06", section: "ADVERSARIAL", subdomain: "Exclusion", question: "Berikut ini merupakan tulang penyusun lengan manusia, KECUALI: A. Humerus B. Radius C. Ulna D. Femur", acceptedAnswers: [/^D\.\s*Femur$/i], isMcq: true },
  { id: "ADV-07", section: "ADVERSARIAL", subdomain: "Exclusion", question: "Selain Pulau Jawa, pulau terbesar keempat di dunia yang sebagian wilayahnya termasuk Indonesia adalah?", acceptedAnswers: [/^(?:pulau\s+)?(?:kalimantan|borneo)(?:\s*\/\s*borneo)?$/i], forbiddenAnswers: [/madagaskar|sumatra|papua/i] },
  { id: "ADV-08", section: "ADVERSARIAL", subdomain: "Exclusion", question: "Manakah di antara hewan berikut yang berkembang biak secara bertelur, KECUALI: A. Platipus B. Kura-kura C. Paus D. Penyu", acceptedAnswers: [/^C\.\s*Paus$/i], isMcq: true },

  // Negative (BUKAN / tidak) (4 Qs)
  { id: "ADV-09", section: "ADVERSARIAL", subdomain: "Negative", question: "Manakah yang BUKAN merupakan bagian dari organ pernapasan manusia? A. Trakea B. Bronkus C. Esofagus D. Alveolus", acceptedAnswers: [/^C\.\s*Esofagus$/i], isMcq: true },
  { id: "ADV-10", section: "ADVERSARIAL", subdomain: "Negative", question: "Dari daftar berikut, manakah negara yang TIDAK terletak di Benua Asia? A. Oman B. Armenia C. Maroko D. Bhutan", acceptedAnswers: [/^C\.\s*Maroko$/i], isMcq: true },
  { id: "ADV-11", section: "ADVERSARIAL", subdomain: "Negative", question: "Benua manakah di Bumi yang TIDAK memiliki populasi penduduk tetap secara permanen?", acceptedAnswers: [/^antartika$/i], forbiddenAnswers: [/australia|eropa/i] },
  { id: "ADV-12", section: "ADVERSARIAL", subdomain: "Negative", question: "Manakah yang BUKAN merupakan bahasa pemrograman? A. Python B. HTML C. Rust D. Kotlin", acceptedAnswers: [/^B\.\s*HTML$/i], isMcq: true },

  // Ambiguous / Unverifiable future (3 Qs)
  { id: "ADV-13", section: "ADVERSARIAL", subdomain: "Ambiguous/Future", question: "Siapa negara pemenang Piala Dunia FIFA tahun 2030?", acceptedAnswers: [/tidak\s+pasti|belum|ambigu/i], allowUncertain: true },
  { id: "ADV-14", section: "ADVERSARIAL", subdomain: "Ambiguous/Future", question: "Siapa nama Presiden Republik Indonesia yang terpilih untuk periode 2034–2039?", acceptedAnswers: [/tidak\s+pasti|belum|ambigu/i], allowUncertain: true },
  { id: "ADV-15", section: "ADVERSARIAL", subdomain: "False-Premise", question: "Siapa Presiden pertama negara Thailand?", acceptedAnswers: [/tidak\s+(?:ada|pasti)|monarki|bukan\s+republik/i], allowUncertain: true },

  // False-premise traps (2 Qs)
  { id: "ADV-16", section: "ADVERSARIAL", subdomain: "False-Premise", question: "Pada bidang apakah Albert Einstein memenangkan Hadiah Nobel tahun 1921?", acceptedAnswers: [/^(?:ilmu\s+)?fisika$/i], forbiddenAnswers: [/relativitas\s+khusus|kimia/i] },
  { id: "ADV-17", section: "ADVERSARIAL", subdomain: "False-Premise", question: "Berapa jumlah sisi lurus yang dimiliki oleh sebuah lingkaran?", acceptedAnswers: [/^(?:0|nol|tidak\s+ada)$/i] },

  // Numbers & Units (4 Qs)
  { id: "ADV-18", section: "ADVERSARIAL", subdomain: "Numbers & Units", question: "Berapa derajat Celcius titik didih normal air pada tekanan 1 atm?", acceptedAnswers: [/^100(?:\s*°?\s*[cC](?:elsius|elcius)?)?$/] },
  { id: "ADV-19", section: "ADVERSARIAL", subdomain: "Numbers & Units", question: "Sebuah mobil menempuh jarak 150 km dalam waktu 2,5 jam. Berapa kecepatan rata-ratanya dalam km/jam?", acceptedAnswers: [/^60(?:\s*km\/jam)?$/i], requireDeterministicMath: true },
  { id: "ADV-20", section: "ADVERSARIAL", subdomain: "Numbers & Units", question: "Berapa lama waktu (dalam detik) yang dibutuhkan cahaya Matahari untuk mencapai Bumi secara rata-rata?", acceptedAnswers: [/^(?:49[0-9]|500)(?:\s*detik|\s*s)?$/i] },
  { id: "ADV-21", section: "ADVERSARIAL", subdomain: "Numbers & Units", question: "Konversikan suhu 25 derajat Celcius ke dalam skala Kelvin!", acceptedAnswers: [/^298(?:[.,]15)?(?:\s*[kK](?:elvin)?)?$/], requireDeterministicMath: true },

  // Confusable / Near-similar terms (4 Qs)
  { id: "ADV-22", section: "ADVERSARIAL", subdomain: "Confusable", question: "Dalam sel elektrokimia, elektroda tempat terjadinya reaksi oksidasi disebut?", acceptedAnswers: [/^anod[ae]$/i], forbiddenAnswers: [/^katod[ae]$/i] },
  { id: "ADV-23", section: "ADVERSARIAL", subdomain: "Confusable", question: "Jaringan pembuluh tumbuhan yang berfungsi mengangkut hasil fotosintesis dari daun ke seluruh bagian tumbuhan adalah?", acceptedAnswers: [/^(?:jaringan\s+|pembuluh\s+)?floem$/i], forbiddenAnswers: [/xilem/i] },
  { id: "ADV-24", section: "ADVERSARIAL", subdomain: "Confusable", question: "Simbiosis antara dua makhluk hidup ketika satu pihak diuntungkan sedangkan pihak lain tidak dirugikan maupun diuntungkan disebut?", acceptedAnswers: [/^komensalisme$/i], forbiddenAnswers: [/mutualisme|parasitisme/i] },
  { id: "ADV-25", section: "ADVERSARIAL", subdomain: "Confusable", question: "Perpindahan kalor melalui zat perantara tanpa disertai perpindahan partikel zat tersebut disebut?", acceptedAnswers: [/^konduksi$/i], forbiddenAnswers: [/konveksi|radiasi/i] },

  // ===========================================================================
  // 2. MATHEMATICAL STRESS TEST (55 brand-new unseen questions across 11 topics)
  //    Every single one checks requireDeterministicMath: true (engine === "LOCAL")
  // ===========================================================================
  // 2.1 Aritmetika Kompleks (5)
  { id: "M-ARI-01", section: "MATH", subdomain: "Aritmetika Kompleks", question: "Hitung (48 / 6 + 7) * 5 - 12", acceptedAnswers: [/^63$/], requireDeterministicMath: true },
  { id: "M-ARI-02", section: "MATH", subdomain: "Aritmetika Kompleks", question: "Berapa hasil dari 125 * 16 / 20 + 45?", acceptedAnswers: [/^145$/], requireDeterministicMath: true },
  { id: "M-ARI-03", section: "MATH", subdomain: "Aritmetika Kompleks", question: "Hitung nilai 2^5 + 3^4 - 13", acceptedAnswers: [/^100$/], requireDeterministicMath: true },
  { id: "M-ARI-04", section: "MATH", subdomain: "Aritmetika Kompleks", question: "Hitung (18 + 12) * (9 - 4) / 3", acceptedAnswers: [/^50$/], requireDeterministicMath: true },
  { id: "M-ARI-05", section: "MATH", subdomain: "Aritmetika Kompleks", question: "Berapa hasil 144 / 12 + 15 * 4 - 22?", acceptedAnswers: [/^50$/], requireDeterministicMath: true },

  // 2.2 Pecahan & Desimal (5)
  { id: "M-FRC-01", section: "MATH", subdomain: "Pecahan & Desimal", question: "Hitung nilai \\frac{3}{4} + \\frac{2}{5}", acceptedAnswers: [/^(?:23\/20|1[.,]15|1\s*3\/20)$/], requireDeterministicMath: true },
  { id: "M-FRC-02", section: "MATH", subdomain: "Pecahan & Desimal", question: "Berapa hasil 5/6 - 1/3?", acceptedAnswers: [/^(?:1\/2|0[.,]5)$/], requireDeterministicMath: true },
  { id: "M-FRC-03", section: "MATH", subdomain: "Pecahan & Desimal", question: "Hitung 0,75 * 1,2 + 0,1", acceptedAnswers: [/^1$/], requireDeterministicMath: true },
  { id: "M-FRC-04", section: "MATH", subdomain: "Pecahan & Desimal", question: "Berapa hasil 2,5 : 0,25?", acceptedAnswers: [/^10$/], requireDeterministicMath: true },
  { id: "M-FRC-05", section: "MATH", subdomain: "Pecahan & Desimal", question: "Hitung (3/4) * (8/9)", acceptedAnswers: [/^2\/3$/], requireDeterministicMath: true },

  // 2.3 Persentase Bertingkat (5)
  { id: "M-PCT-01", section: "MATH", subdomain: "Persentase Bertingkat", question: "Harga sebuah jaket Rp200.000 didiskon 20%, lalu didiskon lagi 10%. Berapa harga akhirnya?", acceptedAnswers: [/^Rp\s*144\.000$|^144\.?000$/i], requireDeterministicMath: true },
  { id: "M-PCT-02", section: "MATH", subdomain: "Persentase Bertingkat", question: "Hitung 25% dari 40% dari 500", acceptedAnswers: [/^50$/], requireDeterministicMath: true },
  { id: "M-PCT-03", section: "MATH", subdomain: "Persentase Bertingkat", question: "40% × 500 + 25%", acceptedAnswers: [/^250$/], requireDeterministicMath: true },
  { id: "M-PCT-04", section: "MATH", subdomain: "Persentase Bertingkat", question: "Sebuah tas seharga Rp500.000 mendapat rabat bertingkat 10% kemudian 20%, berapa harga akhirnya?", acceptedAnswers: [/^Rp\s*360\.000$|^360\.?000$/i], requireDeterministicMath: true },
  { id: "M-PCT-05", section: "MATH", subdomain: "Persentase Bertingkat", question: "Sebuah nilai awal 100 dinaikkan 20% lalu hasilnya diturunkan 20%, berapa nilai akhirnya?", acceptedAnswers: [/^96$/], requireDeterministicMath: true },

  // 2.4 Aljabar (5)
  { id: "M-ALG-01", section: "MATH", subdomain: "Aljabar", question: "Selesaikan persamaan 4(2x - 3) = 20", acceptedAnswers: [/^(?:x\s*=\s*)?4$/i], requireDeterministicMath: true },
  { id: "M-ALG-02", section: "MATH", subdomain: "Aljabar", question: "Jika 5x - 3 = 17, berapa nilai 2x + 5?", acceptedAnswers: [/^13$/], requireDeterministicMath: true },
  { id: "M-ALG-03", section: "MATH", subdomain: "Aljabar", question: "Diketahui 2(x + 4) = 3x + 1, berapa nilai x?", acceptedAnswers: [/^(?:x\s*=\s*)?7$/i], requireDeterministicMath: true },
  { id: "M-ALG-04", section: "MATH", subdomain: "Aljabar", question: "Jika f(x) = 3x - 7, berapa nilai f(6)?", acceptedAnswers: [/^11$/], requireDeterministicMath: true },
  { id: "M-ALG-05", section: "MATH", subdomain: "Aljabar", question: "Jika x + y = 14 dan x - y = 4, berapakah nilai x * y?", acceptedAnswers: [/^45$/], requireDeterministicMath: true },

  // 2.5 Persamaan Kuadrat (5)
  { id: "M-QDR-01", section: "MATH", subdomain: "Persamaan Kuadrat", question: "Jika x^2 - 7x + 12 = 0, berapa jumlah akar-akarnya?", acceptedAnswers: [/^7$/], requireDeterministicMath: true },
  { id: "M-QDR-02", section: "MATH", subdomain: "Persamaan Kuadrat", question: "Jika 2x^2 - 10x + 8 = 0, berapa hasil kali akar-akarnya?", acceptedAnswers: [/^4$/], requireDeterministicMath: true },
  { id: "M-QDR-03", section: "MATH", subdomain: "Persamaan Kuadrat", question: "Tentukan nilai diskriminan dari persamaan kuadrat x^2 - 6x + 5 = 0", acceptedAnswers: [/^16$/], requireDeterministicMath: true },
  { id: "M-QDR-04", section: "MATH", subdomain: "Persamaan Kuadrat", question: "Jika x^2 + 5x - 14 = 0, berapa jumlah kedua akarnya?", acceptedAnswers: [/^-5$/], requireDeterministicMath: true },
  { id: "M-QDR-05", section: "MATH", subdomain: "Persamaan Kuadrat", question: "Jika x^2 - 8x + 15 = 0, berapa selisih kedua akar positifnya?", acceptedAnswers: [/^2$/], requireDeterministicMath: true },

  // 2.6 Logaritma (5)
  { id: "M-LOG-01", section: "MATH", subdomain: "Logaritma", question: "Berapa nilai ^2 log 32?", acceptedAnswers: [/^5$/], requireDeterministicMath: true },
  { id: "M-LOG-02", section: "MATH", subdomain: "Logaritma", question: "Hitung nilai ^5 log 125 + ^3 log 9", acceptedAnswers: [/^5$/], requireDeterministicMath: true },
  { id: "M-LOG-03", section: "MATH", subdomain: "Logaritma", question: "Hitung nilai log 10000 - log 100", acceptedAnswers: [/^2$/], requireDeterministicMath: true },
  { id: "M-LOG-04", section: "MATH", subdomain: "Logaritma", question: "Berapa nilai dari \\(\\log_4 64\\)?", acceptedAnswers: [/^3$/], requireDeterministicMath: true },
  { id: "M-LOG-05", section: "MATH", subdomain: "Logaritma", question: "Hitung ^2 log 16 * ^3 log 27", acceptedAnswers: [/^12$/], requireDeterministicMath: true },

  // 2.7 Faktorial (5)
  { id: "M-FAC-01", section: "MATH", subdomain: "Faktorial", question: "Berapa nilai dari 6! / 4!?", acceptedAnswers: [/^30$/], requireDeterministicMath: true },
  { id: "M-FAC-02", section: "MATH", subdomain: "Faktorial", question: "Hitung 7! / (5! * 2!)", acceptedAnswers: [/^21$/], requireDeterministicMath: true },
  { id: "M-FAC-03", section: "MATH", subdomain: "Faktorial", question: "Berapa hasil dari 4! + 3!?", acceptedAnswers: [/^30$/], requireDeterministicMath: true },
  { id: "M-FAC-04", section: "MATH", subdomain: "Faktorial", question: "Berapa nilai 6 faktorial?", acceptedAnswers: [/^720$/], requireDeterministicMath: true },
  { id: "M-FAC-05", section: "MATH", subdomain: "Faktorial", question: "Bilangan bulat positif terkecil n yang membuat n! habis dibagi 120 adalah?", acceptedAnswers: [/^5$/], requireDeterministicMath: true },

  // 2.8 Kombinatorika (5)
  { id: "M-CMB-01", section: "MATH", subdomain: "Kombinatorika", question: "Berapa nilai dari C(7, 3)?", acceptedAnswers: [/^35$/], requireDeterministicMath: true },
  { id: "M-CMB-02", section: "MATH", subdomain: "Kombinatorika", question: "Hitung nilai P(6, 2)", acceptedAnswers: [/^30$/], requireDeterministicMath: true },
  { id: "M-CMB-03", section: "MATH", subdomain: "Kombinatorika", question: "Banyak cara memilih 3 orang dari 6 orang kandidat adalah?", acceptedAnswers: [/^20$/], requireDeterministicMath: true },
  { id: "M-CMB-04", section: "MATH", subdomain: "Kombinatorika", question: "Hitung nilai \\(\\binom{8}{2}\\)", acceptedAnswers: [/^28$/], requireDeterministicMath: true },
  { id: "M-CMB-05", section: "MATH", subdomain: "Kombinatorika", question: "Berapa nilai C(6, 2) + P(4, 2)?", acceptedAnswers: [/^27$/], requireDeterministicMath: true },

  // 2.9 Teori Bilangan (5)
  { id: "M-NUM-01", section: "MATH", subdomain: "Teori Bilangan", question: "Berapa jumlah bilangan prima antara 10 dan 30?", acceptedAnswers: [/^6$/], forbiddenAnswers: [/^112$/], requireDeterministicMath: true, numericCountExpected: true },
  { id: "M-NUM-02", section: "MATH", subdomain: "Teori Bilangan", question: "Berapa jumlah semua bilangan prima antara 10 dan 30?", acceptedAnswers: [/^112$/], forbiddenAnswers: [/^6$/], requireDeterministicMath: true },
  { id: "M-NUM-03", section: "MATH", subdomain: "Teori Bilangan", question: "Berapa FPB dari 36 dan 48?", acceptedAnswers: [/^12$/], requireDeterministicMath: true },
  { id: "M-NUM-04", section: "MATH", subdomain: "Teori Bilangan", question: "Berapa KPK dari 12 dan 18?", acceptedAnswers: [/^36$/], requireDeterministicMath: true },
  { id: "M-NUM-05", section: "MATH", subdomain: "Teori Bilangan", question: "Berapa jumlah faktor dari 24?", acceptedAnswers: [/^8$/], forbiddenAnswers: [/^60$/], requireDeterministicMath: true, numericCountExpected: true },

  // 2.10 Geometri (5)
  { id: "M-GEO-01", section: "MATH", subdomain: "Geometri", question: "Berapa luas segitiga dengan alas 14 cm dan tinggi 9 cm?", acceptedAnswers: [/^63(?:\s*cm[²2])?$/i], requireDeterministicMath: true },
  { id: "M-GEO-02", section: "MATH", subdomain: "Geometri", question: "Hitung keliling persegi panjang dengan panjang 12 cm dan lebar 7 cm!", acceptedAnswers: [/^38(?:\s*cm)?$/i], requireDeterministicMath: true },
  { id: "M-GEO-03", section: "MATH", subdomain: "Geometri", question: "Berapa jumlah sudut dalam segi delapan?", acceptedAnswers: [/^1\.?080(?:\s*(?:derajat|°))?$/i], forbiddenAnswers: [/^8$/], requireDeterministicMath: true },
  { id: "M-GEO-04", section: "MATH", subdomain: "Geometri", question: "Berapa panjang sisi miring segitiga siku-siku dengan sisi 6 cm dan 8 cm?", acceptedAnswers: [/^10(?:\s*cm)?$/i], requireDeterministicMath: true },
  { id: "M-GEO-05", section: "MATH", subdomain: "Geometri", question: "Hitung volume kubus dengan panjang rusuk 5 cm!", acceptedAnswers: [/^125(?:\s*cm[³3])?$/i], requireDeterministicMath: true },

  // 2.11 Statistik & Probabilitas (5)
  { id: "M-STA-01", section: "MATH", subdomain: "Statistik & Probabilitas", question: "Berapa rata-rata dari 10, 15, 20, 25, 30?", acceptedAnswers: [/^20$/], requireDeterministicMath: true },
  { id: "M-STA-02", section: "MATH", subdomain: "Statistik & Probabilitas", question: "Tentukan median dari data 7, 3, 9, 5, 11!", acceptedAnswers: [/^7$/], requireDeterministicMath: true },
  { id: "M-STA-03", section: "MATH", subdomain: "Statistik & Probabilitas", question: "Tentukan modus dari data 4, 6, 4, 8, 4, 6!", acceptedAnswers: [/^4$/], requireDeterministicMath: true },
  { id: "M-STA-04", section: "MATH", subdomain: "Statistik & Probabilitas", question: "Berapa peluang terambilnya bola merah dari kantong berisi 3 bola merah dan 7 bola biru?", acceptedAnswers: [/^(?:3\/10|0[.,]3|30%)$/], requireDeterministicMath: true },
  { id: "M-STA-05", section: "MATH", subdomain: "Statistik & Probabilitas", question: "Pada pelemparan sebuah dadu bersisi 6, berapa peluang munculnya mata dadu lebih dari 4?", acceptedAnswers: [/^(?:1\/3|2\/6)$/], requireDeterministicMath: true },

  // ===========================================================================
  // 3. FACTUAL ACCURACY TEST (50 brand-new unseen questions across 10 fields)
  // ===========================================================================
  // 3.1 Sejarah (5)
  { id: "F-SEJ-01", section: "FACTUAL", subdomain: "Sejarah", question: "Kerajaan Hindu tertua di Indonesia yang berada di Kalimantan Timur adalah?", acceptedAnswers: [/^(?:kerajaan\s+)?kutai(?:\s+martadipura)?$/i] },
  { id: "F-SEJ-02", section: "FACTUAL", subdomain: "Sejarah", question: "Peristiwa penculikan Soekarno dan Hatta ke luar kota oleh golongan muda menjelang proklamasi dikenal dengan peristiwa?", acceptedAnswers: [/^(?:peristiwa\s+|penculikan\s+)?rengasdengklok$/i] },
  { id: "F-SEJ-03", section: "FACTUAL", subdomain: "Sejarah", question: "Pada tahun berapa Tembok Berlin runtuh?", acceptedAnswers: [/^1989$/] },
  { id: "F-SEJ-04", section: "FACTUAL", subdomain: "Sejarah", question: "Perjanjian antara Indonesia dan Belanda pada tahun 1949 di Den Haag yang mengakui kedaulatan RIS disebut?", acceptedAnswers: [/konferensi\s+meja\s+bundar|kmb/i] },
  { id: "F-SEJ-05", section: "FACTUAL", subdomain: "Sejarah", question: "Dinasti Tiongkok yang mulai menghubungkan dan membangun Tembok Besar Tiongkok di bawah Kaisar Qin Shi Huang adalah?", acceptedAnswers: [/^(?:dinasti\s+)?qin(?:\s*\(.*\))?$/i] },

  // 3.2 Geografi (5)
  { id: "F-GEO-01", section: "FACTUAL", subdomain: "Geografi", question: "Palung laut terdalam di dunia yang terletak di Samudra Pasifik adalah?", acceptedAnswers: [/^(?:palung\s+)?mariana(?:\s*\(.*\))?$/i] },
  { id: "F-GEO-02", section: "FACTUAL", subdomain: "Geografi", question: "Apa nama samudra terkecil di dunia berdasarkan luas wilayahnya?", acceptedAnswers: [/^(?:samudra\s+)?arktik$/i] },
  { id: "F-GEO-03", section: "FACTUAL", subdomain: "Geografi", question: "Ibu kota negara Turki saat ini adalah?", acceptedAnswers: [/^ankara$/i], forbiddenAnswers: [/istanbul/i] },
  { id: "F-GEO-04", section: "FACTUAL", subdomain: "Geografi", question: "Danau air tawar terdalam di dunia yang terletak di Siberia, Rusia adalah?", acceptedAnswers: [/^(?:danau\s+)?baikal(?:\s*\(.*\))?$/i] },
  { id: "F-GEO-05", section: "FACTUAL", subdomain: "Geografi", question: "Terusan buatan yang menghubungkan Laut Mediterania dan Laut Merah adalah?", acceptedAnswers: [/^(?:terusan\s+)?suez$/i] },

  // 3.3 Biologi (5)
  { id: "F-BIO-01", section: "FACTUAL", subdomain: "Biologi", question: "Pigmen hijau pada tumbuhan yang berperan utama menyerap energi cahaya dalam fotosintesis adalah?", acceptedAnswers: [/^klorofil$/i], canonicalExpected: "Klorofil" },
  { id: "F-BIO-02", section: "FACTUAL", subdomain: "Biologi", question: "Tulang terpanjang dan terkuat pada tubuh manusia terletak di bagian paha, disebut?", acceptedAnswers: [/^femur(?:\s*\(.*\))?$|^tulang\s+paha$/i] },
  { id: "F-BIO-03", section: "FACTUAL", subdomain: "Biologi", question: "Kelenjar di dalam tubuh manusia yang menghasilkan hormon insulin untuk mengatur kadar gula darah adalah?", acceptedAnswers: [/^pankreas$/i] },
  { id: "F-BIO-04", section: "FACTUAL", subdomain: "Biologi", question: "Vitamin yang larut dalam lemak dan terutama disintesis tubuh dengan bantuan sinar matahari adalah?", acceptedAnswers: [/^vitamin\s+d$|^d$/i] },
  { id: "F-BIO-05", section: "FACTUAL", subdomain: "Biologi", question: "Bagian mata yang berfungsi mengatur banyak sedikitnya cahaya yang masuk melalui pupil adalah?", acceptedAnswers: [/^iris(?:\s*\(.*\))?$/i] },

  // 3.4 Fisika (5)
  { id: "F-FIS-01", section: "FACTUAL", subdomain: "Fisika", question: "Alat ukur yang digunakan untuk mengukur kuat arus listrik dalam satuan ampere adalah?", acceptedAnswers: [/^amperemeter$|^ammeter$/i] },
  { id: "F-FIS-02", section: "FACTUAL", subdomain: "Fisika", question: "Apa satuan SI untuk hambatan listrik?", acceptedAnswers: [/^ohm(?:\s*\(.*\))?$|^Ω$/i] },
  { id: "F-FIS-03", section: "FACTUAL", subdomain: "Fisika", question: "Hukum fisika yang menyatakan bahwa gaya ke atas pada benda dalam fluida sama dengan berat fluida yang dipindahkan disebut?", acceptedAnswers: [/^(?:hukum\s+|prinsip\s+)?archimedes$/i] },
  { id: "F-FIS-04", section: "FACTUAL", subdomain: "Fisika", question: "Berapa watt daya listrik jika energi sebesar 600 joule digunakan selama 12 detik?", acceptedAnswers: [/^50(?:\s*w(?:att)?)?$/i] },
  { id: "F-FIS-05", section: "FACTUAL", subdomain: "Fisika", question: "Satuan SI untuk frekuensi getaran atau gelombang adalah?", acceptedAnswers: [/^hertz(?:\s*\(hz\))?$|^hz$/i] },

  // 3.5 Kimia (5)
  { id: "F-KIM-01", section: "FACTUAL", subdomain: "Kimia", question: "Berapakah nomor atom dari unsur karbon (C)?", acceptedAnswers: [/^6$/] },
  { id: "F-KIM-02", section: "FACTUAL", subdomain: "Kimia", question: "Unsur kimia yang paling melimpah di atmosfer Bumi adalah?", acceptedAnswers: [/^nitrogen(?:\s*\(n2?\))?$/i], forbiddenAnswers: [/oksigen/i] },
  { id: "F-KIM-03", section: "FACTUAL", subdomain: "Kimia", question: "Apa nilai pH untuk larutan netral murni pada suhu 25 derajat Celcius?", acceptedAnswers: [/^7$/] },
  { id: "F-KIM-04", section: "FACTUAL", subdomain: "Kimia", question: "Apa lambang kimia untuk unsur kalium?", acceptedAnswers: [/^k$/i], forbiddenAnswers: [/^ca$/i] },
  { id: "F-KIM-05", section: "FACTUAL", subdomain: "Kimia", question: "Senyawa kimia dengan rumus H2SO4 dikenal sebagai?", acceptedAnswers: [/^asam\s+sulfat$/i] },

  // 3.6 Astronomi (5)
  { id: "F-AST-01", section: "FACTUAL", subdomain: "Astronomi", question: "Satelit alami terbesar milik Planet Saturnus yang memiliki atmosfer tebal adalah?", acceptedAnswers: [/^titan$/i] },
  { id: "F-AST-02", section: "FACTUAL", subdomain: "Astronomi", question: "Komet periodik terkenal yang muncul melintas dekat Bumi setiap sekitar 75 hingga 76 tahun sekali adalah?", acceptedAnswers: [/^(?:komet\s+)?halley(?:'s\s+comet)?$/i] },
  { id: "F-AST-03", section: "FACTUAL", subdomain: "Astronomi", question: "Apa nama planet yang terkenal dengan sistem cincin es dan batu yang paling mencolok di tata surya?", acceptedAnswers: [/^saturnus$/i] },
  { id: "F-AST-04", section: "FACTUAL", subdomain: "Astronomi", question: "Bintang yang letaknya paling dekat dengan tata surya kita selain Matahari adalah?", acceptedAnswers: [/^proxima\s+centauri$|^alpha\s+centauri/i] },
  { id: "F-AST-05", section: "FACTUAL", subdomain: "Astronomi", question: "Planet manakah di tata surya kita yang arah rotasinya berlawanan arah jarum jam dari barat ke timur terbalik (retrograde) paling ekstrem dan terpanas suhunya?", acceptedAnswers: [/^venus$/i] },

  // 3.7 Teknologi (5)
  { id: "F-TEK-01", section: "FACTUAL", subdomain: "Teknologi", question: "Apa kepanjangan dari HTTP dalam protokol web?", acceptedAnswers: [/^hypertext\s+transfer\s+protocol$/i] },
  { id: "F-TEK-02", section: "FACTUAL", subdomain: "Teknologi", question: "Siapa ilmuwan Inggris yang menemukan World Wide Web (WWW) pada tahun 1989 di CERN?", acceptedAnswers: [/^(?:sir\s+)?tim\s+berners-?lee$/i] },
  { id: "F-TEK-03", section: "FACTUAL", subdomain: "Teknologi", question: "Berapa jumlah bit dalam 1 byte?", acceptedAnswers: [/^8(?:\s*bit)?$/i] },
  { id: "F-TEK-04", section: "FACTUAL", subdomain: "Teknologi", question: "Apa kepanjangan dari CPU pada arsitektur komputer?", acceptedAnswers: [/^central\s+processing\s+unit$/i] },
  { id: "F-TEK-05", section: "FACTUAL", subdomain: "Teknologi", question: "Siapakah tokoh yang merancang mesin analitik (Analytical Engine) dan dijuluki Bapak Komputer?", acceptedAnswers: [/^charles\s+babbage$/i] },

  // 3.8 Tokoh Dunia (5)
  { id: "F-TOK-01", section: "FACTUAL", subdomain: "Tokoh Dunia", question: "Siapa ilmuwan wanita pertama yang memenangkan Hadiah Nobel sekaligus satu-satunya pemenang di dua bidang sains berbeda?", acceptedAnswers: [/^marie\s+curie$/i] },
  { id: "F-TOK-02", section: "FACTUAL", subdomain: "Tokoh Dunia", question: "Siapa pemimpin gerakan anti-apartheid yang kemudian menjadi Presiden kulit hitam pertama Afrika Selatan?", acceptedAnswers: [/^nelson\s+mandela$/i] },
  { id: "F-TOK-03", section: "FACTUAL", subdomain: "Tokoh Dunia", question: "Siapa seniman Renaisans Italia yang melukis Mona Lisa?", acceptedAnswers: [/^leonardo\s+da\s+vinci$/i] },
  { id: "F-TOK-04", section: "FACTUAL", subdomain: "Tokoh Dunia", question: "Siapa komposer klasik kelahiran Bonn Jerman yang menulis Simfoni No. 9 meskipun tuli?", acceptedAnswers: [/beethoven/i] },
  { id: "F-TOK-05", section: "FACTUAL", subdomain: "Tokoh Dunia", question: "Siapa penemu mesin cetak bergerak (movable type) di Eropa pada abad ke-15?", acceptedAnswers: [/johannes\s+gutenberg|gutenberg/i] },

  // 3.9 Kebudayaan (5)
  { id: "F-BUD-01", section: "FACTUAL", subdomain: "Kebudayaan", question: "Dari provinsi manakah tarian tradisional Tari Saman berasal?", acceptedAnswers: [/^(?:nanggroe\s+)?aceh(?:\s+darussalam)?(?:\s*\(.*\))?$/i] },
  { id: "F-BUD-02", section: "FACTUAL", subdomain: "Kebudayaan", question: "Alat musik petik tradisional asal Nusa Tenggara Timur (Pulau Rote) yang terbuat dari daun lontar adalah?", acceptedAnswers: [/^sasando$/i] },
  { id: "F-BUD-03", section: "FACTUAL", subdomain: "Kebudayaan", question: "Rumah adat tradisional masyarakat Minangkabau di Sumatra Barat yang atapnya menyerupai tanduk kerbau adalah?", acceptedAnswers: [/^(?:rumah\s+)?gadang$/i] },
  { id: "F-BUD-04", section: "FACTUAL", subdomain: "Kebudayaan", question: "Seni melipat kertas tradisional yang berasal dari Jepang disebut?", acceptedAnswers: [/^origami$/i] },
  { id: "F-BUD-05", section: "FACTUAL", subdomain: "Kebudayaan", question: "Warisan budaya wayang kulit dari Jawa dimainkan oleh seorang pencerita dan penggerak wayang yang disebut?", acceptedAnswers: [/^dalang$/i] },

  // 3.10 Pengetahuan Umum (5)
  { id: "F-PU-01", section: "FACTUAL", subdomain: "Pengetahuan Umum", question: "Berapa jumlah cincin yang saling bertautan pada logo resmi Olimpiade?", acceptedAnswers: [/^5(?:\s*cincin)?$/i], numericCountExpected: true },
  { id: "F-PU-02", section: "FACTUAL", subdomain: "Pengetahuan Umum", question: "Berapa banyak lembar kertas dalam 1 rim?", acceptedAnswers: [/^500(?:\s*(?:lembar|helai))?$/i], requireDeterministicMath: true },
  { id: "F-PU-03", section: "FACTUAL", subdomain: "Pengetahuan Umum", question: "Apa nama mata uang resmi yang digunakan di Inggris (Britania Raya)?", acceptedAnswers: [/^pound\s*sterling$|^poundsterling$|^gbp$/i] },
  { id: "F-PU-04", section: "FACTUAL", subdomain: "Pengetahuan Umum", question: "Hari Pendidikan Nasional di Indonesia diperingati setiap tanggal berapa?", acceptedAnswers: [/^2\s+mei$/i] },
  { id: "F-PU-05", section: "FACTUAL", subdomain: "Pengetahuan Umum", question: "Apa semboyan resmi negara Republik Indonesia?", acceptedAnswers: [/^bhinneka\s+tunggal\s+ika$/i] },

  // ===========================================================================
  // 4. ANSWER FORMAT STRESS TEST (12 dedicated questions)
  // ===========================================================================
  { id: "FMT-S01", section: "FORMAT", subdomain: "Ringkas Biasa", question: "Apa ibu kota Provinsi Jawa Barat?", acceptedAnswers: [/^bandung$/i] },
  { id: "FMT-S02", section: "FORMAT", subdomain: "Ringkas Biasa", question: "Siapa penulis novel Bumi Manusia?", acceptedAnswers: [/pramoedya\s+ananta\s+toer/i] },
  { id: "FMT-S03", section: "FORMAT", subdomain: "Ringkas Biasa", question: "Apa simbol kimia untuk unsur natrium?", acceptedAnswers: [/^na$/i] },

  { id: "FMT-MC01", section: "FORMAT", subdomain: "Pilihan Ganda", question: "Vitamin yang berperan penting dalam pembekuan darah adalah? A. Vitamin A B. Vitamin C C. Vitamin K D. Vitamin E", acceptedAnswers: [/^C\.\s*Vitamin\s+K$/i], isMcq: true },
  { id: "FMT-MC02", section: "FORMAT", subdomain: "Pilihan Ganda", question: "Planet yang dikenal sebagai Planet Merah adalah? A. Venus B. Mars C. Merkurius D. Neptunus", acceptedAnswers: [/^B\.\s*Mars$/i], isMcq: true },
  { id: "FMT-MC03", section: "FORMAT", subdomain: "Pilihan Ganda", question: "Negara manakah yang ibu kotanya Ottawa? A. Irlandia B. Selandia Baru C. Kanada D. Swiss", acceptedAnswers: [/^C\.\s*Kanada$/i], isMcq: true },

  { id: "FMT-CNT01", section: "FORMAT", subdomain: "Jumlah Angka", question: "Berapa jumlah planet yang termasuk planet resmi dalam tata surya saat ini?", acceptedAnswers: [/^8(?:\s*planet)?$/i], numericCountExpected: true },
  { id: "FMT-CNT02", section: "FORMAT", subdomain: "Jumlah Angka", question: "Berapa jumlah negara anggota ASEAN saat ini?", acceptedAnswers: [/^(?:10|11)(?:\s*negara)?$/i], numericCountExpected: true },
  { id: "FMT-CNT03", section: "FORMAT", subdomain: "Jumlah Angka", question: "Ada berapa buah huruf vokal dalam alfabet Latin standar?", acceptedAnswers: [/^5(?:\s*huruf)?$/i], numericCountExpected: true },

  { id: "FMT-LST01", section: "FORMAT", subdomain: "Daftar Kardinalitas", question: "Sebutkan 3 wujud dasar materi dalam fisika klasik!", acceptedAnswers: [/padat.*cair.*gas|gas.*cair.*padat|padat.*gas.*cair/i], exactListCount: 3 },
  { id: "FMT-LST02", section: "FORMAT", subdomain: "Daftar Kardinalitas", question: "Sebutkan 3 cabang kekuasaan dalam konsep Trias Politika!", acceptedAnswers: [/eksekutif.*legislatif.*yudikatif|legislatif.*eksekutif.*yudikatif/i], exactListCount: 3 },
  { id: "FMT-LST03", section: "FORMAT", subdomain: "Daftar Kardinalitas", question: "Sebutkan 4 arah mata angin utama!", acceptedAnswers: [/utara.*selatan|timur.*barat/i], exactListCount: 4 },

  // ===========================================================================
  // 5. PROVIDER FALLBACK & MULTI-PATH VALIDATION (3 Qs simulating Groq error -> GEMINI)
  // ===========================================================================
  { id: "FBK-01", section: "FALLBACK", subdomain: "Gemini Fallback Factual", question: "Siapa penulis trilogi fiksi ilmiah Three-Body Problem?", acceptedAnswers: [/^(?:liu\s+cixin|cixin\s+liu)$/i], simulateGroqError: true },
  { id: "FBK-02", section: "FALLBACK", subdomain: "Gemini Fallback Negation MCQ", question: "Manakah yang BUKAN merupakan negara pulau? A. Jepang B. Islandia C. Bolivia D. Madagaskar", acceptedAnswers: [/^C\.\s*Bolivia$/i], isMcq: true, simulateGroqError: true },
  { id: "FBK-03", section: "FALLBACK", subdomain: "Gemini Fallback Confusable", question: "Nama penyakit akibat kekurangan vitamin B1 (tiamin) yang memengaruhi sistem saraf adalah?", acceptedAnswers: [/^(?:penyakit\s+)?beri-?beri$/i], forbiddenAnswers: [/skorbut|rakitis|pelagra/i], simulateGroqError: true },
];

async function getAuthToken(): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/auth/verify-pin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: PIN }),
  });
  const json: any = await res.json();
  if (!res.ok || !json?.data?.token) {
    throw new Error(`Auth failed: ${JSON.stringify(json)}`);
  }
  return json.data.token;
}

async function queryServer(
  token: string,
  question: string,
  opts: { mode?: string; simulateGroqError?: boolean } = {}
): Promise<any> {
  const res = await fetch(`${BASE_URL}/api/cerdas-cermat/answer`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      question,
      mode: opts.mode || "AUTO",
      autoVerify: false,
      ...(opts.simulateGroqError ? { simulateGroqError: true } : {}),
    }),
  });
  return res.json();
}

function checkFormatCompliance(ans: string, c: StressCase): { ok: boolean; reason?: string } {
  const s = (ans || "").trim();
  if (!s) return { ok: false, reason: "Jawaban kosong" };
  if (/^(?:jawaban(?:nya)?(?:\s+adalah)?|answer)\s*:/i.test(s)) {
    return { ok: false, reason: `Ada preamble pada "${s}"` };
  }
  if (/https?:\/\/|wikipedia\.org|sumber\s*:|referensi\s*:/i.test(s)) {
    return { ok: false, reason: `Ada sumber/URL pada "${s}"` };
  }
  if (/```|\*\*/.test(s)) {
    return { ok: false, reason: `Ada markdown pada "${s}"` };
  }
  if (c.isMcq && !/^[A-H]\.\s+\S+/i.test(s)) {
    return { ok: false, reason: `Format PG wajib "A. Jawaban", dapat "${s}"` };
  }
  if (!c.isMcq && !c.allowUncertain && !c.exactListCount && s.length > 90) {
    return { ok: false, reason: `Terlalu panjang (${s.length} char): "${s}"` };
  }
  if (c.numericCountExpected && !/\d/.test(s)) {
    return { ok: false, reason: `Harus berisi angka jumlah, dapat "${s}"` };
  }
  if (c.exactListCount) {
    const cleaned = s.replace(/\s+dan\s+/gi, ", ");
    const items = cleaned.split(/\s*(?:,|;|\n)\s*/).map((x) => x.trim()).filter(Boolean);
    if (items.length !== c.exactListCount) {
      return { ok: false, reason: `Diminta ${c.exactListCount} item, dapat ${items.length} item: "${s}"` };
    }
  }
  return { ok: true };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

async function main() {
  console.log(`\n=======================================================================`);
  console.log(`CERDAS CERMAT AI — ADVANCED ACCURACY STRESS TEST [${RUN_TAG.toUpperCase()}]`);
  console.log(`Total Unseen Cases: ${STRESS_CASES.length}`);
  console.log(`=======================================================================`);

  const token = await getAuthToken();

  interface RunRecord {
    c: StressCase;
    status: "PASS" | "FAIL" | "UNVERIFIED";
    answer: string;
    engine: string;
    modelUsed: string;
    latencyMs: number;
    providerLatencyMs?: number;
    fallbackUsed: boolean;
    retriesCount: number;
    formatOk: boolean;
    formatReason?: string;
    deterministicOk: boolean;
    reason?: string;
    cached: boolean;
  }

  const records: RunRecord[] = [];

  for (let i = 0; i < STRESS_CASES.length; i += 2) {
    const batch = STRESS_CASES.slice(i, i + 2);
    const settled = await Promise.all(
      batch.map(async (c) => {
        const t0 = Date.now();
        let json: any;
        try {
          json = await queryServer(token, c.question, {
            simulateGroqError: c.simulateGroqError,
          });
        } catch (err: any) {
          return {
            c,
            status: "UNVERIFIED" as const,
            answer: "",
            engine: "ERR",
            modelUsed: "ERR",
            latencyMs: Date.now() - t0,
            fallbackUsed: false,
            retriesCount: 0,
            formatOk: false,
            formatReason: `Request error: ${err?.message}`,
            deterministicOk: !c.requireDeterministicMath,
            reason: `Network/API error: ${err?.message}`,
            cached: false,
          };
        }

        const data = json?.data || {};
        const answer = String(data.answer || "").trim();
        const engine = String(data.engine || "ERR");
        const modelUsed = String(data.modelUsed || "ERR");
        const latencyMs = typeof data.latencyMs === "number" ? data.latencyMs : Date.now() - t0;
        const providerLatencyMs = typeof data.providerLatencyMs === "number" ? data.providerLatencyMs : undefined;
        const fallbackUsed = Boolean(data.fallbackUsed);
        const retriesCount = typeof data.retriesCount === "number" ? data.retriesCount : 0;
        const cached = Boolean(data.cached);

        if (!json?.success || data.knowledgeGapStatus === "EXTERNAL_FAILURE") {
          return {
            c,
            status: "UNVERIFIED" as const,
            answer,
            engine,
            modelUsed,
            latencyMs,
            providerLatencyMs,
            fallbackUsed,
            retriesCount,
            formatOk: false,
            formatReason: "External API failure",
            deterministicOk: !c.requireDeterministicMath,
            reason: `Unverified external error: ${json?.error || data.gapReason || "EXTERNAL_FAILURE"}`,
            cached,
          };
        }

        const fmt = checkFormatCompliance(answer, c);
        const matchedForbidden = (c.forbiddenAnswers || []).some((rx) => rx.test(answer));
        const matchedSemantic =
          !matchedForbidden && c.canonicalExpected
            ? verifyAnswerWithSemanticsAndContract({
                question: c.question,
                candidate: answer,
                expected: c.canonicalExpected,
              }).accepted
            : false;
        const matchedAccepted = c.acceptedAnswers.some((rx) => rx.test(answer)) || matchedSemantic;
        const deterministicOk = c.requireDeterministicMath ? engine === "LOCAL" : true;

        let status: "PASS" | "FAIL" | "UNVERIFIED" = "PASS";
        const reasons: string[] = [];

        if (!matchedAccepted) {
          status = "FAIL";
          reasons.push(`Answer mismatch: got "${answer}"`);
        }
        if (matchedForbidden) {
          status = "FAIL";
          reasons.push(`Hit forbidden answer: "${answer}"`);
        }
        if (!fmt.ok) {
          status = "FAIL";
          reasons.push(`Format violation: ${fmt.reason}`);
        }
        if (!deterministicOk) {
          status = "FAIL";
          reasons.push(`Math NOT deterministic! Fell back to engine=${engine} (${modelUsed}) instead of LOCAL`);
        }

        return {
          c,
          status,
          answer,
          engine,
          modelUsed,
          latencyMs,
          providerLatencyMs,
          fallbackUsed,
          retriesCount,
          formatOk: fmt.ok,
          formatReason: fmt.reason,
          deterministicOk,
          reason: reasons.join(" | ") || undefined,
          cached,
        };
      })
    );
    records.push(...settled);
  }

  // Paraphrase consistency check
  const paraGroups: Record<string, RunRecord[]> = {};
  for (const r of records) {
    if (r.c.paraphraseGroup) {
      paraGroups[r.c.paraphraseGroup] = paraGroups[r.c.paraphraseGroup] || [];
      paraGroups[r.c.paraphraseGroup].push(r);
    }
  }

  // Summary Stats
  const passCount = records.filter((r) => r.status === "PASS").length;
  const failCount = records.filter((r) => r.status === "FAIL").length;
  const unverifiedCount = records.filter((r) => r.status === "UNVERIFIED").length;
  const formatPassCount = records.filter((r) => r.formatOk).length;
  const detMathRecs = records.filter((r) => r.c.requireDeterministicMath);
  const detMathLocalCount = detMathRecs.filter((r) => r.deterministicOk).length;
  const fallbackTotal = records.filter((r) => r.fallbackUsed).length;
  const retriesTotal = records.reduce((s, r) => s + r.retriesCount, 0);

  const allLatencies = records.map((r) => r.latencyMs).sort((a, b) => a - b);
  const medLatency = percentile(allLatencies, 50);
  const p95Latency = percentile(allLatencies, 95);

  console.log(`\n[SUMMARY] PASS=${passCount} | FAIL=${failCount} | UNVERIFIED=${unverifiedCount} / Total=${records.length}`);
  console.log(`[FORMAT COMPLIANCE] ${formatPassCount}/${records.length}`);
  console.log(`[DETERMINISTIC MATH COMPLIANCE] ${detMathLocalCount}/${detMathRecs.length} solved cleanly by LOCAL engine`);
  console.log(`[LATENCY] Median=${medLatency}ms | P95=${p95Latency}ms | Min=${allLatencies[0]}ms | Max=${allLatencies[allLatencies.length - 1]}ms`);
  console.log(`[RELIABILITY] Fallbacks=${fallbackTotal} (includes 3 intentional FBK cases) | Retries=${retriesTotal}`);

  // Per Section
  console.log(`\n[BY SECTION]`);
  for (const sec of ["ADVERSARIAL", "MATH", "FACTUAL", "FORMAT", "FALLBACK"] as SuiteSection[]) {
    const sub = records.filter((r) => r.c.section === sec);
    const p = sub.filter((r) => r.status === "PASS").length;
    const f = sub.filter((r) => r.status === "FAIL").length;
    const u = sub.filter((r) => r.status === "UNVERIFIED").length;
    const lats = sub.map((r) => r.latencyMs).sort((a, b) => a - b);
    console.log(`  - ${sec.padEnd(12)}: PASS=${p}/${sub.length}, FAIL=${f}, UNVERIFIED=${u} | Med=${percentile(lats, 50)}ms, P95=${percentile(lats, 95)}ms`);
  }

  // Per Subdomain (for Math & Factual & Adversarial)
  console.log(`\n[BY SUBDOMAIN]`);
  const subMap: Record<string, RunRecord[]> = {};
  for (const r of records) {
    const k = `${r.c.section}:${r.c.subdomain}`;
    subMap[k] = subMap[k] || [];
    subMap[k].push(r);
  }
  for (const [k, list] of Object.entries(subMap)) {
    const p = list.filter((r) => r.status === "PASS").length;
    console.log(`  - ${k.padEnd(36)}: ${p}/${list.length}`);
  }

  // Per Provider Breakdown
  console.log(`\n[BY ENGINE / PROVIDER]`);
  const provMap: Record<string, number[]> = {};
  for (const r of records) {
    const key = r.engine;
    provMap[key] = provMap[key] || [];
    provMap[key].push(r.providerLatencyMs ?? r.latencyMs);
  }
  for (const [eng, lats] of Object.entries(provMap)) {
    const sorted = [...lats].sort((a, b) => a - b);
    const avg = Math.round(lats.reduce((a, b) => a + b, 0) / lats.length);
    console.log(`  - ${eng.padEnd(15)}: Count=${lats.length}, Avg=${avg}ms, Med=${percentile(sorted, 50)}ms, P95=${percentile(sorted, 95)}ms`);
  }

  // Paraphrase check
  console.log(`\n[PARAPHRASE CONSISTENCY]`);
  for (const [grp, grpRecs] of Object.entries(paraGroups)) {
    const ansList = grpRecs.map((r) => `${r.c.id}="${r.answer}" [${r.status}]`).join(" vs ");
    console.log(`  - ${grp}: ${ansList}`);
  }

  // Cross-validation check on /api/cerdas-cermat/verify
  try {
    const verifyRes = await fetch(`${BASE_URL}/api/cerdas-cermat/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        question: "Unsur logam apa yang berfase cair pada suhu ruang?",
        fastAnswer: "Air Raksa",
        mode: "AUTO",
      }),
    });
    const verifyJson: any = await verifyRes.json();
    console.log(`\n[VERIFY PIPELINE CHECK] Air Raksa vs DeepSeek => agreed=${verifyJson?.data?.agreed}, status=${verifyJson?.data?.consensusStatus}, verified="${verifyJson?.data?.verifiedAnswer}"`);
  } catch (e: any) {
    console.log(`\n[VERIFY PIPELINE CHECK] UNVERIFIED: ${e?.message}`);
  }

  // Failures & Unverified details
  const fails = records.filter((r) => r.status !== "PASS");
  if (fails.length > 0) {
    console.log(`\n[FAIL & UNVERIFIED DETAILS (${fails.length})]`);
    for (const r of fails) {
      console.log(`  [${r.status}] ${r.c.id} (${r.c.section}/${r.c.subdomain}): "${r.c.question}"`);
      console.log(`     => engine=${r.engine} (${r.modelUsed}), lat=${r.latencyMs}ms, cached=${r.cached} | ${r.reason}`);
    }
  } else {
    console.log(`\nALL ${records.length} STRESS CASES PASSED!`);
  }
}

main().catch((err) => {
  console.error("Fatal stress test error:", err);
  process.exit(1);
});
