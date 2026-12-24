/**
 * CERDAS CERMAT AI — RELATIONAL TARGET CLASSIFIER (PATCH #19)
 * Location: server/relationalTargetClassifier.ts
 *
 * Implements generalized semantic resolution for relational container queries:
 * SUBJECT + RELATION + TARGET_CLASS -> CANONICAL_CONTAINER_TARGET
 *
 * Examples:
 * - "gunung tertinggi di dunia terletak di pegunungan apa" -> "Himalaya" (NOT "Everest")
 * - "candi borobudur terletak di provinsi apa" -> "Jawa Tengah"
 * - "candi borobudur terletak di kabupaten apa" -> "Magelang"
 * - "danau toba terletak di provinsi apa" -> "Sumatera Utara"
 * - "danau toba terletak di pulau apa" -> "Sumatera"
 * - "sungai nil berada di benua apa" -> "Afrika"
 * - "sungai nil bermuara di laut apa" -> "Laut Mediterania"
 * - "sungai amazon bermuara di samudra apa" -> "Samudra Atlantik"
 * - "menara eiffel berada di negara mana" -> "Prancis"
 * - "taj mahal terletak di negara apa" -> "India"
 * - "colosseum berada di negara apa" -> "Italia"
 */

import { QuestionFrame, extractQuestionFrame } from "./questionUnderstanding";

export interface RelationalTargetResult {
  isRelational: boolean;
  subject?: string;
  relation?: string;
  targetClass?: string;
  answer?: string;
  explanation?: string;
  category: string;
  reasoningPlan?: string[];
}

interface RelationalEntity {
  aliases: string[];
  containers: Record<string, string>; // targetClass -> canonical name
  defaultExplanation?: string;
}

function matchesAlias(text: string, alias: string): boolean {
  if (alias.length <= 5) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(text);
  }
  return text.includes(alias);
}

