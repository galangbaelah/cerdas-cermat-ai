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

const lookup = (q: string, context?: { previousEntityText?: string }) =>
  lookupFactBank(parseQuestionTarget(q, context));

test("expanded fact bank schema stays auditable", () => {
  assert.deepEqual(validateFactRecords(FACT_BANK_FACTS), []);
  assert.ok(HISTORICAL_POLITY_FACTS.length >= 12, "polity category expanded");
  assert.ok(LANDMARK_FACTS.length >= 11, "landmark category added");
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
  for (const fact of FACT_BANK_FACTS) {
    assert.match(fact.source, /^https:\/\//, fact.entityId);
    assert.match(fact.verifiedAt, /^\d{4}-\d{2}-\d{2}$/, fact.entityId);
    assert.ok(fact.confidence >= 0.9 && fact.confidence <= 1, fact.entityId);
    assert.ok(fact.aliases.length >= 1, fact.entityId);
  }
});

test("expanded polity capitals answer only exact entity + CAPITAL", () => {
  const hits: Array<[string, string]> = [
    ["Apa ibu kota Kesultanan Demak?", "Bintoro"],
    ["Kesultanan Aceh Darussalam beribu kota di mana?", "Banda Aceh"],
    ["Apa ibu kota Kerajaan Gowa?", "Somba Opu"],
    ["Apa ibu kota Kerajaan Tarumanagara?", "Sundapura"],
    ["Apa ibu kota Kerajaan Tarumanegara?", "Sundapura"],
    ["Kesultanan Siak Sri Indrapura beribu kota di mana?", "Siak Sri Indrapura"],
    ["Apa ibu kota Kesultanan Palembang Darussalam?", "Palembang"],
    ["Apa ibu kota Kerajaan Singasari?", "Kutaraja"],
    ["Apa ibu kota Kerajaan Singhasari?", "Kutaraja"],
  ];
  for (const [q, answer] of hits) assert.equal(lookup(q)?.answer, answer, q);

  const abstains = [
    "Apa mata uang Kesultanan Demak?",
    "Apa bahasa resmi Kesultanan Aceh Darussalam?",
    "Siapa pendiri Kerajaan Gowa?",
    "Ibu kota negara tempat Kesultanan Demak dulu berada adalah?",
    "Apa ibu kota Kerajaan Demak Baru?",
    "Apa ibu kota Kerajaan Mataram Kuno?",
    "Berikut ini yang bukan ibu kota Kesultanan Demak adalah? A. Bintoro B. Daha C. Trowulan D. Palembang",
    "Apa ibu kota Kesultanan Demak pada tahun 1546?",
    "Apa ibu kota Kesultanan Demak saat ini?",
    "Apa ibu kota Kesultanan Demak? A. Daha B. Trowulan C. Surasowan D. Jakarta",
  ];
  for (const q of abstains) assert.equal(lookup(q), null, q);

  assert.equal(
    lookup("Apa ibu kota Kesultanan Demak? A. Daha B. Bintoro C. Trowulan D. Jakarta")?.answer,
    "Bintoro",
  );
  assert.equal(
    lookup("Apa ibu kota kerajaan itu?", { previousEntityText: "Kerajaan Gowa" })?.answer,
    "Somba Opu",
  );
  assert.equal(lookup("Apa ibu kota kerajaan itu?"), null);
});

test("landmark donor recipient location and dynasty do not swap", () => {
  const hits: Array<[string, string]> = [
    ["Patung Liberty merupakan hadiah untuk Amerika Serikat dari negara apa?", "Prancis"],
    ["Patung Liberty dihadiahkan kepada negara mana?", "Amerika Serikat"],
    ["Di negara mana Patung Liberty berada?", "Amerika Serikat"],
    ["Di negara mana Menara Eiffel berada?", "Prancis"],
    ["Taj Mahal berada di negara mana?", "India"],
    ["Taj Mahal merupakan peninggalan Dinasti apa?", "Mughal"],
    ["Di negara mana Candi Borobudur berada?", "Indonesia"],
    ["Di negara mana Angkor Wat berada?", "Kamboja"],
    ["Di negara mana Colosseum berada?", "Italia"],
    ["Di negara mana Koloseum berada?", "Italia"],
    ["Di negara mana Tembok Besar berada?", "Tiongkok"],
    ["Di negara mana Piramida Giza berada?", "Mesir"],
  ];
  for (const [q, answer] of hits) assert.equal(lookup(q)?.answer, answer, q);

  const abstains = [
    // No donor fact stored for these landmarks: never answer their location.
    "Menara Eiffel merupakan hadiah dari negara apa?",
    "Taj Mahal dihadiahkan kepada negara mana?",
    "Patung Liberty merupakan peninggalan Dinasti apa?",
    "Di negara mana Candi Borobudur Baru berada?",
    "Berikut ini yang bukan negara tempat Menara Eiffel berada adalah? A. Prancis B. Italia C. Spanyol D. Jerman",
    "Di negara mana Menara Eiffel berada saat ini?",
    "Di negara mana Menara Eiffel berada? A. Italia B. Spanyol C. Jerman D. Belanda",
  ];
  for (const q of abstains) assert.equal(lookup(q), null, q);

  assert.equal(
    lookup("Di negara mana Menara Eiffel berada? A. Italia B. Prancis C. Spanyol D. Jerman")?.answer,
    "Prancis",
  );
});

test("engine uses expanded fact bank and keeps legacy parity outside it", async () => {
  const cases: Array<[string, string, string?]> = [
    ["Apa ibu kota Kesultanan Demak?", "Bintoro", "local-fact-bank-engine"],
    ["Patung Liberty merupakan hadiah untuk Amerika Serikat dari negara apa?", "Prancis", "local-fact-bank-engine"],
    ["Di negara mana Menara Eiffel berada?", "Prancis", "local-fact-bank-engine"],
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
