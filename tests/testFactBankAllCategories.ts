import assert from "node:assert/strict";
import test from "node:test";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { FACT_BANK_FACTS, lookupFactBank, validateFactRecords } from "../shared/factBank/factBank";
import { PROVINCE_FACTS, COUNTRY_EXPANSION_FACTS } from "../shared/factBank/factBankProvincesCountries";
import { INVENTOR_FACTS, INSTRUMENT_FACTS, REGIONAL_CULTURE_FACTS } from "../shared/factBank/factBankCulture";
import { ELEMENT_FACTS, SI_UNIT_FACTS, GEOGRAPHY_FACTS } from "../shared/factBank/factBankScienceGeo";

function answer(question: string, previousEntityText?: string): string | null {
  return lookupFactBank(parseQuestionTarget(question, { previousEntityText }))?.answer ?? null;
}

test("fact bank all categories: schema valid and size grows beyond 67", () => {
  assert.deepEqual(validateFactRecords(FACT_BANK_FACTS), []);
  assert.ok(FACT_BANK_FACTS.length > 200, `expected >200 facts, got ${FACT_BANK_FACTS.length}`);
  assert.equal(PROVINCE_FACTS.length, 38);
  assert.ok(COUNTRY_EXPANSION_FACTS.length >= 40);
  assert.ok(INVENTOR_FACTS.length >= 15);
  assert.ok(INSTRUMENT_FACTS.length >= 12);
  assert.ok(REGIONAL_CULTURE_FACTS.length >= 24);
  assert.ok(ELEMENT_FACTS.length >= 40);
  assert.ok(SI_UNIT_FACTS.length >= 15);
  assert.ok(GEOGRAPHY_FACTS.length >= 15);
  for (const fact of FACT_BANK_FACTS) {
    assert.ok(fact.source.startsWith("https://"), `${fact.entityId} source must be https`);
    assert.ok(fact.verifiedAt, `${fact.entityId} verifiedAt required`);
  }
});

test("provinces: capital hits, container and unknown abstain", () => {
  assert.equal(answer("Ibu kota provinsi Jawa Barat adalah?"), "Bandung");
  assert.equal(answer("Ibu kota Kalimantan Selatan di mana?"), "Banjarbaru");
  assert.equal(answer("Ibu kota Maluku Utara adalah?"), "Sofifi");
  assert.equal(answer("Ibu kota Papua Pegunungan adalah?"), "Wamena");
  assert.equal(answer("Mata uang provinsi Jawa Barat adalah?"), null);
  assert.equal(answer("Ibu kota provinsi Narnia adalah?"), null);
  assert.equal(answer("Ibu kota negara tempat Majapahit dulu berada adalah?"), null);
});

test("countries expansion: capital/currency/language separated", () => {
  assert.equal(answer("Ibu kota Malaysia adalah?"), "Kuala Lumpur");
  assert.equal(answer("Mata uang Malaysia adalah?"), "Ringgit");
  assert.equal(answer("Bahasa resmi Malaysia adalah?"), "Bahasa Melayu");
  assert.equal(answer("Ibu kota Italia adalah?"), "Roma");
  assert.equal(answer("Mata uang Jepang adalah?"), "Yen");
  // Japan official language is de facto: must abstain, never false certainty.
  assert.equal(answer("Bahasa resmi Jepang adalah?"), null);
  assert.equal(answer("Ibu kota Korea Utara adalah?"), "Pyongyang"); // added batch 3
  assert.equal(answer("Ibu kota negara beribu kota Paris adalah?"), null);
});

test("inventors: direction kept apart, unknown abstains", () => {
  assert.equal(answer("Siapa penemu telepon?"), "Alexander Graham Bell");
  assert.equal(answer("Lampu pijar ditemukan oleh siapa?"), "Thomas Alva Edison");
  assert.equal(answer("Siapa yang menemukan penisilin?"), "Alexander Fleming");
  assert.equal(answer("Siapa penemu mesin waktu?"), null);
  assert.equal(answer("Bukan penemu telepon adalah siapa?"), null);
});

test("instruments and regional culture", () => {
  assert.equal(answer("Alat musik angklung berasal dari daerah mana?"), "Jawa Barat");
  assert.equal(answer("Saluang adalah alat musik tradisional dari daerah mana?"), "Sumatera Barat");
  assert.equal(answer("Sasando berasal dari provinsi mana?"), "Nusa Tenggara Timur");
  assert.equal(answer("Rumah adat Sumatera Barat adalah?"), "Rumah Gadang");
  assert.equal(answer("Senjata tradisional Jawa Barat adalah?"), "Kujang");
  assert.equal(answer("Alat musik gamelan berasal dari negara mana?"), null);
});

test("elements and SI units both directions", () => {
  assert.equal(answer("Simbol unsur besi adalah?"), "Fe");
  assert.equal(answer("Lambang kimia emas adalah?"), "Au");
  assert.equal(answer("Unsur dengan simbol Fe adalah?"), "Besi");
  assert.equal(answer("Simbol Na adalah unsur apa?"), "Natrium");
  assert.equal(answer("Satuan SI untuk gaya adalah?"), "Newton");
  assert.equal(answer("Satuan internasional massa adalah?"), "Kilogram");
  assert.equal(answer("Simbol unsur kryptonite adalah?"), null);
});

test("geography: province location only when single and clear", () => {
  assert.equal(answer("Danau Toba terletak di provinsi mana?"), "Sumatera Utara");
  assert.equal(answer("Gunung Rinjani berada di provinsi mana?"), "Nusa Tenggara Barat");
  assert.equal(answer("Sungai Kapuas terletak di provinsi mana?"), "Kalimantan Barat");
  assert.equal(answer("Gunung Fuji terletak di negara mana?"), "Jepang");
  // Cross-border / multi-province features abstain in the fact bank.
  assert.equal(answer("Sungai Bengawan Solo terletak di provinsi mana?"), null);
  assert.equal(answer("Gunung Everest terletak di negara mana?"), null);
});

test("old fact bank still answers and parity outside scope holds", () => {
  assert.equal(answer("Ibu kota Kerajaan Majapahit adalah?"), "Trowulan");
  assert.equal(answer("Patung Liberty merupakan hadiah untuk Amerika Serikat dari negara apa?"), "Prancis");
  assert.equal(answer("Organel yang menjadi tempat utama pembentukan ATP disebut apa?"), "Mitokondria");
  assert.equal(answer("Ibu kota Jepang adalah?"), "Tokyo");
  assert.equal(answer("Mata uang Kerajaan Majapahit adalah?"), null);
});
