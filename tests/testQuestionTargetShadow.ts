import assert from "node:assert/strict";
import { test } from "node:test";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import {
  clearCache,
  clearQuestionTargetShadowMetrics,
  getQuestionTargetShadowMetrics,
  processCerdasCermatQuery,
  setQuestionTargetShadowEnabled,
} from "../server/aiEngine";

type Case = {
  q: string;
  relation?: string;
  owner?: string;
  answerType?: string;
  negated?: boolean;
  freshness?: string;
  ambiguous?: boolean;
  context?: { previousEntityText?: string; previousRelation?: string };
};

const cases: Case[] = [
  // Donor vs recipient vs location, including donor attributes.
  { q: "Menara contoh merupakan hadiah untuk Kanada dari negara apa?", relation: "GIFTED_BY", owner: "donor", answerType: "COUNTRY" },
  { q: "Negara mana yang menerima hadiah menara contoh?", relation: "GIFT_RECIPIENT", owner: "recipient", answerType: "COUNTRY" },
  { q: "Di negara mana menara contoh berada?", relation: "LOCATED_IN", owner: "entity", answerType: "COUNTRY" },
  { q: "Ibu kota negara pemberi hadiah menara contoh adalah?", relation: "CAPITAL", owner: "donor", answerType: "CITY" },
  { q: "Bahasa resmi negara pemberi hadiah menara contoh adalah?", relation: "OFFICIAL_LANGUAGE", owner: "donor", answerType: "LANGUAGE" },
  { q: "Menara contoh dihadiahkan kepada negara mana?", relation: "GIFT_RECIPIENT", owner: "recipient" },
  { q: "Siapa pemberi hadiah monumen contoh kepada kota itu?", relation: "GIFTED_BY", owner: "donor" },
  { q: "Monumen contoh merupakan hadiah negara apa?", ambiguous: true },
  // Possessive attributes vs explicit country container.
  { q: "Apa ibu kota Kerajaan Contoh Kuno?", relation: "CAPITAL", owner: "entity", answerType: "CITY" },
  { q: "Apa mata uang Kerajaan Contoh Kuno?", relation: "CURRENCY", owner: "entity", answerType: "CURRENCY" },
  { q: "Apa bahasa resmi Kerajaan Contoh Kuno?", relation: "OFFICIAL_LANGUAGE", owner: "entity", answerType: "LANGUAGE" },
  { q: "Ibu kota negara tempat Kerajaan Contoh Kuno dulu berada adalah?", relation: "CAPITAL", owner: "container_country", answerType: "CITY" },
  { q: "Bahasa resmi negara beribu kota Oslo adalah?", relation: "OFFICIAL_LANGUAGE", owner: "entity", answerType: "LANGUAGE" },
  { q: "Mata uang negara berbahasa resmi Jepang adalah?", relation: "CURRENCY", owner: "entity", answerType: "CURRENCY" },
  { q: "Apa ibu kota Kanada?", relation: "CAPITAL", owner: "entity", answerType: "CITY" },
  { q: "Kerajaan Contoh Kuno dulu berada di negara apa?", relation: "LOCATED_IN", owner: "entity", answerType: "COUNTRY" },
  // pH / pOH known-vs-asked and concentration target.
  { q: "Konsentrasi OH- 10^-2 M, pH-nya berapa?", relation: "PH", answerType: "NUMBER" },
  { q: "Konsentrasi H+ 10^-6 M, pOH larutan itu berapa?", relation: "POH", answerType: "NUMBER" },
  { q: "Jika pOH larutan 5, pH larutan itu berapa?", relation: "PH", answerType: "NUMBER" },
  { q: "Jika pH larutan 4, berapa konsentrasi H+ larutan itu?", relation: "CONCENTRATION_H", answerType: "NUMBER" },
  { q: "Jika pH larutan 4, berapa konsentrasi OH- larutan itu?", relation: "CONCENTRATION_OH", answerType: "NUMBER" },
  { q: "Nilai 10^-6 adalah?", relation: "ARITHMETIC_VALUE", answerType: "NUMBER" },
  { q: "pH dan pOH larutan itu berapa?", ambiguous: true },
  // Derivative vs function value.
  { q: "Turunan fungsi f(x)=3x²+2x pada x=2 bernilai berapa?", relation: "DERIVATIVE_AT", answerType: "NUMBER" },
  { q: "Diketahui f(x)=3x²+2x, berapakah nilai f(2)?", relation: "FUNCTION_VALUE", answerType: "NUMBER" },
  { q: "Berapakah nilai g'(-1) untuk g(x)=2x³-3x²+5?", relation: "DERIVATIVE_AT", answerType: "NUMBER" },
  // Organelle vs organ, dynasty vs country/location.
  { q: "Organel tempat utama pembentukan ATP disebut apa?", relation: "PERFORMED_BY_ORGANELLE", answerType: "ORGANELLE" },
  { q: "Organel tempat fotosintesis berlangsung adalah?", relation: "PERFORMED_BY_ORGANELLE", answerType: "ORGANELLE" },
  { q: "Organ tumbuhan tempat fotosintesis berlangsung adalah?", relation: "ORGAN", answerType: "ORGAN" },
  { q: "Organ yang menghasilkan insulin adalah?", relation: "ORGAN", answerType: "ORGAN" },
  { q: "Dinasti apa yang membangun bangunan contoh di India?", relation: "DYNASTY", answerType: "DYNASTY" },
  { q: "Bangunan contoh peninggalan wangsa manakah?", relation: "DYNASTY", answerType: "DYNASTY" },
  { q: "Di negara mana bangunan contoh peninggalan Dinasti Contoh berada?", relation: "LOCATED_IN", answerType: "COUNTRY" },
  // Negation and choices.
  { q: "Berikut ini yang bukan logam alkali adalah? A. Litium B. Natrium C. Kalsium D. Kalium", relation: "MEMBER_OF", negated: true },
  { q: "Kecuali satu, semua berikut adalah organel. Manakah pengecualiannya? A. Ribosom B. Lisosom C. Hati D. Vakuola", negated: true },
  { q: "Organel penghasil ATP adalah? A. Ribosom B. Mitokondria C. Lisosom D. Vakuola", relation: "PERFORMED_BY_ORGANELLE", answerType: "ORGANELLE" },
  { q: "Apa ibu kota Kanada? A. Toronto B. Ottawa C. Vancouver D. Montreal", relation: "CAPITAL", answerType: "CITY" },
  // Temporal.
  { q: "Siapa presiden Indonesia saat ini?", relation: "CURRENT_OFFICE_HOLDER", answerType: "PERSON", freshness: "live" },
  { q: "Siapa Kapolri sekarang?", relation: "CURRENT_OFFICE_HOLDER", answerType: "PERSON", freshness: "live" },
  { q: "Siapa presiden Indonesia pada tahun 1998?", relation: "OFFICE_HOLDER_AT", answerType: "PERSON", freshness: "dated" },
  { q: "Berapa harga emas hari ini?", relation: "PRICE", answerType: "NUMBER", freshness: "live" },
  { q: "Siapa juara turnamen contoh terakhir?", relation: "LATEST_WINNER", freshness: "dated" },
  { q: "Siapa presiden pertama Indonesia?", relation: "FIRST_OFFICE_HOLDER", answerType: "PERSON", freshness: "static" },
  // Follow-up anchored and unanchored.
  { q: "Apa ibu kota negara itu?", relation: "CAPITAL", owner: "entity", context: { previousEntityText: "Kanada" } },
  { q: "Mata uangnya apa?", relation: "CURRENCY", owner: "entity", context: { previousEntityText: "Kanada" } },
  { q: "Apa ibu kota negara itu?", ambiguous: true },
  { q: "Lalu bahasa resminya apa?", relation: "OFFICIAL_LANGUAGE", context: { previousEntityText: "Kanada" } },
];

