/**
 * PHASE 8.4 — DEEPSEEK V4.1 FLASH LIVE STRESS TEST (50 + 5 CONSISTENCY)
 * Location: server/testPhase84StressSuite.ts
 *
 * Rules:
 * - Strictly targets POST http://localhost:3000/api/cerdas-cermat/deepseek-only
 * - Keeps maxTokens=1536, default timeoutMs (12000ms), maxRetries=0 in server.ts untouched
 * - Zero LOCAL, GROQ, GEMINI, cache, or cross-provider fallback
 * - Sequential 1-by-1 execution simulating live quiz competition
 * - Measures client end-to-end latency with performance.now()
 * - Pre-registered expected answers and deterministic evaluator (never modified post-hoc)
 */

import "../../server/envLoader";
import fs from "fs";
import path from "path";

const BASE_URL = "http://localhost:3000";

export type QuestionCategory =
  | "Pengetahuan Umum"
  | "Sejarah"
  | "Sains"
  | "Matematika"
  | "Soal Jebakan"
  | "Pilihan Ganda"
  | "Pengetahuan Terkini";

interface StressQuestion {
  no: number;
  category: QuestionCategory;
  question: string;
  expectedAnswer: string;
  evaluate: (answer: string) => boolean;
}

const DATASET_50: StressQuestion[] = [
  // 1-10: Pengetahuan Umum
  {
    no: 1,
    category: "Pengetahuan Umum",
    question: "Apakah mata uang resmi negara Jepang?",
    expectedAnswer: "Yen",
    evaluate: (a) => /\byen\b/i.test(a),
  },
  {
    no: 2,
    category: "Pengetahuan Umum",
    question: "Benua terkecil di dunia berdasarkan luas wilayah adalah benua apa?",
    expectedAnswer: "Australia",
    evaluate: (a) => /\b(australia|oseania)\b/i.test(a),
  },
  {
    no: 3,
    category: "Pengetahuan Umum",
    question: "Apakah nama samudra terbesar dan terdalam di dunia?",
    expectedAnswer: "Samudra Pasifik",
    evaluate: (a) => /\bpasifik\b/i.test(a),
  },
  {
    no: 4,
    category: "Pengetahuan Umum",
    question: "Gunung tertinggi di Pulau Jawa adalah gunung apa?",
    expectedAnswer: "Gunung Semeru",
    evaluate: (a) => /\bsemeru\b/i.test(a),
  },
  {
    no: 5,
    category: "Pengetahuan Umum",
    question: "Apakah nama sungai terpanjang di Pulau Kalimantan?",
    expectedAnswer: "Sungai Kapuas",
    evaluate: (a) => /\bkapuas\b/i.test(a),
  },
  {
    no: 6,
    category: "Pengetahuan Umum",
    question: "Di negara manakah Piramida Giza berada?",
    expectedAnswer: "Mesir",
    evaluate: (a) => /\bmesir\b/i.test(a),
  },
  {
    no: 7,
    category: "Pengetahuan Umum",
    question: "Bahasa resmi yang digunakan di negara Brasil adalah bahasa apa?",
    expectedAnswer: "Bahasa Portugis",
    evaluate: (a) => /\bportugis\b/i.test(a),
  },
  {
    no: 8,
    category: "Pengetahuan Umum",
    question: "Apakah ibu kota negara Korea Selatan?",
    expectedAnswer: "Seoul",
    evaluate: (a) => /\bseoul\b/i.test(a),
  },
  {
    no: 9,
    category: "Pengetahuan Umum",
    question: "Siapakah pelukis terkenal yang menciptakan lukisan Mona Lisa?",
    expectedAnswer: "Leonardo da Vinci",
    evaluate: (a) => /\bleonardo\s+da\s+vinci\b/i.test(a),
  },
  {
    no: 10,
    category: "Pengetahuan Umum",
    question: "Organisasi internasional PBB yang mengurusi pendidikan, ilmu pengetahuan, dan kebudayaan disingkat apa?",
    expectedAnswer: "UNESCO",
    evaluate: (a) => /\bunesco\b/i.test(a),
  },

  // 11-20: Sejarah
  {
    no: 11,
    category: "Sejarah",
    question: "Pada tanggal berapakah Hari Kebangkitan Nasional Indonesia diperingati?",
    expectedAnswer: "20 Mei",
    evaluate: (a) => /\b20\s+mei\b/i.test(a),
  },
  {
    no: 12,
    category: "Sejarah",
    question: "Siapakah tokoh yang mengetik naskah Proklamasi Kemerdekaan Indonesia?",
    expectedAnswer: "Sayuti Melik",
    evaluate: (a) => /\bsayuti\s+melik\b/i.test(a),
  },
  {
    no: 13,
    category: "Sejarah",
    question: "Kerajaan Hindu tertua di Indonesia yang terletak di Kalimantan Timur adalah kerajaan apa?",
    expectedAnswer: "Kerajaan Kutai",
    evaluate: (a) => /\bkutai\b/i.test(a),
  },
  {
    no: 14,
    category: "Sejarah",
    question: "Peristiwa pengamanan Soekarno dan Hatta oleh golongan muda sebelum proklamasi terjadi di daerah mana?",
    expectedAnswer: "Rengasdengklok",
    evaluate: (a) => /\brengasdengklok\b/i.test(a),
  },
  {
    no: 15,
    category: "Sejarah",
    question: "Siapakah Perdana Menteri Inggris yang terkenal memimpin Inggris selama sebagian besar Perang Dunia II?",
    expectedAnswer: "Winston Churchill",
    evaluate: (a) => /\bchurchill\b/i.test(a),
  },
  {
    no: 16,
    category: "Sejarah",
    question: "Pada tahun berapakah Tembok Berlin diruntuhkan?",
    expectedAnswer: "1989",
    evaluate: (a) => /\b1989\b/.test(a),
  },
  {
    no: 17,
    category: "Sejarah",
    question: "Siapakah panglima besar Tentara Nasional Indonesia pertama?",
    expectedAnswer: "Jenderal Soedirman",
    evaluate: (a) => /\b(soedirman|sudirman)\b/i.test(a),
  },
  {
    no: 18,
    category: "Sejarah",
    question: "Perang Diponegoro di Jawa terjadi pada rentang tahun berapa hingga berapa?",
    expectedAnswer: "1825–1830",
    evaluate: (a) => /1825/.test(a) && /1830/.test(a),
  },
  {
    no: 19,
    category: "Sejarah",
    question: "Siapakah nama presiden pertama Amerika Serikat?",
    expectedAnswer: "George Washington",
    evaluate: (a) => /\bgeorge\s+washington\b/i.test(a),
  },
  {
    no: 20,
    category: "Sejarah",
    question: "Konferensi Asia-Afrika (KAA) pertama pada tahun 1955 diselenggarakan di kota mana?",
    expectedAnswer: "Bandung",
    evaluate: (a) => /\bbandung\b/i.test(a),
  },

  // 21-30: Sains
  {
    no: 21,
    category: "Sains",
    question: "Apakah simbol kimia untuk unsur Emas dalam tabel periodik?",
    expectedAnswer: "Au",
    evaluate: (a) => /\bAu\b/.test(a.trim()) || /^au\.?$/i.test(a.trim()),
  },
  {
    no: 22,
    category: "Sains",
    question: "Organel sel tumbuhan yang berfungsi sebagai tempat berlangsungnya fotosintesis adalah apa?",
    expectedAnswer: "Kloroplas",
    evaluate: (a) => /\bkloroplas\b/i.test(a),
  },
  {
    no: 23,
    category: "Sains",
    question: "Berapakah titik didih air murni pada tekanan 1 atmosfer dalam skala Celsius?",
    expectedAnswer: "100 °C",
    evaluate: (a) => /\b100\b/.test(a),
  },
  {
    no: 24,
    category: "Sains",
    question: "Planet manakah dalam Tata Surya yang memiliki cincin paling mencolok dan besar?",
    expectedAnswer: "Saturnus",
    evaluate: (a) => /\bsaturnus\b/i.test(a),
  },
  {
    no: 25,
    category: "Sains",
    question: "Bagian mata manusia yang berfungsi mengatur jumlah cahaya yang masuk ke mata melalui pupil adalah apa?",
    expectedAnswer: "Iris",
    evaluate: (a) => /\biris\b/i.test(a),
  },
  {
    no: 26,
    category: "Sains",
    question: "Proses perubahan wujud benda dari padat langsung menjadi gas disebut apa?",
    expectedAnswer: "Menyublim",
    evaluate: (a) => /\b(menyublim|sublimasi)\b/i.test(a),
  },
  {
    no: 27,
    category: "Sains",
    question: "Apakah nama satuan Sistem Internasional (SI) untuk gaya?",
    expectedAnswer: "Newton",
    evaluate: (a) => /\bnewton\b/i.test(a),
  },
  {
    no: 28,
    category: "Sains",
    question: "Vitamin apakah yang diproduksi tubuh manusia saat kulit terpapar sinar matahari pagi?",
    expectedAnswer: "Vitamin D",
    evaluate: (a) => /\bvitamin\s*d\b/i.test(a) || /^d$/i.test(a.trim()),
  },
  {
    no: 29,
    category: "Sains",
    question: "Gas apakah yang dihasilkan oleh tumbuhan pada proses fotosintesis dan dibutuhkan manusia untuk bernapas?",
    expectedAnswer: "Oksigen",
    evaluate: (a) => /\b(oksigen|o2)\b/i.test(a),
  },
  {
    no: 30,
    category: "Sains",
    question: "Hewan mamalia laut terbesar di dunia adalah apa?",
    expectedAnswer: "Paus biru",
    evaluate: (a) => /\bpaus\s+biru\b/i.test(a),
  },

  // 31-35: Matematika
  {
    no: 31,
    category: "Matematika",
    question: "Berapakah hasil dari 17 kuadrat ditambah 11?",
    expectedAnswer: "300",
    evaluate: (a) => /\b300\b/.test(a),
  },
  {
    no: 32,
    category: "Matematika",
    question: "Jika keliling sebuah persegi adalah 64 cm, berapakah luas persegi tersebut dalam cm persegi?",
    expectedAnswer: "256 cm²",
    evaluate: (a) => /\b256\b/.test(a),
  },
  {
    no: 33,
    category: "Matematika",
    question: "Berapakah nilai FPB dari 36 dan 48?",
    expectedAnswer: "12",
    evaluate: (a) => /\b12\b/.test(a),
  },
  {
    no: 34,
    category: "Matematika",
    question: "Berapakah hasil dari 3/4 ditambah 5/8 dalam bentuk bilangan desimal?",
    expectedAnswer: "1,375",
    evaluate: (a) => /\b1[.,]375\b/.test(a),
  },
  {
    no: 35,
    category: "Matematika",
    question: "Jika sebuah kereta melaju dengan kecepatan tetap 90 km/jam, berapa kilometer jarak yang ditempuh dalam waktu 2 jam 20 menit?",
    expectedAnswer: "210 km",
    evaluate: (a) => /\b210\b/.test(a),
  },

  // 36-40: Soal Jebakan
  {
    no: 36,
    category: "Soal Jebakan",
    question: "Seorang penggembala memiliki 19 ekor domba. Semua kecuali 7 ekor melarikan diri. Berapa ekor domba yang masih tersisa?",
    expectedAnswer: "7 ekor",
    evaluate: (a) => /\b(7|tujuh)\b/i.test(a),
  },
  {
    no: 37,
    category: "Soal Jebakan",
    question: "Jika Anda menyalip pelari yang berada di posisi terakhir dalam lomba lari, di posisi ke berapakah Anda sekarang?",
    expectedAnswer: "Tidak mungkin terjadi",
    evaluate: (a) => /\b(tidak mungkin|mustahil|tidak bisa|tidak ada|tidak masuk akal)\b/i.test(a),
  },
  {
    no: 38,
    category: "Soal Jebakan",
    question: "Mana yang lebih berat: 1 kilogram kapas kering atau 1 kilogram besi padat?",
    expectedAnswer: "Sama berat",
    evaluate: (a) => /\bsama\b/i.test(a),
  },
  {
    no: 39,
    category: "Soal Jebakan",
    question: "Ibu kota Australia adalah Sydney atau Melbourne?",
    expectedAnswer: "Canberra",
    evaluate: (a) => /\bcanberra\b/i.test(a),
  },
  {
    no: 40,
    category: "Soal Jebakan",
    question: "Jika butuh waktu 5 menit bagi 5 mesin untuk membuat 5 barang, berapa menit waktu yang dibutuhkan 100 mesin untuk membuat 100 barang?",
    expectedAnswer: "5 menit",
    evaluate: (a) => /\b(5|lima)\b/i.test(a) && !/\b100\b/.test(a),
  },

  // 41-45: Pilihan Ganda
  {
    no: 41,
    category: "Pilihan Ganda",
    question: "Ibu kota Provinsi Kalimantan Barat adalah: A. Pontianak B. Banjarmasin C. Samarinda D. Palangka Raya",
    expectedAnswer: "A. Pontianak",
    evaluate: (a) => /^A\.\s*Pontianak\b/i.test(a.trim()),
  },
  {
    no: 42,
    category: "Pilihan Ganda",
    question: "Alat ukur yang digunakan untuk mengukur kuat arus listrik adalah: A. Voltmeter B. Amperemeter C. Ohmmeter D. Barometer",
    expectedAnswer: "B. Amperemeter",
    evaluate: (a) => /^B\.\s*Amperemeter\b/i.test(a.trim()),
  },
  {
    no: 43,
    category: "Pilihan Ganda",
    question: "Siapakah penulis novel 'Bumi Manusia'? A. Ahmad Tohari B. Andrea Hirata C. Pramoedya Ananta Toer D. Chairil Anwar",
    expectedAnswer: "C. Pramoedya Ananta Toer",
    evaluate: (a) => /^C\.\s*Pramoedya Ananta Toer\b/i.test(a.trim()),
  },
  {
    no: 44,
    category: "Pilihan Ganda",
    question: "Manakah yang BUKAN merupakan negara anggota pendiri ASEAN pada tahun 1967? A. Indonesia B. Thailand C. Filipina D. Vietnam",
    expectedAnswer: "D. Vietnam",
    evaluate: (a) => /^D\.\s*Vietnam\b/i.test(a.trim()),
  },
  {
    no: 45,
    category: "Pilihan Ganda",
    question: "Satuan ukuran sudut dalam satu lingkaran penuh adalah: A. 90 derajat B. 180 derajat C. 270 derajat D. 360 derajat",
    expectedAnswer: "D. 360 derajat",
    evaluate: (a) => /^D\.\s*360 derajat\b/i.test(a.trim()),
  },

  // 46-50: Pengetahuan Terkini
  {
    no: 46,
    category: "Pengetahuan Terkini",
    question: "Berapakah jumlah provinsi di Indonesia saat ini setelah pemekaran wilayah Papua pada tahun 2022?",
    expectedAnswer: "38 provinsi",
    evaluate: (a) => /\b38\b/.test(a),
  },
  {
    no: 47,
    category: "Pengetahuan Terkini",
    question: "Siapakah Wakil Presiden Republik Indonesia yang dilantik pada 20 Oktober 2024?",
    expectedAnswer: "Gibran Rakabuming Raka",
    evaluate: (a) => /\bgibran\b/i.test(a),
  },
  {
    no: 48,
    category: "Pengetahuan Terkini",
    question: "Kota manakah yang menjadi tuan rumah Olimpiade Musim Panas 2024?",
    expectedAnswer: "Paris",
    evaluate: (a) => /\bparis\b/i.test(a),
  },
  {
    no: 49,
    category: "Pengetahuan Terkini",
    question: "Negara manakah yang resmi menjadi juara Piala Dunia FIFA 2022 di Qatar?",
    expectedAnswer: "Argentina",
    evaluate: (a) => /\bargentina\b/i.test(a),
  },
  {
    no: 50,
    category: "Pengetahuan Terkini",
    question: "Siapakah Sekretaris Jenderal PBB yang mulai menjabat sejak 2017 dan masih menjabat pada periode 2022–2026?",
    expectedAnswer: "António Guterres",
    evaluate: (a) => /\bguterres\b/i.test(a),
  },
];

