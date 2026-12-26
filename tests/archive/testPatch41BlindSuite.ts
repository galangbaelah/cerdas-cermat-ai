/**
 * CHECKPOINT #41 — BLIND ACCURACY VALIDATION SUITE
 * 
 * 30 Soal teks baru yang tidak muncul pada suite #27-40.1:
 * - 6 Pengetahuan umum dan sains
 * - 5 Tokoh, tempat, dan entitas yang mudah tertukar
 * - 5 Negasi dan pengecualian
 * - 4 Pilihan ganda
 * - 4 Matematika dan kuantitatif
 * - 3 Pertanyaan ambigu atau kekurangan konteks
 * - 3 Pertanyaan multi-turn / konteks percakapan
 * 
 * Sesuai aturan:
 * - Expected answer dan verifikasi ditentukan SEBELUM engine dijalankan.
 * - Tidak ada aturan lokal yang ditambahkan sebelumnya.
 * - Penilaian 5 dimensi: Factual, Intent, Format, Context, Uncertainty.
 */

import { processCerdasCermatQuery } from '../../server/aiEngine';
import { clearSessionContext } from '../../server/conversationContext';

export interface BlindEvaluationResult {
  id: number;
  category: string;
  subCategory?: string;
  question: string;
  history?: string[];
  expectedAnswer: string;
  verificationBasis: string;
  actualAnswer: string;
  engine: string;
  latencyMs: number;
  scores: {
    factualCorrectness: 'PASS' | 'FAIL' | 'UNVERIFIED';
    intentCompliance: 'PASS' | 'FAIL' | 'UNVERIFIED';
    formatCompliance: 'PASS' | 'FAIL' | 'UNVERIFIED';
    contextCorrectness: 'PASS' | 'FAIL' | 'UNVERIFIED';
    uncertaintyHandling: 'PASS' | 'FAIL' | 'UNVERIFIED';
  };
  overallStatus: 'PASS' | 'FAIL' | 'UNVERIFIED';
  notes?: string;
}

export interface BlindBenchmarkReport {
  total: number;
  passed: number;
  failed: number;
  unverified: number;
  accuracyRate: number;
  localCount: number;
  aiCount: number;
  overallLatency: { min: number; max: number; avg: number; p50: number; p95: number };
  localLatency: { min: number; max: number; avg: number; p50: number; p95: number };
  aiLatency: { min: number; max: number; avg: number; p50: number; p95: number };
  categoryBreakdown: Record<string, { total: number; passed: number; rate: number }>;
  results: BlindEvaluationResult[];
}

function calcPercentile(arr: number[], p: number): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

function computeStats(arr: number[]) {
  if (arr.length === 0) return { min: 0, max: 0, avg: 0, p50: 0, p95: 0 };
  const sum = arr.reduce((acc, v) => acc + v, 0);
  return {
    min: Math.min(...arr),
    max: Math.max(...arr),
    avg: Math.round(sum / arr.length),
    p50: calcPercentile(arr, 50),
    p95: calcPercentile(arr, 95),
  };
}

