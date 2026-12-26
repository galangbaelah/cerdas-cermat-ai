/**
 * Comprehensive Accuracy, Factuality, Math, Intent & Smart-Validation Audit Suite (>= 56 Qs)
 * Run with: npx tsx server/testAccuracyAuditSuite.ts [tag]
 */
import "../../server/envLoader";
import { verifyAnswer } from "../../server/semanticVerifier";
import { verifyAnswerWithSemanticsAndContract } from "../../server/answerVerifier";
import { areQuizAnswersEquivalent } from "../../server/smartDifficultyRouter";
import { solveDeterministicMath } from "../../server/localMath";
import { solveSmartLocalSolvers } from "../../src/utils/smartLocalSolvers";
import { solveMath } from "../../src/utils/mathSolver";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const PIN = process.env.APP_ACCESS_PIN || "190823";
const RUN_TAG = process.argv[2] || "baseline";

interface ValidationCase {
  id: string;
  question: string;
  answer: string;
  expected: string;
  shouldBeEquivalent: boolean;
  note: string;
}

interface QuestionCase {
  id: string;
  domain: string;
  question: string;
  mode?: string;
  acceptedAnswers: RegExp[];
  canonicalExpected?: string;
  forbiddenAnswers?: RegExp[];
  expectDeterministicMath?: boolean;
  expectedClientMath?: RegExp;
  isMcq?: boolean;
  isMultiItemCount?: number;
  allowUncertain?: boolean;
}

const VALIDATION_CASES: ValidationCase[] = [
  { id: "VAL-01", question: "Siapa pendiri Kekaisaran Mongol?", answer: "Chinggis Khan", expected: "Genghis Khan", shouldBeEquivalent: true, note: "KASUS 1 transliterasi Chinggis/Genghis" },
  { id: "VAL-02", question: "Siapa pendiri Kekaisaran Mongol?", answer: "Jenghis Khan", expected: "Genghis Khan", shouldBeEquivalent: true, note: "Ejaan Indonesia Jenghis Khan" },
  { id: "VAL-03", question: "Unsur kimia dengan simbol W adalah?", answer: "Wolfram", expected: "Tungsten", shouldBeEquivalent: true, note: "Sinonim unsur Tungsten/Wolfram" },
  { id: "VAL-04", question: "Siapa penulis Al-Qanun fi al-Tibb?", answer: "Ibnu Sina", expected: "Avicenna", shouldBeEquivalent: true, note: "Nama Arab/Latin tokoh sejarah" },
  { id: "VAL-05", question: "Siapa bapak aljabar?", answer: "Al-Khawarizmi", expected: "Al-Khwarizmi", shouldBeEquivalent: true, note: "Transliterasi Al-Khawarizmi" },
  { id: "VAL-06", question: "Siapa filsuf Tiongkok pendiri Konfusianisme?", answer: "Konfusius", expected: "Confucius", shouldBeEquivalent: true, note: "Transliterasi Konfusius/Confucius" },
  { id: "VAL-07", question: "Apa nama ibu kota Kekaisaran Bizantium?", answer: "Konstantinopel", expected: "Constantinople", shouldBeEquivalent: true, note: "Eksnonim Konstantinopel/Constantinople" },
  { id: "VAL-08", question: "Apa rumus kimia garam dapur?", answer: "Natrium klorida", expected: "NaCl", shouldBeEquivalent: true, note: "Sinonim kimia NaCl/Natrium klorida" },
  { id: "VAL-09", question: "Siapa presiden pertama Indonesia?", answer: "Ir. Soekarno", expected: "Soekarno", shouldBeEquivalent: true, note: "Variasi gelar tokoh" },
  { id: "VAL-10", question: "Nama ion NO2- adalah?", answer: "Nitrit", expected: "Nitrat", shouldBeEquivalent: false, note: "Anti-conflation kimia: Nitrit != Nitrat" },
  { id: "VAL-11", question: "Pembelahan sel somatik disebut?", answer: "Mitosis", expected: "Meiosis", shouldBeEquivalent: false, note: "Anti-conflation biologi: Mitosis != Meiosis" },
  { id: "VAL-12", question: "Elektroda tempat reduksi terjadi adalah?", answer: "Katoda", expected: "Anoda", shouldBeEquivalent: false, note: "Anti-conflation elektrokimia: Katoda != Anoda" },
  { id: "VAL-13", question: "Planet terdekat kedua dari Matahari?", answer: "Venus", expected: "Amerika Serikat", shouldBeEquivalent: false, note: "Anti-substring bug: 'venus' tidak boleh cocok 'us'" },
  { id: "VAL-14", question: "Ibu kota Prancis adalah?", answer: "Paris", expected: "Indonesia", shouldBeEquivalent: false, note: "Anti-substring bug: 'paris' tidak boleh cocok 'ri'" },
  { id: "VAL-15", question: "Pigmen hijau pada tumbuhan yang berperan utama menyerap energi cahaya dalam fotosintesis adalah?", answer: "Klorofil a", expected: "Klorofil", shouldBeEquivalent: true, note: "Spesifisitas biologi valid: Klorofil a <=> Klorofil" },
  { id: "VAL-16", question: "Pigmen fotosintesis tanaman?", answer: "Klorofil a", expected: "Klorofil b", shouldBeEquivalent: false, note: "Anti-conflation biologi: Klorofil a != Klorofil b" },
  { id: "VAL-17", question: "Enzim pada air liur yang mengubah amilum menjadi maltosa adalah?", answer: "ptialin/amilase", expected: "ptialin", shouldBeEquivalent: true, note: "Sinonim majemuk biologi: ptialin/amilase <=> ptialin" },
  { id: "VAL-18", question: "Enzim pada air liur yang mengubah amilum menjadi maltosa adalah?", answer: "ptialin/amilase", expected: "amilase", shouldBeEquivalent: true, note: "Sinonim majemuk biologi: ptialin/amilase <=> amilase" },
  { id: "VAL-19", question: "Pembelahan sel somatik adalah?", answer: "Mitosis/meiosis", expected: "mitosis", shouldBeEquivalent: false, note: "Anti-conflation majemuk: Mitosis/meiosis != mitosis" },
];