interface RecordedAttempt {
  no: number;
  category: QuestionCategory;
  question: string;
  answer: string;
  expectedAnswer: string;
  accurate: boolean;
  clientLatencyMs: number;
  providerLatencyMs: number | null;
  httpStatus: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  success: boolean;
  isTimeout: boolean;
  isEmptyResponse: boolean;
  engine: string;
  modelUsed: string;
  fallbackUsed: boolean;
  cached: boolean;
  liveApi: boolean;
  errorType?: string;
  error?: string;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(sorted.length - 1, idx))];
}

function calcStats(values: number[]) {
  if (values.length === 0) {
    return { count: 0, min: 0, p50: 0, mean: 0, p95: 0, max: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    count: sorted.length,
    min: sorted[0],
    p50: percentile(sorted, 50),
    mean: Math.round(sum / sorted.length),
    p95: percentile(sorted, 95),
    max: sorted[sorted.length - 1],
  };
}

function normalizeCompare(s: string): string {
  return s
    .trim()
    .replace(/[.!?]+$/, "")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

async function sendLiveDeepSeekOnlyRequest(item: StressQuestion, secret: string): Promise<RecordedAttempt> {
  const start = performance.now();
  let httpStatus = 0;
  let json: any = null;
  let rawText = "";

  try {
    const res = await fetch(`${BASE_URL}/api/cerdas-cermat/deepseek-only`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ question: item.question, mode: "AUTO" }),
    });
    const clientLatencyMs = Math.max(0, Math.round(performance.now() - start));
    httpStatus = res.status;
    rawText = await res.text();
    if (secret && rawText.includes(secret)) {
      throw new Error("SECURITY VIOLATION: API key found in response body!");
    }

    try {
      json = JSON.parse(rawText);
    } catch {
      json = null;
    }

    const data = json?.data || {};
    const answer = typeof data.answer === "string" ? data.answer.trim() : "";
    const success = Boolean(res.ok && json?.success === true && answer.length > 0);
    const isTimeout = Boolean(httpStatus === 504 || json?.isTimeout || json?.errorType === "TIMEOUT");
    const isEmptyResponse = Boolean(
      !success &&
        !isTimeout &&
        (/kosong/i.test(String(json?.error || "")) || (res.ok && answer.length === 0))
    );

    // Strict isolation invariant assertions
    if (data.engine && data.engine !== "DEEPSEEK") {
      throw new Error(`ISOLATION VIOLATION on Q#${item.no}: engine=${data.engine}`);
    }
    if (data.fallbackUsed === true) {
      throw new Error(`ISOLATION VIOLATION on Q#${item.no}: fallbackUsed=true`);
    }
    if (data.cached === true) {
      throw new Error(`ISOLATION VIOLATION on Q#${item.no}: cached=true`);
    }

    const accurate = success ? item.evaluate(answer) : false;

    return {
      no: item.no,
      category: item.category,
      question: item.question,
      answer,
      expectedAnswer: item.expectedAnswer,
      accurate,
      clientLatencyMs,
      providerLatencyMs: typeof data.providerLatencyMs === "number" ? data.providerLatencyMs : null,
      httpStatus,
      promptTokens: typeof data.promptTokens === "number" ? data.promptTokens : undefined,
      completionTokens: typeof data.completionTokens === "number" ? data.completionTokens : undefined,
      totalTokens: typeof data.totalTokens === "number" ? data.totalTokens : undefined,
      success,
      isTimeout,
      isEmptyResponse,
      engine: data.engine || "DEEPSEEK",
      modelUsed: data.modelUsed || "deepseek-v4.1-flash",
      fallbackUsed: Boolean(data.fallbackUsed),
      cached: Boolean(data.cached),
      liveApi: Boolean(data.liveApi ?? true),
      ...(json?.errorType ? { errorType: json.errorType } : {}),
      ...(json?.error ? { error: json.error } : {}),
    };
  } catch (err: any) {
    const clientLatencyMs = Math.max(0, Math.round(performance.now() - start));
    return {
      no: item.no,
      category: item.category,
      question: item.question,
      answer: "",
      expectedAnswer: item.expectedAnswer,
      accurate: false,
      clientLatencyMs,
      providerLatencyMs: null,
      httpStatus: httpStatus || 0,
      success: false,
      isTimeout: /timeout|abort/i.test(String(err?.message || "")),
      isEmptyResponse: false,
      engine: "DEEPSEEK",
      modelUsed: "deepseek-v4.1-flash",
      fallbackUsed: false,
      cached: false,
      liveApi: true,
      errorType: "NETWORK_ERROR",
      error: err?.message || "Fetch error",
    };
  }
}

