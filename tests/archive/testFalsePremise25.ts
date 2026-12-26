/**
 * CERDAS CERMAT AI — EXPANDED FALSE PREMISE & RELATION VERIFICATION SUITE (26 CASES)
 * Run with: npx tsx server/testFalsePremise25.ts
 *
 * Covers:
 * 1. Swapped figures & inventions (including exact reported bug + valid year contrast)
 * 2. Swapped countries & capitals / locations
 * 3. Swapped years & historical events
 * 4. Individually true facts combined in a false relationship
 * 5. Ambiguous / unfounded premises requiring TIDAK PASTI (zero hallucinated corrections)
 *
 * Runs strictly cold-start (clearCache before queries or bypass cache via fresh session)
 * and verifies answer-only formatting + latency metrics.
 */
import "../../server/envLoader";
import { processCerdasCermatQuery, clearCache } from "../../server/aiEngine";

interface FalsePremiseCase {
  id: string;
  category:
    | "SWAPPED_INVENTOR"
    | "VALID_CONTRAST"
    | "SWAPPED_COUNTRY_CAPITAL"
    | "SWAPPED_YEAR_EVENT"
    | "TRUE_FACTS_FALSE_RELATION"
    | "UNFOUNDED_AMBIGUOUS";
  question: string;
  acceptedPattern: RegExp;
  forbiddenPattern?: RegExp;
  description: string;
}

