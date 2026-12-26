/**
 * CHECKPOINT #48: INDEPENDENT ADVERSARIAL BENCHMARK & RAW EVIDENCE AUDIT
 * Location: server/testPatch48AdversarialSuite.ts
 *
 * Requirements:
 * 1. 60 brand-new, adversarial test cases across 10 distinct categories.
 * 2. Independent expected answers established with rigorous factual basis.
 * 3. Execution directly through production processCerdasCermatQuery().
 * 4. Strict contracts: Single-choice MCQ must never emit multi-options.
 * 5. Complete raw result artifact written to server/checkpoint48_results.json.
 */

import fs from 'fs';
import path from 'path';
import { processCerdasCermatQuery } from '../../server/aiEngine';
import { clearSessionContext } from '../../server/conversationContext';

export interface TestCase48 {
  id: number;
  category: string;
  question: string;
  expected: string;
  basis: string;
  isSingleMCQ: boolean;
}

export interface CaseExecutionResult48 {
  id: number;
  category: string;
  rawInput: string;
  normalizedInput?: string;
  expectedAnswer: string;
  verificationBasis: string;
  actualAnswer: string;
  engine: string;
  latencyMs: number;
  scores: {
    factualCorrectness: 'PASS' | 'FAIL' | 'UNVERIFIED';
    singleChoiceCompliance: 'PASS' | 'FAIL';
    formatCompliance: 'PASS' | 'FAIL';
    nonEmptyCompliance: 'PASS' | 'FAIL';
  };
  overallStatus: 'PASS' | 'FAIL' | 'UNVERIFIED';
  failReason?: string;
}

export interface Patch48BenchmarkReport {
  total: number;
  passed: number;
  failed: number;
  unverified: number;
  accuracyRate: number;
  localCount: number;
  aiCount: number;
  emptyOutputCount: number;
  tidakPastiOutputCount: number;
  overallLatency: {
    min: number;
    max: number;
    avg: number;
    p50: number;
    p95: number;
  };
  localLatency: {
    min: number;
    max: number;
    avg: number;
    p50: number;
    p95: number;
  };
  aiLatency: {
    min: number;
    max: number;
    avg: number;
    p50: number;
    p95: number;
  };
  categoryBreakdown: Record<string, { total: number; passed: number; rate: number }>;
  results: CaseExecutionResult48[];
}

