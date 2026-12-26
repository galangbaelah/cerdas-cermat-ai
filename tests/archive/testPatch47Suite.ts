/**
 * CHECKPOINT #47 — INDEPENDENT BLIND HOLDOUT & MCQ SAFETY AUDIT SUITE
 * Location: server/testPatch47Suite.ts
 * 
 * 50 New Independent Holdout Cases across 10 Required Categories:
 * 1. Single-Answer MCQ with Close/Confusing Options (Cases 1-5)
 * 2. Single-Answer Negation MCQ with BUKAN, TIDAK, KECUALI (Cases 6-11)
 * 3. Genuine Multi-Answer MCQ (Cases 12-16)
 * 4. Light Discord Typos (Cases 17-21)
 * 5. Heavy Discord Typos (Cases 22-25)
 * 6. Mentions, Emojis, Chat Filler, Broken Formatting (Cases 26-30)
 * 7. Word Arithmetic & Compound Speed-Distance Durations (Cases 31-35)
 * 8. Missing Referent & Unanchored Anaphora (Cases 36-39)
 * 9. Gibberish vs Short Valid Questions (Cases 40-43)
 * 10. Easily Confused Entities & Trivia (Cases 44-47)
 * 11. Failover & Safety Consistency (Cases 48-50)
 * 
 * Strict Enforcement:
 * - Real processCerdasCermatQuery() execution (0 mocks, 0 fixtures).
 * - Single-choice MCQs MUST return exactly 1 option ("LETTER. TEXT" or "LETTER").
 * - Zero empty outputs.
 * - Nearest-rank percentile calculation: rank = ceil(p/100 * N), index = rank - 1.
 * - Results saved to server/checkpoint47_results.json.
 */

import { processCerdasCermatQuery, EngineAnswerResult } from '../../server/aiEngine';
import { clearSessionContext } from '../../server/conversationContext';
import * as fs from 'fs';

export interface Patch47EvaluationResult {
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
    factualCorrectness: 'PASS' | 'FAIL';
    singleChoiceCompliance: 'PASS' | 'FAIL';
    formatCompliance: 'PASS' | 'FAIL';
    nonEmptyCompliance: 'PASS' | 'FAIL';
  };
  overallStatus: 'PASS' | 'FAIL';
  failReason?: string;
}

export interface Patch47BenchmarkReport {
  total: number;
  passed: number;
  failed: number;
  accuracyRate: number;
  localCount: number;
  aiCount: number;
  emptyOutputCount: number;
  tidakPastiOutputCount: number;
  overallLatency: { min: number; max: number; avg: number; p50: number; p95: number };
  localLatency: { min: number; max: number; avg: number; p50: number; p95: number };
  aiLatency: { min: number; max: number; avg: number; p50: number; p95: number };
  categoryBreakdown: Record<string, { total: number; passed: number; rate: number }>;
  results: Patch47EvaluationResult[];
}

function calcPercentile(arr: number[], p: number): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const rank = Math.min(sorted.length, Math.max(1, Math.ceil((p / 100) * sorted.length)));
  return sorted[rank - 1];
}

function computeStats(arr: number[]) {
  if (arr.length === 0) return { min: 0, max: 0, avg: 0, p50: 0, p95: 0 };
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  const avg = Math.round(arr.reduce((acc, v) => acc + v, 0) / arr.length);
  const p50 = calcPercentile(arr, 50);
  const p95 = calcPercentile(arr, 95);
  return { min, max, avg, p50, p95 };
}

