/**
 * Structured fact bank (architecture stage 2, expanded before stage 3).
 *
 * Categories: historical Indonesian polities (CAPITAL), famous landmarks
 * (GIFTED_BY / GIFT_RECIPIENT / LOCATED_IN / DYNASTY), organelle/organ
 * function both directions (PERFORMED_BY_* vs FUNCTION), and a bounded
 * country set (CAPITAL / CURRENCY / OFFICIAL_LANGUAGE) — the classes proven to
 * swap relation owner in false-positive benchmarks. A fact may answer locally
 * only when the stage-1 target parser is confident, the relation owner matches
 * the relation, the entity alias matches exactly, and the record is sourced,
 * verified, and not expired. Everything else abstains so the legacy local
 * bank / external routing decides. This is not the stage-3 mandatory gate:
 * legacy local answers outside the fact bank are untouched.
 */

import type { QuestionTarget } from "../questionTargetParser";
import { expectedAnswerForGate, findFactChoiceIndexes } from "./factBankReasoning";
import { PROVINCE_FACTS, COUNTRY_EXPANSION_FACTS } from "./factBankProvincesCountries";
import { INVENTOR_FACTS, PAINTING_FACTS, INSTRUMENT_FACTS, REGIONAL_CULTURE_FACTS } from "./factBankCulture";
import { ELEMENT_FACTS, SI_UNIT_FACTS, GEOGRAPHY_FACTS } from "./factBankScienceGeo";
import { SONG_FACTS, NOVEL_FACTS, PANCASILA_FACTS, COMMEMORATION_FACTS, KINGDOM_FOUNDER_FACTS, EVENT_YEAR_FACTS, FIRST_OFFICE_FACTS } from "./factBankHistory";
import { CHEMICAL_FORMULA_FACTS, ATMOSPHERE_FACTS, PLANET_FACTS, ATMOSPHERE_GAS_FACTS } from "./factBankScience2";
import { STANDARD_FORM_FACTS, SYNONYM_FACTS, ANTONYM_FACTS, PROVERB_FACTS, DISH_FACTS } from "./factBankLanguage";
import { CITY_PROVINCE_FACTS } from "./factBankCities";
import { COUNTRY_EXPANSION2_FACTS, CONTINENT_FACTS } from "./factBankCountries2";
import { ELEMENT_EXPANSION_FACTS, ANIMAL_DIET_FACTS, PLANT_FUNCTION_FACTS } from "./factBankScience3";
import { ELEMENT_FINAL_FACTS, PLANET_ORDER_FACTS, WORLD_GEOGRAPHY_FACTS } from "./factBankScience4";
import { TEAM_SIZE_FACTS, GOVERNING_BODY_FACTS } from "./factBankSports";
import { GAMELAN_FACTS, REGIONAL_PHRASE_FACTS, LANDMARK2_FACTS } from "./factBankCulture2";
import { STANDARD_FORM2_FACTS, SYNONYM2_FACTS, ANTONYM2_FACTS } from "./factBankLanguage2";
import { COUNTRY_EXPANSION3_FACTS, CONTINENT2_FACTS } from "./factBankCountries3";
import { ANIMAL_CLASS_FACTS, WORLD_EVENT_YEAR_FACTS, INVENTOR2_FACTS } from "./factBankScience5";

export {
  PROVINCE_FACTS,
  COUNTRY_EXPANSION_FACTS,
  INVENTOR_FACTS, PAINTING_FACTS,
  INSTRUMENT_FACTS,
  REGIONAL_CULTURE_FACTS,
  ELEMENT_FACTS,
  SI_UNIT_FACTS,
  GEOGRAPHY_FACTS,
  SONG_FACTS,
  NOVEL_FACTS,
  PANCASILA_FACTS,
  COMMEMORATION_FACTS,
  KINGDOM_FOUNDER_FACTS,
  EVENT_YEAR_FACTS,
  FIRST_OFFICE_FACTS,
  CHEMICAL_FORMULA_FACTS,
  ATMOSPHERE_FACTS,
  PLANET_FACTS, ATMOSPHERE_GAS_FACTS,
  STANDARD_FORM_FACTS,
  SYNONYM_FACTS,
  ANTONYM_FACTS,
  PROVERB_FACTS,
  DISH_FACTS,
  CITY_PROVINCE_FACTS,
  COUNTRY_EXPANSION2_FACTS,
  CONTINENT_FACTS,
  ELEMENT_EXPANSION_FACTS,
  ANIMAL_DIET_FACTS,
  PLANT_FUNCTION_FACTS,
  ELEMENT_FINAL_FACTS,
  PLANET_ORDER_FACTS,
  WORLD_GEOGRAPHY_FACTS,
  TEAM_SIZE_FACTS,
  GOVERNING_BODY_FACTS,
  GAMELAN_FACTS,
  REGIONAL_PHRASE_FACTS,
  LANDMARK2_FACTS,
  STANDARD_FORM2_FACTS,
  SYNONYM2_FACTS,
  ANTONYM2_FACTS,
  COUNTRY_EXPANSION3_FACTS,
  CONTINENT2_FACTS,
  ANIMAL_CLASS_FACTS,
  WORLD_EVENT_YEAR_FACTS,
  INVENTOR2_FACTS,
};

export interface FactRecord {
  entityId: string;
  entityName: string;
  entityType: string;
  relation: string;
  answer: string;
  answerType: string;
  aliases: string[];
  source: string;
  verifiedAt: string;
  expiresAt?: string;
  confidence: number;
  temporalScope?: string;
  notes?: string;
}

