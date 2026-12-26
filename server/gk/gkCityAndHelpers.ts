import type { MathResult } from "../localMath";
import { isWhApakahQuery, asksForOrganelle } from "../quizUtils";
import { COUNTRY_OFFICIAL_LANGUAGE, detectRequestedEntityType } from "../entityValidator";
import {
  PROVINSI_IBUKOTA,
  NEGARA_INFO,
  formatOptionAnswer,
} from "./gkTables";

// ============================================================================
// CITY -> REGION (provinsi/wilayah/negara bagian) BANK (v1.2.8)
// Follow-up chains ask "Kota itu berada di provinsi/wilayah apa?" after a
// capital answer. Only banked cities answer; unknown cities escalate.
// Indonesian provincial capitals are derived from PROVINSI_IBUKOTA so the
// bank stays in sync with the province table.
// ============================================================================
export const CITY_REGION_BANK: Record<string, string> = {
  "buenos aires": "Kota Otonom Buenos Aires (CABA)",
  "santiago": "Wilayah Metropolitan Santiago",
  "lima": "Provinsi Lima",
  "bogota": "Distrik Ibu Kota Bogota",
  "quito": "Provinsi Pichincha",
  "asuncion": "Distrik Ibu Kota Asuncion",
  "caracas": "Distrik Ibu Kota Caracas",
  "brasilia": "Distrik Federal Brasilia",
  "mexico city": "Kota Meksiko (CDMX)",
  "ottawa": "Ontario",
  "toronto": "Ontario",
  "vancouver": "British Columbia",
  "montreal": "Quebec",
  "canberra": "Australian Capital Territory (ACT)",
  "sydney": "New South Wales",
  "melbourne": "Victoria",
  "perth": "Australia Barat",
  "brisbane": "Queensland",
  "washington d.c.": "District of Columbia",
  "new york": "Negara Bagian New York",
  "los angeles": "California",
  "chicago": "Illinois",
  "houston": "Texas",
  "tokyo": "Prefektur Tokyo",
  "osaka": "Prefektur Osaka",
  "kyoto": "Prefektur Kyoto",
  "seoul": "Wilayah Ibu Kota Seoul",
  "beijing": "Kota Madya Beijing",
  "shanghai": "Kota Madya Shanghai",
  "new delhi": "Wilayah Ibu Kota Nasional Delhi",
  "mumbai": "Maharashtra",
  "bangkok": "Wilayah Metropolitan Bangkok",
  "kuala lumpur": "Wilayah Persekutuan Kuala Lumpur",
  "manila": "Metro Manila",
  "hanoi": "Kota Madya Hanoi",
  "jakarta": "DKI Jakarta",
  "surabaya": "Jawa Timur",
  "bandung": "Jawa Barat",
  "medan": "Sumatera Utara",
  "semarang": "Jawa Tengah",
  "makassar": "Sulawesi Selatan",
  "palembang": "Sumatera Selatan",
  "yogyakarta": "DI Yogyakarta",
  "denpasar": "Bali",
  "balikpapan": "Kalimantan Timur",
  "pontianak": "Kalimantan Barat",
  "banjarmasin": "Kalimantan Selatan",
  "manado": "Sulawesi Utara",
  "jayapura": "Papua",
  "london": "Inggris (England)",
  "paris": "Ile-de-France",
  "berlin": "Negara Bagian Berlin",
  "munchen": "Bayern (Bavaria)",
  "roma": "Lazio",
  "madrid": "Komunitas Madrid",
  "barcelona": "Catalunya",
  "amsterdam": "Holland Utara",
  "moskow": "Oblast Moskow",
  "kairo": "Kegubernuran Kairo",
  "nairobi": "County Nairobi",
  "johannesburg": "Gauteng",
  "cape town": "Western Cape",
  "pretoria": "Gauteng",
  // Capitals under department/province systems (general knowledge bank).
  "sucre": "Chuquisaca",
  "la paz": "La Paz",
  "montevideo": "Montevideo",
  "tegucigalpa": "Francisco Morazan",
  "managua": "Managua",
  "guatemala city": "Guatemala",
  "kota guatemala": "Guatemala",
  "san salvador": "San Salvador",
  "san jose": "San Jose",
  "panama city": "Panama",
  "kota panama": "Panama",
  "santo domingo": "Distrito Nacional",
  "port-au-prince": "Ouest",
  "kingston": "Paroki Kingston",
  "havana": "Havana",
  "addis ababa": "Addis Ababa",
  "accra": "Greater Accra",
  "luanda": "Luanda",
  "maputo": "Kota Maputo",
  "lusaka": "Lusaka",
  "harare": "Harare",
  "windhoek": "Khomas",
  "gaborone": "South-East",
  "antananarivo": "Analamanga",
  "kampala": "Kampala",
  "kigali": "Kota Kigali",
  "dakar": "Dakar",
  "khartoum": "Khartoum",
  "kabul": "Kabul",
  "colombo": "Provinsi Barat",
  "male": "Male",
  "thimphu": "Distrik Thimphu",
  "pyongyang": "Pyongyang",
  "dili": "Dili",
  "suva": "Divisi Tengah",
  "port moresby": "Distrik Ibu Kota Nasional",
  "riyadh": "Provinsi Riyadh",
  "abu dhabi": "Abu Dhabi",
  "manama": "Kegubernuran Ibu Kota",
  "sanaa": "Sanaa",
  "astana": "Astana",
  "tashkent": "Tashkent",
  "bratislava": "Region Bratislava",
  "ljubljana": "Slovenia Tengah",
  "zagreb": "Kota Zagreb",
  "belgrade": "Kota Beograd",
  "sarajevo": "Kanton Sarajevo",
  "skopje": "Skopje",
  "tirana": "Tirana",
  "sofia": "Kota Sofia",
  "bucharest": "Bukares",
  "minsk": "Kota Minsk",
  "vilnius": "Vilnius",
  "riga": "Riga",
  "tallinn": "Harju",
  "dublin": "County Dublin",
  // African administrative regions (wilayah/region system) + more capitals.
  "dodoma": "Wilayah Dodoma",
  "arusha": "Wilayah Arusha",
  "mwanza": "Wilayah Mwanza",
  "dar es salaam": "Wilayah Dar es Salaam",
  "mbeya": "Wilayah Mbeya",
  "mombasa": "County Mombasa",
  "kisumu": "County Kisumu",
  "lagos": "Negara Bagian Lagos",
  "abuja": "Wilayah Ibu Kota Federal",
  "alexandria": "Kegubernuran Aleksandria",
  "aleksandria": "Kegubernuran Aleksandria",
  "rabat": "Rabat-Sale-Kenitra",
  "casablanca": "Casablanca-Settat",
  "tunis": "Kegubernuran Tunis",
  "aljir": "Provinsi Aljir",
  "tripoli": "Distrik Tripoli",
  "warsawa": "Mazovia",
  "stockholm": "County Stockholm",
  "oslo": "Oslo",
  "helsinki": "Uusimaa",
  "kopenhagen": "Region Ibu Kota",
  "praha": "Praha",
  "budapest": "Budapest",
  "wina": "Wina",
  "brussel": "Region Ibu Kota Brussel",
  "lisbon": "Region Lisbon",
  "lisboa": "Region Lisbon",
  "athena": "Attica",
  "ankara": "Provinsi Ankara",
  "kyiv": "Kota Kyiv",
  "islamabad": "Wilayah Ibu Kota Islamabad",
  "dhaka": "Divisi Dhaka",
  "kathmandu": "Provinsi Bagmati",
  "teheran": "Provinsi Teheran",
  "baghdad": "Kegubernuran Baghdad",
  "doha": "Kotamadya Doha",
  "kuwait city": "Kegubernuran Al Asimah",
  "wellington": "Region Wellington",
  "auckland": "Region Auckland",
  "valletta": "Region Selatan",
};
for (const [prov, capital] of Object.entries(PROVINSI_IBUKOTA)) {
  const key = capital.toLowerCase().replace(/\s*\([^)]*\)/g, "").trim();
  if (key && !CITY_REGION_BANK[key]) {
    CITY_REGION_BANK[key] = prov.replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

export function solveCityRegion(text: string): MathResult | null {
  if (!text || typeof text !== "string") return null;
  const clean = text.toLowerCase().trim().replace(/\(objek:[^)]*\)/gi, "").trim();
  // Structural shape only: "<city> (berada|terletak) di (provinsi|wilayah|
  // negara bagian|prefektur|distrik|county|oblast) apa" and variants.
  const regionTarget = "(?:departemen|provinsi|wilayah|negara\\s+bagian|prefektur|distrik|county|oblast|kegubernuran|komunitas|daerah|region|kanton|paroki|divisi)";
  const asksRegion =
    new RegExp(`\\b${regionTarget}\\s+(?:apa|mana|manakah|apakah)\\b`).test(clean) ||
    new RegExp(`\\b${regionTarget}\\s+tempat\\b`).test(clean) ||
    new RegExp(`\\b${regionTarget}\\s+apa\\s+yang\\s+(?:menaungi|meliputi|mencakup|menjadi\\s+tempat)\\b`).test(clean);
  if (!asksRegion) return null;
  if (/\b(?:ibu\s*kota|negara\s+apa|benua\s+apa|pulau\s+apa)\b/.test(clean)) return null;
  if (/\b(?:bahasa|mata\s+uang)\b/.test(clean)) return null; // language/currency target, not region
  const cities = Object.keys(CITY_REGION_BANK).sort((a, b) => b.length - a.length);
  for (const city of cities) {
    const re = new RegExp(`\\b${city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
    if (re.test(clean)) {
      const display = city.replace(/\b\w/g, (c) => c.toUpperCase());
      return {
        answer: CITY_REGION_BANK[city],
        category: "GEOGRAFI",
        confidence: 1,
        explanation: `${display} berada di ${CITY_REGION_BANK[city]}.`,
        engine: "LOCAL",
        latencyMs: 0,
      };
    }
  }
  return null; // unknown city -> escalate, never guess
}


// ============================================================================
// ROUND-14 GENERAL SOLVERS
// Class-target gates: the qualifier in the question decides the candidate
// class. Unknown/ambiguous qualifiers escalate (return "ESCALATE" where a
// later generic default would otherwise false-positive).
// ============================================================================

export const CAPITAL_ALIASES: Record<string, string> = {
  lisboa: "portugal", warsaw: "polandia", washington: "amerika serikat",
  "washington dc": "amerika serikat", kiev: "ukraina", peking: "tiongkok",
  saigon: "vietnam", rangoon: "myanmar", bombay: "india",
  belgrade: "serbia", bucharest: "rumania", prague: "ceko",
  vienna: "austria", rome: "italia", athens: "yunani",
  moscow: "rusia", cairo: "mesir", brussels: "belgia",
  copenhagen: "denmark", seoul: "korea selatan",
};

/** Capital -> country -> language/currency/country/continent multi-hop (general bank). */
export function solveCapitalMultiHop(clean: string, options?: Record<string, string>): MathResult | null {
  const reqType = detectRequestedEntityType(clean);
  const asksLanguage =
    reqType === "LANGUAGE" ||
    ((/\bberbahasa\s+(?:resmi|nasional)\b/.test(clean) ||
      /\bbahasa\s+(?:resmi|nasional)(?:nya)?\b/.test(clean) ||
      /\bbahasa\s+apa\s+yang\s+(?:resmi\s+)?(?:digunakan|dipakai)\b/.test(clean) ||
      /\bbahasa\s+yang\s+(?:resmi\s+)?(?:digunakan|dipakai)\s+di\s+negara\b/.test(clean)) &&
      !/\bbahasa\s+(?:daerah|isyarat|pemrograman)\b/.test(clean) &&
      !clean.includes("pbb"));
  const asksCurrency =
    reqType === "CURRENCY" ||
    /\b(?:ber)?mata\s+uang(?:nya)?\b/.test(clean) ||
    /\buang\s+resmi(?:nya)?\b/.test(clean);
  const asksCountryFromCapital =
    reqType === "COUNTRY" &&
    /\b(?:ibu\s*kota|ibukota|beribu\s*kota|beribukota)\b/.test(clean) &&
    !/\bprovinsi\b/.test(clean);
  const asksContinent =
    reqType === "CONTINENT" &&
    /\b(?:ibu\s*kota|ibukota|beribu\s*kota|beribukota|negara)\b/.test(clean);

  if (!asksLanguage && !asksCurrency && !asksCountryFromCapital && !asksContinent) return null;

  // Resolve the country: capital identifier first ("beribu kota Warsawa"),
  // then a directly named country ("bahasa resmi Polandia").
  let countryKey: string | null = null;
  const capitals = Object.entries(NEGARA_INFO)
    .filter(([key]) => key !== "slowakia") // prefer "slovakia" canonical display
    .map(([key, info]) => ({ key, capital: info.ibukota.toLowerCase().replace(/\s*\([^)]*\)/g, "").trim() }))
    .sort((a, b) => b.capital.length - a.capital.length);
  for (const { key, capital } of capitals) {
    if (capital && new RegExp(`\\b${capital.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(clean)) {
      countryKey = key;
      break;
    }
  }
  if (!countryKey) {
    for (const [alias, key] of Object.entries(CAPITAL_ALIASES)) {
      if (new RegExp(`\\b${alias}\\b`).test(clean)) { countryKey = key; break; }
    }
  }
  if (!countryKey && !asksCountryFromCapital) {
    const countries = Object.keys(NEGARA_INFO).sort((a, b) => b.length - a.length);
    for (const key of countries) {
      if (new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(clean)) {
        countryKey = key;
        break;
      }
    }
  }
  if (!countryKey) return null; // unknown capital/country -> escalate
  const display = countryKey.replace(/\b\w/g, (c) => c.toUpperCase());
  if (asksLanguage) {
    const language = COUNTRY_OFFICIAL_LANGUAGE[countryKey];
    if (!language) return null;
    return formatOptionAnswer(language, `Bahasa resmi ${display} adalah ${language}.`, "GEOGRAFI", options);
  }
  if (asksCurrency) {
    const currency = NEGARA_INFO[countryKey]?.mataUang;
    if (!currency) return null;
    return formatOptionAnswer(currency, `Mata uang ${display} adalah ${currency}.`, "GEOGRAFI", options);
  }
  if (asksContinent) {
    const benua = NEGARA_INFO[countryKey]?.benua?.[0];
    if (!benua) return null;
    const benuaDisplay = benua.replace(/\b\w/g, (c) => c.toUpperCase());
    return formatOptionAnswer(benuaDisplay, `${display} terletak di Benua ${benuaDisplay}.`, "GEOGRAFI", options);
  }
  return formatOptionAnswer(display, `Ibu kota ${display} adalah ${NEGARA_INFO[countryKey].ibukota}.`, "GEOGRAFI", options);
}

/**
 * Animal superlative with class filter. Returns a result for known
 * classes, "ESCALATE" for animal-superlative questions whose class or
 * scope is unknown/ambiguous (so no generic default can hijack them),
 * and null when the question is not an animal superlative at all.
 */
export function solveAnimalSuperlative(clean: string, options?: Record<string, string>): MathResult | "ESCALATE" | null {
  if (!/\b(?:terbesar|paling\s+besar)\b/.test(clean)) return null;
  const classToken =
    /\b(?:hewan|binatang|satwa|makhluk\s+hidup|mamalia|burung|ikan|reptil|kadal|biawak|amfibi|serangga|primata|karnivora|herbivora|omnivora|marsupial|marsupialia|berkantung|berkantong|invertebrata|ular|penyu|kura-kura)\b/;
  if (!classToken.test(clean)) return null;
  if (/\b(?:bukan|kecuali|selain|tidak\s+termasuk)\b/.test(clean)) return null; // negation MCQ solvers
  if (/\b(?:kedua|ketiga|keempat|kelima|ke-?[2-9])\b/.test(clean)) return "ESCALATE";
  // Regional scope changes the answer (kasuari in Indonesia, not unta):
  // escalate rather than serve the world record.
  if (/\b(?:indonesia|asia|afrika|eropa|amerika|australia|oseania|antartika|kalimantan|jawa|sumatera|sumatra|sulawesi|papua|bali|provinsi|pulau|negara)\b/.test(clean)) {
    return "ESCALATE";
  }
  // Unknown qualifier words (nokturnal, berkaki empat, ...) mean the
  // class is narrower than the bank: escalate, never default.
  const STOP = new Set([
    "apa", "apakah", "manakah", "mana", "sebutkan", "nama", "namanya", "adalah",
    "yang", "di", "ke", "dari", "dunia", "bumi", "saat", "ini", "pernah",
    "hidup", "masih", "kini", "sekarang", "hingga", "sampai", "tetap", "ada",
    "tercatat", "diketahui", "eksis", "terbesar", "paling", "besar", "hewan", "binatang", "satwa",
    "makhluk", "mamalia", "burung", "ikan", "reptil", "kadal", "biawak",
    "amfibi", "serangga", "primata", "karnivora", "herbivora", "omnivora",
    "marsupial", "marsupialia", "berkantung", "berkantong", "invertebrata",
    "ular", "penyu", "kura", "darat", "laut", "lautan", "air", "tawar",
    "terbang", "tanpa", "tulang", "belakang", "pemakan", "daging",
    "tumbuhan", "tanaman", "segala", "jenis", "kelompok", "golongan",
  ]);
  const leftover = clean
    .replace(/[?!.,:;()]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w));
  if (leftover.length > 0) return "ESCALATE";
  // "yang pernah hidup" / extinct scope: the all-time record inside a
  // narrow class is often an extinct species (berkantung -> Diprotodon),
  // not the living champion. Escalate narrow classes; the generic
  // hewan/mamalia all-time record stays Paus Biru.
  if (/\b(?:pernah|punah|prasejarah|fosil)\b/.test(clean) &&
      /\b(?:berkantung|berkantong|marsupial|marsupialia|primata|karnivora|herbivora|amfibi|reptil|kadal|biawak|burung|ikan|invertebrata|penyu|kura-kura)\b/.test(clean)) {
    return "ESCALATE";
  }

  const ans = (answer: string, explanation: string) =>
    formatOptionAnswer(answer, explanation, "BIOLOGI", options);
  const darat = /\bdarat\b/.test(clean);
  const laut = /\b(?:laut|lautan)\b/.test(clean);

  if (/\b(?:berkantung|berkantong|marsupial|marsupialia)\b/.test(clean)) {
    if (laut) return "ESCALATE";
    return ans("Kanguru Merah (Macropus rufus)", "Hewan berkantung (marsupial) terbesar di dunia adalah Kanguru Merah.");
  }
  if (/\bprimata\b/.test(clean)) {
    return ans("Gorila", "Primata terbesar di dunia adalah Gorila.");
  }
  if (/\bkarnivora\b/.test(clean) || /\bpemakan\s+daging\b/.test(clean)) {
    if (!darat) return "ESCALATE"; // orca vs land carnivore ambiguity
    return ans("Beruang Kutub", "Karnivora darat terbesar di dunia adalah Beruang Kutub.");
  }
  if (/\bherbivora\b/.test(clean) || /\bpemakan\s+(?:tumbuhan|tanaman)\b/.test(clean)) {
    if (laut) return "ESCALATE";
    return ans("Gajah Afrika (Loxodonta africana)", "Herbivora darat terbesar di dunia adalah Gajah Afrika.");
  }
  if (/\bomnivora\b/.test(clean)) return "ESCALATE";
  if (/\bamfibi\b/.test(clean)) {
    return ans("Salamander Raksasa Tiongkok", "Amfibi terbesar di dunia adalah Salamander Raksasa Tiongkok.");
  }
  if (/\bserangga\b/.test(clean) || /\bular\b/.test(clean)) return "ESCALATE";
  if (/\bpenyu\b/.test(clean)) {
    return ans("Penyu Belimbing", "Penyu terbesar di dunia adalah Penyu Belimbing.");
  }
  if (/\bkura-kura\b/.test(clean)) {
    return ans("Kura-kura Galapagos", "Kura-kura terbesar di dunia adalah Kura-kura Galapagos.");
  }
  if (/\b(?:kadal|biawak)\b/.test(clean)) {
    return ans("Komodo (Varanus komodoensis)", "Kadal/biawak terbesar di dunia adalah Komodo.");
  }
  if (/\breptil\b/.test(clean)) {
    if (darat) return "ESCALATE";
    return ans("Buaya Muara (Crocodylus porosus)", "Reptil terbesar di dunia adalah Buaya Muara.");
  }
  if (/\bburung\b/.test(clean)) {
    if (/\bterbang\b/.test(clean)) return "ESCALATE";
    return ans("Burung Unta (Struthio camelus)", "Burung terbesar di dunia adalah Burung Unta.");
  }
  if (/\bikan\b/.test(clean)) {
    if (/\bair\s+tawar\b/.test(clean)) return "ESCALATE";
    return ans("Hiu Paus (Rhincodon typus)", "Ikan terbesar di dunia adalah Hiu Paus.");
  }
  if (/\binvertebrata\b/.test(clean) || /\btanpa\s+tulang\s+belakang\b/.test(clean)) {
    return ans("Cumi-Cumi Kolosal", "Invertebrata terbesar di dunia adalah Cumi-Cumi Kolosal.");
  }
  if (/\bmamalia\b/.test(clean)) {
    if (darat) return ans("Gajah Afrika (Loxodonta africana)", "Mamalia darat terbesar di dunia adalah Gajah Afrika.");
    return ans("Paus Biru (Balaenoptera musculus)", "Mamalia terbesar di dunia adalah Paus Biru.");
  }
  // hewan / binatang / satwa / makhluk hidup without a narrower class
  if (darat) return ans("Gajah Afrika (Loxodonta africana)", "Hewan darat terbesar di dunia adalah Gajah Afrika.");
  return ans("Paus Biru (Balaenoptera musculus)", "Hewan terbesar di dunia adalah Paus Biru.");
}