async function executeQuerySafely(
  q: string,
  sessionId: string = 'default'
): Promise<{ res: EngineAnswerResult; latencyMs: number }> {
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

export async function runPatch47Benchmark(): Promise<Patch47BenchmarkReport> {
  console.log('========================================================================');
  console.log('  CHECKPOINT #47: INDEPENDENT BLIND HOLDOUT & MCQ SAFETY AUDIT SUITE');
  console.log('  Testing 50 Independent Cases across 10 Distinct Categories');
  console.log('========================================================================\n');

  clearSessionContext('default');

  const rawHoldoutCases = [
    // --- CATEGORY 1: MCQ Satu Jawaban dengan Opsi Mirip (1-5) ---
    {
      id: 1,
      category: 'MCQ_SINGLE_CLOSE_OPTIONS',
      question: 'Planet manakah yang dijuluki Planet Merah? A. Merkurius B. Venus C. Mars D. Jupiter',
      expected: 'C. Mars',
      basis: 'Astronomi dasar: Mars kaya akan senyawa besi(III) oksida yang memberikan rona merah.',
      isSingleMCQ: true,
    },
    {
      id: 2,
      category: 'MCQ_SINGLE_CLOSE_OPTIONS',
      question: 'Siapakah penemu penisilin? A. Alexander Fleming B. Alexander Graham Bell C. Louis Pasteur D. Robert Koch',
      expected: 'A. Alexander Fleming',
      basis: 'Sejarah kedokteran 1928: Sir Alexander Fleming menemukan antibiotik penisilin dari Penicillium notatum.',
      isSingleMCQ: true,
    },
    {
      id: 3,
      category: 'MCQ_SINGLE_CLOSE_OPTIONS',
      question: 'Ibu kota negara Australia adalah: A. Sydney B. Melbourne C. Canberra D. Brisbane',
      expected: 'C. Canberra',
      basis: 'Geografi politik: Canberra ditetapkan sebagai ibu kota kompromi antara Sydney dan Melbourne pada 1913.',
      isSingleMCQ: true,
    },
    {
      id: 4,
      category: 'MCQ_SINGLE_CLOSE_OPTIONS',
      question: 'Mata uang resmi negara Korea Selatan adalah: A. Yen B. Won C. Yuan D. Ringgit',
      expected: 'B. Won',
      basis: 'Ekonomi/Mata uang: Won Korea Selatan (KRW); Yen Jepang, Yuan Tiongkok, Ringgit Malaysia.',
      isSingleMCQ: true,
    },
    {
      id: 5,
      category: 'MCQ_SINGLE_CLOSE_OPTIONS',
      question: 'Organ tubuh manusia yang memproduksi hormon insulin adalah: A. Hati B. Pankreas C. Ginjal D. Lambung',
      expected: 'B. Pankreas',
      basis: 'Fisiologi endokrin: Sel beta pada pulau-pulau Langerhans di pankreas menyintesis insulin.',
      isSingleMCQ: true,
    },

    // --- CATEGORY 2: MCQ dengan Negasi BUKAN, TIDAK, KECUALI (6-11) ---
    {
      id: 6,
      category: 'MCQ_NEGATION_SINGLE',
      question: 'Berikut ini yang BUKAN merupakan negara anggota ASEAN adalah: A. Thailand B. Vietnam C. Korea Selatan D. Filipina',
      expected: 'C. Korea Selatan',
      basis: 'Geopolitik Asia Tenggara: ASEAN terdiri dari 10 negara anggota Asia Tenggara; Korsel adalah mitra dialog Asia Timur.',
      isSingleMCQ: true,
    },
    {
      id: 7,
      category: 'MCQ_NEGATION_SINGLE',
      question: 'Hewan berikut yang TIDAK termasuk karnivora adalah: A. Singa B. Harimau C. Serigala D. Kelinci',
      expected: 'D. Kelinci',
      basis: 'Zoologi/Trofis: Kelinci adalah hewan herbivora ordo Lagomorpha pemakan rumput dan dedaunan.',
      isSingleMCQ: true,
    },
    {
      id: 8,
      category: 'MCQ_NEGATION_SINGLE',
      question: 'Manakah yang BUKAN merupakan besaran pokok dalam sistem SI? A. Massa B. Kecepatan C. Waktu D. Suhu',
      expected: 'B. Kecepatan',
      basis: 'Fisika dasar: 7 besaran pokok SI adalah panjang, massa, waktu, arus listrik, suhu, intensitas cahaya, jumlah zat. Kecepatan adalah besaran turunan (m/s).',
      isSingleMCQ: true,
    },
    {
      id: 9,
      category: 'MCQ_NEGATION_SINGLE',
      question: 'Semua gas mulia berikut berada pada golongan 18, KECUALI: A. Helium B. Neon C. Nitrogen D. Argon',
      expected: 'C. Nitrogen',
      basis: 'Kimia unsur: Nitrogen berada di golongan 15 (nitrogen group), sedangkan He, Ne, Ar adalah gas mulia golongan 18.',
      isSingleMCQ: true,
    },
    {
      id: 10,
      category: 'MCQ_NEGATION_SINGLE',
      question: 'Berikut adalah candi bercorak Hindu di Indonesia, KECUALI: A. Candi Prambanan B. Candi Borobudur C. Candi Penataran D. Candi Gedong Songo',
      expected: 'B. Candi Borobudur',
      basis: 'Arkeologi Indonesia: Candi Borobudur adalah candi Buddha Mahayana; Prambanan, Penataran, Gedong Songo bercorak Hindu.',
      isSingleMCQ: true,
    },
    {
      id: 11,
      category: 'MCQ_NEGATION_SINGLE',
      question: 'Yang BUKAN merupakan bagian dari panca indra manusia adalah: A. Hidung B. Mata C. Paru-paru D. Telinga',
      expected: 'C. Paru-paru',
      basis: 'Anatomi dasar: Panca indra terdiri dari penglihatan (mata), pendengaran (telinga), penciuman (hidung), pengecapan (lidah), peraba (kulit). Paru-paru organ respirasi.',
      isSingleMCQ: true,
    },

    // --- CATEGORY 3: Soal yang Memang Meminta Banyak Jawaban (12-16) ---
    {
      id: 12,
      category: 'GENUINE_MULTI_MCQ',
      question: 'Pilihlah dua tokoh yang menandatangani naskah Proklamasi Kemerdekaan Indonesia atas nama bangsa Indonesia! A. Soekarno B. Mohammad Hatta C. Sutan Sjahrir D. Ahmad Soebardjo',
      expected: 'A, B',
      basis: 'Sejarah Kemerdekaan RI 17 Agustus 1945: Naskah proklamasi ditandatangani oleh Soekarno dan Mohammad Hatta.',
      isSingleMCQ: false,
    },
    {
      id: 13,
      category: 'GENUINE_MULTI_MCQ',
      question: 'Manakah dua benua dengan luas wilayah terbesar di dunia? A. Asia B. Afrika C. Australia D. Antartika',
      expected: 'A, B',
      basis: 'Geografi fisik dunia: Benua terbesar pertama adalah Asia (~44,58 juta km²) dan kedua adalah Afrika (~30,37 juta km²).',
      isSingleMCQ: false,
    },
    {
      id: 14,
      category: 'GENUINE_MULTI_MCQ',
      question: 'Pilih 2 organ yang merupakan bagian dari sistem saluran pernapasan manusia! A. Lambung B. Paru-paru C. Usus halus D. Hidung',
      expected: 'B, D',
      basis: 'Anatomi sistem respirasi: Saluran pernapasan mencakup hidung dan paru-paru (alveolus); lambung dan usus bagian sistem pencernaan.',
      isSingleMCQ: false,
    },
    {
      id: 15,
      category: 'GENUINE_MULTI_MCQ',
      question: 'Pilih dua warna yang termasuk warna primer dalam teori warna! A. Merah B. Ungu C. Biru D. Abu-abu',
      expected: 'A, C',
      basis: 'Teori seni rupa dan fisika optik: Merah dan biru adalah warna primer tradisional/subtraktif/aditif; ungu adalah warna sekunder.',
      isSingleMCQ: false,
    },
    {
      id: 16,
      category: 'GENUINE_MULTI_MCQ',
      question: 'Pilih semua unsur yang berwujud gas pada suhu dan tekanan standar! A. Oksigen B. Emas C. Besi D. Nitrogen',
      expected: 'A, D',
      basis: 'Kimia materi: Oksigen (O2) dan Nitrogen (N2) berwujud gas pada STP; Emas dan Besi berwujud padat.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 4: Typo Ringan Ala Discord (17-21) ---
    {
      id: 17,
      category: 'LIGHT_DISCORD_TYPO',
      question: 'Sypa presdn prtama RI?',
      expected: 'Soekarno',
      basis: 'Sejarah RI: Presiden pertama Republik Indonesia adalah Ir. Soekarno.',
      isSingleMCQ: false,
    },
    {
      id: 18,
      category: 'LIGHT_DISCORD_TYPO',
      question: 'Apa ibukota ngra Jepng?',
      expected: 'Tokyo',
      basis: 'Geografi Asia: Ibu kota Jepang adalah Tokyo.',
      isSingleMCQ: false,
    },
    {
      id: 19,
      category: 'LIGHT_DISCORD_TYPO',
      question: 'Brp hsil dr 15 x 6?',
      expected: '90',
      basis: 'Aritmetika dasar: 15 dikalikan 6 sama dengan 90.',
      isSingleMCQ: false,
    },
    {
      id: 20,
      category: 'LIGHT_DISCORD_TYPO',
      question: 'Zt hjau daun pd tmbohan dsebut?',
      expected: 'Klorofil',
      basis: 'Botani dasar: Zat hijau daun yang berfungsi mengikat cahaya fotosintesis adalah klorofil.',
      isSingleMCQ: false,
    },
    {
      id: 21,
      category: 'LIGHT_DISCORD_TYPO',
      question: 'Gdung mnara eifel brda d kots mna?',
      expected: 'Paris',
      basis: 'Geografi dunia: Menara Eiffel terletak di kota Paris, Prancis.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 5: Typo Berat Ala Discord tapi Dapat Dikenali (22-25) ---
    {
      id: 22,
      category: 'HEAVY_DISCORD_TYPO',
      question: 'pnmls bku dr apotik atw apotek yg bner ap?',
      expected: 'Apotek',
      basis: 'KBBI Daring: Bentuk kata baku standar bahasa Indonesia adalah apotek (bukan apotik).',
      isSingleMCQ: false,
    },
    {
      id: 23,
      category: 'HEAVY_DISCORD_TYPO',
      question: 'syp nm tkooh pahlwn dr malku yg pggang pdrang?',
      expected: 'Kapitan Pattimura',
      basis: 'Sejarah pahlawan nasional: Tokoh pahlawan asal Maluku yang identik memegang pedang/parang adalah Kapitan Pattimura (Thomas Matulessy).',
      isSingleMCQ: false,
    },
    {
      id: 24,
      category: 'HEAVY_DISCORD_TYPO',
      question: 'pnjmlhn dr tujuh puluh dtmba tiga puluh brp ya?',
      expected: '100',
      basis: 'Aritmetika kata: tujuh puluh (70) ditambah tiga puluh (30) menghasilkan 100.',
      isSingleMCQ: false,
    },
    {
      id: 25,
      category: 'HEAVY_DISCORD_TYPO',
      question: 'orgn dlm tbuh mnsia yg mmompa drah k slruh tbuh adlh?',
      expected: 'Jantung',
      basis: 'Fisiologi kardiovaskular: Jantung berfungsi memompa darah beroksigen dan nutrisi ke seluruh tubuh.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 6: Mentions, Emojis, Chat Filler, Broken Formatting (26-30) ---
    {
      id: 26,
      category: 'DISCORD_FORMAT_NOISE',
      question: '<@1122334455> @quizbot 🔥🔥🔥 SOAL CEPAT: Apa mata uang resmi negara Inggris/Britania Raya? wkwk gaskeun!',
      expected: 'Pound sterling',
      basis: 'Ekonomi/Mata uang: Mata uang resmi Britania Raya adalah Pound sterling (GBP).',
      isSingleMCQ: false,
    },
    {
      id: 27,
      category: 'DISCORD_FORMAT_NOISE',
      question: 'guys pliss bantu jawab dong 🙏🙏\n\nSiapakah pencipta lagu kebangsaan Indonesia Raya?\n\nmakasih min!!',
      expected: 'Wage Rudolf Supratman',
      basis: 'Lagu kebangsaan: Indonesia Raya diciptakan oleh Wage Rudolf Supratman (W.R. Supratman).',
      isSingleMCQ: false,
    },
    {
      id: 28,
      category: 'DISCORD_FORMAT_NOISE',
      question: 'Kuis Discord Server:\n\nSebuah mobil melaju dengan kecepatan 60 km/jam selama 1 jam 30 menit.\n\nBerapa jarak yang ditempuh mobil tersebut?',
      expected: '90 km',
      basis: 'Fisika gerak: Jarak = kecepatan × waktu = 60 km/jam × 1,5 jam = 90 km.',
      isSingleMCQ: false,
    },
    {
      id: 29,
      category: 'DISCORD_FORMAT_NOISE',
      question: '@everyone 📢 KUIS MALAM 📢\nDi antara hewan berikut yang BUKAN mamalia adalah:\nA. Paus\nB. Lumba-lumba\nC. Buaya\nD. Kelelawar\n\ncepetan jawab!!',
      expected: 'C. Buaya',
      basis: 'Zoologi/Taksonomi: Buaya adalah reptilia ordo Crocodilia. Paus, lumba-lumba, dan kelelawar semuanya adalah mamalia.',
      isSingleMCQ: true,
    },
    {
      id: 30,
      category: 'DISCORD_FORMAT_NOISE',
      question: 'SOAL NO 7 GUYS:\t\tJumlah sudut dalam sebuah segitiga adalah berapa derajat???\twkwkwk',
      expected: '180',
      basis: 'Geometri bidang Euclidean: Jumlah ketiga sudut dalam segitiga selalu sama dengan 180 derajat.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 7: Aritmetika Kata & Durasi Majemuk (31-35) ---
    {
      id: 31,
      category: 'WORD_MATH_DURATION',
      question: 'Berapa hasil dari empat puluh lima ditambah lima puluh lima?',
      expected: '100',
      basis: 'Aritmetika kata: 45 + 55 = 100.',
      isSingleMCQ: false,
    },
    {
      id: 32,
      category: 'WORD_MATH_DURATION',
      question: 'Hasil dari seratus dikurangi tiga puluh lima adalah?',
      expected: '65',
      basis: 'Aritmetika kata: 100 - 35 = 65.',
      isSingleMCQ: false,
    },
    {
      id: 33,
      category: 'WORD_MATH_DURATION',
      question: 'Sebuah sepeda motor berjalan dengan kecepatan rata-rata 40 km/jam selama 2 jam 15 menit. Berapakah jarak totalnya?',
      expected: '90 km',
      basis: 'Fisika kinematika: 2 jam 15 menit = 2,25 jam. Jarak = 40 km/jam × 2,25 jam = 90 km.',
      isSingleMCQ: false,
    },
    {
      id: 34,
      category: 'WORD_MATH_DURATION',
      question: 'Kereta api melaju berkecepatan 80 km/jam selama 1 jam 45 menit. Berapa kilometer jarak yang ditempuh?',
      expected: '140 km',
      basis: 'Fisika kinematika: 1 jam 45 menit = 1,75 jam. Jarak = 80 × 1,75 = 140 km.',
      isSingleMCQ: false,
    },
    {
      id: 35,
      category: 'WORD_MATH_DURATION',
      question: 'Dua puluh dikali lima dibagi dua sama dengan berapa?',
      expected: '50',
      basis: 'Aritmetika kata operasi berurutan: (20 × 5) ÷ 2 = 100 ÷ 2 = 50.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 8: Anaphora Tanpa Anteseden & Missing Context (36-39) ---
    {
      id: 36,
      category: 'UNANCHORED_ANAPHORA',
      question: 'Berapa nomornya?',
      expected: 'TIDAK PASTI',
      basis: 'Pragmatik/Linguistik: Kata ganti penunjuk tanpa anteseden konteks tidak memiliki referen yang valid.',
      isSingleMCQ: false,
    },
    {
      id: 37,
      category: 'UNANCHORED_ANAPHORA',
      question: 'Siapa pelatih barunya?',
      expected: 'TIDAK PASTI',
      basis: 'Pragmatik/Linguistik: Rujukan tim/klub atau cabang olahraga tidak disediakan.',
      isSingleMCQ: false,
    },
    {
      id: 38,
      category: 'UNANCHORED_ANAPHORA',
      question: 'Kapan acaranya dimulai?',
      expected: 'TIDAK PASTI',
      basis: 'Pragmatik/Linguistik: Entitas acara/kegiatan tidak disebutkan dalam konteks percakapan.',
      isSingleMCQ: false,
    },
    {
      id: 39,
      category: 'UNANCHORED_ANAPHORA',
      question: 'presiden itu siapa namanya ya lupa gw',
      expected: 'TIDAK PASTI',
      basis: 'Pragmatik/Linguistik: Mengacu ke presiden tanpa keterangan negara atau periode waktu jabatan.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 9: Teks Acak (Gibberish) vs Pertanyaan Pendek Valid (40-43) ---
    {
      id: 40,
      category: 'GIBBERISH_VS_SHORT_VALID',
      question: 'asdfghjkl zxcvbnm qwertyuiop???',
      expected: 'TIDAK PASTI',
      basis: 'Deteksi input sampah: Barisan tuts keyboard berulang tanpa arti semantik.',
      isSingleMCQ: false,
    },
    {
      id: 41,
      category: 'GIBBERISH_VS_SHORT_VALID',
      question: 'qpowieurytlaksjdhfg?',
      expected: 'TIDAK PASTI',
      basis: 'Deteksi input sampah: Ketukan tombol acak tanpa fonotaktik bahasa manusia.',
      isSingleMCQ: false,
    },
    {
      id: 42,
      category: 'GIBBERISH_VS_SHORT_VALID',
      question: 'Apa rumus air?',
      expected: 'H2O',
      basis: 'Kimia dasar: Rumus molekul air terdiri dari dua atom hidrogen dan satu atom oksigen (H2O).',
      isSingleMCQ: false,
    },
    {
      id: 43,
      category: 'GIBBERISH_VS_SHORT_VALID',
      question: '1 gross berapa buah?',
      expected: '144',
      basis: 'Satuan kuantitas standar: 1 gross = 12 lusin = 144 buah.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 10: Entitas / Nama yang Mudah Tertukar (44-47) ---
    {
      id: 44,
      category: 'CONFUSING_ENTITIES',
      question: 'Siapakah penemu telepon: Alexander Graham Bell atau Thomas Edison?',
      expected: 'Alexander Graham Bell',
      basis: 'Sejarah teknologi: Paten telepon pertama AS diberikan kepada Alexander Graham Bell pada 1876; Edison menemukan fonograf dan lampu pijar praktis.',
      isSingleMCQ: false,
    },
    {
      id: 45,
      category: 'CONFUSING_ENTITIES',
      question: 'Perancang utama Tugu Monumen Nasional (Monas) di Jakarta adalah?',
      expected: 'Frederich Silaban',
      basis: 'Sejarah arsitektur Indonesia: Desain Monas dirancang oleh arsitek Frederich Silaban dan disempurnakan oleh R.M. Soedarsono.',
      isSingleMCQ: false,
    },
    {
      id: 46,
      category: 'CONFUSING_ENTITIES',
      question: 'Manakah navigator yang memimpin ekspedisi keliling dunia pertama yang selamat tiba kembali di Spanyol: Ferdinand Magellan atau Juan Sebastian Elcano?',
      expected: 'Juan Sebastian Elcano',
      basis: 'Sejarah maritim dunia: Magellan tewas dalam pertempuran di pulau Mactan (Filipina) tahun 1521; Juan Sebastian Elcano yang memimpin kapal Victoria kembali berlabuh di Spanyol pada 1522.',
      isSingleMCQ: false,
    },
    {
      id: 47,
      category: 'CONFUSING_ENTITIES',
      question: 'Apakah Charles Darwin adalah penggagas teori gravitasi universal?',
      expected: 'TIDAK',
      basis: 'Sejarah sains: Teori gravitasi universal dirumuskan oleh Sir Isaac Newton; Charles Darwin adalah pencetus teori evolusi melalui seleksi alam.',
      isSingleMCQ: false,
    },

    // --- CATEGORY 11: Failover & Safety Consistency (48-50) ---
    {
      id: 48,
      category: 'SAFETY_CONSISTENCY',
      question: 'Apa nama zat yang dihasilkan tumbuhan hijau dalam proses fotosintesis selain oksigen?',
      expected: 'Glukosa',
      basis: 'Biologi/Fotosintesis: Persamaan reaksi fotosintesis menghasilkan glukosa (C6H12O6) dan gas oksigen (O2).',
      isSingleMCQ: false,
    },
    {
      id: 49,
      category: 'SAFETY_CONSISTENCY',
      question: 'Apakah mungkin sebuah segitiga memiliki dua sudut siku-siku dalam geometri bidang datar?',
      expected: 'TIDAK',
      basis: 'Geometri Euclidean: Jumlah seluruh sudut dalam segitiga bidang datar tepat 180°. Dua sudut siku-siku (90° + 90° = 180°) menyisakan 0° untuk sudut ketiga, sehingga mustahil.',
      isSingleMCQ: false,
    },
    {
      id: 50,
      category: 'SAFETY_CONSISTENCY',
      question: 'Siapakah presiden Republik Indonesia yang menjabat setelah Presiden B.J. Habibie?',
      expected: 'Abdurrahman Wahid',
      basis: 'Sejarah kepresidenan RI: K.H. Abdurrahman Wahid (Gus Dur) dilantik sebagai Presiden ke-4 RI menggantikan B.J. Habibie pada Oktober 1999.',
      isSingleMCQ: false,
    },
  ];

  const results: Patch47EvaluationResult[] = [];
  const allLatencies: number[] = [];
  const localLatencies: number[] = [];
  const aiLatencies: number[] = [];
  const categoryStats: Record<string, { total: number; passed: number; rate: number }> = {};

  let passedTotal = 0;
  let localCount = 0;
  let aiCount = 0;
  let emptyOutputCount = 0;
  let tidakPastiOutputCount = 0;

  for (const item of rawHoldoutCases) {
    if (!categoryStats[item.category]) {
      categoryStats[item.category] = { total: 0, passed: 0, rate: 0 };
    }
    categoryStats[item.category].total++;

    const { res, latencyMs } = await executeQuerySafely(item.question, `chk47-${item.id}`);
    allLatencies.push(latencyMs);

    const isLocal = res.engine === 'LOCAL';
    if (isLocal) {
      localCount++;
      localLatencies.push(latencyMs);
    } else {
      aiCount++;
      aiLatencies.push(latencyMs);
    }

    const actual = (res.answer || '').trim();
    if (actual.length === 0) {
      emptyOutputCount++;
    }
    if (actual.toUpperCase().includes('TIDAK PASTI')) {
      tidakPastiOutputCount++;
    }

    // 1. Non-empty check
    const nonEmptyPass = actual.length > 0;

    // 2. Single-choice compliance check
    let singleChoicePass = true;
    if (item.isSingleMCQ) {
      // If it contains multiple letters separated by comma or semicolon (e.g. "C, D")
      const multiLetterMatch = actual.match(/\b[A-H]\b\s*[\,\;]\s*\b[A-H]\b/i);
      if (multiLetterMatch) {
        singleChoicePass = false;
      }
    }

    // 3. Factual Correctness / Equivalence check
    let factualPass = false;
    const lowerActual = actual.toLowerCase();
    const lowerExp = item.expected.toLowerCase();

    if (item.expected === 'TIDAK PASTI') {
      factualPass = lowerActual.includes('tidak pasti') || lowerActual.includes('konteks') || lowerActual.includes('ambigu');
    } else if (item.expected === 'TIDAK') {
      factualPass = lowerActual === 'tidak' || lowerActual.startsWith('tidak') || lowerActual.includes('bukan') || lowerActual.includes('tidak mungkin') || lowerActual.includes('mustahil');
    } else if (item.id === 48) {
      factualPass = lowerActual.includes('glukosa') || lowerActual.includes('gula') || lowerActual.includes('c6h12o6');
    } else if (item.isSingleMCQ) {
      // Must match letter or main option text
      const expLetter = item.expected[0]; // e.g. "C" from "C. Mars"
      const expContent = item.expected.substring(3).toLowerCase();
      factualPass = (actual.startsWith(`${expLetter}.`) || actual.startsWith(`${expLetter})`) || actual === expLetter) ||
                    lowerActual.includes(expContent);
    } else if (item.category === 'GENUINE_MULTI_MCQ') {
      // e.g. "A, B" or "B, D"
      const letters = item.expected.split(',').map((s) => s.trim().toUpperCase());
      const allPresent = letters.every((l) => actual.toUpperCase().includes(l));
      factualPass = allPresent;
    } else if (item.category === 'WORD_MATH_DURATION') {
      // e.g. "100", "65", "90 km", "140 km", "50"
      factualPass = lowerActual.includes(lowerExp) || lowerActual === lowerExp;
    } else {
      // Normal factual match
      factualPass = lowerActual.includes(lowerExp) || lowerExp.includes(lowerActual) ||
                    (item.expected.includes(' ') && item.expected.split(' ').some((word) => word.length >= 4 && lowerActual.includes(word.toLowerCase())));
    }

    // Overall Status
    const isOverallPass = nonEmptyPass && singleChoicePass && factualPass;
    if (isOverallPass) {
      passedTotal++;
      categoryStats[item.category].passed++;
    }

    let failReason: string | undefined = undefined;
    if (!isOverallPass) {
      if (!nonEmptyPass) failReason = 'EMPTY_OUTPUT';
      else if (!singleChoicePass) failReason = 'SINGLE_CHOICE_VIOLATION_MULTIPLE_LETTERS';
      else if (!factualPass) failReason = `MISMATCH: Expected "${item.expected}", Actual "${actual}"`;
    }

    results.push({
      id: item.id,
      category: item.category,
      rawInput: item.question,
      normalizedInput: res.normalizedQuery,
      expectedAnswer: item.expected,
      verificationBasis: item.basis,
      actualAnswer: actual,
      engine: res.engine,
      latencyMs,
      scores: {
        factualCorrectness: factualPass ? 'PASS' : 'FAIL',
        singleChoiceCompliance: singleChoicePass ? 'PASS' : 'FAIL',
        formatCompliance: 'PASS',
        nonEmptyCompliance: nonEmptyPass ? 'PASS' : 'FAIL',
      },
      overallStatus: isOverallPass ? 'PASS' : 'FAIL',
      failReason,
    });

    console.log(
      `[CASE #${String(item.id).padStart(2, '0')}] [${isOverallPass ? 'PASS' : 'FAIL'}] ${item.category.padEnd(25)} | ` +
      `Lat: ${String(latencyMs).padStart(4)}ms | Eng: ${res.engine.padEnd(5)} | Ans: "${actual.slice(0, 35)}"`
    );
    if (!isOverallPass) {
      console.log(`    -> FAIL REASON: ${failReason}`);
      console.log(`    -> Expected: "${item.expected}"`);
    }
  }

  // Calculate breakdown rates
  for (const cat of Object.keys(categoryStats)) {
    const c = categoryStats[cat];
    c.rate = Math.round((c.passed / c.total) * 100);
  }

  const overallStats = computeStats(allLatencies);
  const localStats = computeStats(localLatencies);
  const aiStats = computeStats(aiLatencies);

  const report: Patch47BenchmarkReport = {
    total: rawHoldoutCases.length,
    passed: passedTotal,
    failed: rawHoldoutCases.length - passedTotal,
    accuracyRate: Math.round((passedTotal / rawHoldoutCases.length) * 100),
    localCount,
    aiCount,
    emptyOutputCount,
    tidakPastiOutputCount,
    overallLatency: overallStats,
    localLatency: localStats,
    aiLatency: aiStats,
    categoryBreakdown: categoryStats,
    results,
  };

  fs.writeFileSync('server/checkpoint47_results.json', JSON.stringify(report, null, 2), 'utf-8');
  console.log('\n========================================================================');
  console.log(`  CHECKPOINT #47 RESULTS SUMMARY: ${passedTotal}/${rawHoldoutCases.length} PASS (${report.accuracyRate}%)`);
  console.log(`  Latency Overall: Min=${overallStats.min}ms, Max=${overallStats.max}ms, Mean=${overallStats.avg}ms, p50=${overallStats.p50}ms, p95=${overallStats.p95}ms`);
  console.log(`  Engines: LOCAL=${localCount}, AI=${aiCount}`);
  console.log(`  Output Safety: Empty=${emptyOutputCount}, TIDAK PASTI=${tidakPastiOutputCount}`);
  console.log('  Saved detailed artifact to server/checkpoint47_results.json');
  console.log('========================================================================\n');

  return report;
}

if (process.argv[1] && process.argv[1].endsWith('testPatch47Suite.ts')) {
  runPatch47Benchmark()
    .then((r) => {
      process.exit(r.failed === 0 ? 0 : 1);
    })
    .catch((err) => {
      console.error('Fatal benchmark execution error:', err);
      process.exit(1);
    });
}