const VERIFIED_AT = "2026-12-24";

export const HISTORICAL_POLITY_FACTS: FactRecord[] = [
  {
    entityId: "majapahit",
    entityName: "Kerajaan Majapahit",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Trowulan",
    answerType: "CITY",
    aliases: ["Majapahit", "Kemaharajaan Majapahit"],
    source: "https://ejournal.brin.go.id/berkalaarkeologi/article/download/5281/3884",
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "historical",
    notes: "Berkala Arkeologi/BRIN: situs Trowulan diyakini bekas ibu kota Majapahit.",
  },
  {
    entityId: "sriwijaya",
    entityName: "Kerajaan Sriwijaya",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Palembang",
    answerType: "CITY",
    aliases: ["Sriwijaya", "Srivijaya", "Sri Vijaya"],
    source: "https://mendel-qa.dev-ext.britannica.com/print/article/439352",
    verifiedAt: VERIFIED_AT,
    confidence: 0.95,
    temporalScope: "historical",
    notes: "Encyclopaedia Britannica (Palembang): capital of Srivijaya 7th to late 12th century; dated/live wording abstains.",
  },
  {
    entityId: "kadiri",
    entityName: "Kerajaan Kadiri",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Daha",
    answerType: "CITY",
    aliases: ["Kadiri", "Kediri", "Kerajaan Kediri", "Panjalu", "Kerajaan Panjalu"],
    source: "https://en.wikipedia.org/wiki/Kediri_(historical_kingdom)",
    verifiedAt: VERIFIED_AT,
    confidence: 0.94,
    temporalScope: "historical",
    notes: "Capital Dahanapura/Daha, near modern Kediri.",
  },
  {
    entityId: "sunda-pajajaran",
    entityName: "Kerajaan Sunda",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Pakuan Pajajaran",
    answerType: "CITY",
    aliases: ["Sunda", "Pajajaran", "Kerajaan Pajajaran", "Sunda Pajajaran"],
    source: "https://repositori.kemendikdasmen.go.id/27405/2/Monografi%20Daerah%20Jawa%20Barat.pdf",
    verifiedAt: VERIFIED_AT,
    confidence: 0.95,
    temporalScope: "historical",
    notes: "Monografi Daerah Jawa Barat (Kemendikdasmen repositori): pusat Pakuan Pajajaran di daerah Bogor.",
  },
  {
    entityId: "banten-sultanate",
    entityName: "Kesultanan Banten",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Surasowan",
    answerType: "CITY",
    aliases: ["Kerajaan Banten", "Kesultanan Banten Lama"],
    source: "https://repositori.kemendikdasmen.go.id/3951/1/archeological%20remains%20of%20banten%20lama.pdf",
    verifiedAt: VERIFIED_AT,
    confidence: 0.94,
    temporalScope: "historical",
    notes: "Archaeological remains of Banten Lama: Surasowan made capital of Banten.",
  },
  {
    entityId: "demak",
    entityName: "Kesultanan Demak",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Bintoro",
    answerType: "CITY",
    aliases: ["Demak", "Kerajaan Demak"],
    source: "https://en.wikipedia.org/wiki/Demak_Sultanate",
    verifiedAt: VERIFIED_AT,
    confidence: 0.93,
    temporalScope: "historical",
    notes: "Wikipedia fallback (no better open source found): capital Bintara/Bintoro, Demak; later moved to Prawata/Pajang, dated wording abstains.",
  },
  {
    entityId: "aceh-darussalam",
    entityName: "Kesultanan Aceh Darussalam",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Banda Aceh",
    answerType: "CITY",
    aliases: ["Aceh Darussalam", "Kesultanan Aceh"],
    source: "https://kesbangpol.bandaacehkota.go.id/2022/04/22/sejarah-kota-banda-aceh/",
    verifiedAt: VERIFIED_AT,
    confidence: 0.95,
    temporalScope: "historical",
    notes: "Pemerintah Kota Banda Aceh: Banda Aceh was capital of Kesultanan Aceh Darussalam (Kutaraja).",
  },
  {
    entityId: "gowa",
    entityName: "Kerajaan Gowa",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Somba Opu",
    answerType: "CITY",
    aliases: ["Gowa", "Kesultanan Gowa", "Gowa-Tallo"],
    source: "https://ejournal.brin.go.id/berkalaarkeologi/article/download/5184/3809",
    verifiedAt: VERIFIED_AT,
    confidence: 0.94,
    temporalScope: "historical",
    notes: "Berkala Arkeologi/BRIN: capital moved to Somba Opu for strategic reasons; earlier Tamalate, dated wording abstains.",
  },
  {
    entityId: "tarumanagara",
    entityName: "Kerajaan Tarumanagara",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Sundapura",
    answerType: "CITY",
    aliases: ["Tarumanagara", "Tarumanegara", "Kerajaan Tarumanegara", "Taruma"],
    source: "https://en.wikipedia.org/wiki/Tarumanagara",
    verifiedAt: VERIFIED_AT,
    confidence: 0.92,
    temporalScope: "historical",
    notes: "Wikipedia fallback: capital Sundapura between modern North Jakarta and Bekasi.",
  },
  {
    entityId: "siak-sri-indrapura",
    entityName: "Kesultanan Siak Sri Indrapura",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Siak Sri Indrapura",
    answerType: "CITY",
    aliases: ["Siak Sri Indrapura", "Siak Sri Inderapura", "Kesultanan Siak"],
    source: "https://dipersip.riau.go.id/post/istana-siak",
    verifiedAt: VERIFIED_AT,
    confidence: 0.94,
    temporalScope: "historical",
    notes: "Dinas Perpustakaan dan Kearsipan Riau: centre moved several times and finally settled at Siak Sri Indrapura; dated wording abstains.",
  },
  {
    entityId: "palembang-darussalam",
    entityName: "Kesultanan Palembang Darussalam",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Palembang",
    answerType: "CITY",
    aliases: ["Palembang Darussalam", "Kesultanan Palembang"],
    source: "https://repositori.kemendikdasmen.go.id/26725/1/FRAGMEN%20PERADABAN%20PALEMBANG%20TEMPO%20DOELOE.pdf",
    verifiedAt: VERIFIED_AT,
    confidence: 0.94,
    temporalScope: "historical",
    notes: "Balai Arkeologi Palembang booklet (Kemendikdasmen repositori): capital of Kesultanan Palembang Darussalam on the Musi.",
  },
  {
    entityId: "singasari",
    entityName: "Kerajaan Singasari",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Kutaraja",
    answerType: "CITY",
    aliases: ["Singasari", "Singhasari", "Singosari", "Tumapel", "Kerajaan Tumapel"],
    source: "https://id.wikipedia.org/wiki/Singhasari",
    verifiedAt: VERIFIED_AT,
    confidence: 0.92,
    temporalScope: "historical",
    notes: "Wikipedia fallback: Tumapel capital first named Kutaraja, renamed Singhasari in 1254; dated wording abstains.",
  },
];