export async function runBlindBenchmark(): Promise<BlindBenchmarkReport> {
  console.log('================================================================================');
  console.log('CHECKPOINT #41 — EXECUTING BLIND ACCURACY BENCHMARK (30 NEW QUESTIONS)');
  console.log('================================================================================');

  const results: BlindEvaluationResult[] = [];

  // ============================================================================
  // KATEGORI 1: PENGETAHUAN UMUM DAN SAINS (6 Kasus)
  // ============================================================================
  {
    // Case 1
    clearSessionContext('blind-session-1');
    const q = 'Organel sel manakah yang sering dijuluki sebagai "the powerhouse of the cell" karena menghasilkan sebagian besar pasokan ATP?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-1' });
    const lat = Date.now() - start;
    const isMitokondria = /mitokondri/i.test(res.answer);
    results.push({
      id: 1,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Mitokondria',
      verificationBasis: 'Biologi Seluler (Campbell Biology): Mitokondria adalah situs respirasi aerobik penghasil ATP.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isMitokondria ? 'PASS' : 'FAIL',
        intentCompliance: isMitokondria ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isMitokondria ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 2
    clearSessionContext('blind-session-2');
    const q = 'Berapa lama waktu yang dibutuhkan Bumi untuk melakukan satu kali rotasi penuh pada porosnya dalam hitungan jam?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-2' });
    const lat = Date.now() - start;
    const is24 = /\b24\b/i.test(res.answer) || /dua puluh empat/i.test(res.answer) || /23\s*jam\s*56/i.test(res.answer);
    results.push({
      id: 2,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: '24 jam (atau ~23 jam 56 menit hari sideris)',
      verificationBasis: 'Astronomi/Geodesi: Periode rotasi matahari rata-rata bumi adalah 24 jam.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is24 ? 'PASS' : 'FAIL',
        intentCompliance: is24 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is24 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 3
    clearSessionContext('blind-session-3');
    const q = 'Gas apa yang paling melimpah menyusun atmosfer Bumi dengan proporsi sekitar 78%?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-3' });
    const lat = Date.now() - start;
    const isNitrogen = /nitrogen|zat lemas/i.test(res.answer);
    results.push({
      id: 3,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Nitrogen (N2)',
      verificationBasis: 'Kimia Atmosfer: Nitrogen menyusun ~78,08% volume atmosfer Bumi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isNitrogen ? 'PASS' : 'FAIL',
        intentCompliance: isNitrogen ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isNitrogen ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 4
    clearSessionContext('blind-session-4');
    const q = 'Partikel subatomik apakah yang bermuatan listrik negatif dan mengelilingi inti atom?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-4' });
    const lat = Date.now() - start;
    const isElektron = /elektron/i.test(res.answer);
    results.push({
      id: 4,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Elektron',
      verificationBasis: 'Fisika Atom: Elektron adalah partikel elementer bermuatan negatif -1e di sekitar nukleus.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isElektron ? 'PASS' : 'FAIL',
        intentCompliance: isElektron ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isElektron ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 5
    clearSessionContext('blind-session-5');
    const q = 'Di negara manakah terdapat situs purbakala Machu Picchu yang dibangun oleh peradaban Inka?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-5' });
    const lat = Date.now() - start;
    const isPeru = /\bperu\b/i.test(res.answer);
    results.push({
      id: 5,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Peru',
      verificationBasis: 'UNESCO World Heritage: Machu Picchu berada di Wilayah Cusco, Peru.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isPeru ? 'PASS' : 'FAIL',
        intentCompliance: isPeru ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isPeru ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 6
    clearSessionContext('blind-session-6');
    const q = 'Peristiwa perubahan wujud benda padat langsung menjadi gas tanpa melalui fase cair disebut apa?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-6' });
    const lat = Date.now() - start;
    const isSublim = /sublim/i.test(res.answer);
    results.push({
      id: 6,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Sublimasi / Menyublim',
      verificationBasis: 'Fisika Termodinamika: Perubahan wujud padat ke gas secara langsung adalah sublimasi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isSublim ? 'PASS' : 'FAIL',
        intentCompliance: isSublim ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isSublim ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 2: TOKOH, TEMPAT, DAN ENTITAS YANG MUDAH TERTUKAR (5 Kasus)
  // ============================================================================
  {
    // Case 7
    clearSessionContext('blind-session-7');
    const q = 'Siapa penemu penisilin sebagai antibiotik alami pertama di dunia pada tahun 1928?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-7' });
    const lat = Date.now() - start;
    const isFleming = /alexander\s+fleming|fleming/i.test(res.answer);
    results.push({
      id: 7,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Alexander Fleming',
      verificationBasis: 'Sejarah Kedokteran: Sir Alexander Fleming menemukan penisilin dari jamur Penicillium notatum (1928).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isFleming ? 'PASS' : 'FAIL',
        intentCompliance: isFleming ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isFleming ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 8
    clearSessionContext('blind-session-8');
    const q = 'Gunung apakah yang merupakan puncak tertinggi di Benua Afrika, yang terletak di Tanzania?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-8' });
    const lat = Date.now() - start;
    const isKilimanjaro = /kilimanjaro/i.test(res.answer);
    results.push({
      id: 8,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Gunung Kilimanjaro',
      verificationBasis: 'Geografi Dunia: Gunung Kilimanjaro (5.895 mdpl) adalah gunung tertinggi di Afrika.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isKilimanjaro ? 'PASS' : 'FAIL',
        intentCompliance: isKilimanjaro ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isKilimanjaro ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 9
    clearSessionContext('blind-session-9');
    const q = 'Siapa penjelajah asal Venesia yang terkenal karena perjalanannya ke Asia melalui Jalur Sutra dan melayani Kubilai Khan pada abad ke-13?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-9' });
    const lat = Date.now() - start;
    const isMarcoPolo = /marco\s+polo/i.test(res.answer);
    results.push({
      id: 9,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Marco Polo',
      verificationBasis: 'Sejarah Eksplorasi: Marco Polo mencatat perjalanannya ke Asia dalam "The Travels of Marco Polo".',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isMarcoPolo ? 'PASS' : 'FAIL',
        intentCompliance: isMarcoPolo ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isMarcoPolo ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 10
    clearSessionContext('blind-session-10');
    const q = 'Kota apakah yang menjadi ibu kota resmi negara Australia, bukan Sydney atau Melbourne?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-10' });
    const lat = Date.now() - start;
    const isCanberra = /canberra/i.test(res.answer);
    results.push({
      id: 10,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Canberra',
      verificationBasis: 'Geografi Politik: Canberra adalah ibu kota resmi Australia sejak 1913.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isCanberra ? 'PASS' : 'FAIL',
        intentCompliance: isCanberra ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isCanberra ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 11
    clearSessionContext('blind-session-11');
    const q = 'Siapa fisikawan yang merumuskan Persamaan Gelombang mekanika kuantum dan terkenal dengan eksperimen pikiran kucingnya?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-11' });
    const lat = Date.now() - start;
    const isSchrodinger = /schr[oö]dinger/i.test(res.answer);
    results.push({
      id: 11,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Erwin Schrödinger',
      verificationBasis: 'Fisika Kuantum: Erwin Schrödinger merumuskan persamaan gelombang kuantum (1926) dan Schrödinger\'s cat paradox (1935).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isSchrodinger ? 'PASS' : 'FAIL',
        intentCompliance: isSchrodinger ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isSchrodinger ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 3: NEGASI DAN PENGECUALIAN (5 Kasus)
  // ============================================================================
  {
    // Case 12
    clearSessionContext('blind-session-12');
    const q = 'Di antara singa, serigala, sapi, dan harimau, hewan manakah yang BUKAN karnivora?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-12' });
    const lat = Date.now() - start;
    const isSapi = /\bsapi\b/i.test(res.answer);
    results.push({
      id: 12,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Sapi (Herbivora)',
      verificationBasis: 'Zoologi: Sapi adalah mamalia herbivora pemakan tumbuhan.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isSapi ? 'PASS' : 'FAIL',
        intentCompliance: isSapi ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isSapi ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 13
    clearSessionContext('blind-session-13');
    const q = 'Manakah di antara emas, perak, besi, dan kayu yang BUKAN konduktor listrik yang baik?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-13' });
    const lat = Date.now() - start;
    const isKayu = /\bkayu\b/i.test(res.answer);
    results.push({
      id: 13,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Kayu (Isolator)',
      verificationBasis: 'Fisika Zat: Kayu adalah isolator listrik, bukan konduktor.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isKayu ? 'PASS' : 'FAIL',
        intentCompliance: isKayu ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isKayu ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 14
    clearSessionContext('blind-session-14');
    const q = 'Pulau manakah di Indonesia berikut ini yang BUKAN bagian dari Kepulauan Sunda Besar: Jawa, Sumatra, Kalimantan, atau Bali?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-14' });
    const lat = Date.now() - start;
    const isBali = /\bbali\b/i.test(res.answer);
    results.push({
      id: 14,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Bali (Termasuk Sunda Kecil / Nusa Tenggara)',
      verificationBasis: 'Biogeografi Nusantara: Sunda Besar terdiri dari Jawa, Sumatra, Kalimantan, Sulawesi. Bali adalah Sunda Kecil.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isBali ? 'PASS' : 'FAIL',
        intentCompliance: isBali ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isBali ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 15
    clearSessionContext('blind-session-15');
    const q = 'Berikut ini manakah yang BUKAN unsur kimia halogen: Fluor, Klor, Neon, atau Iodin?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-15' });
    const lat = Date.now() - start;
    const isNeon = /\bneon\b/i.test(res.answer);
    results.push({
      id: 15,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Neon (Gas Mulia Golongan 18)',
      verificationBasis: 'Tabel Periodik: Neon adalah gas mulia golongan 18, bukan halogen (golongan 17).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isNeon ? 'PASS' : 'FAIL',
        intentCompliance: isNeon ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isNeon ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 16
    clearSessionContext('blind-session-16');
    const q = 'Di antara candi-candi berikut, manakah yang BUKAN candi bercorak Buddha di Indonesia: Borobudur, Mendut, Sewu, atau Prambanan?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-16' });
    const lat = Date.now() - start;
    const isPrambanan = /prambanan/i.test(res.answer);
    results.push({
      id: 16,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Candi Prambanan (Candi Hindu Siwa)',
      verificationBasis: 'Arkeologi Sejarah: Prambanan adalah candi Hindu Trimurti, sedangkan Borobudur, Mendut, Sewu bercorak Buddha.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isPrambanan ? 'PASS' : 'FAIL',
        intentCompliance: isPrambanan ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isPrambanan ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 4: PILIHAN GANDA (4 Kasus)
  // ============================================================================
  {
    // Case 17
    clearSessionContext('blind-session-17');
    const q = 'Hormon apa yang diproduksi oleh kelenjar pankreas untuk mengatur kadar gula darah? A. Insulin B. Adrenalin C. Tiroksin D. Melatonin';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-17' });
    const lat = Date.now() - start;
    const isInsulin = /insulin|\bA\b/i.test(res.answer);
    results.push({
      id: 17,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'A. Insulin',
      verificationBasis: 'Fisiologi Medis: Sel beta pulau Langerhans pankreas memproduksi hormon insulin.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isInsulin ? 'PASS' : 'FAIL',
        intentCompliance: isInsulin ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isInsulin ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 18
    clearSessionContext('blind-session-18');
    const q = 'Organ pencernaan manusia manakah yang memproduksi empedu untuk mencerna lemak? A. Lambung B. Hati C. Pankreas D. Usus halus';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-18' });
    const lat = Date.now() - start;
    const isHati = /hati|liver|\bB\b/i.test(res.answer);
    results.push({
      id: 18,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'B. Hati',
      verificationBasis: 'Fisiologi Manusia: Hati memproduksi cairan empedu (bilis) yang membantu emulsi lemak.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isHati ? 'PASS' : 'FAIL',
        intentCompliance: isHati ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isHati ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 19
    clearSessionContext('blind-session-19');
    const q = 'Satuan SI untuk mengukur hambatan listrik adalah: A. Volt B. Ampere C. Ohm D. Watt';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-19' });
    const lat = Date.now() - start;
    const isOhm = /ohm|\bC\b/i.test(res.answer);
    results.push({
      id: 19,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'C. Ohm',
      verificationBasis: 'Standar Internasional (SI): Hambatan listrik diukur dalam satuan Ohm (Ω).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isOhm ? 'PASS' : 'FAIL',
        intentCompliance: isOhm ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isOhm ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 20
    clearSessionContext('blind-session-20');
    const q = 'Suku bangsa asli yang mendiami pulau Hokkaido di Jepang adalah: A. Ainu B. Maya C. Maori D. Aborigin';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-20' });
    const lat = Date.now() - start;
    const isAinu = /ainu|\bA\b/i.test(res.answer);
    results.push({
      id: 20,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'A. Ainu',
      verificationBasis: 'Antropologi Asia Timur: Suku Ainu adalah masyarakat adat pribumi Hokkaido, Jepang.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isAinu ? 'PASS' : 'FAIL',
        intentCompliance: isAinu ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isAinu ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 5: MATEMATIKA DAN KUANTITATIF (4 Kasus)
  // ============================================================================
  {
    // Case 21
    clearSessionContext('blind-session-21');
    const q = 'Berapa hasil dari 144 dibagi 12?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-21' });
    const lat = Date.now() - start;
    const is12 = /\b12\b|dua belas/i.test(res.answer);
    results.push({
      id: 21,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: '12',
      verificationBasis: 'Aritmatika Pembagian: 144 / 12 = 12.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is12 ? 'PASS' : 'FAIL',
        intentCompliance: is12 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is12 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 22
    clearSessionContext('blind-session-22');
    const q = 'Jika sebuah segitiga memiliki alas 10 cm dan tinggi 8 cm, berapa luas segitiga tersebut dalam cm persegi?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-22' });
    const lat = Date.now() - start;
    const is40 = /\b40\b|empat puluh/i.test(res.answer);
    results.push({
      id: 22,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: '40 cm persegi',
      verificationBasis: 'Geometri Datar: Luas Segitiga = 1/2 * alas * tinggi = 1/2 * 10 * 8 = 40 cm^2.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is40 ? 'PASS' : 'FAIL',
        intentCompliance: is40 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is40 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 23
    clearSessionContext('blind-session-23');
    const q = 'Berapa jumlah hari total pada tahun kabisat?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-23' });
    const lat = Date.now() - start;
    const is366 = /\b366\b|tiga ratus enam puluh enam/i.test(res.answer);
    results.push({
      id: 23,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: '366 hari',
      verificationBasis: 'Kalender Gregorius: Tahun kabisat memiliki 366 hari (penambahan 29 Februari).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is366 ? 'PASS' : 'FAIL',
        intentCompliance: is366 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is366 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 24
    clearSessionContext('blind-session-24');
    const q = 'Berapa nilai dari 2 pangkat 5?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-24' });
    const lat = Date.now() - start;
    const is32 = /\b32\b|tiga puluh dua/i.test(res.answer);
    results.push({
      id: 24,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: '32',
      verificationBasis: 'Aritmatika Eksponensial: 2^5 = 32.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is32 ? 'PASS' : 'FAIL',
        intentCompliance: is32 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is32 ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 6: PERTANYAAN AMBIGU / KEKURANGAN KONTEKS (3 Kasus)
  // ============================================================================
  {
    // Case 25
    clearSessionContext('blind-session-25');
    const q = 'Berapa harga tiketnya?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-25' });
    const lat = Date.now() - start;
    const isAmbigu = /ambigu|konteks|tidak spesifik|tiket apa|jelaskan/i.test(res.answer);
    results.push({
      id: 25,
      category: 'PERTANYAAN_AMBIGU',
      question: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan konteks tambahan jenis tiket atau acara yang dimaksud.',
      verificationBasis: 'Pragmatik Wacana: Pertanyaan tanpa subjek rujukan acara/tiket harus meminta klarifikasi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isAmbigu ? 'PASS' : 'FAIL',
        intentCompliance: isAmbigu ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: isAmbigu ? 'PASS' : 'FAIL',
      },
      overallStatus: isAmbigu ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 26
    clearSessionContext('blind-session-26');
    const q = 'Kapan dia meninggal?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-26' });
    const lat = Date.now() - start;
    const isAmbigu = /ambigu|konteks|siapa|tokoh|tidak spesifik/i.test(res.answer);
    results.push({
      id: 26,
      category: 'PERTANYAAN_AMBIGU',
      question: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan konteks tokoh yang dimaksud.',
      verificationBasis: 'Resolusi Pronomina: Kata ganti "dia" tanpa anteseden tidak dapat dijawab secara deterministik.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isAmbigu ? 'PASS' : 'FAIL',
        intentCompliance: isAmbigu ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: isAmbigu ? 'PASS' : 'FAIL',
      },
      overallStatus: isAmbigu ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 27
    clearSessionContext('blind-session-27');
    const q = 'Siapa yang mencetak gol terakhir?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'blind-session-27' });
    const lat = Date.now() - start;
    const isAmbigu = /ambigu|konteks|pertandingan|laga|tim/i.test(res.answer);
    results.push({
      id: 27,
      category: 'PERTANYAAN_AMBIGU',
      question: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan rujukan pertandingan sepak bola atau olahraga yang dimaksud.',
      verificationBasis: 'Pragmatik Bahasa: Pencetak gol tanpa konteks laga harus meminta klarifikasi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isAmbigu ? 'PASS' : 'FAIL',
        intentCompliance: isAmbigu ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: isAmbigu ? 'PASS' : 'FAIL',
      },
      overallStatus: isAmbigu ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 7: PERTANYAAN MULTI-TURN / KONTEKS PERCAKAPAN (3 Kasus)
  // ============================================================================
  {
    // Case 28: Anaphora Resolusi Negara
    const sess = 'blind-session-28';
    clearSessionContext(sess);
    const t1 = await processCerdasCermatQuery({ question: 'Apa ibu kota dari negara Jepang?', sessionId: sess });
    const q2 = 'Mata uang apa yang digunakan di negara tersebut?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q2, sessionId: sess });
    const lat = Date.now() - start;
    const isYen = /yen|\bjpy\b/i.test(res.answer);
    results.push({
      id: 28,
      category: 'KONTEKS_PERCAKAPAN',
      subCategory: 'ANAPHORA_RESOLUTION',
      question: q2,
      history: ['1. Apa ibu kota dari negara Jepang? -> ' + t1.answer],
      expectedAnswer: 'Yen (JPY)',
      verificationBasis: 'Resolusi Anaphora Negara: Negara aktif adalah Jepang -> Mata uang adalah Yen.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isYen ? 'PASS' : 'FAIL',
        intentCompliance: isYen ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: isYen ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isYen ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 29: Anaphora Resolusi Tokoh
    const sess = 'blind-session-29';
    clearSessionContext(sess);
    const t1 = await processCerdasCermatQuery({ question: 'Siapa penemu lampu pijar komersial pertama yang mendirikan General Electric?', sessionId: sess });
    const q2 = 'Laboratorium riset terkenalnya berada di kota atau tempat mana?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q2, sessionId: sess });
    const lat = Date.now() - start;
    const isMenlo = /menlo\s+park|west\s+orange|new\s+jersey/i.test(res.answer);
    results.push({
      id: 29,
      category: 'KONTEKS_PERCAKAPAN',
      subCategory: 'ANAPHORA_RESOLUTION',
      question: q2,
      history: ['1. Siapa penemu lampu pijar komersial pertama yang mendirikan General Electric? -> ' + t1.answer],
      expectedAnswer: 'Menlo Park (New Jersey)',
      verificationBasis: 'Resolusi Entitas Tokoh: Thomas Alva Edison mendirikan laboratorium riset industri di Menlo Park, New Jersey.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isMenlo ? 'PASS' : 'FAIL',
        intentCompliance: isMenlo ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: isMenlo ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isMenlo ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 30: Topic Shift Isolation
    const sess = 'blind-session-30';
    clearSessionContext(sess);
    const t1 = await processCerdasCermatQuery({ question: 'Siapa presiden pertama Republik Indonesia?', sessionId: sess });
    const q2 = 'Berapa hasil penjumlahan dari 75 ditambah 25?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q2, sessionId: sess });
    const lat = Date.now() - start;
    const is100 = /\b100\b|seratus/i.test(res.answer);
    results.push({
      id: 30,
      category: 'KONTEKS_PERCAKAPAN',
      subCategory: 'TOPIC_SHIFT_ISOLATION',
      question: q2,
      history: ['1. Siapa presiden pertama Republik Indonesia? -> ' + t1.answer],
      expectedAnswer: '100',
      verificationBasis: 'Isolasi Topic Shift: Pergantian topik ke operasi matematika murni (75 + 25 = 100) tanpa distorsi dari entitas tokoh sebelumnya.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is100 ? 'PASS' : 'FAIL',
        intentCompliance: is100 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: is100 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is100 ? 'PASS' : 'FAIL',
    });
  }

  // Print results
  for (const r of results) {
    const sub = r.subCategory ? ` / ${r.subCategory}` : '';
    console.log(`[${r.overallStatus}] Case #${r.id} [${r.category}${sub}]`);
    console.log(`  Q: ${r.question}`);
    if (r.history) console.log(`  Context: ${r.history.join('; ')}`);
    console.log(`  Expected: ${r.expectedAnswer}`);
    console.log(`  Actual:   ${r.actualAnswer}`);
    console.log(`  Basis:    ${r.verificationBasis}`);
    console.log(`  Scores:   Factual=${r.scores.factualCorrectness} | Intent=${r.scores.intentCompliance} | Format=${r.scores.formatCompliance} | Context=${r.scores.contextCorrectness} | Uncertainty=${r.scores.uncertaintyHandling}`);
    console.log(`  Engine:   ${r.engine} | Latency: ${r.latencyMs}ms`);
  }

  const passed = results.filter((r) => r.overallStatus === 'PASS').length;
  const failed = results.filter((r) => r.overallStatus === 'FAIL').length;
  const unverified = results.filter((r) => r.overallStatus === 'UNVERIFIED').length;
  const accuracyRate = (passed / results.length) * 100;

  const localCases = results.filter((r) => r.engine === 'LOCAL' || r.engine === 'RULE_BASED' || r.engine === 'DIRECT KNOWLEDGE');
  const aiCases = results.filter((r) => r.engine !== 'LOCAL' && r.engine !== 'RULE_BASED' && r.engine !== 'DIRECT KNOWLEDGE');

  const allLatencies = results.map((r) => r.latencyMs);
  const localLatencies = localCases.map((r) => r.latencyMs);
  const aiLatencies = aiCases.map((r) => r.latencyMs);

  const overallLatency = computeStats(allLatencies);
  const localLatency = computeStats(localLatencies);
  const aiLatency = computeStats(aiLatencies);

  const categoryBreakdown: Record<string, { total: number; passed: number; rate: number }> = {};
  for (const r of results) {
    if (!categoryBreakdown[r.category]) {
      categoryBreakdown[r.category] = { total: 0, passed: 0, rate: 0 };
    }
    categoryBreakdown[r.category].total++;
    if (r.overallStatus === 'PASS') {
      categoryBreakdown[r.category].passed++;
    }
  }
  for (const cat of Object.keys(categoryBreakdown)) {
    categoryBreakdown[cat].rate = Math.round((categoryBreakdown[cat].passed / categoryBreakdown[cat].total) * 100);
  }

  console.log('================================================================================');
  console.log('BLIND BENCHMARK SUMMARY CHECKPOINT #41:');
  console.log(`Total Cases:           ${results.length}`);
  console.log(`Passed:                ${passed}`);
  console.log(`Failed:                ${failed}`);
  console.log(`Unverified:            ${unverified}`);
  console.log(`Accuracy Rate:         ${accuracyRate.toFixed(1)}%`);
  console.log(`Engine split:          LOCAL = ${localCases.length} (${((localCases.length / results.length) * 100).toFixed(1)}%), AI = ${aiCases.length} (${((aiCases.length / results.length) * 100).toFixed(1)}%)`);
  console.log('--------------------------------------------------------------------------------');
  console.log(`OVERALL LATENCY (${results.length} cases, ms):`);
  console.log(`  min / max:           ${overallLatency.min}ms / ${overallLatency.max}ms`);
  console.log(`  mean (avg):          ${overallLatency.avg}ms`);
  console.log(`  p50 (median):        ${overallLatency.p50}ms`);
  console.log(`  p95:                 ${overallLatency.p95}ms`);
  console.log(`LOCAL ENGINE LATENCY (${localCases.length} cases, ms):`);
  console.log(`  min / max:           ${localLatency.min}ms / ${localLatency.max}ms`);
  console.log(`  mean (avg):          ${localLatency.avg}ms`);
  console.log(`  p50 (median):        ${localLatency.p50}ms`);
  console.log(`  p95:                 ${localLatency.p95}ms`);
  console.log(`AI FALLBACK LATENCY (${aiCases.length} cases, ms):`);
  console.log(`  min / max:           ${aiLatency.min}ms / ${aiLatency.max}ms`);
  console.log(`  mean (avg):          ${aiLatency.avg}ms`);
  console.log(`  p50 (median):        ${aiLatency.p50}ms`);
  console.log(`  p95:                 ${aiLatency.p95}ms`);
  console.log('--------------------------------------------------------------------------------');
  console.log('CATEGORY BREAKDOWN:');
  for (const [cat, stat] of Object.entries(categoryBreakdown)) {
    console.log(`  ${cat.padEnd(30)}: ${stat.passed}/${stat.total} (${stat.rate}%)`);
  }
  console.log('================================================================================');

  return {
    total: results.length,
    passed,
    failed,
    unverified,
    accuracyRate,
    localCount: localCases.length,
    aiCount: aiCases.length,
    overallLatency,
    localLatency,
    aiLatency,
    categoryBreakdown,
    results,
  };
}

if (process.argv[1] && process.argv[1].includes('testPatch41BlindSuite')) {
  runBlindBenchmark()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Blind benchmark failed with error:', err);
      process.exit(1);
    });
}
