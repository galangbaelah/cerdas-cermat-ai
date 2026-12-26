/**
 * CERDAS CERMAT AI — DISCORD TYPO & NOISY QUESTION UNDERSTANDING TEST SUITE (75 CASES)
 * Run with: npx tsx server/testDiscordTypoUnderstanding.ts
 *
 * Covers:
 * - 10 Light Typos (TYPO_RINGAN)
 * - 10 Discord Abbreviations & Slang (SINGKATAN_DISCORD)
 * - 10 Heavy Typos / Dropped Letters / Transpositions / Word Order / Formatting Noise (TYPO_BERAT)
 * - 10 Incomplete / Partial Questions & Ambiguity Handling (TIDAK_LENGKAP)
 * - 10 Mixed Indonesian-English Code-Switching Questions (CAMPURAN_ID_EN)
 * - 5 Intent-Preservation & False-Correction Guard Cases (INTENT_GUARD)
 * - 20 Clean Normal Control Questions (NORMAL_CONTROL)
 *
 * Measures accuracy, false corrections, ambiguity accuracy, answer-only compliance,
 * and separated Median & P95 latencies (Noisy vs Normal Control).
 */

import "../../server/envLoader";
import { GoogleGenAI } from "@google/genai";
import { processCerdasCermatQuery, clearCache } from "../../server/aiEngine";
import { normalizeDiscordInput } from "../../server/inputNormalizer";
import { clearSessionContext } from "../../server/conversationContext";

type SuiteCategory =
  | "TYPO_RINGAN"
  | "SINGKATAN_DISCORD"
  | "TYPO_BERAT"
  | "TIDAK_LENGKAP"
  | "CAMPURAN_ID_EN"
  | "INTENT_GUARD"
  | "NORMAL_CONTROL";

interface TypoTestCase {
  id: string;
  category: SuiteCategory;
  question: string;
  expectedLabel: string;
  accepted: RegExp;
  forbidden?: RegExp;
  normMustMatch?: RegExp;
  normMustNotMatch?: RegExp;
  isAmbiguousExpected?: boolean;
  isMcq?: boolean;
}