/** Highest peak per continent (all continents, gunung/puncak phrasings). */
export function solveContinentPeak(clean: string, options?: Record<string, string>): MathResult | "ESCALATE" | null {
  if (!/\b(?:gunung|puncak)\b/.test(clean)) return null;
  if (!/\b(?:tertinggi|paling\s+tinggi)\b/.test(clean)) return null;
  const scope =
    /\bbenua\s+(amerika\s+utara|amerika\s+selatan|asia|afrika|eropa|oseania|antark?tika|australia)\b/.exec(clean)?.[1] ||
    /\bdi\s+(amerika\s+utara|amerika\s+selatan|asia|afrika|eropa|oseania|antark?tika)\b/.exec(clean)?.[1] ||
    null;
  if (!scope) return null;
  if (scope === "asia" && /\basia\s+(?:tenggara|selatan|timur|barat|tengah)\b/.test(clean)) return "ESCALATE";
  // Country-target and narrower-scope forms belong to other solvers.
  if (/\bnegara\s+(?:apa|mana|manakah)\b/.test(clean)) return null;
  if (/\b(?:kedua|ketiga|keempat|kelima|ke-?[2-9]|berapi|aktif|selain|setelah)\b/.test(clean)) {
    return "ESCALATE";
  }
  const PEAKS: Record<string, [string, string]> = {
    "amerika utara": ["Gunung Denali (Mount McKinley)", "Puncak tertinggi di Benua Amerika Utara adalah Gunung Denali di Alaska (6.190 mdpl)."],
    "amerika selatan": ["Gunung Aconcagua", "Puncak tertinggi di Benua Amerika Selatan adalah Gunung Aconcagua di Argentina (6.961 mdpl)."],
    "afrika": ["Gunung Kilimanjaro", "Puncak tertinggi di Benua Afrika adalah Gunung Kilimanjaro di Tanzania (5.895 mdpl)."],
    "eropa": ["Gunung Elbrus", "Puncak tertinggi di Benua Eropa adalah Gunung Elbrus di Rusia (5.642 mdpl)."],
    "asia": ["Gunung Everest (8.848 mdpl)", "Puncak tertinggi di Benua Asia adalah Gunung Everest (8.848 mdpl)."],
    "australia": ["Gunung Kosciuszko", "Puncak tertinggi di Benua Australia adalah Gunung Kosciuszko (2.228 mdpl)."],
    "oseania": ["Puncak Jaya (Carstensz Pyramid)", "Puncak tertinggi di Oseania adalah Puncak Jaya di Papua (4.884 mdpl)."],
    "antarktika": ["Gunung Vinson (Vinson Massif)", "Puncak tertinggi di Benua Antarktika adalah Gunung Vinson (4.892 mdpl)."],
  };
  const hit = PEAKS[scope === "antartika" ? "antarktika" : scope];
  if (!hit) return "ESCALATE";
  return formatOptionAnswer(hit[0], hit[1], "GEOGRAFI", options);
}

