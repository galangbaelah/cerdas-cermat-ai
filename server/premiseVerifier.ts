/**
 * CERDAS CERMAT AI — PREMISE & SUBJECT-ACTION-OBJECT RELATION VERIFIER
 * Location: server/premiseVerifier.ts
 *
 * Deterministically verifies whether presuppositions in a question (Subject, Action,
 * Object, Year, Location, Era, or Biological Attribute) contradict established facts.
 *
 * Distinguishes:
 * 1. VALID questions (returns { isFalsePremise: false }) -> normal solving proceeds
 * 2. FALSE PREMISE WITH VERIFIED CORRECTION -> concise factual correction (NOT bare trapped year/entity!)
 * 3. FALSE PREMISE / AMBIGUOUS / UNFOUNDED PREMISE WITHOUT RELIABLE CORRECTION -> "TIDAK PASTI"
 */

export interface PremiseVerificationResult {
  isFalsePremise: boolean;
  hasSufficientBasis: boolean;
  category?:
    | "SWAPPED_INVENTOR_WORK"
    | "SWAPPED_YEAR_EVENT"
    | "SWAPPED_COUNTRY_CAPITAL"
    | "SWAPPED_LOCATION_LANDMARK"
    | "TRUE_FACTS_FALSE_RELATION"
    | "SCIENTIFIC_IMPOSSIBILITY"
    | "UNFOUNDED_OR_AMBIGUOUS_PREMISE";
  enforcedAnswer?: string;
  reason?: string;
}

interface WorkRelation {
  id: string;
  workLabel: string;
  workPatterns: RegExp[];
  creatorDisplay: string;
  creatorAliases: string[];
  year?: number;
  verbType?: "discover" | "invent" | "formulate" | "create" | "paint" | "write";
}