test("shadow target parser held-out corpus metrics", () => {
  let scored = 0;
  let correct = 0;
  let falseConfident = 0;
  const latencies: number[] = [];

  for (const c of cases) {
    const started = performance.now();
    const target = parseQuestionTarget(c.q, c.context);
    latencies.push(performance.now() - started);

    if (c.ambiguous) {
      scored++;
      const ok = target.confidence < 0.8 && target.ambiguities.length > 0;
      if (ok) correct++;
      if (!ok && target.confidence >= 0.8) falseConfident++;
      assert.ok(ok, `${c.q} -> ${JSON.stringify(target)}`);
      continue;
    }
    if (c.relation) {
      scored++;
      const ok =
        target.relation === c.relation &&
        (c.owner === undefined || target.relationOwner === c.owner) &&
        (c.answerType === undefined || target.answerType === c.answerType) &&
        (c.negated === undefined || target.negated === c.negated) &&
        (c.freshness === undefined || target.temporal?.freshness === c.freshness);
      if (ok) correct++;
      if (!ok && target.confidence >= 0.8) falseConfident++;
      assert.ok(ok, `${c.q} -> ${JSON.stringify(target)}`);
    } else if (c.negated !== undefined) {
      assert.equal(target.negated, c.negated, c.q);
      assert.equal(target.choices?.length, 4, c.q);
    }
  }

  const accuracy = correct / scored;
  const falseConfidentRate = falseConfident / scored;
  const sorted = [...latencies].sort((a, b) => a - b);
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)];
  assert.ok(accuracy >= 0.95, `accuracy=${accuracy}`);
  assert.ok(falseConfidentRate <= 0.01, `falseConfidentRate=${falseConfidentRate}`);
  assert.ok(p95 < 20, `parser p95=${p95}ms`);
});