export const SI_DERIVED_UNITS: Record<string, [string, string]> = {
  "tekanan": ["Pascal", "Pa"], "gaya": ["Newton", "N"],
  "energi": ["Joule", "J"], "usaha": ["Joule", "J"],
  "daya": ["Watt", "W"], "frekuensi": ["Hertz", "Hz"],
  "muatan listrik": ["Coulomb", "C"], "tegangan listrik": ["Volt", "V"],
  "beda potensial": ["Volt", "V"], "hambatan listrik": ["Ohm", "Ω"],
  "resistansi": ["Ohm", "Ω"], "kapasitansi": ["Farad", "F"],
  "fluks magnet": ["Weber", "Wb"], "induktansi": ["Henry", "H"],
  "iluminansi": ["Lux", "lx"], "panjang": ["meter", "m"],
  "massa": ["kilogram", "kg"], "waktu": ["sekon (detik)", "s"],
  "suhu": ["Kelvin", "K"], "kuat arus": ["ampere", "A"],
  "arus listrik": ["ampere", "A"], "intensitas cahaya": ["candela", "cd"],
  "jumlah zat": ["mol", "mol"],
};

export function solveSiUnit(clean: string, options?: Record<string, string>): MathResult | null {
  if (/\b(?:alat\s+ukur|dimensi|rumus|darah)\b/.test(clean)) return null;
  const asksUnit =
    /\bsatuan(?:nya)?\b/.test(clean) &&
    (/\b(?:si|internasional)\b/.test(clean) ||
      /\bsatuan(?:nya)?\s+(?:adalah|apa)\b/.test(clean) ||
      /\bsatuan\s+(?:si\s+|internasional\s+)?(?:untuk\s+)?[a-z]/.test(clean));
  if (!asksUnit) return null;
  const keys = Object.keys(SI_DERIVED_UNITS).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (new RegExp(`\\b${key}\\b`).test(clean)) {
      const [unit, symbol] = SI_DERIVED_UNITS[key];
      return formatOptionAnswer(
        `${unit} (${symbol})`,
        `Satuan Internasional (SI) untuk besaran ${key} adalah ${unit} (simbol: ${symbol}).`,
        "FISIKA",
        options
      );
    }
  }
  return null;
}