export const LANDMARK_FACTS: FactRecord[] = [
  {
    entityId: "statue-of-liberty",
    entityName: "Patung Liberty",
    entityType: "LANDMARK",
    relation: "GIFTED_BY",
    answer: "Prancis",
    answerType: "COUNTRY",
    aliases: ["Statue of Liberty"],
    source: "https://www.nps.gov/npnh/learn/news/fact-sheet-stli.htm",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "historical",
    notes: "U.S. National Park Service: gift of friendship from the people of France to the people of the United States.",
  },
  {
    entityId: "statue-of-liberty",
    entityName: "Patung Liberty",
    entityType: "LANDMARK",
    relation: "GIFT_RECIPIENT",
    answer: "Amerika Serikat",
    answerType: "COUNTRY",
    aliases: ["Statue of Liberty"],
    source: "https://www.nps.gov/npnh/learn/news/fact-sheet-stli.htm",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "historical",
    notes: "U.S. National Park Service: gift from the people of France to the people of the United States.",
  },
  {
    entityId: "statue-of-liberty",
    entityName: "Patung Liberty",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Amerika Serikat",
    answerType: "COUNTRY",
    aliases: ["Statue of Liberty"],
    source: "https://www.nps.gov/articles/000/statue-of-liberty-tour.htm",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "U.S. National Park Service: located in New York Harbor.",
  },
  {
    entityId: "eiffel-tower",
    entityName: "Menara Eiffel",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Prancis",
    answerType: "COUNTRY",
    aliases: ["Eiffel Tower"],
    source: "https://www.britannica.com/topic/Eiffel-Tower-Paris-France",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "Encyclopaedia Britannica: wrought-iron structure in Paris, France.",
  },
  {
    entityId: "taj-mahal",
    entityName: "Taj Mahal",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "India",
    answerType: "COUNTRY",
    aliases: ["Taj Mahal"],
    source: "https://whc.unesco.org/document/216413",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "UNESCO: Taj Mahal in Agra District, Uttar Pradesh, India.",
  },
  {
    entityId: "taj-mahal",
    entityName: "Taj Mahal",
    entityType: "LANDMARK",
    relation: "DYNASTY",
    answer: "Mughal",
    answerType: "DYNASTY",
    aliases: ["Taj Mahal"],
    source: "https://whc.unesco.org/document/216413",
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "historical",
    notes: "UNESCO: built by Mughal Emperor Shah Jahan.",
  },
  {
    entityId: "borobudur",
    entityName: "Candi Borobudur",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Indonesia",
    answerType: "COUNTRY",
    aliases: ["Borobudur"],
    source: "https://whc.unesco.org/document/217008",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "UNESCO: Borobudur Temple Compounds in Central Java, Indonesia.",
  },
  {
    entityId: "angkor-wat",
    entityName: "Angkor Wat",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Kamboja",
    answerType: "COUNTRY",
    aliases: ["Angkor"],
    source: "https://whc.unesco.org/document/217095",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "UNESCO: Angkor in Cambodia's northern province of Siem Reap, including Angkor Wat.",
  },
  {
    entityId: "colosseum",
    entityName: "Colosseum",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Italia",
    answerType: "COUNTRY",
    aliases: ["Koloseum", "Colosseo"],
    source: "https://whc.unesco.org/en/documents/184164/",
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "static",
    notes: "UNESCO: Colosseum, Historic Centre of Rome (Italy).",
  },
  {
    entityId: "great-wall",
    entityName: "Tembok Besar",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Tiongkok",
    answerType: "COUNTRY",
    aliases: ["Tembok Besar Tiongkok", "Tembok Raksasa", "Great Wall"],
    source: "https://whc.unesco.org/en/list/438",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "UNESCO: Great Wall on the northern border of China.",
  },
  {
    entityId: "pyramids-of-giza",
    entityName: "Piramida Giza",
    entityType: "LANDMARK",
    relation: "LOCATED_IN",
    answer: "Mesir",
    answerType: "COUNTRY",
    aliases: ["Piramida Agung Giza", "Pyramids of Giza"],
    source: "https://whc.unesco.org/en/list/86",
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "UNESCO: Pyramid Fields from Giza to Dahshur, Egypt.",
  },
];

