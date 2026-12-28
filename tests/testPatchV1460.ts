/** v1.4.60: identitas soal dalam mode bayangan. Korpus: tests/data/questionIdentityV1.json. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { processCerdasCermatQuery } from "../server/aiEngine";
import {
  clearQuestionIdentityShadow,
  getQuestionIdentityShadowMetrics,
  recordQuestionIdentityShadow,
} from "../server/questionIdentityShadow";
import { FACT_BANK_FACTS } from "../shared/factBank/factBank";
import { buildQuestionIdentity } from "../shared/questionIdentity";

interface Corpus {
  same: Record<string, string[][]>;
  different: Record<string, [string, string][]>;
  unanchored: string[];
}
const corpus: Corpus = JSON.parse(readFileSync("tests/data/questionIdentityV1.json", "utf8"));
const canonical: { question: string }[] = JSON.parse(readFileSync("tests/data/canonicalCorpusV1.json", "utf8"));
const key = (question: string) => buildQuestionIdentity(question)?.key ?? null;

// Soal yang sama harus dikenali.
const groups = Object.values(corpus.same).flat();
for (const [first, ...variants] of groups) {
  assert.ok(key(first), first);
  for (const variant of variants) assert.equal(key(variant), key(first), `harus sama: ${first} / ${variant}`);
}

// Soal berbeda tidak boleh disamakan. Ini syarat mutlak.
for (const [a, b] of Object.values(corpus.different).flat()) {
  assert.ok(key(a) && key(b), `${a} / ${b}`);
  assert.notEqual(key(a), key(b), `harus berbeda: ${a} / ${b}`);
}
const ownerOf = new Map<string, number>();
groups.forEach((group, i) => {
  assert.ok(!ownerOf.has(key(group[0])!), `dua kelompok berbeda bertabrakan: ${group[0]}`);
  ownerOf.set(key(group[0])!, i);
});

// Menukar dua kata isi harus mengubah identitas.
const NEUTRAL = /^(?:apa|apakah|siapa|siapakah|yang|nama|negara|adalah|di|dari|mana|berada)$/;
let swaps = 0;
for (const { question } of canonical) {
  const words = question.replace(/[?.,:]/g, " ").trim().split(/\s+/);
  const original = key(words.join(" "));
  if (!original) continue;
  for (let i = 0; i + 1 < words.length; i++) {
    const [a, b] = [words[i].toLowerCase(), words[i + 1].toLowerCase()];
    if (a === b || NEUTRAL.test(a) || NEUTRAL.test(b) || a === "pertama" || b === "pertama") continue;
    const swapped = [...words];
    [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
    swaps++;
    assert.notEqual(key(swapped.join(" ")), original, `${question} -> ${swapped.join(" ")}`);
  }
}
assert.ok(swaps > 300, `hanya ${swaps} pertukaran diuji`);

// Fakta dengan jawaban berbeda tidak boleh berbagi identitas.
const answers = new Map<string, string>();
for (const fact of FACT_BANK_FACTS) {
  const relation = { CAPITAL: "ibu kota", CURRENCY: "mata uang", OFFICIAL_LANGUAGE: "bahasa resmi" }[fact.relation];
  const id = relation && key(`Apa ${relation} ${fact.entityName}?`);
  if (!id) continue;
  assert.equal(answers.get(id) ?? fact.answer, fact.answer, fact.entityName);
  answers.set(id, fact.answer);
}
assert.ok(answers.size > 100, `hanya ${answers.size} fakta diuji`);

for (const question of corpus.unanchored) assert.equal(key(question), null, `merujuk soal sebelumnya: ${question}`);
for (const question of ["", "   ", "???"]) assert.equal(key(question), null);

// Pencatat bayangan: menghitung dengan benar dan tidak membocorkan teks.
clearQuestionIdentityShadow();
recordQuestionIdentityShadow("Siapa penemu telepon?", "Bell");
recordQuestionIdentityShadow("Telepon ditemukan oleh siapa?", "bell.");
recordQuestionIdentityShadow("Siapa penemu telepon?", "Meucci");
recordQuestionIdentityShadow("Siapa penemu telepon?", "TIDAK PASTI");
recordQuestionIdentityShadow("Kapan dia lahir?", "1847");
recordQuestionIdentityShadow("Apa rumus kimia CO?", "x");
recordQuestionIdentityShadow("Apa rumus kimia Co?", "y");
assert.deepEqual(getQuestionIdentityShadowMetrics(), { total: 7, withoutIdentity: 1, newlyMatched: 1, answerConflicts: 1, legacyMixups: 1 });

// Terpasang di mesin, dan jawabannya tetap.
clearQuestionIdentityShadow();
const result = await processCerdasCermatQuery({ question: "Apa ibu kota Jepang?", mode: "AUTO", localOnly: true });
assert.match(result.answer, /Tokyo/);
assert.equal(getQuestionIdentityShadowMetrics().total, 1);
clearQuestionIdentityShadow();

console.log("ALL v1.4.60 REGRESSION TESTS PASSED");
