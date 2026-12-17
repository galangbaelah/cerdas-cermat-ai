/**
 * CERDAS CERMAT AI — ENTITY VALIDATOR & RESOLVER (PHASE 4)
 * Location: server/entityValidator.ts
 *
 * Implements strict Entity-Type Validation & Contextual Disambiguation:
 * 1. Identifies requested entity type from natural language question
 * 2. Classifies entity type of candidate answer
 * 3. Enforces entity-type contracts (e.g. Country vs Waterfall/Landmark, Person vs Title)
 * 4. Resolves premise conflicts (e.g. "sebelah timur Kairo" cannot answer "Kairo")
 * 5. Disambiguates temporal leadership (e.g. Presiden 2024 vs Presiden Pertama)
 * 6. Maps relational containers (e.g. Angel Falls -> Venezuela for COUNTRY requests)
 * 7. Normalizes acronyms vs full names based on query intent
 */

import { isWhApakahQuery } from "./quizUtils";

export type RequestedEntityType =
  | "PERSON"
  | "COUNTRY"
  | "PROVINCE"
  | "CITY"
  | "CAPITAL"
  | "LANGUAGE"
  | "CURRENCY"
  | "CONTINENT"
  | "YEAR"
  | "DATE"
  | "DAY"
  | "MISSION"
  | "VEHICLE"
  | "ABBREVIATION"
  | "EXPANSION"
  | "GEOGRAPHIC"
  | "ISLAND"
  | "ORGANIZATION"
  | "EVENT"
  | "NUMBER"
  | "BOOLEAN"
  | "UNKNOWN";

export interface EntityValidationResult {
  isValid: boolean;
  transformedAnswer?: string;
  reason?: string;
  detectedEntityType: RequestedEntityType;
  originalAnswer: string;
}

// Known landmark -> container relations
const LANDMARK_CONTAINERS: Record<string, { country: string; continent?: string; mountainRange?: string }> = {
  "air terjun angel": { country: "Venezuela", continent: "Amerika Selatan" },
  "air terjun angel (salto angel)": { country: "Venezuela", continent: "Amerika Selatan" },
  "angel falls": { country: "Venezuela", continent: "Amerika Selatan" },
  "salto angel": { country: "Venezuela", continent: "Amerika Selatan" },
  "gunung everest": { country: "Nepal dan Tiongkok (Tibet)", continent: "Asia", mountainRange: "Himalaya" },
  "everest": { country: "Nepal dan Tiongkok (Tibet)", continent: "Asia", mountainRange: "Himalaya" },
  "gunung kilimanjaro": { country: "Tanzania", continent: "Afrika" },
  "kilimanjaro": { country: "Tanzania", continent: "Afrika" },
  "danau baikal": { country: "Rusia", continent: "Asia" },
  "baikal": { country: "Rusia", continent: "Asia" },
  "gurun atacama": { country: "Chile", continent: "Amerika Selatan" },
  "atacama": { country: "Chile", continent: "Amerika Selatan" },
  "terusan suez": { country: "Mesir", continent: "Afrika" },
  "suez": { country: "Mesir", continent: "Afrika" },
  "terusan panama": { country: "Panama", continent: "Amerika Utara" },
  "candi borobudur": { country: "Indonesia", continent: "Asia" },
  "borobudur": { country: "Indonesia", continent: "Asia" },
  "candi prambanan": { country: "Indonesia", continent: "Asia" },
  "prambanan": { country: "Indonesia", continent: "Asia" },
  "menara eiffel": { country: "Prancis", continent: "Eropa" },
  "taj mahal": { country: "India", continent: "Asia" },
  "colosseum": { country: "Italia", continent: "Eropa" },
  "koloseum": { country: "Italia", continent: "Eropa" },
  "patung liberty": { country: "Amerika Serikat", continent: "Amerika Utara" },
  "piramida giza": { country: "Mesir", continent: "Afrika" },
  "big ben": { country: "Inggris (Britania Raya)", continent: "Eropa" },
  "sydney opera house": { country: "Australia", continent: "Oseania" },
  "monas": { country: "Indonesia", continent: "Asia" },
};

// Known Acronym <-> Full Name mappings
const ACRONYM_MAPPINGS: Record<string, { acronym: string; fullName: string }> = {
  "rlhf": { acronym: "RLHF", fullName: "Reinforcement Learning from Human Feedback" },
  "crispr": { acronym: "CRISPR", fullName: "Clustered Regularly Interspaced Short Palindromic Repeats" },
  "iter": { acronym: "ITER", fullName: "International Thermonuclear Experimental Reactor" },
  "who": { acronym: "WHO", fullName: "World Health Organization" },
  "wto": { acronym: "WTO", fullName: "World Trade Organization" },
  "nato": { acronym: "NATO", fullName: "North Atlantic Treaty Organization" },
  "asean": { acronym: "ASEAN", fullName: "Association of Southeast Asian Nations" },
  "pbb": { acronym: "PBB", fullName: "Perserikatan Bangsa-Bangsa" },
  "opec": { acronym: "OPEC", fullName: "Organization of the Petroleum Exporting Countries" },
  "unesco": { acronym: "UNESCO", fullName: "United Nations Educational, Scientific and Cultural Organization" },
};

// Structured Country Normalization (English -> Indonesian KBBI)
export const COUNTRY_NORMALIZATIONS: Record<string, string> = {
  "sweden": "Swedia",
  "greece": "Yunani",
  "netherlands": "Belanda",
  "holland": "Belanda",
  "germany": "Jerman",
  "spain": "Spanyol",
  "france": "Prancis",
  "italy": "Italia",
  "japan": "Jepang",
  "egypt": "Mesir",
  "russia": "Rusia",
  "chile": "Chile",
  "united states": "Amerika Serikat",
  "usa": "Amerika Serikat",
  "united kingdom": "Inggris (Britania Raya)",
  "uk": "Inggris",
  "switzerland": "Swiss",
  "austria": "Austria",
  "turkey": "Turki",
  "norway": "Norwegia",
  "finland": "Finlandia",
  "denmark": "Denmark",
  "poland": "Polandia",
  "portugal": "Portugal",
  "brazil": "Brasil",
  "south korea": "Korea Selatan",
  "north korea": "Korea Utara",
  "saudi arabia": "Arab Saudi",
  "morocco": "Maroko",
  "slovakia": "Slovakia",
  "slowakia": "Slovakia",
  "croatia": "Kroasia",
  "slovenia": "Slovenia",
  "serbia": "Serbia",
  "bulgaria": "Bulgaria",
  "romania": "Rumania",
  "belarus": "Belarus",
  "lithuania": "Lituania",
  "latvia": "Latvia",
  "estonia": "Estonia",
  "albania": "Albania",
  "north macedonia": "Makedonia Utara",
  "montenegro": "Montenegro",
  "moldova": "Moldova",
  "luxembourg": "Luksemburg",
  "malta": "Malta",
  "cyprus": "Siprus",
  "czechia": "Ceko",
  "czech republic": "Ceko",
  "hungary": "Hungaria",
  "ukraine": "Ukraina",
};

// Structured Chemical Element Normalization (English IUPAC -> Indonesian KBBI)
export const CHEMICAL_ELEMENT_NORMALIZATIONS: Record<string, string> = {
  "neodymium": "Neodimium",
  "dysprosium": "Disprosium",
  "praseodymium": "Praseodimium",
  "promethium": "Prometium",
  "samarium": "Samarium",
  "europium": "Europium",
  "gadolinium": "Gadolinium",
  "terbium": "Terbium",
  "holmium": "Holmium",
  "erbium": "Erbium",
  "thulium": "Tulium",
  "ytterbium": "Iterbium",
  "lutetium": "Lutesium",
  "scandium": "Skandium",
  "yttrium": "Itrium",
  "potassium": "Kalium",
  "sodium": "Natrium",
  "tungsten": "Wolfram",
  "mercury": "Raksa",
  "lead": "Timbal",
  "tin": "Timah",
  "sulfuric acid": "Asam sulfat",
  "sulphuric acid": "Asam sulfat",
  "hydrochloric acid": "Asam klorida",
  "nitric acid": "Asam nitrat",
  "acetic acid": "Asam asetat",
  "carbon dioxide": "Karbon dioksida",
  "carbon monoxide": "Karbon monoksida",
  "sodium chloride": "Natrium klorida",
  "calcium carbonate": "Kalsium karbonat",
};


