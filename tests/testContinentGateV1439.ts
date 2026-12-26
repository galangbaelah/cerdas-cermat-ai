import assert from "node:assert/strict";
import test from "node:test";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";
import { resolveTemporalFact } from "../server/temporalEngine";

/**
 * v1.4.39 — gerbang benua/komposit.
 * Kelas kesalahan: parser mengeluarkan CONTINENT_OF/OFFICE_HOLDER_AT tetapi
 * RISKY_RELATIONS gerbang hanya memuat CONTINENT/CURRENT/FIRST, jadi negara
 * transkontinental yang fact bank sengaja skip (Rusia/Turki/Mesir/Kazakhstan)
 * dijawab satu benua confidence 100 oleh legacy. Komposit legacy
 * "Jayawijaya (Wamena)"/"Jakarta (IKN Nusantara)" juga beda dari fact bank.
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

test("negara transkontinental factBank-skip abstain/eskalasi, bukan satu benua", async () => {
  for (const q of [
    "Negara Rusia terletak di benua apa?",
    "Turki terletak di benua apa?",
    "Negara Mesir berada di benua apa?",
    "Kazakhstan terletak di benua apa?",
  ]) {
    const r = await autoLocal(q);
    assert.ok(escalated(r), `${q} dijawab lokal: ${r.answer} (${r.modelUsed})`);
  }
});

test("negara satu benua sah fact bank tetap dijawab lokal", async () => {
  const jp = await autoLocal("Negara Jepang terletak di benua apa?");
  assert.match(jp.answer, /asia/i);
  const fr = await autoLocal("Prancis terletak di benua apa?");
  assert.match(fr.answer, /eropa/i);
});

test("OFFICE_HOLDER_AT bertanggal tanpa fact bank eskalasi, pejabat kini sah tetap jawab", async () => {
  const past = await autoLocal("Siapa presiden Indonesia pada tahun 2010?");
  assert.ok(escalated(past), `presiden 2010 dijawab lokal: ${past.answer} (${past.modelUsed})`);
  // Pejabat kini sah tetap dari dated officials berjendela (unit temporal).
  assert.match(
    resolveTemporalFact("Siapa presiden Indonesia sekarang?", new Date("2026-12-25T12:00:00Z"))?.answer ?? "",
    /Prabowo/,
  );
});

test("komposit legacy disamakan fact bank: Wamena dan Jakarta persis", async () => {
  const wamena = await autoLocal("Ibu kota Provinsi Papua Pegunungan adalah?");
  assert.equal(wamena.answer.trim(), "Wamena");
  const jakarta = await autoLocal("Ibu kota negara Indonesia adalah?");
  assert.equal(jakarta.answer.trim(), "Jakarta");
});

test("negasi/kuantor/entitas baru benua tidak dijawab substring", async () => {
  const neg = await autoLocal("Negara mana yang bukan terletak di benua Asia, Rusia atau Jepang?");
  assert.ok(escalated(neg) || /rusia/i.test(neg.answer), `negasi benua: ${neg.answer}`);
  const dua = await autoLocal("Sebutkan dua benua tempat negara Rusia berada!");
  assert.ok(
    escalated(dua) || (/eropa/i.test(dua.answer) && /asia/i.test(dua.answer)),
    `dua benua Rusia: ${dua.answer}`,
  );
  const baru = await autoLocal("Negara Zarnia terletak di benua apa?");
  assert.ok(escalated(baru), `entitas baru dijawab lokal: ${baru.answer}`);
});
