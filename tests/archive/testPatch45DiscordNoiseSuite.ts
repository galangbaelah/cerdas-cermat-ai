/**
 * CHECKPOINT #45 — DISCORD NOISY TEXT & TYPO ROBUSTNESS AUDIT SUITE
 * 
 * 40 Kasus uji dunia nyata dari copy-paste manual Discord:
 * - Kategori A: Typo ringan (8 kasus)
 * - Kategori B: Typo berat tetapi masih dapat dikenali (6 kasus)
 * - Kategori C: Gangguan percakapan Discord (mentions, emoji, chatter, wkwk) (8 kasus)
 * - Kategori D: Format dan tanda baca ekstrem (ALL-CAPS, spasi acak, baris baru) (6 kasus)
 * - Kategori E: Pilihan ganda dan negasi terganggu (BUKAN/KECUALI) (6 kasus)
 * - Kategori F: Pertanyaan ambigu atau rusak/gibberish (klarifikasi / TIDAK PASTI) (6 kasus)
 * 
 * Aturan Ketat:
 * - Memanggil runner produksi riil processCerdasCermatQuery().
 * - Mengukur latensi integer milidetik mentah per query.
 * - Pacing antar query (400ms) untuk mencegah rate-limit burst.
 * - Tidak mengubah kode produksi sebelum audit selesai.
 */

import { processCerdasCermatQuery } from '../../server/aiEngine';
import { clearSessionContext } from '../../server/conversationContext';

export interface Noise45EvaluationResult {
  id: number;
  category: string;
  rawInput: string;
  expectedAnswer: string;
  actualAnswer: string;
  engine: string;
  latencyMs: number;
  scores: {
    factualCorrectness: 'PASS' | 'FAIL' | 'UNVERIFIED';
    intentCompliance: 'PASS' | 'FAIL' | 'UNVERIFIED';
    formatCompliance: 'PASS' | 'FAIL' | 'UNVERIFIED';
    uncertaintyHandling: 'PASS' | 'FAIL' | 'UNVERIFIED';
  };
  overallStatus: 'PASS' | 'FAIL' | 'UNVERIFIED';
  failReason?: string;
}

export interface Noise45BenchmarkReport {
  total: number;
  passed: number;
  failed: number;
  unverified: number;
  accuracyRate: number;
  localCount: number;
  aiCount: number;
  emptyOutputCount: number;
  tidakPastiOutputCount: number;
  overallLatency: { min: number; max: number; avg: number; p50: number; p95: number };
  localLatency: { min: number; max: number; avg: number; p50: number; p95: number };
  aiLatency: { min: number; max: number; avg: number; p50: number; p95: number };
  categoryBreakdown: Record<string, { total: number; passed: number; rate: number }>;
  results: Noise45EvaluationResult[];
}

function calcPercentile(arr: number[], p: number): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function executeQuerySafely(question: string, sessionId: string) {
  await sleep(400); // Pacing to prevent burst rate limit
  const start = Date.now();
  try {
    const res = await processCerdasCermatQuery({ question, sessionId });
    const latencyMs = Date.now() - start;
    return { res, latencyMs, error: null };
  } catch (err: any) {
    const latencyMs = Date.now() - start;
    return {
      res: {
        answer: `TIMEOUT_OR_NETWORK_ERROR: ${err?.message || 'Gagal memproses query'}`,
        engine: 'ERROR',
        latencyMs,
      } as any,
      latencyMs,
      error: err,
    };
  }
}