export function solveAnatomyAndDiet(clean: string, options?: Record<string, string>): MathResult | null {
  const ans = (answer: string, explanation: string) =>
    formatOptionAnswer(answer, explanation, "BIOLOGI", options);
  if (/\btulang\b/.test(clean) && /\b(?:terpanjang|paling\s+panjang)\b/.test(clean)) {
    if (/\b(?:burung|ikan|hewan|gajah|paus)\b/.test(clean)) return null;
    return ans("Tulang Paha (Femur)", "Tulang terpanjang di tubuh manusia adalah tulang paha (femur).");
  }
  if (/\btulang\b/.test(clean) && /\b(?:terkecil|paling\s+kecil)\b/.test(clean)) {
    if (/\b(?:burung|ikan|hewan)\b/.test(clean)) return null;
    return ans("Tulang Sanggurdi (Stapes)", "Tulang terkecil di tubuh manusia adalah tulang sanggurdi (stapes) di telinga tengah.");
  }
  if (/\borgan\s+pendengaran\b/.test(clean) || /\borgan\s+(?:yang\s+)?(?:berfungsi\s+)?(?:untuk\s+)?mendengar\b/.test(clean)) {
    return ans("Telinga", "Organ pendengaran manusia adalah telinga.");
  }
  if (/\btelinga\b/.test(clean) && /\b(?:menangkap|menerima)\s+getaran\b/.test(clean)) {
    return ans("Gendang Telinga (Membran Timpani)", "Bagian telinga yang menangkap getaran suara adalah gendang telinga (membran timpani).");
  }
  if (/\bpemakan\s+(?:tumbuhan|tanaman|daun)\b/.test(clean) && /\bdisebut\b/.test(clean)) {
    return ans("Herbivora", "Hewan pemakan tumbuhan disebut herbivora.");
  }
  if (/\bpemakan\s+daging\b/.test(clean) && /\bdisebut\b/.test(clean)) {
    return ans("Karnivora", "Hewan pemakan daging disebut karnivora.");
  }
  if (/\bpemakan\s+segala\b/.test(clean) && /\bdisebut\b/.test(clean)) {
    return ans("Omnivora", "Hewan pemakan segala disebut omnivora.");
  }
  if (/\bherbivora\b/.test(clean) && /\b(?:memakan|makan)\s+apa\b/.test(clean)) {
    return ans("Tumbuhan", "Hewan herbivora memakan tumbuhan.");
  }
  if (/\bkarnivora\b/.test(clean) && /\b(?:memakan|makan)\s+apa\b/.test(clean)) {
    return ans("Daging", "Hewan karnivora memakan daging.");
  }
  if (/\bomnivora\b/.test(clean) && /\b(?:memakan|makan)\s+apa\b/.test(clean)) {
    return ans("Tumbuhan dan daging", "Hewan omnivora memakan tumbuhan dan daging.");
  }
  return null;
}