// Official language per country (general knowledge bank, shared with the
// local multi-hop solver in localGeneralKnowledge.ts). Keys are lowercase
// Indonesian country names; values are the full "Bahasa ..." answer so a
// bare country name can never pass as a language (live v1.3.2:
// "Bahasa resmi negara beribu kota Warsawa?" answered "Polandia").
export const COUNTRY_OFFICIAL_LANGUAGE: Record<string, string> = {
  "indonesia": "Bahasa Indonesia", "malaysia": "Bahasa Melayu",
  "singapura": "Bahasa Inggris, Melayu, Mandarin, dan Tamil",
  "thailand": "Bahasa Thai", "thailan": "Bahasa Thai",
  "filipina": "Bahasa Filipino dan Inggris", "brunei darussalam": "Bahasa Melayu",
  "brunei": "Bahasa Melayu", "vietnam": "Bahasa Vietnam", "laos": "Bahasa Lao",
  "kamboja": "Bahasa Khmer", "myanmar": "Bahasa Burma",
  "timor leste": "Bahasa Tetum dan Portugis", "jepang": "Bahasa Jepang",
  "korea selatan": "Bahasa Korea", "korea utara": "Bahasa Korea",
  "china": "Bahasa Mandarin", "tiongkok": "Bahasa Mandarin",
  "india": "Bahasa Hindi dan Inggris", "arab saudi": "Bahasa Arab",
  "turki": "Bahasa Turki", "amerika serikat": "Bahasa Inggris",
  "inggris": "Bahasa Inggris", "britania raya": "Bahasa Inggris",
  "prancis": "Bahasa Prancis", "jerman": "Bahasa Jerman",
  "italia": "Bahasa Italia", "rusia": "Bahasa Rusia",
  "belanda": "Bahasa Belanda", "australia": "Bahasa Inggris",
  "mesir": "Bahasa Arab", "brasil": "Bahasa Portugis", "brazil": "Bahasa Portugis",
  "kanada": "Bahasa Inggris dan Prancis",
  "papua nugini": "Bahasa Tok Pisin, Hiri Motu, dan Inggris",
  "pakistan": "Bahasa Urdu dan Inggris", "bangladesh": "Bahasa Bengali",
  "nepal": "Bahasa Nepali", "sri lanka": "Bahasa Sinhala dan Tamil",
  "bhutan": "Bahasa Dzongkha", "maladewa": "Bahasa Dhivehi",
  "afganistan": "Bahasa Pashto dan Dari", "iran": "Bahasa Persia (Farsi)",
  "irak": "Bahasa Arab dan Kurdi", "mongolia": "Bahasa Mongolia",
  "kazakhstan": "Bahasa Kazakh dan Rusia", "uzbekistan": "Bahasa Uzbek",
  "azerbaijan": "Bahasa Azerbaijan", "georgia": "Bahasa Georgia",
  "armenia": "Bahasa Armenia", "yordania": "Bahasa Arab",
  "lebanon": "Bahasa Arab", "suriah": "Bahasa Arab", "qatar": "Bahasa Arab",
  "kuwait": "Bahasa Arab", "oman": "Bahasa Arab", "yaman": "Bahasa Arab",
  "bahrain": "Bahasa Arab", "uni emirat arab": "Bahasa Arab",
  "spanyol": "Bahasa Spanyol", "portugal": "Bahasa Portugis",
  "yunani": "Bahasa Yunani",
  "swiss": "Bahasa Jerman, Prancis, Italia, dan Romansh",
  "swedia": "Bahasa Swedia", "norwegia": "Bahasa Norwegia",
  "denmark": "Bahasa Denmark", "finlandia": "Bahasa Finlandia dan Swedia",
  "polandia": "Bahasa Polandia", "austria": "Bahasa Jerman",
  "belgia": "Bahasa Belanda, Prancis, dan Jerman",
  "irlandia": "Bahasa Irlandia dan Inggris", "islandia": "Bahasa Islandia",
  "hongaria": "Bahasa Hungaria", "hungaria": "Bahasa Hungaria", "ceko": "Bahasa Ceko",
  "ukraina": "Bahasa Ukraina", "selandia baru": "Bahasa Inggris dan Maori",
  "fiji": "Bahasa Inggris, Fiji, dan Hindi Fiji",
  "argentina": "Bahasa Spanyol", "chili": "Bahasa Spanyol",
  "chile": "Bahasa Spanyol", "peru": "Bahasa Spanyol",
  "kolombia": "Bahasa Spanyol", "venezuela": "Bahasa Spanyol",
  "meksiko": "Bahasa Spanyol",
  "afrika selatan": "Bahasa Inggris, Zulu, Xhosa, dan Afrikaans",
  "nigeria": "Bahasa Inggris", "kenya": "Bahasa Swahili dan Inggris",
  "etiopia": "Bahasa Amharik", "maroko": "Bahasa Arab dan Amazigh",
  "aljazair": "Bahasa Arab dan Tamazight", "tunisia": "Bahasa Arab",
  "libya": "Bahasa Arab", "sudan": "Bahasa Arab dan Inggris",
  "ghana": "Bahasa Inggris", "tanzania": "Bahasa Swahili dan Inggris",
  "angola": "Bahasa Portugis", "zambia": "Bahasa Inggris",
  "zimbabwe": "Bahasa Inggris, Shona, dan Ndebele",
  "madagaskar": "Bahasa Malagasi dan Prancis",
  "bolivia": "Bahasa Spanyol", "ekuador": "Bahasa Spanyol",
  "uruguay": "Bahasa Spanyol", "paraguay": "Bahasa Spanyol dan Guarani",
  "kuba": "Bahasa Spanyol", "panama": "Bahasa Spanyol",
  "guatemala": "Bahasa Spanyol", "honduras": "Bahasa Spanyol",
  "nikaragua": "Bahasa Spanyol", "kosta rika": "Bahasa Spanyol",
  "el salvador": "Bahasa Spanyol", "dominika": "Bahasa Spanyol",
  "haiti": "Bahasa Prancis dan Kreol Haiti", "jamaika": "Bahasa Inggris",
  "mozambik": "Bahasa Portugis", "namibia": "Bahasa Inggris",
  "botswana": "Bahasa Inggris dan Tswana", "uganda": "Bahasa Inggris dan Swahili",
  "rwanda": "Bahasa Kinyarwanda, Inggris, dan Prancis",
  "senegal": "Bahasa Prancis", "kamerun": "Bahasa Prancis dan Inggris",
  "taiwan": "Bahasa Mandarin",
  "slovakia": "Bahasa Slovakia",
  "slowakia": "Bahasa Slovakia",
  "kroasia": "Bahasa Kroasia",
  "croatia": "Bahasa Kroasia",
  "slovenia": "Bahasa Slovenia",
  "serbia": "Bahasa Serbia",
  "bosnia": "Bahasa Bosnia, Kroasia, dan Serbia",
  "bosnia dan herzegovina": "Bahasa Bosnia, Kroasia, dan Serbia",
  "bulgaria": "Bahasa Bulgaria",
  "rumania": "Bahasa Rumania",
  "romania": "Bahasa Rumania",
  "belarus": "Bahasa Belarus dan Rusia",
  "lituania": "Bahasa Lituania",
  "latvia": "Bahasa Latvia",
  "estonia": "Bahasa Estonia",
  "albania": "Bahasa Albania",
  "makedonia utara": "Bahasa Makedonia",
  "montenegro": "Bahasa Montenegro",
  "moldova": "Bahasa Rumania",
  "luksemburg": "Bahasa Luksemburg, Prancis, dan Jerman",
  "malta": "Bahasa Malta dan Inggris",
  "siprus": "Bahasa Yunani dan Turki",
  "andorra": "Bahasa Katalan",
  "monako": "Bahasa Prancis",
  "vatikan": "Bahasa Latin dan Italia",
  "san marino": "Bahasa Italia",
  "liechtenstein": "Bahasa Jerman",
  "kirgizstan": "Bahasa Kirgiz dan Rusia",
  "tajikistan": "Bahasa Tajik",
  "turkmenistan": "Bahasa Turkmen",
  "israel": "Bahasa Ibrani dan Arab",
  "palestina": "Bahasa Arab",
  "pantai gading": "Bahasa Prancis",
  "mali": "Bahasa Prancis",
  "niger": "Bahasa Prancis",
  "burkina faso": "Bahasa Prancis",
  "republik dominika": "Bahasa Spanyol",
};

// Indonesian non-same-name provincial capitals -> Province mapping so
// province-target queries never accept the capital city as the province name.
export const CAPITAL_TO_PROVINCE: Record<string, string> = {
  "banda aceh": "Aceh",
  "medan": "Sumatera Utara",
  "padang": "Sumatera Barat",
  "pekanbaru": "Riau",
  "tanjungpinang": "Kepulauan Riau",
  "palembang": "Sumatera Selatan",
  "pangkalpinang": "Kepulauan Bangka Belitung",
  "bandar lampung": "Lampung",
  "serang": "Banten",
  "bandung": "Jawa Barat",
  "semarang": "Jawa Tengah",
  "surabaya": "Jawa Timur",
  "denpasar": "Bali",
  "mataram": "Nusa Tenggara Barat",
  "kupang": "Nusa Tenggara Timur",
  "pontianak": "Kalimantan Barat",
  "palangka raya": "Kalimantan Tengah",
  "banjarbaru": "Kalimantan Selatan",
  "samarinda": "Kalimantan Timur",
  "tanjung selor": "Kalimantan Utara",
  "manado": "Sulawesi Utara",
  "palu": "Sulawesi Tengah",
  "mamuju": "Sulawesi Barat",
  "makassar": "Sulawesi Selatan",
  "kendari": "Sulawesi Tenggara",
  "ambon": "Maluku",
  "sofifi": "Maluku Utara",
  "jayapura": "Papua",
  "manokwari": "Papua Barat",
  "merauke": "Papua Selatan",
  "nabire": "Papua Tengah",
  "jayawijaya": "Papua Pegunungan",
  "wamena": "Papua Pegunungan",
  "sorong": "Papua Barat Daya",
};

const SAME_NAME_PROVINCE_CAPITALS = new Set([
  "jakarta",
  "yogyakarta",
  "jambi",
  "bengkulu",
  "gorontalo",
]);

const KNOWN_WORLD_CAPITALS = new Set([
  "tokyo", "jakarta", "paris", "london", "berlin", "roma", "madrid",
  "amsterdam", "ottawa", "canberra", "moskow", "kairo", "beijing",
  "seoul", "bangkok", "hanoi", "manila", "kuala lumpur", "singapura",
  "new delhi", "brasilia", "washington d.c.", "washington", "lima",
  "bogota", "santiago", "buenos aires", "mexico city", "ankara",
  "athena", "bern", "wina", "stockholm", "oslo", "kopenhagen",
  "warsawa", "praha", "budapest", "bratislava", "zagreb", "ljubljana",
  "beograd", "belgrade", "sofia", "bukares", "bucharest", "minsk",
  "vilnius", "riga", "tallinn", "dublin", "brussel", "lisbon", "lisboa",
  "reykjavik", "kyiv", "sarajevo", "skopje", "tirana", "podgorica",
  "chisinau", "valletta", "nicosia", "dodoma", "nairobi", "rabat",
  "tunis", "aljir", "tripoli", "khartoum", "addis ababa", "pretoria",
  "abuja", "accra", "luanda", "lusaka", "harare", "antananarivo",
  "teheran", "baghdad", "riyadh", "doha", "abu dhabi", "muskat",
  "sanaa", "amman", "beirut", "damaskus", "islamabad", "dhaka",
  "kathmandu", "kabul", "tashkent", "astana", "baku", "tbilisi",
  "yerevan", "ulaanbaatar", "pyongyang", "taipei", "phnom penh",
  "vientiane", "naypyidaw", "dili", "bandar seri begawan", "wellington",
  "suva", "port moresby", "havana", "panama city", "quito", "la paz",
  "sucre", "montevideo", "asuncion", "caracas",
]);

