/**
 * Science/history fact bank expansion, batch 5 (v1.4.31 category worker).
 *
 * Bounded, sourced records only:
 * - ANIMAL_CLASS_FACTS: unambiguous school-level animal classes, including
 *   the classic traps (whale/bat/dolphin/platypus are mammals, penguin is
 *   a bird, seahorse/eel/shark are fish). Spider is deliberately absent:
 *   it is an arachnid, not an insect, and no arachnid class is stored
 *   here, so a spider class question abstains instead of answering
 *   "Serangga" wrongly. Animal entity ids reuse the ANIMAL_DIET_FACTS
 *   ids (animal-sapi, animal-gajah, ...) under a different relation, so
 *   diet and class records for the same animal never collide.
 * - WORLD_EVENT_YEAR_FACTS: world historical events with one school
 *   year. Start/end-ambiguous events are narrowed to the start (or the
 *   dissolution/fall) in both entity name and aliases: the bare names
 *   "Perang Dunia I", "Perang Dunia II", and "Revolusi Prancis" are NOT
 *   aliases, so an end-year question cannot exact-match a start-year
 *   record. "Akhir Perang Dingin" is absent: its year is ambiguous
 *   (1989/1990/1991 depending on definition).
 * - INVENTOR2_FACTS: further school-level inventor/discoverer
 *   attributions under INVENTED_BY, following factBankCulture: where
 *   priority is shared or disputed (electron microscope, helicopter,
 *   mechanical calculator, insulin, sewing machine, pneumatic tyre),
 *   the notes name the other contributors and confidence is lowered.
 *   Deliberately absent: gravity/evolution (theories, not inventions),
 *   blood transfusion, DNA structure, radioactivity, and matches, whose
 *   single-name school attribution is ambiguous.
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";

function animalClassFact(args: {
  id: string;
  name: string;
  animalClass: "Mamalia" | "Burung" | "Ikan" | "Reptil" | "Amfibi" | "Serangga";
  aliases: string[];
  source: string;
  notes: string;
}): FactRecord {
  return {
    entityId: `animal-${args.id}`,
    entityName: args.name,
    entityType: "ANIMAL",
    relation: "ANIMAL_CLASS",
    answer: args.animalClass,
    answerType: "CLASS",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "static",
    notes: args.notes,
  };
}

// Encyclopaedia Britannica animal articles: each article places the
// animal in its class (mammal, bird, fish, reptile, amphibian, insect).
export const ANIMAL_CLASS_FACTS: FactRecord[] = [
  // Mamalia (termasuk jebakan klasik: hidup di air / bisa terbang).
  animalClassFact({
    id: "paus", name: "Paus", animalClass: "Mamalia",
    aliases: ["Paus", "Ikan paus", "Whale"],
    source: "https://www.britannica.com/animal/whale",
    notes: "Encyclopaedia Britannica: whales are aquatic mammals (order Cetacea), not fish, despite living in water.",
  }),
  animalClassFact({
    id: "kelelawar", name: "Kelelawar", animalClass: "Mamalia",
    aliases: ["Kelelawar", "Bat"],
    source: "https://www.britannica.com/animal/bat-mammal",
    notes: "Encyclopaedia Britannica: bats are flying mammals (order Chiroptera), not birds.",
  }),
  animalClassFact({
    id: "lumba-lumba", name: "Lumba-lumba", animalClass: "Mamalia",
    aliases: ["Lumba-lumba", "Lumba lumba", "Dolphin"],
    source: "https://www.britannica.com/animal/dolphin-mammal",
    notes: "Encyclopaedia Britannica: dolphins are toothed whales, i.e. aquatic mammals, not fish.",
  }),
  animalClassFact({
    id: "platipus", name: "Platipus", animalClass: "Mamalia",
    aliases: ["Platipus", "Platypus"],
    source: "https://www.britannica.com/animal/platypus",
    notes: "Encyclopaedia Britannica: the platypus is an egg-laying mammal (monotreme) of eastern Australia and Tasmania.",
  }),
  animalClassFact({
    id: "sapi", name: "Sapi", animalClass: "Mamalia",
    aliases: ["Sapi", "Cow", "Cattle"],
    source: "https://www.britannica.com/animal/mammal",
    notes: "Encyclopaedia Britannica (Mammal): cattle are hoofed mammals; same animal as the ANIMAL_DIET record animal-sapi.",
  }),
  animalClassFact({
    id: "gajah", name: "Gajah", animalClass: "Mamalia",
    aliases: ["Gajah", "Elephant"],
    source: "https://www.britannica.com/animal/elephant",
    notes: "Encyclopaedia Britannica: elephants are large mammals (family Elephantidae); same animal as the ANIMAL_DIET record animal-gajah.",
  }),
  // Burung.
  animalClassFact({
    id: "penguin", name: "Penguin", animalClass: "Burung",
    aliases: ["Penguin"],
    source: "https://www.britannica.com/animal/penguin",
    notes: "Encyclopaedia Britannica: penguins are flightless seabirds, i.e. birds despite not flying.",
  }),
  animalClassFact({
    id: "ayam", name: "Ayam", animalClass: "Burung",
    aliases: ["Ayam", "Chicken"],
    source: "https://www.britannica.com/animal/chicken",
    notes: "Encyclopaedia Britannica: the chicken is a domesticated bird; same animal as the ANIMAL_DIET record animal-ayam.",
  }),
  animalClassFact({
    id: "bebek", name: "Bebek", animalClass: "Burung",
    aliases: ["Bebek", "Itik", "Duck"],
    source: "https://www.britannica.com/animal/duck",
    notes: "Encyclopaedia Britannica: ducks are waterfowl birds (family Anatidae).",
  }),
  // Ikan.
  animalClassFact({
    id: "hiu", name: "Hiu", animalClass: "Ikan",
    aliases: ["Hiu", "Shark"],
    source: "https://www.britannica.com/animal/shark",
    notes: "Encyclopaedia Britannica: sharks are cartilaginous fish; same animal as the ANIMAL_DIET record animal-hiu.",
  }),
  animalClassFact({
    id: "kuda-laut", name: "Kuda laut", animalClass: "Ikan",
    aliases: ["Kuda laut", "Seahorse"],
    source: "https://www.britannica.com/animal/seahorse",
    notes: "Encyclopaedia Britannica: seahorses are small marine fish (genus Hippocampus), despite their horse-like head.",
  }),
  animalClassFact({
    id: "belut", name: "Belut", animalClass: "Ikan",
    aliases: ["Belut", "Eel"],
    source: "https://www.britannica.com/animal/eel",
    notes: "Encyclopaedia Britannica: eels are elongated ray-finned fish (order Anguilliformes), not snakes.",
  }),
  // Reptil.
  animalClassFact({
    id: "ular", name: "Ular", animalClass: "Reptil",
    aliases: ["Ular", "Snake"],
    source: "https://www.britannica.com/animal/snake",
    notes: "Encyclopaedia Britannica: snakes are legless reptiles (suborder Serpentes).",
  }),
  animalClassFact({
    id: "komodo", name: "Komodo", animalClass: "Reptil",
    aliases: ["Komodo", "Kadal komodo", "Komodo dragon"],
    source: "https://www.britannica.com/animal/Komodo-dragon",
    notes: "Encyclopaedia Britannica: the Komodo dragon is a large monitor lizard, i.e. a reptile.",
  }),
  animalClassFact({
    id: "buaya", name: "Buaya", animalClass: "Reptil",
    aliases: ["Buaya", "Crocodile"],
    source: "https://britannica.com/animal/crocodile-order/Natural-history",
    notes: "Encyclopaedia Britannica: crocodiles are reptiles (order Crocodylia); same animal as the ANIMAL_DIET record animal-buaya.",
  }),
  // Amfibi.
  animalClassFact({
    id: "katak", name: "Katak", animalClass: "Amfibi",
    aliases: ["Katak", "Frog"],
    source: "https://www.britannica.com/animal/frog",
    notes: "Encyclopaedia Britannica: frogs are tailless amphibians (order Anura).",
  }),
  // Serangga.
  animalClassFact({
    id: "kupu-kupu", name: "Kupu-kupu", animalClass: "Serangga",
    aliases: ["Kupu-kupu", "Kupu kupu", "Butterfly"],
    source: "https://www.britannica.com/animal/butterfly-insect",
    notes: "Encyclopaedia Britannica: butterflies are insects (order Lepidoptera). Spiders are not stored: they are arachnids, not insects.",
  }),
];

function worldEventYearFact(args: {
  id: string;
  name: string;
  year: string;
  aliases: string[];
  source: string;
  notes: string;
}): FactRecord {
  return {
    entityId: args.id,
    entityName: args.name,
    entityType: "HISTORICAL_EVENT",
    relation: "EVENT_YEAR",
    answer: args.year,
    answerType: "YEAR",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "historical",
    notes: args.notes,
  };
}

// Encyclopaedia Britannica event/topic articles for each world event.
export const WORLD_EVENT_YEAR_FACTS: FactRecord[] = [
  worldEventYearFact({
    id: "perang-dunia-1-awal", name: "Awal Perang Dunia I", year: "1914",
    aliases: ["Awal Perang Dunia I", "Perang Dunia I dimulai", "Mulainya Perang Dunia I", "Awal Perang Dunia 1"],
    source: "https://www.britannica.com/event/World-War-I",
    notes: "Encyclopaedia Britannica: World War I began in 1914 (Austria-Hungary declared war on Serbia on 28 July 1914); start year only, end-year (1918) wording must abstain.",
  }),
  worldEventYearFact({
    id: "perang-dunia-2-awal", name: "Awal Perang Dunia II", year: "1939",
    aliases: ["Awal Perang Dunia II", "Perang Dunia II dimulai", "Mulainya Perang Dunia II", "Awal Perang Dunia 2"],
    source: "https://www.britannica.com/event/World-War-II",
    notes: "Encyclopaedia Britannica: World War II began in 1939 with Germany's invasion of Poland on 1 September 1939; start year only, end-year (1945) wording must abstain.",
  }),
  worldEventYearFact({
    id: "pendaratan-manusia-pertama-di-bulan", name: "Pendaratan manusia pertama di Bulan", year: "1969",
    aliases: ["Pendaratan manusia pertama di Bulan", "Manusia pertama di Bulan", "Pendaratan pertama di Bulan", "Apollo 11 mendarat di Bulan"],
    source: "https://www.britannica.com/topic/Apollo-11",
    notes: "Encyclopaedia Britannica: Apollo 11 landed on the Moon on 20 July 1969, the first crewed Moon landing.",
  }),
  worldEventYearFact({
    id: "runtuhnya-tembok-berlin", name: "Runtuhnya Tembok Berlin", year: "1989",
    aliases: ["Runtuhnya Tembok Berlin", "Tembok Berlin runtuh", "Jatuhnya Tembok Berlin"],
    source: "https://www.britannica.com/event/Berlin-Wall",
    notes: "Encyclopaedia Britannica: the Berlin Wall fell on 9 November 1989; this is the fall, not its construction (1961).",
  }),
  worldEventYearFact({
    id: "pembubaran-uni-soviet", name: "Pembubaran Uni Soviet", year: "1991",
    aliases: ["Pembubaran Uni Soviet", "Uni Soviet bubar", "Bubarnya Uni Soviet"],
    source: "https://www.britannica.com/place/Soviet-Union",
    notes: "Encyclopaedia Britannica: the Soviet Union was dissolved in December 1991 (formally 26 December 1991).",
  }),
  worldEventYearFact({
    id: "revolusi-prancis-awal", name: "Awal Revolusi Prancis", year: "1789",
    aliases: ["Awal Revolusi Prancis", "Revolusi Prancis dimulai", "Mulainya Revolusi Prancis"],
    source: "https://www.britannica.com/event/French-Revolution",
    notes: "Encyclopaedia Britannica: the French Revolution began in 1789 (Estates-General convened and the Bastille fell that year); start year only.",
  }),
  worldEventYearFact({
    id: "deklarasi-kemerdekaan-amerika-serikat", name: "Deklarasi Kemerdekaan Amerika Serikat", year: "1776",
    aliases: ["Deklarasi Kemerdekaan Amerika Serikat", "Deklarasi Kemerdekaan AS", "Declaration of Independence"],
    source: "https://www.britannica.com/topic/Declaration-of-Independence",
    notes: "Encyclopaedia Britannica: the United States Declaration of Independence was adopted on 4 July 1776.",
  }),
  worldEventYearFact({
    id: "tenggelamnya-titanic", name: "Tenggelamnya Titanic", year: "1912",
    aliases: ["Tenggelamnya Titanic", "Titanic tenggelam", "Kapal Titanic tenggelam"],
    source: "https://www.britannica.com/topic/Titanic",
    notes: "Encyclopaedia Britannica: the Titanic sank on 15 April 1912 after striking an iceberg on its maiden voyage.",
  }),
  worldEventYearFact({
    id: "bom-atom-hiroshima", name: "Bom atom Hiroshima", year: "1945",
    aliases: ["Bom atom Hiroshima", "Bom atom di Hiroshima", "Pengeboman atom Hiroshima"],
    source: "https://www.britannica.com/event/atomic-bombings-of-Hiroshima-and-Nagasaki",
    notes: "Encyclopaedia Britannica: the atomic bomb was dropped on Hiroshima on 6 August 1945.",
  }),
  worldEventYearFact({
    id: "pendirian-pbb", name: "Pendirian PBB", year: "1945",
    aliases: ["Pendirian PBB", "PBB berdiri", "Berdirinya PBB", "Pendirian Perserikatan Bangsa-Bangsa"],
    source: "https://www.britannica.com/topic/United-Nations",
    notes: "Encyclopaedia Britannica: the United Nations was founded in 1945; its Charter came into force on 24 October 1945.",
  }),
  worldEventYearFact({
    id: "olimpiade-modern-pertama", name: "Olimpiade modern pertama", year: "1896",
    aliases: ["Olimpiade modern pertama", "Olimpiade modern pertama di Athena", "Olimpiade pertama era modern"],
    source: "https://www.britannica.com/sports/Olympic-Games",
    notes: "Encyclopaedia Britannica: the first modern Olympic Games were held in Athens in 1896.",
  }),
];

function inventor2Fact(args: {
  id: string;
  name: string;
  answer: string;
  aliases: string[];
  source: string;
  notes: string;
  confidence?: number;
}): FactRecord {
  return {
    entityId: args.id,
    entityName: args.name,
    entityType: "INVENTION",
    relation: "INVENTED_BY",
    answer: args.answer,
    answerType: "PERSON",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: args.confidence ?? 0.96,
    temporalScope: "historical",
    notes: args.notes,
  };
}

// Encyclopaedia Britannica biography/technology articles and
// NobelPrize.org facts pages, same sourcing style as factBankCulture.
export const INVENTOR2_FACTS: FactRecord[] = [
  inventor2Fact({
    id: "sinar-x", name: "Sinar-X", answer: "Wilhelm Röntgen",
    aliases: ["Sinar-X", "Sinar X", "X-ray"],
    source: "https://www.nobelprize.org/prizes/physics/1901/rontgen/facts/",
    notes: "NobelPrize.org: Wilhelm Conrad Röntgen discovered X-rays in 1895 and received the first Nobel Prize in Physics (1901); a discovery stored under INVENTED_BY for school wording.",
    confidence: 0.98,
  }),
  inventor2Fact({
    id: "mikroskop-elektron", name: "Mikroskop elektron", answer: "Ernst Ruska",
    aliases: ["Mikroskop elektron", "Electron microscope"],
    source: "https://www.nobelprize.org/prizes/physics/1986/ruska/facts/",
    notes: "NobelPrize.org: Ernst Ruska built the first electron microscope (1933) and shared the 1986 Nobel Prize in Physics; Max Knoll co-developed the early prototype with him.",
    confidence: 0.95,
  }),
  inventor2Fact({
    id: "helikopter", name: "Helikopter", answer: "Igor Sikorsky",
    aliases: ["Helikopter", "Helicopter"],
    source: "https://www.britannica.com/biography/Igor-Sikorsky",
    notes: "Encyclopaedia Britannica: Igor Sikorsky designed and flew the VS-300 (1939), the first practical single-rotor helicopter; earlier rotorcraft attempts by others did not become the standard design.",
    confidence: 0.94,
  }),
  inventor2Fact({
    id: "kalkulator-mekanik", name: "Kalkulator mekanik", answer: "Blaise Pascal",
    aliases: ["Kalkulator mekanik", "Mesin hitung Pascal", "Pascaline"],
    source: "https://www.britannica.com/biography/Blaise-Pascal",
    notes: "Encyclopaedia Britannica: Blaise Pascal built the Pascaline mechanical calculator in the 1640s; Wilhelm Schickard had designed an earlier calculating clock, so Pascal is the school attribution for the mechanical calculator.",
    confidence: 0.95,
  }),
  inventor2Fact({
    id: "termometer-air-raksa", name: "Termometer air raksa", answer: "Daniel Gabriel Fahrenheit",
    aliases: ["Termometer air raksa", "Termometer merkuri", "Mercury thermometer"],
    source: "https://www.britannica.com/biography/Daniel-Gabriel-Fahrenheit",
    notes: "Encyclopaedia Britannica: Daniel Gabriel Fahrenheit invented the mercury-in-glass thermometer in 1714.",
    confidence: 0.97,
  }),
  inventor2Fact({
    id: "stetoskop", name: "Stetoskop", answer: "René Laennec",
    aliases: ["Stetoskop", "Stethoscope"],
    source: "https://www.britannica.com/technology/stethoscope",
    notes: "Encyclopaedia Britannica: René Laennec invented the stethoscope in 1816, first as a rolled paper tube and then a wooden cylinder.",
    confidence: 0.97,
  }),
  inventor2Fact({
    id: "insulin", name: "Insulin", answer: "Frederick Banting",
    aliases: ["Insulin"],
    source: "https://www.nobelprize.org/prizes/medicine/1923/banting/facts/",
    notes: "NobelPrize.org: Frederick Banting and John Macleod received the 1923 Nobel Prize in Medicine for the discovery of insulin (1921-22, with Charles Best and James Collip); a discovery stored under INVENTED_BY for school wording.",
    confidence: 0.94,
  }),
  inventor2Fact({
    id: "tabel-periodik", name: "Tabel periodik", answer: "Dmitri Mendeleev",
    aliases: ["Tabel periodik", "Tabel periodik unsur", "Periodic table"],
    source: "https://www.britannica.com/biography/Dmitri-Mendeleev",
    notes: "Encyclopaedia Britannica: Dmitri Mendeleev published his periodic table of the elements in 1869, arranging elements by atomic weight and predicting undiscovered ones.",
    confidence: 0.97,
  }),
  inventor2Fact({
    id: "mesin-jahit", name: "Mesin jahit", answer: "Elias Howe",
    aliases: ["Mesin jahit", "Sewing machine"],
    source: "https://www.britannica.com/biography/Elias-Howe",
    notes: "Encyclopaedia Britannica: Elias Howe patented the first practical lockstitch sewing machine in the United States in 1846; Barthélemy Thimonnier built an earlier machine and Isaac Singer commercialized the design, so Howe is the school attribution.",
    confidence: 0.94,
  }),
  inventor2Fact({
    id: "ban-pneumatik", name: "Ban pneumatik", answer: "John Boyd Dunlop",
    aliases: ["Ban pneumatik", "Ban angin", "Pneumatic tyre", "Pneumatic tire"],
    source: "https://www.britannica.com/biography/John-Boyd-Dunlop",
    notes: "Encyclopaedia Britannica: John Boyd Dunlop reinvented and patented the pneumatic tyre in 1888, making it practical for bicycles; Robert William Thomson had patented an earlier pneumatic tyre in 1845.",
    confidence: 0.95,
  }),
];
