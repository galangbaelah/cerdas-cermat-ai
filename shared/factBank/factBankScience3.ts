/**
 * Science fact bank expansion, batch 3 (v1.4.29 category worker).
 *
 * Bounded, sourced records only:
 * - ELEMENT_EXPANSION_FACTS: additional school elements beyond the 24 in
 *   factBankScienceGeo (ELEMENT_FACTS), both directions as separate records
 *   (element -> symbol and symbol -> element) so the two directions can
 *   never answer each other.
 * - ANIMAL_DIET_FACTS: unambiguous school-level diet groups. Generic
 *   "beruang"/"monyet"/"hiu" follow the general classification; species
 *   whose diet differs (beruang kutub, panda, hiu paus) do not exact-match
 *   the generic alias, so species wording abstains. Humans are absent.
 * - PLANT_FUNCTION_FACTS: one main school-level function per plant part.
 *   Entity ids/names are plant-scoped ("Akar tumbuhan", plant-part-*) so
 *   they cannot collide with the organelle/organ FUNCTION records in
 *   factBank.ts; the reverse clue direction (function -> part) is not
 *   stored here.
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";

// IUPAC Periodic Table of the Elements (04 May 2022): element names and
// symbols, same source as factBankScienceGeo ELEMENT_FACTS. Indonesian
// names follow school usage; English/Latin names are aliases.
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

export const ELEMENT_EXPANSION_FACTS: FactRecord[] = [
  ...elementPair({ id: "litium", name: "Litium", symbol: "Li", aliases: ["Litium", "Lithium"] }),
  ...elementPair({ id: "berilium", name: "Berilium", symbol: "Be", aliases: ["Berilium", "Beryllium"] }),
  ...elementPair({ id: "boron", name: "Boron", symbol: "B", aliases: ["Boron", "Borium"] }),
  ...elementPair({ id: "fluor", name: "Fluor", symbol: "F", aliases: ["Fluor", "Fluorin", "Fluorine", "Fluorum"] }),
  ...elementPair({ id: "neon", name: "Neon", symbol: "Ne", aliases: ["Neon"] }),
  ...elementPair({ id: "argon", name: "Argon", symbol: "Ar", aliases: ["Argon"] }),
  ...elementPair({ id: "kromium", name: "Kromium", symbol: "Cr", aliases: ["Kromium", "Chromium"] }),
  ...elementPair({ id: "mangan", name: "Mangan", symbol: "Mn", aliases: ["Mangan", "Manganese", "Manganum"] }),
  ...elementPair({ id: "kobalt", name: "Kobalt", symbol: "Co", aliases: ["Kobalt", "Cobalt", "Cobaltum"] }),
  ...elementPair({ id: "nikel", name: "Nikel", symbol: "Ni", aliases: ["Nikel", "Nickel", "Niccolum"] }),
  ...elementPair({ id: "brom", name: "Brom", symbol: "Br", aliases: ["Brom", "Bromin", "Bromine", "Bromum"] }),
  ...elementPair({ id: "kripton", name: "Kripton", symbol: "Kr", aliases: ["Kripton", "Krypton"] }),
  ...elementPair({ id: "stronsium", name: "Stronsium", symbol: "Sr", aliases: ["Stronsium", "Strontium"] }),
  ...elementPair({ id: "barium", name: "Barium", symbol: "Ba", aliases: ["Barium"] }),
  ...elementPair({ id: "platina", name: "Platina", symbol: "Pt", aliases: ["Platina", "Platinum"] }),
  ...elementPair({ id: "radium", name: "Radium", symbol: "Ra", aliases: ["Radium"] }),
  ...elementPair({ id: "radon", name: "Radon", symbol: "Rn", aliases: ["Radon"] }),
  ...elementPair({ id: "xenon", name: "Xenon", symbol: "Xe", aliases: ["Xenon"] }),
  ...elementPair({ id: "sesium", name: "Sesium", symbol: "Cs", aliases: ["Sesium", "Cesium", "Caesium"] }),
  ...elementPair({ id: "tungsten", name: "Tungsten", symbol: "W", aliases: ["Tungsten", "Wolfram", "Wolframium"] }),
  ...elementPair({ id: "titanium", name: "Titanium", symbol: "Ti", aliases: ["Titanium"] }),
  ...elementPair({ id: "vanadium", name: "Vanadium", symbol: "V", aliases: ["Vanadium"] }),
  ...elementPair({ id: "arsen", name: "Arsen", symbol: "As", aliases: ["Arsen", "Arsenic", "Arsenicum"] }),
  ...elementPair({ id: "selenium", name: "Selenium", symbol: "Se", aliases: ["Selenium"] }),
  ...elementPair({ id: "kadmium", name: "Kadmium", symbol: "Cd", aliases: ["Kadmium", "Cadmium"] }),
  ...elementPair({ id: "antimon", name: "Antimon", symbol: "Sb", aliases: ["Antimon", "Antimony", "Stibium"] }),
  ...elementPair({ id: "telurium", name: "Telurium", symbol: "Te", aliases: ["Telurium", "Tellurium"] }),
  ...elementPair({ id: "iridium", name: "Iridium", symbol: "Ir", aliases: ["Iridium"] }),
  ...elementPair({ id: "polonium", name: "Polonium", symbol: "Po", aliases: ["Polonium"] }),
  ...elementPair({ id: "aktinium", name: "Aktinium", symbol: "Ac", aliases: ["Aktinium", "Actinium"] }),
  ...elementPair({ id: "torium", name: "Torium", symbol: "Th", aliases: ["Torium", "Thorium"] }),
  ...elementPair({ id: "plutonium", name: "Plutonium", symbol: "Pu", aliases: ["Plutonium"] }),
];

// Encyclopaedia Britannica animal/nutrition articles. The nutrition
// article covers ruminant herbivores (cattle), hindgut-fermenter
// herbivores (horses, elephants, rabbits), obligate-carnivore cats, and
// omnivores (most monkeys, chickens); the rest have dedicated articles.
const BRITANNICA_NUTRITION_SOURCE =
  "https://www.britannica.com/science/nutrition/Herbivores";
const BRITANNICA_CARNIVORE_SOURCE =
  "https://www.britannica.com/science/carnivore-consumer";
const BRITANNICA_APEX_SOURCE =
  "https://www.britannica.com/science/top-carnivore";

function animalDietFact(args: {
  id: string;
  name: string;
  diet: "Herbivora" | "Karnivora" | "Omnivora";
  aliases: string[];
  source: string;
  notes: string;
  confidence?: number;
}): FactRecord {
  return {
    entityId: `animal-${args.id}`,
    entityName: args.name,
    entityType: "ANIMAL",
    relation: "ANIMAL_DIET",
    answer: args.diet,
    answerType: "DIET_GROUP",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: args.confidence ?? 0.97,
    temporalScope: "static",
    notes: args.notes,
  };
}

export const ANIMAL_DIET_FACTS: FactRecord[] = [
  // Herbivora.
  animalDietFact({
    id: "sapi", name: "Sapi", diet: "Herbivora", aliases: ["Sapi", "Cow", "Cattle"],
    source: BRITANNICA_NUTRITION_SOURCE,
    notes: "Encyclopaedia Britannica (Nutrition): cattle are ruminant herbivores fermenting ingested leaves/forage.",
  }),
  animalDietFact({
    id: "kambing", name: "Kambing", diet: "Herbivora", aliases: ["Kambing", "Goat"],
    source: "https://britannica.com/animal/goat",
    notes: "Encyclopaedia Britannica: goats are ruminant browsers eating foliage, woody plants, and weeds.",
  }),
  animalDietFact({
    id: "kuda", name: "Kuda", diet: "Herbivora", aliases: ["Kuda", "Horse"],
    source: BRITANNICA_NUTRITION_SOURCE,
    notes: "Encyclopaedia Britannica (Nutrition): horses are hindgut-fermenter herbivores.",
  }),
  animalDietFact({
    id: "gajah", name: "Gajah", diet: "Herbivora", aliases: ["Gajah", "Elephant"],
    source: BRITANNICA_NUTRITION_SOURCE,
    notes: "Encyclopaedia Britannica (Nutrition): elephants are hindgut-fermenter herbivores.",
  }),
  animalDietFact({
    id: "jerapah", name: "Jerapah", diet: "Herbivora", aliases: ["Jerapah", "Giraffe"],
    source: "https://www.britannica.com/animal/giraffe",
    notes: "Encyclopaedia Britannica: giraffes browse new shoots and leaves, mainly from acacia trees.",
  }),
  animalDietFact({
    id: "kelinci", name: "Kelinci", diet: "Herbivora", aliases: ["Kelinci", "Rabbit"],
    source: BRITANNICA_NUTRITION_SOURCE,
    notes: "Encyclopaedia Britannica (Nutrition): rabbits are hindgut-fermenter herbivores.",
  }),
  animalDietFact({
    id: "rusa", name: "Rusa", diet: "Herbivora", aliases: ["Rusa", "Deer"],
    source: "https://www.britannica.com/animal/deer",
    notes: "Encyclopaedia Britannica: deer are specialized herbivores feeding on plant food.",
  }),
  // Karnivora.
  animalDietFact({
    id: "singa", name: "Singa", diet: "Karnivora", aliases: ["Singa", "Lion"],
    source: BRITANNICA_CARNIVORE_SOURCE,
    notes: "Encyclopaedia Britannica (Carnivore): lions are well-known predators whose diet consists of other animals.",
  }),
  animalDietFact({
    id: "harimau", name: "Harimau", diet: "Karnivora", aliases: ["Harimau", "Tiger"],
    source: BRITANNICA_CARNIVORE_SOURCE,
    notes: "Encyclopaedia Britannica (Carnivore): tigers prey on animals as large as water buffalo.",
  }),
  animalDietFact({
    id: "serigala", name: "Serigala", diet: "Karnivora", aliases: ["Serigala", "Wolf"],
    source: BRITANNICA_CARNIVORE_SOURCE,
    notes: "Encyclopaedia Britannica (Carnivore): wolves grasp prey with their teeth; diet consists of other animals.",
  }),
  animalDietFact({
    id: "buaya", name: "Buaya", diet: "Karnivora", aliases: ["Buaya", "Crocodile"],
    source: "https://britannica.com/animal/crocodile-order/Natural-history",
    notes: "Encyclopaedia Britannica: crocodiles are of carnivorous habit, preying mainly on fish, birds, and mammals.",
  }),
  animalDietFact({
    id: "hiu", name: "Hiu", diet: "Karnivora", aliases: ["Hiu", "Shark"],
    source: BRITANNICA_APEX_SOURCE,
    notes: "Encyclopaedia Britannica (Apex predator): the largest predatory sharks are flesh-eating apex predators. Generic school grouping; filter-feeding species wording (e.g. hiu paus) does not exact-match this alias.",
    confidence: 0.96,
  }),
  animalDietFact({
    id: "elang", name: "Elang", diet: "Karnivora", aliases: ["Elang", "Eagle"],
    source: BRITANNICA_APEX_SOURCE,
    notes: "Encyclopaedia Britannica (Apex predator): birds of prey such as eagles are flesh-eating apex predators.",
  }),
  // Omnivora.
  animalDietFact({
    id: "beruang", name: "Beruang", diet: "Omnivora", aliases: ["Beruang", "Bear"],
    source: "https://www.britannica.com/animal/bear",
    notes: "Encyclopaedia Britannica: bears are generally omnivorous, except the carnivorous polar bear and bamboo-eating giant panda; species wording does not exact-match this generic alias.",
    confidence: 0.95,
  }),
  animalDietFact({
    id: "ayam", name: "Ayam", diet: "Omnivora", aliases: ["Ayam", "Chicken"],
    source: BRITANNICA_NUTRITION_SOURCE,
    notes: "Encyclopaedia Britannica (Nutrition): chickens are omnivores.",
  }),
  animalDietFact({
    id: "babi", name: "Babi", diet: "Omnivora", aliases: ["Babi", "Pig"],
    source: "https://www.britannica.com/animal/suid",
    notes: "Encyclopaedia Britannica: suids, including domestic pigs, are omnivorous.",
  }),
  animalDietFact({
    id: "monyet", name: "Monyet", diet: "Omnivora", aliases: ["Monyet", "Monkey"],
    source: BRITANNICA_NUTRITION_SOURCE,
    notes: "Encyclopaedia Britannica (Nutrition): most monkeys are omnivores; generic school grouping.",
    confidence: 0.95,
  }),
];

// Encyclopaedia Britannica plant morphology: roots anchor and absorb
// water/minerals, stems support and link roots to leaves via xylem/phloem,
// leaves are the primary photosynthesis site, flowers are the reproductive
// organs, and the ovary matures into a fruit enclosing the seeds.
const BRITANNICA_MORPHOLOGY_SOURCE =
  "https://www.britannica.com/science/morphology-biology/Areas-of-study";
const BRITANNICA_PLANT_SOURCE = "https://www.britannica.com/plant/plant/Stems";

function plantFunctionFact(args: {
  id: string;
  name: string;
  aliases: string[];
  functionAnswer: string;
  source: string;
  notes: string;
}): FactRecord {
  return {
    entityId: `plant-part-${args.id}`,
    entityName: args.name,
    entityType: "PLANT_PART",
    relation: "FUNCTION",
    answer: args.functionAnswer,
    answerType: "FUNCTION",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.97,
    temporalScope: "static",
    notes: args.notes,
  };
}

export const PLANT_FUNCTION_FACTS: FactRecord[] = [
  plantFunctionFact({
    id: "akar", name: "Akar tumbuhan", aliases: ["Akar", "Akar tumbuhan", "Root"],
    functionAnswer: "Menyerap air dan mineral dari tanah",
    source: BRITANNICA_MORPHOLOGY_SOURCE,
    notes: "Encyclopaedia Britannica (Morphology): roots anchor the plant and absorb water, minerals, and other nutrients from the soil.",
  }),
  plantFunctionFact({
    id: "batang", name: "Batang tumbuhan", aliases: ["Batang", "Batang tumbuhan", "Stem"],
    functionAnswer: "Menopang tumbuhan serta mengangkut air dan zat makanan",
    source: BRITANNICA_MORPHOLOGY_SOURCE,
    notes: "Encyclopaedia Britannica (Morphology): the stem supports leaves, flowers, and fruits and links roots with leaves through xylem and phloem.",
  }),
  plantFunctionFact({
    id: "daun", name: "Daun tumbuhan", aliases: ["Daun", "Daun tumbuhan", "Leaf"],
    functionAnswer: "Tempat fotosintesis",
    source: BRITANNICA_PLANT_SOURCE,
    notes: "Encyclopaedia Britannica (Plant): leaves' principal function is to act as the primary site of photosynthesis. Distinct from the kloroplas organelle FUNCTION record (different entity).",
  }),
  plantFunctionFact({
    id: "bunga", name: "Bunga tumbuhan", aliases: ["Bunga", "Bunga tumbuhan", "Flower"],
    functionAnswer: "Alat perkembangbiakan tumbuhan",
    source: BRITANNICA_MORPHOLOGY_SOURCE,
    notes: "Encyclopaedia Britannica (Morphology): reproductive organs are in the flowers, containing pollen-producing anthers and egg-producing ovules.",
  }),
  plantFunctionFact({
    id: "buah", name: "Buah tumbuhan", aliases: ["Buah", "Buah tumbuhan", "Fruit"],
    functionAnswer: "Melindungi biji",
    source: BRITANNICA_PLANT_SOURCE,
    notes: "Encyclopaedia Britannica (Plant): as the ovule develops into a seed, the ovary matures into a fruit enclosing and protecting the seeds.",
  }),
  plantFunctionFact({
    id: "biji", name: "Biji tumbuhan", aliases: ["Biji", "Biji tumbuhan", "Seed"],
    functionAnswer: "Calon tumbuhan baru",
    source: BRITANNICA_PLANT_SOURCE,
    notes: "Encyclopaedia Britannica (Plant): the seed contains the embryo whose embryonic root grows out after the seed absorbs water, forming the new plant.",
  }),
];