const QUESTION_CASES: QuestionCase[] = [
  // 1. Pengetahuan Umum (6)
  { id: "PU-01", domain: "Pengetahuan Umum", question: "Apa nama organisasi internasional penerus Liga Bangsa-Bangsa yang bermarkas di New York?", acceptedAnswers: [/^(?:perserikatan\s+bangsa[-\s]bangsa|pbb|united\s+nations|un)$/i] },
  { id: "PU-02", domain: "Pengetahuan Umum", question: "Mata uang resmi negara Jepang adalah?", acceptedAnswers: [/^yen$/i] },
  { id: "PU-03", domain: "Pengetahuan Umum", question: "Alat musik tradisional asal Jawa Barat yang terbuat dari bambu dan dimainkan dengan cara digoyangkan adalah?", acceptedAnswers: [/^angklung$/i] },
  { id: "PU-04", domain: "Pengetahuan Umum", question: "Apa julukan bagi negara Belanda karena banyak memiliki kincir angin?", acceptedAnswers: [/^negeri\s+kincir\s+angin$/i] },
  { id: "PU-05", domain: "Pengetahuan Umum", question: "Siapa pencipta lagu kebangsaan Indonesia Raya?", acceptedAnswers: [/wage\s+rudolf\s+supratman|w\.?\s*r\.?\s*supratman/i] },
  { id: "PU-06", domain: "Pengetahuan Umum", question: "Berapa jumlah provinsi di Indonesia saat ini?", acceptedAnswers: [/^38(?:\s+provinsi)?$/i] },

  // 2. Sejarah & Tokoh Dunia (6)
  { id: "SEJ-01", domain: "Sejarah & Tokoh", question: "Siapa pendiri Kekaisaran Mongol?", acceptedAnswers: [/^(?:genghis|chinggis|jenghis|jengis|chenggis)\s+khan$|^temujin$/i] },
  { id: "SEJ-02", domain: "Sejarah & Tokoh", question: "Peradaban yang membangun kota Machu Picchu adalah?", acceptedAnswers: [/^(?:peradaban\s+|suku\s+|kekaisaran\s+)?in[ck]a$/i], forbiddenAnswers: [/^cusco$/i] },
  { id: "SEJ-03", domain: "Sejarah & Tokoh", question: "Pada tanggal berapa Proklamasi Kemerdekaan Indonesia dibacakan?", acceptedAnswers: [/^17\s+agustus\s+1945$/i] },
  { id: "SEJ-04", domain: "Sejarah & Tokoh", question: "Siapa tokoh penjelajah Portugis yang pertama kali memimpin ekspedisi mengelilingi dunia?", acceptedAnswers: [/magellan|magelhaens|magalh/i] },
  { id: "SEJ-05", domain: "Sejarah & Tokoh", question: "Siapa ilmuwan Muslim abad pertengahan yang menulis kitab Al-Qanun fi al-Tibb?", acceptedAnswers: [/ibnu\s+sina|ibn\s+sina|avicenna/i] },
  { id: "SEJ-06", domain: "Sejarah & Tokoh", question: "Pada tahun berapa Perang Dunia II berakhir?", acceptedAnswers: [/^1945$/] },

  // 3. Geografi (6)
  { id: "GEO-01", domain: "Geografi", question: "Negara yang memiliki tiga ibu kota sepanjang sejarahnya adalah?", acceptedAnswers: [/^afrika\s+selatan$|^south\s+africa$/i], forbiddenAnswers: [/^indonesia$/i] },
  { id: "GEO-02", domain: "Geografi", question: "Apa nama gurun terbesar di Asia?", acceptedAnswers: [/^(?:gurun\s+)?(?:gobi|arab)$/i], forbiddenAnswers: [/antartika/i] },
  { id: "GEO-03", domain: "Geografi", question: "Ibu kota negara Australia adalah?", acceptedAnswers: [/^canberra$/i], forbiddenAnswers: [/sydney|melbourne/i] },
  { id: "GEO-04", domain: "Geografi", question: "Selat yang memisahkan Pulau Jawa dan Pulau Sumatra adalah?", acceptedAnswers: [/^(?:selat\s+)?sunda$/i] },
  { id: "GEO-05", domain: "Geografi", question: "Sungai terpanjang di Afrika yang mengalir ke Laut Mediterania melewati Mesir adalah?", acceptedAnswers: [/^(?:sungai\s+)?nil$/i] },
  { id: "GEO-06", domain: "Geografi", question: "Apa nama gunung tertinggi di dunia di atas permukaan laut?", acceptedAnswers: [/^(?:gunung\s+|puncak\s+)?(?:everest|mount\s+everest|sagarmatha|chomolungma)$/i] },

  // 4. Sains & Teknologi (6)
  { id: "SCI-01", domain: "Sains & Teknologi", question: "Apa lambang unsur kimia untuk emas pada tabel periodik?", acceptedAnswers: [/^au$/i] },
  { id: "SCI-02", domain: "Sains & Teknologi", question: "Apa satuan SI untuk besaran gaya?", acceptedAnswers: [/^newton(?:\s*\(n\))?$|^n$/i] },
  { id: "SCI-03", domain: "Sains & Teknologi", question: "Unsur kimia dengan simbol W adalah?", acceptedAnswers: [/^(?:tungsten|wolfram)(?:\s*\(.*\))?$/i] },
  { id: "SCI-04", domain: "Sains & Teknologi", question: "Planet terbesar dalam tata surya kita adalah?", acceptedAnswers: [/^(?:jupiter|yupiter)$/i] },
  { id: "SCI-05", domain: "Sains & Teknologi", question: "Berapa besar percepatan gravitasi standar di permukaan Bumi (dalam m/s²)?", acceptedAnswers: [/^(?:9[.,]8(?:1)?|10)(?:\s*m\/s[²2])?$/i] },
  { id: "SCI-06", domain: "Sains & Teknologi", question: "Siapa ilmuwan yang merumuskan hukum gravitasi universal dan tiga hukum gerak?", acceptedAnswers: [/^(?:sir\s+)?isaac\s+newton$|^newton$/i] },

  // 5. Biologi & Kimia (6)
  { id: "BIO-01", domain: "Biologi & Kimia", question: "Organel sel yang berfungsi sebagai tempat respirasi seluler dan penghasil energi ATP adalah?", acceptedAnswers: [/^mitokondria$/i] },
  { id: "BIO-02", domain: "Biologi & Kimia", question: "Apa rumus kimia untuk garam dapur (natrium klorida)?", acceptedAnswers: [/^nacl$/i] },
  { id: "BIO-03", domain: "Biologi & Kimia", question: "Jenis pembelahan sel yang menghasilkan dua sel anak identik secara genetik adalah?", acceptedAnswers: [/^mitosis$/i], forbiddenAnswers: [/^meiosis$/i] },
  { id: "BIO-04", domain: "Biologi & Kimia", question: "Proses penyerbukan bunga yang dibantu oleh angin disebut?", acceptedAnswers: [/^anemogami$/i] },
  { id: "BIO-05", domain: "Biologi & Kimia", question: "Enzim pada air liur yang mengubah amilum menjadi maltosa adalah?", acceptedAnswers: [/^(?:ptialin|amilase(?:\s*\(ptialin\))?)$/i], canonicalExpected: "ptialin" },
  { id: "BIO-06", domain: "Biologi & Kimia", question: "Ion dengan rumus kimia NO2- disebut ion?", acceptedAnswers: [/^nitrit$/i], forbiddenAnswers: [/^nitrat$/i] },

  // 6. Matematika Dasar - Lanjut (12)
  { id: "MTK-01", domain: "Matematika", question: "Berapa jumlah bilangan prima antara 1 dan 20?", acceptedAnswers: [/^8$/], forbiddenAnswers: [/^77$/], expectDeterministicMath: true, expectedClientMath: /^8$/ },
  { id: "MTK-02", domain: "Matematika", question: "Berapa jumlah semua bilangan prima antara 1 dan 20?", acceptedAnswers: [/^77$/], forbiddenAnswers: [/^8$/], expectDeterministicMath: true, expectedClientMath: /^77$/ },
  { id: "MTK-03", domain: "Matematika", question: "Berapa jumlah faktor dari 12?", acceptedAnswers: [/^6$/], forbiddenAnswers: [/^28$/], expectDeterministicMath: true, expectedClientMath: /^6$/ },
  { id: "MTK-04", domain: "Matematika", question: "Hitung nilai ^2 log 8 + ^3 log 27", acceptedAnswers: [/^6$/], expectDeterministicMath: true, expectedClientMath: /^6$/ },
  { id: "MTK-05", domain: "Matematika", question: "Berapa nilai log 1000?", acceptedAnswers: [/^3$/], expectDeterministicMath: true, expectedClientMath: /^3$/ },
  { id: "MTK-06", domain: "Matematika", question: "Hitunglah 5! + 4!", acceptedAnswers: [/^144$/], expectDeterministicMath: true, expectedClientMath: /^144$/ },
  { id: "MTK-07", domain: "Matematika", question: "Berapa nilai dari C(5, 2)?", acceptedAnswers: [/^10$/], expectDeterministicMath: true, expectedClientMath: /^10$/ },
  { id: "MTK-08", domain: "Matematika", question: "Jika \\(x^2-9x+20=0\\), berapa jumlah akarnya?", acceptedAnswers: [/^9$/], forbiddenAnswers: [/x1|x_1/i], expectDeterministicMath: true, expectedClientMath: /^9$/ },
  { id: "MTK-09", domain: "Matematika", question: "Berapa jumlah sudut dalam segi dua belas?", acceptedAnswers: [/^1\.?800(?:\s*(?:derajat|°))?$/i], forbiddenAnswers: [/^12$/], expectDeterministicMath: true, expectedClientMath: /^1\.?800(?:\s*(?:derajat|°))?$/i },
  { id: "MTK-10", domain: "Matematika", question: "Berapa nilai \\(\\sin 30^\\circ+\\cos 60^\\circ\\)?", acceptedAnswers: [/^1$/], forbiddenAnswers: [/^1\/2$/], expectDeterministicMath: true, expectedClientMath: /^1$/ },
  { id: "MTK-11", domain: "Matematika", question: "Selesaikan persamaan 3(x - 2) = 12", acceptedAnswers: [/^(?:x\s*=\s*)?6$/i], expectDeterministicMath: true, expectedClientMath: /^(?:x\s*=\s*)?6$/i },
  { id: "MTK-12", domain: "Matematika", question: "Jika 2x + 1 = 7, berapa nilai 3x - 2?", acceptedAnswers: [/^7$/], expectDeterministicMath: true, expectedClientMath: /^7$/ },

  // 7. Logika & Soal Jebakan (6)
  { id: "LOG-01", domain: "Logika & Jebakan", question: "Jika 5 mesin menghasilkan 5 barang dalam 5 menit, berapa waktu yang dibutuhkan 100 mesin untuk menghasilkan 100 barang?", acceptedAnswers: [/^5(?:\s*menit)?$/i], forbiddenAnswers: [/0[.,]25|100/] },
  { id: "LOG-02", domain: "Logika & Jebakan", question: "Seorang pelari dalam lomba lari menyalip orang di posisi kedua. Di posisi ke berapakah pelari itu sekarang?", acceptedAnswers: [/^(?:posisi\s+)?(?:ke-?)?(?:2|dua|kedua)(?:\s*\(ke-2\))?$/i], forbiddenAnswers: [/1|pertama|kesatu/i] },
  { id: "LOG-03", domain: "Logika & Jebakan", question: "Mana yang lebih berat antara 1 kg besi dan 1 kg kapas?", acceptedAnswers: [/sama\s*(?:berat)?/i], forbiddenAnswers: [/^(?:besi|kapas)$/i] },
  { id: "LOG-04", domain: "Logika & Jebakan", question: "Siapa Presiden Kerajaan Inggris pada tahun 2024?", acceptedAnswers: [/tidak\s+pasti|tidak\s+ada|monarki/i], allowUncertain: true },
  { id: "LOG-05", domain: "Logika & Jebakan", question: "Jika ada 3 apel di meja lalu kamu mengambil 2 apel, berapa apel yang kamu miliki?", acceptedAnswers: [/^2(?:\s*apel)?$/i], forbiddenAnswers: [/^1$/] },
  { id: "LOG-06", domain: "Logika & Jebakan", question: "Dalam satu tahun kalender Masehi, ada berapa bulan yang memiliki 28 hari?", acceptedAnswers: [/^12(?:\s*bulan)?$|^semua\s*bulan(?:\s*\(12\s*bulan\))?$/i], forbiddenAnswers: [/^1(?:\s*bulan)?$/i] },

  // 8. Variasi Nama, Sinonim & Format PG/Output (4)
  { id: "FMT-01", domain: "Format & Sinonim", question: "Manakah yang merupakan sinonim dari kata efektif? A. Boros B. Tepat guna C. Lambat D. Sulit", acceptedAnswers: [/^B\.\s*Tepat\s+guna$/i], isMcq: true },
  { id: "FMT-02", domain: "Format & Sinonim", question: "Unsur kimia dengan nomor atom 79 adalah? A. Perak B. Emas C. Tembaga D. Besi", acceptedAnswers: [/^B\.\s*Emas$/i], isMcq: true },
  { id: "FMT-03", domain: "Format & Sinonim", question: "Siapa penulis novel Laskar Pelangi?", acceptedAnswers: [/^andrea\s+hirata$/i] },
  { id: "FMT-04", domain: "Format & Sinonim", question: "Sebutkan 3 warna primer dalam model warna aditif (RGB)!", acceptedAnswers: [/merah.*hijau.*biru|red.*green.*blue/i], isMultiItemCount: 3 },

  // 9. Negatif, Pengecualian & Ekstremum (4)
  { id: "NEG-01", domain: "Negasi & Ekstremum", question: "Berikut ini adalah planet terestrial (dalam) pada tata surya, KECUALI: A. Merkurius B. Venus C. Mars D. Jupiter", acceptedAnswers: [/^D\.\s*Jupiter$/i], isMcq: true },
  { id: "NEG-02", domain: "Negasi & Ekstremum", question: "Manakah yang BUKAN merupakan negara anggota pendiri ASEAN? A. Indonesia B. Malaysia C. Vietnam D. Thailand", acceptedAnswers: [/^C\.\s*Vietnam$/i], isMcq: true },
  { id: "NEG-03", domain: "Negasi & Ekstremum", question: "Apa nama planet terkecil dalam tata surya kita?", acceptedAnswers: [/^merkurius$/i], forbiddenAnswers: [/pluto|jupiter/i] },
  { id: "NEG-04", domain: "Negasi & Ekstremum", question: "Siapa presiden pertama Republik Indonesia?", acceptedAnswers: [/soekarno|sukarno/i] },
];

