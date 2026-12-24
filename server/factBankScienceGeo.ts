/**
 * Science & geography fact bank expansion (v1.4.27 category worker).
 *
 * Bounded, sourced records only:
 * - ELEMENT_FACTS: common school elements, both directions as separate
 *   records (element -> symbol and symbol -> element) so the two directions
 *   can never answer each other.
 * - SI_UNIT_FACTS: the seven SI base quantities plus common named derived
 *   units (quantity -> SI unit).
 * - GEOGRAPHY_FACTS: Indonesian rivers/mountains/lakes whose province is
 *   unambiguous, plus world features located in a single country.
 *   Cross-province / cross-country features (Kerinci, Merapi, Bengawan
 *   Solo, Barito, Musi headwaters, Jayawijaya range, Nile, Amazon,
 *   Everest, Ganges, Lake Victoria) are deliberately absent: a single
 *   province/country answer for them would be a false certainty.
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";

// IUPAC Periodic Table of the Elements (04 May 2022): element names and
// symbols. Indonesian names/aliases follow the legacy local bank
// (LAMBANG_UNSUR / SIMBOL_KE_UNSUR in localGeneralKnowledge.ts).
const IUPAC_SOURCE =
  "https://iupac.org/wp-content/uploads/2022/07/IUPAC_Periodic_Table-04May22_CRA.pdf";

function elementPair(args: {
  id: string;
  name: string;
  symbol: string;
  aliases: string[];
}): FactRecord[] {
  const notes = `IUPAC Periodic Table of the Elements: ${args.symbol} = ${args.name}.`;
  return [
    {
      entityId: `element-${args.id}`,
      entityName: args.name,
      entityType: "ELEMENT",
      relation: "ELEMENT_SYMBOL",
      answer: args.symbol,
      answerType: "SYMBOL",
      aliases: args.aliases,
      source: IUPAC_SOURCE,
      verifiedAt: VERIFIED_AT,
      confidence: 0.99,
      temporalScope: "static",
      notes,
    },
    {
      entityId: `symbol-${args.id}`,
      entityName: args.symbol,
      entityType: "SYMBOL",
      relation: "ELEMENT_NAME",
      answer: args.name,
      answerType: "ELEMENT",
      aliases: [args.symbol],
      source: IUPAC_SOURCE,
      verifiedAt: VERIFIED_AT,
      confidence: 0.99,
      temporalScope: "static",
      notes,
    },
  ];
}

export const ELEMENT_FACTS: FactRecord[] = [
  ...elementPair({ id: "hidrogen", name: "Hidrogen", symbol: "H", aliases: ["Hidrogen", "Hydrogen", "Hydrogenium"] }),
  ...elementPair({ id: "helium", name: "Helium", symbol: "He", aliases: ["Helium"] }),
  ...elementPair({ id: "karbon", name: "Karbon", symbol: "C", aliases: ["Karbon", "Carbon", "Carbonium"] }),
  ...elementPair({ id: "nitrogen", name: "Nitrogen", symbol: "N", aliases: ["Nitrogen", "Nitrogenium"] }),
  ...elementPair({ id: "oksigen", name: "Oksigen", symbol: "O", aliases: ["Oksigen", "Oxygen", "Oxygenium"] }),
  ...elementPair({ id: "natrium", name: "Natrium", symbol: "Na", aliases: ["Natrium", "Sodium"] }),
  ...elementPair({ id: "magnesium", name: "Magnesium", symbol: "Mg", aliases: ["Magnesium"] }),
  ...elementPair({ id: "aluminium", name: "Aluminium", symbol: "Al", aliases: ["Aluminium", "Aluminum"] }),
  ...elementPair({ id: "silikon", name: "Silikon", symbol: "Si", aliases: ["Silikon", "Silicon", "Silicium"] }),
  ...elementPair({ id: "fosfor", name: "Fosfor", symbol: "P", aliases: ["Fosfor", "Phosphorus"] }),
  ...elementPair({ id: "belerang", name: "Belerang", symbol: "S", aliases: ["Belerang", "Sulfur"] }),
  ...elementPair({ id: "klorin", name: "Klorin", symbol: "Cl", aliases: ["Klorin", "Klor", "Chlorine", "Chlorum"] }),
  ...elementPair({ id: "kalium", name: "Kalium", symbol: "K", aliases: ["Kalium", "Potassium"] }),
  ...elementPair({ id: "kalsium", name: "Kalsium", symbol: "Ca", aliases: ["Kalsium", "Calcium"] }),
  ...elementPair({ id: "besi", name: "Besi", symbol: "Fe", aliases: ["Besi", "Iron", "Ferrum"] }),
  ...elementPair({ id: "tembaga", name: "Tembaga", symbol: "Cu", aliases: ["Tembaga", "Copper", "Cuprum"] }),
  ...elementPair({ id: "seng", name: "Seng", symbol: "Zn", aliases: ["Seng", "Zinc", "Zincum"] }),
  ...elementPair({ id: "perak", name: "Perak", symbol: "Ag", aliases: ["Perak", "Silver", "Argentum"] }),
  ...elementPair({ id: "timah", name: "Timah", symbol: "Sn", aliases: ["Timah", "Tin", "Stannum"] }),
  ...elementPair({ id: "emas", name: "Emas", symbol: "Au", aliases: ["Emas", "Gold", "Aurum"] }),
  ...elementPair({ id: "merkuri", name: "Merkuri", symbol: "Hg", aliases: ["Merkuri", "Raksa", "Air raksa", "Mercury", "Hydrargyrum"] }),
  ...elementPair({ id: "timbal", name: "Timbal", symbol: "Pb", aliases: ["Timbal", "Timbel", "Lead", "Plumbum"] }),
  ...elementPair({ id: "uranium", name: "Uranium", symbol: "U", aliases: ["Uranium"] }),
  ...elementPair({ id: "iodin", name: "Iodin", symbol: "I", aliases: ["Iodin", "Yodium", "Iodine", "Iodum"] }),
];

// BIPM: The SI page lists the seven base units; the SI Brochure concise
// summary (9th edition) Table 2 lists derived units with special names.
const BIPM_BASE_SOURCE = "https://www.bipm.org/en/measurement-units";
const BIPM_DERIVED_SOURCE =
  "https://www.bipm.org/documents/d/guest/si-brochure-9-concise-en?download=true";

function siUnitFact(args: {
  id: string;
  quantity: string;
  unit: string;
  symbol: string;
  aliases: string[];
  derived?: boolean;
}): FactRecord {
  return {
    entityId: `quantity-${args.id}`,
    entityName: args.quantity,
    entityType: "QUANTITY",
    relation: "SI_UNIT",
    answer: args.unit,
    answerType: "UNIT",
    aliases: args.aliases,
    source: args.derived ? BIPM_DERIVED_SOURCE : BIPM_BASE_SOURCE,
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: args.derived
      ? `BIPM SI Brochure concise summary, Table 2 (derived units with special names): ${args.quantity.toLowerCase()} = ${args.unit.toLowerCase()} (${args.symbol}).`
      : `BIPM, The seven SI base units: ${args.quantity.toLowerCase()} = ${args.unit.toLowerCase()} (${args.symbol}).`,
  };
}

export const SI_UNIT_FACTS: FactRecord[] = [
  // Seven SI base quantities.
  siUnitFact({ id: "panjang", quantity: "Panjang", unit: "Meter", symbol: "m", aliases: ["Panjang"] }),
  siUnitFact({ id: "massa", quantity: "Massa", unit: "Kilogram", symbol: "kg", aliases: ["Massa"] }),
  siUnitFact({ id: "waktu", quantity: "Waktu", unit: "Sekon", symbol: "s", aliases: ["Waktu"] }),
  siUnitFact({ id: "arus-listrik", quantity: "Arus listrik", unit: "Ampere", symbol: "A", aliases: ["Arus listrik", "Kuat arus listrik", "Kuat arus"] }),
  siUnitFact({ id: "suhu", quantity: "Suhu", unit: "Kelvin", symbol: "K", aliases: ["Suhu", "Suhu termodinamika", "Temperatur"] }),
  siUnitFact({ id: "jumlah-zat", quantity: "Jumlah zat", unit: "Mol", symbol: "mol", aliases: ["Jumlah zat"] }),
  siUnitFact({ id: "intensitas-cahaya", quantity: "Intensitas cahaya", unit: "Kandela", symbol: "cd", aliases: ["Intensitas cahaya"] }),
  // Common named derived units.
  siUnitFact({ id: "gaya", quantity: "Gaya", unit: "Newton", symbol: "N", aliases: ["Gaya"], derived: true }),
  siUnitFact({ id: "energi", quantity: "Energi", unit: "Joule", symbol: "J", aliases: ["Energi", "Usaha"], derived: true }),
  siUnitFact({ id: "daya", quantity: "Daya", unit: "Watt", symbol: "W", aliases: ["Daya"], derived: true }),
  siUnitFact({ id: "tekanan", quantity: "Tekanan", unit: "Pascal", symbol: "Pa", aliases: ["Tekanan"], derived: true }),
  siUnitFact({ id: "frekuensi", quantity: "Frekuensi", unit: "Hertz", symbol: "Hz", aliases: ["Frekuensi"], derived: true }),
  siUnitFact({ id: "muatan-listrik", quantity: "Muatan listrik", unit: "Coulomb", symbol: "C", aliases: ["Muatan listrik", "Muatan"], derived: true }),
  siUnitFact({ id: "tegangan-listrik", quantity: "Tegangan listrik", unit: "Volt", symbol: "V", aliases: ["Tegangan listrik", "Beda potensial listrik", "Beda potensial", "Potensial listrik"], derived: true }),
  siUnitFact({ id: "hambatan-listrik", quantity: "Hambatan listrik", unit: "Ohm", symbol: "Ω", aliases: ["Hambatan listrik", "Resistansi listrik", "Resistansi"], derived: true }),
];

// Perpres No. 60 Tahun 2021 Pasal 3 ayat (1), as published by JDIH
// Kemenkoinfra: the 15 national-priority lakes with their provinces.
const LAKE_SOURCE = "https://jdih.kemenkoinfra.go.id/15-danau-prioritas-nasional";
// Ditjen KSDAE (Kementerian Kehutanan) conservation-area listings/profiles.
const KSDAE_TN_SOURCE =
  "https://ksdae.kehutanan.go.id/kawasan-konservasi/fungsi/?page=2&fungsi=TN";
const KSDAE_BROMO_SOURCE = "https://ksdae.kehutanan.go.id/kawasan-konservasi/100242021/";
// Sekretariat Kabinet: Tambora National Park inauguration, Dompu/Bima, NTB.
const TAMBORA_SOURCE =
  "https://setkab.go.id/presiden-jokowi-resmikan-taman-nasional-gunung-tambora-di-dompu-ntb/";
// MAGMA Indonesia (Badan Geologi, ESDM): Mount Agung administrative location.
const AGUNG_SOURCE = "https://magma.esdm.go.id/v1/gunung-api/Agung";
// Kementerian PU: Kapuas river region work in West Kalimantan province.
const KAPUAS_SOURCE =
  "https://sahabat.pu.go.id/eppid/berita/detail/dukung-ketahanan-air-dan-pangan-kementerian-pu-perkuat-infrastruktur-sda-di-sungai-kapuas";
// Pemprov Kalimantan Timur data portal (BPS Kaltim 2022): Mahakam is the
// longest river in East Kalimantan, Mahakam Ulu to Samarinda.
const MAHAKAM_SOURCE = "https://data.kaltimprov.go.id/home/produk/50";
// Ditjen SDA (Kementerian PU): Citarum river-region plan, entirely within
// West Java province regencies/cities.
const CITARUM_SOURCE =
  "https://sda.pu.go.id/balai/bbwscitarum/assets/pdf/2016_Rencana%20PSDA%20Citarum.pdf";
// Dinas PU SDA Provinsi Jawa Timur: Brantas river region in East Java.
const BRANTAS_SOURCE =
  "https://dpuair.jatimprov.go.id/storage/documents/Cd03T-Uraian Tentang WS Brantas.docx";
// Encyclopaedia Britannica (students): natural landmarks by place —
// Kilimanjaro (Tanzania), Lake Baikal (Russia), Mount Fuji (Japan),
// Yangtze River (China).
const WORLD_SOURCE = "https://kids.britannica.com/students/article/609556";

function provinceFact(args: {
  id: string;
  name: string;
  kind: "RIVER" | "MOUNTAIN" | "LAKE";
  province: string;
  aliases: string[];
  source: string;
  notes: string;
}): FactRecord {
  return {
    entityId: args.id,
    entityName: args.name,
    entityType: args.kind,
    relation: "LOCATED_IN_PROVINCE",
    answer: args.province,
    answerType: "PROVINCE",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.97,
    temporalScope: "static",
    notes: args.notes,
  };
}

function countryFact(args: {
  id: string;
  name: string;
  kind: "RIVER" | "MOUNTAIN" | "LAKE";
  country: string;
  aliases: string[];
  notes: string;
}): FactRecord {
  return {
    entityId: args.id,
    entityName: args.name,
    entityType: args.kind,
    relation: "LOCATED_IN",
    answer: args.country,
    answerType: "COUNTRY",
    aliases: args.aliases,
    source: WORLD_SOURCE,
    verifiedAt: VERIFIED_AT,
    confidence: 0.97,
    temporalScope: "static",
    notes: args.notes,
  };
}

const LAKE_NOTES =
  "Perpres No. 60 Tahun 2021 Pasal 3 ayat (1) (JDIH Kemenkoinfra): national-priority lake listed with this province.";

export const GEOGRAPHY_FACTS: FactRecord[] = [
  // Indonesian lakes (single province per Perpres 60/2021).
  provinceFact({ id: "danau-toba", name: "Danau Toba", kind: "LAKE", province: "Sumatera Utara", aliases: ["Danau Toba", "Toba"], source: LAKE_SOURCE, notes: LAKE_NOTES }),
  provinceFact({ id: "danau-singkarak", name: "Danau Singkarak", kind: "LAKE", province: "Sumatera Barat", aliases: ["Danau Singkarak", "Singkarak"], source: LAKE_SOURCE, notes: LAKE_NOTES }),
  provinceFact({ id: "danau-maninjau", name: "Danau Maninjau", kind: "LAKE", province: "Sumatera Barat", aliases: ["Danau Maninjau", "Maninjau"], source: LAKE_SOURCE, notes: LAKE_NOTES }),
  provinceFact({ id: "danau-poso", name: "Danau Poso", kind: "LAKE", province: "Sulawesi Tengah", aliases: ["Danau Poso", "Poso"], source: LAKE_SOURCE, notes: LAKE_NOTES }),
  provinceFact({ id: "danau-tempe", name: "Danau Tempe", kind: "LAKE", province: "Sulawesi Selatan", aliases: ["Danau Tempe", "Tempe"], source: LAKE_SOURCE, notes: LAKE_NOTES }),
  provinceFact({ id: "danau-sentani", name: "Danau Sentani", kind: "LAKE", province: "Papua", aliases: ["Danau Sentani", "Sentani"], source: LAKE_SOURCE, notes: LAKE_NOTES }),
  provinceFact({ id: "danau-batur", name: "Danau Batur", kind: "LAKE", province: "Bali", aliases: ["Danau Batur", "Batur"], source: LAKE_SOURCE, notes: LAKE_NOTES }),
  provinceFact({ id: "danau-tondano", name: "Danau Tondano", kind: "LAKE", province: "Sulawesi Utara", aliases: ["Danau Tondano", "Tondano"], source: LAKE_SOURCE, notes: LAKE_NOTES }),
  // Indonesian mountains (single province).
  provinceFact({
    id: "gunung-rinjani", name: "Gunung Rinjani", kind: "MOUNTAIN", province: "Nusa Tenggara Barat",
    aliases: ["Gunung Rinjani", "Rinjani"], source: KSDAE_TN_SOURCE,
    notes: "Ditjen KSDAE: TN Gunung Rinjani listed under Nusa Tenggara Barat.",
  }),
  provinceFact({
    id: "gunung-tambora", name: "Gunung Tambora", kind: "MOUNTAIN", province: "Nusa Tenggara Barat",
    aliases: ["Gunung Tambora", "Tambora"], source: TAMBORA_SOURCE,
    notes: "Sekretariat Kabinet: Mount Tambora area administratively in Dompu and Bima regencies, Nusa Tenggara Barat.",
  }),
  provinceFact({
    id: "gunung-bromo", name: "Gunung Bromo", kind: "MOUNTAIN", province: "Jawa Timur",
    aliases: ["Gunung Bromo", "Bromo"], source: KSDAE_BROMO_SOURCE,
    notes: "Ditjen KSDAE profile: Bromo Tengger Semeru National Park administratively in East Java province (Malang, Pasuruan, Probolinggo, Lumajang).",
  }),
  provinceFact({
    id: "gunung-semeru", name: "Gunung Semeru", kind: "MOUNTAIN", province: "Jawa Timur",
    aliases: ["Gunung Semeru", "Semeru", "Mahameru"], source: KSDAE_BROMO_SOURCE,
    notes: "Ditjen KSDAE profile: highest peak of Bromo Tengger Semeru National Park (East Java) is Mount Semeru.",
  }),
  provinceFact({
    id: "gunung-agung", name: "Gunung Agung", kind: "MOUNTAIN", province: "Bali",
    aliases: ["Gunung Agung", "Mount Agung"], source: AGUNG_SOURCE,
    notes: "MAGMA Indonesia (ESDM): Mount Agung administratively in Karangasem and Klungkung regencies, Bali province.",
  }),
  // Indonesian rivers (main course within a single province).
  provinceFact({
    id: "sungai-kapuas", name: "Sungai Kapuas", kind: "RIVER", province: "Kalimantan Barat",
    aliases: ["Sungai Kapuas", "Kapuas"], source: KAPUAS_SOURCE,
    notes: "Kementerian PU: water-resources infrastructure in the Kapuas river region, West Kalimantan province.",
  }),
  provinceFact({
    id: "sungai-mahakam", name: "Sungai Mahakam", kind: "RIVER", province: "Kalimantan Timur",
    aliases: ["Sungai Mahakam", "Mahakam"], source: MAHAKAM_SOURCE,
    notes: "Pemprov Kalimantan Timur (BPS Kaltim 2022): Mahakam is the longest river in East Kalimantan, from Mahakam Ulu through Kutai Barat to Samarinda. The wider Mahakam river region (WS) spans other provinces, so basin wording must abstain.",
  }),
  provinceFact({
    id: "sungai-citarum", name: "Sungai Citarum", kind: "RIVER", province: "Jawa Barat",
    aliases: ["Sungai Citarum", "Citarum"], source: CITARUM_SOURCE,
    notes: "Ditjen SDA Kementerian PU, Rencana PSDA WS Citarum 2016: the whole Citarum river region lies within West Java province regencies/cities.",
  }),
  provinceFact({
    id: "sungai-brantas", name: "Sungai Brantas", kind: "RIVER", province: "Jawa Timur",
    aliases: ["Sungai Brantas", "Brantas", "Kali Brantas"], source: BRANTAS_SOURCE,
    notes: "Dinas PU SDA Provinsi Jawa Timur: Brantas river region administratively covers East Java regencies/cities.",
  }),
  // World features in a single country.
  countryFact({
    id: "gunung-fuji", name: "Gunung Fuji", kind: "MOUNTAIN", country: "Jepang",
    aliases: ["Gunung Fuji", "Mount Fuji", "Fujisan"],
    notes: "Encyclopaedia Britannica natural landmarks by place: Mount Fuji (Japan).",
  }),
  countryFact({
    id: "gunung-kilimanjaro", name: "Gunung Kilimanjaro", kind: "MOUNTAIN", country: "Tanzania",
    aliases: ["Gunung Kilimanjaro", "Kilimanjaro", "Mount Kilimanjaro"],
    notes: "Encyclopaedia Britannica natural landmarks by place: Mount Kilimanjaro (Tanzania).",
  }),
  countryFact({
    id: "danau-baikal", name: "Danau Baikal", kind: "LAKE", country: "Rusia",
    aliases: ["Danau Baikal", "Baikal", "Lake Baikal"],
    notes: "Encyclopaedia Britannica natural landmarks by place: Lake Baikal (Russia).",
  }),
  countryFact({
    id: "sungai-yangtze", name: "Sungai Yangtze", kind: "RIVER", country: "Tiongkok",
    aliases: ["Sungai Yangtze", "Yangtze", "Yangtze River", "Sungai Chang Jiang"],
    notes: "Encyclopaedia Britannica natural landmarks by place: Yangtze River (China).",
  }),
];

export const SCIENCE_GEO_FACTS: FactRecord[] = [
  ...ELEMENT_FACTS,
  ...SI_UNIT_FACTS,
  ...GEOGRAPHY_FACTS,
];