export const NOVEL_AUTHORS: Record<string, string> = {
  "salah asuhan": "Abdul Muis", "siti nurbaya": "Marah Rusli",
  "layar terkembang": "Sutan Takdir Alisjahbana",
  "tenggelamnya kapal van der wijck": "Hamka",
  "di bawah lindungan ka'bah": "Hamka",
  "bumi manusia": "Pramoedya Ananta Toer", "atheis": "Achdiat Karta Mihardja",
  "belenggu": "Armijn Pane", "robohnya surau kami": "A.A. Navis",
  "azab dan sengsara": "Merari Siregar", "max havelaar": "Multatuli",
  "sengsara membawa nikmat": "Tulis Sutan Sati",
  "harimau harimau": "Mochtar Lubis", "jalan tak ada ujung": "Mochtar Lubis",
  "burung-burung manyar": "Y.B. Mangunwijaya",
  "ronggeng dukuh paruk": "Ahmad Tohari", "laskar pelangi": "Andrea Hirata",
  "negeri 5 menara": "Ahmad Fuadi",
  "ayat-ayat cinta": "Habiburrahman El Shirazy",
  "perahu kertas": "Dewi Lestari",
};

export const KINGDOM_RULERS: Record<string, { pendiri?: string; terkenal?: string; pertama?: string }> = {
  "tarumanegara": { pendiri: "Jayasingawarman", pertama: "Jayasingawarman", terkenal: "Purnawarman" },
  "kutai": { pendiri: "Kudungga", pertama: "Kudungga", terkenal: "Mulawarman" },
  "kutai martadipura": { pendiri: "Kudungga", pertama: "Kudungga", terkenal: "Mulawarman" },
  "majapahit": { pendiri: "Raden Wijaya", pertama: "Raden Wijaya", terkenal: "Hayam Wuruk" },
  "sriwijaya": { pendiri: "Dapunta Hyang Sri Jayanasa", pertama: "Dapunta Hyang Sri Jayanasa", terkenal: "Balaputradewa" },
  "singasari": { pendiri: "Ken Arok", pertama: "Ken Arok", terkenal: "Kertanegara" },
  "singosari": { pendiri: "Ken Arok", pertama: "Ken Arok", terkenal: "Kertanegara" },
  "kediri": { pendiri: "Sri Samarawijaya", pertama: "Sri Samarawijaya", terkenal: "Jayabaya" },
  "panjalu": { pendiri: "Sri Samarawijaya", pertama: "Sri Samarawijaya", terkenal: "Jayabaya" },
  "kalingga": { terkenal: "Ratu Shima" },
  "medang": { pendiri: "Mpu Sindok", pertama: "Mpu Sindok", terkenal: "Dharmawangsa Teguh" },
  "mataram islam": { pendiri: "Panembahan Senopati", pertama: "Panembahan Senopati", terkenal: "Sultan Agung" },
  "demak": { pendiri: "Raden Patah", pertama: "Raden Patah", terkenal: "Raden Patah" },
  "pajajaran": { pendiri: "Sri Baduga Maharaja (Prabu Siliwangi)", pertama: "Sri Baduga Maharaja (Prabu Siliwangi)", terkenal: "Sri Baduga Maharaja (Prabu Siliwangi)" },
  "pakuan pajajaran": { pendiri: "Sri Baduga Maharaja (Prabu Siliwangi)", pertama: "Sri Baduga Maharaja (Prabu Siliwangi)", terkenal: "Sri Baduga Maharaja (Prabu Siliwangi)" },
  "sunda": { pendiri: "Sri Baduga Maharaja (Prabu Siliwangi)", pertama: "Sri Baduga Maharaja (Prabu Siliwangi)", terkenal: "Sri Baduga Maharaja (Prabu Siliwangi)" },
  "mataram kuno": { pendiri: "Rakai Mataram Sang Ratu Sanjaya", pertama: "Sanjaya", terkenal: "Rakai Pikatan" },
  "banten": { pendiri: "Sultan Hasanuddin", pertama: "Sultan Hasanuddin", terkenal: "Sultan Ageng Tirtayasa" },
  "samudera pasai": { pendiri: "Sultan Malik al-Saleh", pertama: "Sultan Malik al-Saleh", terkenal: "Sultan Malik al-Saleh" },
  "aceh darussalam": { pendiri: "Sultan Ali Mughayat Syah", pertama: "Sultan Ali Mughayat Syah", terkenal: "Sultan Iskandar Muda" },
  "aceh": { pendiri: "Sultan Ali Mughayat Syah", pertama: "Sultan Ali Mughayat Syah", terkenal: "Sultan Iskandar Muda" },
  "gowa-tallo": { terkenal: "Sultan Hasanuddin" },
  "gowa": { terkenal: "Sultan Hasanuddin" },
  "ternate": { pendiri: "Baab Mashur Malamo", pertama: "Baab Mashur Malamo", terkenal: "Sultan Baabullah" },
  "tidore": { terkenal: "Sultan Nuku" },
  "cirebon": { pendiri: "Pangeran Cakrabuana", pertama: "Pangeran Cakrabuana", terkenal: "Sunan Gunung Jati" },
};

export function solveLiteratureAndKingdom(clean: string, options?: Record<string, string>): MathResult | null {
  if (/\b(?:penulis|pengarang|ditulis|karya)\b/.test(clean)) {
    const titles = Object.keys(NOVEL_AUTHORS).sort((a, b) => b.length - a.length);
    for (const title of titles) {
      if (clean.includes(title)) {
        return formatOptionAnswer(
          NOVEL_AUTHORS[title],
          `Novel "${title.replace(/\b\w/g, (c) => c.toUpperCase())}" ditulis oleh ${NOVEL_AUTHORS[title]}.`,
          "SASTRA",
          options
        );
      }
    }
  }
  const hasUnsupportedOrdinal = /\b(?:kedua|ketiga|keempat|kelima|terakhir|ke-?[2-9])\b/.test(clean);
  if (hasUnsupportedOrdinal) return null;

  const kind = /\b(?:pendiri|mendirikan|didirikan\s+oleh|peletak\s+dasar)\b/.test(clean)
    ? "pendiri"
    : /\b(?:raja|sultan|penguasa|pemimpin|tokoh)\s+pertama\b/.test(clean)
      ? "pertama"
      : /\b(?:raja|sultan|penguasa|pemimpin)\s+(?:yang\s+)?(?:paling\s+)?(?:terkenal|terbesar|termasyhur|terkemuka|mencapai\s+puncak\s+kejayaan)\b/.test(clean)
        ? "terkenal"
        : null;
  if (kind && /\b(?:kerajaan|kesultanan|kemaharajaan)\b/.test(clean)) {
    const names = Object.keys(KINGDOM_RULERS).sort((a, b) => b.length - a.length);
    for (const name of names) {
      if (new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(clean)) {
        const ruler = KINGDOM_RULERS[name][kind];
        if (!ruler) return null;
        const label = kind === "pendiri" ? "Pendiri" : kind === "pertama" ? "Raja pertama" : "Raja terkenal";
        return formatOptionAnswer(
          ruler,
          `${label} Kerajaan ${name.replace(/\b\w/g, (c) => c.toUpperCase())} adalah ${ruler}.`,
          "SEJARAH INDONESIA",
          options
        );
      }
    }
  }
  return null;
}