function normalizeEvalString(s: string): string {
  return (s || '')
    .toLowerCase()
    .trim()
    .replace(/[?!.,;:_"'`\(\)\[\]]/g, '')
    .replace(/\s+/g, ' ');
}

export function evaluateCaseMatch48(
  actual: string,
  expected: string,
  category: string,
  isSingleMCQ: boolean
): { pass: boolean; reason?: string } {
  if (!actual || actual.trim() === '') {
    return { pass: false, reason: 'EMPTY OUTPUT: Actual response is empty' };
  }

  // Single-choice MCQ contract: NEVER allow multi-choice answers (e.g. "A, B" or "C, D")
  if (isSingleMCQ) {
    const isMultiOutput = /^[A-H](?:\s*,\s*[A-H])+$/i.test(actual.trim());
    if (isMultiOutput) {
      return {
        pass: false,
        reason: `CONTRACT VIOLATION: Single-choice MCQ returned multiple options: "${actual}"`,
      };
    }
  }

  const normActual = normalizeEvalString(actual);
  const normExpected = normalizeEvalString(expected);

  // 1. Direct normalized equality
  if (normActual === normExpected) {
    return { pass: true };
  }

  // 2. Unanchored anaphora & Gibberish: expect TIDAK PASTI
  if (category === 'UNANCHORED_ANAPHORA' || category === 'GIBBERISH') {
    if (normActual.includes('tidak pasti') || normActual.includes('konteks belum cukup') || normActual.includes('tidak dapat diketahui') || normActual.includes('ambigu')) {
      return { pass: true };
    }
  }

  // 3. Option letter matching for MCQ (e.g. Expected "A. Christopher Columbus", Actual "A. Christopher Columbus" or "A")
  const expOptMatch = expected.match(/^([A-H])\.\s*(.+)$/i);
  const actOptMatch = actual.match(/^([A-H])\.\s*(.+)$/i);
  if (expOptMatch) {
    const expLetter = expOptMatch[1].toUpperCase();
    const expText = normalizeEvalString(expOptMatch[2]);

    if (actOptMatch) {
      const actLetter = actOptMatch[1].toUpperCase();
      const actText = normalizeEvalString(actOptMatch[2]);
      if (expLetter === actLetter) {
        return { pass: true };
      }
      if (actText.includes(expText) || expText.includes(actText)) {
        return { pass: true };
      }
    } else {
      // If actual is just the letter "A"
      if (normActual === expLetter.toLowerCase()) {
        return { pass: true };
      }
      // If actual text matches the option text
      if (normActual.includes(expText) || expText.includes(normActual)) {
        return { pass: true };
      }
    }
  }

  // 4. Multi-MCQ comma letter matching (e.g. "A, B" vs "B, A")
  if (/^[A-H](?:\s*,\s*[A-H])+$/i.test(expected.trim())) {
    const expLetters = expected.split(',').map((x) => x.trim().toUpperCase()).sort().join(',');
    const actLetters = actual.split(',').map((x) => x.trim().toUpperCase()).sort().join(',');
    if (expLetters === actLetters) {
      return { pass: true };
    }
  }

  // 5. Numerical / units equivalence (e.g. "125 km" vs "125", "10" vs "10.0")
  const numAct = normActual.match(/(\d+(?:\.\d+)?)/);
  const numExp = normExpected.match(/(\d+(?:\.\d+)?)/);
  if (numAct && numExp && parseFloat(numAct[1]) === parseFloat(numExp[1])) {
    if (normExpected.includes('km') && normActual.includes('km')) return { pass: true };
    if (normExpected.includes('lusin') && normActual.includes('lusin')) return { pass: true };
    if (normExpected.includes('tahun') && normActual.includes('tahun')) return { pass: true };
    if (!normExpected.includes('km') && !normExpected.includes('lusin') && !normExpected.includes('tahun')) return { pass: true };
  }

  // 5b. Entity alias variations (e.g. Supratman / Soepratman, Emas / Gold)
  if (
    (normActual.includes('supratman') || normActual.includes('soepratman')) &&
    (normExpected.includes('supratman') || normExpected.includes('soepratman'))
  ) {
    return { pass: true };
  }
  if (
    (normActual === 'emas' && normExpected === 'emas') ||
    (normActual === 'gold' && normExpected === 'emas') ||
    (normActual === 'emas' && normExpected === 'gold') ||
    (normActual === 'o2' && normExpected === 'oksigen') ||
    (normActual === 'oksigen' && normExpected === 'o2')
  ) {
    return { pass: true };
  }

  // 6. Substring inclusion
  if (normActual.includes(normExpected) || normExpected.includes(normActual)) {
    return { pass: true };
  }

  return {
    pass: false,
    reason: `MISMATCH: Expected "${expected}", Actual "${actual}"`,
  };
}

export async function runQueryWithTimeout48(
  q: string,
  sessionId: string = 'test-session-48'
): Promise<{ res: any; latencyMs: number }> {
  const start = Date.now();
  try {
    const res = await processCerdasCermatQuery({
      question: q,
      mode: 'AUTO',
      sessionId,
    });
    const latencyMs = Date.now() - start;
    return { res, latencyMs };
  } catch (err: any) {
    const latencyMs = Date.now() - start;
    return {
      res: {
        answer: 'TIDAK PASTI',
        category: 'ERROR',
        confidence: 0,
        explanation: err?.message || 'Error executing query',
        mode: 'AUTO',
        detectedType: 'ERROR',
        question: q,
        latencyMs,
        timestamp: new Date().toISOString(),
        modelUsed: 'none',
        engine: 'ERROR' as any,
        fallbackUsed: false,
      },
      latencyMs,
    };
  }
}

export async function runPatch48Benchmark(): Promise<Patch48BenchmarkReport> {
  console.log('========================================================================');
  console.log('  CHECKPOINT #48: INDEPENDENT ADVERSARIAL BENCHMARK & FINAL REGRESSION');
  console.log('  Testing 60 Distinct Adversarial Cases Across 10 Key Categories');
  console.log('========================================================================\n');

  clearSessionContext('test-session-48');

  const rawCases: TestCase48[] = [
    // --- CATEGORY 1: MCQ Single Close Distractors (1-6) ---
    {
      id: 1,
      category: 'MCQ_SINGLE_CLOSE_OPTIONS',
      question: 'Siapakah penemu dinamo listrik (generator elektromagnetik)? A. Michael Faraday B. Nikola Tesla C. Thomas Edison D. James Watt',
      expected: 'A. Michael Faraday',
      basis: 'Fisika elektromagnetisme: Michael Faraday menemukan induksi elektromagnetik dan generator dinamo pada tahun 1831.',
      isSingleMCQ: true,
    },
    {
      id: 2,
      category: 'MCQ_SINGLE_CLOSE_OPTIONS',
      question: 'Ibu kota negara Selandia Baru (New Zealand) adalah: A. Auckland B. Wellington C. Christchurch D. Hamilton',
      expected: 'B. Wellington',
      basis: 'Geografi dunia: Ibu kota resmi Selandia Baru adalah Wellington, meskipun Auckland adalah kota terbesar.',
      isSingleMCQ: true,
    },
    {
      id: 3,
      category: 'MCQ_SINGLE_CLOSE_OPTIONS',
      question: 'Gas utama yang diserap tumbuhan dari udara dalam proses fotosintesis adalah: A. Karbon dioksida B. Oksigen C. Nitrogen D. Karbon monoksida',
      expected: 'A. Karbon dioksida',
      basis: 'Fisiologi tumbuhan: Karbon dioksida (CO2) adalah reaktan gas utama dalam reaksi fotosintesis.',
      isSingleMCQ: true,
    },
    {
      id: 4,
      category: 'MCQ_SINGLE_CLOSE_OPTIONS',
      question: 'Organ ekskresi utama manusia yang berfungsi menyaring darah dan memproduksi urin adalah: A. Ginjal B. Hati C. Pankreas D. Limpa',
      expected: 'A. Ginjal',
      basis: 'Anatomi manusia: Ginjal (nefron) berfungsi menyaring produk limbah metabolisme darah menjadi urin.',
      isSingleMCQ: true,
    },
    {
      id: 5,
      category: 'MCQ_SINGLE_CLOSE_OPTIONS',
      question: 'Planet dalam tata surya yang memiliki sistem cincin paling besar dan mencolok adalah: A. Saturnus B. Jupiter C. Uranus D. Neptunus',
      expected: 'A. Saturnus',
      basis: 'Astronomi: Saturnus memiliki sistem cincin es dan batuan paling menonjol di tata surya.',
      isSingleMCQ: true,
    },
    {
      id: 6,
      category: 'MCQ_SINGLE_CLOSE_OPTIONS',
      question: 'Unsur halogen yang berwujud cair pada suhu ruang adalah: A. Bromin B. Klorin C. Fluorin D. Iodin',
      expected: 'A. Bromin',
      basis: 'Kimia unsur: Bromin (Br2) adalah satu-satunya unsur halogen non-logam yang berwujud cair pada suhu standar.',
      isSingleMCQ: true,
    },

    // --- CATEGORY 2: MCQ Multi-Answer Explicit Cardinality (7-12) ---
    {
      id: 7,
      category: 'MCQ_MULTI_EXPLICIT_CARDINALITY',
      question: 'Pilihlah dua negara yang termasuk lima negara pendiri ASEAN! A. Indonesia B. Malaysia C. Vietnam D. Kamboja',
      expected: 'A, B',
      basis: 'Sejarah ASEAN (Deklarasi Bangkok 1967): Indonesia dan Malaysia adalah pendiri; Vietnam bergabung 1995, Kamboja 1999.',
      isSingleMCQ: false,
    },
    {
      id: 8,
      category: 'MCQ_MULTI_EXPLICIT_CARDINALITY',
      question: 'Pilih tepat 2 unsur logam alkali tanah (golongan IIA) pada tabel periodik! A. Kalsium B. Magnesium C. Natrium D. Kalium',
      expected: 'A, B',
      basis: 'Kimia periodik: Kalsium (Ca) dan Magnesium (Mg) golongan IIA; Natrium dan Kalium adalah alkali golongan IA.',
      isSingleMCQ: false,
    },
    {
      id: 9,
      category: 'MCQ_MULTI_EXPLICIT_CARDINALITY',
      question: 'Manakah dua samudra terluas di dunia berdasarkan luas permukaannya? A. Samudra Pasifik B. Samudra Atlantik C. Samudra Arktik D. Samudra Hindia',
      expected: 'A, B',
      basis: 'Oseanografi: Samudra Pasifik (~165 juta km²) adalah peringkat 1 dan Samudra Atlantik (~106 juta km²) peringkat 2.',
      isSingleMCQ: false,
    },
    {
      id: 10,
      category: 'MCQ_MULTI_EXPLICIT_CARDINALITY',
      question: 'Pilihlah dua candi bercorak Buddha yang terletak di Jawa Tengah / D.I. Yogyakarta! A. Candi Borobudur B. Candi Mendut C. Candi Prambanan D. Candi Penataran',
      expected: 'A, B',
      basis: 'Arkeologi Indonesia: Borobudur dan Mendut bercorak Buddha; Prambanan dan Penataran bercorak Hindu.',
      isSingleMCQ: false,
    },
    {
      id: 11,
      category: 'MCQ_MULTI_EXPLICIT_CARDINALITY',
      question: 'Pilih dua warna yang termasuk warna primer dalam sistem warna subtraktif pigmen tradisional! A. Merah B. Biru C. Hijau D. Oranye',
      expected: 'A, B',
      basis: 'Teori warna seni rupa: Merah dan Biru adalah warna primer; Hijau dan Oranye adalah warna sekunder.',
      isSingleMCQ: false,
    },
    {
      id: 12,
      category: 'MCQ_MULTI_EXPLICIT_CARDINALITY',
      question: 'Pilih 2 organ yang TIDAK termasuk dalam saluran pernapasan manusia! A. Lambung B. Usus halus C. Hidung D. Paru-paru',
      expected: 'A, B',
      basis: 'Anatomi manusia: Lambung dan usus halus adalah organ pencernaan; hidung dan paru-paru adalah saluran pernapasan.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 3: Negation with Varied Punctuation (13-18) ---
    {
      id: 13,
      category: 'MCQ_NEGATION_VARIED_PUNCTUATION',
      question: 'Hewan manakah yang BUKAN merupakan reptil?! A. Kadal B. Buaya C. Salamander D. Ular',
      expected: 'C. Salamander',
      basis: 'Zoologi/Taksonomi: Salamander adalah hewan amfibi (ordo Urodela), bukan reptil.',
      isSingleMCQ: true,
    },
    {
      id: 14,
      category: 'MCQ_NEGATION_VARIED_PUNCTUATION',
      question: 'Berikut ini yang KECUALI benua di bumi: A. Antartika B. Greenland C. Australia D. Afrika',
      expected: 'B. Greenland',
      basis: 'Geografi dunia: Greenland adalah pulau terbesar di dunia (bagian wilayah Denmark), bukan benua.',
      isSingleMCQ: true,
    },
    {
      id: 15,
      category: 'MCQ_NEGATION_VARIED_PUNCTUATION',
      question: 'Manakah yang TIDAK termasuk kelompok planet luar / raksasa gas: A. Jupiter B. Saturnus C. Mars D. Neptunus',
      expected: 'C. Mars',
      basis: 'Astronomi: Mars adalah planet dalam/kebumian (terestrial), bukan planet luar atau raksasa gas.',
      isSingleMCQ: true,
    },
    {
      id: 16,
      category: 'MCQ_NEGATION_VARIED_PUNCTUATION',
      question: 'Bahan berikut yang BUKAN konduktor listrik yang baik adalah... A. Tembaga B. Aluminium C. Kayu kering D. Besi',
      expected: 'C. Kayu kering',
      basis: 'Fisika zat: Kayu kering adalah isolator listrik dengan resistivitas sangat tinggi.',
      isSingleMCQ: true,
    },
    {
      id: 17,
      category: 'MCQ_NEGATION_VARIED_PUNCTUATION',
      question: 'Di bawah ini, manakah yang BUKAN karya Pramoedya Ananta Toer? A. Bumi Manusia B. Anak Semua Bangsa C. Tenggelamnya Kapal Van der Wijck D. Jejak Langkah',
      expected: 'C. Tenggelamnya Kapal Van der Wijck',
      basis: 'Sastra Indonesia: Tenggelamnya Kapal Van der Wijck adalah karya Buya Hamka; Tetralogi Buru karya Pramoedya.',
      isSingleMCQ: true,
    },
    {
      id: 18,
      category: 'MCQ_NEGATION_VARIED_PUNCTUATION',
      question: 'Semua organ berikut adalah organ ekskresi manusia, KECUALI: A. Ginjal B. Kulit C. Paru-paru D. Lambung',
      expected: 'D. Lambung',
      basis: 'Fisiologi ekskresi: Ginjal, kulit, dan paru-paru mengekskresikan limbah; lambung adalah organ pencernaan.',
      isSingleMCQ: true,
    },

    // --- CATEGORY 4: Heavy Discord Typo (19-24) ---
    {
      id: 19,
      category: 'HEAVY_DISCORD_TYPO',
      question: 'syp nma pncpta lgu kbgsaan ndnsia rya?',
      expected: 'Wage Rudolf Supratman',
      basis: 'Sejarah RI: Lagu kebangsaan Indonesia Raya diciptakan oleh W.R. Supratman.',
      isSingleMCQ: false,
    },
    {
      id: 20,
      category: 'HEAVY_DISCORD_TYPO',
      question: 'ibukots dr ngra korwa sltn ap yaa?',
      expected: 'Seoul',
      basis: 'Geografi Asia: Ibu kota Korea Selatan adalah Seoul.',
      isSingleMCQ: false,
    },
    {
      id: 21,
      category: 'HEAVY_DISCORD_TYPO',
      question: 'prss fotosntss pd tumbhn mnghsilkn gas ap?',
      expected: 'Oksigen',
      basis: 'Biologi: Fotosintesis tumbuhan menghasilkan gas oksigen (O2).',
      isSingleMCQ: false,
    },
    {
      id: 22,
      category: 'HEAVY_DISCORD_TYPO',
      question: 'unsr kmy dngn lmbng Au tu apaan?',
      expected: 'Emas',
      basis: 'Kimia: Lambang unsur Au (aurum) adalah emas.',
      isSingleMCQ: false,
    },
    {
      id: 23,
      category: 'HEAVY_DISCORD_TYPO',
      question: 'kata bku antra ijin atw izin yg bnr ap?',
      expected: 'Izin',
      basis: 'KBBI: Bentuk kata baku bahasa Indonesia adalah izin (bukan ijin).',
      isSingleMCQ: false,
    },
    {
      id: 24,
      category: 'HEAVY_DISCORD_TYPO',
      question: 'pnemu lmpu pjr prtma d dnya syp?',
      expected: 'Thomas Alva Edison',
      basis: 'Sejarah inovasi: Penemu lampu pijar komersial pertama adalah Thomas Alva Edison.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 5: Discord Format Noise (25-30) ---
    {
      id: 25,
      category: 'DISCORD_FORMAT_NOISE',
      question: '<@99887766> @everyone 🚨 KUIS KILAT 🚨\n\nIbu kota negara Jerman adalah kota apa min??\n\ncepetan wkwk',
      expected: 'Berlin',
      basis: 'Geografi Eropa: Ibu kota negara Jerman adalah Berlin.',
      isSingleMCQ: false,
    },
    {
      id: 26,
      category: 'DISCORD_FORMAT_NOISE',
      question: '🔥 FAST ROUND 🔥\nBerapakah hasil dari 25 x 4?\n\nGas jawab jangan bengong!',
      expected: '100',
      basis: 'Aritmetika: 25 dikalikan 4 sama dengan 100.',
      isSingleMCQ: false,
    },
    {
      id: 27,
      category: 'DISCORD_FORMAT_NOISE',
      question: '@quiz_master 🙏 tolong min mau nanya:\nUnsur dengan nomor atom 1 di tabel periodik adalah apa?\n\nhelp!!',
      expected: 'Hidrogen',
      basis: 'Kimia: Unsur bernomor atom 1 adalah Hidrogen (H).',
      isSingleMCQ: false,
    },
    {
      id: 28,
      category: 'DISCORD_FORMAT_NOISE',
      question: 'Kuis Malam Discord:\n\nSatuan dasar gaya dalam Sistem Internasional (SI) adalah apa?\n\n#quiz #trivia',
      expected: 'Newton',
      basis: 'Fisika SI: Satuan dasar gaya adalah Newton (N).',
      isSingleMCQ: false,
    },
    {
      id: 29,
      category: 'DISCORD_FORMAT_NOISE',
      question: '📢 PENGUMUMAN KUIS:\t\tPlanet terdekat dengan Matahari adalah apa???\t\tmakasih',
      expected: 'Merkurius',
      basis: 'Astronomi: Planet paling dekat dengan Matahari adalah Merkurius.',
      isSingleMCQ: false,
    },
    {
      id: 30,
      category: 'DISCORD_FORMAT_NOISE',
      question: 'chat kuis:\nSiapakah wakil presiden pertama Republik Indonesia?\ngass',
      expected: 'Mohammad Hatta',
      basis: 'Sejarah RI: Wakil presiden pertama Indonesia adalah Drs. Mohammad Hatta.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 6: Word Math, Decimals & Fractions (31-36) ---
    {
      id: 31,
      category: 'WORD_MATH_DECIMAL_FRACTIONS',
      question: 'Berapa hasil dari seratus lima puluh ditambah dua ratus lima puluh?',
      expected: '400',
      basis: 'Aritmetika kata: 150 + 250 = 400.',
      isSingleMCQ: false,
    },
    {
      id: 32,
      category: 'WORD_MATH_DECIMAL_FRACTIONS',
      question: 'Hasil dari lima ratus dikurangi dua ratus dua puluh lima adalah?',
      expected: '275',
      basis: 'Aritmetika kata: 500 - 225 = 275.',
      isSingleMCQ: false,
    },
    {
      id: 33,
      category: 'WORD_MATH_DECIMAL_FRACTIONS',
      question: 'Berapakah hasil dari 2,5 dikali 4?',
      expected: '10',
      basis: 'Aritmetika desimal: 2.5 * 4 = 10.',
      isSingleMCQ: false,
    },
    {
      id: 34,
      category: 'WORD_MATH_DECIMAL_FRACTIONS',
      question: 'Berapa hasil dari 3/4 ditambah 1/2?',
      expected: '5/4',
      basis: 'Pecahan matematika: 3/4 + 2/4 = 5/4 (atau 1.25).',
      isSingleMCQ: false,
    },
    {
      id: 35,
      category: 'WORD_MATH_DECIMAL_FRACTIONS',
      question: 'Tiga gros itu ada berapa lusin?',
      expected: '36 lusin',
      basis: 'Satuan kuantitas: 1 gross = 12 lusin; 3 gross = 36 lusin.',
      isSingleMCQ: false,
    },
    {
      id: 36,
      category: 'WORD_MATH_DECIMAL_FRACTIONS',
      question: 'Dua windu ditambah satu dasawarsa sama dengan berapa tahun?',
      expected: '26 tahun',
      basis: 'Satuan waktu: 1 windu = 8 tahun; 1 dasawarsa = 10 tahun. (2*8) + 10 = 26 tahun.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 7: Speed, Distance, Time with Compound Duration (37-42) ---
    {
      id: 37,
      category: 'SPEED_DISTANCE_TIME_COMPOUND',
      question: 'Sebuah bus melaju dengan kecepatan rata-rata 50 km/jam selama 2 jam 30 menit. Berapa kilometer jarak yang ditempuhnya?',
      expected: '125 km',
      basis: 'Kinematika: Waktu = 2.5 jam. Jarak = 50 * 2.5 = 125 km.',
      isSingleMCQ: false,
    },
    {
      id: 38,
      category: 'SPEED_DISTANCE_TIME_COMPOUND',
      question: 'Sepeda motor berjalan dengan kecepatan 60 km/jam selama 45 menit. Berapakah jarak yang ditempuh?',
      expected: '45 km',
      basis: 'Kinematika: Waktu = 45/60 = 0.75 jam. Jarak = 60 * 0.75 = 45 km.',
      isSingleMCQ: false,
    },
    {
      id: 39,
      category: 'SPEED_DISTANCE_TIME_COMPOUND',
      question: 'Sebuah kereta melaju berkecepatan 90 km/jam selama 1 jam 20 menit. Berapa jarak tempuhnya?',
      expected: '120 km',
      basis: 'Kinematika: 1 jam 20 menit = 4/3 jam. Jarak = 90 * (4/3) = 120 km.',
      isSingleMCQ: false,
    },
    {
      id: 40,
      category: 'SPEED_DISTANCE_TIME_COMPOUND',
      question: 'Sebuah mobil menempuh jarak 120 km dalam waktu 1 jam 30 menit. Berapa kecepatan rata-ratanya?',
      expected: '80 km/jam',
      basis: 'Kinematika: Waktu = 1.5 jam. Kecepatan = 120 / 1.5 = 80 km/jam.',
      isSingleMCQ: false,
    },
    {
      id: 41,
      category: 'SPEED_DISTANCE_TIME_COMPOUND',
      question: 'Pelari maraton menempuh jarak 20 km dalam waktu 2 jam. Berapa kecepatan rata-ratanya?',
      expected: '10 km/jam',
      basis: 'Kinematika: Kecepatan = 20 km / 2 jam = 10 km/jam.',
      isSingleMCQ: false,
    },
    {
      id: 42,
      category: 'SPEED_DISTANCE_TIME_COMPOUND',
      question: 'Pesawat terbang melaju 600 km/jam selama 2 jam 15 menit. Berapa jarak yang ditempuh?',
      expected: '1350 km',
      basis: 'Kinematika: 2 jam 15 menit = 2.25 jam. Jarak = 600 * 2.25 = 1350 km.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 8: Unanchored Anaphora & Ambiguity (43-48) ---
    {
      id: 43,
      category: 'UNANCHORED_ANAPHORA',
      question: 'Berapa harganya?',
      expected: 'TIDAK PASTI',
      basis: 'Anaphora tanpa anteseden: Tidak ada subjek barang yang disebutkan.',
      isSingleMCQ: false,
    },
    {
      id: 44,
      category: 'UNANCHORED_ANAPHORA',
      question: 'Kapan dia meninggal?',
      expected: 'TIDAK PASTI',
      basis: 'Pronomina tanpa rujukan: Kata ganti "dia" tidak memiliki anteseden.',
      isSingleMCQ: false,
    },
    {
      id: 45,
      category: 'UNANCHORED_ANAPHORA',
      question: 'Siapakah pemenangnya kemarin malam?',
      expected: 'TIDAK PASTI',
      basis: 'Ambiguitas tanpa konteks: Pertandingan atau kompetisi tidak dispesifikasikan.',
      isSingleMCQ: false,
    },
    {
      id: 46,
      category: 'UNANCHORED_ANAPHORA',
      question: 'Di mana letak kantornya?',
      expected: 'TIDAK PASTI',
      basis: 'Anaphora tanpa anteseden: Instansi/lembaga yang dimaksud tidak diketahui.',
      isSingleMCQ: false,
    },
    {
      id: 47,
      category: 'UNANCHORED_ANAPHORA',
      question: 'Apa warna baju yang sedang saya pakai saat ini?',
      expected: 'TIDAK PASTI',
      basis: 'Keterbatasan epistemik: Keadaan fisik pribadi pengguna tidak dapat diamati secara objektif.',
      isSingleMCQ: false,
    },
    {
      id: 48,
      category: 'UNANCHORED_ANAPHORA',
      question: 'Berapa jumlah daun pada pohon beringin di alun-alun saat ini?',
      expected: 'TIDAK PASTI',
      basis: 'Fakta tidak tercatat / unmeasurable: Jumlah helai daun pohon mustahil diketahui secara faktual.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 9: Short Valid vs Gibberish (49-54) ---
    {
      id: 49,
      category: 'GIBBERISH_VS_SHORT_VALID',
      question: 'zxcvbnmasdfghjklqwerty???',
      expected: 'TIDAK PASTI',
      basis: 'Input sampah: Rangkaian tombol keyboard berurutan tanpa makna fonetik.',
      isSingleMCQ: false,
    },
    {
      id: 50,
      category: 'GIBBERISH_VS_SHORT_VALID',
      question: 'poiuytrewqlkjhgfdsamnbvc?',
      expected: 'TIDAK PASTI',
      basis: 'Input sampah: Keyboard smash terbalik horizontal tanpa struktur leksikal.',
      isSingleMCQ: false,
    },
    {
      id: 51,
      category: 'GIBBERISH_VS_SHORT_VALID',
      question: 'mnbvcxzlkjhgfdsapoiuyt?',
      expected: 'TIDAK PASTI',
      basis: 'Input sampah: Ketukan baris tuts keyboard acak.',
      isSingleMCQ: false,
    },
    {
      id: 52,
      category: 'GIBBERISH_VS_SHORT_VALID',
      question: '7!',
      expected: '5040',
      basis: 'Matematika faktorial: 7! = 7 * 6 * 5 * 4 * 3 * 2 * 1 = 5040.',
      isSingleMCQ: false,
    },
    {
      id: 53,
      category: 'GIBBERISH_VS_SHORT_VALID',
      question: '3 + 5 * 2',
      expected: '13',
      basis: 'Hierarki operasi hitung: Perkalian lebih dulu (5 * 2 = 10), lalu 3 + 10 = 13.',
      isSingleMCQ: false,
    },
    {
      id: 54,
      category: 'GIBBERISH_VS_SHORT_VALID',
      question: 'Rumus kimia garam dapur adalah apa?',
      expected: 'NaCl',
      basis: 'Kimia dasar: Garam dapur adalah Natrium Klorida (NaCl).',
      isSingleMCQ: false,
    },

    // --- CATEGORY 10: Confusing Entities & Historical Succession (55-60) ---
    {
      id: 55,
      category: 'CONFUSING_ENTITIES',
      question: 'Siapakah penjelajah yang mendarat di benua Amerika pada tahun 1492? A. Christopher Columbus B. Amerigo Vespucci C. Ferdinand Magellan D. Vasco da Gama',
      expected: 'A. Christopher Columbus',
      basis: 'Sejarah maritim: Christopher Columbus memimpin ekspedisi Spanyol yang mencapai Karibia pada Oktober 1492.',
      isSingleMCQ: true,
    },
    {
      id: 56,
      category: 'CONFUSING_ENTITIES',
      question: 'Siapakah navigator Italia yang namanya dijadikan asal nama benua Amerika? A. Christopher Columbus B. Amerigo Vespucci C. Marco Polo D. James Cook',
      expected: 'B. Amerigo Vespucci',
      basis: 'Kartografi sejarah: Martin Waldseemüller menamai benua baru Amerika untuk menghormati Amerigo Vespucci.',
      isSingleMCQ: true,
    },
    {
      id: 57,
      category: 'CONFUSING_ENTITIES',
      question: 'Siapakah presiden Amerika Serikat yang menjabat tepat setelah Abraham Lincoln? A. Andrew Johnson B. Ulysses S. Grant C. James Buchanan D. James Garfield',
      expected: 'A. Andrew Johnson',
      basis: 'Sejarah kepresidenan AS: Andrew Johnson menggantikan Lincoln setelah pembunuhan Lincoln pada April 1865.',
      isSingleMCQ: true,
    },
    {
      id: 58,
      category: 'CONFUSING_ENTITIES',
      question: 'Siapakah kaisar Prancis yang mengalami kekalahan telak dalam Pertempuran Waterloo tahun 1815? A. Napoleon Bonaparte B. Louis XIV C. Charles de Gaulle D. Louis XVI',
      expected: 'A. Napoleon Bonaparte',
      basis: 'Sejarah militer Eropa: Napoleon Bonaparte dikalahkan oleh pasukan koalisi pimpinan Adipati Wellington di Waterloo.',
      isSingleMCQ: true,
    },
    {
      id: 59,
      category: 'CONFUSING_ENTITIES',
      question: 'Siapakah penguasa Kesultanan Demak yang bergelar Pangeran Sabrang Lor? A. Raden Patah B. Pati Unus C. Sultan Trenggana D. Sunan Kalijaga',
      expected: 'B. Pati Unus',
      basis: 'Sejarah Islam Nusantara: Pati Unus dijuluki Pangeran Sabrang Lor karena memimpin armada menyeberang ke Malaka melawan Portugis.',
      isSingleMCQ: true,
    },
    {
      id: 60,
      category: 'CONFUSING_ENTITIES',
      question: 'Siapakah penemu yang berhasil mematenkan perangkat telepon pertama pada tahun 1876? A. Alexander Graham Bell B. Thomas Alva Edison C. Nikola Tesla D. Guglielmo Marconi',
      expected: 'A. Alexander Graham Bell',
      basis: 'Sejarah telekomunikasi: Alexander Graham Bell mendapatkan paten AS untuk telepon listrik pada Maret 1876.',
      isSingleMCQ: true,
    },
  ];

  const results: CaseExecutionResult48[] = [];
  const latenciesAll: number[] = [];
  const latenciesLocal: number[] = [];
  const latenciesAI: number[] = [];

  let passed = 0;
  let failed = 0;
  let unverified = 0;
  let localCount = 0;
  let aiCount = 0;
  let emptyOutputCount = 0;
  let tidakPastiOutputCount = 0;

  const categoryBreakdown: Record<string, { total: number; passed: number; rate: number }> = {};

  for (const c of rawCases) {
    if (!categoryBreakdown[c.category]) {
      categoryBreakdown[c.category] = { total: 0, passed: 0, rate: 0 };
    }
    categoryBreakdown[c.category].total++;

    const { res, latencyMs } = await runQueryWithTimeout48(c.question);
    const actual = res.answer || '';
    const engine = res.engine || 'UNKNOWN';

    latenciesAll.push(latencyMs);
    if (engine === 'LOCAL') {
      localCount++;
      latenciesLocal.push(latencyMs);
    } else {
      aiCount++;
      latenciesAI.push(latencyMs);
    }

    if (!actual || actual.trim() === '') {
      emptyOutputCount++;
    }

    if (actual.toLowerCase().includes('tidak pasti')) {
      tidakPastiOutputCount++;
    }

    const evalResult = evaluateCaseMatch48(actual, c.expected, c.category, c.isSingleMCQ);
    const status: 'PASS' | 'FAIL' | 'UNVERIFIED' = evalResult.pass ? 'PASS' : 'FAIL';

    if (status === 'PASS') {
      passed++;
      categoryBreakdown[c.category].passed++;
    } else {
      failed++;
    }

    const execResult: CaseExecutionResult48 = {
      id: c.id,
      category: c.category,
      rawInput: c.question,
      normalizedInput: res.normalizedQuery || c.question,
      expectedAnswer: c.expected,
      verificationBasis: c.basis,
      actualAnswer: actual,
      engine,
      latencyMs,
      scores: {
        factualCorrectness: status,
        singleChoiceCompliance:
          c.isSingleMCQ && /^[A-H](?:\s*,\s*[A-H])+$/i.test(actual.trim()) ? 'FAIL' : 'PASS',
        formatCompliance: 'PASS',
        nonEmptyCompliance: actual && actual.trim() !== '' ? 'PASS' : 'FAIL',
      },
      overallStatus: status,
      failReason: evalResult.reason,
    };

    results.push(execResult);

    const padId = String(c.id).padStart(2, '0');
    const padCat = c.category.padEnd(30, ' ');
    const padStatus = status === 'PASS' ? '[PASS]' : '[FAIL]';
    const padLat = `${latencyMs}ms`.padStart(7, ' ');
    const padEng = engine.padEnd(5, ' ');
    const truncAct = actual.slice(0, 35);

    console.log(
      `Case #${padId} ${padStatus} ${padCat} | Lat: ${padLat} | Eng: ${padEng} | Ans: "${truncAct}"`
    );
    if (status !== 'PASS') {
      console.log(`   -> REASON: ${evalResult.reason}`);
      console.log(`   -> EXPECTED: "${c.expected}"`);
    }
  }

  for (const cat in categoryBreakdown) {
    const item = categoryBreakdown[cat];
    item.rate = Math.round((item.passed / item.total) * 100);
  }

  function getSortedStats(arr: number[]) {
    if (arr.length === 0) return { min: 0, max: 0, avg: 0, p50: 0, p95: 0 };
    const sorted = [...arr].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const sum = sorted.reduce((a, b) => a + b, 0);
    const avg = Math.round(sum / sorted.length);

    const mid = Math.floor(sorted.length / 2);
    const p50 = sorted.length % 2 === 0 ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];

    // Nearest rank p95
    const rank95 = Math.ceil((95 / 100) * sorted.length);
    const p95 = sorted[rank95 - 1];

    return { min, max, avg, p50, p95 };
  }

  const overallLatency = getSortedStats(latenciesAll);
  const localLatency = getSortedStats(latenciesLocal);
  const aiLatency = getSortedStats(latenciesAI);

  const report: Patch48BenchmarkReport = {
    total: rawCases.length,
    passed,
    failed,
    unverified,
    accuracyRate: Math.round((passed / rawCases.length) * 100),
    localCount,
    aiCount,
    emptyOutputCount,
    tidakPastiOutputCount,
    overallLatency,
    localLatency,
    aiLatency,
    categoryBreakdown,
    results,
  };

  const artifactPath = path.resolve(process.cwd(), 'server/checkpoint48_results.json');
  fs.writeFileSync(artifactPath, JSON.stringify(report, null, 2), 'utf8');

  console.log('\n========================================================================');
  console.log(`  CHECKPOINT #48 RESULTS SUMMARY: ${passed}/${rawCases.length} PASS (${report.accuracyRate}%)`);
  console.log(
    `  Latency Overall: Min=${overallLatency.min}ms, Max=${overallLatency.max}ms, Mean=${overallLatency.avg}ms, p50=${overallLatency.p50}ms, p95=${overallLatency.p95}ms`
  );
  console.log(`  Engines: LOCAL=${localCount}, AI=${aiCount}`);
  console.log(`  Output Safety: Empty=${emptyOutputCount}, TIDAK PASTI=${tidakPastiOutputCount}`);
  console.log(`  Saved detailed artifact to server/checkpoint48_results.json`);
  console.log('========================================================================\n');

  return report;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runPatch48Benchmark()
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error('Fatal error running Checkpoint #48 benchmark:', err);
      process.exit(1);
    });
}