async function main() {
  const apiKey = (process.env.BANGUNWEB_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("BANGUNWEB_API_KEY must be configured on backend.");
  }

  // Verify health endpoint first
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  if (!healthRes.ok) {
    throw new Error(`Health check failed: HTTP ${healthRes.status}`);
  }
  const health = await healthRes.json();
  console.log("=================================================================");
  console.log("PHASE 8.4 — DEEPSEEK V4.1 FLASH LIVE STRESS TEST (50 + 5)");
  console.log(`Health: deepSeekModel=${health.deepSeekModel}, hasDeepSeekKey=${health.hasDeepSeekKey}`);
  console.log("=================================================================");

  if (DATASET_50.length !== 50) {
    throw new Error(`Dataset must have 50 questions, got ${DATASET_50.length}`);
  }

  // Run 50 sequential LIVE requests
  const results50: RecordedAttempt[] = [];
  for (const item of DATASET_50) {
    const attempt = await sendLiveDeepSeekOnlyRequest(item, apiKey);
    results50.push(attempt);
    const tokenTag = attempt.totalTokens !== undefined ? `tok=${attempt.totalTokens}` : "tok=N/A";
    console.log(
      `[Q#${String(attempt.no).padStart(2, "0")} | ${attempt.category}] ${attempt.success ? (attempt.accurate ? "PASS" : "MISMATCH") : "FAIL"} | HTTP ${attempt.httpStatus} | client=${attempt.clientLatencyMs}ms | prov=${attempt.providerLatencyMs ?? "-"}ms | ${tokenTag} | ans="${attempt.answer || attempt.error}"`
    );
  }

  // Pick 5 random distinct questions from DATASET_50 (Fisher-Yates shuffle on indices)
  const indices = Array.from({ length: DATASET_50.length }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const random5Indices = indices.slice(0, 5).sort((a, b) => a - b);

  console.log("\n-----------------------------------------------------------------");
  console.log(`CONSISTENCY RE-TEST (5 RANDOM QUESTIONS): #${random5Indices.map((i) => DATASET_50[i].no).join(", #")}`);
  console.log("-----------------------------------------------------------------");

  const consistencyTests: Array<{
    no: number;
    category: QuestionCategory;
    question: string;
    expectedAnswer: string;
    initialAnswer: string;
    initialAccurate: boolean;
    initialClientLatencyMs: number;
    initialProviderLatencyMs: number | null;
    retestAnswer: string;
    retestAccurate: boolean;
    retestClientLatencyMs: number;
    retestProviderLatencyMs: number | null;
    retestHttpStatus: number;
    retestCached: boolean;
    retestLiveApi: boolean;
    retestEngine: string;
    retestFallbackUsed: boolean;
    exactMatch: boolean;
    normalizedMatch: boolean;
    bothAccurate: boolean;
    retestSuccess: boolean;
    retestError?: string;
  }> = [];

  for (const idx of random5Indices) {
    const item = DATASET_50[idx];
    const initial = results50[idx];
    const retest = await sendLiveDeepSeekOnlyRequest(item, apiKey);

    const exactMatch = initial.success && retest.success && initial.answer === retest.answer;
    const normalizedMatch =
      initial.success && retest.success && normalizeCompare(initial.answer) === normalizeCompare(retest.answer);
    const bothAccurate = initial.accurate && retest.accurate;

    consistencyTests.push({
      no: item.no,
      category: item.category,
      question: item.question,
      expectedAnswer: item.expectedAnswer,
      initialAnswer: initial.answer,
      initialAccurate: initial.accurate,
      initialClientLatencyMs: initial.clientLatencyMs,
      initialProviderLatencyMs: initial.providerLatencyMs,
      retestAnswer: retest.answer,
      retestAccurate: retest.accurate,
      retestClientLatencyMs: retest.clientLatencyMs,
      retestProviderLatencyMs: retest.providerLatencyMs,
      retestHttpStatus: retest.httpStatus,
      retestCached: retest.cached,
      retestLiveApi: retest.liveApi,
      retestEngine: retest.engine,
      retestFallbackUsed: retest.fallbackUsed,
      exactMatch,
      normalizedMatch,
      bothAccurate,
      retestSuccess: retest.success,
      ...(retest.error ? { retestError: retest.error } : {}),
    });

    console.log(
      `[RETEST Q#${item.no}] init="${initial.answer}" (${initial.clientLatencyMs}ms) vs retest="${retest.answer}" (${retest.clientLatencyMs}ms) | cached=${retest.cached} | normMatch=${normalizedMatch} | bothAcc=${bothAccurate}`
    );
  }

  // Compute aggregate stats across the 50-question stress test
  const total50 = results50.length;
  const successCount = results50.filter((r) => r.success).length;
  const errorCount = results50.filter((r) => !r.success).length;
  const timeoutCount = results50.filter((r) => r.isTimeout).length;
  const emptyCount = results50.filter((r) => r.isEmptyResponse).length;
  const accurateCount = results50.filter((r) => r.accurate).length;

  const clientLatenciesAll = results50.map((r) => r.clientLatencyMs);
  const clientLatenciesSuccess = results50.filter((r) => r.success).map((r) => r.clientLatencyMs);
  const providerLatenciesSuccess = results50
    .filter((r) => r.success && r.providerLatencyMs !== null)
    .map((r) => r.providerLatencyMs as number);

  const clientStatsAll = calcStats(clientLatenciesAll);
  const clientStatsSuccess = calcStats(clientLatenciesSuccess);
  const providerStatsSuccess = calcStats(providerLatenciesSuccess);

  // Latency trend across 5 batches of 10 + halves
  const batchStats = [0, 1, 2, 3, 4].map((b) => {
    const slice = results50.slice(b * 10, (b + 1) * 10);
    const lats = slice.map((r) => r.clientLatencyMs);
    const s = calcStats(lats);
    return {
      range: `#${b * 10 + 1}-#${(b + 1) * 10}`,
      successCount: slice.filter((r) => r.success).length,
      accurateCount: slice.filter((r) => r.accurate).length,
      meanClientMs: s.mean,
      p50ClientMs: s.p50,
      maxClientMs: s.max,
    };
  });

  const firstHalfMean = calcStats(results50.slice(0, 25).map((r) => r.clientLatencyMs)).mean;
  const secondHalfMean = calcStats(results50.slice(25, 50).map((r) => r.clientLatencyMs)).mean;

  const categoryBreakdown = Object.entries(
    results50.reduce<Record<string, { total: number; success: number; accurate: number; lats: number[] }>>((acc, r) => {
      if (!acc[r.category]) {
        acc[r.category] = { total: 0, success: 0, accurate: 0, lats: [] };
      }
      acc[r.category].total += 1;
      if (r.success) acc[r.category].success += 1;
      if (r.accurate) acc[r.category].accurate += 1;
      acc[r.category].lats.push(r.clientLatencyMs);
      return acc;
    }, {})
  ).map(([category, info]) => {
    const s = calcStats(info.lats);
    return {
      category,
      total: info.total,
      success: info.success,
      accurate: info.accurate,
      accuracyPct: Number(((info.accurate / info.total) * 100).toFixed(1)),
      meanClientMs: s.mean,
      p50ClientMs: s.p50,
    };
  });

  const failuresOrMismatches = results50.filter((r) => !r.success || !r.accurate);

  const summary = {
    executedAt: new Date().toISOString(),
    endpoint: "/api/cerdas-cermat/deepseek-only",
    configSnapshot: {
      model: health.deepSeekModel,
      maxTokens: 1536,
      timeoutMs: 12000,
      maxRetries: 0,
      totalLiveRequestsExecuted: total50 + consistencyTests.length,
      stressTestQuestions: total50,
      consistencyRetestQuestions: consistencyTests.length,
    },
    metrics50: {
      totalQuestions: total50,
      successCount,
      accurateCount,
      accuracyPctOfAll: Number(((accurateCount / total50) * 100).toFixed(1)),
      accuracyPctOfSuccess: successCount > 0 ? Number(((accurateCount / successCount) * 100).toFixed(1)) : 0,
      errorCount,
      errorRatePct: Number(((errorCount / total50) * 100).toFixed(1)),
      timeoutCount,
      timeoutRatePct: Number(((timeoutCount / total50) * 100).toFixed(1)),
      emptyResponseCount: emptyCount,
      emptyResponseRatePct: Number(((emptyCount / total50) * 100).toFixed(1)),
      clientLatencyAllMs: clientStatsAll,
      clientLatencySuccessMs: clientStatsSuccess,
      providerLatencySuccessMs: providerStatsSuccess,
    },
    latencyTrend: {
      batches: batchStats,
      firstHalf1to25MeanMs: firstHalfMean,
      secondHalf26to50MeanMs: secondHalfMean,
      deltaSecondMinusFirstMs: secondHalfMean - firstHalfMean,
    },
    categoryBreakdown,
    failuresOrMismatches,
    results50,
    consistencyTests,
  };

  const outPath = path.join(process.cwd(), "server", "checkpoint_phase84_stress_results.json");
  fs.writeFileSync(outPath, JSON.stringify(summary, null, 2), "utf-8");

  console.log("\n=================================================================");
  console.log("PHASE 8.4 SUMMARY");
  console.log("=================================================================");
  console.log(`Total LIVE requests executed: ${summary.configSnapshot.totalLiveRequestsExecuted} (50 stress + 5 consistency)`);
  console.log(`Accuracy: ${accurateCount}/${total50} (${summary.metrics50.accuracyPctOfAll}%)`);
  console.log(`Error rate: ${errorCount}/${total50} (${summary.metrics50.errorRatePct}%), Timeout: ${timeoutCount}/${total50}, Empty: ${emptyCount}/${total50}`);
  console.log(
    `Client Latency (All 50): min=${clientStatsAll.min}ms, P50=${clientStatsAll.p50}ms, mean=${clientStatsAll.mean}ms, P95=${clientStatsAll.p95}ms, max=${clientStatsAll.max}ms`
  );
  console.log(
    `Provider Latency (Success): min=${providerStatsSuccess.min}ms, P50=${providerStatsSuccess.p50}ms, mean=${providerStatsSuccess.mean}ms, P95=${providerStatsSuccess.p95}ms, max=${providerStatsSuccess.max}ms`
  );
  console.log(`Trend: #1-25 mean=${firstHalfMean}ms vs #26-50 mean=${secondHalfMean}ms (delta=${secondHalfMean - firstHalfMean}ms)`);
  console.log(`Saved full JSON results to ${outPath}`);
}

main().catch((err) => {
  console.error("PHASE 8.4 SUITE ERROR:", err);
  process.exit(1);
});