// Organelle/organ: reverse clue (function -> PERFORMED_BY_*) and forward
// function (entity -> FUNCTION) are separate records so the two directions
// can never answer each other. One main school-level function per entity.
function organelleOrganPair(args: {
  id: string;
  name: string;
  kind: "ORGANELLE" | "ORGAN";
  clue: string;
  clueAliases?: string[];
  functionAnswer: string;
  aliases: string[];
  source: string;
  notes: string;
}): FactRecord[] {
  return [
    {
      entityId: `function-${args.id}`,
      entityName: args.clue,
      entityType: args.kind === "ORGANELLE" ? "CELL_FUNCTION" : "BODY_FUNCTION",
      relation: args.kind === "ORGANELLE" ? "PERFORMED_BY_ORGANELLE" : "PERFORMED_BY_ORGAN",
      answer: args.name,
      answerType: args.kind,
      aliases: [args.clue, ...(args.clueAliases || [])],
      source: args.source,
      verifiedAt: VERIFIED_AT,
      confidence: 0.97,
      temporalScope: "static",
      notes: args.notes,
    },
    {
      entityId: args.id,
      entityName: args.name,
      entityType: args.kind,
      relation: "FUNCTION",
      answer: args.functionAnswer,
      answerType: "FUNCTION",
      aliases: args.aliases,
      source: args.source,
      verifiedAt: VERIFIED_AT,
      confidence: 0.97,
      temporalScope: "static",
      notes: args.notes,
    },
  ];
}

export const ORGANELLE_ORGAN_FACTS: FactRecord[] = [
  ...organelleOrganPair({
    id: "mitokondria", name: "Mitokondria", kind: "ORGANELLE",
    clue: "pembentukan ATP",
    clueAliases: ["penghasil energi", "penghasil energi sel", "pembentuk ATP"],
    functionAnswer: "Pembentukan ATP melalui respirasi seluler",
    aliases: ["Mitokondria", "Mitochondria"],
    source: "https://www.ncbi.nlm.nih.gov/sites/books/NBK26882/?report=reader",
    notes: "NCBI Bookshelf (Molecular Biology of the Cell): mitochondria generate most cellular ATP by oxidative phosphorylation.",
  }),
  ...organelleOrganPair({
    id: "kloroplas", name: "Kloroplas", kind: "ORGANELLE",
    clue: "fotosintesis",
    functionAnswer: "Fotosintesis",
    aliases: ["Kloroplas", "Chloroplast"],
    source: "https://www.ncbi.nlm.nih.gov/sites/books/NBK9905/",
    notes: "NCBI Bookshelf: chloroplasts carry out photosynthesis, capturing light energy as ATP and NADPH.",
  }),
  ...organelleOrganPair({
    id: "ribosom", name: "Ribosom", kind: "ORGANELLE",
    clue: "sintesis protein",
    functionAnswer: "Sintesis protein",
    aliases: ["Ribosom", "Ribosome"],
    source: "https://www.ncbi.nlm.nih.gov/books/NBK576370/",
    notes: "NCBI Bookshelf/StatPearls: cytoplasmic ribosomes produce protein in the body.",
  }),
  ...organelleOrganPair({
    id: "badan-golgi", name: "Badan Golgi", kind: "ORGANELLE",
    clue: "memodifikasi menyortir mengemas protein lipid",
    functionAnswer: "Memodifikasi, menyortir, dan mengemas protein dan lipid",
    aliases: ["Badan Golgi", "Aparatus Golgi", "Kompleks Golgi", "Golgi"],
    source: "https://www.ncbi.nlm.nih.gov/sites/books/NBK9838/",
    notes: "NCBI Bookshelf (The Cell): Golgi apparatus processes and sorts proteins received from the ER for their destinations.",
  }),
  ...organelleOrganPair({
    id: "lisosom", name: "Lisosom", kind: "ORGANELLE",
    clue: "pencernaan intrasel",
    functionAnswer: "Pencernaan intrasel",
    aliases: ["Lisosom", "Lysosome"],
    source: "https://www.ncbi.nlm.nih.gov/sites/books/n/glyco2/ch30/",
    notes: "NCBI Bookshelf (Essentials of Glycobiology): lysosomes perform final degradation of cellular macromolecules.",
  }),
  ...organelleOrganPair({
    id: "inti-sel", name: "Inti sel", kind: "ORGANELLE",
    clue: "menyimpan informasi genetik",
    functionAnswer: "Menyimpan informasi genetik",
    aliases: ["Inti sel", "Nukleus", "Nucleus"],
    source: "https://www.ncbi.nlm.nih.gov/books/NBK217797/",
    notes: "NCBI Bookshelf: the nucleus stores, replicates, and expresses the genes; it contains the cell DNA.",
  }),
  ...organelleOrganPair({
    id: "jantung", name: "Jantung", kind: "ORGAN",
    clue: "memompa darah",
    functionAnswer: "Memompa darah ke seluruh tubuh",
    aliases: ["Jantung", "Heart"],
    source: "https://www.nhlbi.nih.gov/health/heart/heart-beats",
    notes: "NHLBI/NIH: heartbeat is the contraction of the heart to pump blood to the lungs and the rest of the body.",
  }),
  ...organelleOrganPair({
    id: "paru-paru", name: "Paru-paru", kind: "ORGAN",
    clue: "pertukaran oksigen dan karbon dioksida",
    functionAnswer: "Pertukaran oksigen dan karbon dioksida",
    aliases: ["Paru-paru", "Paru paru", "Lungs"],
    source: "https://www.nhlbi.nih.gov/health/lungs/breathing-benefits",
    notes: "NHLBI/NIH: oxygen passes from alveoli into capillaries while carbon dioxide trades places back into the alveoli.",
  }),
  ...organelleOrganPair({
    id: "ginjal", name: "Ginjal", kind: "ORGAN",
    clue: "menyaring darah dan membentuk urine",
    functionAnswer: "Menyaring darah dan membentuk urine",
    aliases: ["Ginjal", "Kidney", "Kidneys"],
    source: "https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work",
    notes: "NIDDK/NIH: kidneys filter blood and make urine to remove waste and extra fluid.",
  }),
  ...organelleOrganPair({
    id: "hati", name: "Hati", kind: "ORGAN",
    clue: "menghasilkan empedu",
    functionAnswer: "Menghasilkan empedu",
    aliases: ["Hati", "Liver"],
    source: "https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works",
    notes: "NIDDK/NIH: the liver makes bile, a digestive juice that helps digest fats and some vitamins.",
  }),
];