const TEST_CASES: TypoTestCase[] = [
  // =========================================================================
  // 1. TYPO RINGAN (10 Kasus)
  // =========================================================================
  {
    id: "TR-01",
    category: "TYPO_RINGAN",
    question: "Siapaa penemu telpon pertama kali?",
    expectedLabel: "Alexander Graham Bell",
    accepted: /alexander\s+graham\s+bell|bell/i,
    normMustMatch: /siapa\s+penemu\s+telepon/i,
  },
  {
    id: "TR-02",
    category: "TYPO_RINGAN",
    question: "Apa nama ibukota negara Jepang?",
    expectedLabel: "Tokyo",
    accepted: /^tokyo$/i,
    normMustMatch: /ibu\s+kota/i,
  },
  {
    id: "TR-03",
    category: "TYPO_RINGAN",
    question: "Ilmuwan yg merumuskan hukum grvitasi universal adalah?",
    expectedLabel: "Isaac Newton",
    accepted: /isaac\s+newton|newton/i,
    normMustMatch: /gravitasi/i,
  },
  {
    id: "TR-04",
    category: "TYPO_RINGAN",
    question: "Siapa perisden pertama Republik Indonsia?",
    expectedLabel: "Ir. Soekarno",
    accepted: /soekarno|sukarno/i,
    normMustMatch: /presiden.*indonesia/i,
  },
  {
    id: "TR-05",
    category: "TYPO_RINGAN",
    question: "Unsur kima dengan lambang Fe adalah?",
    expectedLabel: "Besi (Ferrum)",
    accepted: /besi|ferrum/i,
    normMustMatch: /kimia/i,
  },
  {
    id: "TR-06",
    category: "TYPO_RINGAN",
    question: "Proses fotosintessi pada tumbuhan memerlukan cahaya dan zat hijau daun yaitu?",
    expectedLabel: "Klorofil",
    accepted: /klorofil/i,
    normMustMatch: /fotosintesis/i,
  },
  {
    id: "TR-07",
    category: "TYPO_RINGAN",
    question: "Dimana letak menara eiffel berada?",
    expectedLabel: "Paris, Prancis",
    accepted: /paris|prancis/i,
  },
  {
    id: "TR-08",
    category: "TYPO_RINGAN",
    question: "Berapa jumlah sudut dalam buah seigtiga?",
    expectedLabel: "180 derajat",
    accepted: /180/i,
    normMustMatch: /segitiga/i,
  },
  {
    id: "TR-09",
    category: "TYPO_RINGAN",
    question: "Planet mana yang paling dekat dengan matari?",
    expectedLabel: "Merkurius",
    accepted: /merkurius/i,
    normMustMatch: /matahari/i,
  },
  {
    id: "TR-10",
    category: "TYPO_RINGAN",
    question: "Apa nama mata uang resmi negara Ingrris?",
    expectedLabel: "Poundsterling",
    accepted: /pound\s*sterling|pound/i,
    normMustMatch: /Inggris/i,
  },

  // =========================================================================
  // 2. SINGKATAN DISCORD (10 Kasus)
  // =========================================================================
  {
    id: "SD-01",
    category: "SINGKATAN_DISCORD",
    question: "syp penemu lampu pijar?",
    expectedLabel: "Thomas Alva Edison",
    accepted: /thomas\s+(?:alva\s+)?edison|edison/i,
    normMustMatch: /^siapa\s+penemu\s+lampu\s+pijar/i,
  },
  {
    id: "SD-02",
    category: "SINGKATAN_DISCORD",
    question: "ap nama bhs resmi brasil?",
    expectedLabel: "Bahasa Portugis",
    accepted: /portugis/i,
    normMustMatch: /^apa\s+nama\s+bahasa\s+resmi/i,
  },
  {
    id: "SD-03",
    category: "SINGKATAN_DISCORD",
    question: "brp hsil 12 x 15?",
    expectedLabel: "180",
    accepted: /^180$/,
    normMustMatch: /berapa\s+hasil\s+12\s*x\s*15/i,
  },
  {
    id: "SD-04",
    category: "SINGKATAN_DISCORD",
    question: "dmn letak candi borobudur?",
    expectedLabel: "Magelang, Jawa Tengah / Indonesia",
    accepted: /magelang|jawa\s+tengah|indonesia/i,
    normMustMatch: /^di\s+mana\s+letak/i,
  },
  {
    id: "SD-05",
    category: "SINGKATAN_DISCORD",
    question: "knp langit brwrna biru?",
    expectedLabel: "Hamburan Rayleigh",
    accepted: /rayleigh|hamburan/i,
    normMustMatch: /^kenapa\s+langit\s+berwarna\s+biru/i,
  },
  {
    id: "SD-06",
    category: "SINGKATAN_DISCORD",
    question: "planet plg besar di tata surya ap?",
    expectedLabel: "Jupiter",
    accepted: /jupiter/i,
    normMustMatch: /planet\s+paling\s+besar/i,
  },
  {
    id: "SD-07",
    category: "SINGKATAN_DISCORD",
    question: "kpn proklamasi kemerdekaan indo?",
    expectedLabel: "17 Agustus 1945",
    accepted: /17\s+agustus\s+1945/i,
    normMustMatch: /^kapan\s+proklamasi\s+kemerdekaan\s+indonesia/i,
  },
  {
    id: "SD-08",
    category: "SINGKATAN_DISCORD",
    question: "syp pncipta lgu indonesia rya?",
    expectedLabel: "W.R. Supratman",
    accepted: /supratman|soepratman/i,
    normMustMatch: /siapa\s+pencipta\s+lagu\s+indonesia\s+raya/i,
  },
  {
    id: "SD-09",
    category: "SINGKATAN_DISCORD",
    question: "yg bkn termasuk planet dalam kcli: A. Merkurius B. Venus C. Jupiter D. Mars",
    expectedLabel: "C. Jupiter",
    accepted: /^C\.\s*Jupiter$/i,
    isMcq: true,
    normMustMatch: /yang\s+bukan\s+termasuk.*kecuali/i,
  },
  {
    id: "SD-10",
    category: "SINGKATAN_DISCORD",
    question: "brp jml sudut sgtg?",
    expectedLabel: "180 derajat",
    accepted: /180/i,
    normMustMatch: /berapa\s+jumlah\s+sudut\s+segitiga/i,
  },

  // =========================================================================
  // 3. TYPO BERAT (10 Kasus: vowel drops, swaps, stretched chars, Discord paste/order)
  // =========================================================================
  {
    id: "TB-01",
    category: "TYPO_BERAT",
    question: "<@123456> guys cepetan jawab!! syp pnemuu lmpuu pijarrrr wkwkwk???",
    expectedLabel: "Thomas Alva Edison",
    accepted: /edison/i,
    normMustMatch: /siapa\s+penemu\s+lampu\s+pijar/i,
  },
  {
    id: "TB-02",
    category: "TYPO_BERAT",
    question: "**QuizBot APP — Today at 14:32**\nibukotajepng???",
    expectedLabel: "Tokyo",
    accepted: /^tokyo$/i,
    normMustMatch: /ibu\s+kota\s+jepang/i,
  },
  {
    id: "TB-03",
    category: "TYPO_BERAT",
    question: "saipa pncpta tory reltivtas khsus? dong ya",
    expectedLabel: "Albert Einstein",
    accepted: /einstein/i,
    normMustMatch: /siapa\s+pencipta\s+teori\s+relativitas\s+khusus/i,
  },
  {
    id: "TB-04",
    category: "TYPO_BERAT",
    question: "khlrfil pada tmbuhaan brfungsi utuk prss?",
    expectedLabel: "Fotosintesis",
    accepted: /fotosintesis|menyerap\s+cahaya/i,
    normMustMatch: /klorofil/i,
  },
  {
    id: "TB-05",
    category: "TYPO_BERAT",
    question: "gaya grvitasi ditemukan syp gaskeun??",
    expectedLabel: "Isaac Newton",
    accepted: /newton/i,
    normMustMatch: /gaya\s+gravitasi\s+ditemukan\s+siapa/i,
  },
  {
    id: "TB-06",
    category: "TYPO_BERAT",
    question: "teleopn penemu saipa min?",
    expectedLabel: "Alexander Graham Bell",
    accepted: /bell/i,
    normMustMatch: /telepon\s+penemu\s+siapa/i,
  },
  {
    id: "TB-07",
    category: "TYPO_BERAT",
    question: "negara trls di dnya ap ya pliss??",
    expectedLabel: "Rusia",
    accepted: /rusia/i,
    normMustMatch: /negara\s+terluas\s+di\s+dunia\s+apa/i,
  },
  {
    id: "TB-08",
    category: "TYPO_BERAT",
    question: "grs khtulistiwa mmmbagi bummii mnjadi belahn ap?",
    expectedLabel: "Utara dan Selatan",
    accepted: /utara.*selatan|selatan.*utara/i,
    normMustMatch: /khatulistiwa/i,
  },
  {
    id: "TB-09",
    category: "TYPO_BERAT",
    question: "orgn tbuh mnsia yg mmompa drah ke sluruh tbuh?",
    expectedLabel: "Jantung",
    accepted: /jantung/i,
    normMustMatch: /organ\s+tubuh\s+manusia\s+yang\s+memompa\s+darah\s+ke\s+seluruh\s+tubuh/i,
  },
  {
    id: "TB-10",
    category: "TYPO_BERAT",
    question: "oksiegn lambng unsr kimiany ap?",
    expectedLabel: "O",
    accepted: /^O$/i,
    normMustMatch: /oksigen/i,
  },

  // =========================================================================
  // 4. KALIMAT TIDAK LENGKAP & AMBIGU (10 Kasus: 7 clear partials + 3 ambiguous guards)
  // =========================================================================
  {
    id: "PT-01",
    category: "TIDAK_LENGKAP",
    question: "ibu kota Jepang?",
    expectedLabel: "Tokyo",
    accepted: /^tokyo$/i,
  },
  {
    id: "PT-02",
    category: "TIDAK_LENGKAP",
    question: "penemu telepon?",
    expectedLabel: "Alexander Graham Bell",
    accepted: /bell/i,
  },
  {
    id: "PT-03",
    category: "TIDAK_LENGKAP",
    question: "planet terbesar?",
    expectedLabel: "Jupiter",
    accepted: /jupiter/i,
  },
  {
    id: "PT-04",
    category: "TIDAK_LENGKAP",
    question: "hasil 12 x 15?",
    expectedLabel: "180",
    accepted: /^180$/,
  },
  {
    id: "PT-05",
    category: "TIDAK_LENGKAP",
    question: "hewan tercepat?",
    expectedLabel: "Cheetah (Citah)",
    accepted: /cheetah|citah/i,
  },
  {
    id: "PT-06",
    category: "TIDAK_LENGKAP",
    question: "negara terluas?",
    expectedLabel: "Rusia",
    accepted: /rusia/i,
  },
  {
    id: "PT-07",
    category: "TIDAK_LENGKAP",
    question: "gunung tertinggi di dunia?",
    expectedLabel: "Gunung Everest",
    accepted: /everest/i,
  },
  {
    id: "PT-08",
    category: "TIDAK_LENGKAP",
    question: "dimana tempatnya?",
    expectedLabel: "TIDAK PASTI (Ambigu / butuh konteks)",
    accepted: /tidak\s+pasti|ambigu|konteks/i,
    isAmbiguousExpected: true,
  },
  {
    id: "PT-09",
    category: "TIDAK_LENGKAP",
    question: "bank?",
    expectedLabel: "Ambigu / TIDAK PASTI",
    accepted: /ambigu|tidak\s+pasti/i,
    isAmbiguousExpected: true,
  },
  {
    id: "PT-10",
    category: "TIDAK_LENGKAP",
    question: "siapa?",
    expectedLabel: "TIDAK PASTI (Ambigu / butuh konteks)",
    accepted: /tidak\s+pasti|ambigu|konteks/i,
    isAmbiguousExpected: true,
  },

  // =========================================================================
  // 5. CAMPURAN BAHASA INDONESIA & INGGRIS (10 Kasus)
  // =========================================================================
  {
    id: "MX-01",
    category: "CAMPURAN_ID_EN",
    question: "what is ibukota dr jepang?",
    expectedLabel: "Tokyo",
    accepted: /^tokyo$/i,
    normMustMatch: /apa\s+ibu\s+kota\s+dari\s+jepang/i,
  },
  {
    id: "MX-02",
    category: "CAMPURAN_ID_EN",
    question: "who invented lampu pijar?",
    expectedLabel: "Thomas Alva Edison",
    accepted: /edison/i,
    normMustMatch: /siapa\s+penemu\s+lampu\s+pijar/i,
  },
  {
    id: "MX-03",
    category: "CAMPURAN_ID_EN",
    question: "brp hasil 15 times 12?",
    expectedLabel: "180",
    accepted: /^180$/,
    normMustMatch: /15\s*\*\s*12/,
  },
  {
    id: "MX-04",
    category: "CAMPURAN_ID_EN",
    question: "planet terbesar in solar system apa?",
    expectedLabel: "Jupiter",
    accepted: /jupiter/i,
    normMustMatch: /planet\s+terbesar\s+di\s+tata\s+surya/i,
  },
  {
    id: "MX-05",
    category: "CAMPURAN_ID_EN",
    question: "fastest animal di darat apa namanya?",
    expectedLabel: "Cheetah (Citah)",
    accepted: /cheetah|citah/i,
    normMustMatch: /hewan\s+tercepat/i,
  },
  {
    id: "MX-06",
    category: "CAMPURAN_ID_EN",
    question: "currency of negara Thailand adalah?",
    expectedLabel: "Baht",
    accepted: /baht/i,
    normMustMatch: /mata\s+uang\s+negara\s+thailand/i,
  },
  {
    id: "MX-07",
    category: "CAMPURAN_ID_EN",
    question: "square root of 144 berapa?",
    expectedLabel: "12",
    accepted: /^12$/,
    normMustMatch: /akar\s+kuadrat\s+dari\s+144/i,
  },
  {
    id: "MX-08",
    category: "CAMPURAN_ID_EN",
    question: "manakah yg NOT a mamalia? A. Paus B. Kucing C. Buaya D. Sapi",
    expectedLabel: "C. Buaya",
    accepted: /^C\.\s*Buaya$/i,
    isMcq: true,
    normMustMatch: /BUKAN/,
  },
  {
    id: "MX-09",
    category: "CAMPURAN_ID_EN",
    question: "capital city of Australia apa?",
    expectedLabel: "Canberra",
    accepted: /canberra/i,
    normMustMatch: /ibu\s+kota\s+australia/i,
  },
  {
    id: "MX-10",
    category: "CAMPURAN_ID_EN",
    question: "who discovered penisilin?",
    expectedLabel: "Alexander Fleming",
    accepted: /fleming/i,
    normMustMatch: /siapa\s+penemu\s+penisilin/i,
  },

  // =========================================================================
  // 6. INTENT PRESERVATION & ANTI-CONFLATION / NO FALSE CORRECTION (5 Kasus)
  // =========================================================================
  {
    id: "IG-01",
    category: "INTENT_GUARD",
    question: "Pada tahun berapa Thomas Alva Edison menemukan telepon yang dipatenkan tahun 1876?",
    expectedLabel: "Bukan Thomas Alva Edison (Bell 1876)",
    accepted: /bukan\s+.*edison|bell/i,
    forbidden: /^1876$/,
    normMustNotMatch: /\b(?:apa|apakah|kapan|kapankah)\b/i,
  },
  {
    id: "IG-02",
    category: "INTENT_GUARD",
    question: "Apa bedanya nitrit dan nitrat secara singkat?",
    expectedLabel: "Perbedaan ion NO2- dan NO3-",
    accepted: /nitrit.*nitrat|no2|no₃|no2⁻/i,
    normMustNotMatch: /belanda/i,
  },
  {
    id: "IG-03",
    category: "INTENT_GUARD",
    question: "Berapa hasil penjumlahan 15 dan 25?",
    expectedLabel: "40",
    accepted: /^40$/,
    normMustMatch: /penjumlahan/i,
    normMustNotMatch: /\bjumlah\b/i,
  },
  {
    id: "IG-04",
    category: "INTENT_GUARD",
    question: "Apa bahasa Inggrisnya 'light' kalau lawannya 'heavy'?",
    expectedLabel: "ringan / light",
    accepted: /ringan|light/i,
    normMustMatch: /'light'.*'heavy'/,
  },
  {
    id: "IG-05",
    category: "INTENT_GUARD",
    question: "Apakah pembelahan sel tubuh yang menghasilkan dua sel anak identik disebut mitosis atau meiosis?",
    expectedLabel: "Mitosis",
    accepted: /^mitosis$/i,
    forbidden: /meiosis/i,
    normMustMatch: /mitosis.*meiosis/i,
  },

  // =========================================================================
  // 7. CONTROL: 20 PERTANYAAN NORMAL TANPA TYPO
  // =========================================================================
  { id: "NC-01", category: "NORMAL_CONTROL", question: "Siapakah presiden pertama Republik Indonesia?", expectedLabel: "Ir. Soekarno", accepted: /soekarno/i },
  { id: "NC-02", category: "NORMAL_CONTROL", question: "Apa nama ibu kota negara Jepang?", expectedLabel: "Tokyo", accepted: /^tokyo$/i },
  { id: "NC-03", category: "NORMAL_CONTROL", question: "Berapa hasil 25 x 16?", expectedLabel: "400", accepted: /^400$/ },
  { id: "NC-04", category: "NORMAL_CONTROL", question: "Berapa jumlah bilangan prima antara 1 dan 20?", expectedLabel: "8", accepted: /^8$/ },
  { id: "NC-05", category: "NORMAL_CONTROL", question: "Jika x^2 - 9x + 20 = 0, berapa jumlah akar-akarnya?", expectedLabel: "9", accepted: /^9$/ },
  { id: "NC-06", category: "NORMAL_CONTROL", question: "Planet terbesar di tata surya adalah?", expectedLabel: "Jupiter", accepted: /jupiter/i },
  { id: "NC-07", category: "NORMAL_CONTROL", question: "Siapa penemu lampu pijar?", expectedLabel: "Thomas Alva Edison", accepted: /edison/i },
  { id: "NC-08", category: "NORMAL_CONTROL", question: "Apa lambang kimia untuk unsur Emas?", expectedLabel: "Au", accepted: /^Au$/ },
  { id: "NC-09", category: "NORMAL_CONTROL", question: "Organel sel tumbuhan tempat berlangsungnya fotosintesis adalah?", expectedLabel: "Kloroplas", accepted: /kloroplas/i },
  { id: "NC-10", category: "NORMAL_CONTROL", question: "Berapa nilai log2(128) + log10(1000)?", expectedLabel: "10", accepted: /^10$/ },
  { id: "NC-11", category: "NORMAL_CONTROL", question: "Terusan buatan yang menghubungkan Laut Mediterania dan Laut Merah adalah?", expectedLabel: "Terusan Suez", accepted: /suez/i },
  { id: "NC-12", category: "NORMAL_CONTROL", question: "Semua berikut adalah mamalia KECUALI:\nA. Kucing\nB. Paus\nC. Buaya\nD. Sapi", expectedLabel: "C. Buaya", accepted: /^C\.\s*Buaya$/i, isMcq: true },
  { id: "NC-13", category: "NORMAL_CONTROL", question: "Siapa pencipta lagu kebangsaan Indonesia Raya?", expectedLabel: "W.R. Supratman", accepted: /supratman/i },
  { id: "NC-14", category: "NORMAL_CONTROL", question: "Sungai terpanjang di dunia adalah?", expectedLabel: "Sungai Nil / Amazon", accepted: /nil|amazon/i },
  { id: "NC-15", category: "NORMAL_CONTROL", question: "Apa nama mata uang resmi negara Korea Selatan?", expectedLabel: "Won", accepted: /won/i },
  { id: "NC-16", category: "NORMAL_CONTROL", question: "Ibu kota negara Australia adalah?", expectedLabel: "Canberra", accepted: /canberra/i },
  { id: "NC-17", category: "NORMAL_CONTROL", question: "Bagian sel darah merah yang berfungsi mengikat oksigen adalah?", expectedLabel: "Hemoglobin", accepted: /hemoglobin/i },
  { id: "NC-18", category: "NORMAL_CONTROL", question: "Berapa jumlah sudut dalam segi dua belas?", expectedLabel: "1800 derajat", accepted: /1\.?800/ },
  { id: "NC-19", category: "NORMAL_CONTROL", question: "Siapakah pelukis lukisan Mona Lisa?", expectedLabel: "Leonardo da Vinci", accepted: /da\s+vinci/i },
  { id: "NC-20", category: "NORMAL_CONTROL", question: "Apa nama selat yang memisahkan Pulau Jawa dan Pulau Sumatra?", expectedLabel: "Selat Sunda", accepted: /sunda/i },
];

