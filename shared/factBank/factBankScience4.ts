/**
 * Science fact bank expansion, batch 4 (v1.4.30 category worker).
 *
 * Bounded, sourced records only:
 * - ELEMENT_FINAL_FACTS: the remaining 62 elements of the 118-element
 *   periodic table not already stored in factBankScienceGeo
 *   (ELEMENT_FACTS, 24) or factBankScience3 (ELEMENT_EXPANSION_FACTS, 32),
 *   both directions as separate records (element -> symbol and symbol ->
 *   element) so the two directions can never answer each other. Together
 *   the three sets cover all 118 elements exactly once.
 * - PLANET_ORDER_FACTS: each planet's order from the Sun (1-8). Pluto is
 *   absent: it is not one of the eight planets.
 * - WORLD_GEOGRAPHY_FACTS: world rivers/mountains/lakes located in a
 *   single country. Cross-country features (Rhine, Sahara, Gobi, Ganges,
 *   Danube, Lake Titicaca) are deliberately absent: a single-country
 *   answer for them would be a false certainty. Kilimanjaro, Yangtze,
 *   and Baikal also exist in GEOGRAPHY_FACTS under relation LOCATED_IN;
 *   here they use LOCATED_IN as specified for this batch.
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";

// IUPAC Periodic Table of the Elements (04 May 2022): element names and
// symbols, same source as factBankScienceGeo / factBankScience3. Indonesian
// names follow school usage; English names are aliases where they differ.
const IUPAC_SOURCE =
  "https://iupac.org/wp-content/uploads/2022/07/IUPAC_Periodic_Table-04May22_CRA.pdf";

// NASA Science: planet sizes and locations in our solar system (order of
// the eight planets from the Sun), same source as factBankScience2.
const NASA_PLANETS_SOURCE =
  "https://science.nasa.gov/solar-system/planet-sizes-and-locations-in-our-solar-system/";

// Encyclopaedia Britannica (students): natural landmarks by place —
// Thames (England), Seine (France), Kilimanjaro (Tanzania), Vesuvius and
// Etna (Italy), Yangtze (China), Murray (Australia), Baikal and Volga
// (Russia). Same source as factBankScienceGeo WORLD_SOURCE.
const WORLD_SOURCE = "https://kids.britannica.com/students/article/609556";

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

export const ELEMENT_FINAL_FACTS: FactRecord[] = [
  ...elementPair({ id: "skandium", name: "Skandium", symbol: "Sc", aliases: ["Skandium", "Scandium"] }),
  ...elementPair({ id: "galium", name: "Galium", symbol: "Ga", aliases: ["Galium", "Gallium"] }),
  ...elementPair({ id: "germanium", name: "Germanium", symbol: "Ge", aliases: ["Germanium"] }),
  ...elementPair({ id: "rubidium", name: "Rubidium", symbol: "Rb", aliases: ["Rubidium"] }),
  ...elementPair({ id: "itrium", name: "Itrium", symbol: "Y", aliases: ["Itrium", "Yttrium"] }),
  ...elementPair({ id: "zirkonium", name: "Zirkonium", symbol: "Zr", aliases: ["Zirkonium", "Zirconium"] }),
  ...elementPair({ id: "niobium", name: "Niobium", symbol: "Nb", aliases: ["Niobium"] }),
  ...elementPair({ id: "molibdenum", name: "Molibdenum", symbol: "Mo", aliases: ["Molibdenum", "Molybdenum"] }),
  ...elementPair({ id: "teknesium", name: "Teknesium", symbol: "Tc", aliases: ["Teknesium", "Technetium"] }),
  ...elementPair({ id: "rutenium", name: "Rutenium", symbol: "Ru", aliases: ["Rutenium", "Ruthenium"] }),
  ...elementPair({ id: "rodium", name: "Rodium", symbol: "Rh", aliases: ["Rodium", "Rhodium"] }),
  ...elementPair({ id: "paladium", name: "Paladium", symbol: "Pd", aliases: ["Paladium", "Palladium"] }),
  ...elementPair({ id: "indium", name: "Indium", symbol: "In", aliases: ["Indium"] }),
  ...elementPair({ id: "lantanum", name: "Lantanum", symbol: "La", aliases: ["Lantanum", "Lanthanum"] }),
  ...elementPair({ id: "serium", name: "Serium", symbol: "Ce", aliases: ["Serium", "Cerium"] }),
  ...elementPair({ id: "praseodimium", name: "Praseodimium", symbol: "Pr", aliases: ["Praseodimium", "Praseodymium"] }),
  ...elementPair({ id: "neodimium", name: "Neodimium", symbol: "Nd", aliases: ["Neodimium", "Neodymium"] }),
  ...elementPair({ id: "prometium", name: "Prometium", symbol: "Pm", aliases: ["Prometium", "Promethium"] }),
  ...elementPair({ id: "samarium", name: "Samarium", symbol: "Sm", aliases: ["Samarium"] }),
  ...elementPair({ id: "europium", name: "Europium", symbol: "Eu", aliases: ["Europium"] }),
  ...elementPair({ id: "gadolinium", name: "Gadolinium", symbol: "Gd", aliases: ["Gadolinium"] }),
  ...elementPair({ id: "terbium", name: "Terbium", symbol: "Tb", aliases: ["Terbium"] }),
  ...elementPair({ id: "disprosium", name: "Disprosium", symbol: "Dy", aliases: ["Disprosium", "Dysprosium"] }),
  ...elementPair({ id: "holmium", name: "Holmium", symbol: "Ho", aliases: ["Holmium"] }),
  ...elementPair({ id: "erbium", name: "Erbium", symbol: "Er", aliases: ["Erbium"] }),
  ...elementPair({ id: "tulium", name: "Tulium", symbol: "Tm", aliases: ["Tulium", "Thulium"] }),
  ...elementPair({ id: "iterbium", name: "Iterbium", symbol: "Yb", aliases: ["Iterbium", "Ytterbium"] }),
  ...elementPair({ id: "lutesium", name: "Lutesium", symbol: "Lu", aliases: ["Lutesium", "Lutetium"] }),
  ...elementPair({ id: "hafnium", name: "Hafnium", symbol: "Hf", aliases: ["Hafnium"] }),
  ...elementPair({ id: "tantalum", name: "Tantalum", symbol: "Ta", aliases: ["Tantalum"] }),
  ...elementPair({ id: "renium", name: "Renium", symbol: "Re", aliases: ["Renium", "Rhenium"] }),
  ...elementPair({ id: "osmium", name: "Osmium", symbol: "Os", aliases: ["Osmium"] }),
  ...elementPair({ id: "talium", name: "Talium", symbol: "Tl", aliases: ["Talium", "Thallium"] }),
  ...elementPair({ id: "bismut", name: "Bismut", symbol: "Bi", aliases: ["Bismut", "Bismuth"] }),
  ...elementPair({ id: "astatin", name: "Astatin", symbol: "At", aliases: ["Astatin", "Astatine"] }),
  ...elementPair({ id: "fransium", name: "Fransium", symbol: "Fr", aliases: ["Fransium", "Francium"] }),
  ...elementPair({ id: "protaktinium", name: "Protaktinium", symbol: "Pa", aliases: ["Protaktinium", "Protactinium"] }),
  ...elementPair({ id: "neptunium", name: "Neptunium", symbol: "Np", aliases: ["Neptunium"] }),
  ...elementPair({ id: "amerisium", name: "Amerisium", symbol: "Am", aliases: ["Amerisium", "Americium"] }),
  ...elementPair({ id: "kurium", name: "Kurium", symbol: "Cm", aliases: ["Kurium", "Curium"] }),
  ...elementPair({ id: "berkelium", name: "Berkelium", symbol: "Bk", aliases: ["Berkelium"] }),
  ...elementPair({ id: "kalifornium", name: "Kalifornium", symbol: "Cf", aliases: ["Kalifornium", "Californium"] }),
  ...elementPair({ id: "einsteinium", name: "Einsteinium", symbol: "Es", aliases: ["Einsteinium"] }),
  ...elementPair({ id: "fermium", name: "Fermium", symbol: "Fm", aliases: ["Fermium"] }),
  ...elementPair({ id: "mendelevium", name: "Mendelevium", symbol: "Md", aliases: ["Mendelevium"] }),
  ...elementPair({ id: "nobelium", name: "Nobelium", symbol: "No", aliases: ["Nobelium"] }),
  ...elementPair({ id: "lawrensium", name: "Lawrensium", symbol: "Lr", aliases: ["Lawrensium", "Lawrencium"] }),
  ...elementPair({ id: "rutherfordium", name: "Rutherfordium", symbol: "Rf", aliases: ["Rutherfordium"] }),
  ...elementPair({ id: "dubnium", name: "Dubnium", symbol: "Db", aliases: ["Dubnium"] }),
  ...elementPair({ id: "seaborgium", name: "Seaborgium", symbol: "Sg", aliases: ["Seaborgium"] }),
  ...elementPair({ id: "bohrium", name: "Bohrium", symbol: "Bh", aliases: ["Bohrium"] }),
  ...elementPair({ id: "hassium", name: "Hassium", symbol: "Hs", aliases: ["Hassium"] }),
  ...elementPair({ id: "meitnerium", name: "Meitnerium", symbol: "Mt", aliases: ["Meitnerium"] }),
  ...elementPair({ id: "darmstadtium", name: "Darmstadtium", symbol: "Ds", aliases: ["Darmstadtium"] }),
  ...elementPair({ id: "roentgenium", name: "Roentgenium", symbol: "Rg", aliases: ["Roentgenium"] }),
  ...elementPair({ id: "kopernisium", name: "Kopernisium", symbol: "Cn", aliases: ["Kopernisium", "Copernicium"] }),
  ...elementPair({ id: "nihonium", name: "Nihonium", symbol: "Nh", aliases: ["Nihonium"] }),
  ...elementPair({ id: "flerovium", name: "Flerovium", symbol: "Fl", aliases: ["Flerovium"] }),
  ...elementPair({ id: "moskovium", name: "Moskovium", symbol: "Mc", aliases: ["Moskovium", "Moscovium"] }),
  ...elementPair({ id: "livermorium", name: "Livermorium", symbol: "Lv", aliases: ["Livermorium"] }),
  ...elementPair({ id: "tenesin", name: "Tenesin", symbol: "Ts", aliases: ["Tenesin", "Tennessine"] }),
  ...elementPair({ id: "oganeson", name: "Oganeson", symbol: "Og", aliases: ["Oganeson", "Oganesson"] }),
];

function planetOrderFact(args: {
  id: string;
  name: string;
  aliases: string[];
  order: number;
}): FactRecord {
  return {
    entityId: args.id,
    entityName: args.name,
    entityType: "PLANET",
    relation: "PLANET_ORDER",
    answer: String(args.order),
    answerType: "NUMBER",
    aliases: args.aliases,
    source: NASA_PLANETS_SOURCE,
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: `NASA Science: ${args.name} is planet number ${args.order} from the Sun.`,
  };
}

export const PLANET_ORDER_FACTS: FactRecord[] = [
  planetOrderFact({ id: "planet-merkurius", name: "Merkurius", aliases: ["Merkurius", "Mercury"], order: 1 }),
  planetOrderFact({ id: "planet-venus", name: "Venus", aliases: ["Venus"], order: 2 }),
  planetOrderFact({ id: "planet-bumi", name: "Bumi", aliases: ["Bumi", "Earth"], order: 3 }),
  planetOrderFact({ id: "planet-mars", name: "Mars", aliases: ["Mars"], order: 4 }),
  planetOrderFact({ id: "planet-jupiter", name: "Jupiter", aliases: ["Jupiter", "Yupiter"], order: 5 }),
  planetOrderFact({ id: "planet-saturnus", name: "Saturnus", aliases: ["Saturnus", "Saturn"], order: 6 }),
  planetOrderFact({ id: "planet-uranus", name: "Uranus", aliases: ["Uranus"], order: 7 }),
  planetOrderFact({ id: "planet-neptunus", name: "Neptunus", aliases: ["Neptunus", "Neptune"], order: 8 }),
];

function worldGeographyFact(args: {
  id: string;
  name: string;
  kind: "RIVER" | "MOUNTAIN" | "DESERT" | "LAKE";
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

export const WORLD_GEOGRAPHY_FACTS: FactRecord[] = [
  worldGeographyFact({
    id: "sungai-thames", name: "Sungai Thames", kind: "RIVER", country: "Britania Raya",
    aliases: ["Sungai Thames", "Thames", "River Thames", "Thames River"],
    notes: "Encyclopaedia Britannica natural landmarks by place: Thames River (England), in the United Kingdom.",
  }),
  worldGeographyFact({
    id: "sungai-seine", name: "Sungai Seine", kind: "RIVER", country: "Prancis",
    aliases: ["Sungai Seine", "Seine", "Seine River"],
    notes: "Encyclopaedia Britannica natural landmarks by place: Seine River (France).",
  }),
  worldGeographyFact({
    id: "gunung-vesuvius", name: "Gunung Vesuvius", kind: "MOUNTAIN", country: "Italia",
    aliases: ["Gunung Vesuvius", "Vesuvius", "Mount Vesuvius"],
    notes: "Encyclopaedia Britannica natural landmarks by place: Mount Vesuvius (Italy).",
  }),
  worldGeographyFact({
    id: "gunung-etna", name: "Gunung Etna", kind: "MOUNTAIN", country: "Italia",
    aliases: ["Gunung Etna", "Etna", "Mount Etna"],
    notes: "Encyclopaedia Britannica natural landmarks by place: Mount Etna (Sicily, Italy).",
  }),
  worldGeographyFact({
    id: "sungai-murray", name: "Sungai Murray", kind: "RIVER", country: "Australia",
    aliases: ["Sungai Murray", "Murray", "Murray River"],
    notes: "Encyclopaedia Britannica natural landmarks by place: Murray River (Australia).",
  }),
  worldGeographyFact({
    id: "sungai-volga", name: "Sungai Volga", kind: "RIVER", country: "Rusia",
    aliases: ["Sungai Volga", "Volga", "Volga River"],
    notes: "Encyclopaedia Britannica natural landmarks by place: Volga River (Russia).",
  }),
];