// Countries: bounded set with one strong source each (Britannica quick
// facts: capital / official language / monetary unit). Current-scope with
// an expiry so the records must be re-verified instead of going stale.
// Japan is deliberately absent: its official-language status is de facto,
// so answering it as OFFICIAL_LANGUAGE would be a false certainty.
function countryFacts(args: {
  id: string;
  name: string;
  aliases: string[];
  capital: string;
  currency: string;
  language: string;
  source: string;
}): FactRecord[] {
  const base = {
    entityId: args.id,
    entityName: args.name,
    entityType: "COUNTRY",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    expiresAt: "2027-12-24",
    confidence: 0.97,
    temporalScope: "current",
    notes: "Encyclopaedia Britannica quick facts: capital, official language, monetary unit; re-verify before expiry.",
  };
  return [
    { ...base, relation: "CAPITAL", answer: args.capital, answerType: "CITY" },
    { ...base, relation: "CURRENCY", answer: args.currency, answerType: "CURRENCY" },
    { ...base, relation: "OFFICIAL_LANGUAGE", answer: args.language, answerType: "LANGUAGE" },
  ];
}

export const COUNTRY_FACTS: FactRecord[] = [
  ...countryFacts({
    id: "prancis", name: "Prancis", aliases: ["Prancis", "France"],
    capital: "Paris", currency: "Euro", language: "Bahasa Prancis",
    source: "https://www.britannica.com/summary/France",
  }),
  ...countryFacts({
    id: "jerman", name: "Jerman", aliases: ["Jerman", "Germany"],
    capital: "Berlin", currency: "Euro", language: "Bahasa Jerman",
    source: "https://www.britannica.com/facts/Germany",
  }),
  ...countryFacts({
    id: "brasil", name: "Brasil", aliases: ["Brasil", "Brazil"],
    capital: "Brasília", currency: "Real Brasil", language: "Bahasa Portugis",
    source: "https://www.britannica.com/summary/Brazil",
  }),
  ...countryFacts({
    id: "spanyol", name: "Spanyol", aliases: ["Spanyol", "Spain"],
    capital: "Madrid", currency: "Euro", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Spain",
  }),
  ...countryFacts({
    id: "korea-selatan", name: "Korea Selatan",
    aliases: ["Korea Selatan", "South Korea", "Republik Korea"],
    capital: "Seoul", currency: "Won Korea Selatan", language: "Bahasa Korea",
    source: "https://www.britannica.com/summary/South-Korea",
  }),
  ...countryFacts({
    id: "thailand", name: "Thailand", aliases: ["Thailand"],
    capital: "Bangkok", currency: "Baht Thailand", language: "Bahasa Thai",
    source: "https://www.britannica.com/place/Thailand",
  }),
  ...countryFacts({
    id: "vietnam", name: "Vietnam", aliases: ["Vietnam", "Viet Nam"],
    capital: "Hanoi", currency: "Dong Vietnam", language: "Bahasa Vietnam",
    source: "https://www.britannica.com/summary/Vietnam",
  }),
  ...countryFacts({
    id: "mesir", name: "Mesir", aliases: ["Mesir", "Egypt"],
    capital: "Kairo", currency: "Pound Mesir", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/Egypt",
  }),
];

