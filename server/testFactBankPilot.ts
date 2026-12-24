import assert from "node:assert/strict";
import { test } from "node:test";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import {
  HISTORICAL_POLITY_FACTS,
  lookupFactBank,
  validateFactRecords,
  type FactRecord,
} from "./factBank";
import { clearCache, processCerdasCermatQuery } from "./aiEngine";

const lookup = (q: string, context?: { previousEntityText?: string }) =>
  lookupFactBank(parseQuestionTarget(q, context));

test("fact bank pilot schema is auditable and unique", () => {
  assert.deepEqual(validateFactRecords(HISTORICAL_POLITY_FACTS), []);
  assert.ok(HISTORICAL_POLITY_FACTS.length >= 5);
  for (const fact of HISTORICAL_POLITY_FACTS) {
    assert.match(fact.source, /^https:\/\//);
    assert.match(fact.verifiedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(fact.confidence >= 0.9 && fact.confidence <= 1);
  }

  const broken: FactRecord[] = [
    { ...HISTORICAL_POLITY_FACTS[0], source: "", verifiedAt: "" },
    { ...HISTORICAL_POLITY_FACTS[0] },
    {
      ...HISTORICAL_POLITY_FACTS[1],
      entityId: "temporal-example",
      temporalScope: "current",
      expiresAt: undefined,
    },
  ];
  const errors = validateFactRecords(broken).join("\n");
  assert.match(errors, /source/);
  assert.match(errors, /verifiedAt/);
  assert.match(errors, /duplicate/);
  assert.match(errors, /expiresAt/);
});

test("fact bank pilot answers only exact entity + relation", () => {
  const hits: Array<[string, string]> = [
    ["Apa ibu kota Kerajaan Majapahit?", "Trowulan"],
    ["Ibu kota Sriwijaya adalah kota apa?", "Palembang"],
    ["Kerajaan Kadiri beribu kota di mana?", "Daha"],
    ["Apa ibu kota Kerajaan Sunda?", "Pakuan Pajajaran"],
    ["Kesultanan Banten beribu kota di mana?", "Surasowan"],
    // Alias / spelling variation of the same entity, not a different polity.
    ["Apa ibu kota Kerajaan Kediri?", "Daha"],
    ["Apa ibu kota Pajajaran?", "Pakuan Pajajaran"],
  ];
  for (const [q, answer] of hits) {
    assert.equal(lookup(q)?.answer, answer, q);
  }

  const abstains = [
    // Relation swapped: pilot only stores CAPITAL.
    "Apa mata uang Kerajaan Majapahit?",
    "Apa bahasa resmi Kerajaan Majapahit?",
    "Siapa pendiri Kerajaan Majapahit?",
    // Container-country capital is a different relation owner.
    "Ibu kota negara tempat Kerajaan Majapahit dulu berada adalah?",
    // Similar / unknown entities must not substring-match a pilot entity.
    "Apa ibu kota Kerajaan Majapahit Baru?",
    "Apa ibu kota Kerajaan Mataram Kuno?",
    "Apa ibu kota Sunda Kelapa?",
    // Negation / exclusion is not decided by a single positive fact.
    "Berikut ini yang bukan ibu kota Kerajaan Majapahit adalah? A. Trowulan B. Daha C. Pakuan Pajajaran D. Surasowan",
    // Dated/live wording can change the correct capital over time.
    "Apa ibu kota Kerajaan Majapahit pada tahun 1479?",
    "Apa ibu kota Kerajaan Majapahit saat ini?",
    // Choice list that does not contain the stored answer.
    "Apa ibu kota Kerajaan Majapahit? A. Daha B. Palembang C. Surasowan D. Jakarta",
  ];
  for (const q of abstains) {
    assert.equal(lookup(q), null, q);
  }

  // A choice list containing the exact fact may use it.
  assert.equal(
    lookup("Apa ibu kota Kerajaan Majapahit? A. Daha B. Trowulan C. Surasowan D. Jakarta")?.answer,
    "Trowulan",
  );
  // Anchored follow-up resolves through the stage-1 parser context.
  assert.equal(
    lookup("Apa ibu kota kerajaan itu?", { previousEntityText: "Kerajaan Majapahit" })?.answer,
    "Trowulan",
  );
  assert.equal(lookup("Apa ibu kota kerajaan itu?"), null);
});

test("expired facts abstain instead of answering locally", () => {
  const expired: FactRecord[] = [{
    entityId: "example-polity",
    entityName: "Kerajaan Contoh",
    entityType: "HISTORICAL_POLITY",
    relation: "CAPITAL",
    answer: "Kota Contoh",
    answerType: "CITY",
    aliases: ["Contoh"],
    source: "https://example.invalid/source",
    verifiedAt: "2026-01-01",
    expiresAt: "2026-06-01",
    confidence: 0.99,
    temporalScope: "dated",
  }];
  const target = parseQuestionTarget("Apa ibu kota Kerajaan Contoh?");
  assert.equal(lookupFactBank(target, { records: expired, now: new Date("2026-05-01T00:00:00Z") })?.answer, "Kota Contoh");
  assert.equal(lookupFactBank(target, { records: expired, now: new Date("2026-12-24T00:00:00Z") }), null);
});

test("engine uses fact bank pilot and keeps legacy parity outside it", async () => {
  const cases: Array<[string, string, string?]> = [
    ["Apa ibu kota Kerajaan Majapahit?", "Trowulan", "local-fact-bank-engine"],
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
