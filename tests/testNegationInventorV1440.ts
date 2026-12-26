import assert from "node:assert/strict";
import test from "node:test";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";

/**
 * v1.4.41 — sisa negasi/penemu/kuantor dua entitas.
 * Kelas kesalahan: blok negasi spesifik localGeneralKnowledge menjawab
 * substring tanpa parsing opsi/kuantor (minta dua, dijawab satu);
 * kunci generik penemu (vaksin/lampu/pesawat/mobil) menangkap entitas
 * berkualifikasi baru (vaksin COVID-19 -> Jenner); kuantor dua entitas
 * relasi non-risky first-match (bahasa resmi dua negara -> satu bahasa).
 */

async function autoLocal(question: string) {
  clearCache();
  const client = tryInstantClientSolve(question, "AUTO" as never) as
    | { answer?: string }
    | null;
  if (client?.answer) return { answer: client.answer, modelUsed: "client-instant" };
  const server = (await processCerdasCermatQuery({
    question,
    mode: "AUTO",
    localOnly: true,
  } as never)) as { answer: string; modelUsed: string };
  return server;
}
const escalated = (r: { answer: string; modelUsed: string }) =>
  /tidak pasti/i.test(r.answer) || r.modelUsed === "local-only-gate";

test("penemu berkualifikasi baru tidak ditangkap kunci generik", async () => {
  for (const q of [
    "Siapa penemu vaksin COVID-19?",
    "Siapa penemu lampu LED?",
    "Siapa penemu pesawat jet?",
    "Siapa penemu mobil listrik?",
    "Siapa penemu televisi berwarna?",
    "Siapa penemu komputer kuantum?",
  ]) {
    const r = await autoLocal(q);
    assert.ok(escalated(r), `${q} dijawab lokal: ${r.answer} (${r.modelUsed})`);
  }
});

test("penemu eksplisit sah tetap dijawab lokal", async () => {
  assert.match((await autoLocal("Siapa penemu vaksin cacar?")).answer, /jenner/i);
  assert.match((await autoLocal("Siapa penemu lampu pijar?")).answer, /edison/i);
  assert.match((await autoLocal("Siapa penemu pesawat terbang?")).answer, /wright/i);
  assert.match((await autoLocal("Siapa penemu mobil?")).answer, /benz/i);
});

test("negasi minta dua/plural tidak dijawab satu substring", async () => {
  for (const q of [
    "Sebutkan dua hewan yang bukan mamalia di antara hiu, paus, dan lumba-lumba!",
    "Sebutkan dua yang bukan unsur di antara air, garam, dan emas!",
    "Hewan apa saja yang bukan mamalia?",
  ]) {
    const r = await autoLocal(q);
    assert.ok(
      escalated(r) || /\bdan\b|,/i.test(r.answer),
      `${q} dijawab satu: ${r.answer} (${r.modelUsed})`,
    );
  }
});

test("negasi opsi tunggal terbaca tetap dijawab", async () => {
  assert.match((await autoLocal("Manakah yang bukan mamalia, hiu atau paus?")).answer, /hiu/i);
  assert.match((await autoLocal("Manakah yang bukan unsur, air atau emas?")).answer, /air/i);
});

test("kuantor dua entitas relasi tidak first-match satu jawaban", async () => {
  for (const q of [
    "Bahasa resmi Jepang dan Prancis adalah?",
    "Siapa penemu telepon dan radio?",
    "Ibu kota Jepang dan Prancis adalah?",
  ]) {
    const r = await autoLocal(q);
    assert.ok(
      escalated(r) || /\bdan\b|;/i.test(r.answer),
      `${q} dijawab satu: ${r.answer} (${r.modelUsed})`,
    );
  }
});

test("sibling satu entitas sah tetap dijawab lokal", async () => {
  assert.match((await autoLocal("Ibu kota Jepang adalah?")).answer, /tokyo/i);
  assert.match((await autoLocal("Siapa penemu telepon?")).answer, /bell/i);
});
