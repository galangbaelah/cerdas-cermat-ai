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
  | "CITY"
  | "CAPITAL"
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

  // 3. Capital City / Pusat Pemerintahan (Ibu Kota) — only when the capital
  // itself is the target, not an identifier ("beribu kota X" + other target).
  if (
    /\b(?:ibu\s*kota|ibukota|beribu\s*kota|beribukota|capital(?:\s+city)?|pusat\s+pemerintahan)\b/i.test(clean) &&
    !/\b(?:di\s+negara\s+mana|terletak\s+di\s+negara|berada\s+di\s+negara)\b/i.test(clean) &&
    !/\b(?:bahasa|mata\s+uang|presiden|perdana\s+menteri|benua|bendera)\b/i.test(clean)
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
      /\bnegara\s+(?:manakah|apakah|mana|apa)\s+(?:yang|menjadi|tuan\s+rumah|terletak|memiliki|terdapat|asal)\b/i.test(clean) ||
      /\b(?:dari|asal)\s+negara\s+(?:mana|apa)\b/i.test(clean) ||
      /\bdi\s+negara\s+mana\b/i.test(clean)) &&
    !/\b(?:di\s+)?kota\s+(?:mana|manakah|apa)\b/i.test(clean)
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
  // RULE 1c: HIGHEST-PEAK COUNTRY MISMATCH — a world-famous peak cannot be
  // the highest mountain of a country it is not in (live: Australia ->
  // Everest). Reject so routing can fall through instead of serving it.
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
    for (const [peak, countries] of Object.entries(PEAK_COUNTRIES)) {
      if (ansClean.includes(peak)) {
        const islands = PEAK_ISLANDS[peak] || [];
        if (islands.some((i) => qClean.includes(i))) continue;
        const mentioned = countries.some((c) => qClean.includes(c));
        const asksWorld = /\b(?:dunia|bumi|planet)\b/i.test(qClean);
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
  if (/\b(?:administratif\s+baru|ibukota(?:\s+negara)?\s+baru|ibu\s*kota(?:\s+negara)?\s+baru|pindah\s+ke|ibu\s*kota\s+baru|penajam\s+paser\s+utara|nusantara)\b/i.test(qClean)) {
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

    // Check if candidate is a city/capital
    if (ansClean === "kairo" || ansClean === "paris" || ansClean === "london" || ansClean === "tokyo" || ansClean === "jakarta") {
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
    // Menteri Keuangan Indonesia (Sri Mulyani)
    if (isDomesticIndonesianScope && (qClean.includes("menteri keuangan") || qClean.includes("menkeu"))) {
      return {
        isValid: true,
        transformedAnswer: "Sri Mulyani",
        detectedEntityType: "PERSON",
        originalAnswer: candidateAnswer,
        reason: "Modern temporal leadership: Menteri Keuangan Kabinet Merah Putih (2024-2029) is Sri Mulyani Indrawati.",
      };
    }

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