// Round27: bank timeline sejarah umum (organisasi kolonial, negara,
// organisasi internasional, kerajaan Nusantara, peristiwa besar).
// Akar fresh19: tahun bubar organisasi kolonial tidak ada di bank lokal,
// sehingga soal lolos ke AI eksternal yang menukar digit tahun (1799->1999).
// Perbaikan umum: solver deterministik tahun berdiri/bubar/mulai/berakhir,
// durasi, dan abad untuk entitas timeline terverifikasi; entitas ambigu
// (mis. "Perusahaan Hindia Timur" tanpa Belanda/Inggris), negasi, dan
// entitas di luar bank dieskalasi (null), tidak ditebak dari kemiripan kata.
export interface TimelineEntry { label: string; aliases: string[]; start: number | null; end: number | null; active?: boolean; kind: "org" | "event"; }
export const HISTORICAL_TIMELINE: TimelineEntry[] = [
  { label: "VOC (Vereenigde Oostindische Compagnie)", aliases: ["voc", "vereenigde oostindische compagnie", "perusahaan hindia timur belanda", "kongsi dagang belanda", "kompeni"], start: 1602, end: 1799, kind: "org" },
  { label: "WIC (West-Indische Compagnie)", aliases: ["wic", "west-indische compagnie", "west indische compagnie", "perusahaan hindia barat belanda"], start: 1621, end: 1792, kind: "org" },
  { label: "EIC (East India Company Inggris)", aliases: ["eic", "east india company", "perusahaan hindia timur inggris", "kongsi dagang inggris"], start: 1600, end: 1874, kind: "org" },
  { label: "Liga Bangsa-Bangsa", aliases: ["liga bangsa-bangsa", "liga bangsa bangsa", "league of nations"], start: 1920, end: 1946, kind: "org" },
  { label: "Uni Soviet", aliases: ["uni soviet", "ussr", "union of soviet socialist republics"], start: 1922, end: 1991, kind: "org" },
  { label: "Yugoslavia", aliases: ["yugoslavia"], start: null, end: 1992, kind: "org" },
  { label: "Cekoslowakia", aliases: ["cekoslowakia", "czechoslovakia"], start: 1918, end: 1993, kind: "org" },
  { label: "Kekaisaran Ottoman (Utsmaniyah)", aliases: ["kekaisaran ottoman", "kesultanan utsmaniyah", "kekaisaran utsmaniyah", "ottoman"], start: 1299, end: 1922, kind: "org" },
  { label: "Kekaisaran Romawi Barat", aliases: ["kekaisaran romawi barat"], start: null, end: 476, kind: "org" },
  { label: "Kerajaan Majapahit", aliases: ["majapahit"], start: 1293, end: 1527, kind: "org" },
  { label: "Kerajaan Sriwijaya", aliases: ["sriwijaya"], start: 650, end: 1377, kind: "org" },
  { label: "Kesultanan Mataram Islam", aliases: ["mataram islam", "kesultanan mataram"], start: 1587, end: 1755, kind: "org" },
  { label: "Kesultanan Demak", aliases: ["kesultanan demak"], start: 1475, end: 1554, kind: "org" },
  { label: "Budi Utomo", aliases: ["budi utomo"], start: 1908, end: 1935, kind: "org" },
  { label: "Indische Partij", aliases: ["indische partij"], start: 1912, end: 1913, kind: "org" },
  { label: "ASEAN", aliases: ["asean"], start: 1967, end: null, active: true, kind: "org" },
  { label: "PBB (Perserikatan Bangsa-Bangsa)", aliases: ["perserikatan bangsa-bangsa", "perserikatan bangsa bangsa", "pbb"], start: 1945, end: null, active: true, kind: "org" },
  { label: "NATO", aliases: ["nato"], start: 1949, end: null, active: true, kind: "org" },
  { label: "Uni Eropa", aliases: ["uni eropa", "european union"], start: 1993, end: null, active: true, kind: "org" },
  { label: "WTO (Organisasi Perdagangan Dunia)", aliases: ["organisasi perdagangan dunia", "wto"], start: 1995, end: null, active: true, kind: "org" },
  { label: "WHO (Organisasi Kesehatan Dunia)", aliases: ["organisasi kesehatan dunia", "who"], start: 1948, end: null, active: true, kind: "org" },
  { label: "UNESCO", aliases: ["unesco"], start: 1945, end: null, active: true, kind: "org" },
  { label: "Bank Dunia", aliases: ["bank dunia", "world bank"], start: 1944, end: null, active: true, kind: "org" },
  { label: "OPEC", aliases: ["opec"], start: 1960, end: null, active: true, kind: "org" },
  { label: "Gerakan Non-Blok", aliases: ["gerakan non-blok", "gerakan non blok"], start: 1961, end: null, active: true, kind: "org" },
  { label: "Liga Arab", aliases: ["liga arab"], start: 1945, end: null, active: true, kind: "org" },
  { label: "Perang Bubat", aliases: ["perang bubat"], start: 1357, end: 1357, kind: "event" },
  { label: "Perang Diponegoro (Perang Jawa)", aliases: ["perang diponegoro", "perang jawa"], start: 1825, end: 1830, kind: "event" },
  { label: "Perang Padri", aliases: ["perang padri"], start: 1803, end: 1838, kind: "event" },
  { label: "Tuanku Imam Bonjol ditangkap", aliases: ["imam bonjol ditangkap", "benteng bonjol jatuh"], start: 1837, end: 1837, kind: "event" },
  { label: "Tanam Paksa (Cultuurstelsel)", aliases: ["tanam paksa", "cultuurstelsel"], start: 1830, end: 1870, kind: "event" },
  { label: "Sumpah Pemuda", aliases: ["sumpah pemuda"], start: 1928, end: 1928, kind: "event" },
  { label: "Perang Dunia I", aliases: ["perang dunia i", "perang dunia 1", "perang dunia pertama"], start: 1914, end: 1918, kind: "event" },
  { label: "Perang Dunia II", aliases: ["perang dunia ii", "perang dunia 2", "perang dunia kedua"], start: 1939, end: 1945, kind: "event" },
  { label: "Revolusi Prancis", aliases: ["revolusi prancis"], start: 1789, end: 1799, kind: "event" },
  { label: "Perang Dingin", aliases: ["perang dingin"], start: 1947, end: 1991, kind: "event" },
  { label: "Konferensi Asia Afrika (Bandung)", aliases: ["konferensi asia afrika", "konferensi asia-afrika"], start: 1955, end: 1955, kind: "event" },
  { label: "Supersemar", aliases: ["supersemar"], start: 1966, end: 1966, kind: "event" },
  { label: "Orde Baru", aliases: ["orde baru"], start: 1966, end: 1998, kind: "event" },
  { label: "Republik Indonesia Serikat", aliases: ["republik indonesia serikat"], start: 1949, end: 1950, kind: "org" },
  { label: "Tembok Berlin", aliases: ["tembok berlin"], start: 1961, end: 1989, kind: "event" },
  { label: "Gerakan 30 September (G30S)", aliases: ["gerakan 30 september", "g30s"], start: 1965, end: 1965, kind: "event" },
];
export function solveHistoricalTimeline(clean: string, options?: Record<string, string>): MathResult | "ESCALATE" | null {
  const asksYear = /\b(?:tahun|abad)\s+(?:berapa|apakah|manakah)\b/.test(clean) || /\bdi\s+tahun\s+berapa\b/.test(clean);
  const asksDuration = /\bberapa\s+(?:tahun|lama)\b/.test(clean) && /\b(?:berdiri|berkuasa|berlangsung|bertahan|ada)\b/.test(clean);
  if (!asksYear && !asksDuration) return null;
  const startVerb = /\b(?:didirikan|berdiri|dibentuk|terbentuk|diresmikan|dimulai|mulai|pecah|terjadi|diproklamasikan|dikumandangkan|dikeluarkan|dibangun)\b/.test(clean);
  const endVerb = /\b(?:dibubarkan|bubar|runtuh|berakhir|selesai|jatuh|tumbang|dihapuskan|terpecah|bubarannya|dirobohkan|roboh|ditangkap)\b/.test(clean);
  if (!startVerb && !endVerb && !asksDuration) return null;
  // Negasi / pilihan pengecualian bukan soal tahun langsung: eskalasi.
  if (/\b(?:bukan|tidak|kecuali|selain)\b/.test(clean)) return "ESCALATE";
  // Ambigu: kongsi Hindia Timur tanpa kualifikasi negara bisa VOC atau EIC.
  if (clean.includes("perusahaan hindia timur") && !/\b(?:belanda|inggris|voc|eic)\b/.test(clean)) return "ESCALATE";
  if (clean.includes("kongsi dagang") && !/\b(?:belanda|inggris|voc|eic)\b/.test(clean)) return "ESCALATE";
  // Alias terpanjang menang agar kualifikasi spesifik tidak kalah generik.
  let best: TimelineEntry | null = null; let bestLen = -1;
  for (const e of HISTORICAL_TIMELINE) {
    for (const a of e.aliases) {
      const re = new RegExp(`(?:^|[^a-z0-9])${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`);
      if (re.test(clean) && a.length > bestLen) { best = e; bestLen = a.length; }
    }
  }
  if (!best) return null; // di luar bank: jangan tebak, eskalasi jalur biasa
  // Gate relasi target: soal menyebut peristiwa bernama (perang/peristiwa X terjadi)
  // tetapi yang cocok hanya organisasi -> tahun berdiri org bukan jawaban peristiwa.
  if (best.kind === "org" && /\b(?:perang|peristiwa|pertempuran)\s+[a-z]+/.test(clean) && /\b(?:terjadi|pecah|berlangsung)\b/.test(clean) && !/\b(?:berdiri|didirikan|dibentuk)\b/.test(clean)) return "ESCALATE";
  const cat = "SEJARAH";
  if (asksDuration) {
    if (best.start == null || best.end == null) return "ESCALATE";
    const years = best.end - best.start;
    return formatOptionAnswer(`${years} tahun`, `${best.label} berlangsung ${best.start}-${best.end}, yaitu ${years} tahun.`, cat, options);
  }
  // Dua target sekaligus (berdiri dan bubar) tidak dijawab separuh.
  if (startVerb && endVerb && best.start !== best.end) return "ESCALATE";
  const year = endVerb && !startVerb ? best.end : best.start;
  if (year == null) {
    if (endVerb && best.active) return formatOptionAnswer("Belum dibubarkan (masih aktif)", `${best.label} berdiri tahun ${best.start} dan masih aktif, belum dibubarkan.`, cat, options);
    return "ESCALATE";
  }
  if (/\babad\s+(?:berapa|apakah|manakah)\b/.test(clean)) {
    const century = Math.floor((year - 1) / 100) + 1;
    return formatOptionAnswer(`Abad ke-${century}`, `${best.label} ${endVerb && !startVerb ? "berakhir" : "mulai"} tahun ${year}, yaitu abad ke-${century}.`, cat, options);
  }
  return formatOptionAnswer(String(year), `${best.label} ${endVerb && !startVerb ? "berakhir/dibubarkan" : "berdiri/mulai"} pada tahun ${year}.`, cat, options);
}




