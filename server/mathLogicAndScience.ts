import type { MathResult } from "./localMath";
import { solveSharedBasicStatistics } from "../shared/math";
import { extractMathExpression, evaluateArithmeticToFraction } from "./mathExpressions";

// ============================================================================
// 18. LOGIKA MATEMATIKA (Negasi Kuantor, Implikasi, Konvers, Invers, Silogisme)
// ============================================================================

/**
 * Parity list selection ("Manakah yang BUKAN bilangan genap: 14, 27, 36, atau 50?" -> 27).
 * Only fires when exactly one listed integer satisfies the (possibly negated) parity,
 * so ambiguous lists still escalate to the LLM.
 */
export function solveParityListSelection(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  const parityMatch = clean.match(/\b(bukan|tidak\s+termasuk|kecuali)?\s*(?:merupakan\s+)?bilangan\s+(genap|ganjil)\b/);
  if (!parityMatch) return null;
  const negated = Boolean(parityMatch[1]);
  const wantEven = parityMatch[2] === "genap";

  const listPart = clean.slice(parityMatch.index! + parityMatch[0].length);
  const numbers = (listPart.match(/-?\d+/g) || []).map((n) => parseInt(n, 10));
  if (numbers.length < 3 || numbers.length > 8) return null;

  const matches = numbers.filter((n) => {
    const isEven = ((n % 2) + 2) % 2 === 0;
    return negated ? isEven !== wantEven : isEven === wantEven;
  });
  if (matches.length !== 1) return null;

  const label = `${negated ? "bukan " : ""}bilangan ${parityMatch[2]}`;
  return {
    answer: `${matches[0]}`,
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `Dari ${numbers.join(", ")}, yang ${label} adalah ${matches[0]}.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

export function solveLogicAndSyllogism(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();

  // 1. Negasi Kuantor Universal ("Semua...")
  const negSemuaMatch = clean.match(/(?:ingkaran|negasi)\s+(?:dari\s+)?(?:pernyataan\s+)?["'“]?semua\s+([^"'”\.\?]+)["'”\.\?]?/i);
  if (negSemuaMatch) {
    const statement = negSemuaMatch[1].trim();
    let ans = "";
    if (statement.includes(" adalah ")) {
      const parts = statement.split(" adalah ");
      ans = `Beberapa ${parts[0].trim()} bukan ${parts[1].trim()}`;
    } else if (statement.includes(" yang ")) {
      const parts = statement.split(" yang ");
      ans = `Beberapa ${parts[0].trim()} tidak ${parts[1].trim()}`;
    } else {
      const verbMatch = statement.match(/^(.+?)\s+(adalah|ialah|bisa|dapat|suka|menyukai|hadir|masuk|lulus|memiliki|mempunyai|merupakan|hidup|makan|terbang)\s+(.+)$/i);
      if (verbMatch) {
        const subj = verbMatch[1].trim();
        const verb = verbMatch[2].trim();
        const pred = verbMatch[3].trim();
        const negPart = verb === "adalah" || verb === "ialah" || verb === "merupakan" ? "bukan" : "tidak";
        ans = `Beberapa ${subj} ${negPart} ${verb === "adalah" || verb === "ialah" || verb === "merupakan" ? "" : verb + " "}${pred}`.replace(/\s+/g, " ").trim();
      } else {
        const words = statement.split(/\s+/);
        if (words.length > 2) {
          const lastWord = words[words.length - 1];
          const subj = words.slice(0, -1).join(" ");
          ans = `Beberapa ${subj} tidak ${lastWord}`;
        } else {
          const subject = words[0];
          const predicate = words.slice(1).join(" ");
          ans = `Beberapa ${subject} tidak ${predicate}`;
        }
      }
    }

    return {
      answer: ans,
      category: "LOGIKA",
      confidence: 1,
      explanation: `Negasi dari kuantor universal (∀x, P(x)) adalah kuantor eksistensial (∃x, ~P(x)): "${ans}".`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 2. Negasi Kuantor Eksistensial ("Ada / Beberapa...")
  const negAdaMatch = clean.match(/(?:ingkaran|negasi)\s+(?:dari\s+)?(?:pernyataan\s+)?["'“]?(?:ada|beberapa)\s+([^"'”\.\?]+)["'”\.\?]?/i);
  if (negAdaMatch) {
    const statement = negAdaMatch[1].trim();
    let ans = "";
    if (statement.includes(" adalah ")) {
      const parts = statement.split(" adalah ");
      ans = `Semua ${parts[0].trim()} bukan ${parts[1].trim()}`;
    } else if (statement.includes(" yang ")) {
      const parts = statement.split(" yang ");
      ans = `Semua ${parts[0].trim()} tidak ${parts[1].trim()}`;
    } else {
      const verbMatch = statement.match(/^(.+?)\s+(adalah|ialah|bisa|dapat|suka|menyukai|hadir|masuk|lulus|memiliki|mempunyai|merupakan|hidup|makan|terbang)\s+(.+)$/i);
      if (verbMatch) {
        const subj = verbMatch[1].trim();
        const verb = verbMatch[2].trim();
        const pred = verbMatch[3].trim();
        const negPart = verb === "adalah" || verb === "ialah" || verb === "merupakan" ? "bukan" : "tidak";
        ans = `Semua ${subj} ${negPart} ${verb === "adalah" || verb === "ialah" || verb === "merupakan" ? "" : verb + " "}${pred}`.replace(/\s+/g, " ").trim();
      } else {
        const words = statement.split(/\s+/);
        if (words.length > 2) {
          const lastWord = words[words.length - 1];
          const subj = words.slice(0, -1).join(" ");
          ans = `Semua ${subj} tidak ${lastWord}`;
        } else {
          const subject = words[0];
          const predicate = words.slice(1).join(" ").replace(/^yang\s+/i, "");
          ans = `Semua ${subject} tidak ${predicate}`;
        }
      }
    }

    return {
      answer: ans,
      category: "LOGIKA",
      confidence: 1,
      explanation: `Negasi dari kuantor eksistensial (∃x, P(x)) adalah kuantor universal (∀x, ~P(x)): "${ans}".`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 3. Negasi Implikasi: ~(p => q) = p ^ ~q
  const negImplMatch = clean.match(/(?:ingkaran|negasi)\s+(?:dari\s+)?(?:pernyataan\s+)?["'“]?jika\s+(.+?)\s+maka\s+([^"'”\.\?]+)["'”\.\?]?/i);
  if (negImplMatch) {
    const p = negImplMatch[1].trim();
    const q = negImplMatch[2].trim();
    const ans = `${p} dan tidak ${q}`;

    return {
      answer: ans,
      category: "LOGIKA",
      confidence: 1,
      explanation: `Ingkaran dari implikasi (p => q) adalah ~(p => q) ≡ p ∧ ~q: "${ans}".`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // 4. Konvers, Invers, Kontraposisi
  const equivMatch = clean.match(/(konvers|invers|kontraposisi)\s+(?:dari\s+)?(?:pernyataan\s+)?["'“]?jika\s+(.+?)\s+maka\s+([^"'”\.\?]+)["'”\.\?]?/i);
  if (equivMatch) {
    const type = equivMatch[1].toLowerCase();
    const p = equivMatch[2].trim();
    const q = equivMatch[3].trim();

    let ans = "";
    let desc = "";
    if (type === "konvers") {
      ans = `Jika ${q} maka ${p}`;
      desc = "Konvers dari p => q adalah q => p";
    } else if (type === "invers") {
      ans = `Jika tidak ${p} maka tidak ${q}`;
      desc = "Invers dari p => q adalah ~p => ~q";
    } else if (type === "kontraposisi") {
      ans = `Jika tidak ${q} maka tidak ${p}`;
      desc = "Kontraposisi dari p => q adalah ~q => ~p";
    }

    return {
      answer: ans,
      category: "LOGIKA",
      confidence: 1,
      explanation: `${desc}: "${ans}".`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// ============================================================================
// 19. SINGKATAN & AKRONIM NASIONAL & DUNIA (UNESCO, BMKG, KPK, ASEAN, PBB, BPK, dll)
// ============================================================================

const ACRONYMS_DICT: Record<string, { full: string; desc: string }> = {
  UNESCO: { full: "United Nations Educational, Scientific and Cultural Organization", desc: "Organisasi Pendidikan, Keilmuan, dan Kebudayaan PBB" },
  WHO: { full: "World Health Organization", desc: "Organisasi Kesehatan Dunia" },
  ASEAN: { full: "Association of Southeast Asian Nations", desc: "Perhimpunan Bangsa-Bangsa Asia Tenggara" },
  UNICEF: { full: "United Nations Children's Fund", desc: "Dana Anak Perserikatan Bangsa-Bangsa" },
  PBB: { full: "Perserikatan Bangsa-Bangsa", desc: "United Nations (UN)" },
  FAO: { full: "Food and Agriculture Organization", desc: "Organisasi Pangan dan Pertanian PBB" },
  ILO: { full: "International Labour Organization", desc: "Organisasi Buruh Internasional" },
  IMF: { full: "International Monetary Fund", desc: "Dana Moneter Internasional" },
  WTO: { full: "World Trade Organization", desc: "Organisasi Perdagangan Dunia" },
  NATO: { full: "North Atlantic Treaty Organization", desc: "Pakta Pertahanan Atlantik Utara" },
  OPEC: { full: "Organization of the Petroleum Exporting Countries", desc: "Organisasi Negara-Negara Pengekspor Minyak Bumi" },
  FIFA: { full: "Fédération Internationale de Football Association", desc: "Federasi Sepak Bola Internasional" },
  IOC: { full: "International Olympic Committee", desc: "Komite Olimpiade Internasional" },
  UNHCR: { full: "United Nations High Commissioner for Refugees", desc: "Komisioner Tinggi PBB untuk Pengungsi" },
  WWF: { full: "World Wide Fund for Nature", desc: "Organisasi Konservasi Lingkungan Dunia" },
  APEC: { full: "Asia-Pacific Economic Cooperation", desc: "Kerja Sama Ekonomi Asia Pasifik" },
  OECD: { full: "Organisation for Economic Co-operation and Development", desc: "Organisasi Kerja Sama dan Pembangunan Ekonomi" },
  INTERPOL: { full: "International Criminal Police Organization", desc: "Organisasi Kepolisian Kriminalitas Internasional" },

  KPK: { full: "Komisi Pemberantasan Korupsi", desc: "Lembaga penegakan hukum tindak pidana korupsi di Indonesia" },
  BMKG: { full: "Badan Meteorologi, Klimatologi, dan Geofisika", desc: "Lembaga pengamatan cuaca, iklim, gempa, dan tsunami Indonesia" },
  BPK: { full: "Badan Pemeriksa Keuangan", desc: "Lembaga pemeriksa pengelolaan dan tanggung jawab keuangan negara" },
  DPR: { full: "Dewan Perwakilan Rakyat", desc: "Lembaga legislatif perwakilan rakyat Indonesia" },
  MPR: { full: "Majelis Permusyawaratan Rakyat", desc: "Lembaga legislatif tertinggi negara Indonesia" },
  DPD: { full: "Dewan Perwakilan Daerah", desc: "Lembaga perwakilan daerah tingkat nasional di parlemen Indonesia" },
  MK: { full: "Mahkamah Konstitusi", desc: "Lembaga yudikatif pengawal konstitusi dan undang-undang" },
  MA: { full: "Mahkamah Agung", desc: "Lembaga yudikatif tertinggi peradilan di Indonesia" },
  KY: { full: "Komisi Yudisial", desc: "Lembaga pengawas etik hakim dan pengusul calon hakim agung" },
  KPU: { full: "Komisi Pemilihan Umum", desc: "Lembaga penyelenggara pemilihan umum di Indonesia" },
  BAWASLU: { full: "Badan Pengawas Pemilihan Umum", desc: "Lembaga pengawas jalannya pemilu di Indonesia" },
  TNI: { full: "Tentara Nasional Indonesia", desc: "Kekuatan militer dan pertahanan kedaulatan negara Republik Indonesia" },
  POLRI: { full: "Kepolisian Negara Republik Indonesia", desc: "Lembaga penegak hukum dan ketertiban masyarakat di Indonesia" },
  BIN: { full: "Badan Intelijen Negara", desc: "Lembaga intelijen nasional Republik Indonesia" },
  BNN: { full: "Badan Narkotika Nasional", desc: "Lembaga pencegahan dan pemberantasan penyalahgunaan narkotika" },
  BASARNAS: { full: "Badan Nasional Pencarian dan Pertolongan", desc: "Lembaga SAR (Search and Rescue) nasional" },
  BNPB: { full: "Badan Nasional Penanggulangan Bencana", desc: "Lembaga penanggulangan bencana nasional di Indonesia" },
  BRIN: { full: "Badan Riset dan Inovasi Nasional", desc: "Lembaga riset dan inovasi terpadu nasional" },
  BPOM: { full: "Badan Pengawas Obat dan Makanan", desc: "Lembaga pengawas mutu dan keamanan obat serta makanan" },
  OJK: { full: "Otoritas Jasa Keuangan", desc: "Lembaga pengatur dan pengawas sektor industri jasa keuangan" },
  BI: { full: "Bank Indonesia", desc: "Bank sentral Republik Indonesia pemegang otoritas moneter" },
  LPS: { full: "Lembaga Penjamin Simpanan", desc: "Lembaga penjamin simpanan nasabah perbankan di Indonesia" },
  BPS: { full: "Badan Pusat Statistik", desc: "Lembaga penyedia data dan sensus statistik resmi nasional" },
  BUMN: { full: "Badan Usaha Milik Negara", desc: "Perusahaan yang seluruh atau sebagian besar modalnya milik negara" },
  BUMD: { full: "Badan Usaha Milik Daerah", desc: "Perusahaan yang dimiliki oleh pemerintah daerah" },
  APBN: { full: "Anggaran Pendapatan dan Belanja Negara", desc: "Rencana keuangan tahunan pemerintah pusat Indonesia" },
  APBD: { full: "Anggaran Pendapatan dan Belanja Daerah", desc: "Rencana keuangan tahunan pemerintah daerah" },
  KEMENDIKBUDRISTEK: { full: "Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi", desc: "Kementerian bidang pendidikan, kebudayaan, riset, dan teknologi" },
  KEMENKEU: { full: "Kementerian Keuangan", desc: "Kementerian bidang keuangan dan fiskal negara" },
  KEMENKES: { full: "Kementerian Kesehatan", desc: "Kementerian urusan kesehatan publik" },
  KEMENKUMHAM: { full: "Kementerian Hukum dan Hak Asasi Manusia", desc: "Kementerian bidang hukum dan hak asasi manusia" },
  KEMLU: { full: "Kementerian Luar Negeri", desc: "Kementerian bidang hubungan luar negeri dan diplomasi" },
  KEMHAN: { full: "Kementerian Pertahanan", desc: "Kementerian bidang pertahanan kedaulatan negara" },
  KEMENAG: { full: "Kementerian Agama", desc: "Kementerian urusan keagamaan di Indonesia" },
  KOMINFO: { full: "Kementerian Komunikasi dan Informatika", desc: "Kementerian bidang komunikasi dan informatika" },
  BSSN: { full: "Badan Siber dan Sandi Negara", desc: "Lembaga pengamanan siber dan sandi negara" },
  BPJS: { full: "Badan Penyelenggara Jaminan Sosial", desc: "Lembaga penyelenggara jaminan sosial kesehatan dan ketenagakerjaan" },
};

export function solveNationalAndWorldAcronyms(text: string): MathResult | null {
  const clean = text.trim();

  // 1. "Kepanjangan dari [AKRONIM]" atau "Apa kepanjangan [AKRONIM]"
  const matchAcro = clean.match(/(?:apa\s+)?(?:kepanjangan|singkatan)\s+(?:dari\s+|singkatan\s+dari\s+)?([a-zA-Z]{2,18})/i) ||
                    clean.match(/\b([a-zA-Z]{2,18})\s+(?:adalah|merupakan)?\s*(?:singkatan|kepanjangan)\s+dari/i);
  if (matchAcro) {
    const acroKey = matchAcro[1].toUpperCase();
    const found = ACRONYMS_DICT[acroKey];
    if (found) {
      return {
        answer: found.full,
        category: "PENGETAHUAN UMUM",
        confidence: 1,
        explanation: `${acroKey} adalah singkatan dari "${found.full}" (${found.desc}).`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }

  // 2. Pencarian terbalik: "Singkatan dari Badan Meteorologi, Klimatologi, dan Geofisika adalah..."
  const asksForAcronym = /\b(singkatan|kepanjangan|akronim|disingkat|kependekan)\b/i.test(clean);
  if (asksForAcronym) {
    for (const [key, val] of Object.entries(ACRONYMS_DICT)) {
      const lowerFull = val.full.toLowerCase();
      if (clean.toLowerCase().includes(lowerFull)) {
        return {
          answer: key,
          category: "PENGETAHUAN UMUM",
          confidence: 1,
          explanation: `"${val.full}" disingkat sebagai ${key}.`,
          engine: "LOCAL",
          latencyMs: 0,
        };
      }
    }
  }

  return null;
}

export function solveLetterSequences(text: string): MathResult | null {
  if (!text || typeof text !== "string") return null;

  // Extract pattern like "A, C, E, G" or "B, E, H, K, ..."
  const match = text.match(/\b([A-Za-z](?:\s*,\s*[A-Za-z]){2,})/);
  if (!match) return null;

  const rawLetters = match[1]
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => s.length === 1 && s >= "A" && s <= "Z");

  if (rawLetters.length < 3) return null;

  const nums = rawLetters.map((c) => c.charCodeAt(0) - 64); // A=1, B=2, ... Z=26

  // Check constant difference
  const deltas: number[] = [];
  for (let i = 1; i < nums.length; i++) {
    deltas.push(nums[i] - nums[i - 1]);
  }

  const isConstantDelta = deltas.every((d) => d === deltas[0]);
  if (isConstantDelta) {
    const step = deltas[0];
    let nextNum = nums[nums.length - 1] + step;
    // Wrap around 1..26
    nextNum = ((nextNum - 1) % 26 + 26) % 26 + 1;
    const nextChar = String.fromCharCode(64 + nextNum);
    const sign = step >= 0 ? `+${step}` : `${step}`;
    return {
      answer: nextChar,
      category: "LOGIKA / TPA",
      confidence: 1,
      explanation: `Pola deret huruf: ${rawLetters.join(", ")} memiliki selisih konstan ${sign}, sehingga huruf berikutnya adalah ${nextChar}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // Check arithmetic delta (e.g. +1, +2, +3 or +1, +3, +5)
  const secondDeltas: number[] = [];
  for (let i = 1; i < deltas.length; i++) {
    secondDeltas.push(deltas[i] - deltas[i - 1]);
  }
  if (secondDeltas.length >= 1 && secondDeltas.every((sd) => sd === secondDeltas[0])) {
    const stepDiff = secondDeltas[0];
    const nextDelta = deltas[deltas.length - 1] + stepDiff;
    let nextNum = nums[nums.length - 1] + nextDelta;
    nextNum = ((nextNum - 1) % 26 + 26) % 26 + 1;
    const nextChar = String.fromCharCode(64 + nextNum);
    return {
      answer: nextChar,
      category: "LOGIKA / TPA",
      confidence: 1,
      explanation: `Pola deret huruf: ${rawLetters.join(", ")} dengan pola pertambahan bertingkat (+${deltas.join(", +")}), sehingga huruf berikutnya adalah ${nextChar}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  return null;
}

// ============================================================================
// MASTER SOLVER & DETECTOR WITH MULTIPLE CHOICE MATCHING
// ============================================================================


// ============================================================================
// ROUND-9 DETERMINISTIC SOLVERS (v1.2.8)
// Strict structural patterns with confidence gates: anything ambiguous,
// missing a required element, or outside the pattern returns null and
// escalates. Tested with phrasing/number/name variations, trap lookalikes
// with different answers, and out-of-pattern negatives.
// ============================================================================

function round9Result(answer: string, category: string, explanation: string): MathResult {
  return { answer, category, confidence: 1, explanation, engine: "LOCAL", latencyMs: 0 };
}
function fmtNum(n: number): string {
  const r = Math.round(n * 10000) / 10000;
  return Number.isInteger(r) ? String(r) : String(r).replace(".", ",");
}
function fmtRp(n: number): string {
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}

/** Universal syllogism: "Semua <group> <predicate>. <Entity> adalah <group>.
 *  Kesimpulan apa yang ditarik?" -> "<Entity> <predicate>".
 *  Also entity-first order. Partikular premises ("Sebagian...") never fire. */
function solveUniversalSyllogism(text: string): MathResult | null {
  const clean = text.trim();
  if (/\b(?:sebagian|beberapa|ada\s+yang|tidak\s+semua)\b/i.test(clean)) return null;
  const sentences = clean.split(/\.\s+/).map((x) => x.replace(/[?.!]+$/, "").trim()).filter(Boolean);
  if (sentences.length < 2 || sentences.length > 3) return null;
  const ask = sentences[sentences.length - 1];
  if (!/\b(?:kesimpulan|simpulan|jadi|maka|dapat\s+disimpulkan)\b/i.test(ask) && sentences.length !== 2) return null;
  const premises = sentences.slice(0, sentences.length - (sentences.length === 3 ? 1 : 0));
  if (premises.length !== 2) return null;
  let universal: string | null = null;
  let membership: string | null = null;
  for (const prem of premises) {
    if (/^semua\s+/i.test(prem)) universal = prem;
    else if (/\b(?:adalah|merupakan|termasuk)\b/i.test(prem)) membership = prem;
  }
  if (!universal || !membership) return null;
  const mem = membership.match(/^(.+?)\s+(?:adalah|merupakan|termasuk(?:\s+kelompok)?)\s+(.+)$/i);
  if (!mem) return null;
  const entity = mem[1].trim();
  const group = mem[2].trim().toLowerCase();
  if (!entity || entity.split(/\s+/).length > 4) return null;
  if (group.split(/\s+/).length > 3) return null;
  const univBody = universal.replace(/^semua\s+/i, "").trim();
  const lowerBody = univBody.toLowerCase();
  if (!lowerBody.startsWith(group + " ")) return null;
  const predicate = univBody.slice(group.length).trim();
  if (!predicate || predicate.split(/\s+/).length > 8) return null;
  if (/^(?:adalah|merupakan)\s+/i.test(predicate)) {
    const predNoun = predicate.replace(/^(?:adalah|merupakan)\s+/i, "").trim();
    if (!predNoun) return null;
    const ent = entity.charAt(0).toUpperCase() + entity.slice(1);
    return round9Result(`${ent} adalah ${predNoun}`, "LOGIKA",
      `Semua ${group} adalah ${predNoun} dan ${entity} adalah ${group}, jadi ${entity} adalah ${predNoun}.`);
  }
  const ent = entity.charAt(0).toUpperCase() + entity.slice(1);
  return round9Result(`${ent} ${predicate}`, "LOGIKA",
    `Semua ${group} ${predicate} dan ${entity} adalah ${group}, jadi ${entity} ${predicate}.`);
}

/** Price percent change: "Harga Rp250.000 naik 12 persen. Berapa harga
 *  barunya?" / turun/diskon variants. Exactly one percent, explicit
 *  direction, explicit final-price question. */
function solvePricePercentChange(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  if (/\b(?:bunga|pajak|untung|rugi|laba|tabungan|pinjaman|bruto|netto|tara)\b/.test(clean)) return null;
  // Reverse percent ("naik 20% menjadi Rp360.000, berapa harga awalnya?")
  // is a different problem owned by the engine-boost solver.
  if (/\b(?:harga\s+(?:awal(?:nya)?|semula|sebelumnya|asli(?:nya)?|mula-?mula)|sebelum\s+(?:naik|turun|diskon|didiskon))\b/.test(clean)) return null;
  if (/\bmenjadi\s+rp/.test(clean)) return null;
  const pctMatches = [...clean.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:%|persen\b)/g)];
  if (pctMatches.length !== 1) return null;
  const dir = clean.match(/\b(naik|meningkat|bertambah|dinaikkan|turun|menurun|berkurang|diturunkan|diskon|didiskon|potongan)\b/);
  if (!dir) return null;
  const isUp = /^(?:naik|meningkat|bertambah|dinaikkan)$/.test(dir[1]);
  if (!/\b(?:harga\s+(?:baru|sekarang|akhir|setelah|yang\s+dibayar)|dibayar|bayar|berapa(?:kah)?\s+(?:harga|yang\s+dibayar|total)|total(?:nya)?\s+berapa|menjadi\s+berapa)\b/.test(clean)) return null;
  const amount = clean.match(/(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(ribu|juta)?\b(?![\d.,]*\s*(?:%|persen))/);
  if (!amount) return null;
  let base = parseFloat(amount[1].replace(/\./g, "").replace(",", "."));
  if (amount[2] === "ribu") base *= 1000;
  if (amount[2] === "juta") base *= 1000000;
  const pct = parseFloat(pctMatches[0][1].replace(",", "."));
  if (!(base > 0) || !(pct > 0) || pct > 100) return null;
  if (!isUp && pct >= 100) return null;
  const final = isUp ? base * (1 + pct / 100) : base * (1 - pct / 100);
  return round9Result(fmtRp(final), "MATEMATIKA",
    `${fmtRp(base)} ${isUp ? "naik" : "turun"} ${fmtNum(pct)}% menjadi ${fmtRp(final)}.`);
}

/** Median / nilai tengah of an explicit number list, either order. */
function solveMedianNilaiTengah(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  if (!/\b(?:median|nilai\s+tengah)(?:nya)?\b/.test(clean)) return null;
  if (/\b(?:frekuensi|tabel|rata-rata|mean|modus|jangkauan|range)\b/.test(clean) || /\b[xy]\b/.test(clean)) return null;
  const shared = solveSharedBasicStatistics(clean);
  if (shared) {
    return round9Result(shared.answer, shared.category, shared.explanation);
  }
  // Explicit list fallback: comma/semicolon separated pure numbers (handles ", dan")
  const listMatch = clean.match(/(\d+(?:[.,]\d+)?(?:(?:\s*,\s*dan\s+|\s*[,;]\s*|\s+dan\s+)\d+(?:[.,]\d+)?)+)/);
  if (!listMatch) return null;
  const rawList = listMatch[1];
  if (/\d,\d/.test(rawList) && !rawList.includes(";")) return null; // decimal-comma ambiguity
  const nums = rawList
    .split(rawList.includes(";") ? /\s*;\s*|\s+dan\s+/ : /\s*,\s*dan\s+|\s*,\s*|\s+dan\s+/)
    .map((tok) => tok.trim())
    .filter((tok) => /^\d+(?:[.,]\d+)?$/.test(tok))
    .map((tok) => parseFloat(tok.replace(",", ".")))
    .filter((n) => !isNaN(n))
    .sort((a, b) => a - b);
  if (nums.length < 3 || nums.length > 15) return null;
  const mid = Math.floor(nums.length / 2);
  const median = nums.length % 2 !== 0 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
  return round9Result(fmtNum(median), "MATEMATIKA",
    `Data terurut ${nums.map(fmtNum).join(", ")}; nilai tengahnya ${fmtNum(median)}.`);
}

/** Plane figures with explicit dimensions, any word order. Asking both
 *  luas AND keliling, or missing a dimension, escalates. */
function solvePlaneFigureGeneral(text: string): MathResult | null {
  const clean = text.toLowerCase().trim();
  // Round25 answer-type gate besaran: "luas X sama dengan luas persegi
  // panjang, berapakah lebar/panjangnya?" targetnya cm, bukan luas cm².
  if (/sama\s+dengan\s+luas\s+persegi\s+panjang/.test(clean) && /\b(?:lebar|panjang)(?:nya)?\b[^?]*\bpersegi\s+panjang\b|\bberapakah\s+(?:lebar|panjang)\b/.test(clean)) {
    const numEq = "(\\d+(?:[.,]\\d+)?)";
    const alasEq = clean.match(new RegExp(`alas(?:nya)?\\s*(?:sepanjang\\s+)?${numEq}\\s*(mm|cm|dm|meter|m|km)?`));
    const tinggiEq = clean.match(new RegExp(`tinggi(?:nya)?\\s*(?:sepanjang\\s+)?${numEq}\\s*(mm|cm|dm|meter|m|km)?`));
    const isTriEq = /\bsegitiga\b/.test(clean);
    const isParaEq = /\bjajar\s*genjang\b/.test(clean);
    if ((!isTriEq && !isParaEq) || !alasEq || !tinggiEq) return null;
    const area = (isTriEq ? 0.5 : 1) * parseFloat(alasEq[1].replace(",", ".")) * parseFloat(tinggiEq[1].replace(",", "."));
    const unitEq = (alasEq[2] || tinggiEq[2] || "cm").replace("meter", "m");
    const asksWidth = /\blebar(?:nya)?\s+persegi\s+panjang|berapakah\s+lebar\b/.test(clean);
    const known = asksWidth
      ? clean.match(new RegExp(`(?:berpanjang|panjangnya|panjang)\\s*${numEq}\\s*(?:mm|cm|dm|meter|m|km)?`))
      : clean.match(new RegExp(`(?:berlebar|lebarnya|lebar)\\s*${numEq}\\s*(?:mm|cm|dm|meter|m|km)?`));
    if (!known) return null;
    const knownVal = parseFloat(known[1].replace(",", "."));
    if (!(knownVal > 0)) return null;
    const unknown = area / knownVal;
    const fmtEq = (v: number) => (Math.round(v * 100) / 100).toString().replace(".", ",");
    return { answer: `${fmtEq(unknown)} ${unitEq}`, category: "MATEMATIKA", confidence: 0.98,
      explanation: `Luas bangun pertama = ${fmtEq(area)} ${unitEq}². ${asksWidth ? "Lebar" : "Panjang"} persegi panjang = ${fmtEq(area)} / ${fmtEq(knownVal)} = ${fmtEq(unknown)} ${unitEq}.`,
      engine: "LOCAL", latencyMs: 0 };
  }
  const askLuas = /\bluas(?:nya)?\b/.test(clean);
  const askKeliling = /\bkeliling(?:nya)?\b/.test(clean);
  if (askLuas === askKeliling) return null; // both or neither -> escalate
  if (/\b(?:harga|biaya|rp\.?|ubin|keramik|pagar|dipagari|ditanami|pohon|tiang)\b/.test(clean)) return null;
  const num = "(\\d+(?:[.,]\\d+)?)";
  const unit = "(mm|cm|dm|meter|m|km)?";
  const val = (x: string) => parseFloat(x.replace(",", "."));
  const unitOf = (u?: string) => (u === "meter" ? "m" : u || "");
  const finish = (value: number, u: string, formula: string) => {
    const spelledSquare = askLuas && /\b(?:sentimeter|meter|milimeter|desimeter)\s+persegi\b/.test(clean);
    const suffix = u ? (askLuas ? (spelledSquare ? ` ${u} persegi` : ` ${u}²`) : ` ${u}`) : "";
    return round9Result(`${fmtNum(value)}${suffix}`, "MATEMATIKA", `${formula} = ${fmtNum(value)}${suffix}.`);
  };

  // Persegi panjang A x/kali B (not panjang/lebar wording; existing solver)
  let m = clean.match(new RegExp(`persegi\\s+panjang\\s+(?:berukuran\\s+)?${num}\\s*${unit}\\s*(?:x|×|kali)\\s*${num}\\s*${unit}`));
  if (m) {
    const a = val(m[1]), b = val(m[3]);
    const u = unitOf(m[2] || m[4]);
    if (m[2] && m[4] && unitOf(m[2]) !== unitOf(m[4])) return null;
    return askLuas
      ? finish(a * b, u, `Luas persegi panjang = ${fmtNum(a)} × ${fmtNum(b)}`)
      : finish(2 * (a + b), u, `Keliling persegi panjang = 2 × (${fmtNum(a)} + ${fmtNum(b)})`);
  }
  // Persegi sisi A (any order). "sentimeter persegi" is a square UNIT, not
  // the square shape: without this guard it swallowed segitiga questions
  // phrased "berapa sentimeter persegi luasnya?".
  const shapePersegi = clean.replace(/\b(?:sentimeter|meter|milimeter|desimeter|kilometer)\s+persegi\b/g, "");
  if (/\bpersegi\b/.test(shapePersegi) && !/persegi\s+panjang/.test(shapePersegi)) {
    m = clean.match(new RegExp(`sisi(?:nya)?\\s*(?:sepanjang\\s+)?${num}\\s*${unit}`));
    if (m) {
      const a = val(m[1]);
      return askLuas
        ? finish(a * a, unitOf(m[2]), `Luas persegi = ${fmtNum(a)} × ${fmtNum(a)}`)
        : finish(4 * a, unitOf(m[2]), `Keliling persegi = 4 × ${fmtNum(a)}`);
    }
    return null;
  }
  // Segitiga / jajar genjang alas A tinggi B (luas only)
  if (askLuas && /\b(?:segitiga|jajar\s*genjang)\b/.test(clean)) {
    const alas = clean.match(new RegExp(`alas(?:nya)?\\s*(?:sepanjang\\s+)?${num}\\s*${unit}`));
    const tinggi = clean.match(new RegExp(`tinggi(?:nya)?\\s*(?:sepanjang\\s+)?${num}\\s*${unit}`));
    if (alas && tinggi) {
      const a = val(alas[1]), t = val(tinggi[1]);
      const u = unitOf(alas[2] || tinggi[2]);
      const isTri = /\bsegitiga\b/.test(clean);
      return finish(isTri ? 0.5 * a * t : a * t, u,
        isTri ? `Luas segitiga = ½ × ${fmtNum(a)} × ${fmtNum(t)}` : `Luas jajar genjang = ${fmtNum(a)} × ${fmtNum(t)}`);
    }
    return null;
  }
  // Trapesium: dua sisi sejajar a dan b, tinggi t (luas only)
  if (askLuas && /\btrapesium\b/.test(clean)) {
    const sejajar = clean.match(new RegExp(`sisi\\s+sejajar(?:nya)?\\s*(?:adalah\\s+)?${num}\\s*${unit}\\s*(?:dan|,)\\s*${num}\\s*${unit}`));
    const tinggi = clean.match(new RegExp(`tinggi(?:nya)?\\s*(?:sepanjang\\s+)?${num}\\s*${unit}`));
    if (sejajar && tinggi) {
      const a = val(sejajar[1]), b = val(sejajar[3]), t = val(tinggi[1]);
      return finish(0.5 * (a + b) * t, unitOf(sejajar[2] || sejajar[4] || tinggi[2]),
        `Luas trapesium = ½ × (${fmtNum(a)} + ${fmtNum(b)}) × ${fmtNum(t)}`);
    }
    return null;
  }
  // Belah ketupat / layang-layang: diagonal d1 dan d2 (luas only)
  if (askLuas && /\b(?:belah\s+ketupat|layang-layang)\b/.test(clean)) {
    const diag = clean.match(new RegExp(`diagonal(?:nya)?\\s*(?:adalah\\s+)?${num}\\s*${unit}\\s*(?:dan|,)\\s*${num}\\s*${unit}`));
    if (diag) {
      const d1 = val(diag[1]), d2 = val(diag[3]);
      return finish(0.5 * d1 * d2, unitOf(diag[2] || diag[4]),
        `Luas = ½ × diagonal₁ × diagonal₂ = ½ × ${fmtNum(d1)} × ${fmtNum(d2)}`);
    }
    return null;
  }
  return null;
}

export function solveRound9Deterministic(text: string): MathResult | null {
  if (!text || typeof text !== "string") return null;
  return (
    solveUniversalSyllogism(text) ||
    solvePricePercentChange(text) ||
    solveMedianNilaiTengah(text) ||
    solvePlaneFigureGeneral(text)
  );
}

/**
 * Boolean equality verification: "Apakah 2 + 2 sama dengan 5?" -> "Tidak".
 * Both sides must be pure arithmetic; open questions ("... sama dengan
 * berapa?") never match because the right side must evaluate to a number.
 */
export function solveBooleanEquality(rawQuestion: string): MathResult | null {
  if (!rawQuestion) return null;
  const m = rawQuestion.trim().match(
    /^(?:apakah|benarkah)\s+(?:hasil\s+(?:dari\s+)?)?(.+?)\s+(?:sama\s+dengan|=|adalah|ialah)\s+(.+?)\s*\??$/i
  );
  if (!m) return null;
  const evalSide = (side: string): number | null => {
    const expr = extractMathExpression(side) ?? (/^[\d\s+\-*/().,%]+$/.test(side.trim()) ? side.trim() : null);
    if (!expr) return null;
    try {
      const frac = evaluateArithmeticToFraction(expr);
      return frac === null ? null : Number(frac.num) / Number(frac.den);
    } catch { return null; }
  };
  const left = evalSide(m[1]);
  const right = evalSide(m[2]);
  if (left === null || right === null) return null;
  const equal = Math.abs(left - right) < 1e-9;
  return {
    answer: equal ? "Ya" : "Tidak",
    category: "MATEMATIKA",
    confidence: 1,
    explanation: `${m[1].trim()} = ${left}, ${equal ? "sama dengan" : "tidak sama dengan"} ${right}.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

/**
 * Deterministic exact chemistry pH / pOH solver.
 * Handles exact powers of 10 (10^-n, 10^(-n), 10⁻ⁿ, 1 × 10^-n, 0,0001) for
 * [H+] / [OH-] and pH + pOH = 14. Abstains (returns null -> escalates to
 * DeepSeek) on non-integer log coefficients, weak acids/bases, buffers,
 * dilutions, mixtures, polyprotic acids/bases, or concentration targets.
 */
function normalizeUnicodeSuperscriptMinus(s: string): string {
  const supMap: Record<string, string> = {
    "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
    "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
    "⁻": "-", "−": "-", "–": "-", "⁺": "+",
  };
  return s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻−–⁺]/g, (ch) => supMap[ch] ?? ch);
}

export function solveChemistryPh(raw: string): MathResult | null {
  const norm = normalizeUnicodeSuperscriptMinus(raw)
    .replace(/\u00a0/g, " ")
    .replace(/10\s*([−–-]\s*\d{1,2})(?=\s*(?:M|mol\b|[,.;:?!)]|$))/gi, "10^$1")
    .trim();
  const lower = norm.toLowerCase();
  if (!/\b(?:ph|poh)\b/.test(lower)) return null;

  // Abstain on complex acid-base problems that require multi-step chemistry
  if (
    /\b(?:asam\s+lemah|basa\s+lemah|ka\s*=|kb\s*=|pka|pkb|derajat\s+ionisasi|penyangga|buffer|hidrolisis|titrasi|pengenceran|diencerkan|dicampur|campuran|netralisasi|mol\s+zat|massa|gram|valensi|h2so4|h3po4|ba\(oh\)2|ca\(oh\)2|mg\(oh\)2|al\(oh\)3|nh3|nh4oh|ch3cooh)\b/.test(lower) ||
    /\b\d+(?:[.,]\d+)?\s*(?:ml|cm3|dm3|liter)\b/i.test(lower)
  ) {
    return null;
  }

  // pH + pOH = 14 only holds at 25 °C (pKw = 14). An explicit other
  // temperature must escalate instead of silently using 14.
  for (const m of lower.matchAll(/(-?\d+(?:[.,]\d+)?)\s*(?:°\s*c\b|derajat(?:\s+celsius)?\b)/g)) {
    if (Math.abs(parseFloat(m[1].replace(",", ".")) - 25) > 1e-9) return null;
  }

  // Concentration as the requested target is not a pH/pOH value question.
  if (/\b(?:berapa(?:kah)?|tentukan|hitung(?:lah)?|carilah)\s+(?:nilai\s+)?(?:konsentrasi|molaritas)\b/.test(lower)) return null;

  // Known-vs-asked detection: the token followed by a value is known; the
  // other token is asked. This is wording-order independent ("pH itu
  // berapa?" and "berapakah nilai pH?" are the same target), and the copula
  // is optional ("memiliki pOH 4", "pOH-nya 5").
  const known = new Map<string, { value: number; raw: string }>();
  for (const m of lower.matchAll(/\b(ph|poh)(?:-nya)?(?:\s+(?:suatu\s+)?larutan)?(?:\s+(?:tersebut|itu))?\s*(?:=|adalah|sebesar|senilai)?\s*(\d+(?:[.,]\d+)?)\b/g)) {
    // A value immediately followed by °C is a temperature, not pH/pOH.
    const after = lower.slice((m.index ?? 0) + m[0].length);
    if (/^\s*(?:°\s*c\b|derajat\b)/.test(after)) continue;
    const value = parseFloat(m[2].replace(",", "."));
    if (Number.isFinite(value) && value >= 0 && value <= 14) known.set(m[1], { value, raw: m[2] });
  }
  if (known.size > 1) return null; // Both stated: ambiguous/overdetermined here.

  const hasIonContext =
    /\[\s*(?:h\+|oh-)\s*\]|\bion\s+(?:h\+|oh-|hidrogen|hidroksida)\b|\bkonsentrasi\b/.test(lower) ||
    /\b(?:h\+|oh-|hidrogen|hidroksida)\s*(?:=|adalah|sebesar|senilai)\b/.test(lower);
  let asksPh = false;
  let asksPoh = false;
  if (known.has("poh") && /\bph\b/.test(lower)) asksPh = true;
  else if (known.has("ph") && /\bpoh\b/.test(lower)) asksPoh = true;
  else if (known.size === 0) {
    // Concentration questions name only the asked token.
    asksPh = /\bph\b/.test(lower) && !/\bpoh\b/.test(lower);
    asksPoh = /\bpoh\b/.test(lower) && !/\bph\b/.test(lower);
  }
  if (!asksPh && !asksPoh) return null;

  // Case 1: direct pH <-> pOH conversion.
  if (!hasIonContext && known.size === 1) {
    const [knownName, knownValue] = [...known.entries()][0];
    const askedName = asksPh ? "pH" : "pOH";
    const result = Math.round((14 - knownValue.value) * 1000) / 1000;
    const formatted = String(result).replace(".", ",");
    return {
      answer: formatted,
      category: "KIMIA",
      confidence: 1,
      explanation: `${askedName} = 14 - ${knownName === "ph" ? "pH" : "pOH"} = 14 - ${knownValue.raw} = ${formatted}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  if (!hasIonContext) return null;

  // Case 2: concentration of [H+] or [OH-] -> exact power of 10.
  // Bare species count only with concentration/value proximity, so a
  // reaction equation that merely mentions H+/OH- cannot hijack the solver.
  const speciesValue = String.raw`(?:\s*(?:=|adalah|sebesar|senilai)\s*|\s+)(?:10\s*\^|0[.,]0*1\b)`;
  const hasHPlus =
    /\[\s*h\+\s*\]|\bion\s+(?:h\+(?=$|[\s,.;:?!)])|hidrogen\b)/.test(lower) ||
    new RegExp(String.raw`\bkonsentrasi\b[^?]{0,40}\b(?:h\+(?=$|[\s,.;:?!)])|hidrogen\b)`).test(lower) ||
    new RegExp(String.raw`\b(?:h\+|hidrogen\b)${speciesValue}`).test(lower);
  const hasOHMinus =
    /\[\s*oh-\s*\]|\bion\s+(?:oh-(?=$|[\s,.;:?!)])|hidroksida\b)/.test(lower) ||
    new RegExp(String.raw`\bkonsentrasi\b[^?]{0,40}\b(?:oh-(?=$|[\s,.;:?!)])|hidroksida\b)`).test(lower) ||
    new RegExp(String.raw`\b(?:oh-|hidroksida\b)${speciesValue}`).test(lower);
  // A stated pH/pOH plus a stated concentration is overdetermined here;
  // ignoring either value can silently answer from inconsistent data.
  if (known.size === 1 && /(?:10\s*\^\s*\(?\s*-?\d+|\b0[.,]0*1\b)/.test(lower)) return null;
  if (hasHPlus === hasOHMinus) return null; // Neither or ambiguous both

  // Check scientific notation: optional coefficient × 10^(-n)
  const sciMatch = lower.match(/(?:(\d+(?:[.,]\d+)?)\s*[x×*·]\s*)?10\s*\^\s*\(?\s*(-?\d+)\s*\)?/);
  const decMatch = !sciMatch ? lower.match(/\b(0[.,]0*1)\b/) : null;

  let exponent: number | null = null;
  if (sciMatch) {
    if (sciMatch[1]) {
      const coeff = parseFloat(sciMatch[1].replace(",", "."));
      if (!Number.isFinite(coeff) || Math.abs(coeff - 1) > 1e-9) {
        // Non-unit coefficient (e.g. 2 × 10^-4 -> 4 - log 2): escalate to DeepSeek
        return null;
      }
    }
    const exp = parseInt(sciMatch[2], 10);
    if (!Number.isInteger(exp) || exp > 0 || exp < -14) return null;
    exponent = -exp;
  } else if (decMatch) {
    const decimals = decMatch[1].split(/[.,]/)[1] || "";
    if (!/^0*1$/.test(decimals) || decimals.length > 14) return null;
    exponent = decimals.length;
  } else {
    return null;
  }

  if (exponent === null || exponent < 0 || exponent > 14) return null;

  if (hasHPlus) {
    if (asksPh) {
      return {
        answer: String(exponent),
        category: "KIMIA",
        confidence: 1,
        explanation: `pH = -log[H+] = -log(10^-${exponent}) = ${exponent}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
    const poh = 14 - exponent;
    return {
      answer: String(poh),
      category: "KIMIA",
      confidence: 1,
      explanation: `pH = -log[H+] = ${exponent}, sehingga pOH = 14 - ${exponent} = ${poh}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }

  // hasOHMinus
  if (asksPoh) {
    return {
      answer: String(exponent),
      category: "KIMIA",
      confidence: 1,
      explanation: `pOH = -log[OH-] = -log(10^-${exponent}) = ${exponent}.`,
      engine: "LOCAL",
      latencyMs: 0,
    };
  }
  const ph = 14 - exponent;
  return {
    answer: String(ph),
    category: "KIMIA",
    confidence: 1,
    explanation: `pOH = -log[OH-] = ${exponent}, sehingga pH = 14 - ${exponent} = ${ph}.`,
    engine: "LOCAL",
    latencyMs: 0,
  };
}