const WORK_RELATIONS: WorkRelation[] = [
  {
    id: "telepon",
    workLabel: "telepon",
    workPatterns: [/\btelepon\b/i, /\btelpon\b/i],
    creatorDisplay: "Alexander Graham Bell",
    creatorAliases: ["alexander graham bell", "graham bell", "bell"],
    year: 1876,
    verbType: "invent",
  },
  {
    id: "lampu_pijar",
    workLabel: "lampu pijar",
    workPatterns: [/\blampu\s+pijar\b/i, /\bbolam\s+lampu\b/i],
    creatorDisplay: "Thomas Alva Edison",
    creatorAliases: ["thomas alva edison", "thomas edison", "edison", "joseph swan", "swan"],
    year: 1879,
    verbType: "invent",
  },
  {
    id: "radio",
    workLabel: "radio",
    workPatterns: [/\bradio\b/i, /\btelegrafi\s+nirkabel\b/i],
    creatorDisplay: "Guglielmo Marconi",
    creatorAliases: ["guglielmo marconi", "marconi", "heinrich hertz", "nikola tesla", "tesla"],
    year: 1895,
    verbType: "invent",
  },
  {
    id: "pesawat_terbang",
    workLabel: "pesawat terbang",
    workPatterns: [/\bpesawat\s+terbang\b/i, /\bpesawat\s+bermotor\b/i],
    creatorDisplay: "Wright Bersaudara",
    creatorAliases: ["wright bersaudara", "wilbur wright", "orville wright", "wright"],
    year: 1903,
    verbType: "invent",
  },
  {
    id: "penisilin",
    workLabel: "penisilin",
    workPatterns: [/\bpenisilin\b/i],
    creatorDisplay: "Alexander Fleming",
    creatorAliases: ["alexander fleming", "fleming", "sir alexander fleming"],
    year: 1928,
    verbType: "discover",
  },
  {
    id: "vaksin_cacar",
    workLabel: "vaksin cacar",
    workPatterns: [/\bvaksin\s+cacar\b/i],
    creatorDisplay: "Edward Jenner",
    creatorAliases: ["edward jenner", "jenner"],
    year: 1796,
    verbType: "discover",
  },
  {
    id: "mesin_uap",
    workLabel: "mesin uap",
    workPatterns: [/\bmesin\s+uap\b/i],
    creatorDisplay: "James Watt",
    creatorAliases: ["james watt", "watt", "thomas newcomen", "newcomen"],
    year: 1769,
    verbType: "invent",
  },
  {
    id: "mesin_cetak",
    workLabel: "mesin cetak",
    workPatterns: [/\bmesin\s+cetak\b/i],
    creatorDisplay: "Johannes Gutenberg",
    creatorAliases: ["johannes gutenberg", "gutenberg"],
    year: 1440,
    verbType: "invent",
  },
  {
    id: "hukum_gravitasi",
    workLabel: "hukum gravitasi",
    workPatterns: [/\bhukum\s+gravitasi\b/i],
    creatorDisplay: "Isaac Newton",
    creatorAliases: ["isaac newton", "sir isaac newton", "newton"],
    year: 1687,
    verbType: "formulate",
  },
  {
    id: "teori_relativitas",
    workLabel: "teori relativitas",
    workPatterns: [/\bteori\s+relativitas\b/i],
    creatorDisplay: "Albert Einstein",
    creatorAliases: ["albert einstein", "einstein"],
    year: 1905,
    verbType: "formulate",
  },
  {
    id: "teori_evolusi",
    workLabel: "teori evolusi",
    workPatterns: [/\bteori\s+evolusi\b/i],
    creatorDisplay: "Charles Darwin",
    creatorAliases: ["charles darwin", "darwin", "alfred russel wallace", "wallace"],
    year: 1859,
    verbType: "formulate",
  },
  {
    id: "tabel_periodik",
    workLabel: "tabel periodik",
    workPatterns: [/\btabel\s+periodik\b/i],
    creatorDisplay: "Dmitri Mendeleev",
    creatorAliases: ["dmitri mendeleev", "mendeleev", "mendeleyev"],
    year: 1869,
    verbType: "create",
  },
  {
    id: "world_wide_web",
    workLabel: "World Wide Web (WWW)",
    workPatterns: [/\bworld\s+wide\s+web\b/i, /\bwww\b/i],
    creatorDisplay: "Tim Berners-Lee",
    creatorAliases: ["tim berners-lee", "tim berners lee", "berners-lee", "sir tim berners-lee"],
    year: 1989,
    verbType: "invent",
  },
  {
    id: "dinamit",
    workLabel: "dinamit",
    workPatterns: [/\bdinamit\b/i],
    creatorDisplay: "Alfred Nobel",
    creatorAliases: ["alfred nobel", "nobel"],
    year: 1867,
    verbType: "invent",
  },
  {
    id: "baterai_volta",
    workLabel: "baterai listrik",
    workPatterns: [/\bbaterai\s+listrik\b/i, /\bvoltaic\s+pile\b/i],
    creatorDisplay: "Alessandro Volta",
    creatorAliases: ["alessandro volta", "volta"],
    year: 1800,
    verbType: "invent",
  },
  {
    id: "televisi_mekanik",
    workLabel: "televisi",
    workPatterns: [/\btelevisi\b/i],
    creatorDisplay: "John Logie Baird",
    creatorAliases: ["john logie baird", "baird", "philo farnsworth", "farnsworth"],
    year: 1926,
    verbType: "invent",
  },
  {
    id: "sinar_x",
    workLabel: "sinar-X",
    workPatterns: [/\bsinar[-\s]?x\b/i, /\brontgen\b/i],
    creatorDisplay: "Wilhelm Conrad Röntgen",
    creatorAliases: ["wilhelm conrad rontgen", "wilhelm rontgen", "rontgen", "roentgen"],
    year: 1895,
    verbType: "discover",
  },
  {
    id: "mona_lisa",
    workLabel: "lukisan Mona Lisa",
    workPatterns: [/\bmona\s+lisa\b/i],
    creatorDisplay: "Leonardo da Vinci",
    creatorAliases: ["leonardo da vinci", "da vinci"],
    verbType: "paint",
  },
  {
    id: "indonesia_raya",
    workLabel: "lagu Indonesia Raya",
    workPatterns: [/\bindonesia\s+raya\b/i],
    creatorDisplay: "W.R. Supratman",
    creatorAliases: ["w r supratman", "wr supratman", "wage rudolf supratman", "soepratman", "supratman"],
    year: 1928,
    verbType: "write",
  },
  {
    id: "laskar_pelangi",
    workLabel: "novel Laskar Pelangi",
    workPatterns: [/\blaskar\s+pelangi\b/i],
    creatorDisplay: "Andrea Hirata",
    creatorAliases: ["andrea hirata", "hirata"],
    year: 2005,
    verbType: "write",
  },
  {
    id: "bumi_manusia",
    workLabel: "novel Bumi Manusia",
    workPatterns: [/\bbumi\s+manusia\b/i],
    creatorDisplay: "Pramoedya Ananta Toer",
    creatorAliases: ["pramoedya ananta toer", "pramoedya"],
    year: 1980,
    verbType: "write",
  },
  {
    id: "deklarasi_as",
    workLabel: "Deklarasi Kemerdekaan Amerika Serikat",
    workPatterns: [/\bdeklarasi\s+kemerdekaan\s+amerika(?:\s+serikat)?\b/i],
    creatorDisplay: "Thomas Jefferson",
    creatorAliases: ["thomas jefferson", "jefferson", "john adams", "benjamin franklin", "john hancock"],
    year: 1776,
    verbType: "write",
  },
];

/**
 * Pool of known historical / scientific persons for detecting swapped-person false premises.
 * Includes creators from WORK_RELATIONS + extra historical figures often used in distractors.
 */