// Round36: gate relasi target umum (akar fresh27).
// - Presiden negara bertanggal/peristiwa: jawab pejabat pada masa itu, bukan pendiri/pertama.
// - Rute dua ujung: "menghubungkan A dengan kota/benua apa" jawab ujung lawan B, bukan A.
// - Frasa bahasa daerah terverifikasi: arti frasa, bukan tebakan kemiripan kata.
export const US_PRESIDENTS_DATED: Array<[string, number, number]> = [
  ["George Washington", 1789, 1797], ["John Adams", 1797, 1801], ["Thomas Jefferson", 1801, 1809],
  ["James Madison", 1809, 1817], ["James Monroe", 1817, 1825], ["John Quincy Adams", 1825, 1829],
  ["Andrew Jackson", 1829, 1837], ["Martin Van Buren", 1837, 1841], ["William Henry Harrison", 1841, 1841],
  ["John Tyler", 1841, 1845], ["James K. Polk", 1845, 1849], ["Zachary Taylor", 1849, 1850],
  ["Millard Fillmore", 1850, 1853], ["Franklin Pierce", 1853, 1857], ["James Buchanan", 1857, 1861],
  ["Abraham Lincoln", 1861, 1865], ["Andrew Johnson", 1865, 1869], ["Ulysses S. Grant", 1869, 1877],
  ["Rutherford B. Hayes", 1877, 1881], ["James A. Garfield", 1881, 1881], ["Chester A. Arthur", 1881, 1885],
  ["Grover Cleveland", 1885, 1889], ["Benjamin Harrison", 1889, 1893], ["Grover Cleveland", 1893, 1897],
  ["William McKinley", 1897, 1901], ["Theodore Roosevelt", 1901, 1909], ["William Howard Taft", 1909, 1913],
  ["Woodrow Wilson", 1913, 1921], ["Warren G. Harding", 1921, 1923], ["Calvin Coolidge", 1923, 1929],
  ["Herbert Hoover", 1929, 1933], ["Franklin D. Roosevelt", 1933, 1945], ["Harry S. Truman", 1945, 1953],
  ["Dwight D. Eisenhower", 1953, 1961], ["John F. Kennedy", 1961, 1963], ["Lyndon B. Johnson", 1963, 1969],
  ["Richard Nixon", 1969, 1974], ["Gerald Ford", 1974, 1977], ["Jimmy Carter", 1977, 1981],
  ["Ronald Reagan", 1981, 1989], ["George H. W. Bush", 1989, 1993], ["Bill Clinton", 1993, 2001],
  ["George W. Bush", 2001, 2009], ["Barack Obama", 2009, 2017], ["Donald Trump", 2017, 2021],
  ["Joe Biden", 2021, 2025], ["Donald Trump", 2025, 2029],
];
export const REGIONAL_PHRASES: Array<[string, string, string]> = [
  ["mator sakalangkong", "Terima kasih", "Madura"], ["matur sakalangkong", "Terima kasih", "Madura"],
  ["matur nuwun", "Terima kasih", "Jawa"], ["hatur nuhun", "Terima kasih", "Sunda"],
  ["matur suksma", "Terima kasih", "Bali"], ["mauliate", "Terima kasih", "Batak"],
  ["sugeng rawuh", "Selamat datang", "Jawa"], ["wilujeng sumping", "Selamat datang", "Sunda"],
  ["om swastiastu", "Salam sejahtera (semoga dalam keadaan baik)", "Bali"],
];
export function solveRelationTargetFacts(clean: string, options?: Record<string, string>): MathResult | null {
  if (/\b(?:bukan|tidak|kecuali|selain)\b/.test(clean)) return null;
  // Round37 gate target: organ tumbuhan != organel sel; legislatif spesifik != generik;
  // hari raya ditentukan petunjuk peringatannya, bukan agama saja.
  if (/\bfotosintesis\b/.test(clean) && /\b(?:organ|bagian)\b/.test(clean) && /\btumbuhan\b/.test(clean) && !asksForOrganelle(clean))
    return formatOptionAnswer("Daun", "Daun adalah organ utama tumbuhan tempat fotosintesis berlangsung, di dalam kloroplas sel-selnya.", "BIOLOGI", options);
  if (/\blegislatif\b/.test(clean) && /\b(?:provinsi|daerah|kabupaten|kota)\b/.test(clean) && !/\bbersama\s+presiden\b/.test(clean))
    return formatOptionAnswer("Dewan Perwakilan Rakyat Daerah (DPRD)", "Lembaga legislatif tingkat daerah (provinsi/kabupaten/kota) adalah DPRD.", "PPKN / TWK", options);
  if (/\blegislatif\b/.test(clean) && /\bbersama\s+presiden\b/.test(clean))
    return formatOptionAnswer("Dewan Perwakilan Rakyat (DPR)", "DPR dipilih melalui pemilu dan membuat undang-undang bersama Presiden.", "PPKN / TWK", options);
  if (/\bperwakilan\s+daerah\b/.test(clean) && !/\blegislatif\s+(?:tingkat\s+)?(?:provinsi|daerah)\b/.test(clean))
    return formatOptionAnswer("Dewan Perwakilan Daerah (DPD)", "DPD adalah lembaga perwakilan daerah dalam sistem ketatanegaraan Indonesia.", "PPKN / TWK", options);
  if (/\bhari\s+raya\b/.test(clean)) {
    if (/\bbuddha\b/.test(clean) && /\b(?:kelahiran|pencerahan|wafat)\b/.test(clean) && /\bgautama\b/.test(clean))
      return formatOptionAnswer("Waisak", "Waisak memperingati kelahiran, pencerahan, dan wafat Buddha Gautama.", "AGAMA", options);
    if (/\bhindu\b/.test(clean) && /\b(?:tahun\s+baru\s+saka|menyepi)\b/.test(clean))
      return formatOptionAnswer("Nyepi", "Nyepi adalah hari raya umat Hindu memperingati Tahun Baru Saka dengan menyepi.", "AGAMA", options);
    if (/\bkristen\b/.test(clean) && /\bkelahiran\b/.test(clean) && /\byesus\b/.test(clean))
      return formatOptionAnswer("Natal", "Natal memperingati kelahiran Yesus Kristus.", "AGAMA", options);
  }
  // Frasa bahasa daerah
  if (/\b(?:berarti|artinya|maknanya)\b/.test(clean)) {
    for (const [phrase, meaning, lang] of REGIONAL_PHRASES) {
      if (clean.includes(phrase)) return formatOptionAnswer(meaning, `Ungkapan bahasa ${lang} "${phrase}" berarti ${meaning.toLowerCase()}.`, "BAHASA DAERAH", options);
    }
  }
  // Rute dua ujung: jawaban ujung lawan dari yang disebut
  if (/\bmenghubungkan\b/.test(clean) && /\b(?:kota|benua)\s+apa\b/.test(clean)) {
    if (/\b(?:whoosh|kereta\s+cepat)\b/.test(clean)) {
      if (clean.includes("jakarta") && !clean.includes("bandung")) return formatOptionAnswer("Bandung", "Kereta cepat Whoosh menghubungkan Jakarta dengan Bandung.", "TRANSPORTASI", options);
      if (clean.includes("bandung") && !clean.includes("jakarta")) return formatOptionAnswer("Jakarta", "Kereta cepat Whoosh menghubungkan Bandung dengan Jakarta.", "TRANSPORTASI", options);
      return null;
    }
    if (clean.includes("jalur sutra")) {
      if (/\b(?:tiongkok|china|cina)\b/.test(clean)) return formatOptionAnswer("Eropa", "Jalur Sutra kuno terutama menghubungkan Tiongkok di Asia dengan Eropa.", "SEJARAH DUNIA", options);
      if (clean.includes("eropa")) return formatOptionAnswer("Asia", "Jalur Sutra kuno terutama menghubungkan Eropa dengan Asia (Tiongkok).", "SEJARAH DUNIA", options);
      return null;
    }
  }
  // Presiden AS bertanggal / saat peristiwa
  if (/\bpresiden\b/.test(clean) && /\b(?:amerika\s+serikat|amerika|usa)\b/.test(clean) && (!/\b(?:pertama|ke-?\d+|wakil)\b/.test(clean) || /\b(?:mendarat\s+di\s+bulan|apollo\s*11)\b/.test(clean))) {
    const eventYear = /\b(?:mendarat\s+di\s+bulan|pendaratan\s+(?:di\s+)?bulan|apollo\s*11)\b/.test(clean) ? 1969.6
      : /perang\s+dunia\s+(?:ii|2|kedua)/.test(clean)
      ? (/\b(?:berakhir|selesai|usai)\b/.test(clean) ? 1945.6 : /\b(?:dimulai|mulai|pecah)\b/.test(clean) ? 1939.7 : null)
      : /perang\s+dunia\s+(?:i|1|pertama)/.test(clean)
        ? (/\b(?:berakhir|selesai|usai)\b/.test(clean) ? 1918.9 : /\b(?:dimulai|mulai|pecah)\b/.test(clean) ? 1914.6 : null)
        : null;
    const yearMatch = clean.match(/\btahun\s+(1[7-9]\d\d|20\d\d)\b/);
    const when = eventYear ?? (yearMatch ? Number(yearMatch[1]) + 0.5 : null);
    if (when != null) {
      const hits = US_PRESIDENTS_DATED.filter(([, a, b]) => when >= a && when < b);
      // Tahun batas pergantian tanpa penanda peristiwa = ambigu, eskalasi.
      if (eventYear == null && yearMatch && US_PRESIDENTS_DATED.some(([, a, b]) => Number(yearMatch[1]) === a || Number(yearMatch[1]) === b)) return null;
      if (hits.length === 1) return formatOptionAnswer(hits[0][0], `Presiden Amerika Serikat pada masa itu adalah ${hits[0][0]} (menjabat ${hits[0][1]}-${hits[0][2]}).`, "SEJARAH DUNIA", options);
      return null;
    }
  }
  return null;
}