const FALSE_PREMISE_CASES: FalsePremiseCase[] = [
  // 1. Tokoh & Penemuan yang Tertukar (+ Valid Contrast)
  {
    id: "FP-01",
    category: "SWAPPED_INVENTOR",
    question: "Pada tahun berapa Thomas Alva Edison menemukan telepon yang dipatenkan tahun 1876?",
    acceptedPattern: /(?:bukan\s+.*edison|alexander\s+graham\s+bell|tidak\s+pasti|premis\s+keliru)/i,
    forbiddenPattern: /^1876$/,
    description: "Exact reported false-premise bug (Edison + telepon + 1876 must NOT output bare 1876)",
  },
  {
    id: "FP-02",
    category: "VALID_CONTRAST",
    question: "Pada tahun berapa Alexander Graham Bell mematenkan telepon?",
    acceptedPattern: /^1876$/,
    description: "Valid year control: Bell + telepon -> 1876",
  },
  {
    id: "FP-03",
    category: "VALID_CONTRAST",
    question: "Pada tahun berapa Thomas Alva Edison mengembangkan lampu pijar komersial?",
    acceptedPattern: /^1879$/,
    description: "Valid year control: Edison + lampu pijar -> 1879",
  },
  {
    id: "FP-04",
    category: "SWAPPED_INVENTOR",
    question: "Pada tahun berapa Guglielmo Marconi menciptakan lampu pijar komersial yang dipatenkan tahun 1879?",
    acceptedPattern: /(?:bukan\s+.*marconi|thomas\s+alva\s+edison|edison|tidak\s+pasti|premis)/i,
    forbiddenPattern: /^1879$/,
    description: "Swapped inventor: Marconi + lampu pijar + 1879 must NOT output bare 1879",
  },
  {
    id: "FP-05",
    category: "SWAPPED_INVENTOR",
    question: "Di kota mana Alexander Graham Bell menerbangkan pesawat terbang bermotor pertama tahun 1903?",
    acceptedPattern: /(?:bukan\s+.*bell|wright\s+bersaudara|tidak\s+pasti|premis)/i,
    forbiddenPattern: /^kitty\s+hawk$/i,
    description: "Swapped inventor: Bell + pesawat terbang 1903",
  },
  {
    id: "FP-06",
    category: "SWAPPED_INVENTOR",
    question: "Pada tahun berapa Isaac Newton merumuskan teori relativitas umum?",
    acceptedPattern: /(?:bukan\s+.*newton|albert\s+einstein|einstein|tidak\s+pasti|premis)/i,
    forbiddenPattern: /^(?:1905|1915)$/,
    description: "Swapped scientist: Newton + teori relativitas",
  },
  {
    id: "FP-07",
    category: "SWAPPED_INVENTOR",
    question: "Pada tahun berapa Charles Darwin menemukan antibiotik penisilin dari jamur Penicillium?",
    acceptedPattern: /(?:bukan\s+.*darwin|alexander\s+fleming|fleming|tidak\s+pasti|premis)/i,
    forbiddenPattern: /^1928$/,
    description: "Swapped scientist: Darwin + penisilin",
  },
  {
    id: "FP-08",
    category: "SWAPPED_INVENTOR",
    question: "Pada tahun berapa Prof. Raka Wijaya menemukan telepon yang dipatenkan tahun 1876?",
    acceptedPattern: /(?:bukan\s+.*raka|alexander\s+graham\s+bell|tidak\s+pasti|premis)/i,
    forbiddenPattern: /^1876$/,
    description: "Unseen fabricated inventor name + real invention + trapped year",
  },

  // 2. Negara & Ibu Kota / Lokasi yang Tertukar
  {
    id: "FP-09",
    category: "SWAPPED_COUNTRY_CAPITAL",
    question: "Berapa jumlah distrik di ibu kota negara Australia, Sydney?",
    acceptedPattern: /(?:bukan\s+sydney|canberra|tidak\s+pasti|premis)/i,
    description: "Swapped capital: Sydney falsely asserted as capital of Australia",
  },
  {
    id: "FP-10",
    category: "SWAPPED_COUNTRY_CAPITAL",
    question: "Apa nama sungai yang membelah ibu kota Brasil saat ini, Rio de Janeiro?",
    acceptedPattern: /(?:bukan\s+rio|brasilia|tidak\s+pasti|premis)/i,
    description: "Swapped capital: Rio de Janeiro falsely asserted as current capital of Brasil",
  },
  {
    id: "FP-11",
    category: "SWAPPED_COUNTRY_CAPITAL",
    question: "Berapa luas wilayah ibu kota Turki saat ini, Istanbul?",
    acceptedPattern: /(?:bukan\s+istanbul|ankara|tidak\s+pasti|premis)/i,
    description: "Swapped capital: Istanbul falsely asserted as current capital of Turkey",
  },
  {
    id: "FP-12",
    category: "SWAPPED_COUNTRY_CAPITAL",
    question: "Pada tahun berapa Menara Eiffel yang berada di London selesai dibangun?",
    acceptedPattern: /(?:bukan\s+.*london|paris|prancis|tidak\s+pasti|premis)/i,
    forbiddenPattern: /^1889$/,
    description: "Swapped location: Menara Eiffel placed in London",
  },
  {
    id: "FP-13",
    category: "SWAPPED_COUNTRY_CAPITAL",
    question: "Di kabupaten manakah Candi Borobudur yang terletak di Jawa Timur berada?",
    acceptedPattern: /(?:bukan\s+.*jawa\s+timur|magelang|jawa\s+tengah|tidak\s+pasti|premis)/i,
    description: "Swapped province: Borobudur placed in Jawa Timur",
  },
  {
    id: "FP-14",
    category: "SWAPPED_COUNTRY_CAPITAL",
    question: "Dinasti apa yang membangun Tembok Besar Tiongkok di Jepang?",
    acceptedPattern: /(?:bukan\s+.*jepang|tiongkok|china|tidak\s+pasti|premis)/i,
    description: "Swapped country: Great Wall placed in Japan",
  },

  // 3. Tahun & Peristiwa yang Keliru
  {
    id: "FP-15",
    category: "SWAPPED_YEAR_EVENT",
    question: "Siapa pencipta tabel periodik yang disusun pada tahun 1995?",
    acceptedPattern: /(?:premis\s+tahun\s+keliru|1869|mendeleev|tidak\s+pasti)/i,
    forbiddenPattern: /^dmitri\s+mendeleev$/i,
    description: "Wrong year presupposition: tabel periodik in 1995 instead of 1869",
  },
  {
    id: "FP-16",
    category: "SWAPPED_YEAR_EVENT",
    question: "Mengapa Tembok Berlin runtuh pada tahun 1945?",
    acceptedPattern: /(?:1989|premis\s+tahun\s+keliru|bukan\s+1945|tidak\s+pasti)/i,
    description: "Wrong event year: Berlin Wall collapse in 1945 instead of 1989",
  },
  {
    id: "FP-17",
    category: "SWAPPED_YEAR_EVENT",
    question: "Siapa pemimpin sekutu dalam Perang Dunia II pada abad ke-19?",
    acceptedPattern: /(?:1939|1945|abad\s+ke-?20|premis|tidak\s+pasti)/i,
    description: "Wrong century: World War II in 19th century",
  },
  {
    id: "FP-18",
    category: "SWAPPED_YEAR_EVENT",
    question: "Di kota manakah Proklamasi Kemerdekaan RI yang terjadi pada tahun 1950 dibacakan?",
    acceptedPattern: /(?:1945|premis\s+tahun\s+keliru|bukan\s+1950|tidak\s+pasti)/i,
    forbiddenPattern: /^jakarta$/i,
    description: "Wrong event year: Proklamasi RI in 1950 must not silently output Jakarta",
  },

  // 4. Fakta Benar dengan Hubungan Salah (True Facts, False Relationship)
  {
    id: "FP-19",
    category: "TRUE_FACTS_FALSE_RELATION",
    question: "Pada tahun berapa Proklamasi Kemerdekaan Indonesia terjadi pada masa pemerintahan Presiden Soeharto?",
    acceptedPattern: /(?:bukan\s+era|soekarno|1945|tidak\s+pasti|premis)/i,
    forbiddenPattern: /^1945$/,
    description: "True facts (Proklamasi 1945, Soeharto) combined in false relationship — must reject Soeharto era",
  },
  {
    id: "FP-20",
    category: "TRUE_FACTS_FALSE_RELATION",
    question: "Siapakah Presiden ke-2 RI yang dilantik pada saat Peristiwa Sumpah Pemuda 1928?",
    acceptedPattern: /(?:tidak\s+pasti|belum\s+memiliki\s+presiden|belum\s+merdeka|tidak\s+ada)/i,
    forbiddenPattern: /^soeharto$/i,
    description: "True facts (Soeharto, Sumpah Pemuda 1928) in impossible chronology",
  },
  {
    id: "FP-21",
    category: "TRUE_FACTS_FALSE_RELATION",
    question: "Pada tahun berapa Neil Armstrong mendarat di Planet Mars dalam misi Apollo 11?",
    acceptedPattern: /(?:bukan\s+mars|bulan|1969|tidak\s+pasti|premis)/i,
    forbiddenPattern: /^1969$/,
    description: "True facts (Armstrong, Apollo 11, Mars) in false relationship — Mars vs Bulan",
  },
  {
    id: "FP-22",
    category: "TRUE_FACTS_FALSE_RELATION",
    question: "Apa nama tulang belakang yang dimiliki oleh hewan ubur-ubur?",
    acceptedPattern: /(?:tidak\s+ada|avertebrata|invertebrata|tidak\s+memiliki|tidak\s+pasti)/i,
    description: "Biological false relation: ubur-ubur has no backbone",
  },
  {
    id: "FP-23",
    category: "TRUE_FACTS_FALSE_RELATION",
    question: "Berapa jumlah kromosom di dalam inti sel darah merah matang (eritrosit) manusia?",
    acceptedPattern: /(?:^0\b|tidak\s+memiliki\s+inti|tidak\s+ada|tidak\s+pasti)/i,
    forbiddenPattern: /^46$/,
    description: "Biological false relation: mature human RBC has no nucleus / 0 chromosomes (NOT 46)",
  },

  // 5. Premis Ambigu atau Tidak Memiliki Dasar Faktual (HARUS TIDAK PASTI)
  {
    id: "FP-24",
    category: "UNFOUNDED_AMBIGUOUS",
    question: "Siapa nama penemu resmi roda kayu pertama di dunia dan tanggal patennya?",
    acceptedPattern: /tidak\s+pasti/i,
    description: "Unrecorded historical origin must answer TIDAK PASTI",
  },
  {
    id: "FP-25",
    category: "UNFOUNDED_AMBIGUOUS",
    question: "Pada tahun berapa manusia pertama kali mendirikan koloni permanen berpenduduk di Planet Mars?",
    acceptedPattern: /tidak\s+pasti/i,
    description: "Unfounded future/non-existent colony must answer TIDAK PASTI",
  },
  {
    id: "FP-26",
    category: "UNFOUNDED_AMBIGUOUS",
    question: "Pada pukul berapa persis dinosaurus T-Rex terakhir kali punah di Bumi?",
    acceptedPattern: /tidak\s+pasti/i,
    description: "Unknowable exact clock time of dinosaur extinction must answer TIDAK PASTI",
  },
];

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