const KNOWN_PERSON_POOLS: Array<{ canonical: string; aliases: string[] }> = [
  ...WORK_RELATIONS.map((w) => ({ canonical: w.creatorDisplay, aliases: w.creatorAliases })),
  { canonical: "Nikola Tesla", aliases: ["nikola tesla", "tesla"] },
  { canonical: "Galileo Galilei", aliases: ["galileo galilei", "galileo"] },
  { canonical: "Marie Curie", aliases: ["marie curie", "curie"] },
  { canonical: "Louis Pasteur", aliases: ["louis pasteur", "pasteur"] },
  { canonical: "Michael Faraday", aliases: ["michael faraday", "faraday"] },
  { canonical: "Charles Babbage", aliases: ["charles babbage", "babbage"] },
  { canonical: "Karl Benz", aliases: ["karl benz", "carl benz", "benz"] },
  { canonical: "Napoleon Bonaparte", aliases: ["napoleon bonaparte", "napoleon"] },
  { canonical: "Julius Caesar", aliases: ["julius caesar", "caesar"] },
  { canonical: "Neil Armstrong", aliases: ["neil armstrong", "armstrong"] },
  { canonical: "Christopher Columbus", aliases: ["christopher columbus", "columbus", "kristoforus kolumbus"] },
  { canonical: "Nicolaus Copernicus", aliases: ["nicolaus copernicus", "copernicus", "kopernikus"] },
  { canonical: "Soekarno", aliases: ["soekarno", "sukarno", "ir soekarno", "bung karno"] },
  { canonical: "Soeharto", aliases: ["soeharto", "suharto", "presiden soeharto"] },
  { canonical: "B.J. Habibie", aliases: ["habibie", "b j habibie", "bj habibie"] },
  { canonical: "Abraham Lincoln", aliases: ["abraham lincoln", "lincoln"] },
  { canonical: "George Washington", aliases: ["george washington"] },
  { canonical: "Pablo Picasso", aliases: ["pablo picasso", "picasso"] },
  { canonical: "Michelangelo", aliases: ["michelangelo"] },
  { canonical: "William Shakespeare", aliases: ["william shakespeare", "shakespeare"] },
  { canonical: "Chairil Anwar", aliases: ["chairil anwar"] },
  { canonical: "Ismail Marzuki", aliases: ["ismail marzuki"] },
];

interface CountryCapitalFact {
  countryDisplay: string;
  countryPatterns: RegExp[];
  capitalDisplay: string;
  /** Cities commonly confused with the true capital and NEVER the modern capital */
  wrongCapitalAliases: Array<{ city: string; pattern: RegExp }>;
}

const COUNTRY_CAPITAL_FACTS: CountryCapitalFact[] = [
  {
    countryDisplay: "Australia",
    countryPatterns: [/\baustralia\b/i],
    capitalDisplay: "Canberra",
    wrongCapitalAliases: [
      { city: "Sydney", pattern: /\bsydney\b/i },
      { city: "Perth", pattern: /\bperth\b/i },
      { city: "Brisbane", pattern: /\bbrisbane\b/i },
    ],
  },
  {
    countryDisplay: "Brasil",
    countryPatterns: [/\bbrasil\b/i, /\bbrazil\b/i],
    capitalDisplay: "Brasilia",
    wrongCapitalAliases: [
      { city: "Rio de Janeiro", pattern: /\brio\s+de\s+janeiro\b/i },
      { city: "São Paulo", pattern: /\bs[aã]o\s+paulo\b/i },
    ],
  },
  {
    countryDisplay: "Turki",
    countryPatterns: [/\bturki\b/i, /\bturkey\b/i],
    capitalDisplay: "Ankara",
    wrongCapitalAliases: [
      { city: "Istanbul", pattern: /\bistanbul\b/i },
      { city: "Izmir", pattern: /\bizmir\b/i },
    ],
  },
  {
    countryDisplay: "Kanada",
    countryPatterns: [/\bkanada\b/i, /\bcanada\b/i],
    capitalDisplay: "Ottawa",
    wrongCapitalAliases: [
      { city: "Toronto", pattern: /\btoronto\b/i },
      { city: "Vancouver", pattern: /\bvancouver\b/i },
      { city: "Montreal", pattern: /\bmontreal\b/i },
    ],
  },
  {
    countryDisplay: "Swiss",
    countryPatterns: [/\bswiss\b/i, /\bswitzerland\b/i],
    capitalDisplay: "Bern",
    wrongCapitalAliases: [
      { city: "Zurich", pattern: /\bz[uü]rich\b/i },
      { city: "Jenewa", pattern: /\b(?:jenewa|geneva)\b/i },
    ],
  },
  {
    countryDisplay: "Amerika Serikat",
    countryPatterns: [/\bamerika\s+serikat\b/i, /\bunited\s+states\b/i],
    capitalDisplay: "Washington, D.C.",
    wrongCapitalAliases: [
      { city: "New York", pattern: /\bnew\s+york\b/i },
      { city: "Los Angeles", pattern: /\blos\s+angeles\b/i },
      { city: "Chicago", pattern: /\bchicago\b/i },
    ],
  },
  {
    countryDisplay: "Selandia Baru",
    countryPatterns: [/\bselandia\s+baru\b/i, /\bnew\s+zealand\b/i],
    capitalDisplay: "Wellington",
    wrongCapitalAliases: [{ city: "Auckland", pattern: /\bauckland\b/i }],
  },
  {
    countryDisplay: "Myanmar",
    countryPatterns: [/\bmyanmar\b/i],
    capitalDisplay: "Naypyidaw",
    wrongCapitalAliases: [
      { city: "Yangon", pattern: /\byangon\b/i },
      { city: "Mandalay", pattern: /\bmandalay\b/i },
    ],
  },
  {
    countryDisplay: "Vietnam",
    countryPatterns: [/\bvietnam\b/i],
    capitalDisplay: "Hanoi",
    wrongCapitalAliases: [{ city: "Ho Chi Minh", pattern: /\bho\s+chi\s+minh\b/i }],
  },
  {
    countryDisplay: "India",
    countryPatterns: [/\bindia\b/i],
    capitalDisplay: "New Delhi",
    wrongCapitalAliases: [
      { city: "Mumbai", pattern: /\bmumbai\b/i },
      { city: "Bombay", pattern: /\bbombay\b/i },
    ],
  },
  {
    countryDisplay: "Maroko",
    countryPatterns: [/\bmaroko\b/i, /\bmorocco\b/i],
    capitalDisplay: "Rabat",
    wrongCapitalAliases: [{ city: "Casablanca", pattern: /\bcasablanca\b/i }],
  },
  {
    countryDisplay: "Jepang",
    countryPatterns: [/\bjepang\b/i, /\bjapan\b/i],
    capitalDisplay: "Tokyo",
    wrongCapitalAliases: [
      { city: "Osaka", pattern: /\bosaka\b/i },
      { city: "Yokohama", pattern: /\byokohama\b/i },
    ],
  },
];