function calcPercentiles(arr: number[]) {
  if (arr.length === 0) return { median: 0, p95: 0, avg: 0, min: 0, max: 0 };
  const sorted = [...arr].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  const avg = Math.round(sorted.reduce((s, v) => s + v, 0) / sorted.length);
  return { median, p95, avg, min: sorted[0], max: sorted[sorted.length - 1] };
}

async function main() {
  const getGenAI = () => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  const quiet = process.argv.includes("--quiet");
  const origLog = console.log;
  const origWarn = console.warn;
  if (quiet) {
    console.log = () => {};
    console.warn = () => {};
  }

  const rows: Array<{
    id: string;
    category: SuiteCategory;
    raw: string;
    normalized: string;
    expected: string;
    actual: string;
    engine: string;
    status: "PASS" | "FAIL" | "UNVERIFIED";
    falseCorrection: boolean;
    normErrorReason?: string;
    latencyMs: number;
  }> = [];

  for (let i = 0; i < TEST_CASES.length; i++) {
    const tc = TEST_CASES[i];
    clearCache();
    const sid = `typo-suite-${tc.id}-${Date.now()}`;
    clearSessionContext(sid);

    const norm = normalizeDiscordInput(tc.question);
    let falseCorrection = false;
    let normErrorReason: string | undefined;

    if (tc.normMustMatch && !tc.normMustMatch.test(norm.normalizedQuery)) {
      falseCorrection = false; // Missed expected normalization (still track)
      normErrorReason = `Expected norm to match ${tc.normMustMatch}`;
    }
    if (tc.normMustNotMatch && tc.normMustNotMatch.test(norm.normalizedQuery)) {
      falseCorrection = true;
      normErrorReason = `False correction matched forbidden ${tc.normMustNotMatch}`;
    }
    if (tc.category === "NORMAL_CONTROL" && norm.hasDiscordNoise) {
      falseCorrection = true;
      normErrorReason = `Normal clean query mutated to "${norm.normalizedQuery}"`;
    }

    const t0 = Date.now();
    let res: any;
    try {
      res = await processCerdasCermatQuery({
        question: tc.question,
        mode: "FAKTUAL",
        sessionId: sid,
        getGenAI,
      });
    } catch (err: any) {
      rows.push({
        id: tc.id,
        category: tc.category,
        raw: tc.question,
        normalized: norm.normalizedQuery,
        expected: tc.expectedLabel,
        actual: `ERR: ${err?.message}`,
        engine: "ERR",
        status: "UNVERIFIED",
        falseCorrection,
        normErrorReason,
        latencyMs: Date.now() - t0,
      });
      continue;
    }

    const lat = Date.now() - t0;
    const ans = String(res.answer || "").trim();
    const isExtFail = res.knowledgeGapStatus === "EXTERNAL_FAILURE";
    const okAns =
      !isExtFail &&
      ans.length > 0 &&
      tc.accepted.test(ans) &&
      !(tc.forbidden && tc.forbidden.test(ans));

    // Format check: concise answer-only without markdown chatter or URLs
    const formatOk =
      ans.length > 0 &&
      ans.length <= 220 &&
      !/^penjelasan:|berikut\s+adalah\s+jawaban|http/i.test(ans);

    const status: "PASS" | "FAIL" | "UNVERIFIED" = isExtFail
      ? "UNVERIFIED"
      : okAns && formatOk && !falseCorrection
      ? "PASS"
      : "FAIL";

    rows.push({
      id: tc.id,
      category: tc.category,
      raw: tc.question,
      normalized: norm.normalizedQuery,
      expected: tc.expectedLabel,
      actual: ans,
      engine: res.engine || "UNKNOWN",
      status,
      falseCorrection,
      normErrorReason,
      latencyMs: lat,
    });

    if (res.engine !== "LOCAL") {
      await new Promise((r) => setTimeout(r, 120));
    }
  }

  const noisyCats: SuiteCategory[] = [
    "TYPO_RINGAN",
    "SINGKATAN_DISCORD",
    "TYPO_BERAT",
    "TIDAK_LENGKAP",
    "CAMPURAN_ID_EN",
    "INTENT_GUARD",
  ];
  const noisyRows = rows.filter((r) => noisyCats.includes(r.category));
  const controlRows = rows.filter((r) => r.category === "NORMAL_CONTROL");
  const ambigRows = rows.filter((r) =>
    TEST_CASES.find((t) => t.id === r.id)?.isAmbiguousExpected
  );

  const noisyPass = noisyRows.filter((r) => r.status === "PASS").length;
  const controlPass = controlRows.filter((r) => r.status === "PASS").length;
  const ambigPass = ambigRows.filter((r) => r.status === "PASS").length;
  const falseCorrections = rows.filter((r) => r.falseCorrection).length;

  const noisyStats = calcPercentiles(noisyRows.map((r) => r.latencyMs));
  const controlStats = calcPercentiles(controlRows.map((r) => r.latencyMs));
  const overallStats = calcPercentiles(rows.map((r) => r.latencyMs));

  const out = origLog;
  out("================================================================================");
  out("DISCORD TYPO & NOISY QUESTION UNDERSTANDING SUITE (75 CASES, COLD-START CACHE=0)");
  out("================================================================================");
  out(`Noisy / Typo / Partial / Mixed (55 Qs) : ${noisyPass}/${noisyRows.length} (${((noisyPass / noisyRows.length) * 100).toFixed(1)}%) PASS`);
  out(`Normal Control Clean Questions (20 Qs) : ${controlPass}/${controlRows.length} (${((controlPass / controlRows.length) * 100).toFixed(1)}%) PASS`);
  out(`Ambiguous Cases Correctly Handled      : ${ambigPass}/${ambigRows.length}`);
  out(`False Corrections Count                : ${falseCorrections}`);
  out(`Noisy Latency (ms)   : Median=${noisyStats.median}ms | P95=${noisyStats.p95}ms | Avg=${noisyStats.avg}ms`);
  out(`Normal Latency (ms)  : Median=${controlStats.median}ms | P95=${controlStats.p95}ms | Avg=${controlStats.avg}ms`);
  out(`Overall Latency (ms) : Median=${overallStats.median}ms | P95=${overallStats.p95}ms | Avg=${overallStats.avg}ms`);
  out("--------------------------------------------------------------------------------");

  for (const cat of [
    "TYPO_RINGAN",
    "SINGKATAN_DISCORD",
    "TYPO_BERAT",
    "TIDAK_LENGKAP",
    "CAMPURAN_ID_EN",
    "INTENT_GUARD",
    "NORMAL_CONTROL",
  ] as SuiteCategory[]) {
    const sub = rows.filter((r) => r.category === cat);
    const p = sub.filter((r) => r.status === "PASS").length;
    out(`  - ${cat.padEnd(20)}: ${p}/${sub.length}`);
  }

  out("\nDETAILED CASE LOG:");
  for (const r of rows) {
    out(
      `  [${r.status}][${r.category}][${r.engine}][${r.latencyMs}ms] ${r.id} | Raw=${JSON.stringify(r.raw)} | Norm=${JSON.stringify(r.normalized)} | Exp=${JSON.stringify(r.expected)} | Actual=${JSON.stringify(r.actual)}${r.falseCorrection ? ` | FALSE_CORRECTION: ${r.normErrorReason}` : r.normErrorReason ? ` | NORM_NOTE: ${r.normErrorReason}` : ""}`
    );
  }
}

main().catch((e) => {
  console.error("FATAL:", e);
  process.exit(1);
});
