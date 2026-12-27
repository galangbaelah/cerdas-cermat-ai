/**
 * Science fact bank expansion, batch 2 (v1.4.28 category worker).
 *
 * Bounded, sourced records only:
 * - CHEMICAL_FORMULA_FACTS: common school substances -> chemical formula.
 *   Mixture/common-product aliases whose composition is not a single pure
 *   substance (bare "garam", "asam lambung", "air aki", "batu kapur",
 *   bare "alkohol"/"kapur") are deliberately absent: answering them with
 *   one formula would be a false certainty.
 * - ATMOSPHERE_FACTS: the five main atmospheric layers, function and
 *   order from the surface as separate relations. The ionosphere is
 *   deliberately absent: it overlaps the mesosphere/thermosphere, so it
 *   has no single order number among the five main layers.
 * - PLANET_FACTS: what each planet (and Earth's Moon) orbits, plus the
 *   largest natural satellite where one exists. Mercury and Venus have
 *   no natural satellite, so no LARGEST_SATELLITE record is stored for
 *   them (no negative facts in the bank).
 * - ANIMAL_FACTS: skipped in this batch (grouping schemes vary by
 *   taxonomy level; left for a dedicated, carefully bounded pass).
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";

// PubChem (NCBI) compound summaries: one CID per substance, molecular
// formula as stored there. Conventional school ordering is kept where
// PubChem uses Hill order (e.g. NaCl, not ClNa; CH3COOH, not C2H4O2).
function chemicalFormulaFact(args: {
  id: string;
  name: string;
  formula: string;
  aliases: string[];
  pubchemCid: number;
  notes?: string;
}): FactRecord {
  return {
    entityId: `substance-${args.id}`,
    entityName: args.name,
    entityType: "SUBSTANCE",
    relation: "CHEMICAL_FORMULA",
    answer: args.formula,
    answerType: "FORMULA",
    aliases: args.aliases,
    source: `https://pubchem.ncbi.nlm.nih.gov/compound/${args.pubchemCid}`,
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes:
      args.notes ??
      `PubChem CID ${args.pubchemCid}: ${args.name} molecular formula ${args.formula}.`,
  };
}

export const CHEMICAL_FORMULA_FACTS: FactRecord[] = [
  chemicalFormulaFact({
    id: "air", name: "Air", formula: "H2O", pubchemCid: 962,
    aliases: ["Air", "Water", "Dihidrogen monoksida", "Dihydrogen monoxide"],
  }),
  chemicalFormulaFact({
    id: "garam-dapur", name: "Garam dapur", formula: "NaCl", pubchemCid: 5234,
    aliases: ["Garam dapur", "Natrium klorida", "Sodium chloride", "Table salt"],
    notes: "PubChem CID 5234: sodium chloride (table salt); PubChem stores Hill order ClNa, conventional formula NaCl.",
  }),
  chemicalFormulaFact({
    id: "karbon-dioksida", name: "Karbon dioksida", formula: "CO2", pubchemCid: 280,
    aliases: ["Karbon dioksida", "Karbondioksida", "Carbon dioxide"],
  }),
  chemicalFormulaFact({
    id: "karbon-monoksida", name: "Karbon monoksida", formula: "CO", pubchemCid: 281,
    aliases: ["Karbon monoksida", "Karbonmonoksida", "Carbon monoxide"],
  }),
  chemicalFormulaFact({
    id: "asam-klorida", name: "Asam klorida", formula: "HCl", pubchemCid: 313,
    aliases: ["Asam klorida", "Hidrogen klorida", "Hydrochloric acid", "Hydrogen chloride"],
  }),
  chemicalFormulaFact({
    id: "asam-sulfat", name: "Asam sulfat", formula: "H2SO4", pubchemCid: 1118,
    aliases: ["Asam sulfat", "Sulfuric acid", "Sulphuric acid"],
  }),
  chemicalFormulaFact({
    id: "asam-asetat", name: "Asam asetat", formula: "CH3COOH", pubchemCid: 176,
    aliases: ["Asam asetat", "Asam cuka", "Acetic acid"],
    notes: "PubChem CID 176: acetic acid; PubChem stores C2H4O2, conventional school formula CH3COOH.",
  }),
  chemicalFormulaFact({
    id: "glukosa", name: "Glukosa", formula: "C6H12O6", pubchemCid: 5793,
    aliases: ["Glukosa", "Glucose", "Dekstrosa", "Dextrose"],
  }),
  chemicalFormulaFact({
    id: "amonia", name: "Amonia", formula: "NH3", pubchemCid: 222,
    aliases: ["Amonia", "Ammonia"],
  }),
  chemicalFormulaFact({
    id: "metana", name: "Metana", formula: "CH4", pubchemCid: 297,
    aliases: ["Metana", "Methane"],
  }),
  chemicalFormulaFact({
    id: "natrium-hidroksida", name: "Natrium hidroksida", formula: "NaOH", pubchemCid: 14798,
    aliases: ["Natrium hidroksida", "Soda api", "Sodium hydroxide", "Caustic soda"],
  }),
  chemicalFormulaFact({
    id: "kalsium-karbonat", name: "Kalsium karbonat", formula: "CaCO3", pubchemCid: 10112,
    aliases: ["Kalsium karbonat", "Calcium carbonate"],
  }),
  chemicalFormulaFact({
    id: "oksigen", name: "Oksigen", formula: "O2", pubchemCid: 977,
    aliases: ["Oksigen", "Gas oksigen", "Oxygen", "Oxygen gas", "Molecular oxygen"],
    notes: "PubChem CID 977: molecular oxygen O2 (the gas), not the element symbol O.",
  }),
  chemicalFormulaFact({
    id: "hidrogen", name: "Hidrogen", formula: "H2", pubchemCid: 783,
    aliases: ["Hidrogen", "Gas hidrogen", "Hydrogen", "Hydrogen gas", "Molecular hydrogen"],
    notes: "PubChem CID 783: molecular hydrogen H2 (the gas), not the element symbol H.",
  }),
  chemicalFormulaFact({
    id: "nitrogen", name: "Nitrogen", formula: "N2", pubchemCid: 947,
    aliases: ["Nitrogen", "Gas nitrogen", "Nitrogen gas", "Molecular nitrogen"],
    notes: "PubChem CID 947: molecular nitrogen N2 (the gas), not the element symbol N.",
  }),
  chemicalFormulaFact({
    id: "etanol", name: "Etanol", formula: "C2H5OH", pubchemCid: 702,
    aliases: ["Etanol", "Etil alkohol", "Ethanol", "Ethyl alcohol"],
    notes: "PubChem CID 702: ethanol; PubChem stores C2H6O, conventional school formula C2H5OH.",
  }),
  chemicalFormulaFact({
    id: "kalsium-oksida", name: "Kalsium oksida", formula: "CaO", pubchemCid: 14778,
    aliases: ["Kalsium oksida", "Kapur tohor", "Calcium oxide", "Quicklime"],
  }),
  chemicalFormulaFact({
    id: "hidrogen-peroksida", name: "Hidrogen peroksida", formula: "H2O2", pubchemCid: 784,
    aliases: ["Hidrogen peroksida", "Hydrogen peroxide"],
  }),
];

// NASA: Earth's Atmospheric Layers (Goddard) lists the five main layers
// in order from the surface, with what happens in each.
const NASA_ATMOSPHERE_SOURCE =
  "https://www.nasa.gov/image-article/earths-atmospheric-layers-3/";

function atmosphereLayerFacts(args: {
  id: string;
  name: string;
  aliases: string[];
  order: number;
  functionAnswer: string;
  notes: string;
}): FactRecord[] {
  const base = {
    entityId: `atmosphere-${args.id}`,
    entityName: args.name,
    entityType: "ATMOSPHERE_LAYER",
    aliases: args.aliases,
    source: NASA_ATMOSPHERE_SOURCE,
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "static",
    notes: args.notes,
  };
  return [
    {
      ...base,
      relation: "ATMOSPHERE_FUNCTION",
      answer: args.functionAnswer,
      answerType: "FUNCTION",
    },
    {
      ...base,
      relation: "ATMOSPHERE_ORDER",
      answer: String(args.order),
      answerType: "NUMBER",
      notes: `${args.notes} Order ${args.order} of the five main layers counting from Earth's surface.`,
    },
  ];
}

export const ATMOSPHERE_FACTS: FactRecord[] = [
  ...atmosphereLayerFacts({
    id: "troposfer", name: "Troposfer", aliases: ["Troposfer", "Troposphere"],
    order: 1,
    functionAnswer: "Tempat terjadinya cuaca",
    notes: "NASA: troposphere starts at Earth's surface; almost all weather is in this region.",
  }),
  ...atmosphereLayerFacts({
    id: "stratosfer", name: "Stratosfer", aliases: ["Stratosfer", "Stratosphere"],
    order: 2,
    functionAnswer: "Mengandung lapisan ozon yang menyerap radiasi ultraviolet",
    notes: "NASA: stratosphere starts just above the troposphere; the ozone layer absorbing/scattering solar ultraviolet radiation is in this layer.",
  }),
  ...atmosphereLayerFacts({
    id: "mesosfer", name: "Mesosfer", aliases: ["Mesosfer", "Mesosphere"],
    order: 3,
    functionAnswer: "Membakar meteor yang masuk ke atmosfer Bumi",
    notes: "NASA: mesosphere starts just above the stratosphere; meteors burn up in this layer.",
  }),
  ...atmosphereLayerFacts({
    id: "termosfer", name: "Termosfer", aliases: ["Termosfer", "Thermosphere"],
    order: 4,
    functionAnswer: "Tempat terjadinya aurora",
    notes: "NASA: thermosphere starts just above the mesosphere; aurora and satellites occur in this layer.",
  }),
  ...atmosphereLayerFacts({
    id: "eksosfer", name: "Eksosfer", aliases: ["Eksosfer", "Exosphere"],
    order: 5,
    functionAnswer: "Lapisan terluar atmosfer yang berbatasan dengan ruang angkasa",
    notes: "NASA: exosphere is the upper limit of the atmosphere, extending from the top of the thermosphere.",
  }),
];

// NASA Science: planet order/orbits around the Sun; Moon orbits Earth.
const NASA_PLANETS_SOURCE =
  "https://science.nasa.gov/solar-system/planet-sizes-and-locations-in-our-solar-system/";
const NASA_MOON_ORBIT_SOURCE =
  "https://science.nasa.gov/astrobiology/learning-resources/alp/how-did-our-solar-system-form/";
// NASA Science Moons: Facts (largest moons) and the NASA solar-system
// moons lithograph radius table (Titania/Phobos/Moon largest per planet).
const NASA_MOONS_SOURCE = "https://science.nasa.gov/solar-system/moons/facts";
const NASA_MOONS_RADII_SOURCE =
  "https://nasa.gov/wp-content/uploads/2009/12/solar_system_moons_lithograph.pdf";

function orbitsFact(args: {
  id: string;
  name: string;
  entityType: "PLANET" | "SATELLITE";
  aliases: string[];
  answer: string;
  answerType: "STAR" | "PLANET";
  source: string;
  notes: string;
}): FactRecord {
  return {
    entityId: args.id,
    entityName: args.name,
    entityType: args.entityType,
    relation: "ORBITS",
    answer: args.answer,
    answerType: args.answerType,
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: args.notes,
  };
}

function planetOrbitsSun(id: string, name: string, aliases: string[]): FactRecord {
  return orbitsFact({
    id, name, entityType: "PLANET", aliases,
    answer: "Matahari", answerType: "STAR",
    source: NASA_PLANETS_SOURCE,
    notes: `NASA Science: ${name} is one of the eight planets orbiting the Sun.`,
  });
}

function largestSatelliteFact(args: {
  id: string;
  name: string;
  aliases: string[];
  satellite: string;
  source: string;
  notes: string;
}): FactRecord {
  return {
    entityId: args.id,
    entityName: args.name,
    entityType: "PLANET",
    relation: "LARGEST_SATELLITE",
    answer: args.satellite,
    answerType: "SATELLITE",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "static",
    notes: args.notes,
  };
}

export const PLANET_FACTS: FactRecord[] = [
  planetOrbitsSun("planet-merkurius", "Merkurius", ["Merkurius", "Mercury"]),
  planetOrbitsSun("planet-venus", "Venus", ["Venus"]),
  planetOrbitsSun("planet-bumi", "Bumi", ["Bumi", "Earth"]),
  planetOrbitsSun("planet-mars", "Mars", ["Mars"]),
  planetOrbitsSun("planet-jupiter", "Jupiter", ["Jupiter", "Yupiter"]),
  planetOrbitsSun("planet-saturnus", "Saturnus", ["Saturnus", "Saturn"]),
  planetOrbitsSun("planet-uranus", "Uranus", ["Uranus"]),
  planetOrbitsSun("planet-neptunus", "Neptunus", ["Neptunus", "Neptune"]),
  orbitsFact({
    id: "satelit-bulan", name: "Bulan", entityType: "SATELLITE",
    aliases: ["Bulan", "Moon", "The Moon"],
    answer: "Bumi", answerType: "PLANET",
    source: NASA_MOON_ORBIT_SOURCE,
    notes: "NASA Science: our Moon orbits around Earth, just as Earth orbits around the Sun.",
  }),
  largestSatelliteFact({
    id: "planet-bumi", name: "Bumi", aliases: ["Bumi", "Earth"],
    satellite: "Bulan", source: NASA_MOONS_RADII_SOURCE,
    notes: "NASA moons lithograph: Earth's Moon (mean radius 1,737.4 km) is Earth's only/largest natural satellite.",
  }),
  largestSatelliteFact({
    id: "planet-mars", name: "Mars", aliases: ["Mars"],
    satellite: "Phobos", source: NASA_MOONS_RADII_SOURCE,
    notes: "NASA moons lithograph radius table: Phobos (11.1 km) is larger than Deimos (6.2 km), Mars' only other moon.",
  }),
  largestSatelliteFact({
    id: "planet-jupiter", name: "Jupiter", aliases: ["Jupiter", "Yupiter"],
    satellite: "Ganymede", source: NASA_MOONS_SOURCE,
    notes: "NASA Science Moons: Facts: Ganymede is the largest moon in the solar system, orbiting Jupiter.",
  }),
  largestSatelliteFact({
    id: "planet-saturnus", name: "Saturnus", aliases: ["Saturnus", "Saturn"],
    satellite: "Titan", source: NASA_MOONS_SOURCE,
    notes: "NASA Science Moons: Facts: Titan is the second largest moon in the solar system and Saturn's largest.",
  }),
  largestSatelliteFact({
    id: "planet-uranus", name: "Uranus", aliases: ["Uranus"],
    satellite: "Titania", source: NASA_MOONS_RADII_SOURCE,
    notes: "NASA moons lithograph radius table: Titania (788.9 km) is larger than Oberon (761.4 km) and Uranus' other moons.",
  }),
  largestSatelliteFact({
    id: "planet-neptunus", name: "Neptunus", aliases: ["Neptunus", "Neptune"],
    satellite: "Triton", source: NASA_MOONS_SOURCE,
    notes: "NASA Science: Triton is Neptune's largest moon.",
  }),
];

// Gas utama atmosfer planet; hanya planet yang halaman NASA-nya menyebut
// satu gas dominan secara tegas (Merkurius/planet raksasa sengaja tidak ada).
function mainAtmosphereGas(id: string, name: string, aliases: string[], gas: string, source: string, notes: string): FactRecord {
  return {
    entityId: `planet-${id}`,
    entityName: name,
    entityType: "PLANET",
    relation: "ATMOSPHERE_MAIN_GAS",
    answer: gas,
    answerType: "GAS",
    aliases,
    source,
    verifiedAt: "2026-12-27",
    confidence: 0.99,
    temporalScope: "static",
    notes,
  };
}

export const ATMOSPHERE_GAS_FACTS: FactRecord[] = [
  mainAtmosphereGas("bumi", "Bumi", ["Bumi", "Earth"], "Nitrogen",
    "https://science.nasa.gov/earth/facts/",
    "NASA: near the surface, Earth's atmosphere consists of 78% nitrogen, 21% oxygen and 1% other gases."),
  mainAtmosphereGas("mars", "Mars", ["Mars"], "Karbon dioksida",
    "https://science.nasa.gov/mars/facts/",
    "NASA: Mars has a thin atmosphere made up mostly of carbon dioxide, nitrogen and argon."),
  mainAtmosphereGas("venus", "Venus", ["Venus"], "Karbon dioksida",
    "https://science.nasa.gov/venus/venus-facts/",
    "NASA: the atmosphere of Venus is mostly carbon dioxide."),
];
