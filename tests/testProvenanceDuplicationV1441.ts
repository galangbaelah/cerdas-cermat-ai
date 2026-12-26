import assert from "node:assert/strict";
import test from "node:test";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";
import { detectTrapQuestion as clientTrap } from "../src/utils/trapDetector";
import { detectTrapQuestion as serverTrap } from "../server/trapDetector";
import { detectTrapQuestion as sharedTrap } from "../shared/trapDetector";
import { KNOWN_RIDDLES } from "../shared/knownRiddles";
import { LEGACY_BANK_PROVENANCE, legacyConfidenceCap } from "../shared/legacyProvenance";

/**
 * v1.4.41 — provenance bank legacy + duplikasi trap/riddle.
 * Kelas kesalahan: bank substring/graph/instant tanpa provenance per
 * fakta menjawab klaim temporal ("saat ini") confidence 100 selamanya;
 * trap client/server divergen (client banner salah jumlah gross/kodi,
 * server punya jebakan yang client tidak); KNOWN_RIDDLES server
 * duplikat bank bersama sehingga perbaikan satu sisi tidak sampai sisi lain.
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

test("klaim temporal legacy tanpa provenance abstain/eskalasi", async () => {
  for (const q of [
    "Pohon hidup tertinggi di dunia saat ini apa?",
    "Hewan darat terbesar di dunia saat ini apa?",
    "Reptil terbesar di dunia saat ini apa?",
    "Kelompok mamalia bertelur yang masih hidup saat ini apa?",
  ]) {
    const r = await autoLocal(q);
    assert.ok(escalated(r), `${q} dijawab lokal: ${r.answer} (${r.modelUsed})`);
  }
});

test("sibling statis/fact-bank sah tetap dijawab lokal", async () => {
  assert.match((await autoLocal("Ibu kota Jepang adalah?")).answer, /tokyo/i);
  assert.match((await autoLocal("Ibu kota Australia adalah?")).answer, /canberra/i);
  assert.match(
    (await autoLocal("Apa yang punya gigi tapi tidak bisa menggigit?")).answer,
    /sisir/i,
  );
});

test("trap client/server/shared paritas persis", () => {
  for (const q of [
    "Siapa perdana menteri Indonesia saat ini?",
    "Berapa hari ulang tahun yang dimiliki seseorang seumur hidup?",
    "Dokter memberi 3 pil diminum tiap 30 menit, berapa lama sampai habis?",
    "Batu hitam dilempar ke Laut Merah menjadi apa?",
    "2 gross berapa lusin?",
    "3 kodi berapa buah?",
    "Ibu kota Australia adalah?",
    "Bahasa resmi negara beribu kota Brasilia adalah?",
    "Ibu kota Jepang adalah?",
  ]) {
    assert.deepEqual(clientTrap(q), serverTrap(q), `divergen client/server: ${q}`);
    assert.deepEqual(sharedTrap(q), serverTrap(q), `divergen shared/server: ${q}`);
  }
  assert.match(clientTrap("2 gross berapa lusin?").suggestedAnswer || "", /24 lusin/);
  assert.match(clientTrap("3 kodi berapa buah?").suggestedAnswer || "", /60 buah/);
});

test("KNOWN_RIDDLES satu sumber bersama", () => {
  assert.ok(KNOWN_RIDDLES.length >= 10);
  const comb = KNOWN_RIDDLES.find((r) => /sisir/i.test(r.answer));
  assert.ok(comb, "riddle sisir hilang dari bank bersama");
  assert.ok(comb.patterns.some((p) => p.test("apa yang punya gigi tapi tidak bisa menggigit")));
});

test("registry provenance mencakup bank legacy, cap tanpa provenance", () => {
  const ids = LEGACY_BANK_PROVENANCE.map((b) => b.id);
  for (const id of ["local-general-knowledge", "knowledge-graph", "deep-reasoning-graph", "instant-banks"]) {
    assert.ok(ids.includes(id), `provenance hilang: ${id}`);
  }
  for (const bank of LEGACY_BANK_PROVENANCE) {
    if (bank.provenance === "unverified_legacy") {
      assert.ok(bank.maxConfidence <= 90, `${bank.id} confidence tanpa provenance >90`);
      assert.equal(bank.source, null, `${bank.id} mengarang sumber`);
    }
    if (bank.temporal === "volatile") {
      assert.ok(bank.expiresAt, `${bank.id} temporal tanpa expiry`);
    }
  }
  assert.ok(legacyConfidenceCap("local-unified-knowledge", 100) <= 90);
  assert.equal(legacyConfidenceCap("local-fact-bank-engine", 100), 100);
});