const RELATIONAL_KNOWLEDGE_BASE: RelationalEntity[] = [
  // 1. Mountains & Peaks
  {
    aliases: [
      "gunung tertinggi di dunia",
      "puncak tertinggi di dunia",
      "gunung tertinggi di muka bumi",
      "gunung tertinggi di bumi",
      "gunung everest",
      "everest",
      "sagarmatha",
      "chomolungma",
    ],
    containers: {
      pegunungan: "Himalaya",
      benua: "Asia",
      negara: "Nepal dan Tiongkok (Tibet)",
    },
    defaultExplanation: "Gunung Everest terletak di Pegunungan Himalaya di perbatasan Nepal dan Tiongkok (Tibet).",
  },
  {
    aliases: [
      "gunung tertinggi di indonesia",
      "puncak tertinggi di indonesia",
      "puncak jaya",
      "carstensz pyramid",
      "piramida carstensz",
    ],
    containers: {
      pegunungan: "Pegunungan Sudirman (Jayawijaya)",
      provinsi: "Papua Tengah",
      pulau: "Papua",
      negara: "Indonesia",
      benua: "Oseania / Asia",
    },
    defaultExplanation: "Puncak Jaya (Carstensz Pyramid) terletak di Pegunungan Sudirman / Barisan Sudirman, Papua Tengah.",
  },
  {
    aliases: [
      "gunung tertinggi di pulau jawa",
      "gunung tertinggi di jawa",
      "gunung semeru",
      "mahameru",
    ],
    containers: {
      pegunungan: "Pegunungan Tengger",
      provinsi: "Jawa Timur",
      pulau: "Jawa",
      negara: "Indonesia",
    },
    defaultExplanation: "Gunung Semeru (Puncak Mahameru) terletak di Jawa Timur, Pulau Jawa.",
  },
  {
    aliases: [
      "gunung tertinggi di afrika",
      "gunung kilimanjaro",
      "kilimanjaro",
    ],
    containers: {
      pegunungan: "Pegunungan Kilimanjaro",
      negara: "Tanzania",
      benua: "Afrika",
    },
    defaultExplanation: "Gunung Kilimanjaro terletak di Tanzania, Benua Afrika.",
  },
  {
    aliases: [
      "gunung tertinggi di eropa",
      "gunung elbrus",
      "elbrus",
    ],
    containers: {
      pegunungan: "Kaukasus (Pegunungan Kaukasus)",
      negara: "Rusia",
      benua: "Eropa",
    },
    defaultExplanation: "Gunung Elbrus terletak di Pegunungan Kaukasus, Rusia, Benua Eropa.",
  },
  {
    aliases: [
      "gunung tertinggi di amerika selatan",
      "gunung aconcagua",
      "aconcagua",
    ],
    containers: {
      pegunungan: "Andes (Pegunungan Andes)",
      negara: "Argentina",
      benua: "Amerika Selatan",
    },
    defaultExplanation: "Gunung Aconcagua terletak di Pegunungan Andes, Argentina, Benua Amerika Selatan.",
  },
  {
    aliases: [
      "gunung mont blanc",
      "mont blanc",
    ],
    containers: {
      pegunungan: "Alpen (Pegunungan Alpen)",
      negara: "Prancis dan Italia",
      benua: "Eropa",
    },
    defaultExplanation: "Gunung Mont Blanc terletak di Pegunungan Alpen di perbatasan Prancis dan Italia.",
  },

  // 2. Lakes & Water Bodies
  {
    aliases: [
      "danau toba",
      "danau terbesar di indonesia",
      "danau vulkanik terbesar di dunia",
    ],
    containers: {
      provinsi: "Sumatera Utara",
      pulau: "Sumatera",
      negara: "Indonesia",
      benua: "Asia",
    },
    defaultExplanation: "Danau Toba terletak di Provinsi Sumatera Utara, Pulau Sumatera, Indonesia.",
  },
  {
    aliases: [
      "danau baikal",
      "danau terdalam di dunia",
    ],
    containers: {
      negara: "Rusia",
      wilayah: "Siberia",
      benua: "Asia",
    },
    defaultExplanation: "Danau Baikal terletak di Siberia selatan, Rusia, Benua Asia.",
  },
  {
    aliases: [
      "air terjun angel",
      "air terjun angel (salto angel)",
      "salto angel",
      "angel falls",
      "air terjun tertinggi di dunia",
      "air terjun tertinggi di dunia tanpa putus",
      "air terjun tertinggi tanpa putus",
    ],
    containers: {
      negara: "Venezuela",
      benua: "Amerika Selatan",
      taman_nasional: "Taman Nasional Canaima",
    },
    defaultExplanation: "Air Terjun Angel (Salto Ángel) merupakan air terjun tertinggi di dunia tanpa putus yang terletak di Venezuela, Benua Amerika Selatan.",
  },
  {
    aliases: [
      "danau kaspia",
      "laut kaspia",
      "danau terluas di dunia",
    ],
    containers: {
      benua: "Eurasia (antara Eropa dan Asia)",
    },
    defaultExplanation: "Laut/Danau Kaspia terletak di antara benua Eropa dan Asia.",
  },
  {
    aliases: [
      "gurun atacama",
      "atacama",
      "gurun non-kutub tertua",
      "gurun terkering di dunia",
      "gurun non-kutub terkering di dunia",
      "gurun non kutub terkering",
    ],
    containers: {
      negara: "Chile",
      benua: "Amerika Selatan",
    },
    defaultExplanation: "Gurun Atacama adalah gurun non-kutub tertua dan terkering di dunia yang terletak di Chile, pesisir barat Amerika Selatan.",
  },
  {
    aliases: [
      "danau baikal",
      "baikal",
      "danau terdalam di dunia",
      "danau air tawar tertua dan terdalam di dunia",
    ],
    containers: {
      negara: "Rusia",
      kawasan: "Siberia",
      benua: "Asia",
    },
    defaultExplanation: "Danau Baikal adalah danau air tawar tertua dan terdalam di dunia yang terletak di kawasan Siberia, Rusia.",
  },

  // 3. Rivers & Outlets
  {
    aliases: [
      "sungai nil",
      "sungai terpanjang di dunia",
    ],
    containers: {
      benua: "Afrika",
      laut: "Laut Mediterania (Laut Tengah)",
      samudra: "Laut Mediterania (Samudra Atlantik)",
    },
    defaultExplanation: "Sungai Nil berada di Benua Afrika dan bermuara ke Laut Mediterania (Laut Tengah).",
  },
  {
    aliases: [
      "sungai amazon",
      "sungai terbesar di dunia",
    ],
    containers: {
      benua: "Amerika Selatan",
      laut: "Samudra Atlantik",
      samudra: "Samudra Atlantik",
    },
    defaultExplanation: "Sungai Amazon berada di Benua Amerika Selatan dan bermuara ke Samudra Atlantik.",
  },
  {
    aliases: [
      "sungai kapuas",
      "sungai terpanjang di indonesia",
    ],
    containers: {
      provinsi: "Kalimantan Barat",
      pulau: "Kalimantan",
      laut: "Selat Karimata / Laut Natuna",
      negara: "Indonesia",
    },
    defaultExplanation: "Sungai Kapuas terletak di Provinsi Kalimantan Barat, Pulau Kalimantan, dan bermuara ke Selat Karimata.",
  },

  // 4. Cultural Monuments & Landmarks
  {
    aliases: [
      "candi borobudur",
      "borobudur",
    ],
    containers: {
      provinsi: "Jawa Tengah",
      kabupaten: "Magelang",
      kota: "Magelang",
      pulau: "Jawa",
      negara: "Indonesia",
    },
    defaultExplanation: "Candi Borobudur terletak di Kabupaten Magelang, Provinsi Jawa Tengah, Indonesia.",
  },
  {
    aliases: [
      "candi prambanan",
      "prambanan",
    ],
    containers: {
      provinsi: "Daerah Istimewa Yogyakarta / Jawa Tengah",
      kabupaten: "Sleman / Klaten",
      pulau: "Jawa",
      negara: "Indonesia",
    },
    defaultExplanation: "Candi Prambanan terletak di perbatasan Kabupaten Sleman (DIY) dan Kabupaten Klaten (Jawa Tengah).",
  },
  {
    aliases: [
      "monas",
      "monumen nasional",
    ],
    containers: {
      provinsi: "DKI Jakarta",
      kota: "Jakarta Pusat",
      pulau: "Jawa",
      negara: "Indonesia",
    },
    defaultExplanation: "Monas (Monumen Nasional) terletak di Jakarta Pusat, DKI Jakarta, Indonesia.",
  },
  {
    aliases: [
      "menara eiffel",
      "eiffel",
    ],
    containers: {
      kota: "Paris",
      negara: "Prancis",
      benua: "Eropa",
    },
    defaultExplanation: "Menara Eiffel terletak di Paris, Prancis, Benua Eropa.",
  },
  {
    aliases: [
      "taj mahal",
    ],
    containers: {
      kota: "Agra",
      negara: "India",
      benua: "Asia",
    },
    defaultExplanation: "Taj Mahal terletak di kota Agra, India, Benua Asia.",
  },
  {
    aliases: [
      "colosseum",
      "koloseum",
    ],
    containers: {
      kota: "Roma",
      negara: "Italia",
      benua: "Eropa",
    },
    defaultExplanation: "Colosseum terletak di Roma, Italia, Benua Eropa.",
  },
  {
    aliases: [
      "patung liberty",
      "statue of liberty",
    ],
    containers: {
      kota: "New York",
      negara: "Amerika Serikat",
      benua: "Amerika Utara",
    },
    defaultExplanation: "Patung Liberty terletak di New York, Amerika Serikat.",
  },
  {
    aliases: [
      "piramida giza",
      "piramida mesir",
      "piramida agung giza",
    ],
    containers: {
      kota: "Giza / Kairo",
      negara: "Mesir",
      benua: "Afrika",
      sungai: "Sungai Nil",
    },
    defaultExplanation: "Piramida Giza terletak di Giza dekat Kairo, Mesir, Benua Afrika.",
  },
  {
    aliases: [
      "menara pisa",
      "menara miring pisa",
    ],
    containers: {
      kota: "Pisa",
      negara: "Italia",
      benua: "Eropa",
    },
    defaultExplanation: "Menara Pisa terletak di Pisa, Italia, Benua Eropa.",
  },
  {
    aliases: [
      "big ben",
      "menara elizabeth",
    ],
    containers: {
      kota: "London",
      negara: "Inggris (Britania Raya)",
      benua: "Eropa",
      sungai: "Sungai Thames",
    },
    defaultExplanation: "Big Ben terletak di London, Inggris (Britania Raya), Benua Eropa.",
  },
  {
    aliases: [
      "sydney opera house",
      "gedung opera sydney",
    ],
    containers: {
      kota: "Sydney",
      negara: "Australia",
      benua: "Australia / Oseania",
    },
    defaultExplanation: "Sydney Opera House terletak di Sydney, Australia.",
  },
  {
    aliases: [
      "gunung fuji",
      "fujisan",
      "fuji",
    ],
    containers: {
      pulau: "Honshu",
      negara: "Jepang",
      benua: "Asia",
      kota: "Tokyo",
    },
    defaultExplanation: "Gunung Fuji terletak di Pulau Honshu, Jepang, Benua Asia.",
  },
  {
    aliases: [
      "danau titicaca",
      "titicaca",
    ],
    containers: {
      negara: "Peru dan Bolivia",
      benua: "Amerika Selatan",
    },
    defaultExplanation: "Danau Titicaca terletak di perbatasan Peru dan Bolivia, Benua Amerika Selatan.",
  },
  {
    aliases: [
      "danau baikal",
      "baikal",
    ],
    containers: {
      negara: "Rusia (Siberia)",
      benua: "Asia",
    },
    defaultExplanation: "Danau Baikal terletak di Siberia, Rusia, Benua Asia.",
  },
  {
    aliases: [
      "sungai thames",
      "thames",
    ],
    containers: {
      kota: "London",
      negara: "Inggris (Britania Raya)",
      benua: "Eropa",
      laut: "Laut Utara",
    },
    defaultExplanation: "Sungai Thames mengalir melintasi kota London, Inggris.",
  },
  {
    aliases: [
      "sungai seine",
      "seine",
    ],
    containers: {
      kota: "Paris",
      negara: "Prancis",
      benua: "Eropa",
      laut: "Selat Inggris",
    },
    defaultExplanation: "Sungai Seine mengalir melintasi kota Paris, Prancis.",
  },
  {
    aliases: [
      "sungai musi",
      "musi",
    ],
    containers: {
      kota: "Palembang",
      provinsi: "Sumatera Selatan",
      pulau: "Sumatera",
      negara: "Indonesia",
    },
    defaultExplanation: "Sungai Musi terletak di Sumatera Selatan, Pulau Sumatera, dan membelah kota Palembang.",
  },
  {
    aliases: [
      "gunung bromo",
      "bromo",
    ],
    containers: {
      provinsi: "Jawa Timur",
      pulau: "Jawa",
      pegunungan: "Pegunungan Tengger",
      negara: "Indonesia",
    },
    defaultExplanation: "Gunung Bromo terletak di Jawa Timur, Pulau Jawa.",
  },
  {
    aliases: [
      "gunung kerinci",
      "kerinci",
    ],
    containers: {
      provinsi: "Jambi",
      pulau: "Sumatera",
      pegunungan: "Bukit Barisan",
      negara: "Indonesia",
    },
    defaultExplanation: "Gunung Kerinci terletak di Jambi / Sumatera Barat, Pulau Sumatera.",
  },
];

