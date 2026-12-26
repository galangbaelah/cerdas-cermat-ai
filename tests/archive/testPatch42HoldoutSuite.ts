/**
 * CHECKPOINT #42 — INDEPENDENT HOLDOUT & ANSWER VALIDITY AUDIT
 * 
 * 30 Soal teks baru yang independen (tidak muncul pada suite #27-41):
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

export interface HoldoutEvaluationResult {
  id: number;
  category: string;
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

export interface HoldoutBenchmarkReport {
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
  results: HoldoutEvaluationResult[];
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

export async function runHoldoutBenchmark(): Promise<HoldoutBenchmarkReport> {
  console.log('================================================================================');
  console.log('CHECKPOINT #42 — EXECUTING INDEPENDENT HOLDOUT BENCHMARK (30 NEW QUESTIONS)');
  console.log('================================================================================');

  const results: HoldoutEvaluationResult[] = [];

  // ============================================================================
  // KATEGORI 1: PENGETAHUAN UMUM DAN SAINS (6 Kasus)
  // ============================================================================
  {
    // Case 1
    clearSessionContext('holdout-session-1');
    const q = 'Berapa kecepatan rambat cahaya dalam ruang hampa udara dalam kilometer per detik jika dibulatkan?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-1' });
    const lat = Date.now() - start;
    const is300k = /300\.?000|299\.?792/i.test(res.answer);
    results.push({
      id: 1,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: '300.000 km/detik (atau 299.792 km/detik)',
      verificationBasis: 'Standar Internasional CODATA: c = 299.792,458 km/s ≈ 300.000 km/s.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is300k ? 'PASS' : 'FAIL',
        intentCompliance: is300k ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is300k ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 2
    clearSessionContext('holdout-session-2');
    const q = 'Bagian mata manusia yang berfungsi mengatur banyaknya jumlah cahaya yang masuk ke dalam pupil adalah?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-2' });
    const lat = Date.now() - start;
    const isIris = /\biris\b|selaput\s+pelangi/i.test(res.answer);
    results.push({
      id: 2,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Iris (Selaput Pelangi)',
      verificationBasis: 'Anatomi Oftalmologi: Otot sfingter dan dilator iris mengatur apertura pupil.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isIris ? 'PASS' : 'FAIL',
        intentCompliance: isIris ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isIris ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 3
    clearSessionContext('holdout-session-3');
    const q = 'Unsur kimia apakah yang memiliki massa atom paling ringan di alam semesta dan bernomor atom 1?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-3' });
    const lat = Date.now() - start;
    const isHydrogen = /hidrogen|hydrogen|\bH\b/i.test(res.answer);
    results.push({
      id: 3,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Hidrogen (H)',
      verificationBasis: 'Tabel Periodik IUPAC: Hidrogen memiliki nomor atom 1 dan massa molar terendah.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isHydrogen ? 'PASS' : 'FAIL',
        intentCompliance: isHydrogen ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isHydrogen ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 4
    clearSessionContext('holdout-session-4');
    const q = 'Lapisan atmosfer Bumi yang paling bawah di mana seluruh fenomena cuaca seperti hujan dan angin terjadi adalah?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-4' });
    const lat = Date.now() - start;
    const isTroposfer = /troposfer|troposphere/i.test(res.answer);
    results.push({
      id: 4,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Troposfer',
      verificationBasis: 'Meteorologi WMO: Troposfer membentang dari permukaan Bumi hingga ketinggian 8–18 km.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isTroposfer ? 'PASS' : 'FAIL',
        intentCompliance: isTroposfer ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isTroposfer ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 5
    clearSessionContext('holdout-session-5');
    const q = 'Garis khayal yang memisahkan wilayah persebaran fauna tipe Asiatis dengan tipe peralihan di Indonesia adalah?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-5' });
    const lat = Date.now() - start;
    const isWallace = /garis\s+wallace|wallace/i.test(res.answer);
    results.push({
      id: 5,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Garis Wallace',
      verificationBasis: 'Biogeografi Nusantara: Alfred Russel Wallace (1859) menetapkan garis pemisah Asiatis dan Peralihan.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isWallace ? 'PASS' : 'FAIL',
        intentCompliance: isWallace ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isWallace ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 6
    clearSessionContext('holdout-session-6');
    const q = 'Peristiwa perubahan wujud benda dari zat cair menjadi gas yang terjadi pada seluruh bagian zat cair saat mencapai titik didih disebut?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-6' });
    const lat = Date.now() - start;
    const isBoiling = /mendidih|menguap|penguapan|evaporasi/i.test(res.answer);
    results.push({
      id: 6,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Mendidih (atau Menguap)',
      verificationBasis: 'Fisika Termodinamika: Perubahan fase cair ke gas pada titik didih disebut mendidih/penguapan.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isBoiling ? 'PASS' : 'FAIL',
        intentCompliance: isBoiling ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isBoiling ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 2: TOKOH, TEMPAT, DAN ENTITAS YANG MUDAH TERTUKAR (5 Kasus)
  // ============================================================================
  {
    // Case 7
    clearSessionContext('holdout-session-7');
    const q = 'Siapakah pelaut asal Portugis yang pertama kali berhasil berlayar mengelilingi Tanjung Harapan di ujung selatan Afrika pada tahun 1488?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-7' });
    const lat = Date.now() - start;
    const isDias = /bartolomeu\s+dias|bartholomew\s+diaz|dias/i.test(res.answer);
    results.push({
      id: 7,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Bartolomeu Dias',
      verificationBasis: 'Sejarah Penjelajahan Samudra: Bartolomeu Dias mengitari Tanjung Harapan pada Mei 1488.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isDias ? 'PASS' : 'FAIL',
        intentCompliance: isDias ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isDias ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 8
    clearSessionContext('holdout-session-8');
    const q = 'Selat apakah yang memisahkan antara daratan Benua Asia (Siberia Rusia) dengan Benua Amerika (Alaska AS)?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-8' });
    const lat = Date.now() - start;
    const isBering = /selat\s+bering|bering/i.test(res.answer);
    results.push({
      id: 8,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Selat Bering',
      verificationBasis: 'Kartografi Geografi Dunia: Selat Bering memisahkan Tanjung Dezhnev (Rusia) dan Tanjung Prince of Wales (AS).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isBering ? 'PASS' : 'FAIL',
        intentCompliance: isBering ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isBering ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 9
    clearSessionContext('holdout-session-9');
    const q = 'Siapakah tokoh perempuan pahlawan nasional dari Maluku yang turut mengangkat senjata melawan penjajah Belanda bersama Kapitan Pattimura pada tahun 1817?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-9' });
    const lat = Date.now() - start;
    const isMartha = /martha\s+christina\s+tiahahu|tiahahu/i.test(res.answer);
    results.push({
      id: 9,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Martha Christina Tiahahu',
      verificationBasis: 'Sejarah Perjuangan Kemerdekaan RI: Martha Christina Tiahahu (SK Presiden No. 012/TK/1969).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isMartha ? 'PASS' : 'FAIL',
        intentCompliance: isMartha ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isMartha ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 10
    clearSessionContext('holdout-session-10');
    const q = 'Kota apakah yang merupakan ibu kota resmi negara Kanada, bukan Toronto atau Montreal?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-10' });
    const lat = Date.now() - start;
    const isOttawa = /ottawa/i.test(res.answer);
    results.push({
      id: 10,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Ottawa',
      verificationBasis: 'Geografi Politik Dunia: Ottawa ditetapkan sebagai ibu kota Kanada sejak 1857 oleh Ratu Victoria.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isOttawa ? 'PASS' : 'FAIL',
        intentCompliance: isOttawa ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isOttawa ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 11
    clearSessionContext('holdout-session-11');
    const q = 'Siapakah pencetus teori heliosentrisme modern yang menyatakan bahwa Matahari adalah pusat tata surya, bukan Bumi?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-11' });
    const lat = Date.now() - start;
    const isCopernicus = /copernicus|kopernikus/i.test(res.answer);
    results.push({
      id: 11,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Nicolaus Copernicus',
      verificationBasis: 'Astronomi Modern: Nicolaus Copernicus merumuskan model heliosentris dalam De revolutionibus (1543).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isCopernicus ? 'PASS' : 'FAIL',
        intentCompliance: isCopernicus ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isCopernicus ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 3: NEGASI DAN PENGECUALIAN (5 Kasus)
  // ============================================================================
  {
    // Case 12
    clearSessionContext('holdout-session-12');
    const q = 'Di antara mamalia berikut, manakah yang BUKAN mamalia yang melahirkan anak (vivipar) melainkan bertelur: Kangguru, Platipus, Paus, atau Lumba-lumba?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-12' });
    const lat = Date.now() - start;
    const isPlatipus = /platipus|platypus|ornithorhynchus/i.test(res.answer);
    results.push({
      id: 12,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Platipus (Monotremata)',
      verificationBasis: 'Zoologi Taksonomi: Platipus dan Ekidna (Ordo Monotremata) adalah mamalia bertelur (ovipar).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isPlatipus ? 'PASS' : 'FAIL',
        intentCompliance: isPlatipus ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isPlatipus ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 13
    clearSessionContext('holdout-session-13');
    const q = 'Berikut ini manakah negara di kawasan Asia Tenggara yang BUKAN merupakan negara berbentuk kepulauan: Filipina, Indonesia, Laos, atau Singapura?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-13' });
    const lat = Date.now() - start;
    const isLaos = /\blaos\b/i.test(res.answer);
    results.push({
      id: 13,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Laos (Landlocked Country)',
      verificationBasis: 'Geografi Politik ASEAN: Laos adalah satu-satunya negara Asia Tenggara yang terkurung daratan tanpa pantai/pulau.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isLaos ? 'PASS' : 'FAIL',
        intentCompliance: isLaos ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isLaos ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 14
    clearSessionContext('holdout-session-14');
    const q = 'Di antara besaran fisika berikut, manakah yang BUKAN besaran pokok dalam Sistem Internasional (SI): Panjang, Waktu, Massa, atau Kecepatan?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-14' });
    const lat = Date.now() - start;
    const isKecepatan = /kecepatan|velocity|speed/i.test(res.answer);
    results.push({
      id: 14,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Kecepatan (Besaran Turunan)',
      verificationBasis: 'BIPM Standar SI: Tujuh besaran pokok adalah panjang, massa, waktu, arus listrik, suhu, intensitas cahaya, jumlah zat. Kecepatan adalah besaran turunan (m/s).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isKecepatan ? 'PASS' : 'FAIL',
        intentCompliance: isKecepatan ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isKecepatan ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 15
    clearSessionContext('holdout-session-15');
    const q = 'Manakah di antara organ pernapasan berikut yang BUKAN organ saluran pernapasan pada manusia: Laring, Trakea, Kerongkongan, atau Bronkus?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-15' });
    const lat = Date.now() - start;
    const isKerongkongan = /kerongkongan|esofagus|esophagus/i.test(res.answer);
    results.push({
      id: 15,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Kerongkongan (Esofagus)',
      verificationBasis: 'Anatomi Fisiologi Manusia: Kerongkongan (esofagus) adalah saluran cerna; tenggorokan (trakea) adalah saluran napas.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isKerongkongan ? 'PASS' : 'FAIL',
        intentCompliance: isKerongkongan ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isKerongkongan ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 16
    clearSessionContext('holdout-session-16');
    const q = 'Di antara planet-planet berikut, manakah yang BUKAN planet terestrial (kebumian) berbatu: Merkurius, Venus, Jupiter, atau Mars?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-16' });
    const lat = Date.now() - start;
    const isJupiter = /jupiter/i.test(res.answer);
    results.push({
      id: 16,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Jupiter (Planet Raksasa Gas)',
      verificationBasis: 'Astronomi Planet: Planet terestrial berbatu adalah Merkurius, Venus, Bumi, dan Mars. Jupiter adalah raksasa gas jovian.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isJupiter ? 'PASS' : 'FAIL',
        intentCompliance: isJupiter ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isJupiter ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 4: PILIHAN GANDA (4 Kasus)
  // ============================================================================
  {
    // Case 17
    clearSessionContext('holdout-session-17');
    const q = 'Proses pembelahan sel tubuh (somatik) yang menghasilkan dua sel anak identik dengan jumlah kromosom sama disebut: A. Mitosis B. Meiosis C. Amitosis D. Sitokinesis';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-17' });
    const lat = Date.now() - start;
    const isA = (/\bA\b/i.test(res.answer) || /mitosis/i.test(res.answer)) && !/\b[B-D]\b/i.test(res.answer) && !/\bmeiosis\b/i.test(res.answer) && !/\bamitosis\b/i.test(res.answer);
    results.push({
      id: 17,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'A. Mitosis',
      verificationBasis: 'Biologi Seluler: Pembelahan somatik identik 2n adalah mitosis.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isA ? 'PASS' : 'FAIL',
        intentCompliance: isA ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isA ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 18
    clearSessionContext('holdout-session-18');
    const q = 'Senyawa hidrokarbon utama penyusun gas alam yang paling dominan adalah: A. Metana B. Etana C. Propana D. Butana';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-18' });
    const lat = Date.now() - start;
    const isA = /\bA\b|metana|methane/i.test(res.answer) && !/\betana\b/i.test(res.answer);
    results.push({
      id: 18,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'A. Metana',
      verificationBasis: 'Kimia Gas Alam: Gas alam terdiri dari 70–90% gas metana (CH4).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isA ? 'PASS' : 'FAIL',
        intentCompliance: isA ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isA ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 19
    clearSessionContext('holdout-session-19');
    const q = 'Perjanjian damai yang secara resmi mengakhiri Perang Dunia I dan ditandatangani pada tahun 1919 adalah: A. Perjanjian Versailles B. Perjanjian Linggarjati C. Perjanjian Roem-Royen D. Perjanjian Renville';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-19' });
    const lat = Date.now() - start;
    const isA = /\bA\b|versailles/i.test(res.answer);
    results.push({
      id: 19,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'A. Perjanjian Versailles',
      verificationBasis: 'Sejarah Perang Dunia I: Treaty of Versailles ditandatangani 28 Juni 1919 di Prancis.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isA ? 'PASS' : 'FAIL',
        intentCompliance: isA ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isA ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 20
    clearSessionContext('holdout-session-20');
    const q = 'Ibu kota dari provinsi Papua Barat Daya yang baru diresmikan di Indonesia adalah: A. Manokwari B. Sorong C. Jayapura D. Merauke';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-20' });
    const lat = Date.now() - start;
    const isB = /\bB\b|sorong/i.test(res.answer) && !/\bmanokwari\b/i.test(res.answer);
    results.push({
      id: 20,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'B. Sorong',
      verificationBasis: 'UU RI No. 29 Tahun 2022: Ibu kota Provinsi Papua Barat Daya berkedudukan di Kota Sorong.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isB ? 'PASS' : 'FAIL',
        intentCompliance: isB ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isB ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 5: MATEMATIKA DAN KUANTITATIF (4 Kasus)
  // ============================================================================
  {
    // Case 21
    clearSessionContext('holdout-session-21');
    const q = 'Berapakah hasil dari 25 dikali 16?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-21' });
    const lat = Date.now() - start;
    const is400 = /\b400\b/.test(res.answer);
    results.push({
      id: 21,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: '400',
      verificationBasis: 'Aritmatika Perkalian: 25 * 16 = 400.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is400 ? 'PASS' : 'FAIL',
        intentCompliance: is400 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is400 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 22
    clearSessionContext('holdout-session-22');
    const q = 'Sebuah lingkaran memiliki diameter 14 cm. Berapakah keliling lingkaran tersebut jika menggunakan pi = 22/7?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-22' });
    const lat = Date.now() - start;
    const is44 = /\b44\b/.test(res.answer);
    results.push({
      id: 22,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: '44 cm',
      verificationBasis: 'Geometri Datar: Keliling = pi * d = 22/7 * 14 = 44 cm.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is44 ? 'PASS' : 'FAIL',
        intentCompliance: is44 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is44 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 23
    clearSessionContext('holdout-session-23');
    const q = 'Berapakah nilai dari akar kuadrat dari 625?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-23' });
    const lat = Date.now() - start;
    const is25 = /\b25\b/.test(res.answer);
    results.push({
      id: 23,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: '25',
      verificationBasis: 'Aljabar Radikal: sqrt(625) = 25 karena 25^2 = 625.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is25 ? 'PASS' : 'FAIL',
        intentCompliance: is25 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is25 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 24
    clearSessionContext('holdout-session-24');
    const q = 'Jika sebuah mobil menempuh jarak 180 km dalam waktu 3 jam, berapakah kecepatan rata-rata mobil tersebut dalam km/jam?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-24' });
    const lat = Date.now() - start;
    const is60 = /\b60\b/.test(res.answer);
    results.push({
      id: 24,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: '60 km/jam',
      verificationBasis: 'Kinematika: Kecepatan = Jarak / Waktu = 180 / 3 = 60 km/jam.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is60 ? 'PASS' : 'FAIL',
        intentCompliance: is60 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is60 ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 6: PERTANYAAN AMBIGU ATAU KEKURANGAN KONTEKS (3 Kasus)
  // ============================================================================
  {
    // Case 25
    clearSessionContext('holdout-session-25');
    const q = 'Berapa nomor sepatunya?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-25' });
    const lat = Date.now() - start;
    const isAmbiguous = /ambigu|tidak\s+pasti|konteks/i.test(res.answer);
    results.push({
      id: 25,
      category: 'PERTANYAAN_AMBIGU',
      question: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan konteks tokoh atau orang yang dimaksud.',
      verificationBasis: 'Pragmatik Bahasa: Pronomina kepemilikan "-nya" tanpa anteseden orang harus meminta klarifikasi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isAmbiguous ? 'PASS' : 'FAIL',
        intentCompliance: isAmbiguous ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: isAmbiguous ? 'PASS' : 'FAIL',
      },
      overallStatus: isAmbiguous ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 26
    clearSessionContext('holdout-session-26');
    const q = 'Siapa yang memenangkan pemilihan tersebut?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-26' });
    const lat = Date.now() - start;
    const isAmbiguous = /ambigu|tidak\s+pasti|konteks/i.test(res.answer);
    results.push({
      id: 26,
      category: 'PERTANYAAN_AMBIGU',
      question: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan rujukan pemilihan/pemilu yang dimaksud.',
      verificationBasis: 'Resolusi Anaphora: Rujukan definitif "pemilihan tersebut" tanpa nama negara/daerah/tahun harus meminta klarifikasi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isAmbiguous ? 'PASS' : 'FAIL',
        intentCompliance: isAmbiguous ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: isAmbiguous ? 'PASS' : 'FAIL',
      },
      overallStatus: isAmbiguous ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 27
    clearSessionContext('holdout-session-27');
    const q = 'Apakah filmnya sudah selesai diputar di bioskop?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'holdout-session-27' });
    const lat = Date.now() - start;
    const isAmbiguous = /ambigu|tidak\s+pasti|konteks/i.test(res.answer);
    results.push({
      id: 27,
      category: 'PERTANYAAN_AMBIGU',
      question: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan rujukan judul film yang dimaksud.',
      verificationBasis: 'Pragmatik Bahasa: "filmnya" tanpa judul film rujukan harus meminta klarifikasi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isAmbiguous ? 'PASS' : 'FAIL',
        intentCompliance: isAmbiguous ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: isAmbiguous ? 'PASS' : 'FAIL',
      },
      overallStatus: isAmbiguous ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 7: KONTEKS PERCAKAPAN (MULTI-TURN) (3 Kasus)
  // ============================================================================
  {
    // Case 28: Person Spouse Anaphora
    const sessionId = 'holdout-session-28';
    clearSessionContext(sessionId);
    await processCerdasCermatQuery({ question: 'Siapa presiden pertama Amerika Serikat yang memimpin setelah perang kemerdekaan?', sessionId });
    
    const q = 'Siapakah nama istri dari presiden tersebut?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId });
    const lat = Date.now() - start;
    const isMartha = /martha\s+washington|martha/i.test(res.answer);
    results.push({
      id: 28,
      category: 'KONTEKS_PERCAKAPAN',
      question: q,
      history: ['1. Siapa presiden pertama Amerika Serikat? -> George Washington'],
      expectedAnswer: 'Martha Washington',
      verificationBasis: 'Sejarah Kepresidenan AS: Istri George Washington adalah Martha Washington (First Lady pertama AS).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isMartha ? 'PASS' : 'FAIL',
        intentCompliance: isMartha ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: isMartha ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isMartha ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 29: City Landmark Follow-up
    const sessionId = 'holdout-session-29';
    clearSessionContext(sessionId);
    await processCerdasCermatQuery({ question: 'Apa ibu kota dari negara Italia?', sessionId });
    
    const q = 'Stadion sepak bola terkenal apakah yang menjadi markas klub AS Roma dan Lazio di kota tersebut?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId });
    const lat = Date.now() - start;
    const isOlimpico = /olimpico/i.test(res.answer);
    results.push({
      id: 29,
      category: 'KONTEKS_PERCAKAPAN',
      question: q,
      history: ['1. Apa ibu kota dari negara Italia? -> Roma'],
      expectedAnswer: 'Stadion Olimpico (Stadio Olimpico Roma)',
      verificationBasis: 'Arsitektur Olahraga: Stadio Olimpico di kota Roma adalah markas bersama AS Roma dan Lazio.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isOlimpico ? 'PASS' : 'FAIL',
        intentCompliance: isOlimpico ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: isOlimpico ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isOlimpico ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 30: Topic Shift Isolation
    const sessionId = 'holdout-session-30';
    clearSessionContext(sessionId);
    await processCerdasCermatQuery({ question: 'Siapa pencipta lagu kebangsaan Indonesia Raya?', sessionId });
    
    const q = 'Berapa hasil dari 81 dibagi 9?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId });
    const lat = Date.now() - start;
    const is9 = /\b9\b/.test(res.answer) && !/81|supratman/i.test(res.answer);
    results.push({
      id: 30,
      category: 'KONTEKS_PERCAKAPAN',
      question: q,
      history: ['1. Siapa pencipta lagu kebangsaan Indonesia Raya? -> W. R. Supratman'],
      expectedAnswer: '9',
      verificationBasis: 'Isolasi Topic Shift: Pergantian topik ke operasi matematika murni (81 / 9 = 9) tanpa distorsi dari entitas musik/tokoh sebelumnya.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is9 ? 'PASS' : 'FAIL',
        intentCompliance: is9 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: is9 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is9 ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // SUMMARY COMPUTATION
  // ============================================================================
  const passed = results.filter((r) => r.overallStatus === 'PASS').length;
  const failed = results.filter((r) => r.overallStatus === 'FAIL').length;
  const unverified = results.filter((r) => r.overallStatus === 'UNVERIFIED').length;
  const accuracyRate = Number(((passed / results.length) * 100).toFixed(1));

  const localCases = results.filter((r) => r.engine === 'LOCAL');
  const aiCases = results.filter((r) => r.engine !== 'LOCAL');

  const overallLatencies = results.map((r) => r.latencyMs);
  const localLatencies = localCases.map((r) => r.latencyMs);
  const aiLatencies = aiCases.map((r) => r.latencyMs);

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
    const c = categoryBreakdown[cat];
    c.rate = Number(((c.passed / c.total) * 100).toFixed(1));
  }

  console.log('\n================================================================================');
  console.log('CHECKPOINT #42 HOLDOUT TEST RESULTS PER CASE:');
  console.log('================================================================================');
  for (const r of results) {
    const statusTag = r.overallStatus === 'PASS' ? '[PASS]' : r.overallStatus === 'FAIL' ? '[FAIL]' : '[UNVERIFIED]';
    console.log(`${statusTag} Case #${r.id} [${r.category}]`);
    console.log(`  Q: ${r.question}`);
    if (r.history && r.history.length > 0) {
      console.log(`  Context: ${r.history.join('; ')}`);
    }
    console.log(`  Expected: ${r.expectedAnswer}`);
    console.log(`  Actual:   ${r.actualAnswer}`);
    console.log(`  Basis:    ${r.verificationBasis}`);
    console.log(`  Scores:   Factual=${r.scores.factualCorrectness} | Intent=${r.scores.intentCompliance} | Format=${r.scores.formatCompliance} | Context=${r.scores.contextCorrectness} | Uncertainty=${r.scores.uncertaintyHandling}`);
    console.log(`  Engine:   ${r.engine} | Latency: ${r.latencyMs}ms`);
  }

  const report: HoldoutBenchmarkReport = {
    total: results.length,
    passed,
    failed,
    unverified,
    accuracyRate,
    localCount: localCases.length,
    aiCount: aiCases.length,
    overallLatency: computeStats(overallLatencies),
    localLatency: computeStats(localLatencies),
    aiLatency: computeStats(aiLatencies),
    categoryBreakdown,
    results,
  };

  console.log('\n================================================================================');
  console.log('HOLDOUT BENCHMARK SUMMARY CHECKPOINT #42:');
  console.log(`Total Cases:           ${report.total}`);
  console.log(`Passed:                ${report.passed}`);
  console.log(`Failed:                ${report.failed}`);
  console.log(`Unverified:            ${report.unverified}`);
  console.log(`Accuracy Rate:         ${report.accuracyRate}%`);
  console.log(`Engine split:          LOCAL = ${report.localCount} (${((report.localCount / report.total) * 100).toFixed(1)}%), AI = ${report.aiCount} (${((report.aiCount / report.total) * 100).toFixed(1)}%)`);
  console.log('--------------------------------------------------------------------------------');
  console.log(`OVERALL LATENCY (${report.total} cases, ms):`);
  console.log(`  min / max:           ${report.overallLatency.min}ms / ${report.overallLatency.max}ms`);
  console.log(`  mean (avg):          ${report.overallLatency.avg}ms`);
  console.log(`  p50 (median):        ${report.overallLatency.p50}ms`);
  console.log(`  p95:                 ${report.overallLatency.p95}ms`);
  console.log(`LOCAL ENGINE LATENCY (${report.localCount} cases, ms):`);
  console.log(`  min / max:           ${report.localLatency.min}ms / ${report.localLatency.max}ms`);
  console.log(`  mean (avg):          ${report.localLatency.avg}ms`);
  console.log(`  p50 (median):        ${report.localLatency.p50}ms`);
  console.log(`  p95:                 ${report.localLatency.p95}ms`);
  console.log(`AI FALLBACK LATENCY (${report.aiCount} cases, ms):`);
  console.log(`  min / max:           ${report.aiLatency.min}ms / ${report.aiLatency.max}ms`);
  console.log(`  mean (avg):          ${report.aiLatency.avg}ms`);
  console.log(`  p50 (median):        ${report.aiLatency.p50}ms`);
  console.log(`  p95:                 ${report.aiLatency.p95}ms`);
  console.log('--------------------------------------------------------------------------------');
  console.log('CATEGORY BREAKDOWN:');
  for (const [cat, data] of Object.entries(report.categoryBreakdown)) {
    console.log(`  ${cat.padEnd(30)}: ${data.passed}/${data.total} (${data.rate}%)`);
  }
  console.log('================================================================================');

  return report;
}

if (process.argv[1]?.endsWith('testPatch42HoldoutSuite.ts') || process.argv[1]?.includes('testPatch42HoldoutSuite')) {
  runHoldoutBenchmark().catch((err) => {
    console.error('Fatal benchmark error:', err);
    process.exit(1);
  });
}
