import assert from "node:assert/strict";
import { test } from "node:test";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import {
  COUNTRY_FACTS,
  PROVINCE_FACTS,
  COUNTRY_EXPANSION_FACTS,
  INVENTOR_FACTS,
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
  CHEMICAL_FORMULA_FACTS,
  ATMOSPHERE_FACTS,
  PLANET_FACTS,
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
  FIRST_OFFICE_FACTS,
  PAINTING_FACTS,
  ATMOSPHERE_GAS_FACTS,
  FACT_BANK_FACTS,
  HISTORICAL_POLITY_FACTS,
  LANDMARK_FACTS,
  ORGANELLE_ORGAN_FACTS,
  lookupFactBank,
  validateFactRecords,
} from "../shared/factBank/factBank";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";

const lookup = (q: string) => lookupFactBank(parseQuestionTarget(q));

test("organelle/organ + country fact bank schema stays auditable", () => {
  assert.deepEqual(validateFactRecords(FACT_BANK_FACTS), []);
  assert.equal(HISTORICAL_POLITY_FACTS.length, 12, "old polity facts kept");
  assert.equal(LANDMARK_FACTS.length, 11, "old landmark facts kept");
  assert.ok(ORGANELLE_ORGAN_FACTS.length >= 18, "organelle/organ category added");
  assert.ok(COUNTRY_FACTS.length >= 24, "country category added");
  assert.equal(
    FACT_BANK_FACTS.length,
    HISTORICAL_POLITY_FACTS.length +
      LANDMARK_FACTS.length +
      ORGANELLE_ORGAN_FACTS.length +
      COUNTRY_FACTS.length +
      PROVINCE_FACTS.length +
      COUNTRY_EXPANSION_FACTS.length +
      INVENTOR_FACTS.length +
      PAINTING_FACTS.length +
      ATMOSPHERE_GAS_FACTS.length +
      INSTRUMENT_FACTS.length +
      REGIONAL_CULTURE_FACTS.length +
      ELEMENT_FACTS.length +
      SI_UNIT_FACTS.length +
      GEOGRAPHY_FACTS.length +
      SONG_FACTS.length +
      NOVEL_FACTS.length +
      PANCASILA_FACTS.length +
      COMMEMORATION_FACTS.length +
      KINGDOM_FOUNDER_FACTS.length +
      EVENT_YEAR_FACTS.length +
      CHEMICAL_FORMULA_FACTS.length +
      ATMOSPHERE_FACTS.length +
      PLANET_FACTS.length +
      STANDARD_FORM_FACTS.length +
      SYNONYM_FACTS.length +
      ANTONYM_FACTS.length +
      PROVERB_FACTS.length +
      DISH_FACTS.length +
      CITY_PROVINCE_FACTS.length +
      COUNTRY_EXPANSION2_FACTS.length +
      CONTINENT_FACTS.length +
      ELEMENT_EXPANSION_FACTS.length +
      ANIMAL_DIET_FACTS.length +
      PLANT_FUNCTION_FACTS.length +
      ELEMENT_FINAL_FACTS.length +
      PLANET_ORDER_FACTS.length +
      WORLD_GEOGRAPHY_FACTS.length +
      TEAM_SIZE_FACTS.length +
      GOVERNING_BODY_FACTS.length +
      GAMELAN_FACTS.length +
      REGIONAL_PHRASE_FACTS.length +
      LANDMARK2_FACTS.length +
      STANDARD_FORM2_FACTS.length +
      SYNONYM2_FACTS.length +
      ANTONYM2_FACTS.length +
      COUNTRY_EXPANSION3_FACTS.length +
      CONTINENT2_FACTS.length +
      ANIMAL_CLASS_FACTS.length +
      WORLD_EVENT_YEAR_FACTS.length +
      INVENTOR2_FACTS.length +
      FIRST_OFFICE_FACTS.length,
  );
  for (const fact of [...ORGANELLE_ORGAN_FACTS, ...COUNTRY_FACTS]) {
    assert.match(fact.source, /^https:\/\//, fact.entityId);
    assert.doesNotMatch(fact.source, /dev-ext\.britannica\.com/, fact.entityId);
    assert.equal(fact.verifiedAt, "2026-12-24", fact.entityId);
    assert.ok(fact.confidence >= 0.9 && fact.confidence <= 1, fact.entityId);
    assert.ok(fact.aliases.length >= 1, fact.entityId);
    if (fact.temporalScope === "current") assert.ok(fact.expiresAt, fact.entityId);
  }
});

test("function clue -> organelle and organelle -> function do not swap", () => {
  const hits: Array<[string, string]> = [
    ["Organel yang menjadi tempat utama pembentukan ATP disebut apa?", "Mitokondria"],
    ["Organel tempat respirasi seluler berlangsung adalah?", "Mitokondria"],
    ["Organel yang berfungsi dalam fotosintesis adalah?", "Kloroplas"],
    ["Organel tempat sintesis protein berlangsung disebut apa?", "Ribosom"],
    ["Organel yang memodifikasi, menyortir, dan mengemas protein adalah?", "Badan Golgi"],
    ["Organel yang melakukan pencernaan intrasel disebut apa?", "Lisosom"],
    ["Organel yang menyimpan informasi genetik sel adalah?", "Inti sel"],
    ["Apa fungsi utama mitokondria?", "Pembentukan ATP melalui respirasi seluler"],
    ["Fungsi kloroplas adalah?", "Fotosintesis"],
    ["Ribosom berfungsi untuk apa?", "Sintesis protein"],
    ["Apa fungsi badan Golgi?", "Memodifikasi, menyortir, dan mengemas protein dan lipid"],
  ];
  for (const [q, answer] of hits) assert.equal(lookup(q)?.answer, answer, q);

  // Parser contract: reverse clue and forward function are different relations.
  const reverse = parseQuestionTarget("Organel yang menjadi tempat utama pembentukan ATP disebut apa?");
  assert.equal(reverse.relation, "PERFORMED_BY_ORGANELLE");
  assert.equal(reverse.answerType, "ORGANELLE");
  const forward = parseQuestionTarget("Apa fungsi utama mitokondria?");
  assert.equal(forward.relation, "FUNCTION");
  assert.equal(forward.answerType, "FUNCTION");

  const abstains = [
    // Organ word with an organelle function (and vice versa) must not swap.
    "Organ yang menjadi tempat utama pembentukan ATP disebut apa?",
    "Organel yang memompa darah ke seluruh tubuh adalah?",
    // No explicit organelle type word: photosynthesis could be answered daun.
    "Fotosintesis terjadi di mana?",
    "Organel yang menghasilkan hormon insulin adalah?",
    "Apa fungsi vakuola sentral?",
    "Berikut ini yang bukan organel tempat pembentukan ATP adalah? A. Mitokondria B. Ribosom C. Lisosom D. Kloroplas",
    "Organel yang menjadi tempat utama pembentukan ATP disebut apa? A. Ribosom B. Lisosom C. Kloroplas D. Badan Golgi",
  ];
  for (const q of abstains) assert.equal(lookup(q), null, q);

  assert.equal(
    lookup("Organel yang menjadi tempat utama pembentukan ATP disebut apa? A. Ribosom B. Mitokondria C. Lisosom D. Kloroplas")?.answer,
    "Mitokondria",
  );
});

test("function clue -> organ and organ -> function do not swap", () => {
  const hits: Array<[string, string]> = [
    ["Organ yang memompa darah ke seluruh tubuh adalah?", "Jantung"],
    ["Organ tempat pertukaran oksigen dan karbon dioksida adalah?", "Paru-paru"],
    ["Organ yang menyaring darah dan membentuk urine disebut apa?", "Ginjal"],
    ["Organ yang menghasilkan empedu adalah?", "Hati"],
    ["Apa fungsi utama jantung?", "Memompa darah ke seluruh tubuh"],
    ["Fungsi paru-paru adalah?", "Pertukaran oksigen dan karbon dioksida"],
    ["Ginjal berfungsi untuk apa?", "Menyaring darah dan membentuk urine"],
    ["Apa fungsi hati?", "Menghasilkan empedu"],
  ];
  for (const [q, answer] of hits) assert.equal(lookup(q)?.answer, answer, q);

  const reverse = parseQuestionTarget("Organ yang memompa darah ke seluruh tubuh adalah?");
  assert.equal(reverse.relation, "PERFORMED_BY_ORGAN");
  assert.equal(reverse.answerType, "ORGAN");

  const abstains = [
    "Organ yang menghasilkan hormon insulin adalah?",
    "Apa fungsi limpa?",
    "Berikut ini yang bukan organ pemompa darah adalah? A. Jantung B. Paru-paru C. Ginjal D. Hati",
    "Organ yang memompa darah ke seluruh tubuh adalah? A. Paru-paru B. Ginjal C. Hati D. Lambung",
  ];
  for (const q of abstains) assert.equal(lookup(q), null, q);
});

test("country capital currency official language answer exact entity only", () => {
  const hits: Array<[string, string]> = [
    ["Apa ibu kota Prancis?", "Paris"],
    ["Prancis bermata uang apa?", "Euro"],
    ["Apa bahasa resmi negara Prancis?", "Bahasa Prancis"],
    ["Jerman beribu kota di mana?", "Berlin"],
    ["Apa mata uang resmi Jerman?", "Euro"],
    ["Thailand berbahasa resmi apa?", "Bahasa Thai"],
    ["Apa ibu kota Brasil?", "Brasília"],
    ["Apa mata uang Brasil?", "Real Brasil"],
    ["Apa bahasa resmi Brasil?", "Bahasa Portugis"],
    ["Apa ibu kota Spanyol?", "Madrid"],
    ["Apa ibu kota Korea Selatan?", "Seoul"],
    ["Korea Selatan bermata uang apa?", "Won Korea Selatan"],
    ["Apa bahasa resmi Korea Selatan?", "Bahasa Korea"],
    ["Apa ibu kota Thailand?", "Bangkok"],
    ["Apa mata uang Thailand?", "Baht Thailand"],
    ["Apa ibu kota Vietnam?", "Hanoi"],
    ["Apa mata uang Vietnam?", "Dong Vietnam"],
    ["Apa bahasa resmi Vietnam?", "Bahasa Vietnam"],
    ["Apa ibu kota Mesir?", "Kairo"],
    ["Apa mata uang Mesir?", "Pound Mesir"],
    ["Apa bahasa resmi Mesir?", "Bahasa Arab"],
    // Current-scope facts may answer live wording before their expiry.
    ["Apa ibu kota Prancis saat ini?", "Paris"],
  ];
  for (const [q, answer] of hits) assert.equal(lookup(q)?.answer, answer, q);

  const abstains = [
    // Reverse identifier is a different relation: never answer the identifier.
    "Negara yang beribu kota Paris adalah?",
    "Apa bahasa resmi Jepang?",
    "Siapa presiden Prancis saat ini?",
    "Apa ibu kota Prancis pada tahun 1789?",
    "Berikut ini yang bukan ibu kota Prancis adalah? A. Paris B. Berlin C. Madrid D. Roma",
    "Apa ibu kota Prancis? A. Berlin B. Madrid C. Roma D. London",
  ];
  for (const q of abstains) assert.equal(lookup(q), null, q);

  assert.equal(
    lookup("Apa ibu kota Brasil? A. Sao Paulo B. Brasilia C. Rio de Janeiro D. Salvador")?.answer,
    "Brasília",
  );
});

test("engine uses new fact bank categories and keeps legacy parity outside them", async () => {
  const cases: Array<[string, string, string?]> = [
    ["Organel yang menjadi tempat utama pembentukan ATP disebut apa?", "Mitokondria", "local-fact-bank-engine"],
    ["Organ yang memompa darah ke seluruh tubuh adalah?", "Jantung", "local-fact-bank-engine"],
    ["Apa ibu kota Prancis?", "Paris", "local-fact-bank-engine"],
    ["Apa mata uang Thailand?", "Baht Thailand", "local-fact-bank-engine"],
    // Old fact bank + legacy parity outside the new categories.
    ["Apa ibu kota Kesultanan Demak?", "Bintoro", "local-fact-bank-engine"],
    ["Apa ibu kota Jepang?", "Tokyo"],
    ["Ibu kota negara tempat Kerajaan Majapahit dulu berada adalah?", "Jakarta"],
    ["Apa mata uang Kerajaan Majapahit?", "TIDAK PASTI"],
  ];
  try {
    for (const [question, answer, modelUsed] of cases) {
      clearCache();
      const result = await processCerdasCermatQuery({ question, mode: "LOKAL KETAT" });
      assert.equal(result.answer, answer, question);
      if (modelUsed) assert.equal(result.modelUsed, modelUsed, question);
    }
  } finally {
    clearCache();
  }
});