const KNOWN_CONTINENTS = new Set([
  "asia", "afrika", "eropa", "amerika utara", "amerika selatan",
  "amerika tengah", "amerika", "australia", "oseania", "antartika",
  "antarktika", "eurasia",
  "benua asia", "benua afrika", "benua eropa", "benua amerika utara",
  "benua amerika selatan", "benua australia", "benua oseania", "benua antartika",
]);

// Known Spacecraft Missions vs Lander/Rover
const SPACECRAFT_DISAMBIGUATION: Record<string, { mission: string; lander?: string; rover?: string; target: string }> = {
  "chandrayaan-3": { mission: "Chandrayaan-3", lander: "Vikram", rover: "Pragyan", target: "Kutub Selatan Bulan" },
  "chandrayaan 3": { mission: "Chandrayaan-3", lander: "Vikram", rover: "Pragyan", target: "Kutub Selatan Bulan" },
  "apollo 11": { mission: "Apollo 11", lander: "Eagle", rover: undefined, target: "Bulan" },
  "curiosity": { mission: "Mars Science Laboratory", lander: undefined, rover: "Curiosity", target: "Mars" },
  "perseverance": { mission: "Mars 2020", lander: undefined, rover: "Perseverance", target: "Mars" },
};

/**
 * Detect the type of information requested by the question.
 */
export function detectRequestedEntityType(question: string): RequestedEntityType {
  if (!question || typeof question !== "string") return "UNKNOWN";
  const clean = question.toLowerCase().trim();

  // 1. Boolean queries
  if (
    /^(?:apakah|benarkah|adakah|is it true|betulkah)\b/i.test(clean) &&
    !isWhApakahQuery(question) &&
    !/\b(?:siapa|negara|kota|tahun|berapa|mana)\b/i.test(clean)
  ) {
    return "BOOLEAN";
  }

  // 2. Acronym / Abbreviation vs Expansion
  if (
    /\b(?:singkatan(?:\s+resmi)?|akronim|disingkat(?:\s+menjadi)?)\b/i.test(clean) ||
    /\bdisebut\s+dengan\s+singkatan\b/i.test(clean) ||
    /\bapa\s+singkatan\s+dari\b/i.test(clean)
  ) {
    if (/\bsingkatan\s+dari\s+[A-Z0-9]{2,8}\b/.test(question)) {
      return "EXPANSION";
    }
    return "ABBREVIATION";
  }
  if (
    /\b(?:kepanjangan(?:\s+dari)?|perpanjangan\s+dari|arti\s+singkatan|nama\s+panjang|arti\s+akronim)\b/i.test(clean)
  ) {
    return "EXPANSION";
  }

  // 2b. Person target identified via a place ("Siapa presiden negara yang
  // beribu kota Tokyo?"): the leader noun is the target, the capital is only
  // an identifier — PERSON must win over CAPITAL below.
  if (
    /\b(?:siapa|siapakah)\b/i.test(clean) &&
    /\b(?:presiden|wakil\s+presiden|perdana\s+menteri|raja|kaisar|sultan|kepala\s+negara|kepala\s+pemerintahan|pemimpin|gubernur|wali\s+kota|bupati)\b/i.test(clean)
  ) {
    return "PERSON";
  }

  // 2c. Island target ("Di pulau apa Tokyo berada?"): island wins over
  // country/city identifiers; a country/continent answer is a mismatch.
  if (/\b(?:di\s+)?pulau\s+(?:apa|mana|manakah)\b/i.test(clean) || /\bnama\s+pulau\b/i.test(clean)) {
    return "ISLAND";
  }

  // 2d. Target-class Priority: Language / Currency / Continent / Province MUST win over CAPITAL/COUNTRY
  if (
    (/\bberbahasa\s+(?:resmi|nasional)\b/i.test(clean) ||
      /\bbahasa\s+(?:resmi|nasional)(?:nya)?\b/i.test(clean) ||
      /\bbahasa\s+(?:apa|mana)\s+yang\s+(?:resmi\s+)?(?:digunakan|dipakai)\b/i.test(clean) ||
      /\bbahasa\s+yang\s+(?:resmi\s+)?(?:digunakan|dipakai)\s+di\s+negara\b/i.test(clean)) &&
    !/\bbahasa\s+(?:daerah|isyarat|pemrograman)\b/i.test(clean)
  ) {
    return "LANGUAGE";
  }

  if (/\b(?:ber)?mata\s+uang(?:nya)?\b/i.test(clean) || /\buang\s+resmi(?:nya)?\b/i.test(clean)) {
    return "CURRENCY";
  }

  if (
    (/\b(?:di\s+)?benua\s+(?:apa|mana|manakah)\b/i.test(clean) ||
      /\bterletak\s+di\s+benua\b/i.test(clean) ||
      /\bbenua\s+tempat\b/i.test(clean) ||
      /\bbenua\s+(?:yang\s+)?(?:paling|terbesar|terkecil|terluas)\b/i.test(clean)) &&
    !/\bdi\s+(?:benua\s+)?(?:asia|afrika|eropa|amerika|oseania|australia|antartika)\b/i.test(clean)
  ) {
    return "CONTINENT";
  }

  const asksForwardProvinceCapital =
    /^\s*(?:apakah|apa|sebutkan)?\s*(?:nama\s+)?(?:ibu\s*kota|ibukota)\s+(?:dari\s+)?provinsi\s+(?!apa\b|mana\b|manakah\b)[a-z]/i.test(clean);
  if (
    !asksForwardProvinceCapital &&
    (/\bprovinsi\s+(?:apa|mana|manakah|(?:yang\s+)?(?:beribu\s*kota|beribukota|memiliki\s+ibu\s*kota|ibu\s*kotanya))\b/i.test(clean) ||
      /\b(?:di|ke)\s+provinsi\s+(?:apa|mana|manakah)\b/i.test(clean) ||
      /\b(?:ibu\s*kota|ibukota)\s+(?:dari\s+)?provinsi\s+(?:apa|mana|manakah)\b/i.test(clean) ||
      /\badalah\s+(?:ibu\s*kota|ibukota)\s+(?:dari\s+)?provinsi\b/i.test(clean) ||
      /\bprovinsi\s+dengan\s+(?:ibu\s*kota|ibukota)\b/i.test(clean))
  ) {
    return "PROVINCE";
  }

  // 3. Capital City / Pusat Pemerintahan (Ibu Kota) — only when the capital
  // itself is the target, not an identifier ("beribu kota X" + other target).
  if (
    /\b(?:ibu\s*kota|ibukota|beribu\s*kota|beribukota|capital(?:\s+city)?|pusat\s+pemerintahan)\b/i.test(clean) &&
    !/\b(?:di\s+negara\s+mana|terletak\s+di\s+negara|berada\s+di\s+negara)\b/i.test(clean) &&
    !/\bnegara\s+(?:apa|mana|manakah|(?:yang\s+)?(?:beribu\s*kota|beribukota|ibu\s*kotanya)|dengan\s+(?:ibu\s*kota|ibukota))\b/i.test(clean) &&
    !/\b(?:adalah\s+(?:ibu\s*kota|ibukota)\s+(?:dari\s+)?negara\s+(?:apa|mana|manakah))\b/i.test(clean) &&
    !/\b(?:berbahasa|bahasa|bermata\s+uang|mata\s+uang|presiden|perdana\s+menteri|benua|bendera)\b/i.test(clean)
  ) {
    return "CAPITAL";
  }

  // 4. City (Kota - excluding ibukota/pusat pemerintahan)
  if (
    (/\b(?:di\s+)?kota\s+(?:mana|apa|manakah|apakah)\b/i.test(clean) ||
      /\b(?:kota\s+kelahiran|tempat\s+lahir)\b/i.test(clean) ||
      /\bterletak\s+di\s+kota\b/i.test(clean)) &&
    !clean.includes("ibu kota") &&
    !clean.includes("ibukota") &&
    !clean.includes("pusat pemerintahan")
  ) {
    return "CITY";
  }

  // 5. Country (Negara)
  if (
    (/\b(?:terletak|berada|lokasi)\s+di\s+negara\b/i.test(clean) ||
      /\bdi\s+negara\s+(?:mana|apa|bagian|kawasan|amerika|eropa|asia|afrika)\b/i.test(clean) ||
      /\bnegara\s+(?:manakah|apakah|mana|apa)\s+(?:yang|menjadi|tuan\s+rumah|terletak|memiliki|terdapat|asal|beribu\s*kota|beribukota)\b/i.test(clean) ||
      /\bnegara\s+(?:(?:yang\s+)?(?:beribu\s*kota|beribukota|ibu\s*kotanya)|dengan\s+(?:ibu\s*kota|ibukota))\b/i.test(clean) ||
      /\badalah\s+(?:ibu\s*kota|ibukota)\s+(?:dari\s+)?negara\b/i.test(clean) ||
      /\b(?:dari|asal)\s+negara\s+(?:mana|apa)\b/i.test(clean) ||
      /\bdi\s+negara\s+mana\b/i.test(clean)) &&
    !/\b(?:di\s+)?kota\s+(?:mana|manakah|apa)\b/i.test(clean) &&
    !/\b(?:berbahasa\s+(?:resmi|nasional)\s+(?:apa|mana|manakah)|bahasa\s+(?:(?:resmi|nasional|daerah|isyarat|pemrograman)\s+)?(?:apa|mana|manakah)|(?:^|\s)apa\s+bahasa\b|bermata\s+uang\s+(?:apa|mana)|mata\s+uang\s+(?:apa|mana)|presiden|perdana\s+menteri|benua\s+(?:apa|mana|manakah)|bendera)\b/i.test(clean)
  ) {
    return "COUNTRY";
  }

  // 6. Mission vs Vehicle (Misi Antariksa vs Wahana/Lander/Rover)
  if (
    /\b(?:nama\s+misi|misi\s+antariksa|misi\s+luar\s+angkasa|proyek\s+luar\s+angkasa|program\s+antariksa|nama\s+program)\b/i.test(clean) &&
    !/\b(?:modul\s+pendarat|lander|rover|nama\s+wahana|wahana\s+pendarat|robot\s+penjelajah)\b/i.test(clean)
  ) {
    return "MISSION";
  }
  if (
    /\b(?:modul\s+pendarat|lander|rover|nama\s+wahana|wahana\s+pendarat|robot\s+penjelajah|pesawat\s+luar\s+angkasa|pesawat\s+ulang\s+alik|kapsul\s+antariksa)\b/i.test(clean)
  ) {
    return "VEHICLE";
  }

  // 7. Person (Orang / Tokoh)
  if (
    /\b(?:siapa|siapakah)\b/i.test(clean) ||
    /\b(?:nama\s+tokoh|nama\s+pahlawan|nama\s+penemu|nama\s+presiden|nama\s+menteri|nama\s+perdana\s+menteri|nama\s+atlet|nama\s+pemain|nama\s+sastrawan|nama\s+ilmuwan|nama\s+arsitek)\b/i.test(clean) ||
    /\b(?:pendiri|ketua(?:\s+umum)?|pencipta|pengarang|komponis|penemu|arsitek|presiden\s+terpilih|tokoh\s+perempuan|pemimpin)\b/i.test(clean)
  ) {
    // Only return ORGANIZATION if explicitly asking for the name of the organization itself
    if (
      /\b(?:apa\s+nama\s+(?:kabinet|partai|organisasi|perusahaan)|nama\s+kabinet|nama\s+partai\s+yang\s+didirikan)\b/i.test(clean) &&
      !/\b(?:siapa|siapakah|pendiri|ketua|pimpinan|tokoh)\b/i.test(clean)
    ) {
      return "ORGANIZATION";
    }
    // Check if asking for a country or city ruled by the person
    if (/\b(?:negara|kota|daerah|wilayah)\b/i.test(clean) && /\b(?:mana|apa)\b/i.test(clean)) {
      return "COUNTRY";
    }
    return "PERSON";
  }

  // 7b. Explicit Year / Date / Day interrogative intent takes precedence over nouns like "perang"/"peristiwa"
  if (/\b(?:pada\s+)?tahun\s+(?:berapa|apakah|manakah)\b/i.test(clean) || /\bdi\s+tahun\s+berapa\b/i.test(clean)) {
    return "YEAR";
  }
  if (
    /\b(?:tanggal\s+berapa|pada\s+tanggal\s+berapa|kapan|waktu\s+terjadinya|bulan\s+apa)\b/i.test(clean)
  ) {
    return "DATE";
  }
  if (/\b(?:hari\s+apa|pada\s+hari\s+apa)\b/i.test(clean)) {
    return "DAY";
  }

  // 8. Organization / Cabinet
  if (
    /\b(?:organisasi|lembaga|badan|perusahaan|aliansi|partai|kabinet|federasi|asosiasi|klub)\b/i.test(clean)
  ) {
    return "ORGANIZATION";
  }

  // 9. Event / Treaty / War
  if (
    /\b(?:peristiwa|perjanjian|konferensi|perang|pertempuran|revolusi|deklarasi|traktat|sidang)\b/i.test(clean)
  ) {
    return "EVENT";
  }

  // 13. Number / How Many
  if (/\b(?:berapa|berapakah|hitunglah|jumlah)\b/i.test(clean)) {
    return "NUMBER";
  }

  // 14. Geographic landmark
  if (
    /\b(?:pegunungan|gunung|puncak|danau|sungai|laut|samudra|selat|teluk|benua|gurun|lembah|air\s+terjun)\b/i.test(clean)
  ) {
    return "GEOGRAPHIC";
  }

  return "UNKNOWN";
}

