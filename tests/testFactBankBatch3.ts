import assert from "node:assert/strict";
import test from "node:test";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { FACT_BANK_FACTS, lookupFactBank, validateFactRecords } from "../shared/factBank/factBank";
import { CITY_PROVINCE_FACTS } from "../shared/factBank/factBankCities";
import { COUNTRY_EXPANSION2_FACTS, CONTINENT_FACTS } from "../shared/factBank/factBankCountries2";
import { ELEMENT_EXPANSION_FACTS, ANIMAL_DIET_FACTS, PLANT_FUNCTION_FACTS } from "../shared/factBank/factBankScience3";

function answer(question: string): string | null {
  return lookupFactBank(parseQuestionTarget(question))?.answer ?? null;
}

test("batch3 schema and growth", () => {
  assert.deepEqual(validateFactRecords(FACT_BANK_FACTS), []);
  assert.ok(FACT_BANK_FACTS.length > 700, `got ${FACT_BANK_FACTS.length}`);
  assert.ok(CITY_PROVINCE_FACTS.length >= 50);
  assert.ok(COUNTRY_EXPANSION2_FACTS.length >= 60 && CONTINENT_FACTS.length >= 30);
  assert.ok(ELEMENT_EXPANSION_FACTS.length >= 50 && ANIMAL_DIET_FACTS.length >= 15 && PLANT_FUNCTION_FACTS.length >= 5);
});

test("cities and countries", () => {
  assert.equal(answer("Kota Surabaya terletak di provinsi mana?"), "Jawa Timur");
  assert.equal(answer("Batam berada di provinsi apa?"), "Kepulauan Riau");
  assert.equal(answer("Ibu kota Korea Utara adalah?"), "Pyongyang");
  assert.equal(answer("Apa mata uang Pakistan?") !== null, true);
  assert.equal(answer("Negara Jepang terletak di benua apa?"), "Asia");
  assert.equal(answer("Prancis berada di benua mana?"), "Eropa");
  assert.equal(answer("Rusia terletak di benua apa?"), null); // transcontinental: abstain
});

test("science3", () => {
  assert.equal(answer("Simbol unsur litium adalah?"), "Li");
  assert.equal(answer("Unsur dengan simbol Pt adalah?"), "Platina");
  assert.equal(answer("Sapi termasuk hewan apa berdasarkan makanannya?"), "Herbivora");
  assert.equal(answer("Singa termasuk golongan hewan apa?"), "Karnivora");
  assert.equal(answer("Apa fungsi akar pada tumbuhan?") !== null, true);
});