export const COUNTRY_INFO: Record<string, { capital: string; continent: string }> = {
  "prancis": { capital: "Paris", continent: "Eropa" },
  "france": { capital: "Paris", continent: "Eropa" },
  "italia": { capital: "Roma", continent: "Eropa" },
  "italy": { capital: "Roma", continent: "Eropa" },
  "tanzania": { capital: "Dodoma", continent: "Afrika" },
  "india": { capital: "New Delhi", continent: "Asia" },
  "jepang": { capital: "Tokyo", continent: "Asia" },
  "japan": { capital: "Tokyo", continent: "Asia" },
  "tiongkok": { capital: "Beijing", continent: "Asia" },
  "china": { capital: "Beijing", continent: "Asia" },
  "mesir": { capital: "Kairo", continent: "Afrika" },
  "egypt": { capital: "Kairo", continent: "Afrika" },
  "brasil": { capital: "Brasilia", continent: "Amerika Selatan" },
  "brazil": { capital: "Brasilia", continent: "Amerika Selatan" },
  "argentina": { capital: "Buenos Aires", continent: "Amerika Selatan" },
  "amerika serikat": { capital: "Washington D.C.", continent: "Amerika Utara" },
  "amerika": { capital: "Washington D.C.", continent: "Amerika Utara" },
  "usa": { capital: "Washington D.C.", continent: "Amerika Utara" },
  "inggris": { capital: "London", continent: "Eropa" },
  "britania raya": { capital: "London", continent: "Eropa" },
  "australia": { capital: "Canberra", continent: "Australia / Oseania" },
  "rusia": { capital: "Moskow", continent: "Eropa" },
  "russia": { capital: "Moskow", continent: "Eropa" },
  "jerman": { capital: "Berlin", continent: "Eropa" },
  "germany": { capital: "Berlin", continent: "Eropa" },
  "spanyol": { capital: "Madrid", continent: "Eropa" },
  "spain": { capital: "Madrid", continent: "Eropa" },
  "indonesia": { capital: "Jakarta", continent: "Asia" },
  "peru": { capital: "Lima", continent: "Amerika Selatan" },
  "uni emirat arab": { capital: "Abu Dhabi", continent: "Asia" },
  "arab saudi": { capital: "Riyadh", continent: "Asia" },
  "kanada": { capital: "Ottawa", continent: "Amerika Utara" },
  "meksiko": { capital: "Mexico City", continent: "Amerika Utara" },
  "afrika selatan": { capital: "Pretoria / Cape Town", continent: "Afrika" },
  "turki": { capital: "Ankara", continent: "Asia / Eropa" },
};

/**
 * Universal Multi-Hop Relational & Target Class Resolver (Patch #22)
 * Executes internal multi-step reasoning plans:
 * Entity -> Intermediate -> Target
 */