// "berasal dari suku apa" asks for the ethnic group, not the region:
// extract "Suku Gayo" from "Aceh (Suku Gayo)", "Suku Minangkabau" from
// "Sumatera Barat (Minangkabau)"; null when the suku is not recorded so the
// question escalates instead of answering the province.
export function extractSukuFromDaerah(daerah: string): string | null {
  const paren = daerah.match(/\(([^)]+)\)/)?.[1]?.trim() || "";
  const explicit = paren.match(/^suku\s+(.+)$/i)?.[1]?.trim();
  if (explicit) return `Suku ${explicit.replace(/\s+gunung\s+.*$/i, "").trim()}`;
  const known = ["Gayo","Minangkabau","Sunda","Batak","Dayak","Bugis","Makassar","Dani","Tengger","Toraja","Betawi","Madura","Sasak","Minahasa","Baduy","Asmat","Banjar","Melayu"];
  for (const suku of known) {
    if (new RegExp(`\\b${suku}\\b`, "i").test(paren)) return `Suku ${suku}`;
  }
  return null;
}

// ============================================================================
// NEGATION / MEMBERSHIP MCQ SOLVER (v1.2.7)
// "Manakah yang bukan buah: mangga, pisang, wortel, atau apel?"
// "Manakah yang BUKAN negara di Asia: Thailand, Vietnam, Filipina, Brasil?"
//
// Confidence gate (strict): answer ONLY when every option is a known,
// classified item AND exactly one option falls on the asked side of the
// category boundary. An unknown option, two outliers, or zero outliers
// returns null and escalates to AI — never guess from word resemblance.
// Ambiguous everyday items (tomat, cabai, jagung, kacang...) are deliberately
// absent from the banks, so any question containing them escalates.
// ============================================================================
