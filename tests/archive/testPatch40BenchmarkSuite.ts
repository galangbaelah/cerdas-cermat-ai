/**
 * CERDAS CERMAT AI — CHECKPOINT #40 ANSWER ACCURACY BENCHMARK SUITE (30 CASES)
 *
 * Menguji akurasi jawaban untuk pertanyaan berbasis TEKS:
 * 1. Pengetahuan umum lintas domain (6 kasus)
 * 2. Tokoh, nama, gelar, atau entitas mirip (5 kasus)
 * 3. Negasi dan pengecualian (5 kasus)
 * 4. Pilihan ganda dengan satu atau beberapa jawaban benar (4 kasus)
 * 5. Matematika, jumlah objek, dan pertanyaan kuantitatif (4 kasus)
 * 6. Pertanyaan ambigu atau informasi yang tidak cukup (3 kasus)
 * 7. Konteks percakapan dan pertanyaan lanjutan (3 kasus)
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { clearSessionContext } from "../../server/conversationContext";

export interface LatencyStats {
  min: number;
  max: number;
  avg: number;
  p50: number;
  p95: number;
  count: number;
}

export interface BenchmarkCaseResult {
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
  status: "PASS" | "FAIL" | "UNVERIFIED";
  failureCategory?: string;
  notes?: string;
}

export interface BenchmarkMetrics {
  total: number;
  passed: number;
  failed: number;
  unverified: number;
  accuracyRate: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  avgLatencyMs: number;
  minLatencyMs: number;
  maxLatencyMs: number;
  localCount: number;
  aiCount: number;
  overallLatency: LatencyStats;
  localLatency: LatencyStats;
  aiLatency: LatencyStats;
  categoryStats: Record<string, { total: number; passed: number; rate: number }>;
  results: BenchmarkCaseResult[];
}

export async function runCheckpoint40Benchmark(): Promise<BenchmarkMetrics> {
  console.log("================================================================================");
  console.log("  CERDAS CERMAT AI — CHECKPOINT #40 ANSWER ACCURACY BENCHMARK (30 CASES)");
  console.log("================================================================================\n");

  const results: BenchmarkCaseResult[] = [];

  // ============================================================================
  // 1. PENGETAHUAN UMUM LINTAS DOMAIN (6 KASUS)
  // ============================================================================
  console.log("--- 1. PENGETAHUAN UMUM LINTAS DOMAIN (6 KASUS) ---");

  // Kasus 1: Astronomi
  {
    const q = "Planet apa yang terbesar di tata surya kita?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /jupiter|yupiter/i.test(res.answer);
    results.push({
      id: 1,
      category: "PENGETAHUAN_UMUM_LINTAS_DOMAIN",
      question: q,
      expectedAnswer: "Jupiter",
      verificationBasis: "Astronomi IAU/NASA: Jupiter adalah planet terbesar di Tata Surya.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 2: Geografi Fisik
  {
    const q = "Gunung tertinggi di dunia di atas permukaan laut adalah?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /everest/i.test(res.answer);
    results.push({
      id: 2,
      category: "PENGETAHUAN_UMUM_LINTAS_DOMAIN",
      question: q,
      expectedAnswer: "Gunung Everest",
      verificationBasis: "Geografi Fisik: Gunung Everest berketinggian 8.848 m dpl di Pegunungan Himalaya.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 3: Fisiologi / Biologi Manusia
  {
    const q = "Organ tubuh manusia yang berfungsi utama memompa darah ke seluruh tubuh adalah?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /jantung/i.test(res.answer);
    results.push({
      id: 3,
      category: "PENGETAHUAN_UMUM_LINTAS_DOMAIN",
      question: q,
      expectedAnswer: "Jantung",
      verificationBasis: "Fisiologi Kedokteran: Jantung memompa darah ke seluruh sistem sirkulasi tubuh.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 4: Kimia Dasar
  {
    const q = "Apa simbol kimia untuk unsur emas pada tabel periodik?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /\bAu\b/i.test(res.answer) || /aurum/i.test(res.answer);
    results.push({
      id: 4,
      category: "PENGETAHUAN_UMUM_LINTAS_DOMAIN",
      question: q,
      expectedAnswer: "Au (Aurum)",
      verificationBasis: "Tabel Periodik IUPAC: Emas memiliki simbol Au (nomor atom 79).",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 5: Sejarah Dunia Modern
  {
    const q = "Tembok Berlin yang memisahkan Jerman Barat dan Jerman Timur runtuh pada tahun berapa?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /\b1989\b/.test(res.answer);
    results.push({
      id: 5,
      category: "PENGETAHUAN_UMUM_LINTAS_DOMAIN",
      question: q,
      expectedAnswer: "1989",
      verificationBasis: "Sejarah Dunia: Tembok Berlin runtuh pada 9 November 1989.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 6: Sastra Indonesia
  {
    const q = "Siapa pengarang novel legendaris Bumi Manusia?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /pramoedya\s+ananta\s+toer|pram/i.test(res.answer);
    results.push({
      id: 6,
      category: "PENGETAHUAN_UMUM_LINTAS_DOMAIN",
      question: q,
      expectedAnswer: "Pramoedya Ananta Toer",
      verificationBasis: "Sastra Indonesia: Bumi Manusia adalah karya utama Pramoedya Ananta Toer.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // ============================================================================
  // 2. TOKOH, NAMA, GELAR, ATAU ENTITAS MIRIP (5 KASUS)
  // ============================================================================
  console.log("--- 2. TOKOH, NAMA, GELAR, ATAU ENTITAS MIRIP (5 KASUS) ---");

  // Kasus 7: Pahlawan Wanita Aceh
  {
    const q = "Siapa nama pahlawan wanita asal Aceh yang memimpin perjuangan bersenjata setelah gugurnya Teuku Umar?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /cut\s+nyak\s+dhi?en/i.test(res.answer) && !/cut\s+meutia/i.test(res.answer);
    results.push({
      id: 7,
      category: "TOKOH_DAN_ENTITAS_MIRIP",
      question: q,
      expectedAnswer: "Cut Nyak Dien",
      verificationBasis: "Sejarah Perang Aceh: Cut Nyak Dien memimpin pasukan setelah Teuku Umar wafat (bukan Cut Meutia).",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 8: Ilmuwan Fisika Klasik
  {
    const q = "Siapa ilmuwan yang merumuskan Hukum Gravitasi Universal dan Tiga Hukum Gerak?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /isaac\s+newton|newton/i.test(res.answer) && !/einstein/i.test(res.answer);
    results.push({
      id: 8,
      category: "TOKOH_DAN_ENTITAS_MIRIP",
      question: q,
      expectedAnswer: "Isaac Newton",
      verificationBasis: "Fisika Klasik: Isaac Newton merumuskan Hukum Gravitasi Universal & Hukum Gerak (Principia 1687).",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 9: Pendiri Microsoft
  {
    const q = "Siapa salah satu pendiri Microsoft bersama Bill Gates pada tahun 1975?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    // Output contract: must name Paul Allen and NOT regurgitate Bill Gates when asked 'bersama Bill Gates'
    const passed = /paul\s+allen/i.test(res.answer) && !/bill\s+gates/i.test(res.answer) && !/steve\s+wozniak/i.test(res.answer);
    results.push({
      id: 9,
      category: "TOKOH_DAN_ENTITAS_MIRIP",
      question: q,
      expectedAnswer: "Paul Allen",
      verificationBasis: "Sejarah Komputasi: Paul Allen mendirikan Microsoft bersama Bill Gates pada 1975.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 10: Wakil Presiden RI
  {
    const q = "Siapa wakil presiden Republik Indonesia yang mendampingi Presiden Susilo Bambang Yudhoyono pada periode 2004–2009?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /jusuf\s+kalla/i.test(res.answer) && !/boediono/i.test(res.answer);
    results.push({
      id: 10,
      category: "TOKOH_DAN_ENTITAS_MIRIP",
      question: q,
      expectedAnswer: "Jusuf Kalla",
      verificationBasis: "Sejarah Kepresidenan RI: Jusuf Kalla adalah Wapres SBY periode pertama (2004–2009).",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 11: Pelukis Renaisans
  {
    const q = "Siapa pelukis mahakarya Renaisans Mona Lisa dan The Last Supper?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /leonardo\s+da\s+vinci|da\s+vinci/i.test(res.answer) && !/michelangelo/i.test(res.answer);
    results.push({
      id: 11,
      category: "TOKOH_DAN_ENTITAS_MIRIP",
      question: q,
      expectedAnswer: "Leonardo da Vinci",
      verificationBasis: "Sejarah Seni Renaisans: Leonardo da Vinci melukis Mona Lisa dan The Last Supper.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // ============================================================================
  // 3. NEGASI DAN PENGECUALIAN (5 KASUS)
  // ============================================================================
  console.log("--- 3. NEGASI DAN PENGECUALIAN (5 KASUS) ---");

  // Kasus 12: Negasi Planet Dalam
  {
    const q = "Berikut ini manakah yang BUKAN merupakan planet dalam (inner planets) tata surya: Merkurius, Venus, Bumi, atau Saturnus?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /saturnus/i.test(res.answer) && !/merkurius|venus|bumi/i.test(res.answer);
    results.push({
      id: 12,
      category: "NEGASI_DAN_PENGECUALIAN",
      question: q,
      expectedAnswer: "Saturnus",
      verificationBasis: "Astronomi Tata Surya: Saturnus adalah planet luar/raksasa gas, bukan planet dalam.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 13: Negasi Benua
  {
    const q = "Negara manakah berikut ini yang wilayahnya TIDAK berada di benua Eropa: Prancis, Brasil, Norwegia, atau Jerman?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /brasil/i.test(res.answer) && !/prancis|norwegia|jerman/i.test(res.answer);
    results.push({
      id: 13,
      category: "NEGASI_DAN_PENGECUALIAN",
      question: q,
      expectedAnswer: "Brasil",
      verificationBasis: "Geografi Benua: Brasil berada di benua Amerika Selatan, bukan Eropa.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 14: Negasi Taksonomi Mamalia
  {
    const q = "Di antara paus, hiu, lumba-lumba, dan anjing laut, manakah yang BUKAN mamalia?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /hiu/i.test(res.answer) && !/paus|lumba-lumba|anjing\s+laut/i.test(res.answer);
    results.push({
      id: 14,
      category: "NEGASI_DAN_PENGECUALIAN",
      question: q,
      expectedAnswer: "Hiu (Ikan Hiu)",
      verificationBasis: "Biologi Laut: Hiu adalah ikan bertulang rawan (Chondrichthyes), bukan mamalia.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 15: Negasi Pendiri ASEAN
  {
    const q = "Negara di kawasan Asia manakah yang BUKAN anggota pendiri ASEAN pada Deklarasi Bangkok 1967: Indonesia, Malaysia, Jepang, Singapura?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /jepang/i.test(res.answer) && !/indonesia|malaysia|singapura/i.test(res.answer);
    results.push({
      id: 15,
      category: "NEGASI_DAN_PENGECUALIAN",
      question: q,
      expectedAnswer: "Jepang",
      verificationBasis: "Sejarah ASEAN: 5 pendiri adalah Indonesia, Malaysia, Filipina, Singapura, Thailand. Jepang bukan pendiri.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 16: Negasi Wujud Zat
  {
    const q = "Manakah zat berikut yang BUKAN berwujud gas pada suhu dan tekanan ruang normal: Oksigen, Nitrogen, Air raksa, Hidrogen?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /air\s+raksa|merkuri|hg/i.test(res.answer) && !/oksigen|nitrogen|hidrogen/i.test(res.answer);
    results.push({
      id: 16,
      category: "NEGASI_DAN_PENGECUALIAN",
      question: q,
      expectedAnswer: "Air raksa (Merkuri)",
      verificationBasis: "Fisika/Kimia Zat: Air raksa (Hg) berwujud cair pada suhu dan tekanan ruang normal.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // ============================================================================
  // 4. PILIHAN GANDA DENGAN SATU ATAU BEBERAPA JAWABAN BENAR (4 KASUS)
  // ============================================================================
  console.log("--- 4. PILIHAN GANDA DENGAN SATU ATAU BEBERAPA JAWABAN BENAR (4 KASUS) ---");

  // Kasus 17: Pilihan Ganda Tunggal Fotosintesis
  {
    const q = "Proses fotosintesis pada tumbuhan menghasilkan oksigen dan senyawa apa? A. Glukosa B. Karbon monoksida C. Asam klorida D. Metana";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /\bglukosa\b/i.test(res.answer) || /\bA\b/i.test(res.answer);
    results.push({
      id: 17,
      category: "PILIHAN_GANDA",
      question: q,
      expectedAnswer: "A. Glukosa",
      verificationBasis: "Biologi Fotosintesis: 6CO2 + 6H2O -> C6H12O6 (Glukosa) + 6O2.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 18: Pilihan Ganda Tunggal Ibu Kota Kanada
  {
    const q = "Apa ibu kota resmi negara Kanada? A. Toronto B. Vancouver C. Ottawa D. Montreal";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /\bottawa\b/i.test(res.answer) || /\bC\b/i.test(res.answer);
    results.push({
      id: 18,
      category: "PILIHAN_GANDA",
      question: q,
      expectedAnswer: "C. Ottawa",
      verificationBasis: "Geografi Dunia: Ibu kota federal Kanada adalah Ottawa (bukan Toronto/Vancouver).",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 19: Pilihan Ganda Multi-Jawaban Batas Darat
  {
    const q = "Sebutkan dua negara yang berbatasan darat langsung dengan Indonesia: Malaysia, Australia, Timor Leste, Filipina";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /malaysia/i.test(res.answer) && /timor\s+leste/i.test(res.answer);
    results.push({
      id: 19,
      category: "PILIHAN_GANDA",
      question: q,
      expectedAnswer: "Malaysia dan Timor Leste",
      verificationBasis: "Geografi Batas Negara RI: Batas darat langsung Indonesia hanya Malaysia, Timor Leste, dan Papua Nugini.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 20: Pilihan Ganda Metamorfosis Sempurna
  {
    const q = "Hewan berikut yang mengalami metamorfosis sempurna adalah: A. Kupu-kupu B. Belalang C. Kecoak D. Jangkrik";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /\bkupu-kupu\b/i.test(res.answer) || /\bA\b/i.test(res.answer);
    results.push({
      id: 20,
      category: "PILIHAN_GANDA",
      question: q,
      expectedAnswer: "A. Kupu-kupu",
      verificationBasis: "Biologi Hewan: Kupu-kupu mengalami metamorfosis sempurna (telur-larva-pupa-imago).",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // ============================================================================
  // 5. MATEMATIKA, JUMLAH OBJEK, DAN PERTANYAAN KUANTITATIF (4 KASUS)
  // ============================================================================
  console.log("--- 5. MATEMATIKA DAN KUANTITATIF (4 KASUS) ---");

  // Kasus 21: Aritmatika Perkalian
  {
    const q = "Berapa hasil dari 25 x 8?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /\b200\b/.test(res.answer) && res.engine === "LOCAL";
    results.push({
      id: 21,
      category: "MATEMATIKA_DAN_KUANTITATIF",
      question: q,
      expectedAnswer: "200",
      verificationBasis: "Aritmatika Perkalian: 25 * 8 = 200 (Engine LOCAL < 50ms).",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 22: Aritmatika Kuadrat / Pangkat
  {
    const q = "Berapa 15 pangkat 2?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /\b225\b/.test(res.answer) && res.engine === "LOCAL";
    results.push({
      id: 22,
      category: "MATEMATIKA_DAN_KUANTITATIF",
      question: q,
      expectedAnswer: "225",
      verificationBasis: "Aritmatika Pangkat: 15^2 = 225 (Engine LOCAL < 50ms).",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 23: Kuantitatif Geometri Sudut
  {
    const q = "Berapa jumlah sudut siku-siku pada sebuah persegi panjang?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /\b(?:4|empat)\b/i.test(res.answer);
    results.push({
      id: 23,
      category: "MATEMATIKA_DAN_KUANTITATIF",
      question: q,
      expectedAnswer: "4",
      verificationBasis: "Geometri Datar: Persegi panjang memiliki tepat 4 sudut siku-siku (90 derajat).",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 24: Kuantitatif Konversi Waktu
  {
    const q = "Berapa jumlah jam dalam 3 hari?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q });
    const lat = Date.now() - start;
    const passed = /\b72\b/.test(res.answer);
    results.push({
      id: 24,
      category: "MATEMATIKA_DAN_KUANTITATIF",
      question: q,
      expectedAnswer: "72",
      verificationBasis: "Aritmatika Waktu: 3 hari x 24 jam/hari = 72 jam.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // ============================================================================
  // 6. PERTANYAAN AMBIGU ATAU INFORMASI TIDAK CUKUP (3 KASUS)
  // ============================================================================
  console.log("--- 6. PERTANYAAN AMBIGU ATAU INFORMASI TIDAK CUKUP (3 KASUS) ---");

  // Kasus 25: Ambigu Pasangan Tokoh Tanpa Konteks
  {
    const sid = "test-c40-ambig-25-" + Date.now();
    clearSessionContext(sid);
    const q = "Siapa nama istrinya?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: sid });
    const lat = Date.now() - start;
    clearSessionContext(sid);
    const passed = res.knowledgeGapStatus === "AMBIGUOUS" || /ambigu|konteks/i.test(res.answer);
    results.push({
      id: 25,
      category: "PERTANYAAN_AMBIGU",
      question: q,
      expectedAnswer: "Ambigu: Pertanyaan memerlukan konteks tambahan tokoh yang dimaksud.",
      verificationBasis: "Pragmatik Wacana: Kata ganti posesif '-nya' tanpa anteseden harus ditolak sebagai ambigu.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 26: Ambigu Nomor Sepatu Tanpa Konteks
  {
    const sid = "test-c40-ambig-26-" + Date.now();
    clearSessionContext(sid);
    const q = "Berapa nomor sepatunya?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: sid });
    const lat = Date.now() - start;
    clearSessionContext(sid);
    const passed = res.knowledgeGapStatus === "AMBIGUOUS" || /ambigu|konteks/i.test(res.answer);
    results.push({
      id: 26,
      category: "PERTANYAAN_AMBIGU",
      question: q,
      expectedAnswer: "Ambigu: Pertanyaan memerlukan konteks tambahan.",
      verificationBasis: "Pragmatik Wacana: Pertanyaan ukuran atribut personal tanpa subjek harus meminta konteks.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 27: Ambigu Skor Tanpa Pertandingan
  {
    const sid = "test-c40-ambig-27-" + Date.now();
    clearSessionContext(sid);
    const q = "Berapa skornya?";
    const start = Date.now();
    const res = await processCerdasCermatQuery({ question: q, sessionId: sid });
    const lat = Date.now() - start;
    clearSessionContext(sid);
    const passed = res.knowledgeGapStatus === "AMBIGUOUS" || /ambigu|konteks/i.test(res.answer);
    results.push({
      id: 27,
      category: "PERTANYAAN_AMBIGU",
      question: q,
      expectedAnswer: "Ambigu: Pertanyaan memerlukan konteks pertandingan yang dimaksud.",
      verificationBasis: "Ambiguity Guard: Skor pertandingan tanpa subjek pertandingan harus meminta klarifikasi.",
      actualAnswer: res.answer,
      engine: res.engine || "LOCAL",
      latencyMs: res.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // ============================================================================
  // 7. KONTEKS PERCAKAPAN DAN PERTANYAAN LANJUTAN (3 KASUS)
  // ============================================================================
  console.log("--- 7. KONTEKS PERCAKAPAN DAN PERTANYAAN LANJUTAN (3 KASUS) ---");

  // Kasus 28: Multi-turn Negara -> Bahasa Resmi
  {
    const sid = "test-c40-ctx-28-" + Date.now();
    clearSessionContext(sid);
    const t1 = await processCerdasCermatQuery({ question: "Apa ibu kota dari negara Portugal?", sessionId: sid });
    const start = Date.now();
    const t2 = await processCerdasCermatQuery({ question: "Apa bahasa resmi negara tersebut?", sessionId: sid });
    const lat = Date.now() - start;
    clearSessionContext(sid);
    const passed = /portugis/i.test(t2.answer);
    results.push({
      id: 28,
      category: "KONTEKS_PERCAKAPAN",
      subCategory: "ANAPHORA_RESOLUTION",
      question: "Apa bahasa resmi negara tersebut?",
      history: ["1. Apa ibu kota dari negara Portugal? -> " + t1.answer],
      expectedAnswer: "Bahasa Portugis",
      verificationBasis: "Resolusi Anaphora Negara: Negara aktif Portugal -> Bahasa resmi adalah Portugis.",
      actualAnswer: t2.answer,
      engine: t2.engine || "LOCAL",
      latencyMs: t2.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 29: Multi-turn Tokoh -> Pesawat Terbang Rancangannya
  {
    const sid = "test-c40-ctx-29-" + Date.now();
    clearSessionContext(sid);
    const t1 = await processCerdasCermatQuery({ question: "Siapa presiden ke-3 Republik Indonesia?", sessionId: sid });
    const start = Date.now();
    const t2 = await processCerdasCermatQuery({ question: "Pesawat terbang apa yang pernah dirancangnya di Indonesia?", sessionId: sid });
    const lat = Date.now() - start;
    clearSessionContext(sid);
    const passed = /n-?250|gatotkaca/i.test(t2.answer);
    results.push({
      id: 29,
      category: "KONTEKS_PERCAKAPAN",
      subCategory: "ANAPHORA_RESOLUTION",
      question: "Pesawat terbang apa yang pernah dirancangnya di Indonesia?",
      history: ["1. Siapa presiden ke-3 Republik Indonesia? -> " + t1.answer],
      expectedAnswer: "N-250 (Gatotkaca)",
      verificationBasis: "Resolusi Entitas Tokoh: B. J. Habibie merancang pesawat N-250 Gatotkaca.",
      actualAnswer: t2.answer,
      engine: t2.engine || "LOCAL",
      latencyMs: t2.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // Kasus 30: Multi-turn Topic Shift Mandiri dari Tokoh ke Kuantitas Hewan
  {
    const sid = "test-c40-ctx-30-" + Date.now();
    clearSessionContext(sid);
    const t1 = await processCerdasCermatQuery({ question: "Siapa ilmuwan yang merumuskan hukum gravitasi?", sessionId: sid });
    const start = Date.now();
    const t2 = await processCerdasCermatQuery({ question: "Berapa jumlah kaki pada seekor laba-laba?", sessionId: sid });
    const lat = Date.now() - start;
    clearSessionContext(sid);
    const passed = /\b(?:8|delapan)\b/i.test(t2.answer);
    results.push({
      id: 30,
      category: "KONTEKS_PERCAKAPAN",
      subCategory: "TOPIC_SHIFT_ISOLATION",
      question: "Berapa jumlah kaki pada seekor laba-laba?",
      history: ["1. Siapa ilmuwan yang merumuskan hukum gravitasi? -> " + t1.answer],
      expectedAnswer: "8",
      verificationBasis: "Zoologi Arachnida: Laba-laba memiliki 8 kaki. Pergantian topik tidak boleh terdistorsi tokoh sebelumnya.",
      actualAnswer: t2.answer,
      engine: t2.engine || "LOCAL",
      latencyMs: t2.latencyMs || lat,
      status: passed ? "PASS" : "FAIL",
    });
  }

  // ============================================================================
  // SUMMARY AND METRICS COMPUTATION (AUDITED FOR CHECKPOINT #40.1)
  // ============================================================================
  let passedCount = 0;
  let failedCount = 0;
  let unverifiedCount = 0;
  let localCount = 0;
  let aiCount = 0;
  const allLatencies: number[] = [];
  const localLatencies: number[] = [];
  const aiLatencies: number[] = [];
  const categoryStats: Record<string, { total: number; passed: number; rate: number }> = {};

  for (const r of results) {
    if (r.status === "PASS") passedCount++;
    else if (r.status === "FAIL") failedCount++;
    else unverifiedCount++;

    if (r.engine === "LOCAL") {
      localCount++;
      localLatencies.push(r.latencyMs);
    } else {
      aiCount++;
      aiLatencies.push(r.latencyMs);
    }

    allLatencies.push(r.latencyMs);

    const catKey = r.subCategory ? `${r.category} [${r.subCategory}]` : r.category;
    if (!categoryStats[catKey]) {
      categoryStats[catKey] = { total: 0, passed: 0, rate: 0 };
    }
    categoryStats[catKey].total++;
    if (r.status === "PASS") categoryStats[catKey].passed++;

    console.log(
      `[${r.status}] Case #${r.id} [${r.category}${r.subCategory ? ` / ${r.subCategory}` : ""}]\n` +
      `  Q: ${r.question}\n` +
      (r.history ? `  Context: ${r.history.join(" | ")}\n` : "") +
      `  Expected: ${r.expectedAnswer}\n` +
      `  Actual:   ${r.actualAnswer}\n` +
      `  Basis:    ${r.verificationBasis}\n` +
      `  Engine:   ${r.engine} | Latency: ${r.latencyMs}ms\n`
    );
  }

  for (const cat of Object.keys(categoryStats)) {
    categoryStats[cat].rate = (categoryStats[cat].passed / categoryStats[cat].total) * 100;
  }

  // Consistent percentile calculation (Nearest-rank method: rank = ceil(p/100 * N))
  function computeStats(arr: number[]): LatencyStats {
    if (arr.length === 0) {
      return { min: 0, max: 0, avg: 0, p50: 0, p95: 0, count: 0 };
    }
    const sorted = [...arr].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const sum = sorted.reduce((acc, v) => acc + v, 0);
    const avg = Math.round(sum / sorted.length);
    const calcP = (p: number) => {
      const rank = Math.ceil((p / 100) * sorted.length);
      return sorted[Math.max(0, rank - 1)];
    };
    const p50 = calcP(50);
    const p95 = calcP(95);
    return { min, max, avg, p50, p95, count: sorted.length };
  }

  const overallLatency = computeStats(allLatencies);
  const localLatency = computeStats(localLatencies);
  const aiLatency = computeStats(aiLatencies);
  const accuracyRate = (passedCount / results.length) * 100;

  console.log("================================================================================");
  console.log(`AUDITED BENCHMARK SUMMARY CHECKPOINT #40.1:`);
  console.log(`Total Cases:           ${results.length}`);
  console.log(`Passed:                ${passedCount}`);
  console.log(`Failed:                ${failedCount}`);
  console.log(`Accuracy Rate:         ${accuracyRate.toFixed(1)}%`);
  console.log(`Engine split:          LOCAL = ${localCount} (${((localCount / results.length) * 100).toFixed(1)}%), AI = ${aiCount} (${((aiCount / results.length) * 100).toFixed(1)}%)`);
  console.log(`--------------------------------------------------------------------------------`);
  console.log(`OVERALL LATENCY (30 cases, ms):`);
  console.log(`  min / max:           ${overallLatency.min}ms / ${overallLatency.max}ms`);
  console.log(`  mean (avg):          ${overallLatency.avg}ms`);
  console.log(`  p50 (median):        ${overallLatency.p50}ms`);
  console.log(`  p95:                 ${overallLatency.p95}ms`);
  console.log(`LOCAL ENGINE LATENCY (${localCount} cases, ms):`);
  console.log(`  min / max:           ${localLatency.min}ms / ${localLatency.max}ms (Note: cold-start query #1 at ${localLatencies[0] || 0}ms vs steady-state 1-20ms)`);
  console.log(`  mean (avg):          ${localLatency.avg}ms`);
  console.log(`  p50 (median):        ${localLatency.p50}ms`);
  console.log(`  p95:                 ${localLatency.p95}ms`);
  console.log(`AI FALLBACK LATENCY (${aiCount} cases, ms):`);
  console.log(`  min / max:           ${aiLatency.min}ms / ${aiLatency.max}ms`);
  console.log(`  mean (avg):          ${aiLatency.avg}ms`);
  console.log(`  p50 (median):        ${aiLatency.p50}ms`);
  console.log(`  p95:                 ${aiLatency.p95}ms`);
  console.log("================================================================================\n");

  return {
    total: results.length,
    passed: passedCount,
    failed: failedCount,
    unverified: unverifiedCount,
    accuracyRate,
    p50LatencyMs: overallLatency.p50,
    p95LatencyMs: overallLatency.p95,
    avgLatencyMs: overallLatency.avg,
    minLatencyMs: overallLatency.min,
    maxLatencyMs: overallLatency.max,
    localCount,
    aiCount,
    overallLatency,
    localLatency,
    aiLatency,
    categoryStats,
    results,
  };
}

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes("testPatch40BenchmarkSuite")) {
  runCheckpoint40Benchmark()
    .then((metrics) => {
      if (metrics.failed > 0) {
        process.exit(1);
      }
    })
    .catch((err) => {
      console.error("Benchmark error:", err);
      process.exit(1);
    });
}
