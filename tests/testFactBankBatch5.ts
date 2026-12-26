import assert from "node:assert/strict";
import test from "node:test";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { FACT_BANK_FACTS, lookupFactBank, validateFactRecords } from "../shared/factBank/factBank";
import { STANDARD_FORM2_FACTS, SYNONYM2_FACTS, ANTONYM2_FACTS } from "../shared/factBank/factBankLanguage2";
import { COUNTRY_EXPANSION3_FACTS, CONTINENT2_FACTS } from "../shared/factBank/factBankCountries3";
import { ANIMAL_CLASS_FACTS, WORLD_EVENT_YEAR_FACTS, INVENTOR2_FACTS } from "../shared/factBank/factBankScience5";

function answer(question: string): string | null {
  return lookupFactBank(parseQuestionTarget(question))?.answer ?? null;
}

test("batch5 schema and growth", () => {
  assert.deepEqual(validateFactRecords(FACT_BANK_FACTS), []);
  assert.ok(FACT_BANK_FACTS.length > 1350, `got ${FACT_BANK_FACTS.length}`);
  assert.ok(STANDARD_FORM2_FACTS.length >= 30 && SYNONYM2_FACTS.length >= 12 && ANTONYM2_FACTS.length >= 12);
  assert.ok(COUNTRY_EXPANSION3_FACTS.length >= 100 && CONTINENT2_FACTS.length >= 40);
  assert.ok(ANIMAL_CLASS_FACTS.length >= 15 && WORLD_EVENT_YEAR_FACTS.length >= 10 && INVENTOR2_FACTS.length >= 8);
});

test("batch5 answers", () => {
  assert.equal(answer("Bentuk baku kata hutang adalah?"), "utang");
  assert.equal(answer("Ibu kota Fiji adalah?"), "Suva");
  assert.equal(answer("Negara Fiji terletak di benua apa?"), "Oseania");
  assert.equal(answer("Paus termasuk kelas hewan apa?"), "Mamalia");
  assert.equal(answer("Kelelawar termasuk kelas hewan apa?"), "Mamalia");
  assert.equal(answer("Awal Perang Dunia II terjadi pada tahun berapa?"), "1939");
  assert.equal(answer("Siapa penemu sinar-X?") !== null, true);
});
