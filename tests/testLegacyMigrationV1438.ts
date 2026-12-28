import assert from "node:assert/strict";
import test from "node:test";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { DATED_STATE_OFFICIALS, KNOWN_EVENTS, resolveTemporalFact } from "../server/temporalEngine";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";

/**
 * v1.4.38 — migrasi legacy berisiko.
 * Kelas kesalahan: data legacy confidence 100 tanpa provenance/expiry
 * (fallback pejabat/Windows, juara terbaru dari registry basi, substring
 * presiden/wapres "saat ini") menjawab di luar jendela kebenarannya.
 * Pengganti sah: dated officials bersumber berjendela, event bertahun
 * eksplisit historis, fact bank. Di luar itu wajib abstain/eskalasi.
 */

const at = (iso: string) => new Date(`${iso}T12:00:00Z`);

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

test("legacy fallback pejabat/Windows di luar jendela abstain", () => {
  // Di luar masa jabatan: dated abstain, legacy tidak boleh mengisi.
  assert.equal(resolveTemporalFact("Siapa wakil presiden Indonesia saat ini?", at("2023-06-01")), null);
  assert.equal(resolveTemporalFact("Siapa presiden Indonesia sekarang?", at("2023-06-01")), null);
  assert.equal(resolveTemporalFact("Siapa perdana menteri Inggris sekarang?", at("2023-06-01")), null);
  assert.equal(resolveTemporalFact("Siapa wakil presiden Indonesia saat ini?", at("2030-06-01")), null);
  assert.equal(resolveTemporalFact("Siapa presiden Indonesia sekarang?", at("2030-06-01")), null);
  assert.equal(resolveTemporalFact("Siapa perdana menteri Inggris sekarang?", at("2030-06-01")), null);
  // "Terbaru" tanpa expiry tidak pernah dijawab lokal.
  assert.equal(resolveTemporalFact("Versi terbaru Windows apa?", at("2026-12-25")), null);
  assert.equal(resolveTemporalFact("Versi Windows terbaru apa?", at("2035-01-01")), null);
});

test("dated officials dalam jendela tetap menjawab, termasuk redaksi wapres", () => {
  assert.match(resolveTemporalFact("Siapa wakil presiden Indonesia saat ini?", at("2026-12-25"))?.answer ?? "", /Gibran/);
  assert.match(resolveTemporalFact("Wapres saat ini siapa?", at("2026-12-25"))?.answer ?? "", /Gibran/);
  assert.match(resolveTemporalFact("Siapa presiden Indonesia sekarang?", at("2026-12-25"))?.answer ?? "", /Prabowo/);
  assert.match(resolveTemporalFact("Siapa perdana menteri Inggris sekarang?", at("2026-12-25"))?.answer ?? "", /Andy Burnham/);
  assert.match(resolveTemporalFact("Siapa perdana menteri Inggris sekarang?", at("2026-06-01"))?.answer ?? "", /Keir Starmer/);
});

test("juara terbaru kedaluwarsa abstain, bertahun eksplisit tetap historis", () => {
  // Registry UCL hanya 2023/24; edisi berikutnya sudah lewat -> abstain.
  assert.equal(resolveTemporalFact("Siapa juara terbaru Liga Champions?", at("2026-12-25")), null);
  assert.equal(resolveTemporalFact("Siapa juara Liga Champions terbaru?", at("2026-12-25")), null);
  // Piala Dunia Wanita: sesudah edisi 2027, jawaban 2023 tidak boleh "terbaru".
  assert.equal(resolveTemporalFact("Siapa juara terbaru Piala Dunia Wanita?", at("2028-01-01")), null);
  assert.equal(resolveTemporalFact("Siapa juara Piala Dunia Wanita?", at("2028-01-01")), null);
  // Dalam jendela tetap sah.
  assert.match(resolveTemporalFact("Siapa juara terbaru Piala Dunia?", at("2026-12-25"))?.answer ?? "", /Spanyol|Spain/);
  // Historis eksplisit tidak ikut terhapus.
  assert.match(resolveTemporalFact("Siapa juara Liga Champions 2024?", at("2026-12-25"))?.answer ?? "", /Real Madrid/);
  assert.match(resolveTemporalFact("Pemenang Ballon d'Or 2024 siapa?", at("2026-12-25"))?.answer ?? "", /Rodri/);
});

test("konsistensi antar-bank: event & pejabat wajib source, winner wajib latestValidUntil", () => {
  for (const ev of KNOWN_EVENTS) {
    assert.ok(ev.source && ev.source.trim().length > 3, `${ev.id} tanpa source`);
    if (ev.winner) {
      assert.ok(ev.latestValidUntil, `${ev.id} winner tanpa latestValidUntil`);
      assert.ok(
        new Date(ev.latestValidUntil!).getTime() > new Date(ev.endDate).getTime(),
        `${ev.id} latestValidUntil tidak sesudah endDate`,
      );
    }
  }
  for (const rec of DATED_STATE_OFFICIALS) {
    assert.ok(rec.source && rec.startedAt, `${rec.id} tanpa source/startedAt`);
  }
});

test("parser membaca varian temporal berisiko (siapakah/wapres/kini/terbaru)", () => {
  assert.equal(parseQuestionTarget("Siapakah presiden Indonesia saat ini?").relation, "CURRENT_OFFICE_HOLDER");
  assert.equal(parseQuestionTarget("Wapres kini siapa?").relation, "CURRENT_OFFICE_HOLDER");
  assert.equal(parseQuestionTarget("Siapa juara terbaru Liga Champions?").relation, "LATEST_WINNER");
});

test("jalur penuh AUTO: legacy basi eskalasi, historis eksplisit tetap lokal", async () => {
  assert.ok(escalated(await autoLocal("Siapa juara terbaru Liga Champions?")), "UCL terbaru harus eskalasi");
  assert.ok(escalated(await autoLocal("Versi terbaru Windows apa?")), "Windows terbaru harus eskalasi");
  assert.ok(escalated(await autoLocal("Siapakah presiden Indonesia saat ini?")), "siapakah harus konsisten eskalasi");
  assert.ok(escalated(await autoLocal("Wapres kini siapa?")), "wapres kini harus konsisten eskalasi");
  const hist = await autoLocal("Siapa presiden kedelapan Indonesia?");
  assert.match(hist.answer, /Prabowo/);
  const ucl = await autoLocal("Siapa juara Liga Champions 2024?");
  assert.match(ucl.answer, /Real Madrid/);
});