test("shadow parser knowns, choices, and entity text stay structured", () => {
  const ph = parseQuestionTarget("Konsentrasi OH- 10^-2 M, pH-nya berapa?");
  assert.deepEqual(ph.knowns, [{ name: "CONCENTRATION_OH", value: "10^-2", unit: "M" }]);

  const choice = parseQuestionTarget("Apa ibu kota Kanada? A. Toronto B. Ottawa C. Vancouver D. Montreal");
  assert.equal(choice.rawKind, "choice");
  assert.deepEqual(choice.choices, ["Toronto", "Ottawa", "Vancouver", "Montreal"]);
  assert.match(choice.entityText ?? "", /Kanada/);

  const followUp = parseQuestionTarget("Apa ibu kota negara itu?", { previousEntityText: "Kanada" });
  assert.equal(followUp.rawKind, "follow_up");
  assert.equal(followUp.entityText, "Kanada");
});

test("shadow mode does not change local answers and records metadata only", async () => {
  const questions = [
    "Turunan fungsi f(x)=3x²+2x pada x=2 bernilai berapa?",
    "Konsentrasi OH- 10^-2 M pada 25°C, pH-nya berapa?",
    "Patung Liberty merupakan hadiah untuk Amerika Serikat dari negara apa?",
    "Apa ibu kota Kerajaan Majapahit?",
  ];

  const runAll = async () => {
    const results = [];
    for (const question of questions) {
      clearCache();
      const result = await processCerdasCermatQuery({ question, mode: "LOKAL KETAT" });
      results.push({
        answer: result.answer,
        engine: result.engine,
        modelUsed: result.modelUsed,
        category: result.category,
        confidence: result.confidence,
      });
    }
    return results;
  };

  try {
    setQuestionTargetShadowEnabled(false);
    clearQuestionTargetShadowMetrics();
    const withoutShadow = await runAll();
    assert.equal(getQuestionTargetShadowMetrics().total, 0);

    setQuestionTargetShadowEnabled(true);
    clearQuestionTargetShadowMetrics();
    const withShadow = await runAll();
    assert.deepEqual(withShadow, withoutShadow);

    const metrics = getQuestionTargetShadowMetrics();
    assert.equal(metrics.total, questions.length);
    assert.ok(metrics.byRelation.DERIVATIVE_AT >= 1);
    assert.ok(metrics.byRelation.PH >= 1);
    assert.ok(metrics.byRelation.GIFTED_BY >= 1);
    assert.ok(metrics.byRelation.CAPITAL >= 1);
    assert.ok(metrics.parserLatencyMs.p95 < 20);
    const serialized = JSON.stringify(metrics);
    for (const question of questions) assert.ok(!serialized.includes(question));
    assert.ok(!serialized.includes("Prancis"));
    assert.ok(!serialized.includes("Trowulan"));
  } finally {
    setQuestionTargetShadowEnabled(true);
    clearCache();
  }
});