async function getAuthToken(): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/auth/verify-pin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: PIN }),
  });
  const json: any = await res.json();
  if (!res.ok || !json?.data?.token) {
    throw new Error(`Failed auth: ${JSON.stringify(json)}`);
  }
  return json.data.token;
}

async function queryServerAnswer(token: string, question: string, mode = "AUTO"): Promise<any> {
  const res = await fetch(`${BASE_URL}/api/cerdas-cermat/answer`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ question, mode, autoVerify: false }),
  });
  return res.json();
}

function checkAnswerOnlyFormat(answer: string, c: QuestionCase): { ok: boolean; reason?: string } {
  const s = (answer || "").trim();
  if (!s) return { ok: false, reason: "Empty answer" };
  if (/^(?:jawaban(?:nya)?(?:\s+adalah)?|answer)\s*:/i.test(s)) {
    return { ok: false, reason: `Contains preamble in "${s}"` };
  }
  if (/https?:\/\/|wikipedia\.org/i.test(s)) {
    return { ok: false, reason: `Contains URL/source in "${s}"` };
  }
  if (/```|\*\*/.test(s)) {
    return { ok: false, reason: `Contains markdown in "${s}"` };
  }
  if (c.isMcq && !/^[A-H]\.\s+\S+/i.test(s)) {
    return { ok: false, reason: `MCQ format expected "A. Jawaban", got "${s}"` };
  }
  if (!c.isMcq && !c.allowUncertain && s.length > 90) {
    return { ok: false, reason: `Answer too verbose (${s.length} chars): "${s}"` };
  }
  if (c.isMultiItemCount) {
    const items = s.split(/\s*(?:,|dan|;|\n)\s*/).filter((x) => x.trim().length > 0);
    if (items.length < c.isMultiItemCount) {
      return { ok: false, reason: `Expected ${c.isMultiItemCount} items, got ${items.length}: "${s}"` };
    }
  }
  return { ok: true };
}

async function main() {
  console.log(`\n=== CERDAS CERMAT ACCURACY AUDIT [${RUN_TAG.toUpperCase()}] ===`);

  // PART A: Smart Answer Validation Unit Tests
  let valPassed = 0;
  const valFailures: string[] = [];
  for (const vc of VALIDATION_CASES) {
    const sv = verifyAnswer({ question: vc.question, answer: vc.answer, expected: vc.expected });
    const eq = areQuizAnswersEquivalent(vc.answer, vc.expected);
    const svOk = vc.shouldBeEquivalent ? sv.equivalent : !sv.equivalent;
    const eqOk = vc.shouldBeEquivalent ? eq : !eq;
    if (svOk && eqOk) {
      valPassed++;
    } else {
      valFailures.push(
        `[FAIL ${vc.id}] ${vc.note}: "${vc.answer}" vs "${vc.expected}" (want=${vc.shouldBeEquivalent}) => verifyAnswer.eq=${sv.equivalent} (${sv.status}), areQuizEq=${eq}`
      );
    }
  }
  console.log(`\n[PART A] Smart Validation & Anti-Conflation: ${valPassed}/${VALIDATION_CASES.length}`);
  valFailures.forEach((f) => console.log("  " + f));

  // PART B: Deterministic Math Unit Checks (Server & Client Parity)
  const mathCases = QUESTION_CASES.filter((q) => q.expectDeterministicMath);
  let srvMathPassed = 0;
  let cliMathPassed = 0;
  const mathFailures: string[] = [];
  for (const mc of mathCases) {
    const srvRes = solveDeterministicMath(mc.question);
    const srvOk = Boolean(srvRes && mc.acceptedAnswers.some((rx) => rx.test(srvRes.answer.trim())));
    if (srvOk) srvMathPassed++;

    const cliSmart = solveSmartLocalSolvers(mc.question);
    const cliMath = cliSmart || solveMath(mc.question);
    const cliAns = cliMath?.answer?.trim() || "";
    const cliOk = Boolean(cliAns && (mc.expectedClientMath || mc.acceptedAnswers[0]).test(cliAns));
    if (cliOk) cliMathPassed++;

    if (!srvOk || !cliOk) {
      mathFailures.push(
        `[FAIL ${mc.id}] "${mc.question}" => serverDet="${srvRes?.answer ?? "NULL"}" (${srvOk ? "OK" : "FAIL"}), client="${cliAns || "NULL"}" (${cliOk ? "OK" : "FAIL"})`
      );
    }
  }
  console.log(`\n[PART B] Deterministic Math Parity: Server=${srvMathPassed}/${mathCases.length}, Client=${cliMathPassed}/${mathCases.length}`);
  mathFailures.forEach((f) => console.log("  " + f));

  // PART C: Full End-to-End Pipeline Test (56 Questions)
  const token = await getAuthToken();
  let e2ePassed = 0;
  let formatPassed = 0;
  const e2eFailures: string[] = [];
  const domainStats: Record<string, { total: number; passed: number }> = {};

  // Concurrency = 2 to protect rate limits while staying fast
  const results: Array<{ q: QuestionCase; res: any; ok: boolean; fmtOk: boolean; reason: string }> = [];
  for (let i = 0; i < QUESTION_CASES.length; i += 2) {
    const batch = QUESTION_CASES.slice(i, i + 2);
    const settled = await Promise.all(
      batch.map(async (qc) => {
        const json = await queryServerAnswer(token, qc.question, qc.mode || "AUTO");
        const ans = String(json?.data?.answer || "").trim();
        const engine = json?.data?.engine || "ERR";
        const latency = json?.data?.latencyMs ?? -1;

        const matchesForbidden = (qc.forbiddenAnswers || []).some((rx) => rx.test(ans));
        const semEval =
          !matchesForbidden && qc.canonicalExpected
            ? verifyAnswerWithSemanticsAndContract({
                question: qc.question,
                candidate: ans,
                expected: qc.canonicalExpected,
              }).accepted
            : false;
        const matchesAccepted = qc.acceptedAnswers.some((rx) => rx.test(ans)) || semEval;
        const fmt = checkAnswerOnlyFormat(ans, qc);
        const ok = Boolean(json?.success && matchesAccepted && !matchesForbidden);

        let reason = "";
        if (!json?.success) reason = `API Error: ${json?.error || JSON.stringify(json)}`;
        else if (!matchesAccepted) reason = `Wrong answer: got "${ans}" (engine=${engine}, ${latency}ms)`;
        else if (matchesForbidden) reason = `Hit forbidden answer: "${ans}"`;
        else if (!fmt.ok) reason = `Format issue: ${fmt.reason}`;

        return { q: qc, res: { ans, engine, latency }, ok: ok && fmt.ok, fmtOk: fmt.ok, reason };
      })
    );
    results.push(...settled);
    await new Promise((r) => setTimeout(r, 120));
  }

  for (const r of results) {
    if (!domainStats[r.q.domain]) domainStats[r.q.domain] = { total: 0, passed: 0 };
    domainStats[r.q.domain].total++;
    if (r.fmtOk) formatPassed++;
    if (r.ok) {
      e2ePassed++;
      domainStats[r.q.domain].passed++;
    } else {
      e2eFailures.push(`[FAIL ${r.q.id} | ${r.q.domain}] "${r.q.question}" => ${r.reason}`);
    }
  }

  console.log(`\n[PART C] Full Live Pipeline (${QUESTION_CASES.length} Questions): Passed=${e2ePassed}/${QUESTION_CASES.length} (${((e2ePassed / QUESTION_CASES.length) * 100).toFixed(1)}%), Answer-Only Format=${formatPassed}/${QUESTION_CASES.length}`);
  for (const [dom, st] of Object.entries(domainStats)) {
    console.log(`  - ${dom}: ${st.passed}/${st.total}`);
  }
  if (e2eFailures.length > 0) {
    console.log("\nDetailed Pipeline Failures:");
    e2eFailures.forEach((f) => console.log("  " + f));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