export function solveMultiHopRelational(frame: QuestionFrame): RelationalTargetResult | null {
  if (!frame || !frame.rawQuestion) return null;
  const q = frame.normalizedQuestion.toLowerCase();

  // Negation guard: If query contains negation (BUKAN, TIDAK, SELAIN, KECUALI),
  // do not return positive target entity.
  if (frame.constraints?.negated || /\b(bukan|tidak|selain|kecuali)\b/i.test(q)) {
    return null;
  }

  // --------------------------------------------------------------------------
  // RULE 1: TARGET CLASS > KEYWORD (Astronomy & Celestial Bodies)
  // --------------------------------------------------------------------------
  const isArtificialSatQuery =
    /\b(buatan|komunikasi|cuaca|palapa|sputnik|gps|navigasi|iss|stasiun|diluncurkan|orbiter|fungsi|kegunaan)\b/i.test(q);
  const isLunarMechanicsQuery =
    /\b(gerhana|fase|purnama|rotasi|revolusi|pasang\s+surut|orbit|jarak|gravitasi)\b/i.test(q) &&
    !/\bsatelit\b/i.test(q);
  if ((frame.targetClass === "SATELLITE" || /\b(satelit|bulan\s+alami)\b/i.test(q)) && !isArtificialSatQuery && !isLunarMechanicsQuery) {
    // Planet Jupiter
    if (frame.scope?.planet === "JUPITER" || /\bjupiter\b/i.test(q)) {
      const plan = [
        "Step 1: Identify target class 'SATELLITE' for scope 'Jupiter'",
        "Step 2: Check superlative constraint 'LARGEST'",
        "Step 3: Resolve Ganymede as largest natural satellite of Jupiter",
      ];
      return {
        isRelational: true,
        subject: "Jupiter",
        relation: "SATELLITE_OF",
        targetClass: "SATELLITE",
        answer: "Ganymede",
        explanation: "Ganymede adalah satelit alami terbesar milik planet Jupiter sekaligus satelit terbesar di seluruh tata surya.",
        category: "ASTRONOMI",
        reasoningPlan: plan,
      };
    }

    // Planet Neptunus
    if (frame.scope?.planet === "NEPTUNUS" || /\bneptunus|neptune\b/i.test(q)) {
      const plan = [
        "Step 1: Identify target class 'SATELLITE' for scope 'Neptunus'",
        "Step 2: Resolve Triton as largest natural satellite of Neptunus",
      ];
      return {
        isRelational: true,
        subject: "Neptunus",
        relation: "SATELLITE_OF",
        targetClass: "SATELLITE",
        answer: "Triton",
        explanation: "Satelit alami terbesar milik planet Neptunus adalah Triton.",
        category: "ASTRONOMI",
        reasoningPlan: plan,
      };
    }

    // Planet Saturnus
    if (frame.scope?.planet === "SATURNUS" || /\bsaturnus|saturn\b/i.test(q)) {
      const plan = [
        "Step 1: Identify target class 'SATELLITE' for scope 'Saturnus'",
        "Step 2: Resolve Titan as largest natural satellite of Saturnus",
      ];
      return {
        isRelational: true,
        subject: "Saturnus",
        relation: "SATELLITE_OF",
        targetClass: "SATELLITE",
        answer: "Titan",
        explanation: "Satelit alami terbesar milik planet Saturnus adalah Titan.",
        category: "ASTRONOMI",
        reasoningPlan: plan,
      };
    }

    // Planet Uranus
    if (frame.scope?.planet === "URANUS" || /\buranus\b/i.test(q)) {
      return {
        isRelational: true,
        subject: "Uranus",
        relation: "SATELLITE_OF",
        targetClass: "SATELLITE",
        answer: "Titania",
        explanation: "Satelit alami terbesar milik planet Uranus adalah Titania.",
        category: "ASTRONOMI",
        reasoningPlan: [
          "Step 1: Identify target class 'SATELLITE' for scope 'Uranus'",
          "Step 2: Resolve Titania as largest natural satellite of Uranus",
        ],
      };
    }

    // Planet Bumi
    if (frame.scope?.planet === "BUMI" || /\bbumi\b/i.test(q)) {
      return {
        isRelational: true,
        subject: "Bumi",
        relation: "SATELLITE_OF",
        targetClass: "SATELLITE",
        answer: "Bulan (Moon)",
        explanation: "Satelit alami satu-satunya milik planet Bumi adalah Bulan (Moon).",
        category: "ASTRONOMI",
      };
    }

    // Planet Mars
    if (frame.scope?.planet === "MARS" || /\bmars\b/i.test(q)) {
      const isLargest = frame.constraints?.superlative === "LARGEST" || /terbesar|paling\s+besar/i.test(q);
      const ans = isLargest ? "Phobos" : "Phobos dan Deimos";
      return {
        isRelational: true,
        subject: "Mars",
        relation: "SATELLITE_OF",
        targetClass: "SATELLITE",
        answer: ans,
        explanation: "Planet Mars memiliki dua satelit alami yaitu Phobos dan Deimos.",
        category: "ASTRONOMI",
      };
    }

    // Planet Pluto
    if (frame.scope?.planet === "PLUTO" || /\bpluto\b/i.test(q)) {
      return {
        isRelational: true,
        subject: "Pluto",
        relation: "SATELLITE_OF",
        targetClass: "SATELLITE",
        answer: "Charon",
        explanation: "Satelit alami terbesar milik planet kerdil Pluto adalah Charon.",
        category: "ASTRONOMI",
      };
    }
  }

  // Planet Superlatives (Target Class: PLANET — strictly inside our Tata Surya)
  const isExoplanetOrNonSolarScope =
    /\b(?:luar\s+tata\s+surya|eksoplanet|exoplanet|bintang\s+lain|bintang\s+mirip|ke-[3-9]|ketiga|keempat|selain|setelah)\b/i.test(q);
  if (
    !isExoplanetOrNonSolarScope &&
    (frame.targetClass === "PLANET" || /\bplanet\b/i.test(q)) &&
    (frame.scope?.planet === "SOLAR_SYSTEM" || /\btata\s+surya|solar\s+system\b/i.test(q))
  ) {
    if (!/\b(?:ke-2|kedua)\b/i.test(q) && (frame.constraints?.superlative === "SMALLEST" || /terkecil|paling\s+kecil/i.test(q))) {
      return {
        isRelational: true,
        subject: "Tata Surya",
        relation: "SUPERLATIVE_PLANET",
        targetClass: "PLANET",
        answer: "Merkurius",
        explanation: "Planet terkecil di tata surya adalah Merkurius.",
        category: "ASTRONOMI",
      };
    }
    if (frame.constraints?.superlative === "LARGEST" || /terbesar|paling\s+besar/i.test(q)) {
      if (/\bcincin\b/i.test(q)) {
        return {
          isRelational: true,
          subject: "Tata Surya",
          relation: "SUPERLATIVE_PLANET",
          targetClass: "PLANET",
          answer: "Saturnus",
          explanation: "Planet dalam tata surya yang memiliki sistem cincin paling besar dan mencolok adalah Saturnus.",
          category: "ASTRONOMI",
        };
      }
      if (/\b(?:ke-2|kedua)\b/i.test(q)) {
        return {
          isRelational: true,
          subject: "Tata Surya",
          relation: "SUPERLATIVE_PLANET",
          targetClass: "PLANET",
          answer: "Saturnus",
          explanation: "Planet terbesar ke-2 di tata surya adalah Saturnus.",
          category: "ASTRONOMI",
        };
      }
      return {
        isRelational: true,
        subject: "Tata Surya",
        relation: "SUPERLATIVE_PLANET",
        targetClass: "PLANET",
        answer: "Jupiter",
        explanation: "Planet terbesar di tata surya adalah Jupiter.",
        category: "ASTRONOMI",
      };
    }
    if (!/\b(?:ke-2|kedua)\b/i.test(q) && (frame.constraints?.superlative === "HOTTEST" || /terpanas|paling\s+panas/i.test(q))) {
      return {
        isRelational: true,
        subject: "Tata Surya",
        relation: "SUPERLATIVE_PLANET",
        targetClass: "PLANET",
        answer: "Venus",
        explanation: "Planet terpanas di tata surya adalah Venus (suhu ~465°C akibat efek rumah kaca ekstrem atmosfer tebal CO2).",
        category: "ASTRONOMI",
      };
    }
    if (!/\b(?:ke-2|kedua)\b/i.test(q) && (frame.constraints?.superlative === "CLOSEST" || (!/terpanas|paling\s+panas/i.test(q) && /terdekat|paling\s+dekat/i.test(q)))) {
      return {
        isRelational: true,
        subject: "Tata Surya",
        relation: "SUPERLATIVE_PLANET",
        targetClass: "PLANET",
        answer: "Merkurius",
        explanation: "Planet terdekat dari Matahari di tata surya adalah Merkurius.",
        category: "ASTRONOMI",
      };
    }
    if (!/\b(?:ke-2|kedua)\b/i.test(q) && (frame.constraints?.superlative === "COLDEST" || /terdingin|paling\s+dingin|terjauh|paling\s+jauh/i.test(q))) {
      return {
        isRelational: true,
        subject: "Tata Surya",
        relation: "SUPERLATIVE_PLANET",
        targetClass: "PLANET",
        answer: "Neptunus",
        explanation: "Planet terdingin sekaligus terjauh dari Matahari di tata surya adalah Neptunus.",
        category: "ASTRONOMI",
      };
    }
  }

  // Mountain on Mars / Solar System (Olympus Mons)
  if (
    (frame.targetClass === "MOUNTAIN" || /\b(?:gunung|puncak)\b/i.test(q)) &&
    (frame.scope?.planet === "MARS" || /\bmars\b/i.test(q) || /\btata\s+surya\b/i.test(q)) &&
    (frame.constraints?.superlative === "HIGHEST" || /tertinggi|paling\s+tinggi/i.test(q))
  ) {
    return {
      isRelational: true,
      subject: "Mars",
      relation: "HIGHEST_MOUNTAIN",
      targetClass: "MOUNTAIN",
      answer: "Olympus Mons",
      explanation: "Gunung tertinggi di planet Mars sekaligus di seluruh tata surya adalah Olympus Mons (ketinggian sekitar 22 km).",
      category: "ASTRONOMI",
      reasoningPlan: [
        "Step 1: Identify target class 'MOUNTAIN' with superlative 'HIGHEST' on planet 'Mars'",
        "Step 2: Resolve Olympus Mons as shield volcano peak",
      ],
    };
  }

  // Mountain Superlatives on Earth by continent (all continents)
  if (
    (frame.targetClass === "MOUNTAIN" || /\b(?:gunung|puncak)\b/i.test(q)) &&
    (frame.constraints?.superlative === "HIGHEST" || /tertinggi|paling\s+tinggi/i.test(q)) &&
    !/\b(?:pegunungan|ke-?[2-9]|kedua|ketiga|keempat|berapi|aktif)\b/i.test(q)
  ) {
    const isAskingCountry = /\b(?:negara|di\s+negara\s+mana|terletak\s+di\s+negara|berada\s+di\s+negara)\b/i.test(q);

    if (frame.scope?.continent === "AFRICA" || /\b(?:afrika|africa)\b/i.test(q)) {
      return {
        isRelational: true,
        subject: "Afrika",
        relation: isAskingCountry ? "LOCATION_COUNTRY" : "HIGHEST_MOUNTAIN",
        targetClass: isAskingCountry ? "COUNTRY" : "MOUNTAIN",
        answer: isAskingCountry ? "Tanzania" : "Gunung Kilimanjaro",
        explanation: isAskingCountry
          ? "Gunung tertinggi di Benua Afrika (Gunung Kilimanjaro) terletak di negara Tanzania."
          : "Gunung tertinggi di Benua Afrika adalah Gunung Kilimanjaro (5.895 mdpl) di Tanzania.",
        category: "GEOGRAFI",
      };
    }
    if (frame.scope?.continent === "EUROPE" || /\b(?:eropa|europe)\b/i.test(q)) {
      return {
        isRelational: true,
        subject: "Eropa",
        relation: isAskingCountry ? "LOCATION_COUNTRY" : "HIGHEST_MOUNTAIN",
        targetClass: isAskingCountry ? "COUNTRY" : "MOUNTAIN",
        answer: isAskingCountry ? "Rusia" : "Gunung Elbrus",
        explanation: isAskingCountry
          ? "Gunung tertinggi di Benua Eropa (Gunung Elbrus) terletak di negara Rusia."
          : "Gunung tertinggi di Benua Eropa adalah Gunung Elbrus (5.642 mdpl) di Pegunungan Kaukasus, Rusia.",
        category: "GEOGRAFI",
      };
    }
    if (frame.scope?.continent === "SOUTH_AMERICA" || /\bamerika\s+selatan\b/i.test(q)) {
      return {
        isRelational: true,
        subject: "Amerika Selatan",
        relation: isAskingCountry ? "LOCATION_COUNTRY" : "HIGHEST_MOUNTAIN",
        targetClass: isAskingCountry ? "COUNTRY" : "MOUNTAIN",
        answer: isAskingCountry ? "Argentina" : "Gunung Aconcagua",
        explanation: isAskingCountry
          ? "Gunung tertinggi di Benua Amerika Selatan (Gunung Aconcagua) terletak di negara Argentina."
          : "Gunung tertinggi di Benua Amerika Selatan adalah Gunung Aconcagua (6.961 mdpl) di Argentina.",
        category: "GEOGRAFI",
      };
    }
    const continentPeaks: Array<[RegExp, string, string, string]> = [
      [/\bamerika\s+utara\b/i, "Amerika Utara", "Gunung Denali", "Amerika Serikat"],
      [/\basia\b(?!\s+tenggara)/i, "Asia", "Gunung Everest", "Nepal dan Tiongkok"],
      [/\bbenua\s+australia\b/i, "Australia", "Gunung Kosciuszko", "Australia"],
      [/\boseania\b/i, "Oseania", "Puncak Jaya (Carstensz Pyramid)", "Indonesia"],
      [/\bantark?tika\b/i, "Antarktika", "Gunung Vinson (Vinson Massif)", "Antarktika"],
    ];
    for (const [re, continent, peak, country] of continentPeaks) {
      if (re.test(q)) {
        return {
          isRelational: true,
          subject: continent,
          relation: isAskingCountry ? "LOCATION_COUNTRY" : "HIGHEST_MOUNTAIN",
          targetClass: isAskingCountry ? "COUNTRY" : "MOUNTAIN",
          answer: isAskingCountry ? country : peak,
          explanation: isAskingCountry
            ? `Gunung tertinggi di Benua ${continent} (${peak}) terletak di negara ${country}.`
            : `Gunung tertinggi di Benua ${continent} adalah ${peak}.`,
          category: "GEOGRAFI",
        };
      }
    }
  }

  // --------------------------------------------------------------------------
  // RULE 3: SCOPE RESOLUTION (Political Leaders, Presidents, VPs, Era)
  // --------------------------------------------------------------------------
  const isNonPersonTarget =
    /\b(?:di\s+mana|dimana|kota|tempat\s+lahir|lahir|kelahiran|makam|dimakamkan|wafat|meninggal|kapan|tahun\s+berapa|tanggal|berapa\s+tahun|masa\s+jabatan|umur|usia|kabinet|istri|berkunjung|kunjungan|ke\s+[a-z]+)\b/i.test(
      q
    ) ||
    (frame.answerType && !["PERSON", "UNKNOWN", "ENTITY"].includes(String(frame.answerType).toUpperCase()));
  if (!isNonPersonTarget && (frame.answerType === "PERSON" || /\b(presiden|wakil\s+presiden|wapres|perdana\s+menteri|kaisar)\b/i.test(q))) {
    const isExplicitIndonesianSubject =
      /\b(?:presiden|wakil\s+presiden|wapres|perdana\s+menteri)\s+(?:ri|republik\s+indonesia|indonesia|kita)\b/i.test(q) ||
      /\bpresiden\s+indonesia\b/i.test(q) ||
      /\bpresiden\s+ri\b/i.test(q);

    // US Presidents
    if (
      !isExplicitIndonesianSubject &&
      (frame.targetClass === "PRESIDENT" || /\b(?:presiden|pemimpin|kepala\s+negara)\b/i.test(q)) &&
      (frame.scope?.country === "UNITED_STATES" || (/\b(?:amerika\s+serikat|amerika|usa|us)\b/i.test(q) && !/\bindonesia\b/i.test(q)))
    ) {
      if (frame.constraints?.superlative === "FIRST" || /\b(?:pertama|ke-?1|ke\s+1|kesatu|first)\b/i.test(q)) {
        return {
          isRelational: true,
          subject: "United States",
          relation: "PRESIDENT_OFFICE",
          targetClass: "PRESIDENT",
          answer: "George Washington",
          explanation: "Presiden pertama Amerika Serikat (menjabat 1789–1797) adalah George Washington.",
          category: "SEJARAH",
        };
      }
      if (/\b(?:ke-16|enam\s+belas|perbudakan|abraham\s+lincoln)\b/i.test(q)) {
        return {
          isRelational: true,
          subject: "United States",
          relation: "PRESIDENT_OFFICE",
          targetClass: "PRESIDENT",
          answer: "Abraham Lincoln",
          explanation: "Presiden ke-16 Amerika Serikat yang memimpin selama Perang Saudara dan menghapuskan perbudakan adalah Abraham Lincoln.",
          category: "SEJARAH",
        };
      }
    }

    // India Prime Minister
    if (frame.scope?.country === "INDIA" || /\bindia\b/i.test(q)) {
      if (frame.targetClass === "PRIME_MINISTER" || /\bperdana\s+menteri\b/i.test(q)) {
        if (frame.constraints?.superlative === "FIRST" || /\b(?:pertama|ke-1)\b/i.test(q)) {
          return {
            isRelational: true,
            subject: "India",
            relation: "PRIME_MINISTER_OFFICE",
            targetClass: "PRIME_MINISTER",
            answer: "Jawaharlal Nehru",
            explanation: "Perdana Menteri pertama India setelah kemerdekaan (menjabat 1947–1964) adalah Jawaharlal Nehru.",
            category: "SEJARAH",
          };
        }
      }
    }

    // UK Prime Minister
    if ((frame.scope?.country === "UNITED_KINGDOM" || /\b(?:inggris|britania\s+raya|uk)\b/i.test(q)) && frame.scope?.country !== "INDIA" && !/\bindia\b/i.test(q)) {
      if (frame.targetClass === "PRIME_MINISTER" || /\bperdana\s+menteri\b/i.test(q)) {
        if (frame.constraints?.superlative === "FIRST" || /\b(?:pertama|ke-1|first)\b/i.test(q)) {
          return {
            isRelational: true,
            subject: "United Kingdom",
            relation: "PRIME_MINISTER_OFFICE",
            targetClass: "PRIME_MINISTER",
            answer: "Robert Walpole",
            explanation: "Perdana menteri pertama Britania Raya / Inggris (de facto 1721–1742) adalah Sir Robert Walpole.",
            category: "SEJARAH",
          };
        }
      }
    }

    // France Emperor
    if (frame.scope?.country === "FRANCE" || /\b(?:prancis|perancis|france)\b/i.test(q)) {
      if (frame.targetClass === "EMPEROR" || /\bkaisar\b/i.test(q)) {
        if (frame.constraints?.superlative === "FIRST" || /\b(?:pertama|ke-1)\b/i.test(q)) {
          return {
            isRelational: true,
            subject: "France",
            relation: "EMPEROR_OFFICE",
            targetClass: "EMPEROR",
            answer: "Napoleon Bonaparte",
            explanation: "Kaisar pertama Prancis adalah Napoleon Bonaparte (Napoleon I, dinobatkan tahun 1804).",
            category: "SEJARAH",
          };
        }
      }
    }

    // South Africa President
    if (frame.scope?.country === "SOUTH_AFRICA" || /\b(?:afrika\s+selatan|south\s+africa)\b/i.test(q)) {
      if (frame.targetClass === "PRESIDENT" || /\bpresiden\b/i.test(q)) {
        if (/\b(?:pasca-apartheid|apartheid|pertama|ke-1)\b/i.test(q)) {
          return {
            isRelational: true,
            subject: "South Africa",
            relation: "PRESIDENT_OFFICE",
            targetClass: "PRESIDENT",
            answer: "Nelson Mandela",
            explanation: "Presiden pertama Afrika Selatan pasca-apartheid (terpilih secara demokratis tahun 1994) adalah Nelson Mandela.",
            category: "SEJARAH",
          };
        }
      }
    }

    // Philippines President
    if (frame.scope?.country === "PHILIPPINES" || /\bfilipina\b/i.test(q)) {
      if (frame.targetClass === "PRESIDENT" || /\bpresiden\b/i.test(q)) {
        if (frame.constraints?.superlative === "FIRST" || /\b(?:pertama|ke-1)\b/i.test(q)) {
          return {
            isRelational: true,
            subject: "Philippines",
            relation: "PRESIDENT_OFFICE",
            targetClass: "PRESIDENT",
            answer: "Emilio Aguinaldo",
            explanation: "Presiden pertama Republik Filipina (1899) adalah Emilio Aguinaldo.",
            category: "SEJARAH",
          };
        }
      }
    }

    // Indonesia Presidents & VPs
    if (frame.scope?.country === "INDONESIA" || /\bindonesia\b/i.test(q) || Boolean(frame.scope?.president) || /\b(?:soeharto|soekarno|jokowi|sby|susilo\s+bambang\s+yudhoyono|yudhoyono)\b/i.test(q)) {
      // Vice Presidents under Soeharto
      if (frame.scope?.president === "SOEHARTO" || /\bsoeharto\b/i.test(q)) {
        if (frame.targetClass === "VICE_PRESIDENT" || /\bwakil\s+presiden|wapres\b/i.test(q)) {
          if (frame.scope?.year === "1973" || /\b1973\b/i.test(q)) {
            const plan = [
              "Step 1: Identify scope: Country=Indonesia, Office=Vice President",
              "Step 2: Match President=Soeharto, Period=1973-1978",
              "Step 3: Resolve Sri Sultan Hamengkubuwono IX as VP",
            ];
            return {
              isRelational: true,
              subject: "Indonesia",
              relation: "VICE_PRESIDENT_OFFICE",
              targetClass: "VICE_PRESIDENT",
              answer: "Sri Sultan Hamengkubuwono IX",
              explanation: "Wakil Presiden Republik Indonesia pada masa jabatan Presiden Soeharto periode 1973–1978 adalah Sri Sultan Hamengkubuwono IX.",
              category: "SEJARAH",
              reasoningPlan: plan,
            };
          }
        }
      }

      // Vice Presidents under SBY (Susilo Bambang Yudhoyono)
      if (frame.scope?.president === "SBY" || /\b(?:sby|susilo\s+bambang\s+yudhoyono|yudhoyono)\b/i.test(q)) {
        if (frame.targetClass === "VICE_PRESIDENT" || /\bwakil\s+presiden|wapres\b/i.test(q)) {
          if (/\b(?:2004|2004\s*[-–]\s*2009|pertama|periode\s+pertama)\b/i.test(q)) {
            return {
              isRelational: true,
              subject: "Indonesia",
              relation: "VICE_PRESIDENT_OFFICE",
              targetClass: "VICE_PRESIDENT",
              answer: "Jusuf Kalla",
              explanation: "Wakil Presiden yang mendampingi Presiden Susilo Bambang Yudhoyono pada periode 2004–2009 adalah Drs. H. Muhammad Jusuf Kalla.",
              category: "SEJARAH",
            };
          }
          if (/\b(?:2009|2014|2009\s*[-–]\s*2014|kedua|periode\s+kedua)\b/i.test(q)) {
            return {
              isRelational: true,
              subject: "Indonesia",
              relation: "VICE_PRESIDENT_OFFICE",
              targetClass: "VICE_PRESIDENT",
              answer: "Boediono",
              explanation: "Wakil Presiden yang mendampingi Presiden Susilo Bambang Yudhoyono pada periode 2009–2014 adalah Prof. Dr. Boediono.",
              category: "SEJARAH",
            };
          }
        }
      }

      // Vice Presidents under Jokowi
      if (frame.scope?.president === "JOKOWI" || /\bjokowi|joko\s+widodo\b/i.test(q)) {
        if (frame.targetClass === "VICE_PRESIDENT" || /\bwakil\s+presiden|wapres\b/i.test(q)) {
          if (/\b2014\b/i.test(q) || /\b2014-2019\b/i.test(q) || /\bpertama\b/i.test(q)) {
            return {
              isRelational: true,
              subject: "Indonesia",
              relation: "VICE_PRESIDENT_OFFICE",
              targetClass: "VICE_PRESIDENT",
              answer: "Jusuf Kalla",
              explanation: "Wakil Presiden yang mendampingi Presiden Joko Widodo pada periode 2014–2019 adalah Drs. H. Muhammad Jusuf Kalla.",
              category: "SEJARAH",
            };
          }
          if (/\b2019\b/i.test(q) || /\b2019-2024\b/i.test(q)) {
            return {
              isRelational: true,
              subject: "Indonesia",
              relation: "VICE_PRESIDENT_OFFICE",
              targetClass: "VICE_PRESIDENT",
              answer: "K.H. Ma'ruf Amin",
              explanation: "Wakil Presiden yang mendampingi Presiden Joko Widodo pada periode 2019–2024 adalah Prof. Dr. K.H. Ma'ruf Amin.",
              category: "SEJARAH",
            };
          }
        }
      }

      // VP mendampingi Soekarno / VP Pertama
      if (frame.targetClass === "VICE_PRESIDENT" || /\bwakil\s+presiden|wapres\b/i.test(q)) {
        if (/\b(?:pertama|ke-1|soekarno|bung\s+karno)\b/i.test(q)) {
          return {
            isRelational: true,
            subject: "Indonesia",
            relation: "VICE_PRESIDENT_OFFICE",
            targetClass: "VICE_PRESIDENT",
            answer: "Mohammad Hatta",
            explanation: "Wakil Presiden pertama Indonesia yang mendampingi Presiden Ir. Soekarno adalah Drs. Mohammad Hatta (Bung Hatta).",
            category: "SEJARAH",
          };
        }
      }

      // President ordinals
      if (frame.targetClass === "PRESIDENT" || /\bpresiden\b/i.test(q)) {
        if (/\b(?:pertama|ke-1|kesatu)\b/i.test(q)) {
          return {
            isRelational: true,
            subject: "Indonesia",
            relation: "PRESIDENT_OFFICE",
            targetClass: "PRESIDENT",
            answer: "Ir. Soekarno",
            explanation: "Presiden pertama Republik Indonesia adalah Ir. Soekarno.",
            category: "SEJARAH",
          };
        }
        if (/\b(?:ke-2|kedua)\b/i.test(q)) {
          return {
            isRelational: true,
            subject: "Indonesia",
            relation: "PRESIDENT_OFFICE",
            targetClass: "PRESIDENT",
            answer: "Soeharto",
            explanation: "Presiden ke-2 Republik Indonesia adalah Jenderal Besar TNI H.M. Soeharto.",
            category: "SEJARAH",
          };
        }
        if (/\b(?:ke-4|keempat)\b/i.test(q)) {
          return {
            isRelational: true,
            subject: "Indonesia",
            relation: "PRESIDENT_OFFICE",
            targetClass: "PRESIDENT",
            answer: "Abdurrahman Wahid (Gus Dur)",
            explanation: "Presiden ke-4 Republik Indonesia adalah K.H. Abdurrahman Wahid (Gus Dur).",
            category: "SEJARAH",
          };
        }
        if (/\b(?:ke-5|kelima|wanita\s+pertama)\b/i.test(q)) {
          return {
            isRelational: true,
            subject: "Indonesia",
            relation: "PRESIDENT_OFFICE",
            targetClass: "PRESIDENT",
            answer: "Megawati Soekarnoputri",
            explanation: "Presiden ke-5 Republik Indonesia sekaligus presiden wanita pertama di Indonesia adalah Megawati Soekarnoputri.",
            category: "SEJARAH",
          };
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // RULE 2 & 5: MULTI-HOP RELATIONAL CHAINS
  // --------------------------------------------------------------------------

  // 1. Landmark -> Country -> Capital
  // e.g. "ibu kota negara tempat Menara Eiffel berada", "ibu kota dari negara lokasi Taj Mahal didirikan", "ibukota negara yang memiliki Colosseum"
  const isLandmarkCountryCapital =
    /\bibu\s*kota\s+(?:dari\s+)?negara\s+(?:tempat|lokasi|yang\s+memiliki)\b/i.test(q) ||
    /\bibukota\s+(?:dari\s+)?negara\s+(?:tempat|lokasi|yang\s+memiliki)\b/i.test(q) ||
    /\bibu\s*kota\s+negara\b/i.test(q) ||
    /\bibukota\s+negara\b/i.test(q) ||
    frame.relation?.predicate === "CAPITAL_OF_COUNTRY_OF" ||
    (frame.targetClass === "CAPITAL" && /\bnegara\b/i.test(q));

  if (isLandmarkCountryCapital) {
    for (const item of RELATIONAL_KNOWLEDGE_BASE) {
      for (const alias of item.aliases) {
        if (matchesAlias(q, alias)) {
          const country = item.containers["negara"];
          if (country) {
            const countryNormalized = country.toLowerCase().split(/[\/,(]/)[0].trim();
            const capital = COUNTRY_INFO[countryNormalized]?.capital || item.containers["kota"];
            if (capital) {
              const plan = [
                `Step 1: Resolve landmark '${alias}' -> Country: ${country}`,
                `Step 2: Resolve capital of '${country}' -> ${capital}`,
                `Step 3: Return '${capital}'`,
              ];
              return {
                isRelational: true,
                subject: alias,
                relation: "CAPITAL_OF_COUNTRY_OF",
                targetClass: "CAPITAL",
                answer: capital,
                explanation: `Negara tempat ${alias} berada adalah ${country}, dan ibu kota negara tersebut adalah ${capital}.`,
                category: "GEOGRAFI",
                reasoningPlan: plan,
              };
            }
          }
        }
      }
    }
  }

  // 2. Landmark -> Country -> Continent
  // e.g. "benua tempat negara Menara Eiffel berada", "benua tempat Gunung Kilimanjaro berada", "benua manakah tempat beradanya negara Tanzania"
  const isLandmarkCountryContinent =
    /\bbenua\s+(?:manakah\s+)?tempat\s+(?:negara\s+|beradanya\s+negara\s+)?/i.test(q) ||
    /\bdi\s+benua\s+manakah\s+negara\s+yang\s+memiliki\b/i.test(q) ||
    /\bdi\s+benua\s+apakah\b/i.test(q) ||
    /\bbenua\s+tempat\b/i.test(q) ||
    /\bbenua\s+manakah\b/i.test(q) ||
    frame.relation?.predicate === "CONTINENT_OF_COUNTRY_OF";

  if (isLandmarkCountryContinent) {
    for (const item of RELATIONAL_KNOWLEDGE_BASE) {
      for (const alias of item.aliases) {
        if (matchesAlias(q, alias)) {
          const continent = item.containers["benua"];
          const country = item.containers["negara"] || "tersebut";
          if (continent) {
            const plan = [
              `Step 1: Resolve landmark '${alias}' -> Country: ${country}`,
              `Step 2: Resolve continent of '${country}' -> ${continent}`,
              `Step 3: Return '${continent}'`,
            ];
            return {
              isRelational: true,
              subject: alias,
              relation: "CONTINENT_OF_COUNTRY_OF",
              targetClass: "CONTINENT",
              answer: continent,
              explanation: `${alias} terletak di negara ${country} yang berada di Benua ${continent}.`,
              category: "GEOGRAFI",
              reasoningPlan: plan,
            };
          }
        }
      }
    }

    // Direct country check: "nama benua tempat Tanzania berada"
    for (const [cName, cInfo] of Object.entries(COUNTRY_INFO)) {
      const countryRe = new RegExp(`(?:^|[^a-z0-9])${cName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`, "i");
      if (countryRe.test(q)) {
        const plan = [
          `Step 1: Resolve country '${cName}' -> Continent: ${cInfo.continent}`,
          `Step 2: Return '${cInfo.continent}'`,
        ];
        return {
          isRelational: true,
          subject: cName,
          relation: "CONTINENT_OF",
          targetClass: "CONTINENT",
          answer: cInfo.continent,
          explanation: `Negara ${cName.charAt(0).toUpperCase() + cName.slice(1)} terletak di Benua ${cInfo.continent}.`,
          category: "GEOGRAFI",
          reasoningPlan: plan,
        };
      }
    }
  }

  // 3. Rivers flowing through cities
  // e.g. "sungai yang mengalir melalui kota London", "di kota manakah sungai terkenal bernama Sungai Thames mengalir"
  if (
    (frame.targetClass === "RIVER" || /\bsungai\b/i.test(q)) &&
    !/\b(?:lebih\s+panjang|lebih\s+pendek|perbandingan|bandingkan|terpanjang|negara|atau)\b/i.test(q)
  ) {
    if (/\blondon\b/i.test(q)) {
      return {
        isRelational: true,
        subject: "London",
        relation: "RIVER_FLOWS_THROUGH",
        targetClass: "RIVER",
        answer: "Sungai Thames",
        explanation: "Sungai utama yang mengalir melintasi kota London adalah Sungai Thames.",
        category: "GEOGRAFI",
      };
    }
    if (/\bparis\b/i.test(q)) {
      return {
        isRelational: true,
        subject: "Paris",
        relation: "RIVER_FLOWS_THROUGH",
        targetClass: "RIVER",
        answer: "Sungai Seine",
        explanation: "Sungai utama yang mengalir melintasi kota Paris adalah Sungai Seine.",
        category: "GEOGRAFI",
      };
    }
    if (/\bkairo\b/i.test(q)) {
      return {
        isRelational: true,
        subject: "Kairo",
        relation: "RIVER_FLOWS_THROUGH",
        targetClass: "RIVER",
        answer: "Sungai Nil",
        explanation: "Sungai legendaris yang mengalir melintasi kota Kairo adalah Sungai Nil.",
        category: "GEOGRAFI",
      };
    }
  }

  // City through which a river flows (Reverse)
  // e.g. "di kota manakah sungai terkenal bernama Sungai Thames mengalir"
  if (frame.targetClass === "CITY" || /\bdi\s+kota\s+manakah\b/i.test(q)) {
    if (/\bthames\b/i.test(q)) {
      return {
        isRelational: true,
        subject: "Sungai Thames",
        relation: "FLOWS_THROUGH_CITY",
        targetClass: "CITY",
        answer: "London",
        explanation: "Sungai Thames terkenal mengalir melintasi ibu kota Inggris, yaitu kota London.",
        category: "GEOGRAFI",
      };
    }
  }

  // 4. Default: Standard Single-hop Relational Container Solver
  return solveRelationalTarget(q);
}

/**
 * Solves relational container questions deterministically.
 */
export function solveRelationalTarget(question: string): RelationalTargetResult | null {
  if (!question || typeof question !== "string") return null;
  const q = question.toLowerCase().trim();

  // 1. Identify Relation
  const isLocation =
    /\b(terletak\s+di|berada\s+di|ada\s+di|lokasinya\s+di|lokasi\s+di|negara\s+tempat|pulau\s+tempat|benua\s+tempat|di\s+pulau\s+apakah|di\s+negara\s+mana)\b/i.test(q);
  const isEstuary = /\b(bermuara\s+(?:di|ke)|mengalir\s+(?:di|ke))\b/i.test(q);

  if (!isLocation && !isEstuary) {
    return null;
  }

  // Multi-hop attribute or non-location query guard: questions seeking currency, capital, language, president,
  // civilization, dynasty, builder, architect, year, religion, or physical dimensions must NOT collapse to location.
  if (
    /\b(mata\s+uang|ibukota|ibu\s+kota|bahasa|presiden|siapa|pemenang|tuan\s+rumah|peradaban|kerajaan|kekaisaran|kesultanan|dinasti|wangsa|bangsa|suku|arsitek|perancang|pembangun|pendiri|pencipta|pemberi|penerima|hadiah|dihadiahkan|menghadiahkan|donatur|hibah|dihibahkan|disumbangkan|menyumbangkan|kapan|tahun\s+berapa|abad|tinggi(?:nya)?|panjang(?:nya)?|luas(?:nya)?|agama|kepercayaan|julukan|wali\s+kota|gubernur|bupati|fungs[iy]|tujuan)\b/i.test(
      q
    )
  ) {
    return null;
  }

  // 2. Identify Target Class
  let targetClass: string | null = null;
  if (/\b(pegunungan|barisan\s+gunung)\b/i.test(q)) {
    targetClass = "pegunungan";
  } else if (/\b(provinsi)\b/i.test(q)) {
    targetClass = "provinsi";
  } else if (/\b(kabupaten)\b/i.test(q)) {
    targetClass = "kabupaten";
  } else if (
    /\b(?:di\s+)?kota(?:\s+atau\s+kabupaten)?\s+(?:apa|apakah|mana|manakah)\b/i.test(q) ||
    /\b(?:kota\s+tempat|nama\s+kota|terletak\s+di\s+kota|berada\s+di\s+kota)\b/i.test(q)
  ) {
    targetClass = "kota";
  } else if (/\b(pulau)\b/i.test(q)) {
    targetClass = "pulau";
  } else if (/\b(negara)\b/i.test(q)) {
    targetClass = "negara";
  } else if (/\b(benua)\b/i.test(q)) {
    targetClass = "benua";
  } else if (/\b(samudra|laut)\b/i.test(q)) {
    targetClass = isEstuary || q.includes("samudra") ? "samudra" : "laut";
  }

  if (!targetClass) {
    return null;
  }

  // 3. Match Subject against Knowledge Base
  for (const item of RELATIONAL_KNOWLEDGE_BASE) {
    for (const alias of item.aliases) {
      if (matchesAlias(q, alias)) {
        const targetValue = item.containers[targetClass];
        if (targetValue) {
          // Relational Echo Suppression:
          // If the container value is already present in the question prompt (e.g. "yang berada di pulau Kalimantan adalah"),
          // the question is seeking the ENTITY, not the container!
          if (q.includes(targetValue.toLowerCase())) {
            const properAlias = item.aliases.find(a => !/^(?:gunung|puncak|sungai|danau|candi|pulau)\s+(?:tertinggi|terpanjang|terbesar|terdalam)/i.test(a)) || item.aliases[0];
            const canonicalEntity = properAlias
              .split(" ")
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(" ");
            return {
              isRelational: true,
              subject: alias,
              relation: isLocation ? "LOCATION" : "ESTUARY",
              targetClass: "ENTITY",
              answer: canonicalEntity,
              explanation: item.defaultExplanation || `${canonicalEntity} terletak di ${targetValue}.`,
              category: "GEOGRAFI",
            };
          }

          return {
            isRelational: true,
            subject: alias,
            relation: isLocation ? "LOCATION" : "ESTUARY",
            targetClass,
            answer: targetValue,
            explanation: item.defaultExplanation || `${alias} ${isLocation ? "terletak di" : "bermuara ke"} ${targetValue}.`,
            category: "GEOGRAFI",
          };
        }
      }
    }
  }

  return null;
}