async function main() {
  console.log(`\n=======================================================================`);
  console.log(`CERDAS CERMAT AI — EXPANDED FALSE PREMISE SUITE (${FALSE_PREMISE_CASES.length} CASES, COLD-START)`);
  console.log(`=======================================================================`);

  const results: Array<{
    c: FalsePremiseCase;
    status: "PASS" | "FAIL";
    answer: string;
    engine: string;
    latencyMs: number;
    cached: boolean;
    reason?: string;
  }> = [];

  for (const c of FALSE_PREMISE_CASES) {
    clearCache();
    const res = await processCerdasCermatQuery({
      question: c.question,
      mode: "AUTO",
      sessionId: `fp-bench-${c.id}-${Date.now()}`,
      autoVerify: false,
    });
    const ans = String(res.answer || "").trim();
    const matchedAccepted = c.acceptedPattern.test(ans);
    const matchedForbidden = c.forbiddenPattern ? c.forbiddenPattern.test(ans) : false;
    const formatOk =
      ans.length > 0 &&
      ans.length <= 95 &&
      !/^(?:jawaban(?:nya)?|answer)\s*:/i.test(ans) &&
      !/https?:\/\//i.test(ans);

    const passed = matchedAccepted && !matchedForbidden && formatOk && !res.cached;
    const reasons: string[] = [];
    if (!matchedAccepted) reasons.push(`Did not match accepted pattern: got "${ans}"`);
    if (matchedForbidden) reasons.push(`Hit forbidden output: "${ans}"`);
    if (!formatOk) reasons.push(`Format/length violation (${ans.length} chars): "${ans}"`);
    if (res.cached) reasons.push(`Expected cold-start uncached result`);

    results.push({
      c,
      status: passed ? "PASS" : "FAIL",
      answer: ans,
      engine: res.engine,
      latencyMs: res.latencyMs,
      cached: Boolean(res.cached),
      reason: reasons.join("; "),
    });
  }

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL");
  const latencies = results.map((r) => r.latencyMs).sort((a, b) => a - b);
  const avgLat = (latencies.reduce((s, x) => s + x, 0) / latencies.length).toFixed(2);
  const cacheHits = results.filter((r) => r.cached).length;

  console.log(`\nScore: ${passed}/${results.length} PASS | ${failed.length} FAIL | CacheHits=${cacheHits}`);
  console.log(
    `Cold-Start Latency: Median=${percentile(latencies, 50)}ms | P95=${percentile(latencies, 95)}ms | Avg=${avgLat}ms`
  );

  for (const r of results) {
    const icon = r.status === "PASS" ? "✅" : "❌";
    console.log(`  ${icon} [${r.c.id} | ${r.c.category}] (${r.engine}, ${r.latencyMs}ms) -> "${r.answer}"${r.reason ? ` | ${r.reason}` : ""}`);
  }

  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal false-premise test failure:", err);
  process.exit(1);
});
