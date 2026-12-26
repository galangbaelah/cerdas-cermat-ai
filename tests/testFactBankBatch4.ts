import assert from "node:assert/strict";
import test from "node:test";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { FACT_BANK_FACTS, lookupFactBank, validateFactRecords } from "../shared/factBank/factBank";
import { ELEMENT_FINAL_FACTS, PLANET_ORDER_FACTS, WORLD_GEOGRAPHY_FACTS } from "../shared/factBank/factBankScience4";
import { TEAM_SIZE_FACTS, GOVERNING_BODY_FACTS } from "../shared/factBank/factBankSports";
import { GAMELAN_FACTS, REGIONAL_PHRASE_FACTS, LANDMARK2_FACTS } from "../shared/factBank/factBankCulture2";

function answer(question: string): string | null {
  return lookupFactBank(parseQuestionTarget(question))?.answer ?? null;
}

test("batch4 schema, elements complete 118", () => {
  assert.deepEqual(validateFactRecords(FACT_BANK_FACTS), []);
  assert.equal(FACT_BANK_FACTS.filter((f) => f.relation === "ELEMENT_SYMBOL").length, 118);
  assert.ok(FACT_BANK_FACTS.length > 1050, `got ${FACT_BANK_FACTS.length}`);
  assert.ok(PLANET_ORDER_FACTS.length === 8 && WORLD_GEOGRAPHY_FACTS.length >= 6);
  assert.ok(TEAM_SIZE_FACTS.length >= 8 && GOVERNING_BODY_FACTS.length >= 12);
  assert.ok(GAMELAN_FACTS.length >= 8 && REGIONAL_PHRASE_FACTS.length >= 8 && LANDMARK2_FACTS.length >= 15);
});

test("batch4 answers", () => {
  assert.equal(answer("Simbol unsur oganeson adalah?"), "Og");
  assert.equal(answer("Planet ketiga dari Matahari adalah?"), null); // reverse order not stored
  assert.equal(answer("Urutan planet Bumi dari Matahari adalah?"), "3");
  assert.equal(answer("Gunung Kilimanjaro terletak di negara mana?"), "Tanzania");
  assert.equal(answer("Berapa jumlah pemain sepak bola dalam satu tim di lapangan?"), "11");
  assert.equal(answer("Induk organisasi sepak bola dunia adalah?"), "FIFA");
  assert.equal(answer("Induk organisasi bulu tangkis dunia adalah?"), "BWF");
  assert.equal(answer("Menara Pisa terletak di negara mana?"), "Italia");
  assert.equal(answer("Arti kata horas adalah?") !== null, true);
});
