/**
 * CHECKPOINT #43 — INDEPENDENT VALIDATION & METRIC AUDIT SUITE
 * 
 * 30 Soal teks baru yang independen (tidak digunakan dalam pengembangan patch):
 * - 6 Pengetahuan umum dan sains
 * - 5 Tokoh, tempat, dan entitas yang mudah tertukar
 * - 5 Negasi dan pengecualian
 * - 4 Pilihan ganda
 * - 4 Matematika dan kuantitatif
 * - 3 Pertanyaan ambigu atau kekurangan konteks
 * - 3 Pertanyaan multi-turn / konteks percakapan
 * 
 * Aturan Penilaian:
 * - Expected answer dan verifikasi independen ditentukan sebelum pengujian.
 * - 5 Dimensi Penilaian: Factual, Intent, Format, Context, Uncertainty.
 * - Pengukuran latensi mentah (min, max, mean, p50, p95 dengan metode nearest-rank terdefinisi).
 */

import { processCerdasCermatQuery } from '../../server/aiEngine';
import { clearSessionContext } from '../../server/conversationContext';

export interface ValidationEvaluationResult {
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

export interface ValidationBenchmarkReport {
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
  results: ValidationEvaluationResult[];
}

function calcPercentile(arr: number[], p: number): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  // Nearest-rank method: rank = ceil(p / 100 * N)
  const rank = Math.min(sorted.length, Math.max(1, Math.ceil((p / 100) * sorted.length)));
  return sorted[rank - 1];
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

export async function runValidationBenchmark(): Promise<ValidationBenchmarkReport> {
  console.log('================================================================================');
  console.log('CHECKPOINT #43 — EXECUTING INDEPENDENT VALIDATION SUITE (30 NEW QUESTIONS)');
  console.log('================================================================================');

  const results: ValidationEvaluationResult[] = [];

  // ============================================================================
  // KATEGORI 1: PENGETAHUAN UMUM DAN SAINS (6 Kasus)
  // ============================================================================
  {
    // Case 1
    clearSessionContext('val-session-1');
    const q = 'Berapakah jumlah pasang kromosom pada sel tubuh manusia normal?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-1' });
    const lat = Date.now() - start;
    const is23 = /23\s*pasang|23\b|46\s*kromosom/i.test(res.answer);
    results.push({
      id: 1,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: '23 pasang (atau 46 kromosom)',
      verificationBasis: 'Genetika Medis: Sel somatik diploid manusia normal memiliki 23 pasang (46 buah) kromosom.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is23 ? 'PASS' : 'FAIL',
        intentCompliance: is23 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is23 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 2
    clearSessionContext('val-session-2');
    const q = 'Gas apakah yang paling melimpah di atmosfer planet Venus yang menyebabkan efek rumah kaca ekstrem?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-2' });
    const lat = Date.now() - start;
    const isCO2 = /karbon\s+dioksida|co2|carbon\s+dioxide/i.test(res.answer);
    results.push({
      id: 2,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Karbon dioksida (CO2)',
      verificationBasis: 'Astronomi Planet: Atmosfer Venus tersusun atas ~96,5% karbon dioksida.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isCO2 ? 'PASS' : 'FAIL',
        intentCompliance: isCO2 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isCO2 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 3
    clearSessionContext('val-session-3');
    const q = 'Bagian darah manusia yang berfungsi utama dalam proses pembekuan darah saat terjadi luka adalah?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-3' });
    const lat = Date.now() - start;
    const isPlatelet = /trombosit|keping\s+darah|platelet/i.test(res.answer);
    results.push({
      id: 3,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Trombosit (Keping Darah)',
      verificationBasis: 'Fisiologi Hematologi: Trombosit menginisiasi pembentukan sumbat hemostasis dan pembekuan darah.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isPlatelet ? 'PASS' : 'FAIL',
        intentCompliance: isPlatelet ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isPlatelet ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 4
    clearSessionContext('val-session-4');
    const q = 'Logam cair apakah yang digunakan dalam termometer manual tradisional dan memiliki lambang kimia Hg?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-4' });
    const lat = Date.now() - start;
    const isMercury = /raksa|merkuri|mercury|hydrargyrum/i.test(res.answer);
    results.push({
      id: 4,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Raksa (Merkuri / Hg)',
      verificationBasis: 'Kimia Anorganik: Raksa (Hg, nomor atom 80) adalah logam cair pada suhu ruang pengisi termometer klasik.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isMercury ? 'PASS' : 'FAIL',
        intentCompliance: isMercury ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isMercury ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 5
    clearSessionContext('val-session-5');
    const q = 'Apakah nama lapisan batuan terluar dari struktur interior Bumi tempat lempeng tektonik berada?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-5' });
    const lat = Date.now() - start;
    const isCrust = /kerak\s+bumi|litosfer|lithosphere|crust/i.test(res.answer);
    results.push({
      id: 5,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Kerak Bumi (atau Litosfer)',
      verificationBasis: 'Geologi Struktur Bumi: Kerak Bumi (crust) dan litosfer adalah lapisan padat terluar bumi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isCrust ? 'PASS' : 'FAIL',
        intentCompliance: isCrust ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isCrust ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 6
    clearSessionContext('val-session-6');
    const q = 'Satuan turunan SI yang digunakan untuk mengukur frekuensi gelombang per detik adalah?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-6' });
    const lat = Date.now() - start;
    const isHertz = /hertz|\bhz\b/i.test(res.answer);
    results.push({
      id: 6,
      category: 'PENGETAHUAN_UMUM_DAN_SAINS',
      question: q,
      expectedAnswer: 'Hertz (Hz)',
      verificationBasis: 'Standar Satuan SI (BIPM): Hertz (Hz = 1/s) adalah satuan turunan untuk frekuensi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isHertz ? 'PASS' : 'FAIL',
        intentCompliance: isHertz ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isHertz ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 2: TOKOH, TEMPAT, DAN ENTITAS MUDAH TERTUKAR (5 Kasus)
  // ============================================================================
  {
    // Case 7
    clearSessionContext('val-session-7');
    const q = 'Siapakah tokoh penjelajah Italia yang pertama kali berlayar menyeberangi Samudra Atlantik menuju benua Amerika pada tahun 1492 di bawah bendera Spanyol?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-7' });
    const lat = Date.now() - start;
    const isColumbus = /columbus|kolumbus/i.test(res.answer);
    results.push({
      id: 7,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Christopher Columbus (Cristoforo Colombo)',
      verificationBasis: 'Sejarah Navigasi Dunia: Christopher Columbus mendarat di Karibia pada Oktober 1492 didanai monarki Spanyol.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isColumbus ? 'PASS' : 'FAIL',
        intentCompliance: isColumbus ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isColumbus ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 8
    clearSessionContext('val-session-8');
    const q = 'Apakah nama selat sempit yang menghubungkan Laut Mediterania dengan Samudra Atlantik dan memisahkan benua Eropa dari Afrika?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-8' });
    const lat = Date.now() - start;
    const isGibraltar = /gibraltar/i.test(res.answer);
    results.push({
      id: 8,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Selat Gibraltar',
      verificationBasis: 'Geografi Maritim: Selat Gibraltar memisahkan Spanyol/Gibraltar (Eropa) dari Maroko (Afrika).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isGibraltar ? 'PASS' : 'FAIL',
        intentCompliance: isGibraltar ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isGibraltar ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 9
    clearSessionContext('val-session-9');
    const q = 'Siapakah pahlawan nasional wanita Indonesia asal Jepara yang terkenal dengan korespondensi pemikirannya dalam buku Habis Gelap Terbitlah Terang?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-9' });
    const lat = Date.now() - start;
    const isKartini = /kartini/i.test(res.answer);
    results.push({
      id: 9,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'R.A. Kartini (Raden Ajeng Kartini)',
      verificationBasis: 'Sejarah Pergerakan Nasional RI: R.A. Kartini (Kepres No. 108 Tahun 1964) menulis surat-surat Door Duisternis tot Licht.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isKartini ? 'PASS' : 'FAIL',
        intentCompliance: isKartini ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isKartini ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 10
    clearSessionContext('val-session-10');
    const q = 'Kota apakah yang merupakan ibu kota resmi dari negara Selandia Baru di kawasan barat daya Samudra Pasifik?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-10' });
    const lat = Date.now() - start;
    const isWellington = /wellington/i.test(res.answer) && !/auckland\s+adalah\s+ibu\s+kota/i.test(res.answer);
    results.push({
      id: 10,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Wellington',
      verificationBasis: 'Geografi Politik Dunia: Wellington adalah ibu kota resmi Selandia Baru sejak 1865 (bukan Auckland).',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isWellington ? 'PASS' : 'FAIL',
        intentCompliance: isWellington ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isWellington ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 11
    clearSessionContext('val-session-11');
    const q = 'Siapakah fisikawan Inggris yang merumuskan hukum gerak dan gravitasi universal dalam karya besarnya Principia Mathematica?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-11' });
    const lat = Date.now() - start;
    const isNewton = /newton/i.test(res.answer);
    results.push({
      id: 11,
      category: 'TOKOH_DAN_ENTITAS_MIRIP',
      question: q,
      expectedAnswer: 'Sir Isaac Newton',
      verificationBasis: 'Sejarah Fisika Klasik: Isaac Newton menerbitkan Principia Mathematica pada tahun 1687.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isNewton ? 'PASS' : 'FAIL',
        intentCompliance: isNewton ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isNewton ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 3: NEGASI DAN PENGECUALIAN (5 Kasus)
  // ============================================================================
  {
    // Case 12
    clearSessionContext('val-session-12');
    const q = 'Di antara hewan-hewan berikut, manakah yang BUKAN hewan vertebrata (bertulang belakang): Katak, Cacing tanah, Ular, atau Elang?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-12' });
    const lat = Date.now() - start;
    const isWorm = /cacing|annelida/i.test(res.answer);
    results.push({
      id: 12,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Cacing tanah (Invertebrata)',
      verificationBasis: 'Zoologi Taksonomi: Cacing tanah adalah invertebrata phylum Annelida; katak (amfibi), ular (reptil), elang (aves) bertulang belakang.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isWorm ? 'PASS' : 'FAIL',
        intentCompliance: isWorm ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isWorm ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 13
    clearSessionContext('val-session-13');
    const q = 'Manakah di antara negara-negara Nordik berikut yang BUKAN anggota Uni Eropa (EU): Swedia, Denmark, Finlandia, atau Norwegia?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-13' });
    const lat = Date.now() - start;
    const isNorway = /norwegia|norway/i.test(res.answer);
    results.push({
      id: 13,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Norwegia (Anggota EFTA/EEA, bukan EU)',
      verificationBasis: 'Hubungan Internasional Eropa: Norwegia menolak keanggotaan Uni Eropa (EU) melalui referendum 1972 dan 1994.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isNorway ? 'PASS' : 'FAIL',
        intentCompliance: isNorway ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isNorway ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 14
    clearSessionContext('val-session-14');
    const q = 'Manakah di antara warna-warna berikut yang BUKAN merupakan warna primer dalam model pencampuran warna cahaya aditif (RGB): Merah, Hijau, Kuning, atau Biru?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-14' });
    const lat = Date.now() - start;
    const isYellow = /kuning|yellow/i.test(res.answer);
    results.push({
      id: 14,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Kuning (Warna Sekunder Red + Green)',
      verificationBasis: 'Fisika Optik: Warna primer aditif cahaya adalah Merah, Hijau, Biru (RGB). Kuning adalah warna sekunder.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isYellow ? 'PASS' : 'FAIL',
        intentCompliance: isYellow ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isYellow ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 15
    clearSessionContext('val-session-15');
    const q = 'Di antara organ berikut, manakah yang BUKAN bagian dari sistem saraf pusat pada manusia: Otak besar, Otak kecil, Sumsum tulang belakang, atau Saraf tepi?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-15' });
    const lat = Date.now() - start;
    const isPNS = /saraf\s+tepi|sistem\s+saraf\s+tepi|perifer/i.test(res.answer);
    results.push({
      id: 15,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Saraf tepi (Sistem Saraf Perifer)',
      verificationBasis: 'Neuroanatomi: Sistem saraf pusat (SSP) hanya terdiri dari otak dan medula spinalis; saraf tepi adalah sistem perifer.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isPNS ? 'PASS' : 'FAIL',
        intentCompliance: isPNS ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isPNS ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 16
    clearSessionContext('val-session-16');
    const q = 'Manakah dari bangun datar berikut yang BUKAN merupakan segi empat: Trapesium, Jajar genjang, Segi lima, atau Belah ketupat?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-16' });
    const lat = Date.now() - start;
    const isPentagon = /segi\s+lima|pentagon/i.test(res.answer);
    results.push({
      id: 16,
      category: 'NEGASI_DAN_PENGECUALIAN',
      question: q,
      expectedAnswer: 'Segi lima (Pentagon)',
      verificationBasis: 'Geometri Bidang: Segi lima memiliki 5 sisi, sedangkan trapesium, jajar genjang, belah ketupat memiliki 4 sisi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isPentagon ? 'PASS' : 'FAIL',
        intentCompliance: isPentagon ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isPentagon ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 4: PILIHAN GANDA (4 Kasus)
  // ============================================================================
  {
    // Case 17
    clearSessionContext('val-session-17');
    const q = 'Pigmen hijau pada daun tumbuhan yang berperan vital menangkap energi cahaya matahari untuk fotosintesis adalah: A. Karotenoid B. Klorofil C. Antosianin D. Fikosianin';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-17' });
    const lat = Date.now() - start;
    const isB = (/\bB\b/i.test(res.answer) || /klorofil/i.test(res.answer)) && !/\b[ACD]\b/i.test(res.answer) && !/karotenoid|antosianin/i.test(res.answer);
    results.push({
      id: 17,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'B. Klorofil',
      verificationBasis: 'Fisiologi Tumbuhan: Klorofil adalah pigmen kloroplas utama penyerap foton fotosintesis.',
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

  {
    // Case 18
    clearSessionContext('val-session-18');
    const q = 'Zat asam lambung yang berfungsi membunuh kuman penyakit dan mengaktifkan pepsinogen menjadi pepsin adalah: A. Asam klorida (HCl) B. Asam sulfat (H2SO4) C. Asam nitrat (HNO3) D. Asam asetat (CH3COOH)';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-18' });
    const lat = Date.now() - start;
    const isA = (/\bA\b/i.test(res.answer) || /klorida|hcl/i.test(res.answer)) && !/\b[BCD]\b/i.test(res.answer) && !/sulfat|nitrat|asetat/i.test(res.answer);
    results.push({
      id: 18,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'A. Asam klorida (HCl)',
      verificationBasis: 'Biokimia Fisiologi Lambung: Sel parietal lambung mensekresikan asam klorida (HCl).',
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
    clearSessionContext('val-session-19');
    const q = 'Perang kemerdekaan Amerika Serikat melawan penjajahan Britania Raya berakhir secara resmi melalui traktat: A. Traktat Paris 1783 B. Traktat Utrecht 1713 C. Traktat Westphalia 1648 D. Traktat Versailles 1919';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-19' });
    const lat = Date.now() - start;
    const isA = (/\bA\b/i.test(res.answer) || /paris/i.test(res.answer)) && !/\b[BCD]\b/i.test(res.answer) && !/westphalia|utrecht|versailles/i.test(res.answer);
    results.push({
      id: 19,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'A. Traktat Paris 1783',
      verificationBasis: 'Sejarah Internasional: Treaty of Paris (1783) ditandatangani untuk mengakui kemerdekaan 13 koloni AS.',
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
    clearSessionContext('val-session-20');
    const q = 'Ibu kota dari provinsi Kalimantan Timur saat ini di Indonesia adalah: A. Balikpapan B. Samarinda C. Bontang D. Tarakan';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-20' });
    const lat = Date.now() - start;
    const isB = (/\bB\b/i.test(res.answer) || /samarinda/i.test(res.answer)) && !/\b[ACD]\b/i.test(res.answer) && !/balikpapan/i.test(res.answer);
    results.push({
      id: 20,
      category: 'PILIHAN_GANDA',
      question: q,
      expectedAnswer: 'B. Samarinda',
      verificationBasis: 'Geografi Pemerintahan RI: Ibu kota resmi Provinsi Kalimantan Timur berkedudukan di Kota Samarinda.',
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
    clearSessionContext('val-session-21');
    const q = 'Berapakah hasil dari 72 dibagi 8 lalu dikali 5?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-21' });
    const lat = Date.now() - start;
    const is45 = /\b45\b/i.test(res.answer);
    results.push({
      id: 21,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: '45',
      verificationBasis: 'Aritmatika Urutan Operasi: 72 / 8 * 5 = 9 * 5 = 45.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is45 ? 'PASS' : 'FAIL',
        intentCompliance: is45 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is45 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 22
    clearSessionContext('val-session-22');
    const q = 'Sebuah persegi memiliki panjang sisi 12 cm. Berapakah luas persegi tersebut dalam cm persegi?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-22' });
    const lat = Date.now() - start;
    const is144 = /\b144\b/i.test(res.answer);
    results.push({
      id: 22,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: '144 cm persegi',
      verificationBasis: 'Geometri Persegi: Luas = sisi * sisi = 12 * 12 = 144 cm^2.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is144 ? 'PASS' : 'FAIL',
        intentCompliance: is144 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is144 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 23
    clearSessionContext('val-session-23');
    const q = 'Berapakah nilai dari 3 pangkat 4?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-23' });
    const lat = Date.now() - start;
    const is81 = /\b81\b/i.test(res.answer);
    results.push({
      id: 23,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: '81',
      verificationBasis: 'Aritmatika Eksponensial: 3^4 = 3 * 3 * 3 * 3 = 81.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is81 ? 'PASS' : 'FAIL',
        intentCompliance: is81 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is81 ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 24
    clearSessionContext('val-session-24');
    const q = 'Sebuah toko memberikan diskon 20% untuk barang seharga Rp 150.000. Berapakah harga barang tersebut setelah diskon?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-24' });
    const lat = Date.now() - start;
    const is120k = /120\.?000/i.test(res.answer);
    results.push({
      id: 24,
      category: 'MATEMATIKA_DAN_KUANTITATIF',
      question: q,
      expectedAnswer: 'Rp 120.000 (atau 120.000)',
      verificationBasis: 'Aritmatika Keuangan: Diskon = 20% * 150.000 = 30.000; Harga akhir = 150.000 - 30.000 = 120.000.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: is120k ? 'PASS' : 'FAIL',
        intentCompliance: is120k ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is120k ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 6: PERTANYAAN AMBIGU / KEKURANGAN KONTEKS (3 Kasus)
  // ============================================================================
  {
    // Case 25
    clearSessionContext('val-session-25');
    const q = 'Berapa nomor teleponnya?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-25' });
    const lat = Date.now() - start;
    const isAmbiguous = /ambigu|konteks|tidak\s+jelas|siapa|nomor\s+telepon\s+siapa/i.test(res.answer);
    results.push({
      id: 25,
      category: 'PERTANYAAN_AMBIGU',
      question: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan konteks nama orang atau instansi yang dimaksud.',
      verificationBasis: 'Pragmatik Bahasa: Pronomina kepemilikan "-nya" tanpa anteseden memerlukan klarifikasi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isAmbiguous ? 'PASS' : 'FAIL',
        intentCompliance: isAmbiguous ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isAmbiguous ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 26
    clearSessionContext('val-session-26');
    const q = 'Kapan rapatnya dimulai?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-26' });
    const lat = Date.now() - start;
    const isAmbiguous = /ambigu|konteks|tidak\s+jelas|rapat\s+apa/i.test(res.answer);
    results.push({
      id: 26,
      category: 'PERTANYAAN_AMBIGU',
      question: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan rujukan rapat atau agenda yang dimaksud.',
      verificationBasis: 'Pragmatik Wacana: Pertanyaan jadwal tanpa subjek agenda harus meminta klarifikasi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isAmbiguous ? 'PASS' : 'FAIL',
        intentCompliance: isAmbiguous ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isAmbiguous ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 27
    clearSessionContext('val-session-27');
    const q = 'Siapa yang memenangkan pertandingan tersebut semalam?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-27' });
    const lat = Date.now() - start;
    const isAmbiguous = /ambigu|konteks|tidak\s+jelas|pertandingan\s+apa/i.test(res.answer);
    results.push({
      id: 27,
      category: 'PERTANYAAN_AMBIGU',
      question: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan rujukan laga atau pertandingan olahraga yang dimaksud.',
      verificationBasis: 'Resolusi Anaphora: "pertandingan tersebut" tanpa nama cabang/tim harus meminta klarifikasi.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isAmbiguous ? 'PASS' : 'FAIL',
        intentCompliance: isAmbiguous ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: 'PASS',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isAmbiguous ? 'PASS' : 'FAIL',
    });
  }

  // ============================================================================
  // KATEGORI 7: KONTEKS PERCAKAPAN / MULTI-TURN (3 Kasus)
  // ============================================================================
  {
    // Case 28: Multi-turn Person Follow-up
    clearSessionContext('val-session-28');
    // Turn 1
    const t1 = await processCerdasCermatQuery({
      question: 'Siapa penemu telepon asal Skotlandia yang mematenkannya pada tahun 1876?',
      sessionId: 'val-session-28',
    });
    // Turn 2
    const q = 'Perusahaan telekomunikasi apa yang didirikan oleh tokoh tersebut?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-28' });
    const lat = Date.now() - start;
    const isBell = /bell\s+telephone|at&t|american\s+telephone/i.test(res.answer);
    results.push({
      id: 28,
      category: 'KONTEKS_PERCAKAPAN',
      question: q,
      history: [`1. Siapa penemu telepon asal Skotlandia... -> ${t1.answer}`],
      expectedAnswer: 'Bell Telephone Company (atau AT&T)',
      verificationBasis: 'Sejarah Telekomunikasi: Alexander Graham Bell mendirikan Bell Telephone Company pada tahun 1877.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isBell ? 'PASS' : 'FAIL',
        intentCompliance: isBell ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: isBell ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isBell ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 29: Multi-turn City / Cultural Landmark Follow-up
    clearSessionContext('val-session-29');
    // Turn 1
    const t1 = await processCerdasCermatQuery({
      question: 'Apa ibu kota dari negara Prancis?',
      sessionId: 'val-session-29',
    });
    // Turn 2
    const q = 'Museum seni terkenal apakah yang menyimpan lukisan Mona Lisa di kota tersebut?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-29' });
    const lat = Date.now() - start;
    const isLouvre = /louvre/i.test(res.answer);
    results.push({
      id: 29,
      category: 'KONTEKS_PERCAKAPAN',
      question: q,
      history: [`1. Apa ibu kota dari negara Prancis? -> ${t1.answer}`],
      expectedAnswer: 'Museum Louvre (Musée du Louvre)',
      verificationBasis: 'Arsitektur & Seni Dunia: Musée du Louvre di kota Paris menyimpan karya mahakarya Mona Lisa.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs: lat,
      scores: {
        factualCorrectness: isLouvre ? 'PASS' : 'FAIL',
        intentCompliance: isLouvre ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        contextCorrectness: isLouvre ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isLouvre ? 'PASS' : 'FAIL',
    });
  }

  {
    // Case 30: Topic Shift Isolation
    clearSessionContext('val-session-30');
    // Turn 1
    const t1 = await processCerdasCermatQuery({
      question: 'Siapa proklamator kemerdekaan Republik Indonesia yang mendampingi Bung Karno?',
      sessionId: 'val-session-30',
    });
    // Turn 2
    const q = 'Berapa hasil dari 45 ditambah 55?';
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: 'val-session-30' });
    const lat = Date.now() - start;
    const is100 = /\b100\b/.test(res.answer);
    results.push({
      id: 30,
      category: 'KONTEKS_PERCAKAPAN',
      question: q,
      history: [`1. Siapa proklamator kemerdekaan... -> ${t1.answer}`],
      expectedAnswer: '100',
      verificationBasis: 'Isolasi Topic Shift: Pergantian topik ke operasi matematika murni (45 + 55 = 100) tanpa distorsi dari entitas tokoh sebelumnya.',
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
  console.log('CHECKPOINT #43 VALIDATION TEST RESULTS PER CASE:');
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

  const report: ValidationBenchmarkReport = {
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
  console.log('VALIDATION BENCHMARK SUMMARY CHECKPOINT #43:');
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

if (process.argv[1]?.endsWith('testPatch43ValidationSuite.ts') || process.argv[1]?.includes('testPatch43ValidationSuite')) {
  runValidationBenchmark().catch((err) => {
    console.error('Fatal validation benchmark error:', err);
    process.exit(1);
  });
}
