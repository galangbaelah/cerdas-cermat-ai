import assert from "node:assert/strict";
import test from "node:test";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { FACT_BANK_FACTS, lookupFactBank, validateFactRecords } from "../shared/factBank/factBank";
import { SONG_FACTS, NOVEL_FACTS, PANCASILA_FACTS, COMMEMORATION_FACTS, KINGDOM_FOUNDER_FACTS, EVENT_YEAR_FACTS } from "../shared/factBank/factBankHistory";
import { CHEMICAL_FORMULA_FACTS, ATMOSPHERE_FACTS, PLANET_FACTS } from "../shared/factBank/factBankScience2";
import { STANDARD_FORM_FACTS, SYNONYM_FACTS, ANTONYM_FACTS, PROVERB_FACTS, DISH_FACTS } from "../shared/factBank/factBankLanguage";

function answer(question: string): string | null {
  return lookupFactBank(parseQuestionTarget(question))?.answer ?? null;
}

test("batch2 schema and growth", () => {
  assert.deepEqual(validateFactRecords(FACT_BANK_FACTS), []);
  assert.ok(FACT_BANK_FACTS.length > 450, `got ${FACT_BANK_FACTS.length}`);
  assert.ok(SONG_FACTS.length >= 12 && NOVEL_FACTS.length >= 8);
  assert.equal(PANCASILA_FACTS.length, 10);
  assert.ok(COMMEMORATION_FACTS.length >= 10 && KINGDOM_FOUNDER_FACTS.length >= 6 && EVENT_YEAR_FACTS.length >= 10);
  assert.ok(CHEMICAL_FORMULA_FACTS.length >= 15 && ATMOSPHERE_FACTS.length >= 10 && PLANET_FACTS.length >= 12);
  assert.ok(STANDARD_FORM_FACTS.length >= 15 && SYNONYM_FACTS.length >= 12 && ANTONYM_FACTS.length >= 12);
  assert.ok(PROVERB_FACTS.length >= 10 && DISH_FACTS.length >= 10);
});

test("history categories", () => {
  assert.equal(answer("Siapa pencipta lagu Indonesia Raya?"), "W. R. Supratman");
  assert.equal(answer("Lagu Halo-Halo Bandung diciptakan oleh siapa?"), "Ismail Marzuki");
  assert.equal(answer("Siapa penulis novel Laskar Pelangi?"), "Andrea Hirata");
  assert.equal(answer("Lambang sila pertama Pancasila adalah?"), "Bintang Emas");
  assert.equal(answer("Bunyi sila ketiga Pancasila adalah?"), "Persatuan Indonesia");
  assert.equal(answer("Hari Pendidikan Nasional diperingati setiap tanggal berapa?"), "2 Mei");
  assert.equal(answer("Siapa pendiri Kerajaan Majapahit?"), "Raden Wijaya");
  assert.equal(answer("Proklamasi Kemerdekaan Indonesia terjadi pada tahun berapa?"), "1945");
  assert.equal(answer("Siapa pendiri Kerajaan Sriwijaya?"), null);
});

test("science2 categories", () => {
  assert.equal(answer("Rumus kimia air adalah?"), "H2O");
  assert.equal(answer("Rumus kimia garam dapur adalah?"), "NaCl");
  assert.equal(answer("Lapisan atmosfer tempat terjadinya cuaca adalah?"), null); // clue form not in bank
  assert.equal(answer("Apa fungsi lapisan ozon?"), null);
  assert.equal(answer("Fungsi troposfer adalah?") !== null, true);
  assert.equal(answer("Planet Jupiter mengelilingi apa?"), "Matahari");
  assert.equal(answer("Satelit terbesar Jupiter adalah?"), "Ganymede");
  assert.equal(answer("Satelit terbesar Merkurius adalah?"), null);
});

test("language categories", () => {
  assert.equal(answer("Bentuk baku kata apotik adalah?"), "apotek");
  assert.equal(answer("Kata baku dari ijin adalah?"), "izin");
  assert.equal(answer("Sinonim kata epilog adalah?"), "penutup");
  assert.equal(answer("Antonim kata epilog adalah?"), "prolog");
  assert.equal(answer("Makna peribahasa tong kosong nyaring bunyinya adalah?") !== null, true);
  assert.equal(answer("Rendang adalah makanan khas dari daerah mana?"), "Sumatera Barat");
  assert.equal(answer("Pempek berasal dari provinsi mana?"), "Sumatera Selatan");
});