/**
 * Validate and safely transform candidate answer from Local Solvers.
 * Prevents false positives, entity mismatches, premise conflicts, and temporal errors.
 */
export function validateAndTransformAnswer(
  question: string,
  candidateAnswer: string,
  category?: string
): EntityValidationResult {
  if (!question || !candidateAnswer) {
    return {
      isValid: false,
      detectedEntityType: "UNKNOWN",
      originalAnswer: candidateAnswer || "",
      reason: "Empty question or candidate answer",
    };
  }

  const qClean = question.toLowerCase().trim();
  const ansClean = candidateAnswer.toLowerCase().trim();
  const requestedType = detectRequestedEntityType(qClean);

  // --------------------------------------------------------------------------
  // RULE 1: PREMISE ANCHOR CONFLICT
  // If the candidate answer is explicitly cited as a reference anchor in the question
  // (e.g. "dibangun di sebelah timur Kairo", "selain Merkurius"), it cannot be the answer!
  // --------------------------------------------------------------------------
  const anchorPatterns = [
    new RegExp(`\\bdi\\s+(?:sebelah\\s+)?(?:timur|barat|utara|selatan|dekat|sekitar)\\s+${escapeRegex(ansClean)}\\b`, "i"),
    new RegExp(`\\b(?:selain|bukan|kecuali|melebihi|mengalahkan|menggantikan)\\s+${escapeRegex(ansClean)}\\b`, "i"),
    new RegExp(`\\bdari\\s+${escapeRegex(ansClean)}\\b`, "i"),
  ];

  for (const pattern of anchorPatterns) {
    if (pattern.test(qClean)) {
      return {
        isValid: false,
        detectedEntityType: requestedType,
        originalAnswer: candidateAnswer,
        reason: `Premise conflict: Answer "${candidateAnswer}" is used as a reference anchor/contrast in the question.`,
      };
    }
  }

  // --------------------------------------------------------------------------
  // RULE 1a: ISLAND TARGET — reject country/continent/city answers
  // ("Di pulau apa Tokyo berada?" answered "Jepang", live v1.2.2).
  // --------------------------------------------------------------------------
  if (requestedType === "ISLAND") {
    const NON_ISLAND_ANSWERS = new Set([
      "jepang","indonesia","inggris","britania raya","prancis","jerman","italia","spanyol",
      "amerika serikat","kanada","australia","filipina","malaysia","thailand","vietnam",
      "asia","eropa","afrika","amerika utara","amerika selatan","oseania","antartika",
      "tokyo","jakarta","london","paris","manila","osaka","denpasar","makassar","medan",
    ]);
    const bare = ansClean.replace(/^pulau\s+/, "").trim();
    if (NON_ISLAND_ANSWERS.has(bare) || NON_ISLAND_ANSWERS.has(ansClean)) {
      return {
        isValid: false,
        detectedEntityType: requestedType,
        originalAnswer: candidateAnswer,
        reason: `Entity mismatch: Expected ISLAND, but candidate "${candidateAnswer}" is a country/continent/city.`,
      };
    }
  }


  // --------------------------------------------------------------------------
  // RULE 1c: HIGHEST-PEAK SCOPE MISMATCH — a world-famous peak cannot be
  // the highest mountain of a scope it is not in (live: Australia ->
  // Everest). The scope kind matters: a continent scope validates
  // against the peak's continent, an island/province scope against the
  // island/province, and only a country scope against the country.
  // Treating every "di X" scope as a country rejected the correct
  // continent peaks (live v1.3.2: Denali for Amerika Utara, Everest for
  // Asia, Kilimanjaro for Afrika all rejected -> escalated to AI).
  // --------------------------------------------------------------------------
  if (/\b(?:gunung|puncak)\b/i.test(qClean) && /\b(?:tertinggi|paling\s+tinggi)\b/i.test(qClean)) {
    const PEAK_COUNTRIES: Record<string, string[]> = {
      "everest": ["nepal", "cina", "tiongkok", "tibet"],
      "k2": ["pakistan", "cina", "tiongkok"],
      "kangchenjunga": ["india", "nepal"],
      "kilimanjaro": ["tanzania"],
      "fuji": ["jepang"],
      "denali": ["amerika serikat"],
      "aconcagua": ["argentina"],
      "elbrus": ["rusia"],
      "mont blanc": ["prancis", "italia"],
      "kosciuszko": ["australia"],
      "kinabalu": ["malaysia"],
      "puncak jaya": ["indonesia"],
      "semeru": ["indonesia"],
      "kerinci": ["indonesia"],
      "logan": ["kanada"],
      "sajama": ["bolivia"],
      "chimborazo": ["ekuador"],
      "vinson": [],
      "latimojong": ["indonesia"],
      "mutis": ["indonesia"],
      "klabat": ["indonesia"],
      "arfak": ["indonesia"],
      "niut": ["indonesia"],
    };
    const PEAK_CONTINENTS: Record<string, string[]> = {
      "everest": ["asia"], "k2": ["asia"], "kangchenjunga": ["asia"],
      "fuji": ["asia"], "kinabalu": ["asia"],
      "kilimanjaro": ["afrika"],
      "denali": ["amerika utara"], "logan": ["amerika utara"],
      "aconcagua": ["amerika selatan"], "sajama": ["amerika selatan"],
      "chimborazo": ["amerika selatan"],
      "elbrus": ["eropa"], "mont blanc": ["eropa"],
      "kosciuszko": ["oseania", "australia"],
      "puncak jaya": ["oseania"],
      "vinson": ["antartika"],
      "semeru": ["asia"], "kerinci": ["asia"], "latimojong": ["asia"],
      "mutis": ["asia"], "klabat": ["asia"], "arfak": ["oseania", "asia"],
      "niut": ["asia"],
    };
    // Island scope beats country scope: the highest peak of an island
    // shared by several countries may sit in another country (Kinabalu
    // on Kalimantan is in Malaysia). Validate against the island then.
    const PEAK_ISLANDS: Record<string, string[]> = {
      "kinabalu": ["kalimantan", "borneo"],
      "puncak jaya": ["papua"],
      "semeru": ["jawa"],
      "kerinci": ["sumatera", "sumatra"],
      "agung": ["bali"],
      "rinjani": ["lombok"],
      "latimojong": ["sulawesi"],
      "rantemario": ["sulawesi"],
      "binaiya": ["seram"],
      "gamkonora": ["halmahera"],
      "maras": ["bangka"],
      "mutis": ["timor"],
      "inerie": ["flores"],
    };
    const PEAK_RANGES: Record<string, string[]> = {
      "everest": ["himalaya"],
      "k2": ["karakoram"],
      "kangchenjunga": ["himalaya"],
      "aconcagua": ["andes"],
      "sajama": ["andes"],
      "chimborazo": ["andes"],
      "elbrus": ["kaukasus", "caucasus"],
      "mont blanc": ["alpen", "alps"],
      "kosciuszko": ["snowy", "alpen australia", "great dividing"],
      "puncak jaya": ["jayawijaya", "sudirman", "maoke"],
      "denali": ["alaska"],
      "logan": ["saint elias", "st elias"],
      "vinson": ["ellsworth", "sentinel"],
      "kerinci": ["bukit barisan", "barisan"],
      "kinabalu": ["crocker"],
    };
    const continentScope =
      /\bbenua\s+(amerika\s+utara|amerika\s+selatan|asia|afrika|eropa|oseania|antark?tika|australia)\b/.exec(qClean)?.[1] ||
      /\bdi\s+(amerika\s+utara|amerika\s+selatan|asia|afrika|eropa|oseania|antark?tika)\b/.exec(qClean)?.[1] ||
      null;
    const rangeScope =
      /\b(himalaya|karakoram|andes|kaukasus|caucasus|alpen\s+australia|alpen|alps|great\s+dividing|jayawijaya|sudirman|maoke|saint\s+elias|st\s+elias|ellsworth|sentinel|bukit\s+barisan|crocker|rocky|appalachia|pyrenees|ural|atlas|drakensberg|tien\s+shan|pamir|hindu\s+kush|kunlun|karpasia|carpathia|apennine|sierra\s+nevada|cascade)\b/i.exec(qClean)?.[1]?.toLowerCase() ||
      null;
    const provinceOrIslandScope =
      /\b(?:provinsi|pulau|kabupaten|aceh|sumatera|sumatra|riau|jambi|bengkulu|lampung|banten|jakarta|jawa|yogyakarta|kalimantan|sulawesi|gorontalo|bali|lombok|nusa\s+tenggara|ntb|ntt|maluku|papua|flores|timor|seram|halmahera|bangka|belitung)\b/i.test(qClean);
    const nonCountryScope =
      Boolean(rangeScope) ||
      /\b(?:pegunungan|deretan\s+gunung|rangkaian\s+gunung|gugusan|kepulauan|semenanjung|jazirah|kawasan|wilayah(?:\s+otonom)?|region|negara\s+bagian|distrik|dataran\s+tinggi|lembah|belahan\s+bumi|luar\s+(?:asia|eropa|afrika|amerika|indonesia)|timur\s+tengah|asia\s+(?:tenggara|timur|selatan|tengah|barat)|eropa\s+(?:barat|timur|utara|selatan|tengah)|afrika\s+(?:utara|selatan|barat|timur|tengah)|amerika\s+(?:latin|tengah)|skandinavia|eurasia|alaska|siberia|patagonia|tibet|balkan|iberia|karibia|nusantara|tata\s+surya|mars|honshu|hokkaido|hawaii|luzon|mindanao|corsica|sisilia|kreta|tenerife|sardinia|greenland|inggris|skotlandia|wales)\b/i.test(qClean);
    // An uncertain headline never overrides a banked continent peak.
    if (
      continentScope &&
      /^(?:tidak\s+pasti|tidak\s+dapat\s+dipastikan|belum\s+dapat\s+dipastikan)\b/i.test(ansClean)
    ) {
      return {
        isValid: false,
        detectedEntityType: requestedType,
        originalAnswer: candidateAnswer,
        reason: `Uncertain headline rejected: highest peak of ${continentScope} is a banked fact.`,
      };
    }
    for (const [peak, countries] of Object.entries(PEAK_COUNTRIES)) {
      if (ansClean.includes(peak)) {
        const islands = PEAK_ISLANDS[peak] || [];
        if (islands.some((i) => qClean.includes(i))) continue;
        if (rangeScope) {
          const ranges = PEAK_RANGES[peak] || [];
          if (ranges.length > 0 && !ranges.includes(rangeScope)) {
            return {
              isValid: false,
              detectedEntityType: requestedType,
              originalAnswer: candidateAnswer,
              reason: `Peak-range mismatch: "${candidateAnswer}" is not in the ${rangeScope} mountain range.`,
            };
          }
          continue;
        }
        if (continentScope) {
          const scopeKey = continentScope === "antarktika" ? "antartika" : continentScope;
          const continents = PEAK_CONTINENTS[peak] || [];
          if (continents.length > 0 && !continents.includes(scopeKey)) {
            return {
              isValid: false,
              detectedEntityType: requestedType,
              originalAnswer: candidateAnswer,
              reason: `Peak-continent mismatch: "${candidateAnswer}" is not in ${continentScope}.`,
            };
          }
          continue;
        }
        if (provinceOrIslandScope || nonCountryScope) continue;
        const mentioned = countries.some((c) => qClean.includes(c));
        const asksWorld = /\b(?:dunia|bumi|planet|sejagat|seluruh\s+dunia|permukaan\s+bumi|muka\s+bumi|atas\s+permukaan\s+laut)\b/i.test(qClean);
        const asksCountry = /\bdi\s+(?:negara\s+)?[a-z]/.test(qClean) && !asksWorld;
        if (asksCountry && !mentioned) {
          return {
            isValid: false,
            detectedEntityType: requestedType,
            originalAnswer: candidateAnswer,
            reason: `Peak-country mismatch: "${candidateAnswer}" is not in the country asked about.`,
          };
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // RULE 1d: SUPERLATIVE CLASS TARGET — the answer must be an instance of
  // the class asked about, never the scope itself. "Danau terbesar di
  // Amerika Utara" answered "Amerika Utara" (live v1.3.1) is a continent,
  // not a lake; likewise a country/continent cannot be the highest
  // mountain or longest river of a scope.
  // --------------------------------------------------------------------------
  {
    const classMatch = qClean.match(
      /\b(danau|sungai|gunung|puncak|pulau|benua|negara|kota|provinsi|samudra|laut|gurun)\b[^?]*\b(?:terbesar|terluas|tertinggi|terpanjang|terkecil|tersempit|terendah|terpendek|paling\s+(?:besar|luas|tinggi|panjang|kecil|rendah|pendek))\b/
    ) || qClean.match(
      /\b(?:terbesar|terluas|tertinggi|terpanjang|terkecil|tersempit|terendah|terpendek|paling\s+(?:besar|luas|tinggi|panjang|kecil|rendah|pendek))\b[^?]*\b(danau|sungai|gunung|puncak|pulau|benua|negara|kota|provinsi|samudra|laut|gurun)\b/
    );
    if (classMatch) {
      const askedClass = classMatch[1];
      const bareAns = ansClean.replace(/^[a-h]\.\s*/i, "").replace(/\s*\([^)]*\)/g, "").trim();
      const CONTINENTS = new Set([
        "asia", "afrika", "eropa", "amerika utara", "amerika selatan",
        "amerika tengah", "australia", "oseania", "antartika",
        "benua asia", "benua afrika", "benua eropa", "benua amerika utara",
        "benua amerika selatan", "benua australia", "benua antartika",
      ]);
      if (askedClass !== "benua" && CONTINENTS.has(bareAns)) {
        return {
          isValid: false,
          detectedEntityType: requestedType,
          originalAnswer: candidateAnswer,
          reason: `Superlative class mismatch: asked for a ${askedClass}, candidate "${candidateAnswer}" is a continent (the scope).`,
        };
      }
      // Answer identical to the trailing scope phrase ("di Amerika Utara")
      // can never be the superlative instance inside that scope.
      const scopeMatch = qClean.match(/\bdi\s+(?:benua\s+|pulau\s+|provinsi\s+|negara\s+)?([a-z][a-z\s]*?)(?:\s+(?:namanya|adalah|disebut|apa|mana)\b|[?!]|$)/);
      if (scopeMatch && askedClass !== "benua") {
        const scope = scopeMatch[1].trim();
        if (scope && bareAns === scope && !/\b(?:dunia|bumi)\b/.test(scope)) {
          return {
            isValid: false,
            detectedEntityType: requestedType,
            originalAnswer: candidateAnswer,
            reason: `Superlative scope mismatch: candidate "${candidateAnswer}" is the scope itself, not a ${askedClass} inside it.`,
          };
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // RULE 1e: TARGET-CLASS CONTRACTS — province / language / region / currency / continent.
  // The answer must be an instance of the class asked about, never an intermediate
  // city/country/landmark entity from the question.
  // --------------------------------------------------------------------------
  {
    const bareAns = ansClean.replace(/^[a-h]\.\s*/i, "").replace(/\s*\([^)]*\)/g, "").trim();
    const isKnownCountryName =
      Object.prototype.hasOwnProperty.call(COUNTRY_OFFICIAL_LANGUAGE, bareAns) ||
      Object.prototype.hasOwnProperty.call(COUNTRY_NORMALIZATIONS, bareAns);
    const isKnownCapitalCity =
      KNOWN_WORLD_CAPITALS.has(bareAns) ||
      Object.prototype.hasOwnProperty.call(CAPITAL_TO_PROVINCE, bareAns);

    // 1e-PROVINCE: never return a non-same-name capital city or a country name as a province
    if (requestedType === "PROVINCE") {
      if (isKnownCountryName || KNOWN_CONTINENTS.has(bareAns)) {
        return {
          isValid: false,
          detectedEntityType: requestedType,
          originalAnswer: candidateAnswer,
          reason: `Province target: candidate "${candidateAnswer}" is a country/continent, not a province.`,
        };
      }
      if (
        Object.prototype.hasOwnProperty.call(CAPITAL_TO_PROVINCE, bareAns) &&
        !SAME_NAME_PROVINCE_CAPITALS.has(bareAns)
      ) {
        return {
          isValid: false,
          detectedEntityType: requestedType,
          originalAnswer: candidateAnswer,
          reason: `Province target: candidate "${candidateAnswer}" is a capital city (intermediate entity), not the province name.`,
        };
      }
      if (KNOWN_WORLD_CAPITALS.has(bareAns) && !SAME_NAME_PROVINCE_CAPITALS.has(bareAns)) {
        return {
          isValid: false,
          detectedEntityType: requestedType,
          originalAnswer: candidateAnswer,
          reason: `Province target: candidate "${candidateAnswer}" is a city, not a province.`,
        };
      }
    }

    // 1e-LANGUAGE
    const asksLanguage =
      requestedType === "LANGUAGE" ||
      ((/\bberbahasa\s+(?:resmi|nasional)\b/i.test(qClean) ||
        /\bbahasa\s+(?:resmi|nasional)(?:nya)?\b/i.test(qClean) ||
        /\bbahasa\s+apa\s+yang\s+(?:resmi\s+)?(?:digunakan|dipakai)\b/i.test(qClean) ||
        /\bbahasa\s+yang\s+(?:resmi\s+)?(?:digunakan|dipakai)\s+di\s+negara\b/i.test(qClean)) &&
        !/\bbahasa\s+(?:daerah|isyarat|pemrograman)\b/i.test(qClean));
    if (asksLanguage) {
      if (Object.prototype.hasOwnProperty.call(COUNTRY_OFFICIAL_LANGUAGE, bareAns)) {
        return {
          isValid: true,
          transformedAnswer: COUNTRY_OFFICIAL_LANGUAGE[bareAns],
          detectedEntityType: "LANGUAGE",
          originalAnswer: candidateAnswer,
          reason: `Language target: bare country "${candidateAnswer}" resolved to its official language.`,
        };
      }
      const normCountry = COUNTRY_NORMALIZATIONS[bareAns]?.toLowerCase();
      if (normCountry && Object.prototype.hasOwnProperty.call(COUNTRY_OFFICIAL_LANGUAGE, normCountry)) {
        return {
          isValid: true,
          transformedAnswer: COUNTRY_OFFICIAL_LANGUAGE[normCountry],
          detectedEntityType: "LANGUAGE",
          originalAnswer: candidateAnswer,
          reason: `Language target: country "${candidateAnswer}" resolved to its official language.`,
        };
      }
      // Reject bare city/capital/continent/country names that could not be mapped to a language
      if (isKnownCountryName || isKnownCapitalCity || KNOWN_CONTINENTS.has(bareAns)) {
        return {
          isValid: false,
          detectedEntityType: "LANGUAGE",
          originalAnswer: candidateAnswer,
          reason: `Language target: candidate "${candidateAnswer}" is a place/country, not a language.`,
        };
      }
      // "Bahasa <country>" where the country's language has another name
      // (Bahasa Tanzania / Bahasa Brasil / Bahasa Austria) -> bank value.
      const bahasaCountry = bareAns.match(/^bahasa\s+(.+)$/)?.[1]?.trim();
      if (
        bahasaCountry &&
        Object.prototype.hasOwnProperty.call(COUNTRY_OFFICIAL_LANGUAGE, bahasaCountry) &&
        COUNTRY_OFFICIAL_LANGUAGE[bahasaCountry].toLowerCase() !== bareAns
      ) {
        return {
          isValid: true,
          transformedAnswer: COUNTRY_OFFICIAL_LANGUAGE[bahasaCountry],
          detectedEntityType: "LANGUAGE",
          originalAnswer: candidateAnswer,
          reason: `Language target: "${candidateAnswer}" is not a language name; resolved via official-language bank.`,
        };
      }
    }

    const asksSpecializedLanguage =
      /\bbahasa\s+(?:daerah|isyarat|pemrograman)\s+(?:apa|mana|manakah)\b/i.test(qClean) ||
      /\b(?:apa|apakah|sebutkan)\s+bahasa\s+(?:daerah|isyarat|pemrograman)\b/i.test(qClean);
    if (asksSpecializedLanguage && (isKnownCountryName || isKnownCapitalCity || KNOWN_CONTINENTS.has(bareAns))) {
      return {
        isValid: false,
        detectedEntityType: "LANGUAGE",
        originalAnswer: candidateAnswer,
        reason: `Specialized language target: candidate "${candidateAnswer}" is a place/country, not a language.`,
      };
    }

    const asksRegion =
      /\b(?:wilayah|provinsi|departemen|region|negara\s+bagian|prefektur|distrik|county|oblast|kegubernuran|kanton|paroki|divisi|komunitas)\s+(?:apa|mana|manakah|apakah)\b/i.test(qClean) &&
      !/\bapa\s+saja\b/i.test(qClean);
    if (asksRegion && isKnownCountryName) {
      // A region may share the country's name when the city does too
      // ("Panama City berada di provinsi apa?" -> "Panama").
      const citySharesCountryName =
        qClean.includes(`${bareAns} city`) || qClean.includes(`kota ${bareAns}`);
      if (!citySharesCountryName) {
        return {
          isValid: false,
          detectedEntityType: requestedType,
          originalAnswer: candidateAnswer,
          reason: `Region target: candidate "${candidateAnswer}" is a country, not a region.`,
        };
      }
    }

    const asksCurrency =
      requestedType === "CURRENCY" ||
      /\b(?:ber)?mata\s+uang(?:nya)?\b/i.test(qClean) ||
      /\buang\s+resmi(?:nya)?\b/i.test(qClean);
    if (asksCurrency && (isKnownCountryName || isKnownCapitalCity || KNOWN_CONTINENTS.has(bareAns))) {
      return {
        isValid: false,
        detectedEntityType: "CURRENCY",
        originalAnswer: candidateAnswer,
        reason: `Currency target: candidate "${candidateAnswer}" is a place/country, not a currency.`,
      };
    }

    if (requestedType === "CONTINENT" && !KNOWN_CONTINENTS.has(bareAns) && (isKnownCountryName || isKnownCapitalCity)) {
      return {
        isValid: false,
        detectedEntityType: "CONTINENT",
        originalAnswer: candidateAnswer,
        reason: `Continent target: candidate "${candidateAnswer}" is a city/country, not a continent.`,
      };
    }

    if (
      (requestedType === "CAPITAL" || requestedType === "CITY") &&
      (KNOWN_CONTINENTS.has(bareAns) ||
        (isKnownCountryName && !["singapura", "monako", "vatikan", "luksemburg", "san marino", "djibouti", "kuwait"].includes(bareAns)))
    ) {
      return {
        isValid: false,
        detectedEntityType: requestedType,
        originalAnswer: candidateAnswer,
        reason: `Capital/City target: candidate "${candidateAnswer}" is a country/continent, not a city.`,
      };
    }
  }

  // --------------------------------------------------------------------------
  // RULE 1b: YEAR INTENT ENFORCEMENT
  // If the question explicitly asks "tahun berapa", extract the year from a full date
  // (e.g. "2 September 1945" -> "1945") rather than returning day + month.
  // --------------------------------------------------------------------------
  if (requestedType === "YEAR") {
    const fullDateYear = candidateAnswer.trim().match(/^(?:\d{1,2}\s+)?(?:januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+(\d{3,4}(?:\s*(?:sm|m))?)$/i);
    if (fullDateYear) {
      return {
        isValid: true,
        transformedAnswer: fullDateYear[1].trim(),
        detectedEntityType: "YEAR",
        originalAnswer: candidateAnswer,
        reason: `Extracted exact year "${fullDateYear[1].trim()}" from full date "${candidateAnswer}" for YEAR question.`,
      };
    }
  }

  // --------------------------------------------------------------------------
  // RULE 2: NEW / ADMINISTRATIVE CAPITAL CONFLICT
  // If the question asks for a new / administrative capital (e.g. "ibukota administratif baru", "ibukota baru")
  // and the candidate answer is the historic / traditional capital, reject or transform!
  // --------------------------------------------------------------------------
  if (/\b(?:administratif\s+baru|ibukota(?:\s+negara)?\s+baru|ibu\s*kota(?:\s+negara)?\s+baru|pindah\s+ke|ibu\s*kota\s+baru|penajam\s+paser\s+utara|nusantara)\b/i.test(qClean) && !/\b(?:sudah\s+adakah|apakah\s+sudah|resmi\s+menggantikan|sudah\s+resmi)\b/i.test(qClean)) {
    if (qClean.includes("mesir") && (ansClean === "kairo" || ansClean.includes("kairo"))) {
      return {
        isValid: true,
        transformedAnswer: "New Administrative Capital",
        detectedEntityType: "CAPITAL",
        originalAnswer: candidateAnswer,
        reason: "Transformed from traditional capital (Kairo) to New Administrative Capital for Egypt.",
      };
    }
    if (qClean.includes("indonesia") && (ansClean === "jakarta" || ansClean.includes("jakarta"))) {
      return {
        isValid: true,
        transformedAnswer: "IKN Nusantara (Ibu Kota Nusantara)",
        detectedEntityType: "CAPITAL",
        originalAnswer: candidateAnswer,
        reason: "Transformed from traditional capital (Jakarta) to IKN Nusantara for Indonesia.",
      };
    }
  }

  // --------------------------------------------------------------------------
  // RULE 3: COUNTRY ENTITY MISMATCH (e.g. Angel Falls vs Venezuela)
  // When question specifically asks for COUNTRY (di negara mana / negara apa),
  // candidate must NOT be a waterfall, mountain, city, or person.
  // If candidate is a known landmark, transform it to its country!
  // --------------------------------------------------------------------------
  if (requestedType === "COUNTRY") {
    // Check if candidate is a known landmark (word-bounded, never short substring inside landmark)
    for (const [landmark, info] of Object.entries(LANDMARK_CONTAINERS)) {
      const escapedLandmark = landmark.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const landmarkBoundary = new RegExp(`(?:^|[^a-z0-9])${escapedLandmark}(?:$|[^a-z0-9])`, "i");
      if (ansClean === landmark || landmarkBoundary.test(ansClean)) {
        return {
          isValid: true,
          transformedAnswer: info.country,
          detectedEntityType: "COUNTRY",
          originalAnswer: candidateAnswer,
          reason: `Resolved landmark "${candidateAnswer}" to containing country "${info.country}".`,
        };
      }
    }

    // Check if candidate is a landmark/natural feature by name without country transformation
    if (
      /\b(?:air\s+terjun|danau|sungai|gunung|pegunungan|candi|menara|gurun|selat|laut|samudra)\b/i.test(ansClean)
    ) {
      // Look inside the question to see if we can resolve the landmark
      for (const [landmark, info] of Object.entries(LANDMARK_CONTAINERS)) {
        if (qClean.includes(landmark)) {
          return {
            isValid: true,
            transformedAnswer: info.country,
            detectedEntityType: "COUNTRY",
            originalAnswer: candidateAnswer,
            reason: `Question landmark "${landmark}" resolved to country "${info.country}".`,
          };
        }
      }
      return {
        isValid: false,
        detectedEntityType: requestedType,
        originalAnswer: candidateAnswer,
        reason: `Entity mismatch: Expected COUNTRY, but candidate "${candidateAnswer}" is a geographic landmark.`,
      };
    }

    // Check if candidate is a known city/capital (excluding city-states like Singapura)
    const bareCountryAns = ansClean.replace(/^[a-h]\.\s*/i, "").replace(/\s*\([^)]*\)/g, "").trim();
    if (
      (KNOWN_WORLD_CAPITALS.has(bareCountryAns) && bareCountryAns !== "singapura" && bareCountryAns !== "monako" && bareCountryAns !== "vatikan" && bareCountryAns !== "luksemburg") ||
      Object.prototype.hasOwnProperty.call(CAPITAL_TO_PROVINCE, bareCountryAns)
    ) {
      return {
        isValid: false,
        detectedEntityType: requestedType,
        originalAnswer: candidateAnswer,
        reason: `Entity mismatch: Expected COUNTRY, but candidate "${candidateAnswer}" is a CITY.`,
      };
    }

    // Structured country name normalization (English -> Indonesian KBBI)
    if (COUNTRY_NORMALIZATIONS[ansClean]) {
      return {
        isValid: true,
        transformedAnswer: COUNTRY_NORMALIZATIONS[ansClean],
        detectedEntityType: "COUNTRY",
        originalAnswer: candidateAnswer,
        reason: `Normalized country name "${candidateAnswer}" to "${COUNTRY_NORMALIZATIONS[ansClean]}".`,
      };
    }
  }

  // --------------------------------------------------------------------------
  // RULE 3B: CHEMICAL ELEMENT & SUBSTANCE NORMALIZATION (IUPAC English -> KBBI)
  // --------------------------------------------------------------------------
  if (
    !/\b(?:bahasa\s+inggris(?:nya)?|in\s+english|english)\b/i.test(qClean) &&
    (qClean.includes("unsur") ||
      qClean.includes("senyawa") ||
      qClean.includes("rumus") ||
      qClean.includes("logam") ||
      qClean.includes("lambang") ||
      qClean.includes("simbol") ||
      qClean.includes("kimia") ||
      category === "KIMIA" ||
      category === "SAINS_DAN_TEKNOLOGI")
  ) {
    if (CHEMICAL_ELEMENT_NORMALIZATIONS[ansClean]) {
      return {
        isValid: true,
        transformedAnswer: CHEMICAL_ELEMENT_NORMALIZATIONS[ansClean],
        detectedEntityType: requestedType,
        originalAnswer: candidateAnswer,
        reason: `Normalized chemical element/compound "${candidateAnswer}" to "${CHEMICAL_ELEMENT_NORMALIZATIONS[ansClean]}".`,
      };
    }
  }

  // --------------------------------------------------------------------------
  // RULE 4: TEMPORAL LEADERSHIP & ELECTION DISAMBIGUATION
  // Prevent 1st historical leaders from hijacking modern elections (2024, 2025, etc.)
  // --------------------------------------------------------------------------
  const isModernTemporal =
    /\b(2024|2025|2026|pilpres\s+2024|pemilu\s+2024|november\s+2024|oktober\s+2024|ke-8|kedelapan|ke-47|keempat\s+puluh\s+tujuh|saat\s+ini|sekarang|kini|terbaru|terpilih)\b/i.test(qClean);

  const isHistoricalFirst =
    /\b(pertama|ke-1|ke\s+1|kesatu|awal|proklamasi|kemerdekaan\s+1945|bapak\s+bangsa|1789|1945)\b/i.test(qClean);

  const hasForeignScope =
    /\b(?:amerika|as|usa|inggris|britania|jepang|cina|china|tiongkok|jerman|prancis|perancis|korea|india|rusia|australia|malaysia|singapura|thailand|kanada|brasil|italia|spanyol)\b/i.test(qClean);
  const isDomesticIndonesianScope =
    !hasForeignScope || /\b(?:indonesia|ri|prabowo|merah\s+putih)\b/i.test(qClean);

  if (isModernTemporal && !isHistoricalFirst) {
    // Menteri Keuangan RI is resolved with dated term records in temporalEngine.ts
    // (never overwrite unconditionally here because cabinet reshuffles change incumbents).

    // Indonesia Cabinet
    if (
      isDomesticIndonesianScope &&
      qClean.includes("kabinet") &&
      !qClean.includes("menteri") &&
      !qClean.includes("menkeu") &&
      requestedType !== "PERSON"
    ) {
      if (qClean.includes("prabowo") || qClean.includes("2024")) {
        return {
          isValid: true,
          transformedAnswer: "Kabinet Merah Putih",
          detectedEntityType: "ORGANIZATION",
          originalAnswer: candidateAnswer,
          reason: "Question requested Cabinet for President Prabowo (2024–2029): Resolved to Kabinet Merah Putih.",
        };
      }
    }

    // Indonesia President
    if (
      (qClean.includes("presiden") || qClean.includes("pemimpin") || qClean.includes("pilpres")) &&
      (qClean.includes("indonesia") || qClean.includes("ri")) &&
      !qClean.includes("wakil") && !qClean.includes("wapres") && !qClean.includes("kabinet")
    ) {
      if (ansClean.includes("soekarno") || ansClean.includes("sukarno")) {
        return {
          isValid: true,
          transformedAnswer: "Prabowo Subianto",
          detectedEntityType: "PERSON",
          originalAnswer: candidateAnswer,
          reason: "Modern temporal context (2024/terpilih): Corrected from Soekarno to Prabowo Subianto.",
        };
      }
    }

    // Indonesia Vice President
    if (
      (qClean.includes("wakil presiden") || qClean.includes("wapres")) &&
      (qClean.includes("indonesia") || qClean.includes("ri"))
    ) {
      if (ansClean.includes("hatta") || ansClean.includes("soekarno")) {
        return {
          isValid: true,
          transformedAnswer: "Gibran Rakabuming Raka",
          detectedEntityType: "PERSON",
          originalAnswer: candidateAnswer,
          reason: "Modern temporal context (2024/terpilih): Corrected to Gibran Rakabuming Raka.",
        };
      }
    }

    // United States President
    if (
      (qClean.includes("presiden") || qClean.includes("president") || qClean.includes("pemilihan")) &&
      (qClean.includes("amerika") || qClean.includes("as") || qClean.includes("usa") || qClean.includes("united states"))
    ) {
      if (ansClean.includes("washington") || ansClean.includes("george washington")) {
        return {
          isValid: true,
          transformedAnswer: "Donald Trump",
          detectedEntityType: "PERSON",
          originalAnswer: candidateAnswer,
          reason: "Modern temporal context (2024 election/47th): Corrected from George Washington to Donald Trump.",
        };
      }
    }
  }

  // General institutional-role target guard (table-driven, skipped on negation/attribute queries)
  if (
    !/\b(bukan|kecuali|selain|tidak\s+termasuk|bukanlah)\b/i.test(qClean) &&
    !/\b(ketua|wakil\s+ketua|gubernur\s+bi|kapan|tahun\s+berapa|alamat|gedung|kantor|pasal|kepanjangan|singkatan)\b/i.test(qClean)
  ) {
    const roleGuards: Array<{
      domain: RegExp;
      role: RegExp;
      excludeRole?: RegExp;
      wrongAns: RegExp;
      rightAnsCheck: RegExp;
      canonical: string;
      reason: string;
    }> = [
      {
        domain: /\b(pemilu|pemilihan\s+umum)\b/i,
        role: /\b(kode\s+etik|dewan\s+kehormatan)\b/i,
        excludeRole: /\bsengketa\s+hasil\b/i,
        wrongAns: /\b(kpu|komisi\s+pemilihan\s+umum|bawaslu|badan\s+pengawas\s+pemilihan\s+umum)\b/i,
        rightAnsCheck: /\bdkpp\b|dewan\s+kehormatan/i,
        canonical: "Dewan Kehormatan Penyelenggara Pemilu (DKPP)",
        reason: "Target lembaga penegak kode etik pemilu adalah DKPP, bukan KPU/Bawaslu.",
      },
      {
        domain: /\b(pemilu|pemilihan\s+umum)\b/i,
        role: /\b(pengawas|mengawasi)\b/i,
        excludeRole: /\b(kode\s+etik|sengketa\s+hasil)\b/i,
        wrongAns: /\b(kpu|komisi\s+pemilihan\s+umum|dkpp)\b/i,
        rightAnsCheck: /\bbawaslu\b|badan\s+pengawas/i,
        canonical: "Badan Pengawas Pemilihan Umum (Bawaslu)",
        reason: "Target lembaga pengawas pemilu adalah Bawaslu, bukan KPU/DKPP.",
      },
      {
        domain: /\b(pemilu|pemilihan\s+umum)\b/i,
        role: /\b(penyelenggara|menyelenggarakan|pelaksana)\b/i,
        excludeRole: /\b(pengawas|mengawasi|kode\s+etik|dewan\s+kehormatan|sengketa\s+hasil)\b/i,
        wrongAns: /\b(bawaslu|badan\s+pengawas\s+pemilihan\s+umum|dkpp)\b/i,
        rightAnsCheck: /\bkpu\b|komisi\s+pemilihan\s+umum/i,
        canonical: "Komisi Pemilihan Umum (KPU)",
        reason: "Target lembaga penyelenggara pemilu adalah KPU, bukan Bawaslu/DKPP.",
      },
      {
        domain: /\b(keuangan\s+negara|apbn|pengelolaan\s+keuangan|tanggung\s+jawab\s+keuangan)\b/i,
        role: /\b(pemeriksa|memeriksa|mengaudit|audit)\b/i,
        excludeRole: /\b(internal|bpkp|inspektorat|menyusun|mengelola)\b/i,
        wrongAns: /\b(kemenkeu|kementerian\s+keuangan|bank\s+indonesia|\bbi\b|ojk|otoritas\s+jasa\s+keuangan)\b/i,
        rightAnsCheck: /\bbpk\b|badan\s+pemeriksa\s+keuangan/i,
        canonical: "Badan Pemeriksa Keuangan (BPK)",
        reason: "Target lembaga pemeriksa keuangan negara adalah BPK, bukan Kemenkeu/BI/OJK.",
      },
      {
        domain: /\b(jasa\s+keuangan|perbankan\s+dan\s+pasar\s+modal|sektor\s+jasa\s+keuangan)\b/i,
        role: /\b(pengawas|mengawasi|mengatur\s+dan\s+mengawasi)\b/i,
        excludeRole: /\b(penjamin\s+simpanan|kebijakan\s+moneter|mencetak\s+uang)\b/i,
        wrongAns: /\b(bank\s+indonesia|\blps\b|kemenkeu|bpk)\b/i,
        rightAnsCheck: /\bojk\b|otoritas\s+jasa\s+keuangan/i,
        canonical: "Otoritas Jasa Keuangan (OJK)",
        reason: "Target lembaga pengawas sektor jasa keuangan adalah OJK, bukan BI/LPS/BPK.",
      },
      {
        domain: /\b(simpanan\s+nasabah|simpanan\s+bank|dana\s+nasabah)\b/i,
        role: /\b(penjamin|menjamin)\b/i,
        wrongAns: /\b(ojk|otoritas\s+jasa\s+keuangan|bank\s+indonesia|\bbpk\b)\b/i,
        rightAnsCheck: /\blps\b|lembaga\s+penjamin\s+simpanan/i,
        canonical: "Lembaga Penjamin Simpanan (LPS)",
        reason: "Target lembaga penjamin simpanan nasabah adalah LPS, bukan OJK/BI.",
      },
      {
        domain: /\b(hakim|kehakiman|peradilan)\b/i,
        role: /\b(pengawas\s+perilaku\s+hakim|mengawasi\s+perilaku\s+hakim|kode\s+etik\s+hakim|menjaga\s+dan\s+menegakkan\s+kehormatan)\b/i,
        wrongAns: /\b(mahkamah\s+agung|\bma\b|mahkamah\s+konstitusi|\bmk\b)\b/i,
        rightAnsCheck: /\bky\b|komisi\s+yudisial/i,
        canonical: "Komisi Yudisial (KY)",
        reason: "Target lembaga pengawas perilaku dan kehormatan hakim adalah KY, bukan MA/MK.",
      },
      {
        domain: /\b(undang-?undang|uud|konstitusi|sengketa\s+hasil\s+pemilu|pembubaran\s+partai)\b/i,
        role: /\b(uji\s+materi|menguji\s+undang-?undang|memutus\s+perselisihan\s+hasil\s+pemilu|memutus\s+sengketa\s+hasil\s+pemilu|memutus\s+pembubaran\s+partai)\b/i,
        excludeRole: /\bdi\s+bawah\s+undang-?undang\b/i,
        wrongAns: /\b(mahkamah\s+agung|\bma\b|komisi\s+yudisial|\bky\b|\bkpu\b|\bbawaslu\b)\b/i,
        rightAnsCheck: /\bmk\b|mahkamah\s+konstitusi/i,
        canonical: "Mahkamah Konstitusi (MK)",
        reason: "Target lembaga penguji UU/pemutus sengketa hasil pemilu adalah MK, bukan MA/KY/KPU.",
      },
    ];
    for (const guard of roleGuards) {
      if (
        guard.domain.test(qClean) &&
        guard.role.test(qClean) &&
        !(guard.excludeRole && guard.excludeRole.test(qClean)) &&
        guard.wrongAns.test(ansClean) &&
        !guard.rightAnsCheck.test(ansClean)
      ) {
        return {
          isValid: true,
          transformedAnswer: guard.canonical,
          detectedEntityType: "ORGANIZATION",
          originalAnswer: candidateAnswer,
          reason: guard.reason,
        };
      }
    }
  }

  // --------------------------------------------------------------------------
  // RULE 5: MISSION VS VEHICLE (Chandrayaan-3 vs Vikram vs Pragyan)
  // If the question asks for mission / spacecraft, ensure mission name (Chandrayaan-3).
  // If lander/pendarat is explicitly asked, ensure Vikram. If rover, Pragyan.
  // --------------------------------------------------------------------------
  if (requestedType === "MISSION" || requestedType === "VEHICLE") {
    if (qClean.includes("india") && (qClean.includes("kutub selatan") || qClean.includes("2023") || qClean.includes("bulan"))) {
      const asksLander = /\b(?:lander|pendarat|modul\s+pendarat)\b/i.test(qClean);
      const asksRover = /\b(?:rover|penjelajah|robot)\b/i.test(qClean);
      if (!asksLander && !asksRover) {
        if (ansClean === "vikram" || ansClean.includes("vikram") || ansClean === "pragyan") {
          return {
            isValid: true,
            transformedAnswer: "Chandrayaan-3",
            detectedEntityType: requestedType,
            originalAnswer: candidateAnswer,
            reason: "Transformed lander/rover module name to spacecraft mission name (Chandrayaan-3).",
          };
        }
      } else if (asksLander) {
        if (ansClean.includes("chandrayaan") && !ansClean.includes("vikram")) {
          return {
            isValid: true,
            transformedAnswer: "Vikram",
            detectedEntityType: "VEHICLE",
            originalAnswer: candidateAnswer,
            reason: "Transformed mission name to lander module name (Vikram).",
          };
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // RULE 6: ACRONYM vs EXPANSION ALIGNMENT
  // --------------------------------------------------------------------------
  if (
    requestedType === "ABBREVIATION" ||
    (qClean.includes("disebut") && (qClean.includes("metode") || qClean.includes("teknologi") || qClean.includes("reaktor")))
  ) {
    for (const [key, map] of Object.entries(ACRONYM_MAPPINGS)) {
      if (ansClean === map.fullName.toLowerCase() || ansClean.includes(map.fullName.toLowerCase())) {
        return {
          isValid: true,
          transformedAnswer: map.acronym,
          detectedEntityType: "ABBREVIATION",
          originalAnswer: candidateAnswer,
          reason: `Mapped full expansion "${candidateAnswer}" to requested acronym "${map.acronym}".`,
        };
      }
    }
  } else if (requestedType === "EXPANSION") {
    for (const [key, map] of Object.entries(ACRONYM_MAPPINGS)) {
      if (ansClean === map.acronym.toLowerCase() || ansClean === key) {
        return {
          isValid: true,
          transformedAnswer: map.fullName,
          detectedEntityType: "EXPANSION",
          originalAnswer: candidateAnswer,
          reason: `Mapped acronym "${candidateAnswer}" to requested expansion "${map.fullName}".`,
        };
      }
    }
  }

  // --------------------------------------------------------------------------
  // RULE 7: PERSON TYPE SANITY CHECK
  // If question asks for PERSON, candidate must not be a number, boolean, or country
  // --------------------------------------------------------------------------
  if (requestedType === "PERSON") {
    if (/^\d+$/.test(ansClean) || /^(?:benar|salah|ya|tidak)$/i.test(ansClean)) {
      return {
        isValid: false,
        detectedEntityType: requestedType,
        originalAnswer: candidateAnswer,
        reason: `Entity mismatch: Expected PERSON, but candidate is "${candidateAnswer}".`,
      };
    }
    // A known city/country/continent/currency/language can never answer a
    // person target (live evidence 2026-12-14: president question answered
    // with the capital city name). "Tidak ada (...)" premise answers pass.
    const NON_PERSON_ANSWERS = new Set([
      'tokyo', 'jakarta', 'paris', 'london', 'berlin', 'roma', 'madrid',
      'amsterdam', 'ottawa', 'canberra', 'moskow', 'kairo', 'beijing',
      'seoul', 'bangkok', 'hanoi', 'manila', 'kuala lumpur', 'singapura',
      'new delhi', 'brasilia', 'washington d.c.', 'washington', 'lima',
      'bogota', 'santiago', 'buenos aires', 'mexico city', 'ankara',
      'athena', 'bern', 'wina', 'stockholm', 'oslo', 'kopenhagen',
      'jepang', 'indonesia', 'prancis', 'inggris', 'jerman', 'italia',
      'spanyol', 'belanda', 'kanada', 'australia', 'rusia', 'mesir',
      'india', 'brasil', 'brazil', 'amerika serikat', 'tiongkok', 'china',
      'korea selatan', 'thailand', 'malaysia', 'vietnam', 'filipina',
      'asia', 'afrika', 'eropa', 'amerika utara', 'amerika selatan',
      'oseania', 'antartika', 'euro', 'rupiah', 'yen', 'dolar as',
      'bahasa indonesia', 'bahasa inggris', 'bahasa jepang',
      'bahasa portugis', 'bahasa spanyol', 'bahasa prancis',
    ]);
    if (NON_PERSON_ANSWERS.has(ansClean)) {
      return {
        isValid: false,
        detectedEntityType: requestedType,
        originalAnswer: candidateAnswer,
        reason: `Entity mismatch: Expected PERSON, but candidate "${candidateAnswer}" is a place/currency/language.`,
      };
    }
  }

  return {
    isValid: true,
    detectedEntityType: requestedType,
    originalAnswer: candidateAnswer,
  };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