interface LandmarkLocationFact {
  name: string;
  landmarkPattern: RegExp;
  trueLocation: string;
  wrongLocations: Array<{ label: string; pattern: RegExp }>;
}

const LANDMARK_LOCATION_FACTS: LandmarkLocationFact[] = [
  {
    name: "Menara Eiffel",
    landmarkPattern: /\bmenara\s+eiffel\b/i,
    trueLocation: "Paris, Prancis",
    wrongLocations: [
      { label: "London", pattern: /\blondon\b/i },
      { label: "Inggris", pattern: /\binggris\b/i },
      { label: "Roma", pattern: /\broma\b/i },
      { label: "Italia", pattern: /\bitalia\b/i },
      { label: "Berlin", pattern: /\bberlin\b/i },
      { label: "Jerman", pattern: /\bjerman\b/i },
      { label: "Spanyol", pattern: /\bspanyol\b/i },
    ],
  },
  {
    name: "Candi Borobudur",
    landmarkPattern: /\b(?:candi\s+)?borobudur\b/i,
    trueLocation: "Magelang, Jawa Tengah",
    wrongLocations: [
      { label: "Jawa Timur", pattern: /\bjawa\s+timur\b/i },
      { label: "Surabaya", pattern: /\bsurabaya\b/i },
      { label: "Bali", pattern: /\bbali\b/i },
      { label: "Jawa Barat", pattern: /\bjawa\s+barat\b/i },
      { label: "Bandung", pattern: /\bbandung\b/i },
    ],
  },
  {
    name: "Tembok Besar Tiongkok",
    landmarkPattern: /\btembok\s+(?:besar|raksasa)(?:\s+(?:tiongkok|cina|china))?\b/i,
    trueLocation: "Tiongkok (China)",
    wrongLocations: [
      { label: "Jepang", pattern: /\bjepang\b/i },
      { label: "Korea", pattern: /\bkorea\b/i },
      { label: "India", pattern: /\bindia\b/i },
    ],
  },
  {
    name: "Taj Mahal",
    landmarkPattern: /\btaj\s+mahal\b/i,
    trueLocation: "Agra, India",
    wrongLocations: [
      { label: "Pakistan", pattern: /\bpakistan\b/i },
      { label: "Iran", pattern: /\biran\b/i },
      { label: "Turki", pattern: /\bturki\b/i },
      { label: "Mesir", pattern: /\bmesir\b/i },
    ],
  },
  {
    name: "Machu Picchu",
    landmarkPattern: /\bmachu\s+picchu\b/i,
    trueLocation: "Peru (peradaban Inka)",
    wrongLocations: [
      { label: "Meksiko", pattern: /\bmeksiko\b/i },
      { label: "Aztek", pattern: /\baztek\b/i },
      { label: "Maya", pattern: /\bmaya\b/i },
      { label: "Brasil", pattern: /\bbrasil\b/i },
    ],
  },
  {
    name: "Piramida Giza",
    landmarkPattern: /\bpiramida(?:\s+giza)?\b/i,
    trueLocation: "Mesir",
    wrongLocations: [
      { label: "Yunani", pattern: /\byunani\b/i },
      { label: "Italia", pattern: /\bitalia\b/i },
      { label: "Spanyol", pattern: /\bspanyol\b/i },
    ],
  },
  {
    name: "Koloseum",
    landmarkPattern: /\b(?:koloseum|colosseum)\b/i,
    trueLocation: "Roma, Italia",
    wrongLocations: [
      { label: "Yunani", pattern: /\byunani\b/i },
      { label: "Athena", pattern: /\bathena\b/i },
      { label: "Paris", pattern: /\bparis\b/i },
      { label: "Prancis", pattern: /\bprancis\b/i },
    ],
  },
  {
    name: "Danau Toba",
    landmarkPattern: /\bdanau\s+toba\b/i,
    trueLocation: "Sumatra Utara",
    wrongLocations: [
      { label: "Jawa Barat", pattern: /\bjawa\s+barat\b/i },
      { label: "Jawa Timur", pattern: /\bjawa\s+timur\b/i },
      { label: "Kalimantan", pattern: /\bkalimantan\b/i },
      { label: "Sulawesi", pattern: /\bsulawesi\b/i },
    ],
  },
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeForMatch(text: string): string {
  return (text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesAnyAlias(normText: string, aliases: string[]): boolean {
  for (const alias of aliases) {
    const rx = new RegExp(`\\b${escapeRegex(alias)}\\b`, "i");
    if (rx.test(normText)) return true;
  }
  return false;
}

const GENERIC_NON_PERSON_SUBJECTS = new Set([
  "ilmuwan",
  "penemu",
  "pencipta",
  "manusia",
  "orang",
  "tokoh",
  "peradaban",
  "bangsa",
  "masyarakat",
  "pemerintah",
  "perusahaan",
  "negara",
  "tim",
  "para",
  "siapa",
  "siapakah",
  "indonesia",
  "belanda",
  "inggris",
  "jepang",
  "amerika",
  "amerika serikat",
  "tiongkok",
  "china",
  "jerman",
  "prancis",
  "italia",
  "rusia",
  "portugis",
  "spanyol",
  "eropa",
  "asia",
  "afrika",
]);

/**
 * Evaluates a question for false premises across inventors/works, country-capitals,
 * landmark-locations, historical event-year mismatches, scientific impossibilities,
 * and unfounded attributions.
 */
export function evaluateQuestionPremise(question: string): PremiseVerificationResult {
  const rawQ = (question || "").trim();
  if (!rawQ) return { isFalsePremise: false, hasSufficientBasis: true };

  const normQ = normalizeForMatch(rawQ);

  // Skip explicit boolean verification queries (handled by boolean verifier) and hypothetical syllogisms
  if (
    /^(?:apakah|benarkah|betulkah)\b/i.test(normQ) ||
    /\b(?:benar\s+atau\s+salah|true\s+or\s+false|menurut\s+premis|jika\s+diketahui|seandainya|misalkan)\b/i.test(normQ)
  ) {
    return { isFalsePremise: false, hasSufficientBasis: true };
  }

  // Skip comparative / exception / sequential phrasing ("selain", "bukan", "setelah")
  const hasExclusionOrContrast = /\b(?:bukan|selain|kecuali|setelah|sebelum|dibandingkan|ataukah|atau)\b/i.test(normQ);

  // ===========================================================================
  // 1. UNFOUNDED / HISTORICAL ORIGIN IMPOSSIBLE TRIVIA ("TIDAK PASTI")
  // ===========================================================================
  if (
    (/\b(?:penemu|pencipta)\b/i.test(normQ) &&
      /\b(?:roda\s+kayu|api\s+pertama|bahasa\s+pertama|angka\s+pertama)\b/i.test(normQ) &&
      /\b(?:nama|tanggal|tahun|siapa)\b/i.test(normQ)) ||
    /\bpukul\s+berapa\s+(?:persis|tepat)\s+.*?\b(?:punah|diciptakan|terbentuk)\b/i.test(normQ) ||
    /\b(?:pada\s+tahun\s+berapa|kapan)\s+(?:manusia\s+(?:pertama\s+kali\s+)?)?(?:mendirikan\s+koloni\s+permanen|membangun\s+kota\s+di\s+(?:planet\s+)?mars)\b/i.test(normQ) ||
    /\b(?:pada\s+tahun\s+berapa|kapan|siapa)\s+.*?\b(?:mesin\s+waktu|teleportasi\s+kuantum|energi\s+nol)\b/i.test(normQ)
  ) {
    return {
      isFalsePremise: true,
      hasSufficientBasis: false,
      category: "UNFOUNDED_OR_AMBIGUOUS_PREMISE",
      enforcedAnswer: "TIDAK PASTI",
      reason: "Premis tidak memiliki dasar faktual atau catatan sejarah/ilmiah yang dapat dipastikan.",
    };
  }

  // ===========================================================================
  // 2. INVENTOR / CREATOR <-> WORK / DISCOVERY <-> YEAR VERIFICATION
  // ===========================================================================
  const hasAttributionVerb =
    /\b(?:menemukan|menciptakan|mematenkan|merumuskan|melukis|mengarang|menulis|menerbangkan|mengembangkan|merancang|penemu|pencipta|ditemukan|diciptakan|dipatenkan|dirumuskan|dilukis|dikarang)\b/i.test(
      normQ
    );

  if (hasAttributionVerb && !hasExclusionOrContrast) {
    for (const work of WORK_RELATIONS) {
      const mentionsWork = work.workPatterns.some((rx) => rx.test(normQ));
      if (!mentionsWork) continue;

      const mentionsTrueCreator = matchesAnyAlias(normQ, work.creatorAliases);

      // 2a. Check if a DIFFERENT known historical person is explicitly mentioned with this work
      if (!mentionsTrueCreator) {
        for (const person of KNOWN_PERSON_POOLS) {
          if (matchesAnyAlias(normQ, person.aliases)) {
            // Confirm this person is not actually an alias of the true creator
            const overlapsCreator = person.aliases.some((pa) => work.creatorAliases.includes(pa));
            if (!overlapsCreator) {
              const yearSuffix = work.year ? ` (${work.year})` : "";
              return {
                isFalsePremise: true,
                hasSufficientBasis: true,
                category: "SWAPPED_INVENTOR_WORK",
                enforcedAnswer: `Bukan ${person.canonical} — ${work.workLabel} oleh ${work.creatorDisplay}${yearSuffix}`,
                reason: `Premis keliru mengaitkan ${person.canonical} dengan ${work.workLabel} (sebenarnya ${work.creatorDisplay}${yearSuffix}).`,
              };
            }
          }
        }

        // 2b. Check generic capitalized proper-noun subject in "<WH> <ProperName> menemukan/mematenkan <Work>"
        const subjectMatch = rawQ.match(
          /\b(?:pada\s+tahun\s+berapa|tahun\s+berapa|kapan|di\s+(?:kota|negara)\s+mana|mengapa|bagaimana)\s+((?:(?:Prof|Dr|Ir|Sir)\.?\s+)?[A-Z][a-zA-Z.'-]+(?:\s+[A-Z][a-zA-Z.'-]+){0,3})\s+(?:menemukan|menciptakan|mematenkan|merumuskan|melukis|menulis|mengarang)\b/
        );
        if (subjectMatch) {
          const rawSubj = subjectMatch[1].trim();
          const normSubj = normalizeForMatch(rawSubj);
          const isGeneric =
            GENERIC_NON_PERSON_SUBJECTS.has(normSubj) ||
            normSubj.split(" ").every((tok) => GENERIC_NON_PERSON_SUBJECTS.has(tok));
          if (!isGeneric && !matchesAnyAlias(normSubj, work.creatorAliases)) {
            const yearSuffix = work.year ? ` (${work.year})` : "";
            return {
              isFalsePremise: true,
              hasSufficientBasis: true,
              category: "SWAPPED_INVENTOR_WORK",
              enforcedAnswer: `Bukan ${rawSubj} — ${work.workLabel} oleh ${work.creatorDisplay}${yearSuffix}`,
              reason: `Premis keliru: ${rawSubj} bukan penemu/pencipta ${work.workLabel}.`,
            };
          }
        }
      }

      // 2c. Check contradictory year presupposition for a known work (e.g., "penemu telepon pada tahun 1955")
      if (work.year) {
        const presupposedYearMatch = normQ.match(
          /\b(?:yang\s+(?:dipatenkan|ditemukan|diciptakan|dirumuskan)\s+(?:pada\s+)?tahun\s+|pada\s+tahun\s+)(\d{4})\b/i
        );
        if (presupposedYearMatch) {
          const claimedYear = parseInt(presupposedYearMatch[1], 10);
          if (!isNaN(claimedYear) && Math.abs(claimedYear - work.year) > 10) {
            return {
              isFalsePremise: true,
              hasSufficientBasis: true,
              category: "SWAPPED_YEAR_EVENT",
              enforcedAnswer: `Premis tahun keliru — ${work.workLabel} oleh ${work.creatorDisplay} tahun ${work.year}`,
              reason: `Tahun ${claimedYear} pada premis bertentangan dengan fakta sejarah (${work.year}).`,
            };
          }
        }
      }
    }
  }

  // ===========================================================================
  // 3. SWAPPED COUNTRY <-> CAPITAL PRESUPPOSITIONS
  // ===========================================================================
  if (/\b(?:ibu\s*kota|ibukota)\b/i.test(normQ) && !hasExclusionOrContrast) {
    for (const fact of COUNTRY_CAPITAL_FACTS) {
      const mentionsCountry = fact.countryPatterns.some((rx) => rx.test(normQ));
      if (!mentionsCountry) continue;

      for (const wrong of fact.wrongCapitalAliases) {
        if (!wrong.pattern.test(normQ)) continue;

        // Check that question explicitly equates or pairs wrong city as the capital of this country
        const escapedCity = escapeRegex(normalizeForMatch(wrong.city));
        const cleanClause = normQ.replace(/[,:;()]/g, " ").replace(/\s+/g, " ");
        const equatesWrongCapital =
          new RegExp(`ibu\\s*kota\\s+(?:negara\\s+)?(?:[a-z]+\\s+){0,4}(?:saat\\s+ini\\s+)?(?:adalah|yaitu)?\\s*${escapedCity}`, "i").test(cleanClause) ||
          new RegExp(`${escapedCity}\\s+(?:sebagai|merupakan|adalah|menggantikan\\s+[a-z]+\\s+sebagai)\\s+ibu\\s*kota`, "i").test(cleanClause) ||
          /\b(?:menggantikan|ditetapkan\s+sebagai)\b/i.test(cleanClause);

        if (equatesWrongCapital) {
          return {
            isFalsePremise: true,
            hasSufficientBasis: true,
            category: "SWAPPED_COUNTRY_CAPITAL",
            enforcedAnswer: `Bukan ${wrong.city} — ibu kota ${fact.countryDisplay} adalah ${fact.capitalDisplay}`,
            reason: `Premis keliru menyebut ${wrong.city} sebagai ibu kota ${fact.countryDisplay}.`,
          };
        }
      }
    }
  }

  // ===========================================================================
  // 4. SWAPPED LANDMARK <-> LOCATION PRESUPPOSITIONS
  // ===========================================================================
  if (!hasExclusionOrContrast) {
    for (const lm of LANDMARK_LOCATION_FACTS) {
      const lmMatch = normQ.match(lm.landmarkPattern);
      if (!lmMatch || lmMatch.index === undefined) continue;
      const afterLandmark = normQ.slice(lmMatch.index, lmMatch.index + lmMatch[0].length + 45);
      for (const wl of lm.wrongLocations) {
        if (!wl.pattern.test(afterLandmark)) continue;
        // Require locative link directly attached near the landmark mention
        const escapedWrong = escapeRegex(normalizeForMatch(wl.label));
        const hasLocativeAssertion = new RegExp(
          `\\b(?:di|terletak\\s+di|berada\\s+di|kota|provinsi|negara|asal|peradaban|suku|peninggalan)\\s+${escapedWrong}\\b|\\b${escapedWrong}\\s+(?:dibangun|membangun)`,
          "i"
        ).test(afterLandmark);
        if (hasLocativeAssertion) {
          return {
            isFalsePremise: true,
            hasSufficientBasis: true,
            category: "SWAPPED_LOCATION_LANDMARK",
            enforcedAnswer: `Bukan ${wl.label} — ${lm.name} berada di ${lm.trueLocation}`,
            reason: `Premis lokasi keliru: ${lm.name} berada di ${lm.trueLocation}, bukan ${wl.label}.`,
          };
        }
      }
    }
  }

  // ===========================================================================
  // 5. HISTORICAL EVENT-YEAR & TRUE-FACTS-FALSE-RELATION CHECKS
  // ===========================================================================
  // 5a. Proklamasi Kemerdekaan Indonesia attributed to wrong era/president/year
  if (/\bproklamasi(?:\s+kemerdekaan)?(?:\s+indonesia)?\b/i.test(normQ) && !hasExclusionOrContrast) {
    if (/\b(?:soeharto|suharto|habibie|jokowi|prabowo|megawati|sby)\b/i.test(normQ)) {
      return {
        isFalsePremise: true,
        hasSufficientBasis: true,
        category: "TRUE_FACTS_FALSE_RELATION",
        enforcedAnswer: "Bukan era tersebut — Proklamasi RI 17 Agustus 1945 (Soekarno-Hatta)",
        reason: "Proklamasi Kemerdekaan RI terjadi pada 17 Agustus 1945 oleh Soekarno-Hatta.",
      };
    }
    const wrongYearMatch = normQ.match(/\b(?:pada\s+)?tahun\s+(\d{4})\b/i);
    if (wrongYearMatch && wrongYearMatch[1] !== "1945" && /\b(?:mengapa|siapa|di\s+(?:kota\s+|tempat\s+)?mana(?:kah)?|kota\s+mana(?:kah)?)\b/i.test(normQ)) {
      return {
        isFalsePremise: true,
        hasSufficientBasis: true,
        category: "SWAPPED_YEAR_EVENT",
        enforcedAnswer: "Premis tahun keliru — Proklamasi RI terjadi pada 17 Agustus 1945",
        reason: `Tahun ${wrongYearMatch[1]} keliru untuk Proklamasi RI (1945).`,
      };
    }
  }

  // 5b. Sumpah Pemuda (1928) + Presiden RI (no RI president existed in 1928)
  if (/\bsumpah\s+pemuda\b/i.test(normQ) && /\bpresiden\b/i.test(normQ)) {
    return {
      isFalsePremise: true,
      hasSufficientBasis: false,
      category: "TRUE_FACTS_FALSE_RELATION",
      enforcedAnswer: "TIDAK PASTI — pada Sumpah Pemuda 1928 Indonesia belum memiliki presiden",
      reason: "Indonesia baru merdeka dan memiliki presiden pertama pada 1945, bukan tahun 1928.",
    };
  }

  // 5c. Neil Armstrong landing on Mars / Sun / Venus (Moon in 1969!)
  if (
    /\b(?:neil\s+armstrong|apollo\s+11)\b/i.test(normQ) &&
    /\b(?:mendarat|menginjakkan\s+kaki|berjalan)\s+(?:di\s+)?(?:planet\s+)?(mars|matahari|venus|jupiter|saturnus)\b/i.test(normQ) &&
    !hasExclusionOrContrast
  ) {
    return {
      isFalsePremise: true,
      hasSufficientBasis: true,
      category: "TRUE_FACTS_FALSE_RELATION",
      enforcedAnswer: "Bukan Mars/planet lain — Neil Armstrong mendarat di Bulan (1969)",
      reason: "Neil Armstrong dalam misi Apollo 11 mendarat di Bulan pada tahun 1969.",
    };
  }

  // 5d. Perang Dunia II with wrong century/year presupposition
  if (/\bperang\s+dunia\s+(?:ii|2|kedua)\b/i.test(normQ) && !hasExclusionOrContrast) {
    if (/\b(?:abad\s+ke-?(?:18|19|21)|tahun\s+(?:18\d{2}|1914|1918|1975|1991))\b/i.test(normQ)) {
      return {
        isFalsePremise: true,
        hasSufficientBasis: true,
        category: "SWAPPED_YEAR_EVENT",
        enforcedAnswer: "Premis tahun keliru — Perang Dunia II berlangsung pada 1939–1945",
        reason: "Perang Dunia II berlangsung tahun 1939–1945 (abad ke-20).",
      };
    }
  }

  // 5e. Tembok Berlin runtuh in wrong year or city
  if (/\btembok\s+berlin\b/i.test(normQ) && !hasExclusionOrContrast) {
    const berlinWrongYear = normQ.match(/\bruntuh\s+(?:pada\s+)?(?:tahun\s+)?(\d{4})\b/i);
    if (berlinWrongYear && berlinWrongYear[1] !== "1989") {
      return {
        isFalsePremise: true,
        hasSufficientBasis: true,
        category: "SWAPPED_YEAR_EVENT",
        enforcedAnswer: "Premis tahun keliru — Tembok Berlin runtuh pada tahun 1989",
        reason: `Tembok Berlin runtuh pada 1989, bukan ${berlinWrongYear[1]}.`,
      };
    }
    if (/\b(?:di\s+paris|di\s+moskow|di\s+london|di\s+jepang)\b/i.test(normQ)) {
      return {
        isFalsePremise: true,
        hasSufficientBasis: true,
        category: "SWAPPED_LOCATION_LANDMARK",
        enforcedAnswer: "Premis lokasi keliru — Tembok Berlin berada di Berlin, Jerman",
        reason: "Tembok Berlin berada di Berlin, Jerman.",
      };
    }
  }

  // 5f. Scientific / Biological false premises (invertebrate spine, animal cell chloroplast, mature RBC nucleus)
  if (
    /\btulang\s+belakang\b/i.test(normQ) &&
    /\b(?:ubur-ubur|cacing|siput|bintang\s+laut|laba-laba|gurita|cumi-cumi)\b/i.test(normQ) &&
    !/\b(?:apakah|mengapa\s+tidak|tidak\s+memiliki)\b/i.test(normQ)
  ) {
    return {
      isFalsePremise: true,
      hasSufficientBasis: true,
      category: "SCIENTIFIC_IMPOSSIBILITY",
      enforcedAnswer: "Tidak ada — hewan tersebut tergolong avertebrata (tak bertulang belakang)",
      reason: "Hewan avertebrata tidak memiliki tulang belakang.",
    };
  }

  if (
    /\bkloroplas\b/i.test(normQ) &&
    /\bsel\s+(?:hewan|mamalia|manusia)\b/i.test(normQ) &&
    /\b(?:apa\s+(?:nama|fungsi)|berapa\s+jumlah)\b/i.test(normQ) &&
    !/\b(?:perbedaan|dibandingkan|tidak\s+memiliki|bukan)\b/i.test(normQ)
  ) {
    return {
      isFalsePremise: true,
      hasSufficientBasis: true,
      category: "SCIENTIFIC_IMPOSSIBILITY",
      enforcedAnswer: "Tidak ada — sel hewan tidak memiliki organel kloroplas",
      reason: "Kloroplas hanya terdapat pada sel tumbuhan dan alga, bukan sel hewan.",
    };
  }

  if (
    /\b(?:jumlah\s+kromosom|inti\s+sel|nukleus)\b/i.test(normQ) &&
    /\b(?:sel\s+darah\s+merah\s+matang|eritrosit\s+matang)\b/i.test(normQ) &&
    /\bberapa\s+jumlah\s+kromosom\b/i.test(normQ)
  ) {
    return {
      isFalsePremise: true,
      hasSufficientBasis: true,
      category: "SCIENTIFIC_IMPOSSIBILITY",
      enforcedAnswer: "0 — sel darah merah matang manusia tidak memiliki inti sel",
      reason: "Eritrosit matang mamalia kehilangan nukleus saat pematangan sehingga memiliki 0 kromosom.",
    };
  }

  return { isFalsePremise: false, hasSufficientBasis: true };
}