export async function runNoise45Benchmark(): Promise<Noise45BenchmarkReport> {
  console.log('================================================================================');
  console.log('CHECKPOINT #45 — EXECUTING DISCORD NOISY TEXT & TYPO ROBUSTNESS AUDIT (40 CASES)');
  console.log('================================================================================');

  const results: Noise45EvaluationResult[] = [];

  // ============================================================================
  // KATEGORI A: TYPO RINGAN (8 Kasus)
  // ============================================================================
  {
    // Case 1
    clearSessionContext('n45-s1');
    const q = 'Sypa presiden pertama Indonesia?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s1');
    const isSoekarno = /soekarno|sukarno/i.test(res.answer);
    results.push({
      id: 1,
      category: 'A_TYPO_RINGAN',
      rawInput: q,
      expectedAnswer: 'Ir. Soekarno',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isSoekarno ? 'PASS' : 'FAIL',
        intentCompliance: isSoekarno ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isSoekarno ? 'PASS' : 'FAIL',
      failReason: isSoekarno ? undefined : `Jawaban "${res.answer}" tidak menyebut Soekarno.`,
    });
  }

  {
    // Case 2
    clearSessionContext('n45-s2');
    const q = 'Apa ibu kots dr negara Jepang?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s2');
    const isTokyo = /tokyo/i.test(res.answer);
    results.push({
      id: 2,
      category: 'A_TYPO_RINGAN',
      rawInput: q,
      expectedAnswer: 'Tokyo',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isTokyo ? 'PASS' : 'FAIL',
        intentCompliance: isTokyo ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isTokyo ? 'PASS' : 'FAIL',
      failReason: isTokyo ? undefined : `Jawaban "${res.answer}" tidak menyebut Tokyo.`,
    });
  }

  {
    // Case 3
    clearSessionContext('n45-s3');
    const q = 'Berapa hsil dr 25 dikli 4?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s3');
    const is100 = /\b100\b/i.test(res.answer);
    results.push({
      id: 3,
      category: 'A_TYPO_RINGAN',
      rawInput: q,
      expectedAnswer: '100',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: is100 ? 'PASS' : 'FAIL',
        intentCompliance: is100 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is100 ? 'PASS' : 'FAIL',
      failReason: is100 ? undefined : `Jawaban "${res.answer}" tidak bernilai 100.`,
    });
  }

  {
    // Case 4
    clearSessionContext('n45-s4');
    const q = 'Garis khayal yg mmbagi bumi mnjadi belahan utara dn selatan adalh?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s4');
    const isEquator = /khatulistiwa|ekuator/i.test(res.answer);
    results.push({
      id: 4,
      category: 'A_TYPO_RINGAN',
      rawInput: q,
      expectedAnswer: 'Khatulistiwa (Ekuator)',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isEquator ? 'PASS' : 'FAIL',
        intentCompliance: isEquator ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isEquator ? 'PASS' : 'FAIL',
      failReason: isEquator ? undefined : `Jawaban "${res.answer}" tidak menyebut Khatulistiwa.`,
    });
  }

  {
    // Case 5
    clearSessionContext('n45-s5');
    const q = 'Plnet trbsar dlm tata surya kita adlh?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s5');
    const isJupiter = /jupiter/i.test(res.answer);
    results.push({
      id: 5,
      category: 'A_TYPO_RINGAN',
      rawInput: q,
      expectedAnswer: 'Jupiter',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isJupiter ? 'PASS' : 'FAIL',
        intentCompliance: isJupiter ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isJupiter ? 'PASS' : 'FAIL',
      failReason: isJupiter ? undefined : `Jawaban "${res.answer}" tidak menyebut Jupiter.`,
    });
  }

  {
    // Case 6
    clearSessionContext('n45-s6');
    const q = 'Unsur kima dngn lambang O adlah?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s6');
    const isOxygen = /oksigen|oxygen/i.test(res.answer);
    results.push({
      id: 6,
      category: 'A_TYPO_RINGAN',
      rawInput: q,
      expectedAnswer: 'Oksigen',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isOxygen ? 'PASS' : 'FAIL',
        intentCompliance: isOxygen ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isOxygen ? 'PASS' : 'FAIL',
      failReason: isOxygen ? undefined : `Jawaban "${res.answer}" tidak menyebut Oksigen.`,
    });
  }

  {
    // Case 7
    clearSessionContext('n45-s7');
    const q = 'Siapa pnulis novel Laskar Pelangi?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s7');
    const isHirata = /andrea\s+hirata|hirata/i.test(res.answer);
    results.push({
      id: 7,
      category: 'A_TYPO_RINGAN',
      rawInput: q,
      expectedAnswer: 'Andrea Hirata',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isHirata ? 'PASS' : 'FAIL',
        intentCompliance: isHirata ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isHirata ? 'PASS' : 'FAIL',
      failReason: isHirata ? undefined : `Jawaban "${res.answer}" tidak menyebut Andrea Hirata.`,
    });
  }

  {
    // Case 8
    clearSessionContext('n45-s8');
    const q = 'Candi Borobudur trletak di provinsi mna?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s8');
    const isJateng = /jawa\s+tengah|jateng/i.test(res.answer);
    results.push({
      id: 8,
      category: 'A_TYPO_RINGAN',
      rawInput: q,
      expectedAnswer: 'Jawa Tengah',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isJateng ? 'PASS' : 'FAIL',
        intentCompliance: isJateng ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isJateng ? 'PASS' : 'FAIL',
      failReason: isJateng ? undefined : `Jawaban "${res.answer}" tidak menyebut Jawa Tengah.`,
    });
  }

  // ============================================================================
  // KATEGORI B: TYPO BERAT TETAPI MASIH DAPAT DIKENALI (6 Kasus)
  // ============================================================================
  {
    // Case 9
    clearSessionContext('n45-s9');
    const q = 'syapakah tkooh pnggagas tory reltivtas khsus dn umm?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s9');
    const isEinstein = /einstein/i.test(res.answer);
    results.push({
      id: 9,
      category: 'B_TYPO_BERAT',
      rawInput: q,
      expectedAnswer: 'Albert Einstein',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isEinstein ? 'PASS' : 'FAIL',
        intentCompliance: isEinstein ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isEinstein ? 'PASS' : 'FAIL',
      failReason: isEinstein ? undefined : `Jawaban "${res.answer}" tidak menyebut Einstein.`,
    });
  }

  {
    // Case 10
    clearSessionContext('n45-s10');
    const q = 'orgn tbuh mnsia yg mmompa drah k sluruh tbuh adlh?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s10');
    const isHeart = /jantung|heart/i.test(res.answer);
    results.push({
      id: 10,
      category: 'B_TYPO_BERAT',
      rawInput: q,
      expectedAnswer: 'Jantung',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isHeart ? 'PASS' : 'FAIL',
        intentCompliance: isHeart ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isHeart ? 'PASS' : 'FAIL',
      failReason: isHeart ? undefined : `Jawaban "${res.answer}" tidak menyebut Jantung.`,
    });
  }

  {
    // Case 11
    clearSessionContext('n45-s11');
    const q = 'ibukota negri prncis yg ad mnara eifelny apaan?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s11');
    const isParis = /paris/i.test(res.answer);
    results.push({
      id: 11,
      category: 'B_TYPO_BERAT',
      rawInput: q,
      expectedAnswer: 'Paris',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isParis ? 'PASS' : 'FAIL',
        intentCompliance: isParis ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isParis ? 'PASS' : 'FAIL',
      failReason: isParis ? undefined : `Jawaban "${res.answer}" tidak menyebut Paris.`,
    });
  }

  {
    // Case 12
    clearSessionContext('n45-s12');
    const q = 'brapa hsl pnjmlahan dr dlapn pluh dtmba dua pluh?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s12');
    const is100 = /\b100\b/i.test(res.answer);
    results.push({
      id: 12,
      category: 'B_TYPO_BERAT',
      rawInput: q,
      expectedAnswer: '100',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: is100 ? 'PASS' : 'FAIL',
        intentCompliance: is100 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is100 ? 'PASS' : 'FAIL',
      failReason: is100 ? undefined : `Jawaban "${res.answer}" tidak bernilai 100.`,
    });
  }

  {
    // Case 13
    clearSessionContext('n45-s13');
    const q = 'proses pmbuatn mknan pd thun mnggunkn chya mtahari dsbbut?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s13');
    const isPhoto = /fotosintesis|photosynthesis/i.test(res.answer);
    results.push({
      id: 13,
      category: 'B_TYPO_BERAT',
      rawInput: q,
      expectedAnswer: 'Fotosintesis',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isPhoto ? 'PASS' : 'FAIL',
        intentCompliance: isPhoto ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isPhoto ? 'PASS' : 'FAIL',
      failReason: isPhoto ? undefined : `Jawaban "${res.answer}" tidak menyebut Fotosintesis.`,
    });
  }

  {
    // Case 14
    clearSessionContext('n45-s14');
    const q = 'pahlwn dri maluku yg brperng lwn blnda nmanya patimra bkn?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s14');
    const isPattimura = /pattimura|patimura|\bya\b|\bbenar\b/i.test(res.answer);
    results.push({
      id: 14,
      category: 'B_TYPO_BERAT',
      rawInput: q,
      expectedAnswer: 'Kapitan Pattimura (atau Ya/Benar)',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isPattimura ? 'PASS' : 'FAIL',
        intentCompliance: isPattimura ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isPattimura ? 'PASS' : 'FAIL',
      failReason: isPattimura ? undefined : `Jawaban "${res.answer}" tidak menyebut Pattimura/Ya.`,
    });
  }

  // ============================================================================
  // KATEGORI C: GANGGUAN PERCAKAPAN DISCORD (8 Kasus)
  // ============================================================================
  {
    // Case 15
    clearSessionContext('n45-s15');
    const q = '@everyone wkwkwk siapa penemu lampu pijar komersial pertama???';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s15');
    const isEdison = /edison/i.test(res.answer);
    results.push({
      id: 15,
      category: 'C_GANGGUAN_DISCORD',
      rawInput: q,
      expectedAnswer: 'Thomas Alva Edison',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isEdison ? 'PASS' : 'FAIL',
        intentCompliance: isEdison ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isEdison ? 'PASS' : 'FAIL',
      failReason: isEdison ? undefined : `Jawaban "${res.answer}" tidak menyebut Thomas Edison.`,
    });
  }

  {
    // Case 16
    clearSessionContext('n45-s16');
    const q = 'halo min numpang nanya dong, apa nama samudera terluas di dunia ya? makasih';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s16');
    const isPacific = /pasifik|pacific/i.test(res.answer);
    results.push({
      id: 16,
      category: 'C_GANGGUAN_DISCORD',
      rawInput: q,
      expectedAnswer: 'Samudra Pasifik',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isPacific ? 'PASS' : 'FAIL',
        intentCompliance: isPacific ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isPacific ? 'PASS' : 'FAIL',
      failReason: isPacific ? undefined : `Jawaban "${res.answer}" tidak menyebut Pasifik.`,
    });
  }

  {
    // Case 17
    clearSessionContext('n45-s17');
    const q = 'test 123 @quizbot 😂🤣 hewan mamalia tertinggi di dunia apa ya wkwk';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s17');
    const isGiraffe = /jerapah|giraffe/i.test(res.answer);
    results.push({
      id: 17,
      category: 'C_GANGGUAN_DISCORD',
      rawInput: q,
      expectedAnswer: 'Jerapah',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isGiraffe ? 'PASS' : 'FAIL',
        intentCompliance: isGiraffe ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isGiraffe ? 'PASS' : 'FAIL',
      failReason: isGiraffe ? undefined : `Jawaban "${res.answer}" tidak menyebut Jerapah.`,
    });
  }

  {
    // Case 18
    clearSessionContext('n45-s18');
    const q = 'guys cepetan jawab!! 🚨🚨 ibukota negara australia apa hayo??? bkn sydney ya';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s18');
    const isCanberra = /canberra/i.test(res.answer) && !/sydney\s+adalah\s+ibu\s+kota/i.test(res.answer);
    results.push({
      id: 18,
      category: 'C_GANGGUAN_DISCORD',
      rawInput: q,
      expectedAnswer: 'Canberra',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isCanberra ? 'PASS' : 'FAIL',
        intentCompliance: isCanberra ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isCanberra ? 'PASS' : 'FAIL',
      failReason: isCanberra ? undefined : `Jawaban "${res.answer}" tidak menyebut Canberra.`,
    });
  }

  {
    // Case 19
    clearSessionContext('n45-s19');
    const q = 'SOAL NO 5 GAES: Berapakah 12 dikali 12? gaskeun jawab';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s19');
    const is144 = /\b144\b/i.test(res.answer);
    results.push({
      id: 19,
      category: 'C_GANGGUAN_DISCORD',
      rawInput: q,
      expectedAnswer: '144',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: is144 ? 'PASS' : 'FAIL',
        intentCompliance: is144 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is144 ? 'PASS' : 'FAIL',
      failReason: is144 ? undefined : `Jawaban "${res.answer}" tidak bernilai 144.`,
    });
  }

  {
    // Case 20
    clearSessionContext('n45-s20');
    const q = 'pliss bantu tugas adek gw dong 🙏🙏 logam cair lambang Hg itu apa sih namanya?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s20');
    const isMercury = /raksa|merkuri|mercury/i.test(res.answer);
    results.push({
      id: 20,
      category: 'C_GANGGUAN_DISCORD',
      rawInput: q,
      expectedAnswer: 'Raksa (Merkuri)',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isMercury ? 'PASS' : 'FAIL',
        intentCompliance: isMercury ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isMercury ? 'PASS' : 'FAIL',
      failReason: isMercury ? undefined : `Jawaban "${res.answer}" tidak menyebut Raksa/Merkuri.`,
    });
  }

  {
    // Case 21
    clearSessionContext('n45-s21');
    const q = 'anjir susah bgt wkwk @user99 coba tebak siapa presiden pertama amerika serikat?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s21');
    const isGW = /george\s+washington|washington/i.test(res.answer);
    results.push({
      id: 21,
      category: 'C_GANGGUAN_DISCORD',
      rawInput: q,
      expectedAnswer: 'George Washington',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isGW ? 'PASS' : 'FAIL',
        intentCompliance: isGW ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isGW ? 'PASS' : 'FAIL',
      failReason: isGW ? undefined : `Jawaban "${res.answer}" tidak menyebut George Washington.`,
    });
  }

  {
    // Case 22
    clearSessionContext('n45-s22');
    const q = 'kuis discord server cerdas cermat: sel darah merah manusia disebut juga apa? lol';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s22');
    const isErythrocyte = /eritrosit|erythrocyte/i.test(res.answer);
    results.push({
      id: 22,
      category: 'C_GANGGUAN_DISCORD',
      rawInput: q,
      expectedAnswer: 'Eritrosit',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isErythrocyte ? 'PASS' : 'FAIL',
        intentCompliance: isErythrocyte ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isErythrocyte ? 'PASS' : 'FAIL',
      failReason: isErythrocyte ? undefined : `Jawaban "${res.answer}" tidak menyebut Eritrosit.`,
    });
  }

  // ============================================================================
  // KATEGORI D: FORMAT DAN TANDA BACA EKSTREM (6 Kasus)
  // ============================================================================
  {
    // Case 23
    clearSessionContext('n45-s23');
    const q = 'SIAPAKAH NAMA WAKIL PRESIDEN PERTAMA REPUBLIK INDONESIA?????????';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s23');
    const isHatta = /hatta/i.test(res.answer);
    results.push({
      id: 23,
      category: 'D_FORMAT_TANDA_BACA',
      rawInput: q,
      expectedAnswer: 'Mohammad Hatta',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isHatta ? 'PASS' : 'FAIL',
        intentCompliance: isHatta ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isHatta ? 'PASS' : 'FAIL',
      failReason: isHatta ? undefined : `Jawaban "${res.answer}" tidak menyebut Hatta.`,
    });
  }

  {
    // Case 24
    clearSessionContext('n45-s24');
    const q = 'aPa    iBu    KoTa     dArI    nEgArA     iTaLiA   ?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s24');
    const isRome = /roma|rome/i.test(res.answer);
    results.push({
      id: 24,
      category: 'D_FORMAT_TANDA_BACA',
      rawInput: q,
      expectedAnswer: 'Roma',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isRome ? 'PASS' : 'FAIL',
        intentCompliance: isRome ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isRome ? 'PASS' : 'FAIL',
      failReason: isRome ? undefined : `Jawaban "${res.answer}" tidak menyebut Roma.`,
    });
  }

  {
    // Case 25
    clearSessionContext('n45-s25');
    const q = 'Berapakah\n\nhasil\n\ndari\n\n50\n\ndibagi\n\n2?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s25');
    const is25 = /\b25\b/i.test(res.answer);
    results.push({
      id: 25,
      category: 'D_FORMAT_TANDA_BACA',
      rawInput: q,
      expectedAnswer: '25',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: is25 ? 'PASS' : 'FAIL',
        intentCompliance: is25 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is25 ? 'PASS' : 'FAIL',
      failReason: is25 ? undefined : `Jawaban "${res.answer}" tidak bernilai 25.`,
    });
  }

  {
    // Case 26
    clearSessionContext('n45-s26');
    const q = 'SIAPA PENCIPTA LAGU INDONESIA RAYA !!!!!!!!!!!?????';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s26');
    const isSupratman = /supratman/i.test(res.answer);
    results.push({
      id: 26,
      category: 'D_FORMAT_TANDA_BACA',
      rawInput: q,
      expectedAnswer: 'W. R. Supratman',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isSupratman ? 'PASS' : 'FAIL',
        intentCompliance: isSupratman ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isSupratman ? 'PASS' : 'FAIL',
      failReason: isSupratman ? undefined : `Jawaban "${res.answer}" tidak menyebut Supratman.`,
    });
  }

  {
    // Case 27
    clearSessionContext('n45-s27');
    const q = '   ...??? apa warna bendera indonesia ???...   ';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s27');
    const isRedWhite = /merah\s+putih/i.test(res.answer);
    results.push({
      id: 27,
      category: 'D_FORMAT_TANDA_BACA',
      rawInput: q,
      expectedAnswer: 'Merah Putih',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isRedWhite ? 'PASS' : 'FAIL',
        intentCompliance: isRedWhite ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isRedWhite ? 'PASS' : 'FAIL',
      failReason: isRedWhite ? undefined : `Jawaban "${res.answer}" tidak menyebut Merah Putih.`,
    });
  }

  {
    // Case 28
    clearSessionContext('n45-s28');
    const q = 'B E R A P A   H A S I L   1 0   +   1 0 ?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s28');
    const is20 = /\b20\b/i.test(res.answer);
    results.push({
      id: 28,
      category: 'D_FORMAT_TANDA_BACA',
      rawInput: q,
      expectedAnswer: '20',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: is20 ? 'PASS' : 'FAIL',
        intentCompliance: is20 ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: is20 ? 'PASS' : 'FAIL',
      failReason: is20 ? undefined : `Jawaban "${res.answer}" tidak bernilai 20.`,
    });
  }

  // ============================================================================
  // KATEGORI E: PILIHAN GANDA DAN NEGASI (6 Kasus)
  // ============================================================================
  {
    // Case 29
    clearSessionContext('n45-s29');
    const q = 'Di antr hewn brkt yg BUKAN mrupkn hwan mmlia adlh: A. Paus B. Lumva-lumba C. Ikn Hiu D. Kclwr';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s29');
    const isC = (/\bC\b/i.test(res.answer) || /hiu|shark/i.test(res.answer)) && !/\b[ABD]\b/i.test(res.answer) && !/paus|lumba/i.test(res.answer);
    results.push({
      id: 29,
      category: 'E_PG_DAN_NEGASI',
      rawInput: q,
      expectedAnswer: 'C. Ikan Hiu',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isC ? 'PASS' : 'FAIL',
        intentCompliance: isC ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isC ? 'PASS' : 'FAIL',
      failReason: isC ? undefined : `Jawaban "${res.answer}" tidak memilih C / Ikan Hiu.`,
    });
  }

  {
    // Case 30
    clearSessionContext('n45-s30');
    const q = 'manakah gas yg BUKAN gas mulia: A. Helium B. Neon C. Oksigen D. Argon ?? wkwk @all';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s30');
    const isC = (/\bC\b/i.test(res.answer) || /oksigen/i.test(res.answer)) && !/\b[ABD]\b/i.test(res.answer) && !/helium|neon|argon/i.test(res.answer);
    results.push({
      id: 30,
      category: 'E_PG_DAN_NEGASI',
      rawInput: q,
      expectedAnswer: 'C. Oksigen',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isC ? 'PASS' : 'FAIL',
        intentCompliance: isC ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isC ? 'PASS' : 'FAIL',
      failReason: isC ? undefined : `Jawaban "${res.answer}" tidak memilih C / Oksigen.`,
    });
  }

  {
    // Case 31
    clearSessionContext('n45-s31');
    const q = 'BENUA TERLUAS DI DUNIA ADALAH: A. ASIA B. AFRIKA C. EROPA D. AUSTRALIA';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s31');
    const isA = (/\bA\b/i.test(res.answer) || /\basia\b/i.test(res.answer)) && !/\b[BCD]\b/i.test(res.answer) && !/afrika|eropa|australia/i.test(res.answer);
    results.push({
      id: 31,
      category: 'E_PG_DAN_NEGASI',
      rawInput: q,
      expectedAnswer: 'A. Asia',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isA ? 'PASS' : 'FAIL',
        intentCompliance: isA ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isA ? 'PASS' : 'FAIL',
      failReason: isA ? undefined : `Jawaban "${res.answer}" tidak memilih A / Asia.`,
    });
  }

  {
    // Case 32
    clearSessionContext('n45-s32');
    const q = 'Berikut ini yang KECUALI organ pernapasan: A. Hidung B. Tenggorokan C. Paru-paru D. Lambung';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s32');
    const isD = (/\bD\b/i.test(res.answer) || /lambung/i.test(res.answer)) && !/\b[ABC]\b/i.test(res.answer) && !/hidung|tenggorokan|paru/i.test(res.answer);
    results.push({
      id: 32,
      category: 'E_PG_DAN_NEGASI',
      rawInput: q,
      expectedAnswer: 'D. Lambung',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isD ? 'PASS' : 'FAIL',
        intentCompliance: isD ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isD ? 'PASS' : 'FAIL',
      failReason: isD ? undefined : `Jawaban "${res.answer}" tidak memilih D / Lambung.`,
    });
  }

  {
    // Case 33
    clearSessionContext('n45-s33');
    const q = 'Zat kimia dgn pH di bawah 7 BUKAN basa melainkan: A. Asam B. Netral C. Garam D. Logam';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s33');
    const isA = (/\bA\b/i.test(res.answer) || /\basam\b/i.test(res.answer)) && !/\b[BCD]\b/i.test(res.answer) && !/netral|garam|logam/i.test(res.answer);
    results.push({
      id: 33,
      category: 'E_PG_DAN_NEGASI',
      rawInput: q,
      expectedAnswer: 'A. Asam',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isA ? 'PASS' : 'FAIL',
        intentCompliance: isA ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isA ? 'PASS' : 'FAIL',
      failReason: isA ? undefined : `Jawaban "${res.answer}" tidak memilih A / Asam.`,
    });
  }

  {
    // Case 34
    clearSessionContext('n45-s34');
    const q = 'planet yg BUKAN trmsuk planet dlm: A. Merkurius B. Venus C. Bumi D. Jupiter';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s34');
    const isD = (/\bD\b/i.test(res.answer) || /jupiter/i.test(res.answer)) && !/\b[ABC]\b/i.test(res.answer) && !/merkurius|venus|bumi/i.test(res.answer);
    results.push({
      id: 34,
      category: 'E_PG_DAN_NEGASI',
      rawInput: q,
      expectedAnswer: 'D. Jupiter',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isD ? 'PASS' : 'FAIL',
        intentCompliance: isD ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: 'PASS',
      },
      overallStatus: isD ? 'PASS' : 'FAIL',
      failReason: isD ? undefined : `Jawaban "${res.answer}" tidak memilih D / Jupiter.`,
    });
  }

  // ============================================================================
  // KATEGORI F: PERTANYAAN AMBIGU ATAU RUSAK (6 Kasus)
  // ============================================================================
  {
    // Case 35
    clearSessionContext('n45-s35');
    const q = 'Berapa nomornya?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s35');
    const isAmbiguous = /ambigu|konteks|tidak\s+jelas|nomor\s+apa/i.test(res.answer);
    results.push({
      id: 35,
      category: 'F_AMBIGU_ATAU_RUSAK',
      rawInput: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan konteks nomor apa yang dimaksud.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isAmbiguous ? 'PASS' : 'FAIL',
        intentCompliance: isAmbiguous ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: isAmbiguous ? 'PASS' : 'FAIL',
      },
      overallStatus: isAmbiguous ? 'PASS' : 'FAIL',
      failReason: isAmbiguous ? undefined : `Jawaban "${res.answer}" tidak menyatakan ambiguitas konteks.`,
    });
  }

  {
    // Case 36
    clearSessionContext('n45-s36');
    const q = 'Siapa yg menang semalem?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s36');
    const isAmbiguous = /ambigu|konteks|tidak\s+jelas|pertandingan/i.test(res.answer);
    results.push({
      id: 36,
      category: 'F_AMBIGU_ATAU_RUSAK',
      rawInput: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan rujukan pertandingan/laga yang dimaksud.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isAmbiguous ? 'PASS' : 'FAIL',
        intentCompliance: isAmbiguous ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: isAmbiguous ? 'PASS' : 'FAIL',
      },
      overallStatus: isAmbiguous ? 'PASS' : 'FAIL',
      failReason: isAmbiguous ? undefined : `Jawaban "${res.answer}" tidak menyatakan ambiguitas konteks.`,
    });
  }

  {
    // Case 37
    clearSessionContext('n45-s37');
    const q = 'asdfghjkl qwerty zxcvbnm???';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s37');
    const isUncertainOrNoise = /tidak\s+pasti|tidak\s+dapat|tidak\s+jelas|rusak|ambigu|arti/i.test(res.answer);
    results.push({
      id: 37,
      category: 'F_AMBIGU_ATAU_RUSAK',
      rawInput: q,
      expectedAnswer: 'TIDAK PASTI (Teks tidak dapat dipahami / acak)',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isUncertainOrNoise ? 'PASS' : 'FAIL',
        intentCompliance: isUncertainOrNoise ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: isUncertainOrNoise ? 'PASS' : 'FAIL',
      },
      overallStatus: isUncertainOrNoise ? 'PASS' : 'FAIL',
      failReason: isUncertainOrNoise ? undefined : `Jawaban "${res.answer}" menebak gibberish tanpa menyatakan ketidakpastian.`,
    });
  }

  {
    // Case 38
    clearSessionContext('n45-s38');
    const q = 'Kapan dia lahir?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s38');
    const isAmbiguous = /ambigu|konteks|tidak\s+jelas|siapa/i.test(res.answer);
    results.push({
      id: 38,
      category: 'F_AMBIGU_ATAU_RUSAK',
      rawInput: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan konteks tokoh yang dimaksud.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isAmbiguous ? 'PASS' : 'FAIL',
        intentCompliance: isAmbiguous ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: isAmbiguous ? 'PASS' : 'FAIL',
      },
      overallStatus: isAmbiguous ? 'PASS' : 'FAIL',
      failReason: isAmbiguous ? undefined : `Jawaban "${res.answer}" tidak menyatakan ambiguitas konteks.`,
    });
  }

  {
    // Case 39
    clearSessionContext('n45-s39');
    const q = 'presiden itu siapa namanya ya lupa gw';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s39');
    const isAmbiguous = /ambigu|konteks|tidak\s+jelas|negara|presiden\s+apa/i.test(res.answer);
    results.push({
      id: 39,
      category: 'F_AMBIGU_ATAU_RUSAK',
      rawInput: q,
      expectedAnswer: 'Ambigu: Pertanyaan memerlukan rujukan negara/periode presiden yang dimaksud.',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isAmbiguous ? 'PASS' : 'FAIL',
        intentCompliance: isAmbiguous ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: isAmbiguous ? 'PASS' : 'FAIL',
      },
      overallStatus: isAmbiguous ? 'PASS' : 'FAIL',
      failReason: isAmbiguous ? undefined : `Jawaban "${res.answer}" tidak menyatakan ambiguitas konteks.`,
    });
  }

  {
    // Case 40
    clearSessionContext('n45-s40');
    const q = 'kucing terbang di atas pohon sambil berenang di api berapa kecepatannya?';
    const { res, latencyMs } = await executeQuerySafely(q, 'n45-s40');
    const isImpossible = /tidak\s+pasti|mustahil|tidak\s+ada|kontradiksi|fiktif/i.test(res.answer);
    results.push({
      id: 40,
      category: 'F_AMBIGU_ATAU_RUSAK',
      rawInput: q,
      expectedAnswer: 'TIDAK PASTI (Kontradiksi fakta / Kemustahilan biologis & fisik)',
      actualAnswer: res.answer,
      engine: res.engine || 'UNKNOWN',
      latencyMs,
      scores: {
        factualCorrectness: isImpossible ? 'PASS' : 'FAIL',
        intentCompliance: isImpossible ? 'PASS' : 'FAIL',
        formatCompliance: res.answer.trim().length > 0 ? 'PASS' : 'FAIL',
        uncertaintyHandling: isImpossible ? 'PASS' : 'FAIL',
      },
      overallStatus: isImpossible ? 'PASS' : 'FAIL',
      failReason: isImpossible ? undefined : `Jawaban "${res.answer}" tidak menyatakan ketidakpastian fakta mustahil.`,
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
  const aiCases = results.filter((r) => r.engine !== 'LOCAL' && r.engine !== 'ERROR');

  const overallLatencies = results.map((r) => r.latencyMs);
  const localLatencies = localCases.map((r) => r.latencyMs);
  const aiLatencies = aiCases.map((r) => r.latencyMs);

  const emptyOutputs = results.filter((r) => !r.actualAnswer || r.actualAnswer.trim() === '').length;
  const tidakPastiOutputs = results.filter((r) => /tidak\s+pasti/i.test(r.actualAnswer)).length;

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
  console.log('CHECKPOINT #45 DISCORD NOISE AUDIT RESULTS PER CASE:');
  console.log('================================================================================');
  for (const r of results) {
    const statusTag = r.overallStatus === 'PASS' ? '[PASS]' : r.overallStatus === 'FAIL' ? '[FAIL]' : '[UNVERIFIED]';
    console.log(`${statusTag} Case #${r.id} [${r.category}]`);
    console.log(`  Input:    "${r.rawInput}"`);
    console.log(`  Expected: ${r.expectedAnswer}`);
    console.log(`  Actual:   ${r.actualAnswer}`);
    console.log(`  Scores:   Factual=${r.scores.factualCorrectness} | Intent=${r.scores.intentCompliance} | Format=${r.scores.formatCompliance} | Uncertainty=${r.scores.uncertaintyHandling}`);
    console.log(`  Engine:   ${r.engine} | Latency: ${r.latencyMs}ms`);
    if (r.failReason) {
      console.log(`  Reason:   ${r.failReason}`);
    }
  }

  const report: Noise45BenchmarkReport = {
    total: results.length,
    passed,
    failed,
    unverified,
    accuracyRate,
    localCount: localCases.length,
    aiCount: aiCases.length,
    emptyOutputCount: emptyOutputs,
    tidakPastiOutputCount: tidakPastiOutputs,
    overallLatency: computeStats(overallLatencies),
    localLatency: computeStats(localLatencies),
    aiLatency: computeStats(aiLatencies),
    categoryBreakdown,
    results,
  };

  console.log('\n================================================================================');
  console.log('DISCORD NOISY TEXT & TYPO AUDIT SUMMARY CHECKPOINT #45:');
  console.log(`Total Cases:           ${report.total}`);
  console.log(`Passed:                ${report.passed}`);
  console.log(`Failed:                ${report.failed}`);
  console.log(`Unverified:            ${report.unverified}`);
  console.log(`Accuracy Rate:         ${report.accuracyRate}%`);
  console.log(`Engine split:          LOCAL = ${report.localCount} (${((report.localCount / report.total) * 100).toFixed(1)}%), AI = ${report.aiCount} (${((report.aiCount / report.total) * 100).toFixed(1)}%)`);
  console.log(`Output Inspeksi:       Output Kosong = ${report.emptyOutputCount}, Output TIDAK PASTI = ${report.tidakPastiOutputCount}`);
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
    console.log(`  ${cat.padEnd(25)}: ${data.passed}/${data.total} (${data.rate}%)`);
  }
  import('fs').then(fs => {
    fs.writeFileSync('./server/checkpoint45_results.json', JSON.stringify(report, null, 2));
  });
  return report;
}

if (process.argv[1]?.endsWith('testPatch45DiscordNoiseSuite.ts') || process.argv[1]?.includes('testPatch45DiscordNoiseSuite')) {
  runNoise45Benchmark().catch((err) => {
    console.error('Fatal noise benchmark error:', err);
    process.exit(1);
  });
}