export const FACT_BANK_FACTS: FactRecord[] = [
  ...HISTORICAL_POLITY_FACTS,
  ...LANDMARK_FACTS,
  ...ORGANELLE_ORGAN_FACTS,
  ...COUNTRY_FACTS,
  ...PROVINCE_FACTS,
  ...COUNTRY_EXPANSION_FACTS,
  ...INVENTOR_FACTS,
  ...INSTRUMENT_FACTS,
  ...REGIONAL_CULTURE_FACTS,
  ...PAINTING_FACTS,
  ...ELEMENT_FACTS,
  ...SI_UNIT_FACTS,
  ...GEOGRAPHY_FACTS,
  ...SONG_FACTS,
  ...NOVEL_FACTS,
  ...PANCASILA_FACTS,
  ...COMMEMORATION_FACTS,
  ...KINGDOM_FOUNDER_FACTS,
  ...EVENT_YEAR_FACTS,
  ...FIRST_OFFICE_FACTS,
  ...CHEMICAL_FORMULA_FACTS,
  ...ATMOSPHERE_FACTS,
  ...PLANET_FACTS,
  ...ATMOSPHERE_GAS_FACTS,
  ...STANDARD_FORM_FACTS,
  ...SYNONYM_FACTS,
  ...ANTONYM_FACTS,
  ...PROVERB_FACTS,
  ...DISH_FACTS,
  ...CITY_PROVINCE_FACTS,
  ...COUNTRY_EXPANSION2_FACTS,
  ...CONTINENT_FACTS,
  ...ELEMENT_EXPANSION_FACTS,
  ...ANIMAL_DIET_FACTS,
  ...PLANT_FUNCTION_FACTS,
  ...ELEMENT_FINAL_FACTS,
  ...PLANET_ORDER_FACTS,
  ...WORLD_GEOGRAPHY_FACTS,
  ...TEAM_SIZE_FACTS,
  ...GOVERNING_BODY_FACTS,
  ...GAMELAN_FACTS,
  ...REGIONAL_PHRASE_FACTS,
  ...LANDMARK2_FACTS,
  ...STANDARD_FORM2_FACTS,
  ...SYNONYM2_FACTS,
  ...ANTONYM2_FACTS,
  ...COUNTRY_EXPANSION3_FACTS,
  ...CONTINENT2_FACTS,
  ...ANIMAL_CLASS_FACTS,
  ...WORLD_EVENT_YEAR_FACTS,
  ...INVENTOR2_FACTS,
];

export function validateFactRecords(
  records: FactRecord[],
  options?: { now?: Date },
): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  const aliasMap = new Map<string, { entityId: string; answer: string; normAnswer: string }>();
  const nowMs = (options?.now ?? new Date()).getTime();
  for (const [index, fact] of records.entries()) {
    const label = fact.entityId || `record-${index}`;
    if (!fact.entityId?.trim()) errors.push(`${label}: entityId required`);
    if (!fact.entityName?.trim()) errors.push(`${label}: entityName required`);
    if (!fact.entityType?.trim()) errors.push(`${label}: entityType required`);
    if (!fact.relation?.trim()) errors.push(`${label}: relation required`);
    if (!fact.answer?.trim()) errors.push(`${label}: answer required`);
    if (!fact.answerType?.trim()) errors.push(`${label}: answerType required`);
    const srcTrim = (fact.source || "").trim();
    if (
      !srcTrim ||
      srcTrim.length < 8 ||
      /^(-|n\/a|na|none|null|undefined|todo|tbd|unknown)$/i.test(srcTrim)
    ) {
      errors.push(`${label}: source required and must be a valid citation/URL`);
    }
    if (
      !Array.isArray(fact.aliases) ||
      fact.aliases.some((alias) => typeof alias !== "string" || !alias.trim())
    ) {
      errors.push(`${label}: aliases must not contain empty strings`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fact.verifiedAt || "")) {
      errors.push(`${label}: verifiedAt must be YYYY-MM-DD`);
    }
    if (fact.expiresAt) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fact.expiresAt)) {
        errors.push(`${label}: expiresAt must be YYYY-MM-DD`);
      } else {
        const expMs = Date.parse(`${fact.expiresAt}T23:59:59Z`);
        if (Number.isNaN(expMs)) {
          errors.push(`${label}: expiresAt invalid date`);
        } else if (nowMs > expMs) {
          errors.push(`${label}: expiresAt ${fact.expiresAt} is stale/expired`);
        }
      }
    }
    if (
      fact.temporalScope &&
      ["current", "live", "dated"].includes(fact.temporalScope) &&
      !fact.expiresAt
    ) {
      errors.push(`${label}: temporal fact requires expiresAt`);
    }
    if (!(fact.confidence >= 0 && fact.confidence <= 1)) {
      errors.push(`${label}: confidence must be within 0..1`);
    }
    const key = `${fact.entityId}::${fact.relation}`;
    if (seen.has(key)) errors.push(`${label}: duplicate entityId+relation ${key}`);
    seen.add(key);

    if (fact.relation?.trim() && fact.answer?.trim()) {
      const normAnswer = normalizeEntity(fact.answer);
      const candidateNames = new Set(
        [fact.entityName, ...(Array.isArray(fact.aliases) ? fact.aliases : [])]
          .map(normalizeEntity)
          .filter(Boolean),
      );
      for (const normName of candidateNames) {
        const relAliasKey = `${fact.relation}::${normName}`;
        const prev = aliasMap.get(relAliasKey);
        if (prev && prev.normAnswer !== normAnswer) {
          errors.push(
            `${label}: alias conflict on ${relAliasKey} (${fact.answer} vs ${prev.entityId} ${prev.answer})`,
          );
        } else if (!prev) {
          aliasMap.set(relAliasKey, {
            entityId: fact.entityId,
            answer: fact.answer,
            normAnswer,
          });
        }
      }
    }
  }
  return errors;
}

function normalizeEntity(text: string | undefined): string {
  return (text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

export interface FactBankLookupOptions {
  records?: FactRecord[];
  now?: Date;
}

interface PrecomputedFactKeys {
  normNames: string[];
  strippedNames: string[];
  normAnswer: string;
}

const factKeysCache = new WeakMap<FactRecord, PrecomputedFactKeys>();
function getFactKeys(fact: FactRecord): PrecomputedFactKeys {
  let cached = factKeysCache.get(fact);
  if (!cached) {
    const normNames = [fact.entityName, ...fact.aliases].map(normalizeEntity).filter(Boolean);
    const strippedNames = normNames.map((n) => n.replace(/^(?:kerajaan|kesultanan|kemaharajaan)\s+/, ""));
    cached = {
      normNames,
      strippedNames,
      normAnswer: normalizeEntity(fact.answer),
    };
    factKeysCache.set(fact, cached);
  }
  return cached;
}

let defaultRelationBuckets: Map<string, FactRecord[]> | null = null;
let defaultExactBuckets: Map<string, FactRecord[]> | null = null;
let defaultStrippedBuckets: Map<string, FactRecord[]> | null = null;

function ensureDefaultIndexes(): void {
  if (defaultRelationBuckets && defaultExactBuckets && defaultStrippedBuckets) return;
  defaultRelationBuckets = new Map<string, FactRecord[]>();
  defaultExactBuckets = new Map<string, FactRecord[]>();
  defaultStrippedBuckets = new Map<string, FactRecord[]>();

  for (const fact of FACT_BANK_FACTS) {
    const keys = getFactKeys(fact);
    const rBucket = defaultRelationBuckets.get(fact.relation);
    if (rBucket) rBucket.push(fact);
    else defaultRelationBuckets.set(fact.relation, [fact]);

    const seenExact = new Set<string>();
    for (const norm of keys.normNames) {
      const ek = `${fact.relation}::${norm}`;
      if (seenExact.has(ek)) continue;
      seenExact.add(ek);
      const eb = defaultExactBuckets.get(ek);
      if (eb) eb.push(fact);
      else defaultExactBuckets.set(ek, [fact]);
    }

    const seenStripped = new Set<string>();
    for (const stripped of keys.strippedNames) {
      const sk = `${fact.relation}::${stripped}`;
      if (seenStripped.has(sk)) continue;
      seenStripped.add(sk);
      const sb = defaultStrippedBuckets.get(sk);
      if (sb) sb.push(fact);
      else defaultStrippedBuckets.set(sk, [fact]);
    }
  }
}

function getDefaultFactsByRelation(relation: string): FactRecord[] {
  ensureDefaultIndexes();
  return defaultRelationBuckets!.get(relation) ?? [];
}

export function lookupFactBank(
  target: QuestionTarget,
  options: FactBankLookupOptions = {},
): FactRecord | null {
  if (!target.relation) return null;
  // Donor/recipient relations are owned by the donor/recipient side of the
  // gift, while the stored entity is the landmark itself. Every other
  // relation must be owned by the entity; container-country capitals and
  // donor attributes never resolve through the fact bank.
  const ownerMatches =
    target.relationOwner === "entity" ||
    (target.relation === "GIFTED_BY" && target.relationOwner === "donor") ||
    (target.relation === "GIFT_RECIPIENT" && target.relationOwner === "recipient");
  if (!ownerMatches) return null;
  if (target.negated || target.ambiguities.length > 0) return null;
  if (target.confidence < 0.9) return null;
  // Dated wording can make any stored fact wrong for that time. Live wording
  // may only be answered by current-scope facts that have not expired.
  if (target.temporal?.freshness === "dated") return null;

  const entityKey = normalizeEntity(target.entityText);
  if (!entityKey) return null;

  const now = options.now ?? new Date();
  const isEligible = (fact: FactRecord): boolean => {
    if (fact.relation !== target.relation) return false;
    if (target.answerType && fact.answerType !== target.answerType) return false;
    if (fact.confidence < 0.9) return false;
    if (!fact.source || !fact.verifiedAt) return false;
    if (target.temporal?.freshness === "live" && fact.temporalScope !== "current") return false;
    if (fact.expiresAt && now.getTime() > new Date(`${fact.expiresAt}T23:59:59Z`).getTime()) {
      return false;
    }
    return true;
  };

  let matches: FactRecord[];
  if (!options.records) {
    ensureDefaultIndexes();
    matches = (defaultExactBuckets!.get(`${target.relation}::${entityKey}`) ?? []).filter(isEligible);
    if (matches.length === 0) {
      const strippedKey = entityKey.replace(/^(?:kerajaan|kesultanan|kemaharajaan)\s+/, "");
      if (strippedKey !== entityKey) {
        matches = (defaultStrippedBuckets!.get(`${target.relation}::${strippedKey}`) ?? []).filter(isEligible);
      }
    }
  } else {
    const eligible = options.records.filter(isEligible);
    matches = eligible.filter((fact) => getFactKeys(fact).normNames.includes(entityKey));
    if (matches.length === 0) {
      const strippedKey = entityKey.replace(/^(?:kerajaan|kesultanan|kemaharajaan)\s+/, "");
      if (strippedKey !== entityKey) {
        matches = eligible.filter((fact) => getFactKeys(fact).strippedNames.includes(strippedKey));
      }
    }
  }

  if (matches.length === 0) return null;
  // Identical duplicate records (same answer) are one fact, not ambiguity;
  // differing answers for the same entity+relation still abstain.
  if (new Set(matches.map((fact) => getFactKeys(fact).normAnswer)).size !== 1) return null;
  const fact = matches[0];

  // Tepat satu opsi harus cocok; nol atau lebih dari satu berarti abstain.
  if (target.choices?.length && findFactChoiceIndexes(target.choices, fact).length !== 1) return null;
  return fact;
}

/**
 * Verifikasi gerbang Tahap 3: cari fakta relasi yang sama yang entitasnya
 * disebut di soal, walau parser gagal mengekstrak entityText persis
 * (mis. donor berjarak). Hanya mengembalikan jawaban bila unik.
 */
export function lookupFactBankAnswerForGate(
  question: string,
  target: QuestionTarget,
): string | undefined {
  const direct = lookupFactBank(target);
  if (direct) return expectedAnswerForGate(direct, target.choices);
  if (!target.relation || target.negated || target.ambiguities.length > 0) return undefined;
  const relationMap: Record<string, string> = {
    ORGANELLE: "PERFORMED_BY_ORGANELLE",
    ORGAN: "PERFORMED_BY_ORGAN",
  };
  const relation = relationMap[target.relation] || target.relation;
  if (relation === "FIRST_OFFICE_HOLDER") {
    if (/\bpertama\s+yang\b/i.test(question)) return undefined;
    if (/\b(?:ikn|ibu\s*kota\s+nusantara|ibu\s*kota\s+baru)\b/i.test(question)) return undefined;
  }
  const hasHigherOfficePrefix = /\b(?:wakil\s+presiden|wapres|perdana\s+menteri)\b/i.test(question);
  const questionKey = ` ${normalizeEntity(question)} `;
  const now = new Date();
  const matches = getDefaultFactsByRelation(relation).filter((fact) => {
    if (fact.confidence < 0.9 || !fact.source || !fact.verifiedAt) return false;
    if (fact.expiresAt && now.getTime() > new Date(`${fact.expiresAt}T23:59:59Z`).getTime()) return false;
    if (
      relation === "FIRST_OFFICE_HOLDER" &&
      hasHigherOfficePrefix &&
      /^presiden\b/i.test(fact.entityName)
    ) {
      return false;
    }
    return getFactKeys(fact).normNames.some((key) => key.length >= 3 && questionKey.includes(` ${key} `));
  });
  const answers = new Set(matches.map((fact) => getFactKeys(fact).normAnswer));
  return answers.size === 1 ? matches[0].answer : undefined;
}

/** Rantai multi-hop gerbang: "bahasa resmi negara beribu kota Warsawa". */
export function lookupFactBankChainForGate(
  question: string,
  target: QuestionTarget,
): string | undefined {
  // Target terbalik: "Negara beribu kota Warsawa namanya apa?" menanyakan
  // negara, bukan ibu kotanya, walau parser membaca relasi CAPITAL.
  if (target.relation === "CAPITAL" && /beribu\s*kota|ibu\s*kota\s+negara\s+apa/i.test(question) && /namanya|negara\s+apa/i.test(question) && !/bermata\s*uang|berbahasa/i.test(question)) {
    const qk = ` ${normalizeEntity(question)} `;
    const rev = FACT_BANK_FACTS.filter(
      (fact) => fact.relation === "CAPITAL" && qk.includes(` ${normalizeEntity(fact.answer)} `),
    );
    const names = new Set(rev.map((fact) => normalizeEntity(fact.entityName)));
    if (names.size === 1) return rev[0].entityName;
  }
  // Container eksplisit: "Ibu kota negara tempat Kerajaan Majapahit dulu
  // berada" menanyakan ibu kota negara container (Indonesia -> Jakarta),
  // bukan ibu kota kerajaan itu sendiri.
  if (target.relation === "CAPITAL" && /ibu\s*kota\s+negara\s+tempat/i.test(question)) {
    const indo = FACT_BANK_FACTS.find(
      (fact) => fact.relation === "CAPITAL" && normalizeEntity(fact.entityName) === "indonesia",
    );
    if (indo) return indo.answer;
  }
  const direct = lookupFactBankAnswerForGate(question, target);
  if (direct) return direct;
  if (!target.relation || target.negated) return undefined;
  // Frasa ber- menandai target sebenarnya walau parser membaca ibu kota.
  const effectiveRelation = /bermata\s*uang|mata\s*uangnya/i.test(question)
    ? "CURRENCY"
    : /berbahasa\s+resmi|bahasa\s+resminya/i.test(question)
      ? "OFFICIAL_LANGUAGE"
      : target.relation;
  const questionKey = ` ${normalizeEntity(question)} `;
  const capitals = FACT_BANK_FACTS.filter(
    (fact) =>
      fact.relation === "CAPITAL" &&
      questionKey.includes(` ${normalizeEntity(fact.answer)} `),
  );
  const entities = new Set(capitals.map((fact) => normalizeEntity(fact.entityName)));
  if (entities.size !== 1) return undefined;
  const [entity] = [...entities];
  const matches = FACT_BANK_FACTS.filter(
    (fact) =>
      fact.relation === effectiveRelation &&
      normalizeEntity(fact.entityName) === entity,
  );
  const answers = new Set(matches.map((fact) => normalizeEntity(fact.answer)));
  return answers.size === 1 ? matches[0].answer : undefined;
}
